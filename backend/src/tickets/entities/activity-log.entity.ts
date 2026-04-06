import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Concert } from './concert.entity';
import { User } from './user.entity';

export enum ActivityAction {
  CONCERT_CREATED = 'CONCERT_CREATED',
  CONCERT_DELETED = 'CONCERT_DELETED',
  SEAT_RESERVED = 'SEAT_RESERVED',
  RESERVATION_CANCELED = 'RESERVATION_CANCELED',
}

@Entity({ name: 'activity_logs' })
export class ActivityLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    type: 'enum',
    enum: ActivityAction,
  })
  @Index('IDX_activity_logs_action')
  action!: ActivityAction;

  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  @Index('IDX_activity_logs_user_id')
  userId!: string | null;

  @Column({
    name: 'user_external_id',
    type: 'varchar',
    length: 120,
    nullable: true,
  })
  @Index('IDX_activity_logs_user_external_id')
  userExternalId!: string | null;

  @Column({ name: 'concert_id', type: 'uuid', nullable: true })
  @Index('IDX_activity_logs_concert_id')
  concertId!: string | null;

  @Column({ name: 'concert_name', type: 'varchar', length: 255 })
  concertName!: string;

  @Column({ name: 'total_seats', type: 'integer' })
  totalSeats!: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  @Index('IDX_activity_logs_created_at')
  createdAt!: Date;

  @ManyToOne(() => User, (user) => user.activities, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'user_id' })
  user!: User | null;

  @ManyToOne(() => Concert, (concert) => concert.activities, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'concert_id' })
  concert!: Concert | null;
}
