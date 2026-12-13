import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { runInTransaction } from '../db/database.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../errors/AppError.js';
import type { IBookingRepository } from '../repositories/BookingRepository.js';
import type { IEventRepository } from '../repositories/EventRepository.js';
import type { BookingRecord, BookingWithEvent, EventRecord } from '../types/models.js';
import { requirePositiveWholeNumber } from '../utils/validation.js';

export interface BookTicketsResult {
  booking: BookingRecord;
  event: EventRecord;
}

export interface CancelBookingResult {
  booking: BookingRecord;
  event: EventRecord;
}

/**
 * Enforces transactional ticket booking, seat management, and cancellation business rules.
 */
export class BookingService {
  constructor(
    private readonly db: DatabaseSync,
    private readonly eventRepo: IEventRepository,
    private readonly bookingRepo: IBookingRepository,
  ) {}

  bookTickets(userId: string, eventId: string, ticketsInput: unknown): BookTicketsResult {
    const tickets = requirePositiveWholeNumber(ticketsInput, 'Tickets');

    return runInTransaction(this.db, () => {
      const event = this.eventRepo.findById(eventId);
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new ValidationError('Past events or events that have already started cannot be booked');
      }

      if (tickets > event.seatsAvailable) {
        throw new ConflictError(
          `Only ${event.seatsAvailable} seat(s) available for this event`,
          'INSUFFICIENT_SEATS',
        );
      }

      const now = new Date().toISOString();
      const updatedEvent = this.eventRepo.update(event.id, {
        seatsAvailable: event.seatsAvailable - tickets,
        updatedAt: now,
      });

      if (!updatedEvent) {
        throw new NotFoundError('Event not found');
      }

      const totalPrice = Math.round(event.ticketPrice * tickets * 100) / 100;
      const booking = this.bookingRepo.create({
        id: crypto.randomUUID(),
        userId,
        eventId: event.id,
        tickets,
        totalPrice,
        bookedAt: now,
        status: 'confirmed',
      });

      return { booking, event: updatedEvent };
    });
  }

  addSeats(eventId: string, seatsInput: unknown): EventRecord {
    const seatsToAdd = requirePositiveWholeNumber(seatsInput, 'Seats');

    return runInTransaction(this.db, () => {
      const event = this.eventRepo.findById(eventId);
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      const updated = this.eventRepo.update(event.id, {
        seatsAvailable: event.seatsAvailable + seatsToAdd,
        updatedAt: new Date().toISOString(),
      });

      if (!updated) {
        throw new NotFoundError('Event not found');
      }

      return updated;
    });
  }

  getUserBookings(userId: string): BookingWithEvent[] {
    return this.bookingRepo.findByUserIdWithEvents(userId);
  }

  cancelBooking(userId: string, bookingId: string): CancelBookingResult {
    return runInTransaction(this.db, () => {
      const booking = this.bookingRepo.findById(bookingId);
      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError('Only the user who made this booking can cancel it');
      }

      if (booking.status === 'cancelled') {
        throw new ConflictError('This booking is already cancelled', 'ALREADY_CANCELLED');
      }

      const event = this.eventRepo.findById(booking.eventId);
      if (!event) {
        throw new NotFoundError('Associated event not found');
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new ValidationError('Bookings cannot be cancelled after the event has started');
      }

      const now = new Date().toISOString();
      const cancelledBooking = this.bookingRepo.markCancelled(booking.id, now);
      if (!cancelledBooking) {
        throw new ConflictError('This booking is already cancelled', 'ALREADY_CANCELLED');
      }

      const updatedEvent = this.eventRepo.update(event.id, {
        seatsAvailable: event.seatsAvailable + booking.tickets,
        updatedAt: now,
      });

      if (!updatedEvent) {
        throw new NotFoundError('Associated event not found');
      }

      return { booking: cancelledBooking, event: updatedEvent };
    });
  }
}
