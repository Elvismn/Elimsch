import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Copy, Edit, GraduationCap, Loader2, Plus, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

import { buildPath } from '@/app/routePaths';
import { Pagination } from '@/components/data-table/Pagination';
import { SearchInput } from '@/components/data-table/SearchInput';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { TableSkeleton } from '@/components/feedback/TableSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Parent } from '@/features/admin/parents/api';
import { useParents } from '@/features/admin/parents/hooks';
import { useRoutes } from '@/features/admin/routes/hooks';
import type { Route, Student, StudentAssignment } from '@/types/domain';

import { useCreateStudent, useDeleteStudent, useUpdateStudent, useStudents } from '../hooks';
import { studentSchema, type StudentInput } from '../schemas';

/* ---------- Helpers ---------- */

function getAssignmentRouteId(a: StudentAssignment | null | undefined): string {
  if (!a) return '';
  return typeof a.routeId === 'string' ? a.routeId : a.routeId._id;
}

function findStopName(
  routes: Route[] | undefined,
  assignment: StudentAssignment | null | undefined,
): string {
  if (!routes || !assignment) return '—';
  const routeId = getAssignmentRouteId(assignment);
  const route = routes.find((r) => r._id === routeId);
  if (!route) return '—';
  const stop = route.stops.find((s) => s._id === assignment.stopId);
  return stop?.stopName ?? '—';
}

/* ---------- List page ---------- */

export function StudentsListPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Student | null>(null);

  const { data, isLoading } = useStudents({ page, limit: 20, search: search || undefined });
  const { data: parentsData } = useParents({ limit: 100 });
  const { data: routesData } = useRoutes({ limit: 100 });

  const routes = routesData?.items;
  const parents = parentsData?.items;

  const createMut = useCreateStudent();
  const updateMut = useUpdateStudent();
  const deleteMut = useDeleteStudent();

  return (
    <>
      <PageHeader
        title="Students"
        description="Student records with AM/PM route assignments and QR identifiers."
        actions={
          <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus className="h-4 w-4" /> New Student
          </Button>
        }
      />

      <div className="mb-4">
        <SearchInput
          value={search}
          onChange={(v) => { setSearch(v); setPage(1); }}
          placeholder="Search by name or QR…"
        />
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No students found"
          description={search ? 'Try a different search.' : 'Add the first student.'}
          action={
            <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
              <Plus className="h-4 w-4" /> New Student
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Grade</th>
                  <th className="px-4 py-3 text-left">Parent</th>
                  <th className="px-4 py-3 text-left">AM Route → Stop</th>
                  <th className="px-4 py-3 text-left">PM Route → Stop</th>
                  <th className="px-4 py-3 text-left">QR</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((s) => {
                  const parent = typeof s.parentId === 'string' ? null : (s.parentId as Parent);
                  const amRoute = s.amAssignment && routes?.find((r) => r._id === getAssignmentRouteId(s.amAssignment));
                  const pmRoute = s.pmAssignment && routes?.find((r) => r._id === getAssignmentRouteId(s.pmAssignment));
                  return (
                    <tr key={s._id} className="border-b border-border last:border-0">
                      <td className="px-4 py-3 font-medium">
                        <Link to={buildPath.adminStudentDetail(s._id)} className="hover:underline">
                          {s.firstName} {s.lastName}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{s.gradeOrClass ?? '—'}</td>
                      <td className="px-4 py-3 text-muted-foreground">{parent?.name ?? '—'}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {s.amAssignment ? (
                          <>{amRoute?.name ?? '?'} → {findStopName(routes, s.amAssignment)}</>
                        ) : '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {s.pmAssignment ? (
                          <>{pmRoute?.name ?? '?'} → {findStopName(routes, s.pmAssignment)}</>
                        ) : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <code className="rounded bg-muted px-1.5 py-0.5 text-[11px]">
                            {s.qrCodeIdentifier}
                          </code>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={async () => {
                              await navigator.clipboard.writeText(s.qrCodeIdentifier);
                              toast.success('QR copied');
                            }}
                            aria-label="Copy QR"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => { setEditing(s); setDialogOpen(true); }}
                            aria-label="Edit"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setConfirmDelete(s)}
                            aria-label="Delete"
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination pagination={data.pagination} onChange={setPage} />
        </Card>
      )}

      <StudentFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        student={editing}
        parents={parents}
        routes={routes}
        onSubmit={(values) => {
          if (editing) {
            updateMut.mutate(
              { id: editing._id, data: values },
              { onSuccess: () => setDialogOpen(false) },
            );
          } else {
            createMut.mutate(values, { onSuccess: () => setDialogOpen(false) });
          }
        }}
        isSubmitting={createMut.isPending || updateMut.isPending}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onOpenChange={(v) => !v && setConfirmDelete(null)}
        title="Delete student?"
        description={
          confirmDelete
            ? `${confirmDelete.firstName} ${confirmDelete.lastName} will be soft-deleted.`
            : ''
        }
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={() => {
          if (!confirmDelete) return;
          deleteMut.mutate(confirmDelete._id, { onSuccess: () => setConfirmDelete(null) });
        }}
        isLoading={deleteMut.isPending}
      />
    </>
  );
}

/* ---------- Form dialog ---------- */

interface FormProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  student: Student | null;
  parents: Parent[] | undefined;
  routes: Route[] | undefined;
  onSubmit: (values: StudentInput) => void;
  isSubmitting: boolean;
}

function StudentFormDialog({
  open, onOpenChange, student, parents, routes, onSubmit, isSubmitting,
}: FormProps) {
  const isEdit = Boolean(student);
  const form = useForm<StudentInput>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      firstName: '', lastName: '', parentId: '', gradeOrClass: '',
      amRouteId: '', amStopId: '', pmRouteId: '', pmStopId: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (student) {
      const amRouteId = getAssignmentRouteId(student.amAssignment);
      const pmRouteId = getAssignmentRouteId(student.pmAssignment);
      form.reset({
        firstName: student.firstName,
        lastName: student.lastName,
        parentId: typeof student.parentId === 'string' ? student.parentId : student.parentId._id,
        gradeOrClass: student.gradeOrClass ?? '',
        amRouteId,
        amStopId: student.amAssignment?.stopId ?? '',
        pmRouteId,
        pmStopId: student.pmAssignment?.stopId ?? '',
      });
    } else {
      form.reset({
        firstName: '', lastName: '', parentId: '', gradeOrClass: '',
        amRouteId: '', amStopId: '', pmRouteId: '', pmStopId: '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, student?._id]);

  const amRouteId = form.watch('amRouteId');
  const pmRouteId = form.watch('pmRouteId');

  const amRoute = useMemo(() => routes?.find((r) => r._id === amRouteId), [routes, amRouteId]);
  const pmRoute = useMemo(() => routes?.find((r) => r._id === pmRouteId), [routes, pmRouteId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Student' : 'New Student'}</DialogTitle>
          <DialogDescription>
            At least one AM or PM route assignment is required. QR is auto-generated on save.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3" noValidate>
          <div className="grid grid-cols-2 gap-3">
            <Field label="First Name" error={form.formState.errors.firstName?.message}>
              <Input {...form.register('firstName')} />
            </Field>
            <Field label="Last Name" error={form.formState.errors.lastName?.message}>
              <Input {...form.register('lastName')} />
            </Field>
          </div>

          <Field label="Grade / Class">
            <Input {...form.register('gradeOrClass')} placeholder="Grade 5" />
          </Field>

          <Field label="Parent" error={form.formState.errors.parentId?.message}>
            <select
              {...form.register('parentId')}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
            >
              <option value="">Select a parent…</option>
              {parents?.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} — {p.phone}
                </option>
              ))}
            </select>
          </Field>

          <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-3">
            <Label>AM Assignment</Label>
            <div className="grid grid-cols-2 gap-2">
              <select
                {...form.register('amRouteId', { onChange: () => form.setValue('amStopId', '') })}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              >
                <option value="">No AM route</option>
                {routes
                  ?.filter((r) => r.shiftType === 'am' && r.isActive)
                  .map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.name}
                    </option>
                  ))}
              </select>
              <select
                {...form.register('amStopId')}
                disabled={!amRoute}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm disabled:opacity-50"
              >
                <option value="">{amRoute ? 'Select stop…' : 'Pick route first'}</option>
                {amRoute?.stops.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.stopName}
                  </option>
                ))}
              </select>
            </div>
            {form.formState.errors.amRouteId && (
              <p className="text-sm text-destructive">{form.formState.errors.amRouteId.message}</p>
            )}
            {form.formState.errors.amStopId && (
              <p className="text-sm text-destructive">{form.formState.errors.amStopId.message}</p>
            )}
          </div>

          <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-3">
            <Label>PM Assignment</Label>
            <div className="grid grid-cols-2 gap-2">
              <select
                {...form.register('pmRouteId', { onChange: () => form.setValue('pmStopId', '') })}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              >
                <option value="">No PM route</option>
                {routes
                  ?.filter((r) => r.shiftType === 'pm' && r.isActive)
                  .map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.name}
                    </option>
                  ))}
              </select>
              <select
                {...form.register('pmStopId')}
                disabled={!pmRoute}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm disabled:opacity-50"
              >
                <option value="">{pmRoute ? 'Select stop…' : 'Pick route first'}</option>
                {pmRoute?.stops.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.stopName}
                  </option>
                ))}
              </select>
            </div>
            {form.formState.errors.pmRouteId && (
              <p className="text-sm text-destructive">{form.formState.errors.pmRouteId.message}</p>
            )}
            {form.formState.errors.pmStopId && (
              <p className="text-sm text-destructive">{form.formState.errors.pmStopId.message}</p>
            )}
          </div>

          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? 'Save' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}