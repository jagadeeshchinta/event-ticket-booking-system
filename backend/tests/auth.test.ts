import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createTestContext, type TestContext } from './helpers/testDb.js';

describe('Authentication API (TDD)', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user with hashed password and returns a JWT token', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Johnson',
          email: 'Alice@Example.com',
          password: 'Password123!',
        });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(res.body.user.id).toBeTypeOf('string');
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.user.password).toBeUndefined();
    });

    it('rejects duplicate email registration regardless of casing', async () => {
      await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Alice', email: 'alice@example.com', password: 'Password123!' });

      const duplicate = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Alice Two', email: 'ALICE@example.com', password: 'Password123!' });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error).toMatch(/already exists|registered/i);
    });

    it('rejects invalid email, empty name, or weak password', async () => {
      const badEmail = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Bob', email: 'not-an-email', password: 'Password123!' });
      expect(badEmail.status).toBe(400);

      const shortPass = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Bob', email: 'bob@example.com', password: '123' });
      expect(shortPass.status).toBe(400);

      const missingName = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: '   ', email: 'bob@example.com', password: 'Password123!' });
      expect(missingName.status).toBe(400);
    });

    it('ignores role escalation attempts during public registration', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({
          name: 'Eve Attacker',
          email: 'eve@example.com',
          password: 'Password123!',
          role: 'ADMIN',
        });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('USER');
    });
  });

  describe('POST /api/auth/login', () => {
    it('authenticates valid credentials and returns JWT + user profile', async () => {
      await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Charlie', email: 'charlie@example.com', password: 'SecretPassword1' });

      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'CHARLIE@example.com', password: 'SecretPassword1' });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Charlie',
        email: 'charlie@example.com',
        role: 'USER',
      });
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('rejects wrong password or unknown email with 401', async () => {
      await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Charlie', email: 'charlie@example.com', password: 'SecretPassword1' });

      const wrongPass = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'charlie@example.com', password: 'WrongPassword!' });
      expect(wrongPass.status).toBe(401);

      const unknownEmail = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: 'SecretPassword1' });
      expect(unknownEmail.status).toBe(401);
    });

    it('rejects missing credentials with 400', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'charlie@example.com' });

      expect(res.status).toBe(400);
    });
  });

  describe('JWT Protected Route Verification', () => {
    it('returns the authenticated user profile via GET /api/auth/me', async () => {
      const reg = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Dana', email: 'dana@example.com', password: 'Password123!' });

      const res = await request(ctx.app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${reg.body.token}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toMatchObject({
        name: 'Dana',
        email: 'dana@example.com',
        role: 'USER',
      });
    });

    it('rejects missing or tampered JWT tokens with 401', async () => {
      const noHeader = await request(ctx.app).get('/api/auth/me');
      expect(noHeader.status).toBe(401);

      const badToken = await request(ctx.app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(badToken.status).toBe(401);
    });
  });
});
