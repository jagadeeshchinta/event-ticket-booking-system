import crypto from 'node:crypto';
import request from 'supertest';
import { SqliteUserRepository } from '../../src/repositories/UserRepository.js';
import { hashPassword, signAuthToken } from '../../src/utils/security.js';
import type { TestContext } from './testDb.js';

export async function createAuthenticatedUser(
  ctx: TestContext,
  options: { name?: string; email?: string; password?: string; role?: 'USER' | 'ADMIN' } = {},
) {
  const role = options.role ?? 'USER';
  const name = options.name ?? (role === 'ADMIN' ? 'Admin Tester' : 'Standard User');
  const email = options.email ?? `${role.toLowerCase()}-${crypto.randomUUID().slice(0, 8)}@example.com`;
  const password = options.password ?? 'Password123!';

  if (role === 'ADMIN') {
    const repo = new SqliteUserRepository(ctx.db);
    const passwordHash = await hashPassword(password);
    const user = repo.create({
      id: crypto.randomUUID(),
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: 'ADMIN',
      createdAt: new Date().toISOString(),
    });
    const token = signAuthToken(
      { sub: user.id, email: user.email, role: user.role, name: user.name },
      ctx.config.jwtSecret,
      ctx.config.jwtExpiresIn,
    );
    return { token, user, password };
  }

  const res = await request(ctx.app)
    .post('/api/auth/register')
    .send({ name, email, password });

  return { token: res.body.token as string, user: res.body.user, password };
}

export function futureIso(daysFromNow: number, hoursOffset = 0): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysFromNow);
  date.setUTCHours(date.getUTCHours() + hoursOffset);
  return date.toISOString();
}

export function pastIso(daysAgo: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - daysAgo);
  return date.toISOString();
}
