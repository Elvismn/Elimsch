import { api, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { Student } from '@/types/domain';
import type { StudentInput } from './schemas';

export interface PaginatedData<T> {
  items: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
}

export interface ListStudentsParams {
  page?: number;
  limit?: number;
  search?: string;
  parentId?: string;
  routeId?: string;
}

function buildQuery(p: ListStudentsParams): string {
  const qs = new URLSearchParams();
  if (p.page) qs.set('page', String(p.page));
  if (p.limit) qs.set('limit', String(p.limit));
  if (p.search) qs.set('search', p.search);
  if (p.parentId) qs.set('parentId', p.parentId);
  if (p.routeId) qs.set('routeId', p.routeId);
  return qs.toString();
}

export async function listStudents(params: ListStudentsParams = {}): Promise<PaginatedData<Student>> {
  const qs = buildQuery(params);
  return unwrap<PaginatedData<Student>>(
    api.get<ApiResponse<PaginatedData<Student>>>(`/students${qs ? `?${qs}` : ''}`),
  );
}

export interface CreateStudentPayload {
  firstName: string;
  lastName: string;
  parentId: string;
  gradeOrClass?: string;
  amAssignment: { routeId: string; stopId: string } | null;
  pmAssignment: { routeId: string; stopId: string } | null;
}

/** Transform flat form state → nested backend payload. */
export function toPayload(input: StudentInput): CreateStudentPayload {
  const amAssignment =
    input.amRouteId && input.amStopId
      ? { routeId: input.amRouteId, stopId: input.amStopId }
      : null;
  const pmAssignment =
    input.pmRouteId && input.pmStopId
      ? { routeId: input.pmRouteId, stopId: input.pmStopId }
      : null;

  return {
    firstName: input.firstName,
    lastName: input.lastName,
    parentId: input.parentId,
    gradeOrClass: input.gradeOrClass || undefined,
    amAssignment,
    pmAssignment,
  };
}

export async function createStudent(input: StudentInput): Promise<Student> {
  return unwrap<Student>(api.post<ApiResponse<Student>>('/students', toPayload(input)));
}

export async function updateStudent(id: string, input: StudentInput): Promise<Student> {
  return unwrap<Student>(api.patch<ApiResponse<Student>>(`/students/${id}`, toPayload(input)));
}

export async function deleteStudent(id: string): Promise<void> {
  await api.delete(`/students/${id}`);
}