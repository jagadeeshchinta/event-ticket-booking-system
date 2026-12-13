import crypto from 'node:crypto';
import type { EventRecord } from '../types/models.js';
import type { IEventRepository, UpdateEventData } from '../repositories/EventRepository.js';
import { ConflictError, NotFoundError, ValidationError } from '../errors/AppError.js';
import {
  parseValidIsoDate,
  requireNonEmptyString,
  requireNonNegativeInteger,
  requireNonNegativeNumber,
} from '../utils/validation.js';

export interface SearchEventsQuery {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  includePast?: boolean;
}

/**
 * Business logic for event management, uniqueness rules, and filtering.
 */
export class EventService {
  constructor(private readonly eventRepo: IEventRepository) {}

  listEvents(includePast = false): EventRecord[] {
    if (includePast) {
      return this.eventRepo.findAll();
    }
    return this.eventRepo.findUpcoming(new Date().toISOString());
  }

  searchEvents(query: SearchEventsQuery): EventRecord[] {
    const minPrice = this.parseOptionalNumber(query.minPrice, 'minPrice');
    const maxPrice = this.parseOptionalNumber(query.maxPrice, 'maxPrice');

    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      throw new ValidationError('minPrice cannot exceed maxPrice');
    }

    const startDate = query.startDate ? parseValidIsoDate(query.startDate, 'startDate') : undefined;
    const endDate = query.endDate ? parseValidIsoDate(query.endDate, 'endDate') : undefined;

    if (startDate && endDate && startDate > endDate) {
      throw new ValidationError('startDate cannot be after endDate');
    }

    return this.eventRepo.search({
      q: query.q?.trim() || undefined,
      name: query.name?.trim() || undefined,
      venue: query.venue?.trim() || undefined,
      category: query.category?.trim() || undefined,
      startDate,
      endDate,
      minPrice,
      maxPrice,
      includePast: query.includePast,
      nowIso: new Date().toISOString(),
    });
  }

  getEventById(id: string): EventRecord {
    const event = this.eventRepo.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }

  createEvent(input: Record<string, unknown>): EventRecord {
    const eventCode = requireNonEmptyString(input.eventCode, 'Event code');
    const name = requireNonEmptyString(input.name, 'Event name');
    const venue = requireNonEmptyString(input.venue, 'Venue');
    const category = requireNonEmptyString(input.category, 'Category').toLowerCase();
    const dateTime = parseValidIsoDate(input.dateTime, 'Event date and time');
    const ticketPrice = requireNonNegativeNumber(input.ticketPrice, 'Ticket price');
    const seatsAvailable = requireNonNegativeInteger(input.seatsAvailable, 'Seats available');
    const description =
      typeof input.description === 'string' ? input.description.trim() : '';

    const duplicate = this.eventRepo.findByEventCode(eventCode);
    if (duplicate) {
      throw new ConflictError(
        `An event with event code "${eventCode}" already exists`,
        'DUPLICATE_EVENT_CODE',
      );
    }

    const now = new Date().toISOString();
    return this.eventRepo.create({
      id: crypto.randomUUID(),
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice,
      seatsAvailable,
      description,
      createdAt: now,
      updatedAt: now,
    });
  }

  updateEvent(id: string, input: Record<string, unknown>): EventRecord {
    const existing = this.eventRepo.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const updates: UpdateEventData = {
      updatedAt: new Date().toISOString(),
    };

    if (input.eventCode !== undefined) {
      const nextCode = requireNonEmptyString(input.eventCode, 'Event code');
      const codeOwner = this.eventRepo.findByEventCode(nextCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new ConflictError(
          `Another event already uses event code "${nextCode}"`,
          'DUPLICATE_EVENT_CODE',
        );
      }
      updates.eventCode = nextCode;
    }

    if (input.name !== undefined) {
      updates.name = requireNonEmptyString(input.name, 'Event name');
    }

    if (input.venue !== undefined) {
      updates.venue = requireNonEmptyString(input.venue, 'Venue');
    }

    if (input.category !== undefined) {
      updates.category = requireNonEmptyString(input.category, 'Category').toLowerCase();
    }

    if (input.dateTime !== undefined) {
      updates.dateTime = parseValidIsoDate(input.dateTime, 'Event date and time');
    }

    if (input.ticketPrice !== undefined) {
      updates.ticketPrice = requireNonNegativeNumber(input.ticketPrice, 'Ticket price');
    }

    if (input.seatsAvailable !== undefined) {
      updates.seatsAvailable = requireNonNegativeInteger(input.seatsAvailable, 'Seats available');
    }

    if (input.description !== undefined) {
      if (typeof input.description !== 'string') {
        throw new ValidationError('Description must be a string');
      }
      updates.description = input.description.trim();
    }

    const updated = this.eventRepo.update(id, updates);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  deleteEvent(id: string): void {
    const deleted = this.eventRepo.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }

  private parseOptionalNumber(raw: string | undefined, fieldName: string): number | undefined {
    if (raw === undefined || raw.trim() === '') {
      return undefined;
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 0) {
      throw new ValidationError(`${fieldName} must be a valid non-negative number`);
    }
    return parsed;
  }
}
