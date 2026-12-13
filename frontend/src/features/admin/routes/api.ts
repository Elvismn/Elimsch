import { api, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { Route, ShiftType } from '@/types/domain';
import type { RouteInput } from './schemas';

export interface PaginatedData<T> {
  items: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
}

export interface ListRoutesParams {
  page?: number;
  limit?: number;
  search?: string;
  shiftType?: ShiftType;
  isActive?: boolean;
}

function buildQuery(p: ListRoutesParams): string {
  const qs = new URLSearchParams();
  if (p.page) qs.set('page', String(p.page));
  if (p.limit) qs.set('limit', String(p.limit));
  if (p.search) qs.set('search', p.search);
  if (p.shiftType) qs.set('shiftType', p.shiftType);
  if (p.isActive !== undefined) qs.set('isActive', String(p.isActive));
  return qs.toString();
}

export async function listRoutes(params: ListRoutesParams = {}): Promise<PaginatedData<Route>> {
  const qs = buildQuery(params);
  return unwrap<PaginatedData<Route>>(
    api.get<ApiResponse<PaginatedData<Route>>>(`/routes${qs ? `?${qs}` : ''}`),
  );
}

/** Transform form state → backend payload (assigns sequenceOrder from array index). */
function toPayload(input: RouteInput) {
  return {
    name: input.name,
    shiftType: input.shiftType,
    isActive: input.isActive,
    stops: input.stops.map((s, i) => ({
      ...(s._id ? { _id: s._id } : {}),
      stopName: s.stopName,
      sequenceOrder: i + 1,
      location: {
        type: 'Point' as const,
        coordinates: [s.longitude, s.latitude] as [number, number],
      },
      geofenceRadiusMeters: s.geofenceRadiusMeters,
    })),
  };
}

export async function createRoute(input: RouteInput): Promise<Route> {
  return unwrap<Route>(api.post<ApiResponse<Route>>('/routes', toPayload(input)));
}

export async function updateRoute(id: string, input: RouteInput): Promise<Route> {
  return unwrap<Route>(api.patch<ApiResponse<Route>>(`/routes/${id}`, toPayload(input)));
}

export async function deleteRoute(id: string): Promise<void> {
  await api.delete(`/routes/${id}`);
}