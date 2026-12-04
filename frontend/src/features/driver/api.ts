import { api, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { FuelLog, Trip, TripStatus, Vehicle, VehicleStatus } from '@/types/domain';
import type { FuelLogInput } from './schemas';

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

export interface FuelLogResult {
  log: FuelLog;
  odometerUpdated: boolean;
}

export async function getActiveTrips(): Promise<Trip[]> {
  return unwrap<Trip[]>(api.get<ApiResponse<Trip[]>>('/trips/active'));
}

export async function updateTripStatus(tripId: string, status: TripStatus): Promise<Trip> {
  return unwrap<Trip>(api.patch<ApiResponse<Trip>>(`/trips/${tripId}/status`, { status }));
}

export async function getAllVehicles(): Promise<PaginatedData<Vehicle>> {
  return unwrap<PaginatedData<Vehicle>>(
    api.get<ApiResponse<PaginatedData<Vehicle>>>('/vehicles?limit=100'),
  );
}

export async function updateVehicleStatus(
  vehicleId: string,
  status: VehicleStatus,
): Promise<Vehicle> {
  return unwrap<Vehicle>(
    api.patch<ApiResponse<Vehicle>>(`/vehicles/${vehicleId}/status`, { status }),
  );
}

export async function createFuelLog(input: FuelLogInput): Promise<FuelLogResult> {
  return unwrap<FuelLogResult>(api.post<ApiResponse<FuelLogResult>>('/fuel-logs', input));
}

export async function getFuelLogs(): Promise<PaginatedData<FuelLog>> {
  return unwrap<PaginatedData<FuelLog>>(
    api.get<ApiResponse<PaginatedData<FuelLog>>>('/fuel-logs?limit=20'),
  );
}