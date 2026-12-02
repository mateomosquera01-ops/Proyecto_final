import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { Request, Response, Router } from 'express';
import jwt, { SignOptions } from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../../config/environment';
import { supabaseSyncService } from '../../integrations/supabase/supabaseSync.service';
import {
  AuthenticatedRequest,
  authMiddleware,
  requireRoles,
} from '../../middlewares/auth.middleware';
import { validateBody } from '../../middlewares/validation.middleware';
import { ApiError } from '../../shared/exceptions/ApiError';
import { inMemoryStore } from '../../shared/store/inMemoryStore';
import { asyncHandler } from '../../shared/utils/asyncHandler';

const router = Router();

const loginSchema = z.object({
  email: z.string().email('Correo electrónico inválido'),
  password: z.string().min(1, 'La contraseña es requerida'),
});

const setupAdminSchema = z.object({
  email: z.string().email('Correo electrónico inválido').max(255),
  fullName: z.string().min(2, 'El nombre completo es requerido').max(150),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').max(128),
});

const registerSchema = z.object({
  email: z.string().email('Correo electrónico inválido').max(255),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(128),
  fullName: z.string().min(2, 'El nombre completo es requerido').max(150),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d\s()-]{7,25}$/, 'Formato de teléfono inválido')
    .optional()
    .or(z.literal('')),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'La contraseña actual es obligatoria'),
  newPassword: z
    .string()
    .min(8, 'La nueva contraseña debe tener al menos 8 caracteres')
    .max(128),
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

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps =
    req.secure ||
    req.get('x-forwarded-proto')?.split(',')[0].trim() === 'https';

  const cookieParts = [
    `textech_session=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'Max-Age=28800',
  ];

  if (isHttps) {
    cookieParts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    cookieParts.push('SameSite=Lax');
  }

  res.setHeader('Set-Cookie', cookieParts.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const isHttps =
    req.secure ||
    req.get('x-forwarded-proto')?.split(',')[0].trim() === 'https';

  const cookieParts = [
    'textech_session=',
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];

  if (isHttps) {
    cookieParts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    cookieParts.push('SameSite=Lax');
  }

  res.setHeader('Set-Cookie', cookieParts.join('; '));
}

async function hasAnyAdminConfigured(): Promise<boolean> {
  if (env.adminPassword) return true;
  if (inMemoryStore.users.some((u) => u.roles.includes('ADMIN'))) return true;
  return supabaseSyncService.hasAdminInSupabase();
}

router.get(
  '/setup-status',
  asyncHandler(async (_req, res: Response) => {
    const hasAdmin = await hasAnyAdminConfigured();
    res.json({
      success: true,
      data: {
        requiresSetup: !hasAdmin,
      },
    });
  }),
);

router.post(
  '/setup-admin',
  validateBody(setupAdminSchema),
  asyncHandler(async (req, res: Response) => {
    const alreadyConfigured = await hasAnyAdminConfigured();
    if (alreadyConfigured) {
      throw ApiError.forbidden(
        'El acceso administrativo ya fue configurado. Inicia sesión con tus credenciales.',
      );
    }

    const email = String(req.body.email).trim().toLowerCase();
    const fullName = String(req.body.fullName).trim();
    const passwordHash = await bcrypt.hash(String(req.body.password), 10);

    const existingIndex = inMemoryStore.users.findIndex(
      (u) => u.email.toLowerCase() === email,
    );
    let user = inMemoryStore.users[existingIndex];

    if (user) {
      user.fullName = fullName;
      user.passwordHash = passwordHash;
      user.isActive = true;
      if (!user.roles.includes('ADMIN')) {
        user.roles.push('ADMIN');
      }
    } else {
      user = {
        id: randomUUID(),
        email,
        fullName,
        passwordHash,
        roles: ['ADMIN'],
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      inMemoryStore.users.unshift(user);
    }

    await supabaseSyncService.upsertUserWithRole({
      email,
      fullName,
      passwordHash,
      roleName: 'ADMIN',
    });

    const token = signToken(user);
    setSessionCookie(req, res, token);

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

router.post(
  '/login',
  validateBody(loginSchema),
  asyncHandler(async (req, res: Response) => {
    const email = String(req.body.email).trim().toLowerCase();
    const password = String(req.body.password);

    if (env.adminPassword) {
      const configuredAdminEmail = env.adminEmail || 'admin@textech.com';
      if (email === configuredAdminEmail && password === env.adminPassword) {
        const existingAdmin =
          inMemoryStore.users.find((u) => u.email.toLowerCase() === email) ?? {
            id: randomUUID(),
            email,
            fullName: 'Administrador Textech',
            roles: ['ADMIN'],
          };
        const token = signToken(existingAdmin);
        setSessionCookie(req, res, token);
        res.json({
          success: true,
          data: {
            token,
            user: {
              id: existingAdmin.id,
              email: existingAdmin.email,
              fullName: existingAdmin.fullName,
              roles: existingAdmin.roles,
            },
          },
        });
        return;
      }
    }

    let user = inMemoryStore.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      const remoteUser = await supabaseSyncService.findUserForAuth(email);
      if (remoteUser) {
        user = {
          ...remoteUser,
          createdAt: new Date().toISOString(),
        };
        inMemoryStore.users.push(user);
      }
    }

    if (!user || !user.isActive) {
      throw ApiError.unauthorized('Credenciales inválidas');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw ApiError.unauthorized('Credenciales inválidas');
    }

    const token = signToken(user);
    setSessionCookie(req, res, token);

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
  '/logout',
  asyncHandler(async (req, res: Response) => {
    clearSessionCookie(req, res);
    res.json({
      success: true,
      data: null,
    });
  }),
);

router.post(
  '/register',
  validateBody(registerSchema),
  asyncHandler(async (req, res: Response) => {
    const email = String(req.body.email).trim().toLowerCase();
    const existsInMemory = inMemoryStore.users.some((u) => u.email.toLowerCase() === email);
    const existsRemote = existsInMemory
      ? null
      : await supabaseSyncService.findUserForAuth(email);
    if (existsInMemory || existsRemote) {
      throw ApiError.conflict('El correo electrónico ya está registrado. Inicia sesión con tu contraseña.');
    }

    const fullName = String(req.body.fullName).trim();
    const phone = req.body.phone ? String(req.body.phone).trim() : undefined;
    const passwordHash = await bcrypt.hash(String(req.body.password), 10);
    const user = {
      id: randomUUID(),
      email,
      fullName,
      phone,
      passwordHash,
      roles: ['BUYER'],
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    inMemoryStore.users.push(user);

    await supabaseSyncService.upsertUserWithRole({
      email,
      fullName,
      passwordHash,
      roleName: 'BUYER',
    });

    const token = signToken(user);
    setSessionCookie(req, res, token);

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

router.post(
  '/change-password',
  authMiddleware,
  validateBody(changePasswordSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Usuario no autenticado');
    }

    const email = req.user.email.toLowerCase();
    let user = inMemoryStore.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      const remote = await supabaseSyncService.findUserForAuth(email);
      if (remote) {
        user = { ...remote, createdAt: new Date().toISOString() };
        inMemoryStore.users.push(user);
      }
    }

    if (!user) {
      throw ApiError.notFound('Usuario no encontrado');
    }

    const valid = await bcrypt.compare(String(req.body.currentPassword), user.passwordHash);
    if (!valid) {
      throw ApiError.unauthorized('La contraseña actual es incorrecta');
    }

    const nextHash = await bcrypt.hash(String(req.body.newPassword), 10);
    user.passwordHash = nextHash;

    await supabaseSyncService.upsertUserWithRole({
      email: user.email,
      fullName: user.fullName,
      passwordHash: nextHash,
      roleName: user.roles[0] || 'BUYER',
    });

    res.json({
      success: true,
      data: { updated: true },
    });
  }),
);

router.get(
  '/me',
  authMiddleware,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const user = inMemoryStore.users.find((u) => u.id === req.user?.sub);
    if (user) {
      res.json({
        success: true,
        data: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          roles: user.roles,
        },
      });
      return;
    }

    if (req.user) {
      res.json({
        success: true,
        data: {
          id: req.user.sub,
          email: req.user.email,
          fullName: 'Administrador Textech',
          roles: req.user.roles,
        },
      });
      return;
    }

    throw ApiError.unauthorized('Usuario no encontrado');
  }),
);

router.get(
  '/users',
  authMiddleware,
  requireRoles('ADMIN'),
  asyncHandler(async (_req, res: Response) => {
    const remoteUsers = await supabaseSyncService.listUsers();
    if (remoteUsers) {
      res.json({
        success: true,
        data: remoteUsers,
      });
      return;
    }

    res.json({
      success: true,
      data: inMemoryStore.users.map((u) => ({
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        roles: u.roles,
        isActive: u.isActive,
        createdAt: u.createdAt,
      })),
    });
  }),
);

export default router;
