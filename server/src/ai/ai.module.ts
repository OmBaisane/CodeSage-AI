import { Module } from '@nestjs/common';
import { AiProviderService } from './ai-provider.service.js';
import { AiReviewService } from './ai-review.service.js';

@Module({
  providers: [AiProviderService, AiReviewService],
  exports: [AiProviderService, AiReviewService],
})
export class AiModule {}
