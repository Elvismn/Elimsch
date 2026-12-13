import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { NormalizedError } from '@/types/api';
import {
  createParent, deleteParent, listParents, updateParent,
  type CreateParentPayload, type ListParentsParams, type Parent,
} from './api';

export const parentKeys = {
  all: ['admin', 'parents'] as const,
  lists: () => [...parentKeys.all, 'list'] as const,
  list: (params: ListParentsParams) => [...parentKeys.lists(), params] as const,
};

export function useParents(params: ListParentsParams) {
  return useQuery({ queryKey: parentKeys.list(params), queryFn: () => listParents(params) });
}

export function useCreateParent() {
  const qc = useQueryClient();
  return useMutation<Parent, NormalizedError, CreateParentPayload>({
    mutationFn: createParent,
    onSuccess: () => { toast.success('Parent created'); qc.invalidateQueries({ queryKey: parentKeys.lists() }); },
    onError: (err) => toast.error(err.message),
  });
}

export function useUpdateParent() {
  const qc = useQueryClient();
  return useMutation<Parent, NormalizedError, { id: string; data: Partial<CreateParentPayload> }>({
    mutationFn: ({ id, data }) => updateParent(id, data),
    onSuccess: () => { toast.success('Parent updated'); qc.invalidateQueries({ queryKey: parentKeys.lists() }); },
    onError: (err) => toast.error(err.message),
  });
}

export function useDeleteParent() {
  const qc = useQueryClient();
  return useMutation<void, NormalizedError, string>({
    mutationFn: deleteParent,
    onSuccess: () => { toast.success('Parent deleted'); qc.invalidateQueries({ queryKey: parentKeys.lists() }); },
    onError: (err) => toast.error(err.message),
  });
}