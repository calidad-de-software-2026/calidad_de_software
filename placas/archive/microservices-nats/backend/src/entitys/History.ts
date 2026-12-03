
import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity()
export class HistoryEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    photo: string;

    @Column()
    timestamp: Date;
    
    @Column('decimal', { precision: 10, scale: 8 })
    latitude: number;

    @Column('decimal', { precision: 11, scale: 8 })
    longitude: number;

    

    @Column()
    reportId:string;
}
