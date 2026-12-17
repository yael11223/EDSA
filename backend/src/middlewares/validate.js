// Reservado para futuras rutas: no añadir aún reglas de negocio ni campos de empleados.
export function validate(schema, source = 'body') {
  if (!['body', 'query', 'params'].includes(source))
    throw new Error('Fuente de validación inválida.');
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) return next(result.error);
    // req.query es de sólo lectura en Express 5; guardar los datos ya validados aparte.
    res.locals.validated = { ...res.locals.validated, [source]: result.data };
    next();
  };
}
