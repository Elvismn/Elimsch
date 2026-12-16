import { ArrowLeft, Copy, GraduationCap, MapPin, Phone } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';

import { buildPath, PATH } from '@/app/routePaths';
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner';
import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { api, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { Parent } from '@/features/admin/parents/api';
import type { Route, Student } from '@/types/domain';

async function getStudent(id: string): Promise<Student> {
  return unwrap<Student>(api.get<ApiResponse<Student>>(`/students/${id}`));
}

function unwrapRef<T>(v: unknown): T | null {
  if (!v || typeof v === 'string') return null;
  return v as T;
}

export function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: student, isLoading } = useQuery({
    queryKey: ['admin', 'students', 'detail', id],
    queryFn: () => getStudent(id!),
    enabled: Boolean(id),
  });

  if (isLoading) return <LoadingSpinner label="Loading student…" />;
  if (!student) {
    return (
      <EmptyState
        icon={GraduationCap}
        title="Student not found"
        description="This student may have been deleted."
        action={<Button onClick={() => navigate(PATH.ADMIN_STUDENTS)}>Back to students</Button>}
      />
    );
  }

  const parent = unwrapRef<Parent>(student.parentId);
  const amRoute = student.amAssignment ? unwrapRef<Route>(student.amAssignment.routeId) : null;
  const pmRoute = student.pmAssignment ? unwrapRef<Route>(student.pmAssignment.routeId) : null;

  const amStop = amRoute && student.amAssignment
    ? amRoute.stops.find((s) => String(s._id) === String(student.amAssignment!.stopId))
    : null;
  const pmStop = pmRoute && student.pmAssignment
    ? pmRoute.stops.find((s) => String(s._id) === String(student.pmAssignment!.stopId))
    : null;

  return (
    <>
      <div className="mb-4">
        <Button variant="ghost" size="sm" onClick={() => navigate(PATH.ADMIN_STUDENTS)}>
          <ArrowLeft className="h-4 w-4" /> Back to students
        </Button>
      </div>

      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">
          {student.firstName} {student.lastName}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {student.gradeOrClass ?? 'No grade set'}
        </p>
      </div>

      <div className="mb-6">
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-base">QR Identifier</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between gap-3">
              <code className="rounded bg-background px-3 py-2 font-mono text-lg font-semibold">
                {student.qrCodeIdentifier}
              </code>
              <Button
                size="icon"
                onClick={async () => {
                  await navigator.clipboard.writeText(student.qrCodeIdentifier);
                  toast.success('QR copied to clipboard');
                }}
                aria-label="Copy QR"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Co-drivers use this code to identify the student during boarding.
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Parent / Guardian</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {parent ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{parent.name}</span>
                  <Link to={buildPath.adminParentDetail(parent._id)}>
                    <Button variant="ghost" size="sm">View parent →</Button>
                  </Link>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="h-3.5 w-3.5" /> {parent.phone}
                </div>
                {parent.email && (
                  <div className="text-muted-foreground">{parent.email}</div>
                )}
                {parent.address && (
                  <div className="text-muted-foreground">{parent.address}</div>
                )}
              </>
            ) : (
              <p className="text-muted-foreground">No parent assigned</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Route Assignments</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Morning (AM)</p>
              {amRoute && amStop ? (
                <>
                  <p className="font-medium">{amRoute.name}</p>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" /> {amStop.stopName}
                  </p>
                </>
              ) : (
                <p className="text-muted-foreground">Not assigned</p>
              )}
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Afternoon (PM)</p>
              {pmRoute && pmStop ? (
                <>
                  <p className="font-medium">{pmRoute.name}</p>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" /> {pmStop.stopName}
                  </p>
                </>
              ) : (
                <p className="text-muted-foreground">Not assigned</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}