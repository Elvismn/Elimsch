import { Badge } from '@/components/ui/badge';
import type { ManifestStatus, TripStatus } from '@/types/domain';

type Variant = 'default' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline';

const MANIFEST: Record<ManifestStatus, { label: string; variant: Variant }> = {
  expected: { label: 'Expected', variant: 'outline' },
  boarded: { label: 'On Board', variant: 'success' },
  dropped: { label: 'Dropped', variant: 'default' },
  'no-show': { label: 'No-show', variant: 'destructive' },
  excused: { label: 'Excused', variant: 'warning' },
};

const TRIP: Record<TripStatus, { label: string; variant: Variant }> = {
  scheduled: { label: 'Scheduled', variant: 'outline' },
  'in-progress': { label: 'In Progress', variant: 'warning' },
  completed: { label: 'Completed', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'destructive' },
};

export function ManifestStatusBadge({ status }: { status: ManifestStatus }) {
  const s = MANIFEST[status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}

export function TripStatusBadge({ status }: { status: TripStatus }) {
  const s = TRIP[status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}