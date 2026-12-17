import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

import { AuthModule } from './auth/auth.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { validate } from './config/env.validation.js';

import { ProjectsModule } from './projects/projects.module.js';
import { AdminModule } from './admin/admin.module.js';

import { AiModule } from './ai/ai.module.js';
import { AiAssistantModule } from './ai-assistant/ai-assistant.module.js';

import { ReviewsModule } from './reviews/reviews.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { FixesModule } from './fixes/fixes.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validate,
    }),
    PrismaModule,
    AuthModule,
    ProjectsModule,
    AdminModule,
    AiModule,
    ReviewsModule,
    DashboardModule,
    FixesModule,
    AiAssistantModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
