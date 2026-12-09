import { Router } from 'express';
import type { GameService } from '../services/gameService.js';
import { leaderboardQuerySchema } from '../validators/schemas.js';

export function createLeaderboardRouter(gameService: GameService): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    const query = leaderboardQuerySchema.parse(req.query);
    const result = await gameService.getLeaderboard({
      limit: query.limit,
      offset: query.offset,
      department: query.department,
    });
    res.json(result);
  });

  return router;
}
