import type { DatabaseSync } from 'node:sqlite';
import type { User, UserRole } from '../types/models.js';

export interface CreateUserInput {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
}

export interface IUserRepository {
  findByEmail(email: string): User | undefined;
  findById(id: string): User | undefined;
  create(input: CreateUserInput): User;
}

/**
 * SQLite-backed implementation of user persistence operations.
 */
export class SqliteUserRepository implements IUserRepository {
  constructor(private readonly db: DatabaseSync) {}

  findByEmail(email: string): User | undefined {
    const row = this.db
      .prepare('SELECT id, name, email, passwordHash, role, createdAt FROM users WHERE lower(email) = lower(?)')
      .get(email);
    return row ? this.mapRow(row) : undefined;
  }

  findById(id: string): User | undefined {
    const row = this.db
      .prepare('SELECT id, name, email, passwordHash, role, createdAt FROM users WHERE id = ?')
      .get(id);
    return row ? this.mapRow(row) : undefined;
  }

  create(input: CreateUserInput): User {
    this.db
      .prepare(
        `INSERT INTO users (id, name, email, passwordHash, role, createdAt)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(input.id, input.name, input.email, input.passwordHash, input.role, input.createdAt);

    return { ...input };
  }

  private mapRow(row: Record<string, unknown>): User {
    return {
      id: String(row.id),
      name: String(row.name),
      email: String(row.email),
      passwordHash: String(row.passwordHash),
      role: String(row.role) as UserRole,
      createdAt: String(row.createdAt),
    };
  }
}
