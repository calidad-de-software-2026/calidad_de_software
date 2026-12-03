export enum UserRole {
  ADMIN = 'admin',
  USER = 'user',
}

/** Usuario autenticado que el JwtAuthGuard deja en request.user */
export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}
