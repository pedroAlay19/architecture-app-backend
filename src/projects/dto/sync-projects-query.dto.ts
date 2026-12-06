import { IsDateString, IsOptional } from 'class-validator';

export class SyncProjectsQueryDto {
  @IsOptional()
  @IsDateString({ strict: true })
  since?: string;
}
