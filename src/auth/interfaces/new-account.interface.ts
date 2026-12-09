import type { ValidRoles } from './valid-roles';

export interface NewAccount {
  email: string;
  fullName: string;
  password: string;
  role: ValidRoles;
  createdById?: string;
}
