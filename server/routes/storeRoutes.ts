import { Router, type RequestHandler } from 'express';
import type { StoreService } from '../services/storeService.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { verifyPurchaseSchema } from '../validators/schemas.js';

export function createStoreRouter(
  storeService: StoreService,
  requireAuth: RequestHandler
): Router {
  const router = Router();

  router.get('/catalog', (_req, res) => {
    res.json({ products: storeService.getCatalog() });
  });

  router.get('/entitlements', requireAuth, async (req: AuthenticatedRequest, res) => {
    const entitlements = await storeService.getEntitlements(req.userId!);
    res.json({ entitlements });
  });

  router.post('/verify-purchase', requireAuth, async (req: AuthenticatedRequest, res) => {
    const data = verifyPurchaseSchema.parse(req.body);
    const result = await storeService.verifyPurchase(req.userId!, data);
    res.json(result);
  });

  return router;
}
