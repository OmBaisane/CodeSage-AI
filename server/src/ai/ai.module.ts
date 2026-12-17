import { Module } from '@nestjs/common';
import { AiProviderService } from './ai-provider.service.js';
import { AiReviewService } from './ai-review.service.js';
import { AiFixService } from './ai-fix.service.js';

@Module({
  providers: [AiProviderService, AiReviewService, AiFixService],
  exports: [AiProviderService, AiReviewService, AiFixService],
})
export class AiModule {}
