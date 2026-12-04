import { Card, CardContent } from '@/components/ui/card';
import type { Route, Trip, User, Vehicle } from '@/types/domain';

function unwrapRef<T>(value: string | T | null): T | null {
  return !value || typeof value === 'string' ? null : value;
}

export function DriverTripCard({ trip }: { trip: Trip }) {
  const route = unwrapRef<Route>(trip.routeId);
  const vehicle = unwrapRef<Vehicle>(trip.vehicleId);
  const coDriver = trip.coDriverId ? unwrapRef<User>(trip.coDriverId) : null;

  const stats = trip.attendanceManifest.reduce(
    (acc, item) => {
      acc[item.status] = (acc[item.status] ?? 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  return (
    <Card>
      <CardContent className="space-y-3 pt-2">
        <div>
          <h2 className="text-lg font-semibold">{route?.name ?? 'Trip'}</h2>
          <p className="text-sm text-muted-foreground">
            {vehicle?.plateNumber ?? '—'} · {vehicle?.makeModel ?? ''}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Students</div>
            <div className="font-medium">{trip.attendanceManifest.length}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Co-driver</div>
            <div className="truncate font-medium">{coDriver?.name ?? '—'}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground">On Board</div>
            <div className="font-medium text-success">{stats.boarded ?? 0}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Expected</div>
            <div className="font-medium text-muted-foreground">{stats.expected ?? 0}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}