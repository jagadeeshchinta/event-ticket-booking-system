import { ValidationError } from '../errors/AppError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function requireNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`${fieldName} is required and cannot be empty`);
  }
  return value.trim();
}

export function normalizeAndValidateEmail(value: unknown): string {
  const email = requireNonEmptyString(value, 'Email').toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    throw new ValidationError('Email address format is invalid');
  }
  return email;
}

export function validatePassword(value: unknown): string {
  if (typeof value !== 'string' || value.length < 6) {
    throw new ValidationError('Password must be at least 6 characters long');
  }
  return value;
}

export function requirePositiveWholeNumber(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new ValidationError(`${fieldName} must be a whole number of at least 1`);
  }
  return value;
}

export function requireNonNegativeNumber(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new ValidationError(`${fieldName} must be a non-negative number`);
  }
  return value;
}

export function requireNonNegativeInteger(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new ValidationError(`${fieldName} must be a non-negative whole number`);
  }
  return value;
}

export function parseValidIsoDate(value: unknown, fieldName: string): string {
  const raw = requireNonEmptyString(value, fieldName);
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError(`${fieldName} must be a valid date/time string`);
  }
  return parsed.toISOString();
}
