import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { FixesController } from './fixes.controller.js';
import { FixesService } from './fixes.service.js';

@Module({
  imports: [ProjectsModule, AiModule],
  controllers: [FixesController],
  providers: [FixesService],
})
export class FixesModule {}
