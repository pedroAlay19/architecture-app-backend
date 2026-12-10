import { OmitType, PartialType } from '@nestjs/mapped-types';
import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsOptional, IsUUID } from 'class-validator';

import { MAX_PHOTOS_PER_ENTRY } from '../constants/progress-photos.constants';
import { CreateProgressEntryDto } from './create-progress-entry.dto';

// En multipart un campo repetido una sola vez llega como texto, no como lista.
const toArray = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? [value] : value);

export class UpdateProgressEntryDto extends PartialType(
  OmitType(CreateProgressEntryDto, ['id', 'budgetItemId'] as const),
) {
  @IsOptional()
  @Transform(toArray)
  @IsArray()
  @ArrayMaxSize(MAX_PHOTOS_PER_ENTRY)
  @IsUUID('4', { each: true })
  removedPhotoIds?: string[];
}
