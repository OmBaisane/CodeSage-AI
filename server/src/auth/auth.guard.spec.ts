import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthGuard } from './auth.guard.js';

describe('AuthGuard', () => {
  let authGuard: AuthGuard;

  const prisma = {
    session: {
      findFirst: vi.fn(),
    },
  };

  const reflector = {
    getAllAndOverride: vi.fn(),
  };

  const token = 'a'.repeat(43);

  const user = {
    id: 'user-1',
    email: 'test@example.com',
  };

  function createContext(cookies?: Record<string, unknown>) {
    const request = { cookies };

    const context = {
      getHandler: vi.fn(),
      getClass: vi.fn(),
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    };

    return {
      context: context as unknown as ExecutionContext,
      request,
    };
  }

  beforeEach(() => {
    vi.clearAllMocks();

    reflector.getAllAndOverride.mockReturnValue(false);
    prisma.session.findFirst.mockResolvedValue({
      user,
    });

    authGuard = new AuthGuard(
      prisma as unknown as PrismaService,
      reflector as unknown as Reflector,
    );
  });

  it('allows access with a valid active session', async () => {
    const { context, request } = createContext({
      codesage_session: token,
    });

    await expect(authGuard.canActivate(context)).resolves.toBe(true);

    expect(prisma.session.findFirst).toHaveBeenCalledOnce();
    expect(request).toHaveProperty('user', user);
  });

  it('allows public routes without checking a session', async () => {
    reflector.getAllAndOverride.mockReturnValue(true);

    const { context } = createContext();

    await expect(authGuard.canActivate(context)).resolves.toBe(true);

    expect(prisma.session.findFirst).not.toHaveBeenCalled();
  });

  it('rejects requests without a session token', async () => {
    const { context } = createContext();

    await expect(authGuard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );

    expect(prisma.session.findFirst).not.toHaveBeenCalled();
  });

  it('rejects malformed session tokens', async () => {
    const { context } = createContext({
      codesage_session: 'invalid-token',
    });

    await expect(authGuard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );

    expect(prisma.session.findFirst).not.toHaveBeenCalled();
  });

  it('rejects revoked, expired, or inactive-user sessions', async () => {
    prisma.session.findFirst.mockResolvedValue(null);

    const { context } = createContext({
      codesage_session: token,
    });

    await expect(authGuard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );

    expect(prisma.session.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          revokedAt: null,
          expiresAt: expect.objectContaining({
            gt: expect.any(Date),
          }),
          user: { status: 'ACTIVE' },
        }),
      }),
    );
  });
});
