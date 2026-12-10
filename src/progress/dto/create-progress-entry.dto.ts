import { Type } from 'class-transformer';
import { IsDateString, IsNumber, IsOptional, IsPositive, IsString, IsUUID, Max, Min, MinLength } from 'class-validator';

// Llega como JSON o como multipart con fotos: en multipart los números vienen como texto.
export class CreateProgressEntryDto {
  // Lo genera el teléfono: si un reintento repite el id, el avance no se duplica.
  @IsOptional()
  @IsUUID('4')
  id?: string;

  @IsUUID('4')
  budgetItemId: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  quantity: number;

  @IsDateString()
  recordedAt: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  notes?: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 7 })
  @Min(-90)
  @Max(90)
  latitude: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 7 })
  @Min(-180)
  @Max(180)
  longitude: number;
}
