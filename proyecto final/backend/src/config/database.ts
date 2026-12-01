import service from '../service.js';

/**
 * Cliente Prisma 8 del servicio: llega de la base de datos declarada como
 * dependencia (deps.db en service.ts) y la hidrata service.load(). Se obtiene
 * una sola vez, a nivel de módulo; las consultas van por
 * prisma.orm.public.<Modelo>.
 */
const { db } = service.load();

export const prisma = db.client;
