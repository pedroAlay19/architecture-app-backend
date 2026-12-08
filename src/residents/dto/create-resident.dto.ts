import { OmitType } from '@nestjs/mapped-types';

import { CreateUserDto } from '../../auth/dto/create-user.dto';

// El rol lo fija el servidor: un arquitecto solo da de alta residentes.
export class CreateResidentDto extends OmitType(CreateUserDto, ['role'] as const) {}
