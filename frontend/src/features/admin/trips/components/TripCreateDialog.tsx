import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';

import { buildPath } from '@/app/routePaths';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useRoutes } from '@/features/admin/routes/hooks';
import { useUsers } from '@/features/admin/users/hooks';
import { useVehicles } from '@/features/admin/vehicles/hooks';

import { useCreateTrip } from '../hooks';
import { createTripSchema, type CreateTripInput } from '../schemas';

function todayISO(): string {
  return new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function TripCreateDialog({ open, onOpenChange }: Props) {
  const navigate = useNavigate();
  const createTrip = useCreateTrip();

  const { data: routesData } = useRoutes({ isActive: true, limit: 100 });
  const { data: vehiclesData } = useVehicles({ status: 'active', limit: 100 });
  const { data: driversData } = useUsers({ role: 'driver', isActive: true, limit: 100 });
  const { data: codriversData } = useUsers({ role: 'co-driver', isActive: true, limit: 100 });

  const routes = routesData?.items ?? [];
  const vehicles = vehiclesData?.items ?? [];
  const drivers = driversData?.items ?? [];
  const codrivers = codriversData?.items ?? [];

  const form = useForm<CreateTripInput>({
    resolver: zodResolver(createTripSchema),
    defaultValues: {
      routeId: '',
      vehicleId: '',
      driverId: '',
      coDriverId: '',
      date: todayISO(),
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      routeId: '',
      vehicleId: '',
      driverId: '',
      coDriverId: '',
      date: todayISO(),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onSubmit = form.handleSubmit((values) => {
    createTrip.mutate(
      {
        routeId: values.routeId,
        vehicleId: values.vehicleId,
        driverId: values.driverId,
        coDriverId: values.coDriverId || null,
        date: values.date,
      },
      {
        onSuccess: (trip) => {
          onOpenChange(false);
          navigate(buildPath.adminTripDetail(trip._id));
        },
      },
    );
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Trip</DialogTitle>
          <DialogDescription>
            Assign a route, vehicle, and driver for a specific date. The manifest is auto-populated from student assignments.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-3" noValidate>
          <Field label="Date" error={form.formState.errors.date?.message}>
            <Input type="date" {...form.register('date')} />
          </Field>

          <Field label="Route" error={form.formState.errors.routeId?.message}>
            <select
              {...form.register('routeId')}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
            >
              <option value="">Select a route…</option>
              {routes.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name} ({r.shiftType.toUpperCase()}) — {r.stops.length} stops
                </option>
              ))}
            </select>
            {routes.length === 0 && (
              <p className="text-xs text-muted-foreground">
                No active routes available. Create one in Routes first.
              </p>
            )}
          </Field>

          <Field label="Vehicle" error={form.formState.errors.vehicleId?.message}>
            <select
              {...form.register('vehicleId')}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
            >
              <option value="">Select a vehicle…</option>
              {vehicles.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.plateNumber} — {v.makeModel} ({v.capacity} seats)
                </option>
              ))}
            </select>
            {vehicles.length === 0 && (
              <p className="text-xs text-muted-foreground">
                No active vehicles available. Add one in Vehicles first.
              </p>
            )}
          </Field>

          <Field label="Driver" error={form.formState.errors.driverId?.message}>
            <select
              {...form.register('driverId')}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
            >
              <option value="">Select a driver…</option>
              {drivers.map((d) => (
                <option key={d._id} value={d._id}>{d.name} — {d.phone}</option>
              ))}
            </select>
            {drivers.length === 0 && (
              <p className="text-xs text-muted-foreground">
                No active drivers available. Add one in Users first.
              </p>
            )}
          </Field>

          <Field label="Co-driver (optional)" error={form.formState.errors.coDriverId?.message}>
            <select
              {...form.register('coDriverId')}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
            >
              <option value="">No co-driver</option>
              {codrivers.map((c) => (
                <option key={c._id} value={c._id}>{c.name} — {c.phone}</option>
              ))}
            </select>
          </Field>

          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={createTrip.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={createTrip.isPending}>
              {createTrip.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Trip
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