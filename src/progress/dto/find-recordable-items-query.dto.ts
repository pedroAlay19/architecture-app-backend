import { IsOptional, IsUUID } from 'class-validator';

export class FindRecordableItemsQueryDto {
  @IsOptional()
  @IsUUID('4')
  budgetItemId?: string;

  // Al editar un avance, su cantidad no cuenta como ya ejecutada.
  @IsOptional()
  @IsUUID('4')
  excludeProgressId?: string;
}
