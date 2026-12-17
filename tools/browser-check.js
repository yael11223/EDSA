import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

// Prueba real con Chromium instalado; no instala navegadores ni envía formularios.
const root = fileURLToPath(new URL('../', import.meta.url));
const baseline = process.argv.includes('--baseline');
const output = path.join(root, '.verification', baseline ? 'before' : 'after');
const browserPath =
  process.env.BROWSER_PATH ||
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  ].find(existsSync);
if (!browserPath) throw new Error('Define BROWSER_PATH con la ruta de Chromium, Chrome o Edge.');
await mkdir(output, { recursive: true });

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.mp4': 'video/mp4',
  '.glb': 'model/gltf-binary',
};

let server;
if (baseline) {
  server = http.createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const relative = pathname === '/' ? 'index.html' : pathname.slice(1);
      // El servidor temporal sólo permite los recursos originales inventariados.
      if (!/^(?:[^/]+\.(?:html|css|js)|img\/[^/]+|models\/logo\.glb)$/.test(relative)) {
        res.writeHead(404).end();
        return;
      }
      const file = path.resolve(root, relative);
      if (!file.startsWith(root)) throw new Error('Ruta inválida.');
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': mimeTypes[path.extname(file)] });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
} else {
  const { createApp } = await import('../backend/src/app.js');
  server = http.createServer(createApp());
}
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const profile = await mkdtemp(path.join(tmpdir(), 'edsa-browser-'));
const browser = spawn(
  browserPath,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { stdio: 'ignore', windowsHide: true },
);
browser.on('error', () => {});

let socket;
let messageId = 0;
const pending = new Map();
const events = [];
function command(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++messageId;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`Tiempo agotado: ${method}`));
    }, 20000);
    pending.set(id, {
      resolve: (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      reject: (error) => {
        clearTimeout(timer);
        reject(error);
      },
    });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await command('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
  return result.result.value;
}

const report = [];
try {
  let port;
  for (let attempt = 0; attempt < 150; attempt++) {
    try {
      port = Number(
        (await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0],
      );
      break;
    } catch {
      await delay(100);
    }
  }
  if (!port) throw new Error('No se pudo iniciar el navegador de pruebas.');
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const target = targets.find((entry) => entry.type === 'page');
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(String(event.data));
    if (message.id) {
      const task = pending.get(message.id);
      pending.delete(message.id);
      if (task) {
        if (message.error) task.reject(new Error(message.error.message));
        else task.resolve(message.result);
      }
    } else events.push(message);
  });
  await command('Page.enable');
  await command('Runtime.enable');
  await command('Network.enable');
  // Desactivar únicamente las solicitudes analíticas durante la prueba local.
  await command('Network.setBlockedURLs', {
    urls: ['*googletagmanager.com/*', '*google-analytics.com/*', '*analytics.google.com/*'],
  });
  for (const width of [1440, 390]) {
    await command('Emulation.setDeviceMetricsOverride', {
      width,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: width < 500,
    });
    for (const page of [
      'index.html',
      'NuestroEquipo.html',
      'Servicios.html',
      'Proyectos.html',
      'Contacto.html',
    ]) {
      events.length = 0;
      await command('Page.navigate', { url: `${origin}/${page}` });
      for (let attempt = 0; attempt < 100; attempt++) {
        if (await evaluate('document.readyState === "complete"')) break;
        await delay(100);
      }
      await evaluate('document.fonts.ready.then(() => true)');
      await delay(1800);
      // Inmovilizar animaciones para comparar geometría, fuentes y colores.
      await evaluate(`document.querySelectorAll('video').forEach(v => v.pause());
        if (window.bootstrap && document.querySelector('#team-carousel'))
          bootstrap.Carousel.getInstance(document.querySelector('#team-carousel'))?.pause();
        true`);
      const state = await evaluate(`(() => {
        const el = document.querySelector('h1, h2');
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return {
          title: document.title,
          heading: el.textContent.replace(/\\s+/g, ' ').trim(),
          headingStyle: { color: style.color, font: style.fontFamily, size: style.fontSize },
          headingRect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
          bodyBackground: getComputedStyle(document.body).backgroundImage,
          documentWidth: document.documentElement.scrollWidth,
          viewport: innerWidth,
          bootstrap: typeof window.bootstrap === 'object', aos: typeof window.AOS === 'object',
          images: [...document.images].map(i => ({ src: i.getAttribute('src'), loaded: i.complete && i.naturalWidth > 0 })),
          navigation: [...document.querySelectorAll('nav a')].map(a => ({ text: a.textContent.trim(), href: a.getAttribute('href') })),
          formValidEmpty: document.querySelector('form')?.checkValidity() ?? null,
        };
      })()`);
      if (page === 'Contacto.html') {
        // Interceptar window.open antes del envío: nunca abrir WhatsApp ni transmitir datos.
        state.form = await evaluate(`(() => {
          let opened;
          window.open = (...args) => { opened = args; return null; };
          document.getElementById('wa_nombre').value = 'Prueba & demostración';
          document.getElementById('wa_mensaje').value = 'Mensaje ficticio + # & sin envío';
          const form = document.getElementById('whatsappForm');
          const valid = form.checkValidity();
          form.requestSubmit();
          return { valid, opened };
        })()`);
        assert.equal(state.formValidEmpty, false);
        assert.equal(state.form.valid, true);
        assert.match(state.form.opened[0], /^https:\/\/wa\.me\//);
        if (!baseline) {
          assert.match(
            new URL(state.form.opened[0]).searchParams.get('text'),
            /Mensaje ficticio \+ # & sin envío/,
          );
        }
      }
      if (page === 'index.html') {
        state.flip = await evaluate(`(() => {
          const card = document.querySelector('.flip-card-service');
          card.click();
          return card.classList.contains('is-flipped');
        })()`);
        assert.equal(state.flip, true);
      }
      if (page === 'Servicios.html' || page === 'Proyectos.html') {
        state.modal = await evaluate(`(async () => {
          document.querySelector('[data-bs-toggle="modal"]').click();
          await new Promise(r => setTimeout(r, 450));
          const visible = !!document.querySelector('.modal.show');
          document.querySelector('.modal.show [data-bs-dismiss="modal"]')?.click();
          return visible;
        })()`);
        assert.equal(state.modal, true);
      }
      if (width === 390) {
        state.mobileMenu = await evaluate(`(async () => {
          document.querySelector('.navbar-toggler').click();
          await new Promise(r => setTimeout(r, 450));
          return document.getElementById('navbarNav').classList.contains('show');
        })()`);
        assert.equal(state.mobileMenu, true);
      }
      const screenshot = await command('Page.captureScreenshot', { format: 'png' });
      await writeFile(
        path.join(output, `${page}-${width}.png`),
        Buffer.from(screenshot.data, 'base64'),
      );
      state.localErrors = events
        .filter(
          (e) =>
            e.method === 'Network.responseReceived' &&
            e.params.response.url.startsWith(origin) &&
            e.params.response.status >= 400,
        )
        .map((e) => ({
          url: new URL(e.params.response.url).pathname,
          status: e.params.response.status,
        }));
      state.scriptErrors = events
        .filter((e) => e.method === 'Runtime.exceptionThrown')
        .map(
          (e) => e.params.exceptionDetails.exception?.description || e.params.exceptionDetails.text,
        );
      state.externalFailures = events
        .filter(
          (e) => e.method === 'Network.loadingFailed' && e.params.blockedReason !== 'inspector',
        )
        .map((e) => e.params.errorText);
      report.push({ page, width, ...state });
      if (!baseline) {
        assert.deepEqual(state.localErrors, [], `${page}: recursos locales`);
        assert.deepEqual(state.scriptErrors, [], `${page}: JavaScript`);
        assert.equal(state.bootstrap, true);
        assert.equal(state.aos, true);
      }
    }
  }
  await writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
  console.log(
    `Navegador: ${report.length} vistas verificadas. Evidencia: ${path.relative(root, output)}`,
  );
} finally {
  if (report.length)
    await writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
  socket?.close();
  browser.kill();
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
}
