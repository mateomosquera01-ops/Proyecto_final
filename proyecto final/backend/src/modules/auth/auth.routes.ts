import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { Router, Response } from 'express';
import jwt, { SignOptions } from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../../config/environment';
import { AuthenticatedRequest, authMiddleware } from '../../middlewares/auth.middleware';
import { validateBody } from '../../middlewares/validation.middleware';
import { ApiError } from '../../shared/exceptions/ApiError';
import { inMemoryStore } from '../../shared/store/inMemoryStore';
import { asyncHandler } from '../../shared/utils/asyncHandler';

const router = Router();

const loginSchema = z.object({
  email: z.string().email('Correo electrónico inválido'),
  password: z.string().min(1, 'La contraseña es requerida'),
});

const registerSchema = z.object({
  email: z.string().email('Correo electrónico inválido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
  fullName: z.string().min(2, 'El nombre completo es requerido').max(150),
});

function signToken(user: { id: string; email: string; roles: string[] }): string {
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign(
    { sub: user.id, email: user.email, roles: user.roles },
    env.jwtSecret,
    options,
  );
}

router.post(
  '/login',
  validateBody(loginSchema),
  asyncHandler(async (req, res: Response) => {
    const email = String(req.body.email).trim().toLowerCase();
    const password = String(req.body.password);

    const user = inMemoryStore.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !user.isActive) {
      throw ApiError.unauthorized('Credenciales inválidas');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw ApiError.unauthorized('Credenciales inválidas');
    }

    const token = signToken(user);
    res.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          roles: user.roles,
        },
      },
    });
  }),
);

router.post(
  '/register',
  validateBody(registerSchema),
  asyncHandler(async (req, res: Response) => {
    const email = String(req.body.email).trim().toLowerCase();
    const exists = inMemoryStore.users.some((u) => u.email.toLowerCase() === email);
    if (exists) {
      throw ApiError.conflict('El correo electrónico ya está registrado');
    }

    const passwordHash = await bcrypt.hash(String(req.body.password), 10);
    const user = {
      id: randomUUID(),
      email,
      fullName: String(req.body.fullName).trim(),
      passwordHash,
      roles: ['BUYER'],
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    inMemoryStore.users.push(user);

    const token = signToken(user);
    res.status(201).json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          roles: user.roles,
        },
      },
    });
  }),
);

router.get(
  '/me',
  authMiddleware,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const user = inMemoryStore.users.find((u) => u.id === req.user?.sub);
    if (!user) {
      throw ApiError.unauthorized('Usuario no encontrado');
    }

    res.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        roles: user.roles,
      },
    });
  }),
);

export default router;
