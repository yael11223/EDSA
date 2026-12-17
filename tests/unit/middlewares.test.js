import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import request from 'supertest';
import { z } from 'zod';
import { validate } from '../../backend/src/middlewares/validate.js';
import { errorHandler } from '../../backend/src/middlewares/error-handler.js';
import { logError } from '../../backend/src/utils/logger.js';

test('la validación de query conserva solamente el resultado seguro de Zod', async () => {
  const app = express();
  app.get(
    '/',
    validate(z.object({ limit: z.coerce.number().int().min(1).max(10) }), 'query'),
    (req, res) => res.json(res.locals.validated.query),
  );
  app.use(errorHandler());
  const ok = await request(app).get('/?limit=2&unused=texto').expect(200);
  assert.deepEqual(ok.body, { limit: 2 });
  const invalid = await request(app).get('/?limit=texto-sensible').expect(400);
  assert.equal(invalid.body.code, 'VALIDATION_ERROR');
  assert.doesNotMatch(invalid.text, /texto-sensible/);
});

test('los errores imprevistos no exponen stack, SQL ni credenciales al cliente', async () => {
  const app = express();
  app.get('/', () => {
    throw new Error('SELECT secreto password=privado');
  });
  app.use(errorHandler(() => {}));
  const response = await request(app).get('/').expect(500);
  assert.equal(response.body.code, 'INTERNAL_ERROR');
  assert.doesNotMatch(response.text, /SELECT|secreto|privado|stack/);
});

test('el registro de errores omite mensajes, cuerpos y causas sensibles', (context) => {
  const lines = [];
  context.mock.method(console, 'error', (line) => lines.push(line));
  logError(new Error('password=secreto SELECT privado'), 'id-prueba');
  assert.deepEqual(JSON.parse(lines[0]), {
    event: 'application_error',
    code: 'INTERNAL_ERROR',
    requestId: 'id-prueba',
  });
  assert.doesNotMatch(lines[0], /password|secreto|privado/);
});
