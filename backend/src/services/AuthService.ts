import crypto from 'node:crypto';
import type { PublicUser, User } from '../types/models.js';
import type { IUserRepository } from '../repositories/UserRepository.js';
import { ConflictError, NotFoundError, UnauthorizedError } from '../errors/AppError.js';
import { hashPassword, signAuthToken, verifyPassword } from '../utils/security.js';
import {
  normalizeAndValidateEmail,
  requireNonEmptyString,
  validatePassword,
} from '../utils/validation.js';

export interface AuthResponse {
  token: string;
  user: PublicUser;
}

/**
 * Handles user registration, authentication, and profile retrieval.
 */
export class AuthService {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly jwtSecret: string,
    private readonly jwtExpiresIn: string,
  ) {}

  async register(input: { name?: unknown; email?: unknown; password?: unknown }): Promise<AuthResponse> {
    const name = requireNonEmptyString(input.name, 'Name');
    const email = normalizeAndValidateEmail(input.email);
    const password = validatePassword(input.password);

    const existing = this.userRepo.findByEmail(email);
    if (existing) {
      throw new ConflictError('An account with this email already exists', 'EMAIL_EXISTS');
    }

    const passwordHash = await hashPassword(password);
    const user = this.userRepo.create({
      id: crypto.randomUUID(),
      name,
      email,
      passwordHash,
      role: 'USER',
      createdAt: new Date().toISOString(),
    });

    return this.buildAuthResponse(user);
  }

  async login(input: { email?: unknown; password?: unknown }): Promise<AuthResponse> {
    const email = normalizeAndValidateEmail(input.email);
    const password = requireNonEmptyString(input.password, 'Password');

    const user = this.userRepo.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    return this.buildAuthResponse(user);
  }

  getProfile(userId: string): PublicUser {
    const user = this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError('User account not found');
    }
    return this.toPublicUser(user);
  }

  private buildAuthResponse(user: User): AuthResponse {
    const token = signAuthToken(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
      },
      this.jwtSecret,
      this.jwtExpiresIn,
    );

    return {
      token,
      user: this.toPublicUser(user),
    };
  }

  private toPublicUser(user: User): PublicUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  }
}
