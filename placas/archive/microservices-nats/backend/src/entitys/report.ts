// src/users/user.entity.ts
import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';



@Entity()
export class ReportEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ unique: true })
    placa: string;

    @Column()
    timestamp: Date;

    @Column()
    type: string;

    @Column()
    color: string;

    @Column()
    userId:string;

}
