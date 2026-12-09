import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  Req,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import {
  adminAuditLogsQuerySchema,
  adminUsersQuerySchema,
  updateUserStatusSchema,
  type AdminAuditLogsQuery,
  type AdminUsersQuery,
  type UpdateUserStatusInput,
} from './admin.schemas.js';
import { AdminService } from './admin.service.js';

@Controller('admin')
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('users')
  findUsers(
    @Query(new ZodValidationPipe(adminUsersQuerySchema))
    query: AdminUsersQuery,
  ) {
    return this.adminService.findUsers(query);
  }

  @Get('users/:id')
  findUser(@Param('id', new ParseUUIDPipe()) userId: string) {
    return this.adminService.findUser(userId);
  }

  @Patch('users/:id/status')
  updateUserStatus(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) userId: string,
    @Body(new ZodValidationPipe(updateUserStatusSchema))
    input: UpdateUserStatusInput,
  ) {
    return this.adminService.updateUserStatus(request.user.id, userId, input);
  }

  @Get('audit-logs')
  findAuditLogs(
    @Query(new ZodValidationPipe(adminAuditLogsQuerySchema))
    query: AdminAuditLogsQuery,
  ) {
    return this.adminService.findAuditLogs(query);
  }
}
