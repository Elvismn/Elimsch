import { useMemo, useState } from 'react';
import { ClipboardList } from 'lucide-react';

import { LoadingSpinner } from '@/components/feedback/LoadingSpinner';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ManifestStatus } from '@/types/domain';

import { useActiveTrips, useTrip, useUpdateManifest } from '../hooks';
import { TripHeaderCard } from '../components/TripHeaderCard';
import { ManifestToolbar } from '../components/ManifestToolbar';
import { StudentRow } from '../components/StudentRow';

export function CodriverHome() {
  const { data: activeTrips, isLoading: loadingActive } = useActiveTrips();
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);

  const trips = activeTrips ?? [];
  const currentTripId = selectedTripId ?? trips[0]?._id ?? null;
  const { data: trip, isLoading: loadingTrip } = useTrip(currentTripId);
  const updateManifest = useUpdateManifest(currentTripId ?? '');

  const [filter, setFilter] = useState<ManifestStatus | 'all'>('all');
  const [search, setSearch] = useState('');

  const filteredItems = useMemo(() => {
    if (!trip) return [];
    return trip.attendanceManifest.filter((item) => {
      if (filter !== 'all' && item.status !== filter) return false;
      if (!search) return true;
      const student = typeof item.studentId === 'string' ? null : item.studentId;
      if (!student) return false;
      const q = search.toLowerCase();
      return (
        student.firstName.toLowerCase().includes(q) ||
        student.lastName.toLowerCase().includes(q) ||
        (student.qrCodeIdentifier ?? '').toLowerCase().includes(q)
      );
    });
  }, [trip, filter, search]);

  if (loadingActive) return <LoadingSpinner label="Loading today's trips…" />;

  if (trips.length === 0) {
    return (
      <>
        <PageHeader title="Manifest" />
        <EmptyState
          icon={ClipboardList}
          title="No trip today"
          description="You're not assigned to any trips today. Check back later."
        />
      </>
    );
  }

  const isTerminal = trip?.status === 'completed' || trip?.status === 'cancelled';
  const remaining = trip?.attendanceManifest.filter((i) => i.status === 'expected') ?? [];

  const handleUpdate = (studentId: string, status: ManifestStatus) => {
    if (!currentTripId) return;
    updateManifest.mutate([{ studentId, status }]);
  };

  const handleBulkBoard = () => {
    if (!currentTripId || remaining.length === 0) return;
    const updates = remaining.map((i) => ({
      studentId: typeof i.studentId === 'string' ? i.studentId : i.studentId._id,
      status: 'boarded' as const,
    }));
    updateManifest.mutate(updates);
  };

  return (
    <>
      <PageHeader title="Manifest" description="Mark students on and off the bus" />

      {trips.length > 1 && (
        <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
          {trips.map((t) => {
            const route = typeof t.routeId === 'string' ? null : t.routeId;
            const isSelected = t._id === currentTripId;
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
                  {route?.shiftType?.toUpperCase() ?? '—'} · {t.attendanceManifest.length} students
                </div>
              </button>
            );
          })}
        </div>
      )}

      {loadingTrip || !trip ? (
        <LoadingSpinner label="Loading manifest…" />
      ) : (
        <div className="space-y-4 pb-8">
          <TripHeaderCard trip={trip} />

          {isTerminal && (
            <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
              This trip is {trip.status}. The manifest is read-only.
            </div>
          )}

          {!isTerminal && remaining.length > 0 && (
            <Button
              variant="outline"
              className="w-full"
              onClick={handleBulkBoard}
              disabled={updateManifest.isPending}
            >
              Mark all {remaining.length} remaining as boarded
            </Button>
          )}

          <ManifestToolbar
            search={search}
            onSearchChange={setSearch}
            filter={filter}
            onFilterChange={setFilter}
          />

          <div className="space-y-2">
            {filteredItems.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                {search || filter !== 'all'
                  ? 'No students match this filter.'
                  : 'No students on this trip.'}
              </p>
            ) : (
              filteredItems.map((item) => {
                const studentId =
                  typeof item.studentId === 'string' ? item.studentId : item.studentId._id;
                return (
                  <StudentRow
                    key={studentId}
                    item={item}
                    onChange={(status) => handleUpdate(studentId, status)}
                    disabled={isTerminal || updateManifest.isPending}
                  />
                );
              })
            )}
          </div>
        </div>
      )}
    </>
  );
}