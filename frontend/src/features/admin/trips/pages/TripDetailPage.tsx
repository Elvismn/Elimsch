import { useState } from 'react';
import { format } from 'date-fns';
import { ArrowLeft, Ban, CheckCircle2, Loader2, Play, Users } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';

import { PATH } from '@/app/routePaths';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner';
import { EmptyState } from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type {
  ManifestStatus, Route, Student, TripStatus, User, Vehicle,
} from '@/types/domain';

import { useTrip, useUpdateTripStatus } from '../hooks';

const TRIP_VARIANT: Record<TripStatus, 'outline' | 'warning' | 'success' | 'destructive'> = {
  scheduled: 'outline',
  'in-progress': 'warning',
  completed: 'success',
  cancelled: 'destructive',
};

const MANIFEST_VARIANT: Record<ManifestStatus, 'outline' | 'success' | 'default' | 'destructive' | 'warning'> = {
  expected: 'outline',
  boarded: 'success',
  dropped: 'default',
  'no-show': 'destructive',
  excused: 'warning',
};

const MANIFEST_LABEL: Record<ManifestStatus, string> = {
  expected: 'Expected',
  boarded: 'Boarded',
  dropped: 'Dropped',
  'no-show': 'No-show',
  excused: 'Excused',
};

function unwrapRef<T>(v: string | T | null | undefined): T | null {
  return !v || typeof v === 'string' ? null : v;
}

export function TripDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: trip, isLoading } = useTrip(id ?? null);
  const updateStatus = useUpdateTripStatus();
  const [confirmCancel, setConfirmCancel] = useState(false);

  if (isLoading) return <LoadingSpinner label="Loading trip…" />;
  if (!trip) {
    return (
      <EmptyState
        icon={Users}
        title="Trip not found"
        description="This trip may have been deleted or the ID is incorrect."
        action={<Button onClick={() => navigate(PATH.ADMIN_TRIPS)}>Back to trips</Button>}
      />
    );
  }

  const route = unwrapRef<Route>(trip.routeId);
  const vehicle = unwrapRef<Vehicle>(trip.vehicleId);
  const driver = unwrapRef<User>(trip.driverId);
  const coDriver = trip.coDriverId ? unwrapRef<User>(trip.coDriverId) : null;

  const canStart = trip.status === 'scheduled';
  const canComplete = trip.status === 'in-progress';
  const canCancel = trip.status === 'scheduled' || trip.status === 'in-progress';
  const isTerminal = trip.status === 'completed' || trip.status === 'cancelled';

  return (
    <>
      <div className="mb-4">
        <Button variant="ghost" size="sm" onClick={() => navigate(PATH.ADMIN_TRIPS)}>
          <ArrowLeft className="h-4 w-4" /> Back to trips
        </Button>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {route?.name ?? 'Trip'}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {format(new Date(trip.date), 'EEEE, MMM d, yyyy')}
          </p>
        </div>
        <Badge variant={TRIP_VARIANT[trip.status]}>{trip.status}</Badge>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        {canStart && (
          <Button
            onClick={() => updateStatus.mutate({ id: trip._id, status: 'in-progress' })}
            disabled={updateStatus.isPending}
          >
            {updateStatus.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            Start Trip
          </Button>
        )}
        {canComplete && (
          <Button
            onClick={() => updateStatus.mutate({ id: trip._id, status: 'completed' })}
            disabled={updateStatus.isPending}
          >
            {updateStatus.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            Complete Trip
          </Button>
        )}
        {canCancel && (
          <Button
            variant="outline"
            onClick={() => setConfirmCancel(true)}
            disabled={updateStatus.isPending}
          >
            <Ban className="h-4 w-4" /> Cancel Trip
          </Button>
        )}
        {isTerminal && (
          <p className="text-sm text-muted-foreground">
            This trip is <span className="font-medium">{trip.status}</span>. No further status changes available.
          </p>
        )}
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Vehicle</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            {vehicle ? (
              <>
                <p className="font-medium">{vehicle.plateNumber}</p>
                <p className="text-muted-foreground">{vehicle.makeModel}</p>
                <p className="text-muted-foreground">Capacity: {vehicle.capacity}</p>
              </>
            ) : (
              <p className="text-muted-foreground">—</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Crew</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Driver</p>
              <p className="font-medium">{driver?.name ?? '—'}</p>
              {driver?.phone && <p className="text-muted-foreground">{driver.phone}</p>}
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Co-driver</p>
              <p className="font-medium">{coDriver?.name ?? '—'}</p>
              {coDriver?.phone && <p className="text-muted-foreground">{coDriver.phone}</p>}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Manifest ({trip.attendanceManifest.length} students)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {trip.attendanceManifest.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">
              No students assigned to this route on this shift.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 text-left">Student</th>
                    <th className="px-4 py-3 text-left">Grade</th>
                    <th className="px-4 py-3 text-left">QR</th>
                    <th className="px-4 py-3 text-left">Status</th>
                    <th className="px-4 py-3 text-left">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {trip.attendanceManifest.map((item) => {
                    const student = unwrapRef<Student>(item.studentId);
                    const studentId = typeof item.studentId === 'string' ? item.studentId : item.studentId._id;
                    return (
                      <tr key={studentId} className="border-b border-border last:border-0">
                        <td className="px-4 py-3 font-medium">
                          {student ? `${student.firstName} ${student.lastName}` : '—'}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{student?.gradeOrClass ?? '—'}</td>
                        <td className="px-4 py-3">
                          {student?.qrCodeIdentifier ? (
                            <code className="rounded bg-muted px-1.5 py-0.5 text-[11px]">
                              {student.qrCodeIdentifier}
                            </code>
                          ) : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={MANIFEST_VARIANT[item.status]}>{MANIFEST_LABEL[item.status]}</Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {item.timestamp ? format(new Date(item.timestamp), 'h:mm a') : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title="Cancel this trip?"
        description="This cannot be undone. Students will not be marked as boarded."
        confirmLabel="Cancel Trip"
        variant="destructive"
        onConfirm={() => {
          updateStatus.mutate(
            { id: trip._id, status: 'cancelled' },
            { onSuccess: () => setConfirmCancel(false) },
          );
        }}
        isLoading={updateStatus.isPending}
      />
    </>
  );
}