import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createTestContext, type TestContext } from './helpers/testDb.js';
import { createAuthenticatedUser, futureIso, pastIso } from './helpers/authHelper.js';

describe('Bookings, Add-Seats, & Cancellation API (TDD)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;
  let userId: string;
  let otherUserToken: string;

  beforeEach(async () => {
    ctx = createTestContext();
    adminToken = (await createAuthenticatedUser(ctx, { role: 'ADMIN' })).token;
    const user = await createAuthenticatedUser(ctx, { role: 'USER', name: 'Alice' });
    userToken = user.token;
    userId = user.user.id;
    otherUserToken = (await createAuthenticatedUser(ctx, { role: 'USER', name: 'Bob' })).token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  async function seedUpcomingEvent(overrides: Record<string, unknown> = {}) {
    const res = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-BOOK-1',
        name: 'Aurora Synth Concert',
        venue: 'Neon Dome',
        category: 'concert',
        dateTime: futureIso(5),
        ticketPrice: 50,
        seatsAvailable: 10,
        ...overrides,
      });
    expect(res.status).toBe(201);
    return res.body.event as {
      id: string;
      eventCode: string;
      ticketPrice: number;
      seatsAvailable: number;
    };
  }

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates totalPrice, stores confirmed booking, and decrements seatsAvailable', async () => {
      const event = await seedUpcomingEvent({ ticketPrice: 75, seatsAvailable: 10 });

      const res = await request(ctx.app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        userId,
        eventId: event.id,
        tickets: 3,
        totalPrice: 225,
        status: 'confirmed',
      });
      expect(res.body.booking.id).toBeTypeOf('string');
      expect(res.body.booking.bookedAt).toBeTypeOf('string');
      expect(res.body.event.seatsAvailable).toBe(7);

      const fetched = await request(ctx.app)
        .get(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(fetched.body.event.seatsAvailable).toBe(7);
    });

    it('preserves historical booking totalPrice even if admin later changes event ticketPrice', async () => {
      const event = await seedUpcomingEvent({ ticketPrice: 100, seatsAvailable: 20 });

      const bookingRes = await request(ctx.app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      expect(bookingRes.status).toBe(201);
      expect(bookingRes.body.booking.totalPrice).toBe(200);

      await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 150 });

      const myBookings = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);
      expect(myBookings.status).toBe(200);
      expect(myBookings.body.bookings[0].totalPrice).toBe(200);
    });

    it('rejects invalid ticket counts (0, negative, decimal, non-number) without changing seats', async () => {
      const event = await seedUpcomingEvent({ seatsAvailable: 10 });

      for (const payload of [{ tickets: 0 }, { tickets: -2 }, { tickets: 1.5 }, { tickets: '2' }, {}]) {
        const res = await request(ctx.app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send(payload);
        expect(res.status).toBe(400);
      }

      const check = await request(ctx.app)
        .get(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(check.body.event.seatsAvailable).toBe(10);
    });

    it('rejects booking more tickets than seatsAvailable without modifying seats', async () => {
      const event = await seedUpcomingEvent({ seatsAvailable: 4 });

      const res = await request(ctx.app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 5 });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/seats|available/i);

      const check = await request(ctx.app)
        .get(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(check.body.event.seatsAvailable).toBe(4);
    });

    it('rejects booking a past event', async () => {
      const pastEvent = await seedUpcomingEvent({
        eventCode: 'PAST-BOOK-1',
        dateTime: pastIso(1),
        seatsAvailable: 20,
      });

      const res = await request(ctx.app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|already started/i);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows admin to add seats to an event and forbids non-admin users', async () => {
      const event = await seedUpcomingEvent({ seatsAvailable: 10 });

      const forbidden = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 25 });
      expect(forbidden.status).toBe(403);

      const res = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.event.seatsAvailable).toBe(60);
    });

    it('rejects invalid seat counts on add-seats', async () => {
      const event = await seedUpcomingEvent({ seatsAvailable: 10 });

      const res = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: -5 });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('lists only the logged-in user bookings with event details', async () => {
      const event = await seedUpcomingEvent({ eventCode: 'EVT-ME-1', seatsAvailable: 30 });

      await request(ctx.app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      await request(ctx.app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ tickets: 3 });

      const res = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(1);
      expect(res.body.bookings[0]).toMatchObject({
        userId,
        tickets: 2,
        status: 'confirmed',
        event: {
          id: event.id,
          eventCode: 'EVT-ME-1',
          name: 'Aurora Synth Concert',
        },
      });
    });

    it('cancels own booking before event starts, returns seats, and rejects cancelling twice', async () => {
      const event = await seedUpcomingEvent({ seatsAvailable: 10 });

      const bookRes = await request(ctx.app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id as string;

      const cancelRes = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');
      expect(cancelRes.body.booking.cancelledAt).toBeTypeOf('string');
      expect(cancelRes.body.event.seatsAvailable).toBe(10);

      const secondCancel = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(secondCancel.status).toBe(409);
      expect(secondCancel.body.error).toMatch(/already cancelled/i);
    });

    it('forbids cancelling another user booking (even by an admin)', async () => {
      const event = await seedUpcomingEvent({ seatsAvailable: 10 });

      const bookRes = await request(ctx.app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id as string;

      const byOtherUser = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);
      expect(byOtherUser.status).toBe(403);

      const byAdmin = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(byAdmin.status).toBe(403);
    });

    it('rejects cancelling a booking after the event has already started', async () => {
      const event = await seedUpcomingEvent({ seatsAvailable: 10, dateTime: futureIso(2) });

      const bookRes = await request(ctx.app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id as string;

      // Simulate time passing so the event is now in the past
      await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ dateTime: pastIso(1) });

      const cancelRes = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toMatch(/started|past/i);
    });
  });
});
