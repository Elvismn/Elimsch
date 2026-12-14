import { api, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { Trip, TripStatus } from '@/types/domain';

export interface PaginatedData<T> {
  items: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
}

export interface ListTripsParams {
  page?: number;
  limit?: number;
  routeId?: string;
  driverId?: string;
  vehicleId?: string;
  status?: TripStatus;
  date?: string; // YYYY-MM-DD
}

function buildQuery(p: ListTripsParams): string {
  const qs = new URLSearchParams();
  if (p.page) qs.set('page', String(p.page));
  if (p.limit) qs.set('limit', String(p.limit));
  if (p.routeId) qs.set('routeId', p.routeId);
  if (p.driverId) qs.set('driverId', p.driverId);
  if (p.vehicleId) qs.set('vehicleId', p.vehicleId);
  if (p.status) qs.set('status', p.status);
  if (p.date) qs.set('date', p.date);
  return qs.toString();
}

export async function listTrips(params: ListTripsParams = {}): Promise<PaginatedData<Trip>> {
  const qs = buildQuery(params);
  return unwrap<PaginatedData<Trip>>(
    api.get<ApiResponse<PaginatedData<Trip>>>(`/trips${qs ? `?${qs}` : ''}`),
  );
}

export async function getTrip(id: string): Promise<Trip> {
  return unwrap<Trip>(api.get<ApiResponse<Trip>>(`/trips/${id}`));
}

export interface CreateTripPayload {
  routeId: string;
  vehicleId: string;
  driverId: string;
  coDriverId?: string | null;
  date: string; // YYYY-MM-DD
}

export async function createTrip(data: CreateTripPayload): Promise<Trip> {
  return unwrap<Trip>(api.post<ApiResponse<Trip>>('/trips', data));
}

export async function updateTripStatus(id: string, status: TripStatus): Promise<Trip> {
  return unwrap<Trip>(api.patch<ApiResponse<Trip>>(`/trips/${id}/status`, { status }));
}