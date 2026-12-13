import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { NormalizedError } from '@/types/api';
import type { Student } from '@/types/domain';
import {
  createStudent, deleteStudent, listStudents, updateStudent,
  type ListStudentsParams,
} from './api';
import type { StudentInput } from './schemas';

export const studentKeys = {
  all: ['admin', 'students'] as const,
  lists: () => [...studentKeys.all, 'list'] as const,
  list: (params: ListStudentsParams) => [...studentKeys.lists(), params] as const,
};

export function useStudents(params: ListStudentsParams) {
  return useQuery({ queryKey: studentKeys.list(params), queryFn: () => listStudents(params) });
}

export function useCreateStudent() {
  const qc = useQueryClient();
  return useMutation<Student, NormalizedError, StudentInput>({
    mutationFn: createStudent,
    onSuccess: () => { toast.success('Student created'); qc.invalidateQueries({ queryKey: studentKeys.lists() }); },
    onError: (err) => toast.error(err.message),
  });
}

export function useUpdateStudent() {
  const qc = useQueryClient();
  return useMutation<Student, NormalizedError, { id: string; data: StudentInput }>({
    mutationFn: ({ id, data }) => updateStudent(id, data),
    onSuccess: () => { toast.success('Student updated'); qc.invalidateQueries({ queryKey: studentKeys.lists() }); },
    onError: (err) => toast.error(err.message),
  });
}

export function useDeleteStudent() {
  const qc = useQueryClient();
  return useMutation<void, NormalizedError, string>({
    mutationFn: deleteStudent,
    onSuccess: () => { toast.success('Student deleted'); qc.invalidateQueries({ queryKey: studentKeys.lists() }); },
    onError: (err) => toast.error(err.message),
  });
}