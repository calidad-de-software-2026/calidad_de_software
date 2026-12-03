import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity()
export class NotificationsEntity {
    @PrimaryGeneratedColumn('uuid')
    userId: string;

    @Column()
    token: string;

}
