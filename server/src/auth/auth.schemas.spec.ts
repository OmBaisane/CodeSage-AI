import { describe, expect, it } from 'vitest';
import { registerSchema } from './auth.schemas.js';

describe('registerSchema', () => {
  it('requires and trims a full name', () => {
    const result = registerSchema.safeParse({
      name: '  Example Developer  ',
      email: 'DEV@example.com',
      password: 'a-secure-password',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe('Example Developer');
      expect(result.data.email).toBe('dev@example.com');
    }
  });

  it('rejects a missing or blank full name', () => {
    expect(
      registerSchema.safeParse({
        email: 'dev@example.com',
        password: 'a-secure-password',
      }).success,
    ).toBe(false);

    expect(
      registerSchema.safeParse({
        name: '   ',
        email: 'dev@example.com',
        password: 'a-secure-password',
      }).success,
    ).toBe(false);
  });
});
