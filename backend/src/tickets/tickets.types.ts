import { ActivityAction } from './entities/activity-log.entity';
import { Concert } from './entities/concert.entity';

export interface ConcertResponse {
  id: string;
  name: string;
  description: string;
  totalSeats: number;
  reservedSeats: number;
  availableSeats: number;
  isSoldOut: boolean;
  createdAt: string;
}

export interface DashboardStatsResponse {
  totalSeats: number;
  reserved: number;
  canceled: number;
}

export interface ActivityHistoryResponse {
  id: string;
  action: ActivityAction;
  status: 'Create' | 'Delete' | 'Reserve' | 'Cancel';
  concertName: string;
  totalSeats: number;
  userId: string | null;
  datetime: string;
}

export function mapConcert(concert: Concert): ConcertResponse {
  const availableSeats = Math.max(
    0,
    concert.totalSeats - concert.reservedSeats,
  );

  return {
    id: concert.id,
    name: concert.name,
    description: concert.description,
    totalSeats: concert.totalSeats,
    reservedSeats: concert.reservedSeats,
    availableSeats,
    isSoldOut: availableSeats <= 0,
    createdAt: concert.createdAt.toISOString(),
  };
}
