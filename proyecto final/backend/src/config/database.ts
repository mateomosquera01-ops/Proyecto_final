import { PrismaClient } from '@prisma/client';
import { env } from './environment';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

let prisma: PrismaClient;

try {
  if (!env.databaseUrl) {
    throw new Error('DATABASE_URL no configurado');
  }
  prisma =
    globalForPrisma.prisma ||
    new PrismaClient({
      log: env.nodeEnv === 'development' ? ['warn', 'error'] : ['error'],
    });
  if (env.nodeEnv !== 'production') {
    globalForPrisma.prisma = prisma;
  }
} catch {
  console.warn('[AI Studio] Database not connected — using mock');
  const noOp = {
    findMany: async () => [],
    findFirst: async () => null,
    findUnique: async () => null,
    count: async () => 0,
    create: async (d: { data?: unknown }) => d?.data ?? {},
    update: async (d: { data?: unknown }) => d?.data ?? {},
    upsert: async (d: { create?: unknown }) => d?.create ?? {},
    delete: async () => ({}),
  };
  prisma = new Proxy({} as PrismaClient, {
    get: (_target, prop) => {
      if (prop === '$connect' || prop === '$disconnect') {
        return async () => {};
      }
      return noOp;
    },
  });
}

export { prisma };
