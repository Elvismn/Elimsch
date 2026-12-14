import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { NormalizedError } from '@/types/api';
import type { Trip, TripStatus } from '@/types/domain';
import {
  createTrip, getTrip, listTrips, updateTripStatus,
  type CreateTripPayload, type ListTripsParams,
} from './api';

export const tripKeys = {
  all: ['admin', 'trips'] as const,
  lists: () => [...tripKeys.all, 'list'] as const,
  list: (params: ListTripsParams) => [...tripKeys.lists(), params] as const,
  detail: (id: string) => [...tripKeys.all, 'detail', id] as const,
};

export function useTrips(params: ListTripsParams) {
  return useQuery({ queryKey: tripKeys.list(params), queryFn: () => listTrips(params) });
}

export function useTrip(id: string | null) {
  return useQuery({
    queryKey: tripKeys.detail(id ?? ''),
    queryFn: () => getTrip(id!),
    enabled: Boolean(id),
  });
}

export function useCreateTrip() {
  const qc = useQueryClient();
  return useMutation<Trip, NormalizedError, CreateTripPayload>({
    mutationFn: createTrip,
    onSuccess: (trip) => {
      toast.success(`Trip created (${trip.attendanceManifest.length} students on manifest)`);
      qc.invalidateQueries({ queryKey: tripKeys.lists() });
    },
    onError: (err) => {
      if (err.status === 409) {
        toast.error('A trip for this route already exists on this date.');
      } else {
        toast.error(err.message);
      }
    },
  });
}

export function useUpdateTripStatus() {
  const qc = useQueryClient();
  return useMutation<Trip, NormalizedError, { id: string; status: TripStatus }>({
    mutationFn: ({ id, status }) => updateTripStatus(id, status),
    onSuccess: (trip) => {
      toast.success(`Trip marked as ${trip.status}`);
      qc.invalidateQueries({ queryKey: tripKeys.lists() });
      qc.invalidateQueries({ queryKey: tripKeys.detail(trip._id) });
    },
    onError: (err) => toast.error(err.message),
  });
}