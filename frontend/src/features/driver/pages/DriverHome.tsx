import { useState } from 'react';
import { Bus, Fuel as FuelIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

import { PATH } from '@/app/routePaths';
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Route, Vehicle } from '@/types/domain';

import {
  useActiveTrips,
  useUpdateTripStatus,
  useUpdateVehicleStatus,
} from '../hooks';
import { DriverTripCard } from '../components/DriverTripCard';
import { TripStatusActions } from '../components/TripStatusActions';
import { VehicleStatusCard } from '../components/VehicleStatusCard';

function unwrapRef<T>(value: string | T | null): T | null {
  return !value || typeof value === 'string' ? null : value;
}

export function DriverHome() {
  const { data: activeTrips, isLoading } = useActiveTrips();
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);

  const trips = activeTrips ?? [];
  const currentTrip = trips.find((t) => t._id === selectedTripId) ?? trips[0] ?? null;

  const updateStatus = useUpdateTripStatus();
  const updateVehicle = useUpdateVehicleStatus();

  const vehicle = currentTrip ? unwrapRef<Vehicle>(currentTrip.vehicleId) : null;
  const isTerminal =
    currentTrip?.status === 'completed' || currentTrip?.status === 'cancelled';

  if (isLoading) return <LoadingSpinner label="Loading today's trips…" />;

  if (trips.length === 0) {
    return (
      <>
        <PageHeader title="Today" />
        <EmptyState
          icon={Bus}
          title="No trip today"
          description="You're not assigned to any trips today."
        />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Today" description="Manage your trip and vehicle" />

      {trips.length > 1 && (
        <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
          {trips.map((t) => {
            const route = unwrapRef<Route>(t.routeId);
            const isSelected = t._id === currentTrip?._id;
            return (
              <button
                key={t._id}
                type="button"
                onClick={() => setSelectedTripId(t._id)}
                className={cn(
                  'shrink-0 rounded-lg border px-3 py-2 text-left text-sm transition-colors',
                  isSelected
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-border hover:bg-muted',
                )}
              >
                <div className="font-medium">{route?.name ?? 'Trip'}</div>
                <div className="text-xs text-muted-foreground">
                  {route?.shiftType?.toUpperCase()} · {t.status}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {currentTrip && (
        <div className="space-y-5 pb-8">
          <DriverTripCard trip={currentTrip} />

          <div>
            <h3 className="mb-2 text-sm font-semibold">Trip actions</h3>
            <TripStatusActions
              trip={currentTrip}
              onUpdate={(status) => updateStatus.mutate({ tripId: currentTrip._id, status })}
              isUpdating={updateStatus.isPending}
            />
          </div>

          {vehicle && (
            <div>
              <h3 className="mb-2 text-sm font-semibold">Vehicle status</h3>
              <VehicleStatusCard
                vehicle={vehicle}
                onUpdate={(status) =>
                  updateVehicle.mutate({ vehicleId: vehicle._id, status })
                }
                isUpdating={updateVehicle.isPending}
                disabled={isTerminal}
              />
            </div>
          )}

          <Link to={PATH.DRIVER_FUEL} className="block">
            <Button variant="outline" className="w-full">
              <FuelIcon className="h-4 w-4" />
              Log Fuel
            </Button>
          </Link>
        </div>
      )}
    </>
  );
}