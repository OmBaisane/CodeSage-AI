import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { AuthenticatedRequest } from '../auth/auth.guard.js';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import {
  createConversationSchema,
  sendMessageSchema,
} from './ai-assistant.schemas.js';
import { AiAssistantService } from './ai-assistant.service.js';

@Controller('projects/:projectId/ai-assistant')
export class AiAssistantController {
  constructor(private readonly aiAssistantService: AiAssistantService) {}

  @Post('conversations')
  createConversation(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Body(new ZodValidationPipe(createConversationSchema))
    body: { title?: string },
  ) {
    return this.aiAssistantService.createConversation(
      request.user.id,
      projectId,
      body,
    );
  }

  @Get('conversations')
  findConversations(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
  ) {
    return this.aiAssistantService.findConversations(
      request.user.id,
      projectId,
    );
  }

  @Get('conversations/:conversationId/messages')
  findMessages(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Param('conversationId', new ParseUUIDPipe()) conversationId: string,
  ) {
    return this.aiAssistantService.findMessages(
      request.user.id,
      projectId,
      conversationId,
    );
  }

  @Post('conversations/:conversationId/messages')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  sendMessage(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Param('conversationId', new ParseUUIDPipe()) conversationId: string,
    @Body(new ZodValidationPipe(sendMessageSchema))
    body: { content: string },
  ) {
    return this.aiAssistantService.sendMessage(
      request.user.id,
      projectId,
      conversationId,
      body,
    );
  }
}
