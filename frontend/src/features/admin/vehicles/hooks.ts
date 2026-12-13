import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { NormalizedError } from '@/types/api';
import type { Vehicle } from '@/types/domain';
import {
  createVehicle, deleteVehicle, listVehicles, updateVehicle,
  type CreateVehiclePayload, type ListVehiclesParams,
} from './api';

export const vehicleKeys = {
  all: ['admin', 'vehicles'] as const,
  lists: () => [...vehicleKeys.all, 'list'] as const,
  list: (params: ListVehiclesParams) => [...vehicleKeys.lists(), params] as const,
};

export function useVehicles(params: ListVehiclesParams) {
  return useQuery({ queryKey: vehicleKeys.list(params), queryFn: () => listVehicles(params) });
}

export function useCreateVehicle() {
  const qc = useQueryClient();
  return useMutation<Vehicle, NormalizedError, CreateVehiclePayload>({
    mutationFn: createVehicle,
    onSuccess: () => { toast.success('Vehicle created'); qc.invalidateQueries({ queryKey: vehicleKeys.lists() }); },
    onError: (err) => toast.error(err.message),
  });
}

export function useUpdateVehicle() {
  const qc = useQueryClient();
  return useMutation<Vehicle, NormalizedError, { id: string; data: Partial<CreateVehiclePayload> }>({
    mutationFn: ({ id, data }) => updateVehicle(id, data),
    onSuccess: () => { toast.success('Vehicle updated'); qc.invalidateQueries({ queryKey: vehicleKeys.lists() }); },
    onError: (err) => toast.error(err.message),
  });
}

export function useDeleteVehicle() {
  const qc = useQueryClient();
  return useMutation<void, NormalizedError, string>({
    mutationFn: deleteVehicle,
    onSuccess: () => { toast.success('Vehicle deleted'); qc.invalidateQueries({ queryKey: vehicleKeys.lists() }); },
    onError: (err) => toast.error(err.message),
  });
}