import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { NormalizedError } from '@/types/api';
import type { Route } from '@/types/domain';
import {
  createRoute, deleteRoute, listRoutes, updateRoute,
  type ListRoutesParams,
} from './api';
import type { RouteInput } from './schemas';

export const routeKeys = {
  all: ['admin', 'routes'] as const,
  lists: () => [...routeKeys.all, 'list'] as const,
  list: (params: ListRoutesParams) => [...routeKeys.lists(), params] as const,
};

export function useRoutes(params: ListRoutesParams) {
  return useQuery({ queryKey: routeKeys.list(params), queryFn: () => listRoutes(params) });
}

export function useCreateRoute() {
  const qc = useQueryClient();
  return useMutation<Route, NormalizedError, RouteInput>({
    mutationFn: createRoute,
    onSuccess: () => { toast.success('Route created'); qc.invalidateQueries({ queryKey: routeKeys.lists() }); },
    onError: (err) => toast.error(err.message),
  });
}

export function useUpdateRoute() {
  const qc = useQueryClient();
  return useMutation<Route, NormalizedError, { id: string; data: RouteInput }>({
    mutationFn: ({ id, data }) => updateRoute(id, data),
    onSuccess: () => { toast.success('Route updated'); qc.invalidateQueries({ queryKey: routeKeys.lists() }); },
    onError: (err) => toast.error(err.message),
  });
}

export function useDeleteRoute() {
  const qc = useQueryClient();
  return useMutation<void, NormalizedError, string>({
    mutationFn: deleteRoute,
    onSuccess: () => { toast.success('Route deleted'); qc.invalidateQueries({ queryKey: routeKeys.lists() }); },
    onError: (err) => toast.error(err.message),
  });
}