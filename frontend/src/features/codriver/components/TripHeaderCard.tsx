import { Card, CardContent } from '@/components/ui/card';
import type { Route, Trip, User, Vehicle } from '@/types/domain';
import { TripStatusBadge } from './StatusBadge';

interface Props {
  trip: Trip;
}

function unwrapRef<T>(value: string | T): T | null {
  return typeof value === 'string' ? null : value;
}

export function TripHeaderCard({ trip }: Props) {
  const route = unwrapRef<Route>(trip.routeId);
  const vehicle = unwrapRef<Vehicle>(trip.vehicleId);
  const driver = unwrapRef<User>(trip.driverId);

  const counts = trip.attendanceManifest.reduce(
    (acc, item) => {
      acc[item.status] = (acc[item.status] ?? 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  const total = trip.attendanceManifest.length;
  const boarded = counts.boarded ?? 0;
  const dropped = counts.dropped ?? 0;
  const completed = boarded + dropped;
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

  return (
    <Card>
      <CardContent className="space-y-4 pt-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold">{route?.name ?? 'Trip'}</h2>
            <p className="truncate text-sm text-muted-foreground">
              {vehicle?.plateNumber ?? '—'}
              {driver?.name && ` • ${driver.name}`}
            </p>
          </div>
          <TripStatusBadge status={trip.status} />
        </div>

        <div className="grid grid-cols-4 gap-2 text-center">
          <Stat label="Expected" value={counts.expected ?? 0} tone="muted" />
          <Stat label="On Board" value={boarded} tone="success" />
          <Stat label="Dropped" value={dropped} tone="primary" />
          <Stat label="Absent" value={(counts['no-show'] ?? 0) + (counts.excused ?? 0)} tone="destructive" />
        </div>

        <div>
          <div className="mb-1 flex justify-between text-xs text-muted-foreground">
            <span>{completed} of {total} handled</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: 'muted' | 'success' | 'primary' | 'destructive' }) {
  const toneClass = {
    muted: 'text-muted-foreground',
    success: 'text-success',
    primary: 'text-primary',
    destructive: 'text-destructive',
  }[tone];

  return (
    <div>
      <div className={`text-xl font-semibold ${toneClass}`}>{value}</div>
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</div>
    </div>
  );
}