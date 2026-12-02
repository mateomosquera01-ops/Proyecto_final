export interface AuthUserDTO {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
}

export interface AuthResponseDTO {
  token: string;
  user: AuthUserDTO;
}

export interface RegisteredUserDTO extends AuthUserDTO {
  isActive: boolean;
  createdAt: string;
}
