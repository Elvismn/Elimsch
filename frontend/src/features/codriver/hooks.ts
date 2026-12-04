import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import type { AttendanceItem, Trip } from '@/types/domain';
import {
  getActiveTrips,
  getTrip,
  updateManifest,
  type ManifestUpdate,
  type ManifestUpdateResult,
} from './api';

export const tripKeys = {
  all: ['trips'] as const,
  active: () => [...tripKeys.all, 'active'] as const,
  detail: (id: string) => [...tripKeys.all, 'detail', id] as const,
};

export function useActiveTrips() {
  return useQuery({
    queryKey: tripKeys.active(),
    queryFn: getActiveTrips,
  });
}

export function useTrip(id: string | null) {
  return useQuery({
    queryKey: tripKeys.detail(id ?? ''),
    queryFn: () => getTrip(id!),
    enabled: Boolean(id),
  });
}

function matchesStudent(item: AttendanceItem, update: ManifestUpdate): boolean {
  if (!update.studentId) return false;
  const id = typeof item.studentId === 'string' ? item.studentId : item.studentId._id;
  return id === update.studentId;
}

export function useUpdateManifest(tripId: string) {
  const queryClient = useQueryClient();
  const key = tripKeys.detail(tripId);

  return useMutation<ManifestUpdateResult, unknown, ManifestUpdate[], { previous?: Trip }>({
    mutationFn: (updates) => updateManifest(tripId, updates),

    onMutate: async (updates) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Trip>(key);

      if (previous) {
        const now = new Date().toISOString();
        queryClient.setQueryData<Trip>(key, {
          ...previous,
          attendanceManifest: previous.attendanceManifest.map((item) =>
            matchesStudent(item, updates[0])
              ? { ...item, status: updates[0].status, timestamp: now }
              : item,
          ),
        });
      }
      return { previous };
    },

    onError: (err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(key, ctx.previous);
      const message =
        typeof err === 'object' && err && 'message' in err
          ? String((err as { message: string }).message)
          : 'Update failed';
      toast.error(message);
    },

    onSuccess: (data) => {
      queryClient.setQueryData(key, data.trip);
      const failures = data.results.filter((r) => !r.applied);
      if (failures.length > 0) {
        toast.error(
          `${failures.length} row(s) failed: ${failures.map((f) => f.reason ?? 'unknown').join(', ')}`,
        );
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: tripKeys.active() });
    },
  });
}