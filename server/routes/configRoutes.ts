import { Router } from 'express';
import type { ConfigService } from '../services/configService.js';

export function createConfigRouter(configService: ConfigService): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    const config = await configService.getRemoteConfig();
    res.json(config);
  });

  return router;
}
