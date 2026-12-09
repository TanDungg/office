import { Router, type RequestHandler } from 'express';
import type { AuthMeta, AuthService } from '../services/authService.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import {
  changePasswordSchema,
  deleteAccountSchema,
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
} from '../validators/schemas.js';

function extractMeta(req: AuthenticatedRequest): AuthMeta {
  return {
    userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null,
    ipAddress: req.ip ?? null,
  };
}

export function createAuthRouter(
  authService: AuthService,
  requireAuth: RequestHandler,
  authRateLimiter: RequestHandler
): Router {
  const router = Router();

  router.post('/register', authRateLimiter, async (req: AuthenticatedRequest, res) => {
    const data = registerSchema.parse(req.body);
    const result = await authService.register(data, extractMeta(req));
    res.status(201).json(result);
  });

  router.post('/login', authRateLimiter, async (req: AuthenticatedRequest, res) => {
    const data = loginSchema.parse(req.body);
    const result = await authService.login(data.identifier, data.password, extractMeta(req));
    res.json(result);
  });

  router.post('/refresh', authRateLimiter, async (req: AuthenticatedRequest, res) => {
    const data = refreshSchema.parse(req.body);
    const result = await authService.refresh(data.refreshToken, extractMeta(req));
    res.json(result);
  });

  router.post('/logout', requireAuth, async (req: AuthenticatedRequest, res) => {
    const data = logoutSchema.parse(req.body ?? {});
    await authService.logout(req.userId!, data.refreshToken);
    res.json({ ok: true });
  });

  router.post('/logout-all', requireAuth, async (req: AuthenticatedRequest, res) => {
    await authService.logoutAll(req.userId!);
    res.json({ ok: true });
  });

  router.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
    const account = await authService.getMe(req.userId!);
    res.json({ account });
  });

  router.put('/password', requireAuth, async (req: AuthenticatedRequest, res) => {
    const data = changePasswordSchema.parse(req.body);
    const tokens = await authService.changePassword(
      req.userId!,
      data.currentPassword,
      data.newPassword,
      extractMeta(req)
    );
    res.json({ ok: true, ...tokens });
  });

  router.delete('/account', requireAuth, async (req: AuthenticatedRequest, res) => {
    const data = deleteAccountSchema.parse(req.body);
    const result = await authService.deleteAccount(req.userId!, data.password);
    res.json(result);
  });

  return router;
}
