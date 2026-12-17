import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { AuthenticatedRequest } from '../auth/auth.guard.js';
import { FixesService } from './fixes.service.js';

@Controller('projects/:projectId')
export class FixesController {
  constructor(private readonly fixesService: FixesService) {}

  @Get('reviews/:reviewId/findings/:findingId/fixes')
  getLatestProposal(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Param('reviewId', new ParseUUIDPipe()) reviewId: string,
    @Param('findingId', new ParseUUIDPipe()) findingId: string,
  ) {
    return this.fixesService.getLatestProposal(
      request.user.id,
      projectId,
      reviewId,
      findingId,
    );
  }

  @Post('reviews/:reviewId/findings/:findingId/fixes')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  createProposal(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Param('reviewId', new ParseUUIDPipe()) reviewId: string,
    @Param('findingId', new ParseUUIDPipe()) findingId: string,
  ) {
    return this.fixesService.createProposal(
      request.user.id,
      projectId,
      reviewId,
      findingId,
    );
  }

  @Post('fixes/:proposalId/apply')
  applyProposal(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Param('proposalId', new ParseUUIDPipe()) proposalId: string,
  ) {
    return this.fixesService.applyProposal(
      request.user.id,
      projectId,
      proposalId,
    );
  }

  @Post('fixes/:proposalId/reject')
  rejectProposal(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Param('proposalId', new ParseUUIDPipe()) proposalId: string,
  ) {
    return this.fixesService.rejectProposal(
      request.user.id,
      projectId,
      proposalId,
    );
  }
}
