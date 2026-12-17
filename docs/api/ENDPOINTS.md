# API y rutas públicas

Origen local: `http://localhost:3000`. Prefijo REST: `/api/v1`.

## Salud HTTP

`GET /api/v1/health` devuelve HTTP 200:

```json
{
  "success": true,
  "message": "Servidor EDSA Industrial funcionando correctamente"
}
```

No consulta MariaDB ni informa credenciales, versiones internas o datos de empleados. Para comprobar BD se usa el comando separado `npm run db:test`.

## Identificación de API

`GET /api/v1` devuelve HTTP 200:

```json
{
  "success": true,
  "message": "API EDSA Industrial",
  "version": "v1"
}
```

## Landing y compatibilidad

`GET /`, `/index.html`, `/NuestroEquipo.html`, `/Servicios.html`, `/Proyectos.html` y `/Contacto.html` entregan el HTML corporativo. Las cuatro páginas secundarias también son accesibles desde `/pages/`.

Los recursos actuales usan `/css/`, `/js/` y `/assets/{images,videos,models}/`. Se conservan alias para los CSS/JS originales de la raíz, `/img/` y `/models/`. `/favicon.ico` responde 204 porque no se recibió un icono original. No se sirve la raíz del repositorio.

El formulario de contacto abre WhatsApp en el navegador; no existe un endpoint de envío ni se almacenan sus datos en la API.

## Rutas reservadas

`GET /checador` y `GET /administracion` devuelven HTTP 501:

```json
{
  "success": false,
  "message": "Este módulo está reservado para una etapa posterior.",
  "code": "MODULE_NOT_IMPLEMENTED"
}
```

No incluyen interfaces, autenticación, empleados ni lógica de asistencia. No hay enlaces nuevos a estos módulos en la landing.

## Errores

Formato común:

```json
{
  "success": false,
  "message": "Recurso no encontrado.",
  "code": "NOT_FOUND"
}
```

| Estado      | Código                   | Condición                                           |
| ----------- | ------------------------ | --------------------------------------------------- |
| 400         | `INVALID_JSON`           | JSON mal formado                                    |
| 400         | `VALIDATION_ERROR`       | Validación Zod de una futura ruta                   |
| 400/403/415 | `INVALID_REQUEST`        | Solicitud, ruta estática o codificación no admitida |
| 403         | `ORIGIN_NOT_ALLOWED`     | Origen fuera de la lista CORS configurada           |
| 404         | `NOT_FOUND`              | Recurso o método sin ruta                           |
| 413         | `PAYLOAD_TOO_LARGE`      | Cuerpo mayor al límite                              |
| 429         | `RATE_LIMIT_EXCEEDED`    | Límite por IP agotado                               |
| 500         | `INTERNAL_ERROR`         | Error imprevisto sin detalles internos              |
| 501         | `MODULE_NOT_IMPLEMENTED` | Módulo reservado                                    |

No existen endpoints que consulten BD en esta etapa. La capa interna ya contempla errores 503 por configuración o disponibilidad de MariaDB para futuras rutas; no son un chequeo de conexión disponible por HTTP.

Todas las respuestas incluyen `X-Request-ID`, generado por el servidor. Los errores no hacen eco del cuerpo, las credenciales, SQL ni stack traces.

## Límites y acceso desde navegadores

`/api` admite cuerpos JSON y URL encoded de hasta `16kb` por defecto. El rate limit predeterminado es de 100 solicitudes por IP en quince minutos; devuelve cabeceras estándar de límite y `Retry-After` al agotarse. La landing no tiene ese límite. El estado es local al proceso y se reinicia con él.

Sin `CORS_ORIGINS`, los navegadores usan el mismo origen y no se emiten cabeceras que concedan acceso externo. Al configurar una lista se aceptan únicamente los orígenes exactos allí presentes y las solicitudes sin cabecera Origin. Incluir los orígenes de frontend necesarios; no utilizar `*`. No se habilitan credenciales CORS. La lista no es un mecanismo de autenticación.

Los métodos preflight permitidos son GET, HEAD, POST, PUT, PATCH, DELETE y OPTIONS, aunque sólo GET/HEAD tienen rutas implementadas actualmente. Las cabeceras previstas son Content-Type y Authorization. Ninguna de estas reservas crea endpoints de negocio.
