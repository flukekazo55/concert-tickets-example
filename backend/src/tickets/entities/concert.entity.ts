import { ActivityLog } from './activity-log.entity';
import { Reservation } from './reservation.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'concerts' })
export class Concert {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ name: 'total_seats', type: 'integer' })
  totalSeats!: number;

  @Column({ name: 'reserved_seats', type: 'integer', default: 0 })
  reservedSeats!: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @OneToMany(() => Reservation, (reservation) => reservation.concert)
  reservations!: Reservation[];

  @OneToMany(() => ActivityLog, (activity) => activity.concert)
  activities!: ActivityLog[];
}
