from datetime import datetime, timezone

import pyodbc

from backend.core.database import conexion
from backend.services.errores import ErrorNegocio


class SqlRepository:
    tabla = ""
    modelo = None
    duplicado = None
    catalogos = {}

    @property
    def columnas(self):
        return list(self.modelo.model_fields)

    @property
    def vista(self):
        return f"[dbo].[v_{self.tabla}]"

    def _columnas_sql(self):
        return ", ".join(f"[{columna}]" for columna in self.columnas)

    def _modelo(self, fila):
        if fila is None:
            return None
        datos = dict(zip(self.columnas, fila))
        for campo, valor in datos.items():
            if isinstance(valor, datetime) and valor.tzinfo is None:
                datos[campo] = valor.replace(tzinfo=timezone.utc)
        return self.modelo.model_validate(datos)

    def _listar(self, condicion="", parametros=(), orden="id ASC"):
        consulta = f"SELECT {self._columnas_sql()} FROM {self.vista}"
        if condicion:
            consulta += f" WHERE {condicion}"
        consulta += f" ORDER BY {orden}"
        with conexion() as connection:
            cursor = connection.cursor()
            cursor.execute(consulta, parametros)
            return [self._modelo(fila) for fila in cursor.fetchall()]

    def _leer(self, cursor, condicion, parametros):
        cursor.execute(
            f"SELECT {self._columnas_sql()} FROM {self.vista} WHERE {condicion}",
            parametros,
        )
        return self._modelo(cursor.fetchone())

    def _obtener(self, condicion, parametros):
        with conexion() as connection:
            return self._leer(connection.cursor(), condicion, parametros)

    def _comprobar_columnas(self, datos):
        permitidas = set(self.columnas) - {
            "id", "fecha_publicacion", "fecha_postulacion", "fecha_registro"
        }
        if not datos or not set(datos).issubset(permitidas):
            raise ValueError("Columnas no admitidas por el repositorio")

    def _preparar_datos(self, cursor, datos, registro_id=None):
        resultado = {}
        for campo, valor in datos.items():
            if campo not in self.catalogos:
                resultado[campo] = valor
                continue
            columna, tabla = self.catalogos[campo]
            cursor.execute(
                f"SELECT [id] FROM [dbo].[{tabla}] WHERE [nombre] = ?",
                (valor,),
            )
            fila = cursor.fetchone()
            if fila is None:
                raise ErrorNegocio(f"Valor inválido para {campo}", 422)
            resultado[columna] = fila[0]
        return resultado

    def _agregar(self, datos):
        self._comprobar_columnas(datos)
        with conexion() as connection:
            cursor = connection.cursor()
            try:
                valores = self._preparar_datos(cursor, datos)
                columnas = ", ".join(f"[{campo}]" for campo in valores)
                marcadores = ", ".join("?" for _ in valores)
                cursor.execute(
                    f"INSERT INTO [dbo].[{self.tabla}] ({columnas}) "
                    f"OUTPUT INSERTED.[id] VALUES ({marcadores})",
                    tuple(valores.values()),
                )
                fila = cursor.fetchone()
                if fila is None:
                    raise ErrorNegocio("No se pudo recuperar el registro creado", 500)
                registro = self._leer(cursor, "[id] = ?", (fila[0],))
                if registro is None:
                    raise ErrorNegocio("No se pudo recuperar el registro creado", 500)
                return registro
            except pyodbc.IntegrityError as error:
                if self.duplicado and any(codigo in str(error) for codigo in ("2601", "2627")):
                    raise ErrorNegocio(self.duplicado, 409) from error
                raise

    def _actualizar(self, registro_id, cambios):
        self._comprobar_columnas(cambios)
        with conexion() as connection:
            cursor = connection.cursor()
            valores = self._preparar_datos(cursor, cambios, registro_id)
            asignaciones = ", ".join(f"[{campo}] = ?" for campo in valores)
            cursor.execute(
                f"UPDATE [dbo].[{self.tabla}] SET {asignaciones} "
                "OUTPUT INSERTED.[id] WHERE [id] = ?",
                (*valores.values(), registro_id),
            )
            fila = cursor.fetchone()
            if fila is None:
                raise ErrorNegocio("Registro no encontrado", 404)
            registro = self._leer(cursor, "[id] = ?", (fila[0],))
            if registro is None:
                raise ErrorNegocio("No se pudo recuperar el registro actualizado", 500)
            return registro
