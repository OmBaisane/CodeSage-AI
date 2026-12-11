import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { ReviewsController } from './reviews.controller.js';
import { ReviewsService } from './reviews.service.js';
import { ReviewWorker } from './review-worker.service.js';

@Module({
  imports: [ProjectsModule, AiModule],
  controllers: [ReviewsController],
  providers: [ReviewsService, ReviewWorker],
  exports: [ReviewsService],
})
export class ReviewsModule {}
