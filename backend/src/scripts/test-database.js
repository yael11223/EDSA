import { AppError } from '../utils/app-error.js';

// Comprobación independiente y de sólo lectura; no crea estructura ni registros.
try {
  const { database } = await import('../config/database.js');
  try {
    const rows = await database.query('SELECT 1 AS connection_ok');
    if (rows[0]?.connection_ok !== 1) throw new Error('Respuesta inesperada.');
    console.log('Conexión a MariaDB correcta: SELECT 1 respondió correctamente.');
  } finally {
    await database.close();
  }
} catch (error) {
  console.error(
    error instanceof AppError &&
      ['DATABASE_NOT_CONFIGURED', 'DATABASE_USER_NOT_ALLOWED'].includes(error.code)
      ? error.message
      : 'No se pudo verificar MariaDB. Revisa el servicio, la configuración y los permisos del usuario.',
  );
  process.exitCode = 1;
}
