import { IsEmail, IsString } from 'class-validator';

export class AssignResidentDto {
  @IsString()
  @IsEmail()
  email: string;
}
