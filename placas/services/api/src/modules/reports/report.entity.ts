import {
  Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { User } from '../auth/user.entity';

/** Reporte de un vehículo robado/sospechoso. Una placa solo puede estar reportada una vez. */
@Entity('reports')
export class Report {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ length: 20 })
  placa: string;

  /** Momento del robo/avistamiento indicado por quien reporta */
  @Column({ type: 'timestamptz' })
  timestamp: Date;

  @Column({ length: 50 })
  type: string;

  @Column({ length: 50 })
  color: string;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user?: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
