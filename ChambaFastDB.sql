USE master;
GO

IF DB_ID(N'ChambaFastDB') IS NULL
    CREATE DATABASE ChambaFastDB;
GO

USE ChambaFastDB;
GO

SET XACT_ABORT ON;

BEGIN TRY
    BEGIN TRANSACTION;

    IF DB_NAME() <> N'ChambaFastDB' THROW 50005, N'Contexto de base de datos incorrecto.', 1;

    IF OBJECT_ID(N'dbo.roles', N'U') IS NOT NULL THROW 50001, N'La base de destino ya contiene el esquema.', 1;

    IF OBJECT_ID(N'dbo.categorias_oferta', N'U') IS NOT NULL THROW 50001, N'La base de destino ya contiene el esquema.', 1;

    IF OBJECT_ID(N'dbo.modalidades', N'U') IS NOT NULL THROW 50001, N'La base de destino ya contiene el esquema.', 1;

    IF OBJECT_ID(N'dbo.estados_oferta', N'U') IS NOT NULL THROW 50001, N'La base de destino ya contiene el esquema.', 1;

    IF OBJECT_ID(N'dbo.estados_postulacion', N'U') IS NOT NULL THROW 50001, N'La base de destino ya contiene el esquema.', 1;

    IF OBJECT_ID(N'dbo.categorias_emprendimiento', N'U') IS NOT NULL THROW 50001, N'La base de destino ya contiene el esquema.', 1;

    IF OBJECT_ID(N'dbo.tipos_emprendimiento', N'U') IS NOT NULL THROW 50001, N'La base de destino ya contiene el esquema.', 1;

    IF OBJECT_ID(N'dbo.tipos_articulo', N'U') IS NOT NULL THROW 50001, N'La base de destino ya contiene el esquema.', 1;

    IF OBJECT_ID(N'dbo.estados_publicacion', N'U') IS NOT NULL THROW 50001, N'La base de destino ya contiene el esquema.', 1;

    IF OBJECT_ID(N'dbo.usuarios', N'U') IS NOT NULL THROW 50001, N'La base de destino ya contiene el esquema.', 1;

    IF OBJECT_ID(N'dbo.empresas', N'U') IS NOT NULL THROW 50001, N'La base de destino ya contiene el esquema.', 1;

    IF OBJECT_ID(N'dbo.ofertas', N'U') IS NOT NULL THROW 50001, N'La base de destino ya contiene el esquema.', 1;

    IF OBJECT_ID(N'dbo.postulaciones', N'U') IS NOT NULL THROW 50001, N'La base de destino ya contiene el esquema.', 1;

    IF OBJECT_ID(N'dbo.emprendimientos', N'U') IS NOT NULL THROW 50001, N'La base de destino ya contiene el esquema.', 1;

    IF OBJECT_ID(N'dbo.productos_servicios', N'U') IS NOT NULL THROW 50001, N'La base de destino ya contiene el esquema.', 1;

    CREATE TABLE dbo.roles (
        id INT NOT NULL PRIMARY KEY,
        nombre NVARCHAR(40) COLLATE Latin1_General_100_CI_AS NOT NULL UNIQUE
    );
    INSERT INTO dbo.roles (id, nombre) VALUES
        (1, N'postulante'),
        (2, N'empresa'),
        (3, N'admin');

    CREATE TABLE dbo.categorias_oferta (
        id INT NOT NULL PRIMARY KEY,
        nombre NVARCHAR(40) COLLATE Latin1_General_100_CI_AS NOT NULL UNIQUE
    );
    INSERT INTO dbo.categorias_oferta (id, nombre) VALUES
        (1, N'Administración'),
        (2, N'Tecnología'),
        (3, N'Ventas'),
        (4, N'Atención al cliente'),
        (5, N'Marketing'),
        (6, N'Diseño');

    CREATE TABLE dbo.modalidades (
        id INT NOT NULL PRIMARY KEY,
        nombre NVARCHAR(40) COLLATE Latin1_General_100_CI_AS NOT NULL UNIQUE
    );
    INSERT INTO dbo.modalidades (id, nombre) VALUES
        (1, N'Presencial'),
        (2, N'Remoto'),
        (3, N'Híbrido');

    CREATE TABLE dbo.estados_oferta (
        id INT NOT NULL PRIMARY KEY,
        nombre NVARCHAR(40) COLLATE Latin1_General_100_CI_AS NOT NULL UNIQUE
    );
    INSERT INTO dbo.estados_oferta (id, nombre) VALUES
        (1, N'publicada'),
        (2, N'cerrada');

    CREATE TABLE dbo.estados_postulacion (
        id INT NOT NULL PRIMARY KEY,
        nombre NVARCHAR(40) COLLATE Latin1_General_100_CI_AS NOT NULL UNIQUE
    );
    INSERT INTO dbo.estados_postulacion (id, nombre) VALUES
        (1, N'enviada'),
        (2, N'en_revision'),
        (3, N'aceptada'),
        (4, N'rechazada');

    CREATE TABLE dbo.categorias_emprendimiento (
        id INT NOT NULL PRIMARY KEY,
        nombre NVARCHAR(40) COLLATE Latin1_General_100_CI_AS NOT NULL UNIQUE
    );
    INSERT INTO dbo.categorias_emprendimiento (id, nombre) VALUES
        (1, N'Alimentos'),
        (2, N'Ropa y accesorios'),
        (3, N'Tecnología'),
        (4, N'Belleza'),
        (5, N'Servicios'),
        (6, N'Artesanía');

    CREATE TABLE dbo.tipos_emprendimiento (
        id INT NOT NULL PRIMARY KEY,
        nombre NVARCHAR(40) COLLATE Latin1_General_100_CI_AS NOT NULL UNIQUE
    );
    INSERT INTO dbo.tipos_emprendimiento (id, nombre) VALUES
        (1, N'Productos'),
        (2, N'Servicios'),
        (3, N'Ambos');

    CREATE TABLE dbo.tipos_articulo (
        id INT NOT NULL PRIMARY KEY,
        nombre NVARCHAR(40) COLLATE Latin1_General_100_CI_AS NOT NULL UNIQUE
    );
    INSERT INTO dbo.tipos_articulo (id, nombre) VALUES
        (1, N'producto'),
        (2, N'servicio');

    CREATE TABLE dbo.estados_publicacion (
        id INT NOT NULL PRIMARY KEY,
        nombre NVARCHAR(40) COLLATE Latin1_General_100_CI_AS NOT NULL UNIQUE
    );
    INSERT INTO dbo.estados_publicacion (id, nombre) VALUES
        (1, N'publicado'),
        (2, N'oculto');

    CREATE TABLE dbo.usuarios (
        id INT IDENTITY(1,1) PRIMARY KEY,
        nombre NVARCHAR(80) NOT NULL,
        apellido NVARCHAR(80) NOT NULL,
        correo NVARCHAR(255) COLLATE Latin1_General_100_CI_AS NOT NULL UNIQUE,
        telefono NVARCHAR(15) NOT NULL,
        rol_id INT NOT NULL REFERENCES dbo.roles(id),
        contrasena_hash NVARCHAR(255) NOT NULL,
        activo BIT NOT NULL DEFAULT (1),
        fecha_registro DATETIME2(0) NOT NULL DEFAULT (SYSUTCDATETIME())
    );

    CREATE TABLE dbo.empresas (
        id INT IDENTITY(1,1) PRIMARY KEY,
        usuario_id INT NOT NULL REFERENCES dbo.usuarios(id),
        nombre NVARCHAR(120) COLLATE Latin1_General_100_CI_AS NOT NULL,
        CONSTRAINT UQ_empresas_usuario_nombre UNIQUE (usuario_id, nombre)
    );

    CREATE TABLE dbo.ofertas (
        id INT IDENTITY(1,1) PRIMARY KEY,
        empresa_id INT NOT NULL REFERENCES dbo.empresas(id),
        cargo NVARCHAR(120) NOT NULL,
        categoria_id INT NOT NULL REFERENCES dbo.categorias_oferta(id),
        descripcion NVARCHAR(4000) NOT NULL,
        requisitos NVARCHAR(4000) NOT NULL,
        ubicacion NVARCHAR(120) NOT NULL,
        modalidad_id INT NOT NULL REFERENCES dbo.modalidades(id),
        salario NVARCHAR(100) NOT NULL DEFAULT (N''),
        estado_id INT NOT NULL DEFAULT (1) REFERENCES dbo.estados_oferta(id),
        fecha_publicacion DATETIME2(0) NOT NULL DEFAULT (SYSUTCDATETIME())
    );

    CREATE TABLE dbo.postulaciones (
        id INT IDENTITY(1,1) PRIMARY KEY,
        oferta_id INT NOT NULL REFERENCES dbo.ofertas(id),
        usuario_id INT NOT NULL REFERENCES dbo.usuarios(id),
        mensaje NVARCHAR(1200) NOT NULL DEFAULT (N''),
        estado_id INT NOT NULL DEFAULT (1) REFERENCES dbo.estados_postulacion(id),
        fecha_postulacion DATETIME2(0) NOT NULL DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT UQ_postulaciones_oferta_usuario UNIQUE (oferta_id, usuario_id)
    );

    CREATE TABLE dbo.emprendimientos (
        id INT IDENTITY(1,1) PRIMARY KEY,
        usuario_id INT NOT NULL REFERENCES dbo.usuarios(id),
        nombre NVARCHAR(120) NOT NULL,
        categoria_id INT NOT NULL REFERENCES dbo.categorias_emprendimiento(id),
        descripcion NVARCHAR(2500) NOT NULL,
        ubicacion NVARCHAR(120) NOT NULL,
        tipo_id INT NOT NULL REFERENCES dbo.tipos_emprendimiento(id),
        contacto NVARCHAR(120) NOT NULL,
        estado_id INT NOT NULL DEFAULT (1) REFERENCES dbo.estados_publicacion(id),
        fecha_publicacion DATETIME2(0) NOT NULL DEFAULT (SYSUTCDATETIME())
    );

    CREATE TABLE dbo.productos_servicios (
        id INT IDENTITY(1,1) PRIMARY KEY,
        emprendimiento_id INT NOT NULL REFERENCES dbo.emprendimientos(id),
        nombre NVARCHAR(120) NOT NULL,
        tipo_id INT NOT NULL REFERENCES dbo.tipos_articulo(id),
        descripcion NVARCHAR(2000) NOT NULL,
        precio NVARCHAR(80) NOT NULL DEFAULT (N''),
        estado_id INT NOT NULL DEFAULT (1) REFERENCES dbo.estados_publicacion(id)
    );

    CREATE INDEX IX_ofertas_empresa ON dbo.ofertas(empresa_id);
    CREATE INDEX IX_ofertas_estado_categoria ON dbo.ofertas(estado_id, categoria_id);
    CREATE INDEX IX_postulaciones_usuario ON dbo.postulaciones(usuario_id);
    CREATE INDEX IX_emprendimientos_usuario ON dbo.emprendimientos(usuario_id);
    CREATE INDEX IX_emprendimientos_estado_categoria ON dbo.emprendimientos(estado_id, categoria_id);
    CREATE INDEX IX_productos_emprendimiento ON dbo.productos_servicios(emprendimiento_id, estado_id);

    EXEC(N'CREATE VIEW dbo.v_usuarios AS
    SELECT t.id, t.nombre, t.apellido, t.correo, t.telefono, c_rol.nombre AS rol, t.contrasena_hash, t.activo, t.fecha_registro
    FROM dbo.usuarios AS t
    INNER JOIN dbo.roles AS c_rol ON c_rol.id = t.rol_id;');

    EXEC(N'CREATE VIEW dbo.v_ofertas AS
    SELECT t.id, e.usuario_id, t.cargo, e.nombre AS empresa, c_categoria.nombre AS categoria, t.descripcion, t.requisitos, t.ubicacion, c_modalidad.nombre AS modalidad, t.salario, c_estado.nombre AS estado, t.fecha_publicacion
    FROM dbo.ofertas AS t
    INNER JOIN dbo.empresas AS e ON e.id = t.empresa_id
    INNER JOIN dbo.categorias_oferta AS c_categoria ON c_categoria.id = t.categoria_id
    INNER JOIN dbo.modalidades AS c_modalidad ON c_modalidad.id = t.modalidad_id
    INNER JOIN dbo.estados_oferta AS c_estado ON c_estado.id = t.estado_id;');

    EXEC(N'CREATE VIEW dbo.v_postulaciones AS
    SELECT t.id, t.oferta_id, t.usuario_id, t.mensaje, c_estado.nombre AS estado, t.fecha_postulacion
    FROM dbo.postulaciones AS t
    INNER JOIN dbo.estados_postulacion AS c_estado ON c_estado.id = t.estado_id;');

    EXEC(N'CREATE VIEW dbo.v_emprendimientos AS
    SELECT t.id, t.usuario_id, t.nombre, c_categoria.nombre AS categoria, t.descripcion, t.ubicacion, c_tipo.nombre AS tipo, t.contacto, c_estado.nombre AS estado, t.fecha_publicacion
    FROM dbo.emprendimientos AS t
    INNER JOIN dbo.categorias_emprendimiento AS c_categoria ON c_categoria.id = t.categoria_id
    INNER JOIN dbo.tipos_emprendimiento AS c_tipo ON c_tipo.id = t.tipo_id
    INNER JOIN dbo.estados_publicacion AS c_estado ON c_estado.id = t.estado_id;');

    EXEC(N'CREATE VIEW dbo.v_productos_servicios AS
    SELECT t.id, t.emprendimiento_id, t.nombre, c_tipo.nombre AS tipo, t.descripcion, t.precio, c_estado.nombre AS estado
    FROM dbo.productos_servicios AS t
    INNER JOIN dbo.tipos_articulo AS c_tipo ON c_tipo.id = t.tipo_id
    INNER JOIN dbo.estados_publicacion AS c_estado ON c_estado.id = t.estado_id;');

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO
