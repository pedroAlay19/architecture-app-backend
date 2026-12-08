import { IsDateString, IsOptional, IsUUID } from 'class-validator';

import { OptionalPaginationQueryDto } from '../../common/dto/pagination-query.dto';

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

  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;
}
