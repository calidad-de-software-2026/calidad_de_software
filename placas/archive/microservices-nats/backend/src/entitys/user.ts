// src/users/user.entity.ts
import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

export enum Role {
  ADMIN = 'ADMIN',
  CLIENTE = 'CLIENTE',
}

@Entity()
export class UserEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  username: string;

  @Column()
  email: string;

  @Column({
    type: 'enum',
    enum:Role,
    default: Role.CLIENTE
  })
  role: Role;

  @Column()
  password: string;
}
