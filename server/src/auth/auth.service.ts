import {
  ConflictException,
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '../generated/prisma/client.js';
import { createHash, randomBytes } from 'node:crypto';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  ChangePasswordInput,
  DeleteAccountInput,
  LoginInput,
  RegisterInput,
  UpdateNameInput,
} from './auth.schemas.js';

@Injectable()
export class AuthService implements OnModuleInit {
  private dummyPasswordHash = '';

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.dummyPasswordHash = await argon2.hash(
      randomBytes(32).toString('hex'),
      {
        type: argon2.argon2id,
      },
    );
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private createToken(): string {
    return randomBytes(32).toString('base64url');
  }

  private getSessionExpiry(): Date {
    const hours = this.config.getOrThrow<number>('SESSION_TTL_HOURS');

    return new Date(Date.now() + hours * 60 * 60 * 1000);
  }

  async register(input: RegisterInput) {
    const passwordHash = await argon2.hash(input.password, {
      type: argon2.argon2id,
    });

    const token = this.createToken();
    const expiresAt = this.getSessionExpiry();

    try {
      const user = await this.prisma.$transaction(async (tx) => {
        const createdUser = await tx.user.create({
          data: {
            name: input.name,
            email: input.email,
            passwordHash,
          },
          select: {
            id: true,
            name: true,
            email: true,
            createdAt: true,
          },
        });

        await tx.session.create({
          data: {
            tokenHash: this.hashToken(token),
            userId: createdUser.id,
            expiresAt,
          },
        });

        return createdUser;
      });

      return { user, token, expiresAt };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'An account with this email already exists.',
        );
      }

      throw error;
    }
  }

  async login(input: LoginInput) {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
    });

    const passwordHash = user?.passwordHash ?? this.dummyPasswordHash;

    const passwordValid = await argon2.verify(passwordHash, input.password);

    if (!user || user.status !== 'ACTIVE' || !passwordValid) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const token = this.createToken();
    const expiresAt = this.getSessionExpiry();

    await this.prisma.session.create({
      data: {
        tokenHash: this.hashToken(token),
        userId: user.id,
        expiresAt,
      },
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt,
      },
      token,
      expiresAt,
    };
  }

  async updateName(userId: string, input: UpdateNameInput) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { name: input.name },
      select: {
        id: true,
        name: true,
      },
    });

    return user;
  }
  async changePassword(userId: string, input: ChangePasswordInput) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        passwordHash: true,
        status: true,
      },
    });

    if (
      !user ||
      user.status !== 'ACTIVE' ||
      !(await argon2.verify(user.passwordHash, input.currentPassword))
    ) {
      throw new UnauthorizedException('Current password is incorrect.');
    }

    const newPasswordHash = await argon2.hash(input.newPassword, {
      type: argon2.argon2id,
    });

    const token = this.createToken();
    const expiresAt = this.getSessionExpiry();
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { passwordHash: newPasswordHash },
      });

      await tx.session.updateMany({
        where: {
          userId,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      });

      await tx.session.create({
        data: {
          tokenHash: this.hashToken(token),
          userId,
          expiresAt,
        },
      });
    });

    return { token, expiresAt };
  }

  async deleteAccount(
    userId: string,
    input: DeleteAccountInput,
  ): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        passwordHash: true,
        status: true,
      },
    });

    if (
      !user ||
      user.status !== 'ACTIVE' ||
      !(await argon2.verify(user.passwordHash, input.password))
    ) {
      throw new UnauthorizedException('Invalid password.');
    }

    await this.prisma.user.delete({
      where: { id: userId },
    });
  }

  async logout(token: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: {
        tokenHash: this.hashToken(token),
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }
}
