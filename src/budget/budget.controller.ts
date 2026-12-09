import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";

import { ValidRoles } from "../auth/interfaces/valid-roles";
import { MESSAGES } from "../common/constants/messages.constants";
import { ResponseMessage } from "../common/decorators/response-message.decorator";
import { xlsxFilePipe } from "../common/excel/xlsx-file.pipe";
import { CurrentProject } from "../projects/decorators/current-project.decorator";
import { ProjectAuth } from "../projects/decorators/project-auth.decorator";
import { BudgetService } from "./budget.service";
import { CreateBudgetDto } from "./dto/create-budget.dto";
import { CreateBudgetUseCase } from './use-cases/create-budget.use-case';
import { PreviewBudgetImportUseCase } from "./use-cases/preview-budget-import.use-case";
import type { Project } from "../projects/entities/project.entity";

const MAX_XLSX_FILE_SIZE = 5 * 1024 * 1024;

@Controller('projects/:projectId/budget')
export class BudgetController {
  constructor(
    private readonly budgetService: BudgetService,
    private readonly previewBudgetImport: PreviewBudgetImportUseCase,
    private readonly createBudget: CreateBudgetUseCase,
  ) {}

  @Get('items/:budgetItemId')
  @ProjectAuth(ValidRoles.architect, ValidRoles.resident)
  @ResponseMessage(MESSAGES.COMMON.FOUND)
  findItem(
    @CurrentProject() project: Project,
    @Param('budgetItemId', ParseUUIDPipe) budgetItemId: string,
  ) {
    return this.budgetService.findItem(project.id, budgetItemId);
  }

  @Post('preview')
  @ProjectAuth(ValidRoles.architect)
  @ResponseMessage(MESSAGES.COMMON.FOUND)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_XLSX_FILE_SIZE } }))
  preview(
    @CurrentProject() project: Project,
    @UploadedFile(xlsxFilePipe()) file: Express.Multer.File,
  ) {
    return this.previewBudgetImport.execute(project.id, file.buffer);
  }

  @Post()
  @ProjectAuth(ValidRoles.architect)
  @ResponseMessage(MESSAGES.COMMON.CREATED)
  create(@CurrentProject() project: Project, @Body() dto: CreateBudgetDto) {
    return this.createBudget.execute(project.id, dto);
  }

  @Delete()
  @ProjectAuth(ValidRoles.architect)
  @ResponseMessage(MESSAGES.COMMON.DELETED)
  remove(@CurrentProject() project: Project) {
    return this.budgetService.deleteByProject(project.id);
  }
}
