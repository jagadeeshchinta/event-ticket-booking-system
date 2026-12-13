import { Router, type RequestHandler } from 'express';
import type { EventController } from '../controllers/EventController.js';
import type { BookingController } from '../controllers/BookingController.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

export function createEventRouter(
  eventController: EventController,
  bookingController: BookingController,
  authMiddleware: RequestHandler,
): Router {
  const router = Router();

  router.use(authMiddleware);

  router.get('/search', eventController.search);
  router.get('/', eventController.list);
  router.get('/:id', eventController.getById);
  router.post('/', requireAdmin, eventController.create);
  router.put('/:id', requireAdmin, eventController.update);
  router.delete('/:id', requireAdmin, eventController.remove);

  router.post('/:id/book', bookingController.book);
  router.post('/:id/add-seats', requireAdmin, bookingController.addSeats);

  return router;
}
