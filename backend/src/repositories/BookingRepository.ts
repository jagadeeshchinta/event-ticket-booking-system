import type { DatabaseSync } from 'node:sqlite';
import type { BookingRecord, BookingStatus, BookingWithEvent } from '../types/models.js';

export interface CreateBookingInput {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

export interface IBookingRepository {
  findById(id: string): BookingRecord | undefined;
  findByUserIdWithEvents(userId: string): BookingWithEvent[];
  create(input: CreateBookingInput): BookingRecord;
  markCancelled(id: string, cancelledAt: string): BookingRecord | undefined;
}

/**
 * SQLite-backed repository for ticket booking records and user booking history.
 */
export class SqliteBookingRepository implements IBookingRepository {
  constructor(private readonly db: DatabaseSync) {}

  findById(id: string): BookingRecord | undefined {
    const row = this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    return row ? this.mapRow(row) : undefined;
  }

  findByUserIdWithEvents(userId: string): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT
           b.id, b.userId, b.eventId, b.tickets, b.totalPrice, b.bookedAt, b.status, b.cancelledAt,
           e.eventCode AS event_eventCode,
           e.name AS event_name,
           e.venue AS event_venue,
           e.category AS event_category,
           e.dateTime AS event_dateTime,
           e.ticketPrice AS event_ticketPrice,
           e.seatsAvailable AS event_seatsAvailable
         FROM bookings b
         INNER JOIN events e ON e.id = b.eventId
         WHERE b.userId = ?
         ORDER BY b.bookedAt DESC`,
      )
      .all(userId);

    return rows.map((row) => ({
      ...this.mapRow(row),
      event: {
        id: String(row.eventId),
        eventCode: String(row.event_eventCode),
        name: String(row.event_name),
        venue: String(row.event_venue),
        category: String(row.event_category),
        dateTime: String(row.event_dateTime),
        ticketPrice: Number(row.event_ticketPrice),
        seatsAvailable: Number(row.event_seatsAvailable),
      },
    }));
  }

  create(input: CreateBookingInput): BookingRecord {
    this.db
      .prepare(
        `INSERT INTO bookings (id, userId, eventId, tickets, totalPrice, bookedAt, status, cancelledAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`,
      )
      .run(
        input.id,
        input.userId,
        input.eventId,
        input.tickets,
        input.totalPrice,
        input.bookedAt,
        input.status,
      );

    return {
      ...input,
      cancelledAt: null,
    };
  }

  markCancelled(id: string, cancelledAt: string): BookingRecord | undefined {
    const result = this.db
      .prepare(
        `UPDATE bookings
         SET status = 'cancelled', cancelledAt = ?
         WHERE id = ? AND status = 'confirmed'`,
      )
      .run(cancelledAt, id);

    if (Number(result.changes) === 0) {
      return undefined;
    }

    return this.findById(id);
  }

  private mapRow(row: Record<string, unknown>): BookingRecord {
    return {
      id: String(row.id),
      userId: String(row.userId),
      eventId: String(row.eventId),
      tickets: Number(row.tickets),
      totalPrice: Number(row.totalPrice),
      bookedAt: String(row.bookedAt),
      status: String(row.status) as BookingStatus,
      cancelledAt: row.cancelledAt ? String(row.cancelledAt) : null,
    };
  }
}
