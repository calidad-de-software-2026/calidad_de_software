


export enum UserRole {
    ADMIN = 'admin',
    USER = 'user'
}

export interface CurrentUser {
    idUser: string;
    role: UserRole;
    email: string;
}