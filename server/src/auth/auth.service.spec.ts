import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';
import { AuthService } from './auth.service.js';

vi.mock('argon2', () => ({
  argon2id: 2,
  hash: vi.fn().mockResolvedValue('dummy-password-hash'),
  verify: vi.fn(),
}));

describe('AuthService', () => {
  let authService: AuthService;

  const transaction = {
    user: {
      create: vi.fn(),
      update: vi.fn(),
    },
    session: {
      create: vi.fn(),
      updateMany: vi.fn(),
    },
  };

  const prisma = {
    user: {
      findUnique: vi.fn(),
      delete: vi.fn(),
    },
    session: {
      create: vi.fn(),
      updateMany: vi.fn(),
    },
    $transaction: vi.fn(
      async (callback: (tx: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
    ),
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
    prisma.user.delete.mockResolvedValue({});
    prisma.session.create.mockResolvedValue({});
    prisma.session.updateMany.mockResolvedValue({ count: 1 });

    transaction.user.create.mockResolvedValue({
      id: 'user-1',
      name: 'Test User',
      email: 'test@example.com',
      createdAt: new Date(),
    });
    transaction.user.update.mockResolvedValue({});
    transaction.session.create.mockResolvedValue({});
    transaction.session.updateMany.mockResolvedValue({ count: 1 });

    vi.mocked(argon2.verify).mockResolvedValue(false);

    authService = new AuthService(
      prisma as unknown as PrismaService,
      config as unknown as ConfigService,
    );

    await authService.onModuleInit();
  });

  it('persists the full name when registering a user', async () => {
    const input: RegisterInput = {
      name: 'Test User',
      email: 'test@example.com',
      password: 'a-secure-password',
    };

    const result = await authService.register(input);

    expect(transaction.user.create).toHaveBeenCalledWith({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: 'dummy-password-hash',
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
    });
    expect(result.user.name).toBe(input.name);
    expect(transaction.session.create).toHaveBeenCalledOnce();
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

  it('revokes existing sessions and creates a new session when password changes', async () => {
    prisma.user.findUnique.mockResolvedValue({
      passwordHash: 'stored-password-hash',
      status: 'ACTIVE',
    });

    vi.mocked(argon2.verify).mockResolvedValue(true);

    const result = await authService.changePassword('user-1', {
      currentPassword: 'old-password',
      newPassword: 'new-password',
    });

    expect(argon2.verify).toHaveBeenCalledWith(
      'stored-password-hash',
      'old-password',
    );

    expect(transaction.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { passwordHash: 'dummy-password-hash' },
    });

    expect(transaction.session.updateMany).toHaveBeenCalledWith({
      where: {
        userId: 'user-1',
        revokedAt: null,
      },
      data: {
        revokedAt: expect.any(Date),
      },
    });

    expect(transaction.session.create).toHaveBeenCalledWith({
      data: {
        tokenHash: expect.any(String),
        userId: 'user-1',
        expiresAt: expect.any(Date),
      },
    });

    expect(result.token).toHaveLength(43);
    expect(result.expiresAt).toBeInstanceOf(Date);
    expect(prisma.$transaction).toHaveBeenCalledOnce();
  });

  it('rejects password changes when the current password is incorrect', async () => {
    prisma.user.findUnique.mockResolvedValue({
      passwordHash: 'stored-password-hash',
      status: 'ACTIVE',
    });

    vi.mocked(argon2.verify).mockResolvedValue(false);

    await expect(
      authService.changePassword('user-1', {
        currentPassword: 'wrong-password',
        newPassword: 'new-password',
      }),
    ).rejects.toThrow(UnauthorizedException);

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('revokes the session associated with the logout token hash', async () => {
    const token = 'a'.repeat(43);
    const tokenHash = createHash('sha256').update(token).digest('hex');

    await authService.logout(token);

    expect(prisma.session.updateMany).toHaveBeenCalledWith({
      where: {
        tokenHash,
        revokedAt: null,
      },
      data: {
        revokedAt: expect.any(Date),
      },
    });
  });

  it('deletes an account when the password is correct', async () => {
    prisma.user.findUnique.mockResolvedValue({
      passwordHash: 'stored-password-hash',
      status: 'ACTIVE',
    });

    vi.mocked(argon2.verify).mockResolvedValue(true);

    await authService.deleteAccount('user-1', {
      password: 'correct-password',
    });

    expect(argon2.verify).toHaveBeenCalledWith(
      'stored-password-hash',
      'correct-password',
    );

    expect(prisma.user.delete).toHaveBeenCalledWith({
      where: { id: 'user-1' },
    });
  });

  it('rejects account deletion when the password is incorrect', async () => {
    prisma.user.findUnique.mockResolvedValue({
      passwordHash: 'stored-password-hash',
      status: 'ACTIVE',
    });

    vi.mocked(argon2.verify).mockResolvedValue(false);

    await expect(
      authService.deleteAccount('user-1', {
        password: 'wrong-password',
      }),
    ).rejects.toThrow(UnauthorizedException);

    expect(prisma.user.delete).not.toHaveBeenCalled();
  });
});
