import { ZodError } from 'zod';
import { AppError } from '../utils/app-error.js';
import { logError } from '../utils/logger.js';

export function notFound(req, res, next) {
  next(new AppError('Recurso no encontrado.', { statusCode: 404, code: 'NOT_FOUND' }));
}

export function errorHandler(logger = logError) {
  // Express reconoce el middleware de errores por sus cuatro parámetros.
  return (error, req, res, next) => {
    if (res.headersSent) return next(error);
    let status = 500;
    let message = 'Ocurrió un error interno en el servidor.';
    let code = 'INTERNAL_ERROR';
    if (error instanceof ZodError) {
      status = 400;
      message = 'Los datos de la solicitud no son válidos.';
      code = 'VALIDATION_ERROR';
    } else if (error instanceof AppError) {
      status = error.statusCode;
      message = error.message;
      code = error.code;
    } else if (error.type === 'entity.too.large') {
      status = 413;
      message = 'La solicitud supera el tamaño permitido.';
      code = 'PAYLOAD_TOO_LARGE';
    } else if (error.type === 'entity.parse.failed') {
      status = 400;
      message = 'El cuerpo JSON de la solicitud no es válido.';
      code = 'INVALID_JSON';
    } else if (error.status === 400 || error.status === 403 || error.status === 415) {
      status = error.status;
      message = 'La solicitud no puede procesarse.';
      code = 'INVALID_REQUEST';
    }
    if (status >= 500) logger(error, res.locals.requestId);
    res.status(status).json({ success: false, message, code });
  };
}
