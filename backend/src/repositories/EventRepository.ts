import type { DatabaseSync } from 'node:sqlite';
import type { EventRecord } from '../types/models.js';

export interface EventSearchFilters {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
  nowIso: string;
}

export interface CreateEventData {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateEventData {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
  description?: string;
  updatedAt: string;
}

export interface IEventRepository {
  findUpcoming(nowIso: string): EventRecord[];
  findAll(): EventRecord[];
  search(filters: EventSearchFilters): EventRecord[];
  findById(id: string): EventRecord | undefined;
  findByEventCode(eventCode: string): EventRecord | undefined;
  create(data: CreateEventData): EventRecord;
  update(id: string, data: UpdateEventData): EventRecord | undefined;
  delete(id: string): boolean;
}

/**
 * SQLite-backed repository for event persistence and dynamic querying.
 */
export class SqliteEventRepository implements IEventRepository {
  constructor(private readonly db: DatabaseSync) {}

  findUpcoming(nowIso: string): EventRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM events WHERE dateTime > ? ORDER BY dateTime ASC')
      .all(nowIso);
    return rows.map((row) => this.mapRow(row));
  }

  findAll(): EventRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM events ORDER BY dateTime ASC')
      .all();
    return rows.map((row) => this.mapRow(row));
  }

  search(filters: EventSearchFilters): EventRecord[] {
    const clauses: string[] = [];
    const params: unknown[] = [];

    if (!filters.includePast) {
      clauses.push('dateTime > ?');
      params.push(filters.nowIso);
    }

    if (filters.q) {
      const pattern = `%${filters.q}%`;
      clauses.push('(LOWER(name) LIKE LOWER(?) OR LOWER(venue) LIKE LOWER(?) OR LOWER(eventCode) LIKE LOWER(?) OR LOWER(category) LIKE LOWER(?))');
      params.push(pattern, pattern, pattern, pattern);
    }

    if (filters.name) {
      clauses.push('LOWER(name) LIKE LOWER(?)');
      params.push(`%${filters.name}%`);
    }

    if (filters.venue) {
      clauses.push('LOWER(venue) LIKE LOWER(?)');
      params.push(`%${filters.venue}%`);
    }

    if (filters.category) {
      clauses.push('LOWER(category) = LOWER(?)');
      params.push(filters.category);
    }

    if (filters.startDate) {
      clauses.push('dateTime >= ?');
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      clauses.push('dateTime <= ?');
      params.push(filters.endDate);
    }

    if (filters.minPrice !== undefined) {
      clauses.push('ticketPrice >= ?');
      params.push(filters.minPrice);
    }

    if (filters.maxPrice !== undefined) {
      clauses.push('ticketPrice <= ?');
      params.push(filters.maxPrice);
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM events ${whereSql} ORDER BY dateTime ASC`)
      .all(...params);

    return rows.map((row) => this.mapRow(row));
  }

  findById(id: string): EventRecord | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id);
    return row ? this.mapRow(row) : undefined;
  }

  findByEventCode(eventCode: string): EventRecord | undefined {
    const row = this.db
      .prepare('SELECT * FROM events WHERE LOWER(eventCode) = LOWER(?)')
      .get(eventCode);
    return row ? this.mapRow(row) : undefined;
  }

  create(data: CreateEventData): EventRecord {
    this.db
      .prepare(
        `INSERT INTO events
         (id, eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable, description, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        data.id,
        data.eventCode,
        data.name,
        data.venue,
        data.category,
        data.dateTime,
        data.ticketPrice,
        data.seatsAvailable,
        data.description,
        data.createdAt,
        data.updatedAt,
      );

    return { ...data };
  }

  update(id: string, data: UpdateEventData): EventRecord | undefined {
    const existing = this.findById(id);
    if (!existing) {
      return undefined;
    }

    const merged: EventRecord = {
      ...existing,
      eventCode: data.eventCode ?? existing.eventCode,
      name: data.name ?? existing.name,
      venue: data.venue ?? existing.venue,
      category: data.category ?? existing.category,
      dateTime: data.dateTime ?? existing.dateTime,
      ticketPrice: data.ticketPrice ?? existing.ticketPrice,
      seatsAvailable: data.seatsAvailable ?? existing.seatsAvailable,
      description: data.description ?? existing.description,
      updatedAt: data.updatedAt,
    };

    this.db
      .prepare(
        `UPDATE events
         SET eventCode = ?, name = ?, venue = ?, category = ?, dateTime = ?,
             ticketPrice = ?, seatsAvailable = ?, description = ?, updatedAt = ?
         WHERE id = ?`,
      )
      .run(
        merged.eventCode,
        merged.name,
        merged.venue,
        merged.category,
        merged.dateTime,
        merged.ticketPrice,
        merged.seatsAvailable,
        merged.description,
        merged.updatedAt,
        id,
      );

    return merged;
  }

  delete(id: string): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return Number(result.changes) > 0;
  }

  private mapRow(row: Record<string, unknown>): EventRecord {
    return {
      id: String(row.id),
      eventCode: String(row.eventCode),
      name: String(row.name),
      venue: String(row.venue),
      category: String(row.category),
      dateTime: String(row.dateTime),
      ticketPrice: Number(row.ticketPrice),
      seatsAvailable: Number(row.seatsAvailable),
      description: String(row.description ?? ''),
      createdAt: String(row.createdAt),
      updatedAt: String(row.updatedAt),
    };
  }
}
