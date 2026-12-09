import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';

import { Auth } from '../auth/decorators/auth.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';
import type { User } from '../auth/entities/user.entity';
import { ValidRoles } from '../auth/interfaces/valid-roles';
import { MESSAGES } from '../common/constants/messages.constants';
import { ResponseMessage } from '../common/decorators/response-message.decorator';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { CreateResidentDto } from './dto/create-resident.dto';
import { ResidentsService } from './residents.service';
import { CreateResidentUseCase } from './use-cases/create-resident.use-case';
import { ListAvailableResidentsUseCase } from './use-cases/list-available-residents.use-case';
import { ListResidentActivityUseCase } from './use-cases/list-resident-activity.use-case';
import { ListResidentsUseCase } from './use-cases/list-residents.use-case';

@Controller('residents')
@Auth(ValidRoles.architect)
export class ResidentsController {
  constructor(
    private readonly residentsService: ResidentsService,
    private readonly listResidents: ListResidentsUseCase,
    private readonly createResident: CreateResidentUseCase,
    private readonly listResidentActivity: ListResidentActivityUseCase,
    private readonly listAvailableResidents: ListAvailableResidentsUseCase,
  ) {}

  @Get()
  @ResponseMessage(MESSAGES.COMMON.FOUND)
  findAll(@GetUser() architect: User) {
    return this.listResidents.execute(architect.id);
  }

  @Get('available')
  @ResponseMessage(MESSAGES.COMMON.FOUND)
  findAvailable(@GetUser() architect: User) {
    return this.listAvailableResidents.execute(architect.id);
  }

  @Get(':residentId')
  @ResponseMessage(MESSAGES.COMMON.FOUND)
  findOne(@GetUser() architect: User, @Param('residentId', ParseUUIDPipe) residentId: string) {
    return this.residentsService.findOne(architect.id, residentId);
  }

  @Post()
  @ResponseMessage(MESSAGES.COMMON.CREATED)
  create(@GetUser() architect: User, @Body() dto: CreateResidentDto) {
    return this.createResident.execute(architect.id, dto);
  }

  @Get(':residentId/activity')
  @ResponseMessage(MESSAGES.COMMON.FOUND)
  activity(
    @GetUser() architect: User,
    @Param('residentId', ParseUUIDPipe) residentId: string,
    @Query() query: PaginationQueryDto,
  ) {
    return this.listResidentActivity.execute(architect.id, residentId, query);
  }
}
