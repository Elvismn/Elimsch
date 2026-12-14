import { useState } from 'react';
import { format } from 'date-fns';
import { Bus, Eye, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';

import { buildPath } from '@/app/routePaths';
import { Pagination } from '@/components/data-table/Pagination';
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useRoutes } from '@/features/admin/routes/hooks';
import { useUsers } from '@/features/admin/users/hooks';
import type { Route, Trip, TripStatus, User, Vehicle } from '@/types/domain';

import { useTrips } from '../hooks';
import { TripCreateDialog } from '../components/TripCreateDialog';

const STATUS_OPTIONS: (TripStatus | 'all')[] = ['all', 'scheduled', 'in-progress', 'completed', 'cancelled'];

const STATUS_VARIANT: Record<TripStatus, 'outline' | 'warning' | 'success' | 'destructive'> = {
  scheduled: 'outline',
  'in-progress': 'warning',
  completed: 'success',
  cancelled: 'destructive',
};

function unwrapRef<T>(v: string | T | null | undefined): T | null {
  return !v || typeof v === 'string' ? null : v;
}

export function TripsListPage() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<TripStatus | 'all'>('all');
  const [routeFilter, setRouteFilter] = useState('');
  const [driverFilter, setDriverFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data, isLoading } = useTrips({
    page, limit: 20,
    status: statusFilter === 'all' ? undefined : statusFilter,
    routeId: routeFilter || undefined,
    driverId: driverFilter || undefined,
    date: dateFilter || undefined,
  });

  const { data: routesData } = useRoutes({ limit: 100 });
  const { data: driversData } = useUsers({ role: 'driver', limit: 100 });

  const routes = routesData?.items ?? [];
  const drivers = driversData?.items ?? [];

  return (
    <>
      <PageHeader
        title="Trips"
        description="Daily trip instances. Each trip is a route bound to a specific date, vehicle, and driver."
        actions={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4" /> Create Trip
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Input
          type="date"
          value={dateFilter}
          onChange={(e) => { setDateFilter(e.target.value); setPage(1); }}
          aria-label="Filter by date"
        />
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value as TripStatus | 'all'); setPage(1); }}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s === 'all' ? 'All statuses' : s}</option>
          ))}
        </select>
        <select
          value={routeFilter}
          onChange={(e) => { setRouteFilter(e.target.value); setPage(1); }}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
        >
          <option value="">All routes</option>
          {routes.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
        </select>
        <select
          value={driverFilter}
          onChange={(e) => { setDriverFilter(e.target.value); setPage(1); }}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
        >
          <option value="">All drivers</option>
          {drivers.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
        </select>
      </div>

      {isLoading ? (
        <LoadingSpinner label="Loading trips…" />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={Bus}
          title="No trips found"
          description="Try adjusting the filters or create a new trip."
          action={<Button onClick={() => setDialogOpen(true)}><Plus className="h-4 w-4" /> Create Trip</Button>}
        />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Route</th>
                  <th className="px-4 py-3 text-left">Vehicle</th>
                  <th className="px-4 py-3 text-left">Driver</th>
                  <th className="px-4 py-3 text-left">Manifest</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((trip) => {
                  const route = unwrapRef<Route>(trip.routeId);
                  const vehicle = unwrapRef<Vehicle>(trip.vehicleId);
                  const driver = unwrapRef<User>(trip.driverId);

                  const counts = trip.attendanceManifest.reduce((acc, item) => {
                    acc[item.status] = (acc[item.status] ?? 0) + 1;
                    return acc;
                  }, {} as Record<string, number>);

                  const handled = (counts.boarded ?? 0) + (counts.dropped ?? 0);
                  const total = trip.attendanceManifest.length;

                  return (
                    <tr key={trip._id} className="border-b border-border last:border-0">
                      <td className="px-4 py-3 font-medium">
                        {format(new Date(trip.date), 'MMM d, yyyy')}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {route?.name ?? '—'}
                        {route && <span className="ml-1 text-xs">({route.shiftType.toUpperCase()})</span>}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{vehicle?.plateNumber ?? '—'}</td>
                      <td className="px-4 py-3 text-muted-foreground">{driver?.name ?? '—'}</td>
                      <td className="px-4 py-3 text-muted-foreground">{handled} / {total}</td>
                      <td className="px-4 py-3">
                        <Badge variant={STATUS_VARIANT[trip.status]}>{trip.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link to={buildPath.adminTripDetail(trip._id)}>
                          <Button variant="ghost" size="icon" aria-label="View trip">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination pagination={data.pagination} onChange={setPage} />
        </Card>
      )}

      <TripCreateDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  );
}