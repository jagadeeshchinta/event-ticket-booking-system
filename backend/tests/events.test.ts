import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createTestContext, type TestContext } from './helpers/testDb.js';
import { createAuthenticatedUser, futureIso, pastIso } from './helpers/authHelper.js';

describe('Events API & Search (TDD)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = createTestContext();
    adminToken = (await createAuthenticatedUser(ctx, { role: 'ADMIN' })).token;
    userToken = (await createAuthenticatedUser(ctx, { role: 'USER' })).token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('Protected access & Admin RBAC', () => {
    it('rejects unauthenticated requests to GET /api/events and /api/events/search', async () => {
      const listRes = await request(ctx.app).get('/api/events');
      expect(listRes.status).toBe(401);

      const searchRes = await request(ctx.app).get('/api/events/search?category=concert');
      expect(searchRes.status).toBe(401);
    });

    it('forbids non-admin users from creating, updating, or deleting events', async () => {
      const createRes = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'CON-101',
          name: 'Rock Night',
          venue: 'Arena One',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 75,
          seatsAvailable: 100,
        });
      expect(createRes.status).toBe(403);

      const createdByAdmin = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CON-101',
          name: 'Rock Night',
          venue: 'Arena One',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 75,
          seatsAvailable: 100,
        });
      expect(createdByAdmin.status).toBe(201);
      const eventId = createdByAdmin.body.event.id;

      const updateRes = await request(ctx.app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });
      expect(updateRes.status).toBe(403);

      const deleteRes = await request(ctx.app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(deleteRes.status).toBe(403);
    });
  });

  describe('Event CRUD & Unique Event Code Rule', () => {
    it('allows admin to create an event with all required fields', async () => {
      const eventDate = futureIso(10);
      const res = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONF-2026',
          name: 'Global TypeScript Summit',
          venue: 'Convention Center Hall A',
          category: 'conference',
          dateTime: eventDate,
          ticketPrice: 149.5,
          seatsAvailable: 250,
          description: 'Annual architecture and TDD summit',
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'CONF-2026',
        name: 'Global TypeScript Summit',
        venue: 'Convention Center Hall A',
        category: 'conference',
        ticketPrice: 149.5,
        seatsAvailable: 250,
      });
      expect(res.body.event.id).toBeTypeOf('string');
    });

    it('rejects creating an event with a duplicate eventCode (case-insensitive)', async () => {
      await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-DUP-1',
          name: 'First Event',
          venue: 'Hall A',
          category: 'concert',
          dateTime: futureIso(4),
          ticketPrice: 50,
          seatsAvailable: 40,
        });

      const dup = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'evt-dup-1',
          name: 'Duplicate Event',
          venue: 'Hall B',
          category: 'concert',
          dateTime: futureIso(6),
          ticketPrice: 60,
          seatsAvailable: 30,
        });

      expect(dup.status).toBe(409);
      expect(dup.body.error).toMatch(/event code/i);
    });

    it('allows updating an event with its own eventCode, but rejects colliding with another eventCode', async () => {
      const first = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'SPT-001',
          name: 'City Marathon',
          venue: 'Central Park',
          category: 'sports',
          dateTime: futureIso(7),
          ticketPrice: 40,
          seatsAvailable: 500,
        });

      const second = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'SPT-002',
          name: 'Championship Finals',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: futureIso(12),
          ticketPrice: 120,
          seatsAvailable: 300,
        });

      const sameCodeUpdate = await request(ctx.app)
        .put(`/api/events/${first.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'SPT-001',
          name: 'City Marathon 2026',
          ticketPrice: 45,
        });
      expect(sameCodeUpdate.status).toBe(200);
      expect(sameCodeUpdate.body.event.name).toBe('City Marathon 2026');
      expect(sameCodeUpdate.body.event.ticketPrice).toBe(45);

      const conflictUpdate = await request(ctx.app)
        .put(`/api/events/${second.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'SPT-001' });
      expect(conflictUpdate.status).toBe(409);
      expect(conflictUpdate.body.error).toMatch(/event code/i);
    });

    it('allows admin to delete an event and returns 404 for unknown event IDs', async () => {
      const created = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'THT-009',
          name: 'Hamlet Live',
          venue: 'Grand Theatre',
          category: 'theatre',
          dateTime: futureIso(9),
          ticketPrice: 80,
          seatsAvailable: 120,
        });

      const eventId = created.body.event.id;
      const del = await request(ctx.app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(del.status).toBe(200);

      const delMissing = await request(ctx.app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delMissing.status).toBe(404);
    });

    it('rejects negative ticketPrice or fractional/negative seatsAvailable', async () => {
      const badPrice = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-1',
          name: 'Bad Event',
          venue: 'Nowhere',
          category: 'concert',
          dateTime: futureIso(2),
          ticketPrice: -10,
          seatsAvailable: 20,
        });
      expect(badPrice.status).toBe(400);

      const badSeats = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-2',
          name: 'Bad Seats Event',
          venue: 'Nowhere',
          category: 'concert',
          dateTime: futureIso(2),
          ticketPrice: 25,
          seatsAvailable: 12.5,
        });
      expect(badSeats.status).toBe(400);
    });
  });

  describe('Upcoming Listing & Search Filtering', () => {
    beforeEach(async () => {
      const seedEvents = [
        {
          eventCode: 'PAST-001',
          name: 'Yesterday Concert',
          venue: 'Old Hall',
          category: 'concert',
          dateTime: pastIso(2),
          ticketPrice: 30,
          seatsAvailable: 50,
        },
        {
          eventCode: 'CON-201',
          name: 'Midnight Jazz Collective',
          venue: 'Blue Note Lounge',
          category: 'concert',
          dateTime: futureIso(3),
          ticketPrice: 65,
          seatsAvailable: 80,
        },
        {
          eventCode: 'CNF-202',
          name: 'AI & Cloud Expo',
          venue: 'Tech Hub Arena',
          category: 'conference',
          dateTime: futureIso(10),
          ticketPrice: 220,
          seatsAvailable: 400,
        },
        {
          eventCode: 'THT-203',
          name: 'Symphony of Shadows',
          venue: 'Royal Opera House',
          category: 'theatre',
          dateTime: futureIso(20),
          ticketPrice: 110,
          seatsAvailable: 150,
        },
      ];

      for (const evt of seedEvents) {
        await request(ctx.app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt);
      }
    });

    it('lists only upcoming events ordered chronologically on GET /api/events', async () => {
      const res = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(3);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CON-201',
        'CNF-202',
        'THT-203',
      ]);
    });

    it('filters events by name, venue, category, date range, and price range', async () => {
      const byName = await request(ctx.app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].eventCode).toBe('CON-201');

      const byVenue = await request(ctx.app)
        .get('/api/events/search?venue=Opera')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.events).toHaveLength(1);
      expect(byVenue.body.events[0].eventCode).toBe('THT-203');

      const byCategory = await request(ctx.app)
        .get('/api/events/search?category=conference')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.events).toHaveLength(1);
      expect(byCategory.body.events[0].eventCode).toBe('CNF-202');

      const byPrice = await request(ctx.app)
        .get('/api/events/search?minPrice=100&maxPrice=150')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.events).toHaveLength(1);
      expect(byPrice.body.events[0].eventCode).toBe('THT-203');

      const byDateRange = await request(ctx.app)
        .get(`/api/events/search?startDate=${encodeURIComponent(futureIso(5))}&endDate=${encodeURIComponent(futureIso(15))}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body.events).toHaveLength(1);
      expect(byDateRange.body.events[0].eventCode).toBe('CNF-202');
    });
  });
});
