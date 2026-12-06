import { Transform } from 'class-transformer';
import { IsDateString, IsIn, IsOptional, IsString, Matches } from 'class-validator';

import { MESSAGES } from '../../common/constants/messages.constants';
import { OptionalPaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { ProjectStatus } from '../entities/project.entity';

const PROJECT_LIST_STATUSES = [...Object.values(ProjectStatus), 'all'] as const;
const PROJECT_ACTIVITY_VALUES = ['active', 'inactive', 'all'] as const;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export class FindProjectsQueryDto extends OptionalPaginationQueryDto {
  @IsOptional()
  @IsIn(PROJECT_LIST_STATUSES)
  status?: (typeof PROJECT_LIST_STATUSES)[number];

  @IsOptional()
  @IsIn(PROJECT_ACTIVITY_VALUES)
  active?: (typeof PROJECT_ACTIVITY_VALUES)[number];

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  search?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  @Matches(DATE_ONLY, { message: MESSAGES.RULES.INVALID_START_DATE_FORMAT })
  from?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  @Matches(DATE_ONLY, { message: MESSAGES.RULES.INVALID_START_DATE_FORMAT })
  to?: string;

  @IsOptional()
  @IsIn(['true'])
  sync?: 'true';

  @IsOptional()
  @IsDateString({ strict: true })
  since?: string;
}
