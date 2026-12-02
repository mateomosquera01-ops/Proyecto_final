import app from './app';
import { prisma } from './config/database';
import { env } from './config/environment';
import { supabaseSyncService } from './integrations/supabase/supabaseSync.service';

async function bootstrap() {
  try {
    const syncResult = await supabaseSyncService.ensureInitialAdminAndRoles();
    if (syncResult.seeded) {
      console.log('[Textech] Roles y usuario administrador sincronizados en Supabase.');
    }

    const server = app.listen(env.port, '0.0.0.0', () => {
      console.log(`[Textech] Servidor escuchando en http://0.0.0.0:${env.port}`);
    });

    if (env.databaseUrl && !(env.supabaseUrl && env.supabaseServiceRoleKey)) {
      Promise.race([
        prisma.$connect(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('DB connect timeout')), 2500)),
      ])
        .then(() => {
          console.log('[Textech] Conexión a base de datos establecida.');
        })
        .catch(() => {
          console.warn('[Textech] Base de datos TCP no disponible — usando almacén en memoria.');
        });
    }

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
