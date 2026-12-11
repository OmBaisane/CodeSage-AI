import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ReviewsService } from './reviews.service.js';

@Injectable()
export class ReviewWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ReviewWorker.name);
  private timer: ReturnType<typeof setInterval> | undefined;
  private running = false;

  constructor(private readonly reviewsService: ReviewsService) {}

  onModuleInit() {
    this.logger.log('Review worker started.');

    void this.processQueue();

    this.timer = setInterval(() => {
      void this.processQueue();
    }, 3000);
  }

  onModuleDestroy() {
    if (this.timer) {
      clearInterval(this.timer);
    }

    this.logger.log('Review worker stopped.');
  }

  private async processQueue() {
    if (this.running) {
      return;
    }

    this.running = true;

    try {
      await this.reviewsService.processNextQueuedReview();
    } catch (error) {
      this.logger.error(
        'Review worker encountered an error.',
        error instanceof Error ? error.stack : undefined,
      );
    } finally {
      this.running = false;
    }
  }
}
