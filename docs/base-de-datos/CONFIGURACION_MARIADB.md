# Preparación de MariaDB 11.4

## Estado y alcance

El backend utiliza `mysql2/promise` y es compatible con una conexión MariaDB 11.4. El servicio local está instalado y en ejecución; el ejecutable reportó 11.4.14. **La autenticación desde EDSA no se ha verificado**, ya que las credenciales se dejaron vacías deliberadamente.

Esta etapa no crea bases, usuarios, tablas, procedimientos, vistas, funciones, triggers, migraciones ni registros. Los subdirectorios de `database/` contienen sólo `.gitkeep`, reservados para futuras definiciones SQL revisadas.

## Configuración manual posterior

1. Si hace falta instalar, obtener MariaDB Server desde [el proveedor oficial](https://mariadb.com/downloads/) y seleccionar la rama 11.4 para Windows.
2. Confirmar el servicio, host y puerto usados por la instalación local. La referencia de EDSA es `127.0.0.1:3306`.
3. Preparar, mediante administración autorizada, la base indicada por `DB_NAME` y un usuario dedicado de aplicación con privilegios mínimos. Esa acción se deja para la siguiente etapa: no se ejecutó SQL de creación.
4. Completar `DB_USER` y `DB_PASSWORD` en `.env` local. Nunca utilizar `root` como usuario de la aplicación; el módulo rechaza ese nombre.
5. Confirmar que `DB_NAME=EDSA` coincide exactamente con el nombre real, incluida su capitalización para el futuro servidor Linux.
6. Ejecutar `npm.cmd run db:test`.

No se proporcionan ni generan contraseñas. No poner credenciales en README, scripts, capturas, URLs de conexión ni archivos de prueba versionados.

## Variables

```dotenv
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=EDSA
DB_USER=
DB_PASSWORD=
DB_CONNECTION_LIMIT=10
```

El esquema de entorno permite los campos vacíos para que la landing y HTTP funcionen. La capa de BD exige usuario y contraseña sólo al solicitar una consulta. El archivo `.env` no se sobrescribe durante la preparación del proyecto.

## Pool y operaciones disponibles

`backend/src/config/database.js` crea el pool de forma diferida con utf8mb4, un máximo configurable de conexiones, cola de espera de 50 solicitudes, timeout de conexión de diez segundos y múltiples sentencias deshabilitadas. No se permiten consultas arbitrarias desde el navegador.

| Operación interna                                   | Uso previsto                                                                                 |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `database.query(sql, parameters)`                   | Consultas preparadas mediante `execute`; devuelve filas                                      |
| `database.withTransaction(async connection => ...)` | Transacción sobre una misma conexión; devuelve el resultado del trabajo                      |
| `database.callProcedure(name, parameters)`          | `CALL` de un identificador validado y parámetros separados; mantiene conjuntos de resultados |
| `database.close()`                                  | Cierre del pool si se creó; no abre conexiones                                               |

Los repositorios futuros definirán SQL fijo y listas de procedimientos permitidos. Nunca tomar una sentencia ni un identificador directamente del cuerpo de una petición. Las consultas dentro de una transacción deben usar `connection.execute(sql, parameters)` para conservar la misma sesión.

El helper de transacciones ejecuta begin/commit, rollback ante fallos y release en `finally`. Las consultas simples prestan y liberan conexiones mediante el pool de mysql2. Los fallos del conector se traducen a un error genérico `DATABASE_UNAVAILABLE`; la causa interna no se envía al cliente ni al registro de actividad.

El conector interpreta fechas en UTC. El diseño de columnas, zonas horarias de negocio y la hora oficial de asistencia todavía no están definidos.

## Prueba de conexión

```powershell
npm.cmd run db:test
```

La única consulta real que ejecutará este comando, cuando haya credenciales, es `SELECT 1 AS connection_ok`. No ejecuta DDL, DML ni migraciones.

- Conexión correcta: informa que `SELECT 1` respondió y devuelve código 0.
- Sin credenciales: solicita configurar las dos variables, sin intentar conectarse, y devuelve código 1.
- Usuario root: solicita usar una cuenta dedicada y devuelve código 1.
- Fallo de servicio, permisos, autenticación o respuesta inesperada: muestra un mensaje general sin credenciales y devuelve código 1.
- Siempre intenta cerrar el pool al terminar.

Las pruebas unitarias de consultas, transacciones y `CALL` usan dobles del conector. No sustituyen una comprobación futura de integración contra MariaDB ni implican que se hayan creado procedimientos.

## DBeaver Community

Obtenerlo desde [DBeaver Community](https://dbeaver.io/download/). Crear una conexión de tipo MariaDB y completar host, puerto y nombre de base de acuerdo con `.env`. Introducir usuario y contraseña únicamente en la configuración local de la herramienta; verificar la conexión manualmente cuando se haya autorizado y preparado la cuenta.

DBeaver no inicia junto a Express y no es una dependencia npm. No conectar con una cuenta administrativa desde el código de la web. No publicar el puerto de la BD por el hecho de usar DBeaver.

## Futuro alojamiento

Antes de desplegar, confirmar versión MariaDB, acceso desde Node.js, límites de conexiones, nombres sensibles a mayúsculas, backups privados y requisitos de TLS. Si el proveedor exige TLS remoto, incorporar la configuración de certificados correspondiente y verificarla; esta etapa usa conexión local. Mantener los futuros SQL de estructura en Git y los respaldos/datos fuera del repositorio.
