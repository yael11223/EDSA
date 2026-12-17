# Entrega de la etapa 1 — EDSA Industrial

## Resultado

La landing original está organizada bajo `frontend/landing-page` y funciona con Express en `http://localhost:3000`. El backend REST arranca sin credenciales de MariaDB. Checador y administración tienen directorios reservados y respuestas HTTP 501, sin interfaces ni lógica de negocio.

Se conservaron textos empresariales, recursos, identidad visual, reglas CSS y comportamiento responsive. No se añadieron enlaces a los módulos futuros.

## Análisis inicial

Se encontraron 50 archivos originales: cinco HTML, cinco CSS, tres JS, 31 WebP, dos PNG, tres MP4 y un GLB. No había `package.json`, `.env`, README, configuración de backend ni un `.git` propio de EDSA. No se encontraron duplicados binarios por SHA-256.

Git resolvía a `C:/Users/yael9` y todos los archivos de EDSA aparecían sin seguimiento. Las comprobaciones posteriores se limitaron al directorio EDSA. No se modificaron configuración Git, remotos, staging ni historial.

Las dependencias externas originales son Bootstrap 5.3.0, AOS 2.3.1, Font Awesome 6.5.1, Google Fonts/Montserrat, Google Tag Manager y model-viewer 3.4.0. El único formulario existente abre WhatsApp; no tenía un servicio backend.

Incidencias iniciales: `img/ENSA.png` no existía, faltaba `img/tu-video-logo.mp4`, había anclas rotas en Contacto/Servicios/Proyectos, un cierre `</script>` sobrante en inicio y un controlador de video duplicado entre common/flip. El mensaje de WhatsApp no codificaba correctamente los caracteres reservados de una URL.

## Archivos reorganizados y modificados

El [inventario por archivo](arquitectura/INVENTARIO_ORIGINAL.json) conserva ubicación original, destino, tamaño y SHA-256. En los HTML también registra una huella del texto empresarial, verificada mediante pruebas.

| Originales                                                        | Destino y modificación                                                                                              |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `index.html`                                                      | `frontend/landing-page/index.html`; rutas y cierre de script; ruta del video ausente guardada en `data-pending-src` |
| `Contacto.html`                                                   | `frontend/landing-page/pages/Contacto.html`; rutas, enlace Inicio y extracción del script de WhatsApp               |
| `NuestroEquipo.html`                                              | `frontend/landing-page/pages/NuestroEquipo.html`; rutas                                                             |
| `Proyectos.html`                                                  | `frontend/landing-page/pages/Proyectos.html`; rutas y ancla Proyectos                                               |
| `Servicios.html`                                                  | `frontend/landing-page/pages/Servicios.html`; rutas y enlace Servicios                                              |
| `style.css`, `Contacto.css`, `NuestroEquipo.css`, `Proyectos.css` | `frontend/landing-page/css/`; contenido binario idéntico                                                            |
| `Servicios.css`                                                   | `frontend/landing-page/css/`; sólo cambió la ruta de su imagen de fondo                                             |
| `common.js`                                                       | `frontend/landing-page/js/`; guardia del navbar y manejo de promesas de reproducción                                |
| `flip.js`                                                         | `frontend/landing-page/js/`; conserva tarjetas, centraliza videos y quita un listener vacío                         |
| `team.js`                                                         | `frontend/landing-page/js/`; elimina una asignación innecesaria detectada por ESLint, sin cambiar el carrusel       |
| `img/` — 33 imágenes                                              | `frontend/landing-page/assets/images/`; bytes y nombres conservados                                                 |
| `img/` — 3 videos                                                 | `frontend/landing-page/assets/videos/`; bytes y nombres conservados                                                 |
| `models/logo.glb`                                                 | `frontend/landing-page/assets/models/logo.glb`; bytes conservados                                                   |

Nueve originales recibieron cambios; los otros 41 mantienen sus bytes. No se descartaron recursos sin uso. Los directorios originales `img/` y `models/` se retiraron únicamente después de mover y comprobar todos sus archivos. Los alias HTTP mantienen los prefijos antiguos sin copias físicas.

## Archivos creados

- Raíz: `package.json`, `package-lock.json`, `.env.example`, `.env` local con credenciales vacías, `.gitignore`, `.gitattributes`, `eslint.config.js`, `.prettierrc.json`, `.prettierignore` y `README.md`.
- `backend/src/config/`: `env.js`, `database.js` y `security.js`.
- `backend/src/validators/`: `env-schema.js`.
- `backend/src/controllers/`: `health-controller.js`.
- `backend/src/routes/`: `api.js`, `landing.js` y `future-modules.js`.
- `backend/src/middlewares/`: `validate.js` y `error-handler.js`.
- `backend/src/utils/`: `app-error.js`, `logger.js` y `paths.js`.
- Backend: `app.js`, `server.js` y `scripts/test-database.js`.
- Frontend: `js/contact.js`, con el destino original de WhatsApp, codificación del mensaje y aislamiento de la ventana abierta.
- Pruebas: `tests/unit/env.test.js`, `database.test.js`, `middlewares.test.js` y `tests/integration/app.test.js`.
- Herramienta opcional: `tools/browser-check.js`, que usa Chromium instalado sin dependencias adicionales.
- Documentación: `docs/arquitectura/ARQUITECTURA.md`, `INVENTARIO_ORIGINAL.json`, `docs/instalacion/INSTALACION_LOCAL.md`, `docs/base-de-datos/CONFIGURACION_MARIADB.md`, `docs/api/ENDPOINTS.md` y este informe.
- `.gitkeep` en los directorios reservados de frontend, servicios/repositorios y las ocho carpetas SQL de `database/`.

La estructura definitiva completa se describe en el [README](../README.md). El material de verificación local queda en `.verification/`, ignorado por Git; no es parte del contenido servido.

## Dependencias instaladas

| Producción         | Versión |
| ------------------ | ------- |
| express            | 5.3.0   |
| mysql2             | 3.27.0  |
| dotenv             | 18.0.10 |
| helmet             | 9.0.0   |
| cors               | 2.8.6   |
| express-rate-limit | 8.7.6   |
| zod                | 4.6.7   |

| Desarrollo | Versión |
| ---------- | ------- |
| nodemon    | 3.1.11  |
| eslint     | 10.17.0 |
| @eslint/js | 10.0.1  |
| globals    | 17.15.0 |
| prettier   | 3.10.3  |
| supertest  | 7.3.2   |

Se generó y conservó el lockfile. El proyecto es privado y usa ES Modules. Se verificaron Node.js 24.18.0 y npm 11.16.0. Nodemon se fijó en 3.1.11 tras detectar dos avisos moderados asociados a minimatch en la resolución de nodemon 3.1.14; la auditoría final devuelve cero vulnerabilidades. No se utilizó `npm audit fix --force`.

## Configuración entregada

- Un proceso HTTP con host/puerto configurables; inicialmente `127.0.0.1:3000`.
- API `/api/v1`, salud independiente en `/api/v1/health` y reservas en `/checador` y `/administracion`.
- Archivos estáticos limitados a la landing; alias de URL sin duplicación de medios.
- Helmet/CSP revisada, hashes para scripts inline y excepción para los estilos inline originales.
- CORS sin concesiones externas por defecto; lista exacta opcional.
- Rate limiting sólo de API, cuerpos de hasta 16 KB inicialmente y validación Zod reutilizable.
- Errores/404 JSON, identificador de petición y registros sin mensajes internos ni secretos.
- Pool mysql2 diferido con utf8mb4, parámetros, transacciones, liberación y soporte de CALL. No hay conexión de BD durante el arranque.
- Cierre de HTTP y pool mediante SIGINT/SIGTERM, con plazo máximo de diez segundos.
- Scripts de desarrollo, arranque, pruebas, lint, formato y prueba independiente de conexión.
- Exclusión de variables privadas, dependencias, logs, backups, uploads y biometría; los futuros `.sql` siguen admitidos en Git.

## Pruebas realizadas

| Comprobación                                        | Resultado y alcance                                                                                                                                                                    |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Instalación npm                                     | Completada; dependencias directas exactas y lockfile generado                                                                                                                          |
| `npm run dev` mediante `npm.cmd`                    | Arrancó en puerto 3000 sin credenciales de BD                                                                                                                                          |
| GET real a `/` y `/api/v1/health` en localhost:3000 | Ambos HTTP 200; HTML y JSON esperados                                                                                                                                                  |
| `npm start`                                         | Arranque comprobado en un puerto temporal; salud HTTP 200 y salida 0 tras un SIGTERM simulado en el proceso Node para verificar el cierre ordenado en Windows                          |
| `npm test`                                          | **32 pruebas aprobadas**, cero fallos y cero omitidas                                                                                                                                  |
| `npm run lint`                                      | Aprobado, sin errores                                                                                                                                                                  |
| `npm run format` y `format:check`                   | Ejecutados; formato conforme; HTML y CSS heredados excluidos de reescritura                                                                                                            |
| `npm audit`                                         | **Cero vulnerabilidades** en la revisión final                                                                                                                                         |
| Conservación de originales                          | Textos de cinco HTML y 37 medios verificados; cuatro CSS idénticos y Servicios.css equivalente al revertir sólo su ruta                                                                |
| Enlaces y recursos locales                          | HTTP válido para referencias HTML/CSS, anclas, modales y alias; soporte de rango de video comprobado                                                                                   |
| Archivos privados y traversal                       | `.env`, backend, database, docs, tests, dependencias, paquetes e intentos de traversal no son públicos                                                                                 |
| HTTP y seguridad                                    | Salud, índice, 404, 501, límite 429, cuerpos 413, JSON 400, CORS y CSP comprobados                                                                                                     |
| Datos y errores                                     | Parámetros, pool diferido, commit/rollback/release y CALL probados con dobles; sin tocar MariaDB                                                                                       |
| Navegador antes/después                             | Diez vistas por fase: cinco páginas × dos anchos (1440 y 390 px) con Chrome sin ventana                                                                                                |
| Funcionalidad en navegador                          | Bootstrap/AOS, imágenes cargadas, menú móvil, tarjetas, modales y validación del formulario comprobados                                                                                |
| Comparación visual                                  | Capturas de ambas fases; pares de escritorio/móvil inspeccionados. Sin diferencias en texto de cabecera, fuentes, colores, fondo o geometría de cabecera en las diez vistas comparadas |
| Recursos finales en navegador                       | Cero errores locales 404, cero excepciones JS y cero fallos externos no bloqueados en las diez vistas                                                                                  |
| Formulario WhatsApp                                 | Validación de obligatorios y texto ficticio con caracteres especiales; `window.open` interceptado, sin enviar mensajes                                                                 |
| MariaDB instalada                                   | Servicio en ejecución; ejecutable reportó 11.4.14                                                                                                                                      |
| `npm run db:test`                                   | Ejecutado; código 1 esperado y mensaje de configuración. No se intentó autenticar porque faltan usuario/contraseña                                                                     |
| Git                                                 | Revisado únicamente EDSA; archivos sin seguimiento según el estado inicial; `.env`, node_modules y evidencia ignorados                                                                 |

La prueba de navegador bloqueó expresamente Google Tag Manager y endpoints analíticos durante la verificación; no prueba entregas reales de analítica. Las capturas incluyen animaciones/videos que pueden variar en el tiempo, por lo que no se afirma identidad de todos los píxeles.

## Pendientes y acciones manuales

1. Configurar un usuario dedicado y la contraseña en `.env`, confirmar la base `EDSA` y repetir `npm run db:test`. No hay una prueba exitosa de conexión real en esta entrega.
2. Aportar el video original ausente de la portada. Su ruta prevista está conservada en `data-pending-src`; el README explica cómo activarla. No se sustituyó por otro clip.
3. Cuando se autorice mantenimiento visual, revisar la sintaxis y reglas CSS heredadas, además de confirmar con la empresa los textos/destinos de correo que ya diferían. Se conservaron para no cambiar la presentación ni el contenido.
4. Resolver la ubicación y estrategia del repositorio Git antes de un futuro commit: actualmente se hereda el repositorio de la carpeta de usuario. No se cambió en esta etapa.

No hay fallos pendientes de arranque, lint, pruebas automatizadas ni recursos locales solicitados por las páginas. La autenticación de BD y el medio que nunca se recibió siguen pendientes de información manual.

## Inicio del proyecto y siguiente etapa

```powershell
npm.cmd install
npm.cmd run dev
```

Abrir `http://localhost:3000`. `npm start` ejecuta el mismo servidor sin nodemon.

Antes de desarrollar asistencia, definir requisitos y el modelo de permisos/datos con la empresa. Después preparar SQL versionado y diseñar alta de dispositivos, HTTPS, identidad/presencia, sincronización e idempotencia, hora del servidor, protección biométrica y registro alternativo. Los módulos de negocio sólo están contemplados en documentación.

No se crearon credenciales reales, estructura o registros de BD. No se capturaron imágenes ni biometría. No se implementó checador ni administración. No se hicieron commits, push, cambios de remoto ni despliegues.
