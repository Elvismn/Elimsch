import { api, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { Student } from '@/types/domain';

export interface Parent {
  _id: string;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  relationship: 'mother' | 'father' | 'guardian' | 'other';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  children?: Student[];
}

export interface PaginatedData<T> {
  items: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
}

export interface ListParentsParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
}

function buildQuery(p: ListParentsParams): string {
  const qs = new URLSearchParams();
  if (p.page) qs.set('page', String(p.page));
  if (p.limit) qs.set('limit', String(p.limit));
  if (p.search) qs.set('search', p.search);
  if (p.isActive !== undefined) qs.set('isActive', String(p.isActive));
  return qs.toString();
}

export async function listParents(params: ListParentsParams = {}): Promise<PaginatedData<Parent>> {
  const qs = buildQuery(params);
  return unwrap<PaginatedData<Parent>>(
    api.get<ApiResponse<PaginatedData<Parent>>>(`/parents${qs ? `?${qs}` : ''}`),
  );
}

export interface CreateParentPayload {
  name: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  relationship?: 'mother' | 'father' | 'guardian' | 'other';
  isActive?: boolean;
}

export async function createParent(data: CreateParentPayload): Promise<Parent> {
  return unwrap<Parent>(api.post<ApiResponse<Parent>>('/parents', data));
}

export async function updateParent(id: string, data: Partial<CreateParentPayload>): Promise<Parent> {
  return unwrap<Parent>(api.patch<ApiResponse<Parent>>(`/parents/${id}`, data));
}

export async function deleteParent(id: string): Promise<void> {
  await api.delete(`/parents/${id}`);
}