import assert from 'node:assert/strict';
import test from 'node:test';
import { parseEnv } from '../../backend/src/validators/env-schema.js';

test('la configuración por defecto permite arrancar sin credenciales de BD', () => {
  const config = parseEnv({});
  assert.equal(config.PORT, 3000);
  assert.equal(config.DB_NAME, 'EDSA');
  assert.equal(config.DB_USER, '');
  assert.equal(config.DB_PASSWORD, '');
  assert.deepEqual(config.CORS_ORIGINS, []);
  assert.ok(Object.isFrozen(config));
});

test('Zod convierte números y valida orígenes completos de forma explícita', () => {
  const config = parseEnv({
    PORT: '3100',
    DB_CONNECTION_LIMIT: '5',
    CORS_ORIGINS: 'https://ejemplo.test, http://localhost:4000',
  });
  assert.equal(config.PORT, 3100);
  assert.equal(config.DB_CONNECTION_LIMIT, 5);
  assert.deepEqual(config.CORS_ORIGINS, ['https://ejemplo.test', 'http://localhost:4000']);
});

test('se rechazan límites inválidos, comodines, rutas y credenciales en orígenes CORS', () => {
  for (const invalid of [
    { PORT: '0' },
    { DB_PORT: '65536' },
    { DB_CONNECTION_LIMIT: '-1' },
    { REQUEST_BODY_LIMIT: '100gb' },
    { NODE_ENV: 'invalid' },
    { CORS_ORIGINS: '*' },
    { CORS_ORIGINS: 'https://ejemplo.test/ruta' },
    { CORS_ORIGINS: 'https://usuario:secreto@ejemplo.test' },
  ])
    assert.throws(() => parseEnv(invalid), /Variables de entorno inválidas/);
});

test('los errores de configuración no incluyen valores sensibles recibidos', () => {
  assert.throws(
    () => parseEnv({ PORT: 'valor-privado-123', DB_PASSWORD: 'otra-clave-privada' }),
    (error) => {
      assert.match(error.message, /PORT/);
      assert.doesNotMatch(error.message, /privad/);
      return true;
    },
  );
});
