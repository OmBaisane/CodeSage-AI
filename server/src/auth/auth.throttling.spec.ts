import { ConfigService } from '@nestjs/config';
import { INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

describe('Auth rate limiting (integration)', () => {
  let app: INestApplication<App>;

  const authService = {
    login: vi.fn().mockResolvedValue({
      token: 'a'.repeat(43),
      expiresAt: new Date(Date.now() + 60_000),
      user: {
        id: 'test-user',
        email: 'test@example.com',
      },
    }),
    register: vi.fn().mockResolvedValue({
      token: 'a'.repeat(43),
      expiresAt: new Date(Date.now() + 60_000),
      user: {
        id: 'test-user',
        email: 'test@example.com',
      },
    }),
  };

  beforeEach(async () => {
    authService.login.mockClear();
    authService.register.mockClear();

    const moduleFixture = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot([
          {
            name: 'default',
            ttl: 60_000,
            limit: 100,
          },
        ]),
      ],
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: authService,
        },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: vi.fn().mockReturnValue('test'),
          },
        },
        {
          provide: APP_GUARD,
          useClass: ThrottlerGuard,
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('allows 10 login attempts and blocks the 11th', async () => {
    const server = request(app.getHttpServer());

    for (let i = 0; i < 10; i++) {
      await server
        .post('/auth/login')
        .send({
          email: 'test@example.com',
          password: 'test-password',
        })
        .expect(200);
    }

    await server
      .post('/auth/login')
      .send({
        email: 'test@example.com',
        password: 'test-password',
      })
      .expect(429);

    expect(authService.login).toHaveBeenCalledTimes(10);
  });

  it('allows 5 registration attempts and blocks the 6th', async () => {
    const server = request(app.getHttpServer());

    for (let i = 0; i < 5; i++) {
      await server
        .post('/auth/register')
        .send({
          name: 'Test User',
          email: 'test@example.com',
          password: 'test-password',
        })
        .expect(201);
    }

    await server
      .post('/auth/register')
      .send({
        email: 'test@example.com',
        password: 'test-password',
      })
      .expect(429);

    expect(authService.register).toHaveBeenCalledTimes(5);
  });
});
