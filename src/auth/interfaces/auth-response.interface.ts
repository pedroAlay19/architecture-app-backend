export interface AuthUserResponse {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
}

export interface AuthResponse {
  user: AuthUserResponse;
  token: string;
}
