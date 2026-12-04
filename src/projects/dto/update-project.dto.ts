import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateProjectDto } from './create-project.dto';

// Todos los campos de creación son opcionales; el id no se puede cambiar.
export class UpdateProjectDto extends PartialType(OmitType(CreateProjectDto, ['id'] as const)) {}
