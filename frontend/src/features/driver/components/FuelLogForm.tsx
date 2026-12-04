import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Vehicle } from '@/types/domain';
import { fuelLogSchema, type FuelLogInput } from '../schemas';

interface Props {
  vehicles: Vehicle[];
  defaultVehicleId?: string | null;
  tripId?: string | null;
  onSubmit: (data: FuelLogInput) => void;
  isSubmitting: boolean;
}

export function FuelLogForm({
  vehicles,
  defaultVehicleId,
  tripId,
  onSubmit,
  isSubmitting,
}: Props) {
  const form = useForm<FuelLogInput>({
    resolver: zodResolver(fuelLogSchema),
    defaultValues: {
      vehicleId: defaultVehicleId ?? vehicles[0]?._id ?? '',
      tripId: tripId ?? null,
      litersAdded: undefined as unknown as number,
      totalCost: undefined as unknown as number,
      odometerReading: undefined as unknown as number,
    },
  });

  const selectedVehicleId = form.watch('vehicleId');
  const selectedVehicle = vehicles.find((v) => v._id === selectedVehicleId);
  const odometerReading = Number(form.watch('odometerReading') ?? 0);

  // Defensive: if currentOdometer is missing, we can't compute the warning — don't show it
  const currentOdometer =
    typeof selectedVehicle?.currentOdometer === 'number' &&
    Number.isFinite(selectedVehicle.currentOdometer)
      ? selectedVehicle.currentOdometer
      : null;

  const showOdometerWarning =
    currentOdometer !== null && odometerReading > 0 && odometerReading < currentOdometer;

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="vehicle">Vehicle</Label>
        <select
          id="vehicle"
          {...form.register('vehicleId')}
          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
        >
          {vehicles.map((v) => {
            const odo =
              typeof v.currentOdometer === 'number' && Number.isFinite(v.currentOdometer)
                ? `${v.currentOdometer.toLocaleString()} km`
                : 'odometer unknown';
            return (
              <option key={v._id} value={v._id}>
                {v.plateNumber} — {odo}
              </option>
            );
          })}
        </select>
        {form.formState.errors.vehicleId && (
          <p className="text-sm text-destructive">{form.formState.errors.vehicleId.message}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="liters">Liters</Label>
          <Input
            id="liters"
            type="number"
            step="0.01"
            inputMode="decimal"
            placeholder="40"
            {...form.register('litersAdded')}
          />
          {form.formState.errors.litersAdded && (
            <p className="text-sm text-destructive">{form.formState.errors.litersAdded.message}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="cost">Cost (KSh)</Label>
          <Input
            id="cost"
            type="number"
            step="0.01"
            inputMode="decimal"
            placeholder="6000"
            {...form.register('totalCost')}
          />
          {form.formState.errors.totalCost && (
            <p className="text-sm text-destructive">{form.formState.errors.totalCost.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="odometer">Odometer Reading (km)</Label>
        <Input
          id="odometer"
          type="number"
          step="1"
          inputMode="numeric"
          placeholder={currentOdometer !== null ? String(currentOdometer) : '45000'}
          {...form.register('odometerReading')}
        />
        {form.formState.errors.odometerReading && (
          <p className="text-sm text-destructive">
            {form.formState.errors.odometerReading.message}
          </p>
        )}
        {showOdometerWarning && currentOdometer !== null && (
          <div className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 p-2 text-xs text-foreground">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <span>
              Lower than current reading ({currentOdometer.toLocaleString()} km). It will{' '}
              <strong>not</strong> update the vehicle odometer.
            </span>
          </div>
        )}
      </div>

      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
        {isSubmitting ? 'Logging…' : 'Log Fuel'}
      </Button>
    </form>
  );
}