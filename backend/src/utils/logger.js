import { AppError } from './app-error.js';

// No registrar cuerpos, URL, SQL, mensajes del conector ni valores de entorno.
export function logError(error, requestId) {
  console.error(
    JSON.stringify({
      event: 'application_error',
      code: error instanceof AppError ? error.code : 'INTERNAL_ERROR',
      ...(requestId ? { requestId } : {}),
    }),
  );
}
