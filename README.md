# EDSA Industrial

Plataforma empresarial en su primera etapa: conserva la página corporativa existente y prepara un backend REST para incorporar gradualmente administración y control de asistencia. La landing mantiene HTML, CSS y JavaScript, su contenido, identidad visual y diseño responsive.

## Inicio rápido en Windows

Requisitos: Node.js **24 LTS** y npm **11**. MariaDB **11.4** y DBeaver Community se utilizarán para la futura base de datos; **no son necesarios para abrir la web**.

Desde la raíz de EDSA:

```powershell
npm install
npm run dev
```

Abrir <http://localhost:3000>. Para detener el proceso, usar `Ctrl+C`.

En equipos donde PowerShell bloquea `npm.ps1`, utilizar `npm.cmd install` y `npm.cmd run dev`, o una terminal de Símbolo del sistema. No hace falta cambiar la política de ejecución de Windows.

El archivo `.env` local ya se preparó con credenciales vacías. Si se obtiene una copia nueva del proyecto y no existe, crearlo **sin sobrescribir otro**:

```powershell
if (-not (Test-Path -LiteralPath .env)) { Copy-Item -LiteralPath .env.example -Destination .env }
```

## Tecnologías y dependencias

Backend con ES Modules y Express 5; mysql2/promise para MariaDB; dotenv para configuración; Helmet para cabeceras; cors para orígenes explícitos; express-rate-limit para límites de API y Zod para validación.

Desarrollo: nodemon, ESLint, Prettier, Supertest y el módulo `node:test`. `@eslint/js` y `globals` proporcionan las reglas y los entornos de ESLint. Las versiones directas están fijadas en `package.json`; `package-lock.json` conserva la resolución completa. Se fijó nodemon 3.1.11 porque 3.1.14 introducía una dependencia de minimatch con avisos de seguridad en la auditoría de esta entrega.

Frontend conservado: Bootstrap 5.3.0, AOS 2.3.1, Font Awesome 6.5.1, Montserrat desde Google Fonts, Google Tag Manager y model-viewer 3.4.0. Se siguen cargando desde sus proveedores originales; se requiere Internet para esos recursos. No se incorporó un framework de frontend.

## Arquitectura y estructura

Un proceso Express sirve la landing y la API desde el mismo origen. Las futuras operaciones seguirán la separación **rutas → validadores/middlewares → controladores → servicios → repositorios → MariaDB**. La lógica de negocio y las consultas no deben incorporarse al HTML ni a las rutas.

```text
EDSA/
├── frontend/
│   ├── landing-page/
│   │   ├── index.html
│   │   ├── pages/              # Contacto, NuestroEquipo, Proyectos, Servicios
│   │   ├── css/                # Las cinco hojas originales
│   │   ├── js/                 # common, flip, team y contact
│   │   └── assets/
│   │       ├── images/         # 31 WebP y 2 PNG originales
│   │       ├── videos/         # 3 MP4 originales
│   │       ├── models/         # logo.glb original
│   │       ├── icons/
│   │       └── fonts/
│   ├── checador/               # css/, js/, assets/ reservados
│   ├── administracion/         # css/, js/, assets/ reservados
│   └── shared/                 # css/, js/, components/ reservados
├── backend/src/
│   ├── config/                # Entorno, seguridad y pool diferido
│   ├── controllers/
│   ├── routes/
│   ├── services/              # Reservado
│   ├── repositories/          # Reservado
│   ├── middlewares/
│   ├── validators/
│   ├── utils/
│   ├── scripts/               # Prueba de conexión independiente
│   ├── app.js
│   └── server.js
├── database/
│   ├── schemas/
│   ├── tables/
│   ├── procedures/
│   ├── views/
│   ├── functions/
│   ├── triggers/
│   ├── migrations/
│   └── seeds/
├── tests/                     # unit/, integration/
├── tools/                     # Comprobación opcional con Chromium
├── docs/                      # arquitectura/, instalacion/, base-de-datos/, api/
├── .env                       # Sólo local; ignorado por Git
├── .env.example
├── .gitignore
├── eslint.config.js
├── .prettierrc.json
├── .prettierignore
├── package.json
├── package-lock.json
└── README.md
```

Los directorios reservados contienen `.gitkeep`. `assets/models/` se añadió para conservar el modelo 3D existente. No hay tablas, migraciones, procedimientos ni datos de empleados.

## Configuración

`.env.example` contiene la referencia completa. Nunca enviar `.env` a Git ni al navegador. Las variables del proceso tienen prioridad sobre el archivo local.

| Variable                   | Valor inicial / finalidad                                           |
| -------------------------- | ------------------------------------------------------------------- |
| `NODE_ENV`                 | `development`; también admite `test` y `production`                 |
| `HOST`                     | `127.0.0.1`; escucha sólo local inicialmente                        |
| `PORT`                     | `3000`                                                              |
| `DB_HOST`, `DB_PORT`       | `127.0.0.1`, `3306`                                                 |
| `DB_NAME`                  | `EDSA`; no se crea automáticamente                                  |
| `DB_USER`, `DB_PASSWORD`   | Vacíos; completar manualmente con un usuario dedicado               |
| `DB_CONNECTION_LIMIT`      | `10`                                                                |
| `CORS_ORIGINS`             | Vacío: mismo origen. Lista exacta separada por comas si se necesita |
| `API_RATE_LIMIT_WINDOW_MS` | `900000` (15 minutos)                                               |
| `API_RATE_LIMIT_MAX`       | `100` solicitudes por IP y ventana, sólo para `/api`                |
| `REQUEST_BODY_LIMIT`       | `16kb`; opciones: `16kb`, `32kb`, `64kb`, `100kb`, `1mb`            |

Zod verifica la configuración al arrancar sin mostrar los valores inválidos. Cambiar `.env` reinicia nodemon. La configuración de MariaDB no abre conexiones durante el arranque.

## Comandos

| Comando                | Función                                                                         |
| ---------------------- | ------------------------------------------------------------------------------- |
| `npm run dev`          | Desarrollo con reinicio automático                                              |
| `npm start`            | Servidor sin nodemon                                                            |
| `npm test`             | Pruebas unitarias y de integración, sin base de datos real                      |
| `npm run lint`         | ESLint                                                                          |
| `npm run format`       | Prettier; preserva el formato del HTML y CSS original                           |
| `npm run format:check` | Verificar formato sin escribir                                                  |
| `npm run db:test`      | Probar `SELECT 1`; termina con código 1 si falta configurar o falla la conexión |
| `npm run test:browser` | Chrome/Edge sin ventana: escritorio, móvil y formulario interceptado            |
| `npm audit`            | Consultar avisos de seguridad; no aplicar `--force` automáticamente             |

Después de la instalación inicial puede usarse `npm ci` para reproducir exactamente el lockfile. El navegador de pruebas es opcional y no se instala como dependencia: en otro equipo definir `BROWSER_PATH` con la ruta de Chromium si no se detecta Chrome o Edge.

## Rutas disponibles

| Método y ruta                       | Resultado                                         |
| ----------------------------------- | ------------------------------------------------- |
| `GET /` y `/index.html`             | Página inicial                                    |
| `GET /NuestroEquipo.html`           | Equipo                                            |
| `GET /Servicios.html`               | Servicios                                         |
| `GET /Proyectos.html`               | Proyectos y modelo 3D                             |
| `GET /Contacto.html`                | Contacto y formulario original de WhatsApp        |
| `GET /api/v1`                       | Identificación de la API                          |
| `GET /api/v1/health`                | Salud del servidor HTTP, independiente de MariaDB |
| `GET /checador` y `/administracion` | HTTP 501: módulos reservados                      |

La web usa `/css/`, `/js/` y `/assets/`. Las URL antiguas de hojas, scripts, `/img/` y `/models/` tienen alias sin duplicar archivos. Ver [contratos y errores](docs/api/ENDPOINTS.md).

## MariaDB y DBeaver

Consultar [la configuración de MariaDB](docs/base-de-datos/CONFIGURACION_MARIADB.md). El pool utiliza utf8mb4, consultas preparadas, liberación de conexiones y soporte de transacciones y `CALL`. No se conecta hasta que se solicita una operación de BD. El usuario `root` se rechaza en esa capa.

Completar `DB_USER` y `DB_PASSWORD` sólo cuando se haya preparado un usuario de aplicación y confirmado la base `EDSA`. DBeaver Community es una herramienta externa de administración, no una dependencia del servidor. Esta etapa no crea usuarios, bases, tablas ni procedimientos y no ejecuta migraciones.

## Conservación y pendientes

Los 50 archivos originales se inventariaron y reorganizaron. Las imágenes, videos y modelo mantienen sus bytes; las reglas de las cinco hojas CSS se conservaron, con un único ajuste de ruta en `Servicios.css`.

El original referencia **`img/tu-video-logo.mp4`**, archivo que no se recibió. El elemento de video de portada conserva su espacio y la ruta prevista en `data-pending-src`, sin solicitar un archivo inexistente ni sustituir contenido. Cuando se aporte el clip correcto, guardarlo en `frontend/landing-page/assets/videos/tu-video-logo.mp4` y cambiar `data-pending-src` por `src`. El logo de respaldo que apuntaba al ausente `ENSA.png` usa el `ENSA.webp` existente.

Los resultados completos y los cambios por archivo están en [la entrega de esta etapa](docs/ENTREGA_ETAPA_1.md). Sigue pendiente comprobar la conexión real con credenciales de aplicación.

## Convenciones y seguridad

- Mantener JavaScript con ES Modules en el backend y comentarios útiles en español. Los scripts clásicos del frontend mantienen su modo de carga original.
- Usar `res.locals.validated` después del middleware Zod y enviar valores SQL mediante parámetros; no concatenar datos de solicitudes.
- Mantener el contenido empresarial y probar navegación y responsive después de tocar la landing.
- `.gitattributes` conserva los bytes de HTML/CSS heredados y medios al clonar; el código nuevo utiliza LF.
- Los archivos estáticos se limitan a `frontend/landing-page`; backend, docs, tests, dependencias y variables quedan fuera.
- Helmet usa una CSP con proveedores revisados y hashes de los scripts inline actuales. No se permiten scripts inline arbitrarios. Al editar scripts inline, reiniciar el servidor; nodemon observa los HTML.
- Los estilos inline existentes se permiten para conservar la página. Revisar la CSP si cambia Google Tag Manager o se añade un proveedor.
- CORS permanece sin habilitar accesos externos salvo lista expresa. CORS no sustituye autenticación ni autorización.
- Los errores públicos y los registros no incluyen SQL, contraseñas, cuerpos de solicitud ni errores internos del conector.
- No versionar uploads, respaldos, registros ni datos biométricos. Los futuros scripts `.sql` sí podrán versionarse.
- No se captura cámara, imágenes ni biometría. El formulario de contacto mantiene su envío directo a WhatsApp; no guarda datos en este backend.

## Próximas etapas

Definir primero requisitos, permisos y diseño de datos. Quedan por desarrollar usuarios, roles, empleados, empresas/obras, asignaciones, horarios, asistencia/entradas/salidas, dispositivos autorizados, incidencias/retardos, reportes/Excel e historial de modificaciones.

El futuro checador deberá considerar teléfono de empresa autorizado, HTTPS, identidad y presencia real, prevención de duplicados, hora del servidor, cortes de datos móviles, sincronización, privacidad biométrica y un método alternativo de registro. Esta entrega sólo documenta esas necesidades.

## Despliegue futuro

Antes de publicar en Hostinger, confirmar que el plan contratado admite el runtime Node.js elegido, la versión de MariaDB requerida y la conectividad del conector. Revisar la [guía oficial de Node.js en Hostinger](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/).

La aplicación no necesita compilación. El comando de arranque es `npm start`; configurar `NODE_ENV=production`, el `PORT` proporcionado por la plataforma y `HOST=0.0.0.0` si el alojamiento lo requiere. Guardar secretos en el entorno del servicio. Antes de exponer la API, ajustar la confianza de proxy según la infraestructura real, revisar HTTPS, TLS hacia BD y los límites por IP. En varios procesos se necesitará un almacén compartido de rate limiting. No usar nodemon en producción.

No se realizaron commits, push, cambios de remoto ni despliegues.

## Documentación técnica

- [Arquitectura](docs/arquitectura/ARQUITECTURA.md)
- [Instalación local](docs/instalacion/INSTALACION_LOCAL.md)
- [MariaDB y DBeaver](docs/base-de-datos/CONFIGURACION_MARIADB.md)
- [API](docs/api/ENDPOINTS.md)
- [Inventario de originales y destinos](docs/arquitectura/INVENTARIO_ORIGINAL.json)
- [Entrega y validación](docs/ENTREGA_ETAPA_1.md)
