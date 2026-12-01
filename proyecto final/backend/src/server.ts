import app from './app.js';
import service from './service.js';

const port = service.port();

const server = app.listen(port, '0.0.0.0', () => {
  console.log(`[Textech] Servidor API escuchando en el puerto ${port} (/api/v1)`);
});

const shutdown = () => {
  console.log('[Textech] Cerrando servidor...');
  server.close(() => {
    process.exit(0);
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
