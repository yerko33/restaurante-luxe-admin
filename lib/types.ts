export type UserRole = 'admin' | 'receptionist';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface EnvironmentArea {
  id: string;
  name: string;
  description: string;
  order: number;
}

export interface ScheduleBlock {
  id: string;
  name: string;
  openTime: string; // HH:mm
  closeTime: string; // HH:mm
  intervalMinutes: number;
  active: boolean;
}

export interface DiningTable {
  id: string;
  code: string;
  areaId: string;
  label: string;
  capacity: number;
  location: string;
  x: number; // 0-100 floor map X
  y: number; // 0-100 floor map Y
  status: 'available' | 'booked' | 'maintenance';
}

export type ReservationStatus = 'confirmada' | 'en_curso' | 'completada' | 'cancelada';

export interface ReservationItem {
  id: string;
  confirmationCode: string;
  name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  guests: number;
  areaId: string;
  areaName: string;
  tableId?: string;
  tableLabel?: string;
  specialRequests?: string;
  status: ReservationStatus;
  createdAt: string;
}

export interface AdminStore {
  environments: EnvironmentArea[];
  schedules: ScheduleBlock[];
  tables: DiningTable[];
  reservations: ReservationItem[];
}
