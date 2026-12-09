import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RolesGuard } from './roles.guard.js';

describe('RolesGuard', () => {
  let rolesGuard: RolesGuard;

  const reflector = {
    getAllAndOverride: vi.fn(),
  };

  function createContext(role: 'USER' | 'ADMIN') {
    const request = {
      user: {
        id: 'user-1',
        email: 'test@example.com',
        role,
      },
    };

    const context = {
      getHandler: vi.fn(),
      getClass: vi.fn(),
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    };

    return context as unknown as ExecutionContext;
  }

  beforeEach(() => {
    vi.clearAllMocks();

    rolesGuard = new RolesGuard(reflector as unknown as Reflector);
  });

  it('allows access when no roles are required', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);

    expect(rolesGuard.canActivate(createContext('USER'))).toBe(true);
  });

  it('allows an admin to access admin-only routes', () => {
    reflector.getAllAndOverride.mockReturnValue(['ADMIN']);

    expect(rolesGuard.canActivate(createContext('ADMIN'))).toBe(true);
  });

  it('rejects a regular user from admin-only routes', () => {
    reflector.getAllAndOverride.mockReturnValue(['ADMIN']);

    expect(() => rolesGuard.canActivate(createContext('USER'))).toThrow(
      ForbiddenException,
    );
  });

  it('allows a user when USER role is required', () => {
    reflector.getAllAndOverride.mockReturnValue(['USER']);

    expect(rolesGuard.canActivate(createContext('USER'))).toBe(true);
  });
});
