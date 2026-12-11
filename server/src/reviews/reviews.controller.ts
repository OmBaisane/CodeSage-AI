import {
  Controller,
  Param,
  Get,
  ParseUUIDPipe,
  Post,
  Req,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/auth.guard.js';
import { ReviewsService } from './reviews.service.js';

@Controller('projects/:projectId/reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  createReview(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
  ) {
    return this.reviewsService.createReview(request.user.id, projectId);
  }

  @Get('jobs/:jobId')
  getReviewJob(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Param('jobId', new ParseUUIDPipe()) jobId: string,
  ) {
    return this.reviewsService.getReviewJob(request.user.id, projectId, jobId);
  }

  @Get(':reviewId')
  getReview(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Param('reviewId', new ParseUUIDPipe()) reviewId: string,
  ) {
    return this.reviewsService.getReview(request.user.id, projectId, reviewId);
  }
}
