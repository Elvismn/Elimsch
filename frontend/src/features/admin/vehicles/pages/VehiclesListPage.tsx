import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit, Loader2, Plus, Trash2, Truck } from 'lucide-react';
import { useForm } from 'react-hook-form';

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
import type { Vehicle, VehicleStatus } from '@/types/domain';

import { useCreateVehicle, useDeleteVehicle, useUpdateVehicle, useVehicles } from '../hooks';
import { vehicleSchema, type VehicleInput } from '../schemas';

const STATUSES: VehicleStatus[] = ['active', 'maintenance', 'out-of-service'];

const STATUS_VARIANT: Record<VehicleStatus, 'success' | 'warning' | 'destructive'> = {
  active: 'success',
  maintenance: 'warning',
  'out-of-service': 'destructive',
};

export function VehiclesListPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | 'all'>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Vehicle | null>(null);

  const { data, isLoading } = useVehicles({
    page, limit: 20,
    search: search || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
  });
  const createMut = useCreateVehicle();
  const updateMut = useUpdateVehicle();
  const deleteMut = useDeleteVehicle();

  return (
    <>
      <PageHeader
        title="Vehicles"
        description="Manage the transport fleet."
        actions={<Button onClick={() => { setEditing(null); setDialogOpen(true); }}><Plus className="h-4 w-4" /> New Vehicle</Button>}
      />

      <div className="mb-4 flex flex-col gap-3 md:flex-row">
        <div className="flex-1">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by plate or model…" />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value as VehicleStatus | 'all'); setPage(1); }}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
        >
          <option value="all">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {isLoading ? (
        <LoadingSpinner label="Loading vehicles…" />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No vehicles found"
          description={search || statusFilter !== 'all' ? 'Try a different filter.' : 'Add the first vehicle.'}
          action={<Button onClick={() => { setEditing(null); setDialogOpen(true); }}><Plus className="h-4 w-4" /> New Vehicle</Button>}
        />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left">Plate</th>
                  <th className="px-4 py-3 text-left">Model</th>
                  <th className="px-4 py-3 text-right">Capacity</th>
                  <th className="px-4 py-3 text-right">Odometer</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((v) => (
                  <tr key={v._id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 font-medium">{v.plateNumber}</td>
                    <td className="px-4 py-3 text-muted-foreground">{v.makeModel}</td>
                    <td className="px-4 py-3 text-right text-muted-foreground">{v.capacity}</td>
                    <td className="px-4 py-3 text-right text-muted-foreground">{v.currentOdometer.toLocaleString()} km</td>
                    <td className="px-4 py-3"><Badge variant={STATUS_VARIANT[v.status]}>{v.status}</Badge></td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => { setEditing(v); setDialogOpen(true); }} aria-label="Edit">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setConfirmDelete(v)} aria-label="Delete">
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

      <VehicleFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        vehicle={editing}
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
        title="Delete vehicle?"
        description={confirmDelete ? `${confirmDelete.plateNumber} will be soft-deleted. This will fail if the vehicle is assigned to an active trip.` : ''}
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

interface FormProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  vehicle: Vehicle | null;
  onSubmit: (values: VehicleInput) => void;
  isSubmitting: boolean;
}

function VehicleFormDialog({ open, onOpenChange, vehicle, onSubmit, isSubmitting }: FormProps) {
  const isEdit = Boolean(vehicle);
  const form = useForm<VehicleInput>({
    resolver: zodResolver(vehicleSchema),
    defaultValues: { plateNumber: '', makeModel: '', capacity: 14, fuelTankCapacity: 70, currentOdometer: 0, status: 'active' },
  });

  useEffect(() => {
    if (!open) return;
    form.reset(
      vehicle
        ? { plateNumber: vehicle.plateNumber, makeModel: vehicle.makeModel, capacity: vehicle.capacity, fuelTankCapacity: vehicle.fuelTankCapacity, currentOdometer: vehicle.currentOdometer, status: vehicle.status }
        : { plateNumber: '', makeModel: '', capacity: 14, fuelTankCapacity: 70, currentOdometer: 0, status: 'active' },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, vehicle?._id]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Vehicle' : 'New Vehicle'}</DialogTitle>
          <DialogDescription>Fleet record for trip assignment.</DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3" noValidate>
          <Field label="Plate Number" error={form.formState.errors.plateNumber?.message}>
            <Input {...form.register('plateNumber')} placeholder="KDJ 123X" />
          </Field>
          <Field label="Make / Model" error={form.formState.errors.makeModel?.message}>
            <Input {...form.register('makeModel')} placeholder="Toyota Hiace 2020" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Capacity" error={form.formState.errors.capacity?.message}>
              <Input type="number" {...form.register('capacity')} />
            </Field>
            <Field label="Fuel Tank (L)" error={form.formState.errors.fuelTankCapacity?.message}>
              <Input type="number" {...form.register('fuelTankCapacity')} />
            </Field>
          </div>
          <Field label="Odometer (km)" error={form.formState.errors.currentOdometer?.message}>
            <Input type="number" {...form.register('currentOdometer')} />
          </Field>
          <Field label="Status">
            <select {...form.register('status')} className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>

          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>Cancel</Button>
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