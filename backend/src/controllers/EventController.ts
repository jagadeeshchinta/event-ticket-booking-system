import type { NextFunction, Request, Response } from 'express';
import type { EventService } from '../services/EventService.js';

/**
 * Express handlers for event listing, searching, and admin CRUD operations.
 */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  list = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const includePast =
        req.user?.role === 'ADMIN' && req.query.includePast === 'true';
      const events = this.eventService.listEvents(includePast);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  search = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const query = req.query;
      const includePast =
        req.user?.role === 'ADMIN' && query.includePast === 'true';
      const events = this.eventService.searchEvents({
        q: typeof query.q === 'string' ? query.q : undefined,
        name: typeof query.name === 'string' ? query.name : undefined,
        venue: typeof query.venue === 'string' ? query.venue : undefined,
        category: typeof query.category === 'string' ? query.category : undefined,
        startDate:
          typeof query.startDate === 'string'
            ? query.startDate
            : typeof query.from === 'string'
              ? query.from
              : undefined,
        endDate:
          typeof query.endDate === 'string'
            ? query.endDate
            : typeof query.to === 'string'
              ? query.to
              : undefined,
        minPrice: typeof query.minPrice === 'string' ? query.minPrice : undefined,
        maxPrice: typeof query.maxPrice === 'string' ? query.maxPrice : undefined,
        includePast,
      });
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  getById = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const event = this.eventService.getEventById(String(req.params.id));
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  create = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const event = this.eventService.createEvent(req.body ?? {});
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  };

  update = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const event = this.eventService.updateEvent(String(req.params.id), req.body ?? {});
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  remove = (req: Request, res: Response, next: NextFunction): void => {
    try {
      this.eventService.deleteEvent(String(req.params.id));
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (err) {
      next(err);
    }
  };
}
