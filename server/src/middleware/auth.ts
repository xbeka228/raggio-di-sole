import { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { HttpError } from './errors';

export interface AuthUser { id: number; role: string }
declare module 'express-serve-static-core' {
  interface Request { user?: AuthUser }
}

export const signToken = (u: AuthUser) => jwt.sign(u, env.jwtSecret, { expiresIn: '7d' });

export const requireAuth: RequestHandler = (req, _res, next) => {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) throw new HttpError(401, 'Необходимо войти в аккаунт');
  try {
    const p = jwt.verify(h.slice(7), env.jwtSecret) as AuthUser;
    req.user = { id: p.id, role: p.role };
    next();
  } catch {
    throw new HttpError(401, 'Сессия истекла, войдите заново');
  }
};

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'admin') throw new HttpError(403, 'Доступ только для администратора');
  next();
};
