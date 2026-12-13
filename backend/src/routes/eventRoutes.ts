import { Router, type RequestHandler } from 'express';
import type { EventController } from '../controllers/EventController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

export function createEventRouter(
  controller: EventController,
  authMiddleware: RequestHandler,
): Router {
  const router = Router();

  router.use(authMiddleware);

  router.get('/search', controller.search);
  router.get('/', controller.list);
  router.get('/:id', controller.getById);
  router.post('/', requireAdmin, controller.create);
  router.put('/:id', requireAdmin, controller.update);
  router.delete('/:id', requireAdmin, controller.remove);

  return router;
}
