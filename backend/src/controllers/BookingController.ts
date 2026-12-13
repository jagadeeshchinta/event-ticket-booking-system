import type { NextFunction, Request, Response } from 'express';
import { getAuthenticatedUser } from '../middleware/authMiddleware.js';
import type { BookingService } from '../services/BookingService.js';

/**
 * Express handlers for ticket bookings, seat additions, and cancellations.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const authUser = getAuthenticatedUser(req);
      const result = this.bookingService.bookTickets(
        authUser.id,
        String(req.params.id),
        req.body?.tickets,
      );
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  addSeats = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const event = this.bookingService.addSeats(
        String(req.params.id),
        req.body?.seats,
      );
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  myBookings = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const authUser = getAuthenticatedUser(req);
      const bookings = this.bookingService.getUserBookings(authUser.id);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  };

  cancel = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const authUser = getAuthenticatedUser(req);
      const result = this.bookingService.cancelBooking(
        authUser.id,
        String(req.params.id),
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };
}
