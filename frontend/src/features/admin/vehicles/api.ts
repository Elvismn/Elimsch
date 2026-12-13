import { api, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { Vehicle, VehicleStatus } from '@/types/domain';

export interface PaginatedData<T> {
  items: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
}

export interface ListVehiclesParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: VehicleStatus;
}

function buildQuery(p: ListVehiclesParams): string {
  const qs = new URLSearchParams();
  if (p.page) qs.set('page', String(p.page));
  if (p.limit) qs.set('limit', String(p.limit));
  if (p.search) qs.set('search', p.search);
  if (p.status) qs.set('status', p.status);
  return qs.toString();
}

export async function listVehicles(params: ListVehiclesParams = {}): Promise<PaginatedData<Vehicle>> {
  const qs = buildQuery(params);
  return unwrap<PaginatedData<Vehicle>>(
    api.get<ApiResponse<PaginatedData<Vehicle>>>(`/vehicles${qs ? `?${qs}` : ''}`),
  );
}

export interface CreateVehiclePayload {
  plateNumber: string;
  makeModel: string;
  capacity: number;
  fuelTankCapacity: number;
  currentOdometer?: number;
  status?: VehicleStatus;
}

export async function createVehicle(data: CreateVehiclePayload): Promise<Vehicle> {
  return unwrap<Vehicle>(api.post<ApiResponse<Vehicle>>('/vehicles', data));
}

export async function updateVehicle(id: string, data: Partial<CreateVehiclePayload>): Promise<Vehicle> {
  return unwrap<Vehicle>(api.patch<ApiResponse<Vehicle>>(`/vehicles/${id}`, data));
}

export async function deleteVehicle(id: string): Promise<void> {
  await api.delete(`/vehicles/${id}`);
}