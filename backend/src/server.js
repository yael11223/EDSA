// Importar dentro del arranque permite informar errores de configuración sin revelar valores.
async function start() {
  const [{ createApp }, { env }, { database }, { logError }] = await Promise.all([
    import('./app.js'),
    import('./config/env.js'),
    import('./config/database.js'),
    import('./utils/logger.js'),
  ]);
  const server = createApp().listen(env.PORT, env.HOST, () => {
    console.log(`EDSA Industrial disponible en http://${env.HOST}:${env.PORT}`);
  });
  let closing = false;
  function shutdown(exitCode = 0) {
    if (closing) return;
    closing = true;
    console.log('Cerrando el servidor EDSA Industrial…');
    const deadline = setTimeout(() => {
      server.closeAllConnections();
      process.exit(1);
    }, 10000);
    deadline.unref();
    server.close(async () => {
      try {
        await database.close();
      } catch (error) {
        logError(error);
        exitCode = 1;
      }
      clearTimeout(deadline);
      process.exit(exitCode);
    });
    server.closeIdleConnections();
  }
  process.once('SIGINT', () => shutdown());
  process.once('SIGTERM', () => shutdown());
  process.once('uncaughtException', (error) => {
    logError(error);
    shutdown(1);
  });
  process.once('unhandledRejection', (error) => {
    logError(error);
    shutdown(1);
  });
  server.once('error', (error) => {
    console.error(
      error.code === 'EADDRINUSE'
        ? 'El puerto está ocupado. Cambia PORT en .env o detén el otro servidor.'
        : 'No fue posible iniciar el servidor. Revisa HOST y PORT.',
    );
    shutdown(1);
  });
}

start().catch((error) => {
  console.error(
    error.code === 'INVALID_ENVIRONMENT'
      ? error.message
      : 'No fue posible iniciar EDSA Industrial. Revisa la configuración local.',
  );
  process.exitCode = 1;
});
