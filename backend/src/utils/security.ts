import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { UserRole } from '../types/models.js';

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  name: string;
}

const BCRYPT_ROUNDS = 10;

export async function hashPassword(plainText: string): Promise<string> {
  return bcrypt.hash(plainText, BCRYPT_ROUNDS);
}

export async function verifyPassword(plainText: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plainText, hash);
}

export function signAuthToken(
  payload: JwtPayload,
  secret: string,
  expiresIn: string,
): string {
  const options: SignOptions = {
    expiresIn: expiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, secret, options);
}

export function verifyAuthToken(token: string, secret: string): JwtPayload {
  const decoded = jwt.verify(token, secret);
  if (typeof decoded === 'string' || !decoded.sub || !decoded.role) {
    throw new Error('Malformed token payload');
  }
  return {
    sub: String(decoded.sub),
    email: String(decoded.email),
    role: decoded.role as UserRole,
    name: String(decoded.name ?? ''),
  };
}
