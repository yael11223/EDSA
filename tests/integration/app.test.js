import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import request from 'supertest';
import { createApp } from '../../backend/src/app.js';
import { parseEnv } from '../../backend/src/validators/env-schema.js';
import { pageFiles, projectRoot } from '../../backend/src/utils/paths.js';

const config = parseEnv({ NODE_ENV: 'test' });
const app = createApp({ config, logger: () => {} });

test('el texto empresarial de cada HTML se conserva respecto al inventario original', async () => {
  const inventory = JSON.parse(
    await readFile(path.join(projectRoot, 'docs/arquitectura/INVENTARIO_ORIGINAL.json'), 'utf8'),
  );
  for (const file of inventory.filter((file) => file.original.endsWith('.html'))) {
    const html = await readFile(path.join(projectRoot, file.destination), 'utf8');
    const content = html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    assert.equal(
      createHash('sha256').update(content).digest('hex'),
      file.businessTextSha256,
      file.original,
    );
  }
});

test('health e índice de API funcionan sin MariaDB configurada', async () => {
  const response = await request(app)
    .get('/api/v1/health')
    .expect(200)
    .expect('Content-Type', /json/);
  assert.deepEqual(response.body, {
    success: true,
    message: 'Servidor EDSA Industrial funcionando correctamente',
  });
  const index = await request(app).get('/api/v1').expect(200);
  assert.equal(index.body.version, 'v1');
});

test('se conservan las URL HTML originales y las rutas físicas reorganizadas', async () => {
  for (const url of [...Object.keys(pageFiles), '/pages/Contacto.html', '/pages/Servicios.html']) {
    const response = await request(app).get(url).expect(200).expect('Content-Type', /html/);
    assert.match(response.text, /<html lang="es">/);
    assert.doesNotMatch(response.text, /href="\/(?:checador|administracion)/);
  }
  await request(app).get('/favicon.ico').expect(204);
});

test('todos los recursos y destinos locales referenciados por HTML y CSS responden', async () => {
  const links = new Set();
  for (const url of Object.keys(pageFiles)) {
    const response = await request(app).get(url).expect(200);
    const refs = [
      ...response.text.matchAll(
        /(?<![\w-])(?:src|href)\s*=\s*["']([^"']+)["']|url\(\s*["']?([^)'"\n]+)["']?\s*\)/g,
      ),
    ];
    for (const match of refs) {
      const value = match[1] ?? match[2];
      if (/^(?:https?:|data:|mailto:|tel:|#)/.test(value)) continue;
      links.add(new URL(value, `http://edsa.test${url}`).pathname);
    }
  }
  for (const url of [...links]) {
    await request(app).head(url).expect(200);
    if (url.endsWith('.css')) {
      const { text } = await request(app).get(url);
      for (const match of text.matchAll(/url\(['"]?([^)'"\n]+)['"]?\)/g)) {
        if (!/^(?:https?:|data:)/.test(match[1])) {
          const resource = new URL(match[1], `http://edsa.test${url}`).pathname;
          await request(app).head(resource).expect(200);
        }
      }
    }
  }
  assert.ok(links.size > 30);
});

test('los alias históricos entregan recursos sin duplicarlos', async () => {
  for (const [legacy, current] of [
    ['/style.css', '/css/style.css'],
    ['/common.js', '/js/common.js'],
    ['/img/Logoweb.png', '/assets/images/Logoweb.png'],
    ['/models/logo.glb', '/assets/models/logo.glb'],
  ]) {
    const previous = await request(app).get(legacy).expect(200);
    const actual = await request(app).get(current).expect(200);
    assert.equal(previous.headers['content-type'], actual.headers['content-type']);
    assert.deepEqual(previous.body, actual.body);
    assert.equal(previous.text, actual.text);
  }
  await request(app).get('/img/logomejor.mp4').set('Range', 'bytes=0-63').expect(206);
  await request(app)
    .get('/img/ENSA.png')
    .expect(200)
    .expect('Content-Type', /image\/webp/);
});

test('imágenes, videos, modelo 3D y reglas CSS conservan su contenido original', async () => {
  const inventory = JSON.parse(
    await readFile(path.join(projectRoot, 'docs/arquitectura/INVENTARIO_ORIGINAL.json'), 'utf8'),
  );
  assert.equal(inventory.length, 50);
  for (const file of inventory.filter(
    (file) => /^(?:img|models)\//.test(file.original) || file.original.endsWith('.css'),
  )) {
    let body = await readFile(path.join(projectRoot, file.destination));
    if (file.original === 'Servicios.css') {
      body = Buffer.from(body.toString('utf8').replaceAll("url('../assets/images/", "url('img/"));
    }
    assert.equal(createHash('sha256').update(body).digest('hex'), file.sha256, file.original);
  }
});

test('los destinos de anclas, modales y carrusel existen en sus páginas', async () => {
  for (const url of Object.keys(pageFiles)) {
    const { text } = await request(app).get(url);
    const ids = [...text.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    for (const match of text.matchAll(/(?:href|data-bs-target)="#([^"]+)"/g)) {
      assert.ok(ids.includes(match[1]), `${url}: #${match[1]}`);
    }
  }
});

test('la CSP permite los scripts originales mediante hashes y conserva cabeceras de seguridad', async () => {
  for (const url of Object.keys(pageFiles)) {
    const response = await request(app).get(url);
    const csp = response.headers['content-security-policy'];
    assert.match(csp, /object-src 'none'/);
    assert.match(csp, /frame-ancestors 'none'/);
    assert.match(csp, /script-src-attr 'none'/);
    assert.doesNotMatch(csp.match(/(?:^|;)script-src ([^;]+)/)[1], /unsafe-inline|unsafe-eval|\*/);
    for (const script of response.text.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
      if (/src=/.test(script[1])) continue;
      const hash = createHash('sha256').update(script[2].replace(/\r\n?/g, '\n')).digest('base64');
      assert.ok(csp.includes(`'sha256-${hash}'`));
    }
    assert.equal(response.headers['x-content-type-options'], 'nosniff');
    assert.equal(response.headers['x-powered-by'], undefined);
    assert.equal(response.headers['strict-transport-security'], undefined);
    assert.match(response.headers['x-request-id'], /^[a-f0-9-]{36}$/);
  }
  const production = createApp({ config: parseEnv({ NODE_ENV: 'production' }) });
  const { headers } = await request(production).get('/api/v1/health');
  assert.ok(headers['strict-transport-security']);
  assert.match(headers['content-security-policy'], /upgrade-insecure-requests/);
});

test('archivos internos, variables y rutas de traversal no son públicos', async () => {
  for (const url of [
    '/.env',
    '/.env.example',
    '/.git/config',
    '/package.json',
    '/package-lock.json',
    '/README.md',
    '/backend/src/config/database.js',
    '/backend/src/server.js',
    '/database/schemas/.gitkeep',
    '/docs/arquitectura/ARQUITECTURA.md',
    '/tests/integration/app.test.js',
    '/node_modules/express/package.json',
    '/frontend/checador/css/.gitkeep',
    '/assets/images/.gitkeep',
    '/assets/images/%2e%2e/%2e%2e/%2e%2e/.env',
  ]) {
    const response = await request(app).get(url);
    assert.ok([403, 404].includes(response.status), `${url}: ${response.status}`);
    assert.equal(response.body.success, false);
    assert.doesNotMatch(response.text, /DB_PASSWORD|createPool|node_modules|stack/);
  }
});

test('los módulos futuros responden 501 sin desarrollar interfaces', async () => {
  for (const url of ['/checador', '/administracion']) {
    const response = await request(app).get(url).expect(501);
    assert.equal(response.body.code, 'MODULE_NOT_IMPLEMENTED');
  }
});

test('CORS usa mismo origen por defecto y una lista exacta cuando se configura', async () => {
  const defaultResponse = await request(app)
    .get('/api/v1/health')
    .set('Origin', 'https://externo.test');
  assert.equal(defaultResponse.headers['access-control-allow-origin'], undefined);
  const corsApp = createApp({ config: parseEnv({ CORS_ORIGINS: 'https://permitido.test' }) });
  const allowed = await request(corsApp)
    .get('/api/v1/health')
    .set('Origin', 'https://permitido.test')
    .expect(200);
  assert.equal(allowed.headers['access-control-allow-origin'], 'https://permitido.test');
  assert.equal(allowed.headers['access-control-allow-credentials'], undefined);
  await request(corsApp).get('/api/v1/health').set('Origin', 'https://otro.test').expect(403);
  await request(corsApp)
    .options('/api/v1/health')
    .set('Origin', 'https://permitido.test')
    .set('Access-Control-Request-Method', 'GET')
    .expect(204);
});

test('la limitación afecta a la API y permite seguir consultando la landing', async () => {
  const limited = createApp({ config: parseEnv({ API_RATE_LIMIT_MAX: '2' }) });
  await request(limited).get('/api/v1/health').expect(200);
  await request(limited).get('/api/v1/health').expect(200);
  const response = await request(limited).get('/api/v1/health').expect(429);
  assert.ok(Number(response.headers['retry-after']) > 0);
  assert.equal(response.body.code, 'RATE_LIMIT_EXCEEDED');
  await request(limited).get('/').expect(200);
});

test('JSON inválido y solicitudes grandes reciben errores comprensibles sin eco del cuerpo', async () => {
  const invalid = await request(app)
    .post('/api/v1/health')
    .set('Content-Type', 'application/json')
    .send('{"privado":')
    .expect(400);
  assert.equal(invalid.body.code, 'INVALID_JSON');
  assert.doesNotMatch(invalid.text, /privado/);
  const large = await request(app)
    .post('/api/v1/health')
    .send({ data: 'x'.repeat(20000) })
    .expect(413);
  assert.equal(large.body.code, 'PAYLOAD_TOO_LARGE');
  await request(app)
    .post('/api/v1/health')
    .type('form')
    .send({ data: 'x'.repeat(20000) })
    .expect(413);
});

test('los 404 de la web y de la API usan JSON uniforme', async () => {
  for (const url of ['/inexistente', '/api/v1/inexistente']) {
    const response = await request(app).get(url).expect(404).expect('Content-Type', /json/);
    assert.deepEqual(response.body, {
      success: false,
      message: 'Recurso no encontrado.',
      code: 'NOT_FOUND',
    });
  }
});
