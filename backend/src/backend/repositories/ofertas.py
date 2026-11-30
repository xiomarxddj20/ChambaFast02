from backend.repositories.sql import SqlRepository
from backend.services.errores import ErrorNegocio
from backend.schemas.ofertas import OfertaPublica

class OfertasRepository(SqlRepository):
    tabla = "ofertas"
    catalogos = {'categoria': ('categoria_id', 'categorias_oferta'), 'modalidad': ('modalidad_id', 'modalidades'), 'estado': ('estado_id', 'estados_oferta')}
    modelo = OfertaPublica

    def listar_publicadas(self, categoria: str | None) -> list[OfertaPublica]:
        condicion = "[estado] = ?"
        parametros = ("publicada",)
        if categoria is not None:
            condicion += " AND [categoria] = ?"
            parametros += (categoria,)
        return self._listar(condicion, parametros, orden="id DESC")

    def obtener(self, oferta_id: int) -> OfertaPublica | None:
        return self._obtener("[id] = ?", (oferta_id,))

    def agregar(self, datos: dict) -> OfertaPublica:
        if "usuario_id" not in datos or "empresa" not in datos:
            raise ValueError("La oferta necesita un propietario y una empresa")
        return self._agregar(datos)

    def actualizar(self, oferta_id: int, cambios: dict) -> OfertaPublica:
        if "usuario_id" in cambios:
            raise ValueError("No se puede cambiar el propietario de la oferta")
        return self._actualizar(oferta_id, cambios)

    def listar_por_usuario(self, usuario_id: int) -> list[OfertaPublica]:
        return self._listar("[usuario_id] = ?", (usuario_id,))

    def _preparar_datos(self, cursor, datos, registro_id=None):
        datos = dict(datos)
        if "empresa" in datos:
            nombre = datos.pop("empresa").strip()
            if len(nombre) < 2:
                raise ErrorNegocio("El nombre de la empresa no es válido")
            if registro_id is None:
                usuario_id = datos.pop("usuario_id")
            else:
                cursor.execute(
                    "SELECT e.usuario_id FROM dbo.ofertas o "
                    "INNER JOIN dbo.empresas e ON e.id = o.empresa_id "
                    "WHERE o.id = ?", (registro_id,),
                )
                fila = cursor.fetchone()
                if fila is None:
                    raise ErrorNegocio("Oferta no encontrada", 404)
                usuario_id = fila[0]
            cursor.execute(
                "SELECT id FROM dbo.empresas WITH (UPDLOCK, HOLDLOCK) "
                "WHERE usuario_id = ? AND nombre = ?", (usuario_id, nombre),
            )
            fila = cursor.fetchone()
            if fila is None:
                cursor.execute(
                    "INSERT INTO dbo.empresas (usuario_id, nombre) "
                    "OUTPUT INSERTED.id VALUES (?, ?)", (usuario_id, nombre),
                )
                fila = cursor.fetchone()
            datos["empresa_id"] = fila[0]
        return super()._preparar_datos(cursor, datos, registro_id)
