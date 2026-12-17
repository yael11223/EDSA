# Arquitectura de EDSA Industrial

## Alcance de la etapa 1

La página empresarial sigue siendo HTML, CSS y JavaScript. Express sirve su contenido y una API versionada desde un mismo proceso y origen. Los directorios de checador, administración y recursos compartidos son reservas sin interfaces ni lógica de negocio.

```mermaid
flowchart LR
    Browser[Navegador] --> Server[Express]
    Server --> Landing[Landing HTML / CSS / JS]
    Server --> API[API /api/v1]
    API --> Health[Estado HTTP]
    Future[Futuras rutas] -.-> Validators[Validadores y permisos]
    Validators -.-> Controllers[Controladores]
    Controllers -.-> Services[Servicios]
    Services -.-> Repositories[Repositorios]
    Repositories -.-> Pool[mysql2/promise]
    Pool -.-> MariaDB[MariaDB 11.4]
```

Las líneas discontinuas representan capas previstas; no hay acceso HTTP a la base de datos en esta entrega. La comprobación de BD se ejecuta por separado desde la consola.

## Responsabilidades

| Ruta                                   | Responsabilidad                                                 |
| -------------------------------------- | --------------------------------------------------------------- |
| `backend/src/config/env.js`            | Cargar `.env` desde una ruta estable y validar el entorno       |
| `backend/src/validators/env-schema.js` | Tipos, límites y orígenes permitidos mediante Zod               |
| `backend/src/config/security.js`       | Helmet y CSP según los recursos corporativos actuales           |
| `backend/src/config/database.js`       | Pool diferido, parámetros, transacciones, CALL y cierre         |
| `backend/src/routes/`                  | Contratos y montaje de rutas; compatibilidad de URL estáticas   |
| `backend/src/controllers/`             | Respuestas HTTP; actualmente sólo salud                         |
| `backend/src/middlewares/`             | Validación común, errores y 404                                 |
| `backend/src/services/`                | Casos de uso futuros; sin implementación                        |
| `backend/src/repositories/`            | Consultas y acceso a procedimientos futuros; sin implementación |
| `backend/src/utils/`                   | Errores públicos, registros sanitizados y rutas de archivos     |
| `backend/src/app.js`                   | Composición de Express sin escuchar puertos                     |
| `backend/src/server.js`                | Arranque HTTP, señales y cierre del pool                        |
| `backend/src/scripts/test-database.js` | Verificación aislada y de sólo lectura                          |

`createApp()` permite probar HTTP sin iniciar el servidor permanente. No crear una conexión de MariaDB desde módulos del frontend. Las futuras rutas deberán pasar por validación, autenticación y permisos antes de ejecutar operaciones de negocio.

## Organización de los originales

Se registraron 50 archivos: cinco HTML, cinco CSS, tres JS, 31 WebP, dos PNG, tres MP4 y un GLB. [El inventario](INVENTARIO_ORIGINAL.json) indica ubicación original, destino, tamaño y SHA-256. Los medios no se recomprimieron ni renombraron.

La página inicial permanece en `frontend/landing-page/index.html`; las otras cuatro viven en `pages/`. Las referencias HTML son rutas desde la raíz HTTP, por lo que funcionan tanto desde la URL histórica como desde `/pages/`. La única referencia relativa de CSS se ajustó a `../assets/images/5113.webp`.

`landing.js` conserva `/NuestroEquipo.html`, `/Servicios.html`, `/Proyectos.html`, `/Contacto.html`, los CSS/JS raíz y los prefijos `/img` y `/models`. Los alias apuntan a una única copia física. El servidor no publica `frontend/shared`, `frontend/checador` ni `frontend/administracion`.

No se detectaron archivos idénticos por SHA-256. Los recursos no utilizados se conservaron porque pueden pertenecer a actualizaciones de la página. El controlador duplicado de repetición de videos en `flip.js` se centralizó en `common.js`.

## Seguridad y errores

- `trust proxy` permanece deshabilitado en local. No aceptar cabeceras de proxy sin conocer la topología real.
- Helmet permite sólo los proveedores observados: jsDelivr, unpkg, cdnjs, Google Fonts, Google Tag Manager y el recurso model-viewer desde ajax.googleapis.com. La CSP contempla gstatic para recursos del visor y los destinos analíticos indicados en su configuración.
- Los scripts inline propios usan hashes SHA-256 calculados al arrancar, normalizando CRLF. Los estilos inline existentes se conservan con una excepción específica para estilos.
- HTTP local no se fuerza a HTTPS. En `production` se habilitan HSTS y `upgrade-insecure-requests`; configurar TLS antes de ese cambio.
- CORS está inactivo con la lista vacía. Una lista explícita sólo admite orígenes completos HTTP/HTTPS, sin comodines, credenciales, rutas ni barra final.
- Los cuerpos se limitan inicialmente a 16 KB y la API tiene un límite por IP de 100 solicitudes por 15 minutos. El almacén de límites es memoria del proceso.
- Cada respuesta recibe `X-Request-ID`. Los registros de errores contienen únicamente evento, código controlado y ese identificador. No incluyen datos enviados por el cliente ni mensajes del conector.
- La API y los 404 devuelven JSON. Los errores de MariaDB se traducen a errores públicos sin detalles internos.
- `SIGINT` y `SIGTERM` cierran el servidor y el pool; hay un plazo máximo de diez segundos para completar el cierre. Una terminación forzada por el sistema operativo no permite ejecutar limpieza.

## Contrato de acceso a datos

El singleton `database` expone `query(sql, parameters)`, `withTransaction(work)`, `callProcedure(name, parameters)` y `close()`. Esas funciones no están expuestas como endpoints.

`query` usa `execute`, con parámetros preparados en el servidor. El pool presta y recupera automáticamente conexiones para consultas simples. `withTransaction` reserva una conexión, inicia la transacción, confirma o revierte el trabajo y libera en `finally`, incluso si falla la reversión. La función de trabajo debe usar esa conexión para todas sus consultas, no abrir otra a través del pool.

`callProcedure` valida el nombre del procedimiento como identificador simple y mantiene los conjuntos de resultados devueltos por `CALL`. No admite nombres procedentes de una solicitud sin una lista de procedimientos autorizados en el futuro repositorio. No se definieron firmas de procedimientos ni estructura de datos.

La configuración utiliza utf8mb4, fechas del conector en UTC, múltiples sentencias deshabilitadas y cola acotada. No hay política de fecha/hora de asistencia implementada todavía.

## Crecimiento previsto

Los límites de módulos futuros son: identidad/roles/permisos; empleados; empresas/obras/asignaciones; horarios/jornadas; asistencia/entradas/salidas; autorización de dispositivos; biometría/presencia; incidencias/retardos; reportes/exportación Excel e historial de cambios. Las tablas, relaciones y contratos de esos módulos se definirán después.

Para el teléfono corporativo y datos móviles se deberá diseñar:

1. Alta y revocación de dispositivos, sesiones y acceso administrativo.
2. HTTPS, verificación de identidad y presencia real; evaluar el método alternativo de registro.
3. Uso de hora oficial del servidor y reglas ante reloj local incorrecto.
4. Prevención de duplicados e idempotencia de sincronizaciones.
5. Tratamiento de pérdida de red, datos pendientes, reintentos y resolución de conflictos.
6. Protección, minimización, acceso y conservación de datos biométricos.
7. Registro de auditoría sin volcar información biométrica ni secretos en logs.

No se instalaron modelos de IA ni se añadió acceso a cámara, sincronización o captura biométrica.

## Deuda heredada y límites

El video de portada faltante está registrado en el README; no se sustituyó por otro contenido. Se conservan reglas CSS repetidas y detalles de sintaxis heredados (un separador decorativo suelto en `NuestroEquipo.css` y un comentario final sin cierre en `Proyectos.css`). Su limpieza requiere revisar la cascada visual y queda fuera de la reorganización para mantener el resultado original.

El contenido y destino de los enlaces de correo empresarial se conservaron aunque algunos textos difieren del `mailto`. Corresponde a la empresa confirmar esos datos antes de editarlos.

Para Hostinger: revisar runtime, versión y conectividad de BD, TLS, secretos, comando `npm start`, dirección de escucha, `PORT`, señales y confianza en el proxy real. No asumir que las características de un plan son las de otro. Revisar [la guía del proveedor](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/) antes de preparar un despliegue.
