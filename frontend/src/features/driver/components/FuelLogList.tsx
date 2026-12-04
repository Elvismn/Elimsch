import { format } from 'date-fns';
import { Fuel } from 'lucide-react';

import { EmptyState } from '@/components/shared/EmptyState';
import type { FuelLog, Vehicle } from '@/types/domain';

function unwrapRef<T>(value: string | T | null | undefined): T | null {
  return !value || typeof value === 'string' ? null : value;
}

function formatNumber(n: number | undefined | null, fallback = '—'): string {
  return typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString() : fallback;
}

export function FuelLogList({ logs }: { logs: FuelLog[] }) {
  if (logs.length === 0) {
    return (
      <EmptyState
        icon={Fuel}
        title="No fuel logs yet"
        description="Your logged fuel entries will appear here."
      />
    );
  }

  return (
    <div className="space-y-2">
      {logs.map((log) => {
        const vehicle = unwrapRef<Vehicle>(log.vehicleId);
        return (
          <div
            key={log._id}
            className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2.5"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {vehicle?.plateNumber ?? 'Vehicle'} · {formatNumber(log.litersAdded)} L
              </p>
              <p className="truncate text-xs text-muted-foreground">
                KSh {formatNumber(log.totalCost)} · {formatNumber(log.odometerReading)} km ·{' '}
                {format(new Date(log.createdAt), 'MMM d, h:mm a')}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}