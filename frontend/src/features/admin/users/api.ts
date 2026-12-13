import { api, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { User, UserRole } from '@/types/domain';

export interface PaginatedData<T> {
  items: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
}

export interface ListUsersParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole;
  isActive?: boolean;
}

function buildQuery(params: ListUsersParams): string {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.search) qs.set('search', params.search);
  if (params.role) qs.set('role', params.role);
  if (params.isActive !== undefined) qs.set('isActive', String(params.isActive));
  return qs.toString();
}

export async function listUsers(params: ListUsersParams = {}): Promise<PaginatedData<User>> {
  const qs = buildQuery(params);
  return unwrap<PaginatedData<User>>(
    api.get<ApiResponse<PaginatedData<User>>>(`/users${qs ? `?${qs}` : ''}`),
  );
}

export interface CreateUserPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone: string;
  isActive?: boolean;
}

export async function createUser(data: CreateUserPayload): Promise<User> {
  return unwrap<User>(api.post<ApiResponse<User>>('/users', data));
}

export async function updateUser(id: string, data: Partial<CreateUserPayload>): Promise<User> {
  return unwrap<User>(api.patch<ApiResponse<User>>(`/users/${id}`, data));
}

export async function deleteUser(id: string): Promise<void> {
  await api.delete(`/users/${id}`);
}