import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import type { Trip, TripStatus, Vehicle, VehicleStatus } from '@/types/domain';
import {
  createFuelLog,
  getActiveTrips,
  getAllVehicles,
  getFuelLogs,
  updateTripStatus,
  updateVehicleStatus,
  type FuelLogResult,
} from './api';
import type { FuelLogInput } from './schemas';

export const driverKeys = {
  all: ['driver'] as const,
  activeTrips: () => [...driverKeys.all, 'active-trips'] as const,
  vehicles: () => [...driverKeys.all, 'vehicles'] as const,
  fuelLogs: () => [...driverKeys.all, 'fuel-logs'] as const,
};

export function useActiveTrips() {
  return useQuery({ queryKey: driverKeys.activeTrips(), queryFn: getActiveTrips });
}

export function useVehicles() {
  return useQuery({ queryKey: driverKeys.vehicles(), queryFn: getAllVehicles });
}

export function useFuelLogs() {
  return useQuery({ queryKey: driverKeys.fuelLogs(), queryFn: getFuelLogs });
}

export function useUpdateTripStatus() {
  const queryClient = useQueryClient();
  return useMutation<
    Trip,
    unknown,
    { tripId: string; status: TripStatus },
    { previous?: Trip[] }
  >({
    mutationFn: ({ tripId, status }) => updateTripStatus(tripId, status),
    onMutate: async ({ tripId, status }) => {
      await queryClient.cancelQueries({ queryKey: driverKeys.activeTrips() });
      const previous = queryClient.getQueryData<Trip[]>(driverKeys.activeTrips());
      if (previous) {
        queryClient.setQueryData<Trip[]>(driverKeys.activeTrips(), (old) =>
          (old ?? []).map((t) => (t._id === tripId ? { ...t, status } : t)),
        );
      }
      return { previous };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(driverKeys.activeTrips(), ctx.previous);
      const msg =
        typeof err === 'object' && err && 'message' in err
          ? String((err as { message: string }).message)
          : 'Failed to update trip';
      toast.error(msg);
    },
    onSuccess: (trip) => {
      toast.success(`Trip marked as ${trip.status}`);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: driverKeys.activeTrips() });
    },
  });
}

export function useUpdateVehicleStatus() {
  const queryClient = useQueryClient();
  return useMutation<Vehicle, unknown, { vehicleId: string; status: VehicleStatus }>({
    mutationFn: ({ vehicleId, status }) => updateVehicleStatus(vehicleId, status),
    onSuccess: (vehicle) => {
      toast.success(`Vehicle set to ${vehicle.status}`);
      queryClient.invalidateQueries({ queryKey: driverKeys.vehicles() });
      queryClient.invalidateQueries({ queryKey: driverKeys.activeTrips() });
    },
    onError: (err) => {
      const msg =
        typeof err === 'object' && err && 'message' in err
          ? String((err as { message: string }).message)
          : 'Failed to update vehicle';
      toast.error(msg);
    },
  });
}

export function useCreateFuelLog() {
  const queryClient = useQueryClient();
  return useMutation<FuelLogResult, unknown, FuelLogInput>({
    mutationFn: createFuelLog,
    onSuccess: (result) => {
      toast.success(
        result.odometerUpdated ? 'Fuel logged — odometer updated' : 'Fuel logged',
      );
      queryClient.invalidateQueries({ queryKey: driverKeys.fuelLogs() });
      queryClient.invalidateQueries({ queryKey: driverKeys.vehicles() });
      queryClient.invalidateQueries({ queryKey: driverKeys.activeTrips() });
    },
    onError: (err) => {
      const msg =
        typeof err === 'object' && err && 'message' in err
          ? String((err as { message: string }).message)
          : 'Failed to log fuel';
      toast.error(msg);
    },
  });
}