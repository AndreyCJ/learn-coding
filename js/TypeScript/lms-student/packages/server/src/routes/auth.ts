import { Router } from 'express';
import type { DbClient } from '@lms/db';
import {
  SESSION_COOKIE,
  getSessionUser,
  loginUser,
  logoutSession,
} from '../auth';

export function createAuthRoutes(db: DbClient): Router {
  const router = Router();

  router.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      res.status(400).json({ error: 'email_and_password_required' });
      return;
    }
    const result = await loginUser(db, email, password);
    if (!result) {
      res.status(401).json({ error: 'invalid_credentials' });
      return;
    }
    res.cookie(SESSION_COOKIE, result.sessionId, {
      httpOnly: true,
      sameSite: 'lax',
    });
    res.json({ user: result.user });
  });

  router.post('/api/auth/logout', (req, res) => {
    const sessionId = req.cookies?.[SESSION_COOKIE];
    if (sessionId) logoutSession(sessionId);
    res.clearCookie(SESSION_COOKIE);
    res.json({ ok: true });
  });

  router.get('/api/auth/me', (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      res.status(401).json({ error: 'not_authenticated' });
      return;
    }
    res.json({ user });
  });

  return router;
}
