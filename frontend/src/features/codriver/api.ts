import { api, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { ManifestStatus, Trip } from '@/types/domain';

export interface ManifestUpdate {
  studentId?: string;
  qrCodeIdentifier?: string;
  status: ManifestStatus;
}

export interface ManifestUpdateResult {
  trip: Trip;
  results: Array<{
    studentId?: string;
    status?: string;
    applied: boolean;
    reason?: string;
  }>;
}

export async function getActiveTrips(): Promise<Trip[]> {
  return unwrap<Trip[]>(api.get<ApiResponse<Trip[]>>('/trips/active'));
}

export async function getTrip(id: string): Promise<Trip> {
  return unwrap<Trip>(api.get<ApiResponse<Trip>>(`/trips/${id}`));
}

export async function updateManifest(
  tripId: string,
  updates: ManifestUpdate[],
): Promise<ManifestUpdateResult> {
  return unwrap<ManifestUpdateResult>(
    api.patch<ApiResponse<ManifestUpdateResult>>(`/trips/${tripId}/manifest`, { updates }),
  );
}