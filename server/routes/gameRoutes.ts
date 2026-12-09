import { Router, type RequestHandler } from 'express';
import type { GameService } from '../services/gameService.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import {
  recordRunSchema,
  runsQuerySchema,
  saveGameSchema,
  startShiftSchema,
} from '../validators/schemas.js';

export function createGameRouter(
  gameService: GameService,
  requireAuth: RequestHandler
): Router {
  const router = Router();

  router.post('/sessions/start', requireAuth, async (req: AuthenticatedRequest, res) => {
    const data = startShiftSchema.parse(req.body ?? {});
    const session = await gameService.startShiftSession(
      req.userId!,
      data.day,
      data.clientVersion
    );
    res.status(201).json(session);
  });

  router.put('/save', requireAuth, async (req: AuthenticatedRequest, res) => {
    const data = saveGameSchema.parse(req.body);
    const result = await gameService.saveGame(req.userId!, data);
    res.json(result);
  });

  router.delete('/save', requireAuth, async (req: AuthenticatedRequest, res) => {
    const result = await gameService.clearSave(req.userId!);
    res.json(result);
  });

  router.post('/runs', requireAuth, async (req: AuthenticatedRequest, res) => {
    const data = recordRunSchema.parse(req.body);
    const result = await gameService.recordRun(req.userId!, data);
    res.status(201).json(result);
  });

  router.get('/runs', requireAuth, async (req: AuthenticatedRequest, res) => {
    const query = runsQuerySchema.parse(req.query);
    const result = await gameService.listRuns(req.userId!, query.limit, query.offset);
    res.json(result);
  });

  return router;
}
