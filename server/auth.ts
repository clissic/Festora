import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { EventModel, UserModel } from './models';

export type Role = 'organizer' | 'platform_admin' | 'door';
export type SessionUser = { id: string; role: Role; email: string };

const SESSION = 'festora_session';
const ANON = 'festora_anon';
let devSecret: string | null = null;

export function sessionSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  if (configured && configured.length >= 16) return configured;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET es obligatorio en producción y tiene que tener al menos 16 caracteres.');
  }
  devSecret ??= randomBytes(32).toString('hex');
  return devSecret;
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  };
}

export function signSession(user: SessionUser): string {
  return jwt.sign(user, sessionSecret(), { expiresIn: '7d' });
}

export function setSession(res: Response, user: SessionUser) {
  res.cookie(SESSION, signSession(user), { ...cookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 });
}

export function clearSession(res: Response) {
  res.clearCookie(SESSION, cookieOptions());
}

export function readSession(req: Request): SessionUser | null {
  const raw = req.cookies?.[SESSION];
  if (typeof raw !== 'string') return null;
  try {
    const payload = jwt.verify(raw, sessionSecret());
    if (typeof payload === 'string' || !payload || typeof payload !== 'object') return null;
    const id = 'id' in payload && typeof payload.id === 'string' ? payload.id : '';
    const email = 'email' in payload && typeof payload.email === 'string' ? payload.email : '';
    const role = 'role' in payload && (payload.role === 'organizer' || payload.role === 'platform_admin' || payload.role === 'door') ? payload.role : null;
    if (!id || !email || !role) return null;
    return { id, email, role };
  } catch {
    return null;
  }
}

export function attachUser(req: Request, _res: Response, next: NextFunction) {
  const user = readSession(req);
  if (user) req.user = user;
  next();
}

export function ensureAnon(req: Request, res: Response): string {
  const current = req.cookies?.[ANON];
  if (typeof current === 'string' && /^[a-f0-9]{32}$/.test(current)) return current;
  const created = randomBytes(16).toString('hex');
  res.cookie(ANON, created, cookieOptions());
  return created;
}

export function anonKey(req: Request): string | null {
  const current = req.cookies?.[ANON];
  return typeof current === 'string' && /^[a-f0-9]{32}$/.test(current) ? current : null;
}

export async function claimAnonymousEvents(userId: string, key: string | null) {
  if (!key) return;
  await EventModel.updateMany({ anonymousKey: key, ownerId: null }, { ownerId: userId, anonymousKey: null });
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function checkPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function sameSecret(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) {
    timingSafeEqual(a, a);
    return false;
  }
  return timingSafeEqual(a, b);
}

export function webhookSecret(): string | null {
  const value = process.env.PAYMENT_WEBHOOK_SECRET?.trim();
  return value && value.length >= 16 ? value : null;
}

export function newToken(): string {
  return randomBytes(16).toString('hex');
}

export function loginKey(email: string, ip: string): string {
  return createHmac('sha256', sessionSecret()).update(`${email}|${ip}`).digest('hex');
}

const attempts = new Map<string, { count: number; reset: number }>();

export function consumeLimit(key: string, limit: number, windowMs: number): boolean {
  const at = Date.now();
  const current = attempts.get(key);
  if (!current || current.reset < at) {
    attempts.set(key, { count: 1, reset: at + windowMs });
    return true;
  }
  current.count += 1;
  return current.count <= limit;
}

export async function findUser(id: string) {
  return UserModel.findById(id);
}

declare global {
  namespace Express {
    interface Request {
      user?: SessionUser;
    }
  }
}
