import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowDown, ArrowUp, Edit, Loader2, Map, Plus, Trash2, X } from 'lucide-react';
import { useFieldArray, useForm } from 'react-hook-form';

import { Pagination } from '@/components/data-table/Pagination';
import { SearchInput } from '@/components/data-table/SearchInput';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Route, ShiftType } from '@/types/domain';

import { useCreateRoute, useDeleteRoute, useUpdateRoute, useRoutes } from '../hooks';
import { routeSchema, type RouteInput } from '../schemas';

export function RoutesListPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [shiftFilter, setShiftFilter] = useState<ShiftType | 'all'>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Route | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Route | null>(null);

  const { data, isLoading } = useRoutes({
    page, limit: 20,
    search: search || undefined,
    shiftType: shiftFilter === 'all' ? undefined : shiftFilter,
  });
  const createMut = useCreateRoute();
  const updateMut = useUpdateRoute();
  const deleteMut = useDeleteRoute();

  return (
    <>
      <PageHeader
        title="Routes"
        description="Route templates with ordered stops. Used when scheduling daily trips."
        actions={
          <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus className="h-4 w-4" /> New Route
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 md:flex-row">
        <div className="flex-1">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by name…" />
        </div>
        <select
          value={shiftFilter}
          onChange={(e) => { setShiftFilter(e.target.value as ShiftType | 'all'); setPage(1); }}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
        >
          <option value="all">All shifts</option>
          <option value="am">AM</option>
          <option value="pm">PM</option>
        </select>
      </div>

      {isLoading ? (
        <LoadingSpinner label="Loading routes…" />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={Map}
          title="No routes found"
          description={search || shiftFilter !== 'all' ? 'Try a different filter.' : 'Create the first route.'}
          action={<Button onClick={() => { setEditing(null); setDialogOpen(true); }}><Plus className="h-4 w-4" /> New Route</Button>}
        />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Shift</th>
                  <th className="px-4 py-3 text-right">Stops</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((r) => (
                  <tr key={r._id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 font-medium">{r.name}</td>
                    <td className="px-4 py-3"><Badge variant="outline">{r.shiftType.toUpperCase()}</Badge></td>
                    <td className="px-4 py-3 text-right text-muted-foreground">{r.stops.length}</td>
                    <td className="px-4 py-3">
                      <Badge variant={r.isActive ? 'success' : 'destructive'}>
                        {r.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => { setEditing(r); setDialogOpen(true); }} aria-label="Edit">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setConfirmDelete(r)} aria-label="Delete">
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={data.pagination} onChange={setPage} />
        </Card>
      )}

      <RouteFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        route={editing}
        onSubmit={(values) => {
          if (editing) {
            updateMut.mutate({ id: editing._id, data: values }, { onSuccess: () => setDialogOpen(false) });
          } else {
            createMut.mutate(values, { onSuccess: () => setDialogOpen(false) });
          }
        }}
        isSubmitting={createMut.isPending || updateMut.isPending}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onOpenChange={(v) => !v && setConfirmDelete(null)}
        title="Delete route?"
        description={
          confirmDelete
            ? `${confirmDelete.name} will be soft-deleted. This will fail if a scheduled or in-progress trip references it.`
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
  route: Route | null;
  onSubmit: (values: RouteInput) => void;
  isSubmitting: boolean;
}

function RouteFormDialog({ open, onOpenChange, route, onSubmit, isSubmitting }: FormProps) {
  const isEdit = Boolean(route);
  const form = useForm<RouteInput>({
    resolver: zodResolver(routeSchema),
    defaultValues: {
      name: '',
      shiftType: 'am',
      isActive: true,
      stops: [{ stopName: '', longitude: 36.8, latitude: -1.26, geofenceRadiusMeters: 100 }],
    },
  });

  const { fields, append, remove, move } = useFieldArray({
    control: form.control,
    name: 'stops',
  });

  useEffect(() => {
    if (!open) return;
    if (route) {
      form.reset({
        name: route.name,
        shiftType: route.shiftType,
        isActive: route.isActive,
        stops: route.stops.map((s) => ({
          _id: s._id,
          stopName: s.stopName,
          longitude: s.location.coordinates[0],
          latitude: s.location.coordinates[1],
          geofenceRadiusMeters: s.geofenceRadiusMeters,
        })),
      });
    } else {
      form.reset({
        name: '',
        shiftType: 'am',
        isActive: true,
        stops: [{ stopName: '', longitude: 36.8, latitude: -1.26, geofenceRadiusMeters: 100 }],
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, route?._id]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Route' : 'New Route'}</DialogTitle>
          <DialogDescription>
            Coordinates use [longitude, latitude] order. Stops can be reordered with the arrows.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Field label="Route Name" error={form.formState.errors.name?.message}>
            <Input {...form.register('name')} placeholder="Route A - Westlands (AM)" />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Shift Type">
              <select {...form.register('shiftType')} className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
                <option value="am">AM (morning)</option>
                <option value="pm">PM (afternoon)</option>
              </select>
            </Field>
            <div className="flex items-end">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" {...form.register('isActive')} /> Active
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Stops ({fields.length})</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => append({ stopName: '', longitude: 36.8, latitude: -1.26, geofenceRadiusMeters: 100 })}
              >
                <Plus className="h-3.5 w-3.5" /> Add stop
              </Button>
            </div>

            {form.formState.errors.stops?.root?.message && (
              <p className="text-sm text-destructive">{form.formState.errors.stops.root.message}</p>
            )}
            {form.formState.errors.stops?.message && (
              <p className="text-sm text-destructive">{form.formState.errors.stops.message}</p>
            )}

            <div className="space-y-3">
              {fields.map((field, index) => (
                <div key={field.id} className="rounded-lg border border-border bg-muted/20 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Stop {index + 1}
                    </span>
                    <div className="flex gap-1">
                      <Button
                        type="button" size="icon" variant="ghost"
                        disabled={index === 0}
                        onClick={() => move(index, index - 1)}
                        aria-label="Move up"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button" size="icon" variant="ghost"
                        disabled={index === fields.length - 1}
                        onClick={() => move(index, index + 1)}
                        aria-label="Move down"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button" size="icon" variant="ghost"
                        disabled={fields.length === 1}
                        onClick={() => remove(index)}
                        aria-label="Remove stop"
                      >
                        <X className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>

                  <Input {...form.register(`stops.${index}.stopName`)} placeholder="Stop name" />
                  {form.formState.errors.stops?.[index]?.stopName && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.stops[index]?.stopName?.message}
                    </p>
                  )}

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <Input
                        type="number" step="0.0001"
                        {...form.register(`stops.${index}.longitude`)}
                        placeholder="Longitude"
                      />
                      {form.formState.errors.stops?.[index]?.longitude && (
                        <p className="mt-1 text-xs text-destructive">
                          {form.formState.errors.stops[index]?.longitude?.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <Input
                        type="number" step="0.0001"
                        {...form.register(`stops.${index}.latitude`)}
                        placeholder="Latitude"
                      />
                      {form.formState.errors.stops?.[index]?.latitude && (
                        <p className="mt-1 text-xs text-destructive">
                          {form.formState.errors.stops[index]?.latitude?.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <Input
                        type="number" step="1"
                        {...form.register(`stops.${index}.geofenceRadiusMeters`)}
                        placeholder="Radius (m)"
                      />
                      {form.formState.errors.stops?.[index]?.geofenceRadiusMeters && (
                        <p className="mt-1 text-xs text-destructive">
                          {form.formState.errors.stops[index]?.geofenceRadiusMeters?.message}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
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