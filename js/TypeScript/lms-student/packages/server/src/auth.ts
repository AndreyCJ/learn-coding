import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { tables, type DbClient, hashPassword } from '@lms/db';

export interface SessionUser {
  id: string;
  email: string;
  role: 'student' | 'author' | 'admin';
}

const sessions = new Map<string, SessionUser>();

export const SESSION_COOKIE = 'lms_session';

export async function loginUser(
  db: DbClient,
  email: string,
  password: string,
): Promise<{ sessionId: string; user: SessionUser } | null> {
  const rows = await db
    .select()
    .from(tables.users)
    .where(eq(tables.users.email, email));
  const user = rows[0];
  if (!user) return null;
  if (user.passwordHash !== hashPassword(password)) return null;
  const sessionId = randomUUID();
  const sessionUser: SessionUser = {
    id: user.id,
    email: user.email,
    role: user.role,
  };
  sessions.set(sessionId, sessionUser);
  return { sessionId, user: sessionUser };
}

export function logoutSession(sessionId: string): void {
  sessions.delete(sessionId);
}

export function getSessionUser(req: Request): SessionUser | null {
  const sessionId = req.cookies?.[SESSION_COOKIE];
  if (!sessionId) return null;
  return sessions.get(sessionId) ?? null;
}

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const user = getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: 'not_authenticated' });
    return;
  }
  (req as Request & { user: SessionUser }).user = user;
  next();
}

export function requireRole(role: SessionUser['role']) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = getSessionUser(req);
    if (!user) {
      res.status(401).json({ error: 'not_authenticated' });
      return;
    }
    if (user.role !== role) {
      res.status(403).json({ error: 'forbidden' });
      return;
    }
    (req as Request & { user: SessionUser }).user = user;
    next();
  };
}
