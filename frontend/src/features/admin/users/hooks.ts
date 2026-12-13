import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { NormalizedError } from '@/types/api';
import type { User } from '@/types/domain';
import {
  createUser, deleteUser, listUsers, updateUser,
  type CreateUserPayload, type ListUsersParams,
} from './api';

export const userKeys = {
  all: ['admin', 'users'] as const,
  lists: () => [...userKeys.all, 'list'] as const,
  list: (params: ListUsersParams) => [...userKeys.lists(), params] as const,
};

export function useUsers(params: ListUsersParams) {
  return useQuery({ queryKey: userKeys.list(params), queryFn: () => listUsers(params) });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation<User, NormalizedError, CreateUserPayload>({
    mutationFn: createUser,
    onSuccess: () => { toast.success('User created'); qc.invalidateQueries({ queryKey: userKeys.lists() }); },
    onError: (err) => toast.error(err.message),
  });
}

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation<User, NormalizedError, { id: string; data: Partial<CreateUserPayload> }>({
    mutationFn: ({ id, data }) => updateUser(id, data),
    onSuccess: () => { toast.success('User updated'); qc.invalidateQueries({ queryKey: userKeys.lists() }); },
    onError: (err) => toast.error(err.message),
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation<void, NormalizedError, string>({
    mutationFn: deleteUser,
    onSuccess: () => { toast.success('User deleted'); qc.invalidateQueries({ queryKey: userKeys.lists() }); },
    onError: (err) => toast.error(err.message),
  });
}