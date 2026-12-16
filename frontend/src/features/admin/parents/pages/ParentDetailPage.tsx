import { ArrowLeft, Phone, User as UserIcon } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';

import { buildPath, PATH } from '@/app/routePaths';
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner';
import { EmptyState } from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { api, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { Parent } from '../api';

async function getParent(id: string): Promise<Parent> {
  return unwrap<Parent>(api.get<ApiResponse<Parent>>(`/parents/${id}`));
}

export function ParentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: parent, isLoading } = useQuery({
    queryKey: ['admin', 'parents', 'detail', id],
    queryFn: () => getParent(id!),
    enabled: Boolean(id),
  });

  if (isLoading) return <LoadingSpinner label="Loading parent…" />;
  if (!parent) {
    return (
      <EmptyState
        icon={UserIcon}
        title="Parent not found"
        description="This parent may have been deleted."
        action={<Button onClick={() => navigate(PATH.ADMIN_PARENTS)}>Back to parents</Button>}
      />
    );
  }

  const children = parent.children ?? [];

  return (
    <>
      <div className="mb-4">
        <Button variant="ghost" size="sm" onClick={() => navigate(PATH.ADMIN_PARENTS)}>
          <ArrowLeft className="h-4 w-4" /> Back to parents
        </Button>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{parent.name}</h1>
        <Badge variant="outline">{parent.relationship}</Badge>
        <Badge variant={parent.isActive ? 'success' : 'destructive'}>
          {parent.isActive ? 'Active' : 'Inactive'}
        </Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Contact</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-muted-foreground" />
              {parent.phone}
            </div>
            {parent.email && (
              <div className="text-muted-foreground">{parent.email}</div>
            )}
            {parent.address && (
              <div className="text-muted-foreground">{parent.address}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Children ({children.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {children.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">
                No students linked to this parent.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {children.map((child) => (
                  <Link
                    key={child._id}
                    to={buildPath.adminStudentDetail(child._id)}
                    className="flex items-center justify-between gap-2 px-4 py-3 text-sm transition-colors hover:bg-muted/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {child.firstName} {child.lastName}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {child.gradeOrClass ?? '—'} · {child.qrCodeIdentifier}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-primary">View →</span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}