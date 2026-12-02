import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/environment';
import { ApiError } from '../shared/exceptions/ApiError';

export interface AuthUserPayload {
  sub: string;
  email: string;
  roles: string[];
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUserPayload;
}

function readCookie(req: Request, name: string): string | null {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const [rawKey, ...rest] = part.trim().split('=');
    if (rawKey === name) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}

function isMutatingMethod(method: string): boolean {
  return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase());
}

export function authMiddleware(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
) {
  try {
    const authHeader = req.headers.authorization;
    let token: string | null = null;
    let usedCookie = false;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else {
      token = readCookie(req, 'textech_session');
      usedCookie = Boolean(token);
    }

    if (!token) {
      throw ApiError.unauthorized('Token de autenticación requerido');
    }

    if (usedCookie && isMutatingMethod(req.method)) {
      const requestedWith = req.headers['x-requested-with'];
      const origin = req.headers.origin;
      const forwardedHost = (req.headers['x-forwarded-host'] || '')
        .toString()
        .split(',')[0]
        .trim();

      let originMatchesHost = true;
      if (origin && forwardedHost) {
        try {
          originMatchesHost = new URL(origin).host === forwardedHost;
        } catch {
          originMatchesHost = false;
        }
      }

      if (requestedWith !== 'XMLHttpRequest' || !originMatchesHost) {
        throw ApiError.forbidden('Solicitud rechazada por verificación de origen');
      }
    }

    const decoded = jwt.verify(token, env.jwtSecret) as AuthUserPayload;
    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof ApiError) {
      next(error);
      return;
    }
    next(ApiError.unauthorized('Token inválido o expirado'));
  }
}

export function requireRoles(...allowedRoles: string[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(ApiError.unauthorized('Usuario no autenticado'));
      return;
    }

    const hasRole = req.user.roles.some((role) => allowedRoles.includes(role));
    if (!hasRole) {
      next(ApiError.forbidden('No tienes permisos para realizar esta acción'));
      return;
    }

    next();
  };
}
