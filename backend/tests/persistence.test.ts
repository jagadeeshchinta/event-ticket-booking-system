import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createDatabase } from '../src/db/database.js';
import { seedDatabase } from '../src/db/seed.js';

describe('Database Persistence & Seeding (Refactor Verification)', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('rejects in-memory database paths', () => {
    expect(() => createDatabase(':memory:')).toThrow(/in-memory/i);
  });

  it('persists users, events, and bookings across database reconnections on disk', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'event-persist-'));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, `persist-${crypto.randomUUID()}.db`);

    const firstInstance = createApp({ dbPath, jwtSecret: 'persist-secret' });
    await seedDatabase(firstInstance.db, firstInstance.config);

    const adminLogin = await request(firstInstance.app)
      .post('/api/auth/login')
      .send({
        email: firstInstance.config.adminEmail,
        password: firstInstance.config.adminPassword,
      });
    expect(adminLogin.status).toBe(200);
    expect(adminLogin.body.user.role).toBe('ADMIN');

    const userLogin = await request(firstInstance.app)
      .post('/api/auth/login')
      .send({ email: 'user@eventhorizon.dev', password: 'User@123' });
    expect(userLogin.status).toBe(200);

    const eventsBefore = await request(firstInstance.app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userLogin.body.token}`);
    expect(eventsBefore.body.events.length).toBe(8);

    const targetEvent = eventsBefore.body.events[0];
    const bookRes = await request(firstInstance.app)
      .post(`/api/events/${targetEvent.id}/book`)
      .set('Authorization', `Bearer ${userLogin.body.token}`)
      .send({ tickets: 2 });
    expect(bookRes.status).toBe(201);
    const expectedRemaining = targetEvent.seatsAvailable - 2;

    firstInstance.close();

    // Reopen a brand new Express + SQLite instance pointing at the same file
    const secondInstance = createApp({ dbPath, jwtSecret: 'persist-secret' });
    await seedDatabase(secondInstance.db, secondInstance.config);

    const eventsAfter = await request(secondInstance.app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userLogin.body.token}`);
    expect(eventsAfter.body.events.length).toBe(8);
    const reloadedEvent = eventsAfter.body.events.find(
      (e: { id: string }) => e.id === targetEvent.id,
    );
    expect(reloadedEvent.seatsAvailable).toBe(expectedRemaining);

    const myBookings = await request(secondInstance.app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userLogin.body.token}`);
    expect(myBookings.body.bookings).toHaveLength(1);
    expect(myBookings.body.bookings[0].tickets).toBe(2);

    secondInstance.close();
  });
});
