import app from './app';
import { prisma } from './config/database';
import { env } from './config/environment';

async function bootstrap() {
  try {
    try {
      await prisma.$connect();
      if (env.databaseUrl) {
        console.log('[Textech] Conexión a base de datos establecida.');
      }
    } catch {
      console.warn('[Textech] Base de datos no disponible — ejecutando con almacén en memoria.');
    }

    const server = app.listen(env.port, '0.0.0.0', () => {
      console.log(`[Textech] Servidor escuchando en http://0.0.0.0:${env.port}`);
    });

    const shutdown = async () => {
      console.log('[Textech] Cerrando servidor...');
      server.close(async () => {
        await prisma.$disconnect().catch(() => {});
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    console.error('[Textech] Error crítico al iniciar el servidor:', error);
    await prisma.$disconnect().catch(() => {});
    process.exit(1);
  }
}

bootstrap();
