import { useState } from 'react';
import { format } from 'date-fns';
import { Fuel } from 'lucide-react';

import { Pagination } from '@/components/data-table/Pagination';
import { TableSkeleton } from '@/components/feedback/TableSkeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useVehicles } from '@/features/admin/vehicles/hooks';
import type { FuelLog, User, Vehicle } from '@/types/domain';

import { useFuelLogs } from '../hooks';

function unwrapRef<T>(v: string | T | null | undefined): T | null {
  return !v || typeof v === 'string' ? null : v;
}

export function FuelLogsPage() {
  const [page, setPage] = useState(1);
  const [vehicleFilter, setVehicleFilter] = useState('');

  const { data, isLoading } = useFuelLogs({
    page, limit: 20,
    vehicleId: vehicleFilter || undefined,
  });

  // Separate stats query — capped at 100 (backend max). Labelled honestly.
  const { data: statsData } = useFuelLogs({
    limit: 100,
    vehicleId: vehicleFilter || undefined,
  });

  const { data: vehiclesData } = useVehicles({ limit: 100 });
  const vehicles = vehiclesData?.items ?? [];

  const items = data?.items ?? [];
  const statsItems = statsData?.items ?? [];
  const totalLogs = statsData?.pagination.total ?? 0;
  const statsLiters = statsItems.reduce((s, l) => s + l.litersAdded, 0);
  const statsCost = statsItems.reduce((s, l) => s + l.totalCost, 0);
  const statsLabel = totalLogs > statsItems.length ? 'Recent' : 'Total';

  return (
    <>
      <PageHeader
        title="Fuel Logs"
        description="All fuel records across the fleet"
      />

      {totalLogs > 0 && (
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <Card className="p-4">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Logs</p>
            <p className="mt-1 text-2xl font-semibold">{totalLogs.toLocaleString()}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              {statsLabel} liters
            </p>
            <p className="mt-1 text-2xl font-semibold">{statsLiters.toLocaleString()} L</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              {statsLabel} cost
            </p>
            <p className="mt-1 text-2xl font-semibold">KSh {statsCost.toLocaleString()}</p>
          </Card>
        </div>
      )}

      <div className="mb-4">
        <select
          value={vehicleFilter}
          onChange={(e) => { setVehicleFilter(e.target.value); setPage(1); }}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
        >
          <option value="">All vehicles</option>
          {vehicles.map((v) => (
            <option key={v._id} value={v._id}>
              {v.plateNumber} — {v.makeModel}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Fuel}
          title="No fuel logs"
          description={
            vehicleFilter
              ? 'No logs recorded for this vehicle.'
              : "Drivers haven't logged any fuel yet."
          }
          action={
            vehicleFilter ? (
              <Button variant="outline" onClick={() => setVehicleFilter('')}>
                Clear filter
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Vehicle</th>
                  <th className="px-4 py-3 text-right">Liters</th>
                  <th className="px-4 py-3 text-right">Cost</th>
                  <th className="px-4 py-3 text-right">Odometer</th>
                  <th className="px-4 py-3 text-left">Logged by</th>
                </tr>
              </thead>
              <tbody>
                {items.map((log: FuelLog) => {
                  const vehicle = unwrapRef<Vehicle>(log.vehicleId);
                  const user = unwrapRef<User>(log.loggedBy);
                  return (
                    <tr key={log._id} className="border-b border-border last:border-0">
                      <td className="px-4 py-3 font-medium">
                        {format(new Date(log.createdAt), 'MMM d, yyyy')}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {vehicle?.plateNumber ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground">
                        {log.litersAdded.toLocaleString()} L
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground">
                        KSh {log.totalCost.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground">
                        {log.odometerReading.toLocaleString()} km
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {user?.name ?? '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {data && <Pagination pagination={data.pagination} onChange={setPage} />}
        </Card>
      )}
    </>
  );
}