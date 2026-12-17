import mysql from 'mysql2/promise';
import { env } from './env.js';
import { AppError } from '../utils/app-error.js';

const unavailable = (cause) =>
  new AppError('No fue posible completar la operación de base de datos.', {
    statusCode: 503,
    code: 'DATABASE_UNAVAILABLE',
    cause,
  });

export function createDatabase(config, { poolFactory = mysql.createPool } = {}) {
  let pool;

  function getPool() {
    if (!config.DB_USER || !config.DB_PASSWORD) {
      throw new AppError('Configura DB_USER y DB_PASSWORD en el archivo .env local.', {
        statusCode: 503,
        code: 'DATABASE_NOT_CONFIGURED',
      });
    }
    if (config.DB_USER.toLowerCase() === 'root') {
      throw new AppError('Utiliza un usuario dedicado a EDSA en lugar de root.', {
        statusCode: 503,
        code: 'DATABASE_USER_NOT_ALLOWED',
      });
    }
    // Creación diferida: servir la web no debe abrir conexiones a MariaDB.
    pool ??= poolFactory({
      host: config.DB_HOST,
      port: config.DB_PORT,
      database: config.DB_NAME,
      user: config.DB_USER,
      password: config.DB_PASSWORD,
      connectionLimit: config.DB_CONNECTION_LIMIT,
      maxIdle: config.DB_CONNECTION_LIMIT,
      waitForConnections: true,
      queueLimit: 50,
      idleTimeout: 60000,
      connectTimeout: 10000,
      charset: 'utf8mb4',
      timezone: 'Z',
      multipleStatements: false,
      enableKeepAlive: true,
    });
    return pool;
  }

  async function query(sql, parameters = []) {
    try {
      const [rows] = await getPool().execute(sql, parameters);
      return rows;
    } catch (error) {
      throw error instanceof AppError ? error : unavailable(error);
    }
  }

  async function withTransaction(work) {
    let connection;
    try {
      connection = await getPool().getConnection();
      await connection.beginTransaction();
      const result = await work(connection);
      await connection.commit();
      return result;
    } catch (error) {
      if (connection) {
        try {
          await connection.rollback();
        } catch {
          /* Preservar el fallo original. */
        }
      }
      throw error instanceof AppError ? error : unavailable(error);
    } finally {
      connection?.release();
    }
  }

  async function callProcedure(name, parameters = []) {
    // Los nombres SQL no admiten placeholders: validar el identificador antes de interpolarlo.
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
      throw new AppError('Nombre de procedimiento inválido.', {
        statusCode: 400,
        code: 'INVALID_PROCEDURE_NAME',
      });
    }
    try {
      const placeholders = parameters.map(() => '?').join(', ');
      // query usa escape de valores; CALL conserva sus múltiples conjuntos de resultados.
      const [resultSets] = await getPool().query(`CALL \`${name}\`(${placeholders})`, parameters);
      return resultSets;
    } catch (error) {
      throw error instanceof AppError ? error : unavailable(error);
    }
  }

  async function close() {
    const activePool = pool;
    pool = undefined;
    if (activePool) await activePool.end();
  }

  return { query, withTransaction, callProcedure, close };
}

export const database = createDatabase(env);
