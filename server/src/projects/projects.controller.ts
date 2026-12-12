import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import type { AuthenticatedRequest } from '../auth/auth.guard.js';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import {
  createProjectSchema,
  pasteCodeSchema,
  updateProjectSchema,
  type CreateProjectInput,
  type PasteCodeInput,
  type UpdateProjectInput,
} from './projects.schemas.js';
import { ProjectsService } from './projects.service.js';
import { MAX_FILE_SIZE, MAX_ZIP_SIZE } from './project-files.utils.js';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post()
  create(
    @Req() request: AuthenticatedRequest,
    @Body(new ZodValidationPipe(createProjectSchema))
    input: CreateProjectInput,
  ) {
    return this.projectsService.create(request.user.id, input);
  }

  @Get()
  findAll(@Req() request: AuthenticatedRequest) {
    return this.projectsService.findAll(request.user.id);
  }

  @Get(':id')
  findOne(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) projectId: string,
  ) {
    return this.projectsService.findOne(request.user.id, projectId);
  }

  @Patch(':id')
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) projectId: string,
    @Body(new ZodValidationPipe(updateProjectSchema))
    input: UpdateProjectInput,
  ) {
    return this.projectsService.update(request.user.id, projectId, input);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) projectId: string,
  ) {
    return this.projectsService.remove(request.user.id, projectId);
  }

  @Get(':id/files')
  findFiles(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) projectId: string,
  ) {
    return this.projectsService.findFiles(request.user.id, projectId);
  }

  @Get(':id/files/:fileId')
  findFile(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) projectId: string,
    @Param('fileId', new ParseUUIDPipe()) fileId: string,
  ) {
    return this.projectsService.findFile(request.user.id, projectId, fileId);
  }

  @Delete(':id/files/:fileId')
  @HttpCode(HttpStatus.OK)
  removeFile(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) projectId: string,
    @Param('fileId', new ParseUUIDPipe()) fileId: string,
  ) {
    return this.projectsService.removeFile(request.user.id, projectId, fileId);
  }

  @Post(':id/files/paste')
  pasteCode(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) projectId: string,
    @Body(new ZodValidationPipe(pasteCodeSchema))
    input: PasteCodeInput,
  ) {
    return this.projectsService.pasteCode(request.user.id, projectId, input);
  }

  @Post(':id/files/upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: {
        fileSize: MAX_FILE_SIZE,
        files: 1,
        fields: 0,
        parts: 1,
      },
    }),
  )
  uploadFile(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) projectId: string,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.projectsService.uploadFile(request.user.id, projectId, file);
  }

  @Post(':id/files/upload-zip')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: {
        fileSize: MAX_ZIP_SIZE,
        files: 1,
        fields: 0,
        parts: 1,
      },
    }),
  )
  uploadZip(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) projectId: string,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file?.buffer) {
      throw new BadRequestException('A ZIP file must be uploaded.');
    }

    return this.projectsService.uploadZip(
      request.user.id,
      projectId,
      file.buffer,
    );
  }
}
