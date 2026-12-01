import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../../config/database.js';
import { env } from '../../config/environment.js';
import { authMiddleware, type AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import { validateBody } from '../../middlewares/validation.middleware.js';
import { ApiError } from '../../shared/exceptions/ApiError.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(72),
  fullName: z.string().min(2).max(150),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

async function issueToken(userId: string, email: string, roles: string[]): Promise<string> {
  return jwt.sign({ sub: userId, email, roles }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

router.post(
  '/register',
  validateBody(registerSchema),
  asyncHandler(async (req, res) => {
    const { email, password, fullName } = req.body as z.infer<typeof registerSchema>;

    const existing = await prisma.orm.public.User.where({ email }).first();
    if (existing) {
      throw ApiError.conflict('El email ya está registrado');
    }

    const buyerRole = await prisma.orm.public.Role.where({ name: 'BUYER' }).first();
    if (!buyerRole) {
      throw new ApiError(500, 'Configuración de roles incompleta: falta el rol BUYER');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.orm.public.User.create({
      id: randomUUID(),
      email,
      passwordHash,
      fullName,
    });

    await prisma.orm.public.UserRole.create({
      id: randomUUID(),
      userId: user.id,
      roleId: buyerRole.id,
    });

    const token = await issueToken(user.id, user.email, [buyerRole.name]);

    res.status(201).json({
      success: true,
      data: {
        token,
        user: { id: user.id, email: user.email, fullName: user.fullName, roles: [buyerRole.name] },
      },
    });
  }),
);

router.post(
  '/login',
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body as z.infer<typeof loginSchema>;

    const user = await prisma.orm.public.User.where({ email }).first();
    if (!user || !user.isActive) {
      throw ApiError.unauthorized('Credenciales inválidas');
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      throw ApiError.unauthorized('Credenciales inválidas');
    }

    const userRoles = await prisma.orm.public.UserRole
      .where({ userId: user.id })
      .include('role', (role) => role.select('name'))
      .all();
    const roles = userRoles.flatMap((userRole) => (userRole.role ? [userRole.role.name] : []));

    const token = await issueToken(user.id, user.email, roles);

    res.json({
      success: true,
      data: {
        token,
        user: { id: user.id, email: user.email, fullName: user.fullName, roles },
      },
    });
  }),
);

router.get(
  '/me',
  authMiddleware,
  asyncHandler(async (req, res) => {
    res.json({ success: true, data: { user: (req as AuthenticatedRequest).user } });
  }),
);

export default router;
