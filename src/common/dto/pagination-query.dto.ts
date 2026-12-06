import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_LIMIT = 10;

export class OptionalPaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  get skip(): number {
    return ((this.page ?? DEFAULT_PAGE) - 1) * (this.limit ?? DEFAULT_PAGE_LIMIT);
  }

  get pagination(): { page: number; limit: number; skip: number } | undefined {
    if (this.page === undefined && this.limit === undefined) return undefined;

    return {
      page: this.page ?? DEFAULT_PAGE,
      limit: this.limit ?? DEFAULT_PAGE_LIMIT,
      skip: this.skip,
    };
  }
}

export class PaginationQueryDto extends OptionalPaginationQueryDto {
  page = DEFAULT_PAGE;
  limit = DEFAULT_PAGE_LIMIT;
}
