import { Router, type RequestHandler } from 'express';
import type { BookingController } from '../controllers/BookingController.js';

export function createBookingRouter(
  controller: BookingController,
  authMiddleware: RequestHandler,
): Router {
  const router = Router();

  router.use(authMiddleware);

  router.get('/me', controller.myBookings);
  router.post('/:id/cancel', controller.cancel);

  return router;
}
