import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import type { BookingService } from '../services/BookingService.js';

/**
 * Express handlers for ticket bookings, seat additions, and cancellations.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const result = this.bookingService.bookTickets(
        req.user.id,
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
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const bookings = this.bookingService.getUserBookings(req.user.id);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  };

  cancel = (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const result = this.bookingService.cancelBooking(
        req.user.id,
        String(req.params.id),
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };
}
