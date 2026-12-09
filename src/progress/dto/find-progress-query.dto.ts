import { IsDateString, IsOptional, IsUUID, Matches } from 'class-validator';

import { MESSAGES } from '../../common/constants/messages.constants';
import { OptionalPaginationQueryDto } from '../../common/dto/pagination-query.dto';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export class FindProgressQueryDto extends OptionalPaginationQueryDto {
  @IsOptional()
  @IsUUID('4')
  budgetItemId?: string;

  @IsOptional()
  @IsUUID('4')
  categoryId?: string;

  @IsOptional()
  @IsUUID('4')
  recordedById?: string;

  // Fechas de calendario en la zona horaria de la obra; ambos extremos se incluyen completos.
  @IsOptional()
  @IsDateString({ strict: true })
  @Matches(DATE_ONLY, { message: MESSAGES.RULES.INVALID_START_DATE_FORMAT })
  from?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  @Matches(DATE_ONLY, { message: MESSAGES.RULES.INVALID_START_DATE_FORMAT })
  to?: string;
}
