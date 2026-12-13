import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { AppConfig } from '../config/env.js';
import { SqliteUserRepository } from '../repositories/UserRepository.js';
import { SqliteEventRepository } from '../repositories/EventRepository.js';
import { hashPassword } from '../utils/security.js';

function daysFromNowIso(days: number, hour = 19, minute = 0): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hour, minute, 0, 0);
  return date.toISOString();
}

/**
 * Idempotently seeds default admin, demo user, and initial upcoming events.
 */
export async function seedDatabase(db: DatabaseSync, config: AppConfig): Promise<void> {
  const userRepo = new SqliteUserRepository(db);
  const eventRepo = new SqliteEventRepository(db);

  const existingAdmin = userRepo.findByEmail(config.adminEmail);
  if (!existingAdmin) {
    const adminHash = await hashPassword(config.adminPassword);
    userRepo.create({
      id: crypto.randomUUID(),
      name: config.adminName,
      email: config.adminEmail.toLowerCase(),
      passwordHash: adminHash,
      role: 'ADMIN',
      createdAt: new Date().toISOString(),
    });
  }

  const demoUserEmail = 'user@eventhorizon.dev';
  if (!userRepo.findByEmail(demoUserEmail)) {
    const userHash = await hashPassword('User@123');
    userRepo.create({
      id: crypto.randomUUID(),
      name: 'Maya Lin',
      email: demoUserEmail,
      passwordHash: userHash,
      role: 'USER',
      createdAt: new Date().toISOString(),
    });
  }

  const existingCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM events').get();
  const eventCount = Number(existingCountRow?.cnt ?? 0);
  if (eventCount > 0) {
    return;
  }

  const now = new Date().toISOString();
  const sampleEvents = [
    {
      eventCode: 'CON-2026-01',
      name: 'Midnight Resonance: Electronic Symphony',
      venue: 'Starlight Amphitheatre, Austin',
      category: 'concert',
      dateTime: daysFromNowIso(3, 20, 0),
      ticketPrice: 85,
      seatsAvailable: 140,
      description:
        'An immersive audiovisual concert blending live analog synthesizers with a 30-piece chamber orchestra under open skies.',
    },
    {
      eventCode: 'CNF-2026-02',
      name: 'Craftsmanship & AI Engineering Summit',
      venue: 'Silicon Pavilion Hall B, San Francisco',
      category: 'conference',
      dateTime: daysFromNowIso(7, 9, 30),
      ticketPrice: 249,
      seatsAvailable: 320,
      description:
        'Full-day engineering conference exploring clean architecture, test-driven development, and AI-augmented workflows.',
    },
    {
      eventCode: 'SPT-2026-03',
      name: 'Apex Championship Finals Night',
      venue: 'Metro Grand Arena, Chicago',
      category: 'sports',
      dateTime: daysFromNowIso(11, 18, 30),
      ticketPrice: 120,
      seatsAvailable: 6,
      description:
        'High-stakes championship showdown featuring elite contenders and courtside fan experiences.',
    },
    {
      eventCode: 'THT-2026-04',
      name: 'The Clockwork Sonata (Premiere)',
      venue: 'Royal Lyric Playhouse, New York',
      category: 'theatre',
      dateTime: daysFromNowIso(14, 19, 30),
      ticketPrice: 95,
      seatsAvailable: 88,
      description:
        'An acclaimed contemporary stage drama set inside a twilight conservatory where memory and music collide.',
    },
    {
      eventCode: 'CON-2026-05',
      name: 'Velvet Horizon Indie Showcase',
      venue: 'The Foundry Warehouse, Seattle',
      category: 'concert',
      dateTime: daysFromNowIso(18, 21, 0),
      ticketPrice: 55,
      seatsAvailable: 0,
      description:
        'Intimate warehouse live set spotlighting four breakthrough indie-electronic bands.',
    },
    {
      eventCode: 'CNF-2026-06',
      name: 'Design Systems & Motion Frontiers',
      venue: 'Harborview Design Center, Boston',
      category: 'conference',
      dateTime: daysFromNowIso(24, 10, 0),
      ticketPrice: 175,
      seatsAvailable: 210,
      description:
        'Hands-on workshops and talks for product designers and frontend engineers crafting kinetic interfaces.',
    },
    {
      eventCode: 'SPT-2026-07',
      name: 'Twilight Waterfront Half-Marathon',
      venue: 'Marina Promenade, San Diego',
      category: 'sports',
      dateTime: daysFromNowIso(30, 17, 0),
      ticketPrice: 45,
      seatsAvailable: 450,
      description:
        'Scenic coastal sunset race complete with timed chip tracking, pacing teams, and finish-line festival.',
    },
    {
      eventCode: 'THT-2026-08',
      name: 'Othello Reimagined: Modern Noir',
      venue: 'Globe Stage Studio, London',
      category: 'theatre',
      dateTime: daysFromNowIso(36, 19, 0),
      ticketPrice: 110,
      seatsAvailable: 64,
      description:
        'A razor-sharp noir adaptation bringing Shakespearean intrigue into a candlelit architectural stage.',
    },
  ];

  for (const evt of sampleEvents) {
    eventRepo.create({
      id: crypto.randomUUID(),
      ...evt,
      createdAt: now,
      updatedAt: now,
    });
  }
}
