import unittest
from datetime import datetime, timezone
from unittest.mock import Mock, patch

import pyodbc

from backend.core.database import cadena_conexion, conexion
from backend.repositories.ofertas import OfertasRepository
from backend.repositories.postulaciones import PostulacionesRepository
from backend.repositories.usuarios import UsuarioRepository
from backend.services.errores import ErrorNegocio


class ConexionSqlTest(unittest.TestCase):
    def setUp(self):
        self.connection = Mock()
        self.cursor = self.connection.cursor.return_value
        self.connect = patch('backend.core.database.pyodbc.connect', return_value=self.connection).start()
        self.addCleanup(patch.stopall)

    def test_cadena_configurable_por_entorno(self):
        with patch.dict('os.environ', {'SQLSERVER_CONNECTION_STRING': 'conexion_prueba'}):
            self.assertEqual(cadena_conexion(), 'conexion_prueba')

    def test_transaccion_confirma_y_cierra(self):
        with conexion() as connection:
            self.assertIs(connection, self.connection)
        self.connection.commit.assert_called_once()
        self.connection.rollback.assert_not_called()
        self.connection.close.assert_called_once()

    def test_transaccion_revierte_y_cierra_si_falla(self):
        with self.assertRaises(ValueError):
            with conexion():
                raise ValueError('prueba')
        self.connection.commit.assert_not_called()
        self.connection.rollback.assert_called_once()
        self.connection.close.assert_called_once()

    def test_error_de_conexion_se_traduce_a_503(self):
        self.connect.side_effect = pyodbc.OperationalError('08001', 'prueba')
        with self.assertRaises(ErrorNegocio) as error:
            with conexion():
                self.fail('No debe abrir la conexión')
        self.assertEqual(error.exception.codigo, 503)

    def test_consulta_de_usuario_parametrizada(self):
        self.cursor.fetchone.return_value = None
        correo = "prueba' OR 1=1 --"
        self.assertIsNone(UsuarioRepository().get_by_email(correo))
        consulta, parametros = self.cursor.execute.call_args.args
        self.assertIn('[dbo].[v_usuarios]', consulta)
        self.assertNotIn(correo, consulta)
        self.assertEqual(parametros, (correo,))

    def test_filtro_de_ofertas_y_orden_se_conservan(self):
        self.cursor.fetchall.return_value = []
        self.assertEqual(OfertasRepository().listar_publicadas('Tecnología'), [])
        consulta, parametros = self.cursor.execute.call_args.args
        self.assertIn('[categoria] = ?', consulta)
        self.assertIn('ORDER BY id DESC', consulta)
        self.assertEqual(parametros, ('publicada', 'Tecnología'))

    def test_fechas_datetime2_se_devuelven_como_utc(self):
        repo = PostulacionesRepository()
        datos = dict(id=2, usuario_id=1, oferta_id=3, mensaje='', estado='enviada',
                     fecha_postulacion=datetime(2026, 11, 23, 12))
        self.cursor.fetchone.return_value = tuple(datos[campo] for campo in repo.columnas)
        postulacion = repo.obtener(2)
        self.assertEqual(postulacion.fecha_postulacion.tzinfo, timezone.utc)

    def test_insert_recupera_identity_y_defaults_sin_generar_ids(self):
        repo = PostulacionesRepository()
        datos = dict(usuario_id=1, oferta_id=3, mensaje='Prueba', estado='enviada')
        registro = dict(datos, id=40, fecha_postulacion=datetime(2026, 11, 23, 12))
        self.cursor.fetchone.side_effect = [(1,), (40,), tuple(registro[campo] for campo in repo.columnas)]
        self.assertEqual(repo.agregar(datos).id, 40)
        llamadas = self.cursor.execute.call_args_list
        consulta, parametros = llamadas[1].args
        self.assertIn('OUTPUT INSERTED.[id]', consulta)
        self.assertIn('[estado_id]', consulta)
        self.assertEqual(parametros, (1, 3, 'Prueba', 1))
        self.assertIn('[dbo].[v_postulaciones]', llamadas[2].args[0])
        self.assertEqual(llamadas[2].args[1], (40,))
        self.connection.commit.assert_called_once()

    def test_duplicados_sql_conservan_respuesta_409(self):
        for repo, datos in [
            (UsuarioRepository(), {'correo': 'prueba@example.com'}),
            (PostulacionesRepository(), {'usuario_id': 1, 'oferta_id': 3}),
        ]:
            with self.subTest(tabla=repo.tabla):
                self.cursor.execute.side_effect = pyodbc.IntegrityError('23000', '(2627)')
                with self.assertRaises(ErrorNegocio) as error:
                    repo._agregar(datos)
                self.assertEqual(error.exception.codigo, 409)
        self.assertEqual(self.connection.rollback.call_count, 2)

    def test_update_parametrizado_conserva_campos(self):
        repo = OfertasRepository()
        registro = dict(id=42, usuario_id=7, cargo='Programador', empresa='Empresa A',
                        categoria='Tecnología', descripcion='Descripción de la oferta',
                        requisitos='Experiencia previa', ubicacion='Ciudad', modalidad='Remoto',
                        salario='A tratar', estado='publicada', fecha_publicacion=datetime(2026, 11, 23))
        self.cursor.fetchone.side_effect = [(1,), (42,), tuple(registro[campo] for campo in repo.columnas)]
        self.assertEqual(repo.actualizar(42, {'estado': 'publicada'}).estado, 'publicada')
        consulta, parametros = self.cursor.execute.call_args_list[1].args
        self.assertIn('SET [estado_id] = ?', consulta)
        self.assertIn('WHERE [id] = ?', consulta)
        self.assertEqual(parametros, (1, 42))

    def test_columnas_no_proceden_de_datos_externos(self):
        with self.assertRaises(ValueError):
            OfertasRepository().actualizar(42, {'campo_sql_arbitrario': 'valor'})
        self.cursor.execute.assert_not_called()

    def test_empresa_se_crea_y_asocia_en_la_misma_transaccion(self):
        repo = OfertasRepository()
        datos = dict(usuario_id=7, cargo='Programador', empresa='Empresa A',
                     categoria='Tecnología', descripcion='Descripción de la oferta',
                     requisitos='Experiencia previa', ubicacion='Ciudad', modalidad='Remoto',
                     salario='A tratar', estado='publicada')
        registro = dict(datos, id=42, fecha_publicacion=datetime(2026, 11, 23))
        self.cursor.fetchone.side_effect = [None, (12,), (2,), (2,), (1,), (42,),
                                           tuple(registro[campo] for campo in repo.columnas)]
        self.assertEqual(repo.agregar(datos).empresa, 'Empresa A')
        llamadas = self.cursor.execute.call_args_list
        self.assertIn('UPDLOCK, HOLDLOCK', llamadas[0].args[0])
        self.assertEqual(llamadas[0].args[1], (7, 'Empresa A'))
        self.assertIn('INSERT INTO dbo.empresas', llamadas[1].args[0])
        consulta, parametros = llamadas[5].args
        self.assertIn('[empresa_id]', consulta)
        self.assertNotIn('[usuario_id]', consulta)
        self.assertNotIn('[empresa]', consulta)
        self.assertIn(12, parametros)
        self.connection.commit.assert_called_once()

    def test_editar_empresa_reutiliza_asociacion_del_propietario(self):
        repo = OfertasRepository()
        registro = dict(id=42, usuario_id=7, cargo='Programador', empresa='Empresa B',
                        categoria='Tecnología', descripcion='Descripción de la oferta',
                        requisitos='Experiencia previa', ubicacion='Ciudad', modalidad='Remoto',
                        salario='A tratar', estado='publicada', fecha_publicacion=datetime(2026, 11, 23))
        self.cursor.fetchone.side_effect = [(7,), (13,), (42,), tuple(registro[campo] for campo in repo.columnas)]
        self.assertEqual(repo.actualizar(42, {'empresa': 'Empresa B'}).empresa, 'Empresa B')
        llamadas = self.cursor.execute.call_args_list
        self.assertEqual(llamadas[1].args[1], (7, 'Empresa B'))
        self.assertIn('SET [empresa_id] = ?', llamadas[2].args[0])
        self.assertEqual(llamadas[2].args[1], (13, 42))
        self.connection.commit.assert_called_once()

    def test_catalogo_desconocido_revierte(self):
        self.cursor.fetchone.return_value = None
        with self.assertRaises(ErrorNegocio) as error:
            OfertasRepository().actualizar(42, {'estado': 'inexistente'})
        self.assertEqual(error.exception.codigo, 422)
        self.connection.rollback.assert_called_once()
        self.connection.commit.assert_not_called()

    def test_propietario_no_se_puede_cambiar(self):
        with self.assertRaises(ValueError):
            OfertasRepository().actualizar(42, {'usuario_id': 8})
        self.cursor.execute.assert_not_called()

    def test_usuario_escribe_rol_id_y_devuelve_rol(self):
        repo = UsuarioRepository()
        datos = dict(nombre='Ana', apellido='Pérez', correo='ana@example.com', telefono='987654321',
                     rol='empresa', contrasena_hash='hash', activo=True)
        registro = dict(datos, id=3)
        self.cursor.fetchone.side_effect = [(2,), (3,), tuple(registro[campo] for campo in repo.columnas)]
        self.assertEqual(repo.add(datos).rol, 'empresa')
        consulta, parametros = self.cursor.execute.call_args_list[1].args
        self.assertIn('[rol_id]', consulta)
        self.assertNotIn('[rol]', consulta)
        self.assertEqual(parametros[4], 2)



if __name__ == '__main__':
    unittest.main()
