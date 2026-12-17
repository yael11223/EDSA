import assert from 'node:assert/strict';
import test from 'node:test';
import { createDatabase } from '../../backend/src/config/database.js';
import { parseEnv } from '../../backend/src/validators/env-schema.js';

// Valores ficticios sólo para dobles de prueba; nunca se intenta abrir una conexión real.
const config = parseEnv({ DB_USER: 'usuario_prueba', DB_PASSWORD: 'valor_ficticio' });

test('el pool es diferido y los valores de consultas se envían como parámetros', async () => {
  let options;
  let received;
  const db = createDatabase(config, {
    poolFactory: (input) => {
      options = input;
      return {
        execute: async (...args) => {
          received = args;
          return [[{ result: 1 }]];
        },
      };
    },
  });
  assert.equal(options, undefined);
  const sql = 'SELECT ? AS result';
  const malicious = "valor'); DROP TABLE ejemplo; --";
  assert.deepEqual(await db.query(sql, [malicious]), [{ result: 1 }]);
  assert.deepEqual(received, [sql, [malicious]]);
  assert.equal(options.charset, 'utf8mb4');
  assert.equal(options.multipleStatements, false);
  assert.equal(options.queueLimit, 50);
});

test('no se crea pool sin credenciales o con el usuario root', async () => {
  for (const [settings, code] of [
    [parseEnv({}), 'DATABASE_NOT_CONFIGURED'],
    [parseEnv({ DB_USER: 'root', DB_PASSWORD: 'ficticio' }), 'DATABASE_USER_NOT_ALLOWED'],
  ]) {
    let created = false;
    const db = createDatabase(settings, {
      poolFactory: () => {
        created = true;
      },
    });
    await assert.rejects(db.query('SELECT 1'), { code });
    assert.equal(created, false);
    await db.close();
  }
});

test('los fallos del conector se convierten en mensajes públicos sin SQL ni secretos', async () => {
  const db = createDatabase(config, {
    poolFactory: () => ({
      execute: async () => {
        throw new Error('Access denied password=secreto host=privado SELECT interno');
      },
    }),
  });
  await assert.rejects(db.query('SELECT 1'), (error) => {
    assert.equal(error.statusCode, 503);
    assert.equal(error.code, 'DATABASE_UNAVAILABLE');
    assert.doesNotMatch(error.message, /secreto|privado|SELECT|Access denied/);
    return true;
  });
});

function transactionalDb({
  workFails = false,
  rollbackFails = false,
  commitFails = false,
  beginFails = false,
} = {}) {
  const operations = [];
  const connection = {
    async beginTransaction() {
      operations.push('begin');
      if (beginFails) throw new Error('begin failed');
    },
    async commit() {
      operations.push('commit');
      if (commitFails) throw new Error('commit failed');
    },
    async rollback() {
      operations.push('rollback');
      if (rollbackFails) throw new Error('rollback failed');
    },
    release() {
      operations.push('release');
    },
    async execute() {
      operations.push('execute');
      if (workFails) throw new Error('query failed');
      return [[1]];
    },
  };
  const db = createDatabase(config, {
    poolFactory: () => ({ getConnection: async () => connection }),
  });
  return { db, operations };
}

test('una transacción confirma el trabajo y libera su conexión', async () => {
  const { db, operations } = transactionalDb();
  const result = await db.withTransaction(async (connection) => {
    await connection.execute('SELECT ?', [1]);
    return 'resultado';
  });
  assert.equal(result, 'resultado');
  assert.deepEqual(operations, ['begin', 'execute', 'commit', 'release']);
});

for (const failure of ['workFails', 'rollbackFails', 'commitFails', 'beginFails']) {
  test(`una transacción libera la conexión ante ${failure}`, async () => {
    const settings = {
      [failure]: true,
      ...(failure === 'rollbackFails' ? { workFails: true } : {}),
    };
    const { db, operations } = transactionalDb(settings);
    await assert.rejects(
      db.withTransaction((connection) => connection.execute('SELECT 1')),
      { code: 'DATABASE_UNAVAILABLE' },
    );
    assert.equal(operations.at(-1), 'release');
    assert.ok(operations.includes('rollback'));
  });
}

test('CALL preserva conjuntos de resultados y escapa sus valores por separado', async () => {
  let received;
  const results = [[{ a: 1 }], [{ b: 2 }], { affectedRows: 0 }];
  const db = createDatabase(config, {
    poolFactory: () => ({
      query: async (...args) => {
        received = args;
        return [results];
      },
    }),
  });
  assert.deepEqual(await db.callProcedure('procedimiento_futuro', ['texto', 1]), results);
  assert.deepEqual(received, ['CALL `procedimiento_futuro`(?, ?)', ['texto', 1]]);
  // Sólo un doble de prueba: no se crea ni ejecuta ningún procedimiento en MariaDB.
});

test('se rechazan nombres SQL manipulados antes de acceder al pool', async () => {
  let created = false;
  const db = createDatabase(config, {
    poolFactory: () => {
      created = true;
    },
  });
  for (const name of ['sp; SELECT 1', 'sp`', 'schema.sp', '', '1sp']) {
    await assert.rejects(db.callProcedure(name), { code: 'INVALID_PROCEDURE_NAME' });
  }
  assert.equal(created, false);
});

test('el cierre del pool es idempotente y no abre conexiones', async () => {
  let closed = 0;
  const db = createDatabase(config, {
    poolFactory: () => ({
      execute: async () => [[1]],
      end: async () => {
        closed++;
      },
    }),
  });
  await db.close();
  assert.equal(closed, 0);
  await db.query('SELECT 1');
  await db.close();
  await db.close();
  assert.equal(closed, 1);
});
