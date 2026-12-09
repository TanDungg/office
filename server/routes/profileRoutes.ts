import { Router, type RequestHandler } from 'express';
import type { GameRepository } from '../repositories/GameRepository.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { AppError } from '../utils/errors.js';
import { updateProfileSchema } from '../validators/schemas.js';

export function createProfileRouter(
  repo: GameRepository,
  requireAuth: RequestHandler
): Router {
  const router = Router();

  router.put('/', requireAuth, async (req: AuthenticatedRequest, res) => {
    const data = updateProfileSchema.parse(req.body);
    const profile = await repo.updateProfile(req.userId!, data);
    if (!profile) {
      throw new AppError(404, 'NOT_FOUND', 'Profile not found');
    }
    res.json({ profile });
  });

  return router;
}
