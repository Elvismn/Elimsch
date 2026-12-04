import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { PATH } from '@/app/routePaths';
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import type { Vehicle } from '@/types/domain';

import { useActiveTrips, useCreateFuelLog, useFuelLogs, useVehicles } from '../hooks';
import { FuelLogForm } from '../components/FuelLogForm';
import { FuelLogList } from '../components/FuelLogList';

export function DriverFuel() {
  const navigate = useNavigate();
  const { data: trips } = useActiveTrips();
  const { data: vehicleData, isLoading: loadingVehicles } = useVehicles();
  const { data: logData } = useFuelLogs();
  const createLog = useCreateFuelLog();

  const vehicles = vehicleData?.items ?? [];
  const currentTrip = (trips ?? [])[0] ?? null;
  const currentVehicleId = currentTrip
    ? typeof currentTrip.vehicleId === 'string'
      ? currentTrip.vehicleId
      : (currentTrip.vehicleId as Vehicle)._id
    : null;

  if (loadingVehicles) return <LoadingSpinner label="Loading vehicles…" />;

  return (
    <>
      <div className="mb-4">
        <Button variant="ghost" size="sm" onClick={() => navigate(PATH.DRIVER_HOME)}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
      </div>

      <PageHeader title="Log Fuel" description="Record fuel added to your vehicle" />

      {vehicles.length === 0 ? (
        <p className="text-sm text-muted-foreground">No vehicles available to log fuel for.</p>
      ) : (
        <div className="space-y-6 pb-8">
          <div className="rounded-xl border border-border bg-card p-4">
            <FuelLogForm
              vehicles={vehicles}
              defaultVehicleId={currentVehicleId}
              tripId={currentTrip?._id ?? null}
              onSubmit={(data) => createLog.mutate(data)}
              isSubmitting={createLog.isPending}
            />
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold">Recent logs</h3>
            <FuelLogList logs={logData?.items ?? []} />
          </div>
        </div>
      )}
    </>
  );
}