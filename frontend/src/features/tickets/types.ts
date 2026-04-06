export type Role = "admin" | "user";
export type AdminTab = "overview" | "create" | "history";

export type HistoryStatus = "Create" | "Delete" | "Reserve" | "Cancel";

export interface Concert {
  id: string;
  name: string;
  description: string;
  totalSeats: number;
  reservedSeats: number;
  availableSeats: number;
  isSoldOut: boolean;
  createdAt: string;
}

export interface UserConcert extends Concert {
  hasReservation: boolean;
}

export interface HistoryItem {
  id: string;
  status: HistoryStatus;
  concertName: string;
  totalSeats: number;
  userId: string | null;
  datetime: string;
}

export interface DashboardStats {
  totalSeats: number;
  reserved: number;
  canceled: number;
}

export interface AdminOverviewResponse {
  stats: DashboardStats;
  concerts: Concert[];
}
