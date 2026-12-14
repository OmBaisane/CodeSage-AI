import { Test, type TestingModule } from '@nestjs/testing';
import { type INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { type App } from 'supertest/types.js';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { AuthService } from '../src/auth/auth.service.js';
import { ProjectsService } from '../src/projects/projects.service.js';
import { AdminService } from '../src/admin/admin.service.js';
import { ReviewsService } from '../src/reviews/reviews.service.js';
import { ReviewWorker } from '../src/reviews/review-worker.service.js';

describe('Application E2E', () => {
  let app: INestApplication<App>;

  const sessionToken = 'a'.repeat(43);

  const mockUser = {
    id: '11111111-1111-4111-8111-111111111111',
    email: 'user@example.com',
    role: 'USER' as const,
  };

  const mockAdmin = {
    id: '22222222-2222-4222-8222-222222222222',
    email: 'admin@example.com',
    role: 'ADMIN' as const,
  };

  const mockPrisma = {
    session: {
      findFirst: vi.fn(),
    },
  };

  const mockAuthService = {};

  const mockProjectsService = {
    findAll: vi.fn(),
  };

  const mockAdminService = {
    getOverview: vi.fn(),
  };

  const mockReviewsService = {};

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrisma)
      .overrideProvider(AuthService)
      .useValue(mockAuthService)
      .overrideProvider(ProjectsService)
      .useValue(mockProjectsService)
      .overrideProvider(AdminService)
      .useValue(mockAdminService)
      .overrideProvider(ReviewsService)
      .useValue(mockReviewsService)
      .overrideProvider(ReviewWorker)
      .useValue({})
      .compile();

    app = moduleFixture.createNestApplication();

    app.use(cookieParser());

    await app.init();
  });

  beforeEach(() => {
    vi.clearAllMocks();

    mockPrisma.session.findFirst.mockResolvedValue({
      user: mockUser,
    });

    mockProjectsService.findAll.mockResolvedValue([]);

    mockAdminService.getOverview.mockResolvedValue({
      users: 10,
      projects: 20,
    });
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Application', () => {
    it('GET / should return the application welcome message', async () => {
      await request(app.getHttpServer())
        .get('/')
        .expect(200)
        .expect('Hello World!');
    });
  });

  describe('Authentication', () => {
    it('GET /auth/me should reject unauthenticated requests', async () => {
      await request(app.getHttpServer())
        .get('/auth/me')
        .expect(401);
    });

    it('GET /auth/me should reject malformed session cookies', async () => {
      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Cookie', 'codesage_session=invalid-token')
        .expect(401);

      expect(mockPrisma.session.findFirst).not.toHaveBeenCalled();
    });

    it('GET /auth/me should return the authenticated user', async () => {
      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Cookie', `codesage_session=${sessionToken}`)
        .expect(200)
        .expect({
          user: mockUser,
        });

      expect(mockPrisma.session.findFirst).toHaveBeenCalledOnce();
    });

    it('GET /auth/me should reject invalid or expired sessions', async () => {
      mockPrisma.session.findFirst.mockResolvedValue(null);

      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Cookie', `codesage_session=${sessionToken}`)
        .expect(401);
    });
  });

  describe('Projects', () => {
    it('GET /projects should reject unauthenticated requests', async () => {
      await request(app.getHttpServer())
        .get('/projects')
        .expect(401);
    });

    it('GET /projects should return projects for authenticated users', async () => {
      await request(app.getHttpServer())
        .get('/projects')
        .set('Cookie', `codesage_session=${sessionToken}`)
        .expect(200)
        .expect([]);

      expect(mockProjectsService.findAll).toHaveBeenCalledWith(
        mockUser.id,
      );
    });

    it('GET /projects/:id should reject invalid UUIDs', async () => {
      await request(app.getHttpServer())
        .get('/projects/invalid-id')
        .set('Cookie', `codesage_session=${sessionToken}`)
        .expect(400);
    });

    it('POST /projects should reject invalid request bodies', async () => {
      await request(app.getHttpServer())
        .post('/projects')
        .set('Cookie', `codesage_session=${sessionToken}`)
        .send({})
        .expect(400);
    });
  });

  describe('Admin authorization', () => {
    it('GET /admin/overview should reject unauthenticated requests', async () => {
      await request(app.getHttpServer())
        .get('/admin/overview')
        .expect(401);
    });

    it('GET /admin/overview should reject regular users', async () => {
      await request(app.getHttpServer())
        .get('/admin/overview')
        .set('Cookie', `codesage_session=${sessionToken}`)
        .expect(403);
    });

    it('GET /admin/overview should allow administrators', async () => {
      mockPrisma.session.findFirst.mockResolvedValue({
        user: mockAdmin,
      });

      await request(app.getHttpServer())
        .get('/admin/overview')
        .set('Cookie', `codesage_session=${sessionToken}`)
        .expect(200)
        .expect({
          users: 10,
          projects: 20,
        });

      expect(mockAdminService.getOverview).toHaveBeenCalledOnce();
    });
  });
});
