import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import type { LoginInput } from './auth.schemas.js';
import { AuthService } from './auth.service.js';

vi.mock('argon2', () => ({
  argon2id: 2,
  hash: vi.fn().mockResolvedValue('dummy-password-hash'),
  verify: vi.fn(),
}));

describe('AuthService', () => {
  let authService: AuthService;

  const prisma = {
    user: {
      findUnique: vi.fn(),
    },
    session: {
      create: vi.fn(),
    },
  };

  const config = {
    getOrThrow: vi.fn().mockReturnValue(168),
  };

  const loginInput: LoginInput = {
    email: 'test@example.com',
    password: 'test-password',
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    prisma.user.findUnique.mockResolvedValue(null);
    prisma.session.create.mockResolvedValue({});
    vi.mocked(argon2.verify).mockResolvedValue(false);

    authService = new AuthService(
      prisma as unknown as PrismaService,
      config as unknown as ConfigService,
    );

    await authService.onModuleInit();
  });

  it('verifies a dummy hash when the account does not exist', async () => {
    await expect(authService.login(loginInput)).rejects.toThrow(
      UnauthorizedException,
    );

    expect(argon2.verify).toHaveBeenCalledWith(
      'dummy-password-hash',
      loginInput.password,
    );

    expect(prisma.session.create).not.toHaveBeenCalled();
  });

  it('verifies the real password hash for suspended accounts', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: loginInput.email,
      passwordHash: 'stored-password-hash',
      status: 'SUSPENDED',
    });

    vi.mocked(argon2.verify).mockResolvedValue(true);

    await expect(authService.login(loginInput)).rejects.toThrow(
      UnauthorizedException,
    );

    expect(argon2.verify).toHaveBeenCalledWith(
      'stored-password-hash',
      loginInput.password,
    );

    expect(prisma.session.create).not.toHaveBeenCalled();
  });

  it('creates a session for a valid active account', async () => {
    const user = {
      id: 'user-1',
      email: loginInput.email,
      passwordHash: 'stored-password-hash',
      status: 'ACTIVE',
      createdAt: new Date(),
    };

    prisma.user.findUnique.mockResolvedValue(user);
    vi.mocked(argon2.verify).mockResolvedValue(true);

    const result = await authService.login(loginInput);

    expect(result.user.id).toBe(user.id);
    expect(result.user.email).toBe(user.email);
    expect(result.token).toHaveLength(43);

    expect(prisma.session.create).toHaveBeenCalledOnce();
  });
});
