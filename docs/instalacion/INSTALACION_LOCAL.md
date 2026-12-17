# Instalación local en Windows

## Requisitos

- Node.js 24 LTS con npm 11. Verificar con `node --version` y `npm.cmd --version`. Consultar [las versiones soportadas de Node.js](https://nodejs.org/en/about/previous-releases).
- MariaDB Server 11.4 sólo cuando se quiera probar la BD.
- DBeaver Community para administración externa opcional.
- Git para revisar cambios; no es necesario modificar remotos ni publicar.

La entrega se comprobó con Node.js 24.18.0, npm 11.16.0 y el ejecutable MariaDB 11.4.14. El servicio MariaDB estaba en ejecución, pero no se intentó autenticar con cuentas del equipo.

## Preparación

Abrir una terminal en `C:\Users\yael9\OneDrive\Documents\EDSA` y ejecutar:

```powershell
npm.cmd install
if (-not (Test-Path -LiteralPath .env)) { Copy-Item -LiteralPath .env.example -Destination .env }
npm.cmd run dev
```

`npm.cmd` evita el bloqueo de `npm.ps1` que existe en este equipo. En Símbolo del sistema puede usarse `npm` directamente. No se modificó la política de ejecución de PowerShell.

El comando `npm ci` es útil para reproducir exactamente `package-lock.json` en una instalación limpia. Usar `npm install` al cambiar dependencias y revisar ambos archivos de paquete.

## Uso y comprobación

Abrir <http://localhost:3000>. Para comprobar la API desde otra terminal:

```powershell
Invoke-RestMethod -Uri http://localhost:3000/api/v1/health
```

El resultado incluye `success: true` y el mensaje de servidor funcionando. Esto confirma HTTP; no confirma una conexión a MariaDB.

Nodemon observa `backend/src`, `.env` y los HTML/JS de la landing. Al actualizar el HTML recalcula los hashes de CSP tras reiniciar. Los CSS se vuelven a servir al recargar el navegador. Para terminar, usar `Ctrl+C`.

Para ejecutar sin vigilancia de archivos:

```powershell
npm.cmd start
```

Si el puerto 3000 está ocupado, cerrar el otro proceso que sea propio o cambiar `PORT` en `.env`. No detener procesos desconocidos. Cambiar `HOST` a `0.0.0.0` expone la escucha en otras interfaces; la configuración inicial usa sólo loopback.

## Pruebas

```powershell
npm.cmd test
npm.cmd run lint
npm.cmd run format:check
npm.cmd audit
npm.cmd run db:test
```

Las pruebas automatizadas no necesitan una BD real y usan valores ficticios cuando prueban el conector. `db:test` es independiente: falla de manera comprensible mientras `DB_USER` y `DB_PASSWORD` estén vacíos. Consultar [la configuración de BD](../base-de-datos/CONFIGURACION_MARIADB.md) antes de completarlos.

La comprobación visual es opcional:

```powershell
npm.cmd run test:browser
```

Requiere Chrome o Edge instalado en una ruta detectada; puede definirse `BROWSER_PATH` para otro Chromium. Utiliza un perfil temporal independiente, dos anchos (1440 y 390 px) y un servidor en un puerto local libre. No cambia el perfil de navegación del usuario.

Las solicitudes analíticas se bloquean sólo durante la prueba. `window.open` se intercepta antes de comprobar el formulario con texto ficticio: no se abre WhatsApp. Las capturas y el reporte local quedan en `.verification/after/`, ignorado por Git. La opción `--baseline` de la herramienta se utilizó antes de mover los originales y no debe ejecutarse sobre la estructura reorganizada.

## Problemas conocidos

| Síntoma                                          | Acción                                                                   |
| ------------------------------------------------ | ------------------------------------------------------------------------ |
| PowerShell bloquea `npm.ps1`                     | Usar `npm.cmd` o Símbolo del sistema                                     |
| Puerto ocupado                                   | Ajustar `PORT` o cerrar el proceso propio que lo usa                     |
| Fuentes, iconos o animaciones externas no cargan | Revisar Internet y acceso a los CDN originales                           |
| Error de variable de entorno                     | Revisar únicamente las variables nombradas, sin compartir contraseñas    |
| Error de conexión a BD                           | Revisar servicio, host, puerto, base y usuario dedicado; no usar root    |
| Video de portada vacío                           | Falta el clip original indicado en README; no es un fallo de instalación |
| Nuevos recursos bloqueados por CSP               | Revisar el proveedor y ajustar la política conscientemente               |

## Git en este equipo

`git rev-parse --show-toplevel` devuelve `C:/Users/yael9`, no la carpeta EDSA. Inicialmente los archivos de EDSA no estaban versionados en ese repositorio padre.

Limitar las inspecciones al proyecto:

```powershell
git status --short -- .
git diff -- .
```

No ejecutar un `git add .` desde la carpeta de usuario. Esta entrega no inicializa otro repositorio, no cambia remotos, no hace commits, no envía archivos y no despliega. `.env`, `node_modules` y `.verification` están ignorados; los scripts `.sql` futuros no lo están.
