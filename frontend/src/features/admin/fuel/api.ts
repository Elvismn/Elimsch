import { api, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { FuelLog } from '@/types/domain';

export interface PaginatedData<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface ListFuelLogsParams {
  page?: number;
  limit?: number;
  vehicleId?: string;
  tripId?: string;
}

function buildQuery(p: ListFuelLogsParams): string {
  const qs = new URLSearchParams();
  if (p.page) qs.set('page', String(p.page));
  if (p.limit) qs.set('limit', String(p.limit));
  if (p.vehicleId) qs.set('vehicleId', p.vehicleId);
  if (p.tripId) qs.set('tripId', p.tripId);
  return qs.toString();
}

export async function listFuelLogs(params: ListFuelLogsParams = {}): Promise<PaginatedData<FuelLog>> {
  const qs = buildQuery(params);
  return unwrap<PaginatedData<FuelLog>>(
    api.get<ApiResponse<PaginatedData<FuelLog>>>(`/fuel-logs${qs ? `?${qs}` : ''}`),
  );
}