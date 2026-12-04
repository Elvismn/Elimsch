import { Ban, CheckCircle2, Loader2, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Trip, TripStatus } from '@/types/domain';

interface ActionDef {
  status: TripStatus;
  label: string;
  variant: 'default' | 'outline';
  icon: typeof Play;
}

const ACTIONS: Record<TripStatus, ActionDef[]> = {
  scheduled: [
    { status: 'in-progress', label: 'Start Trip', variant: 'default', icon: Play },
    { status: 'cancelled', label: 'Cancel', variant: 'outline', icon: Ban },
  ],
  'in-progress': [
    { status: 'completed', label: 'Complete Trip', variant: 'default', icon: CheckCircle2 },
    { status: 'cancelled', label: 'Cancel', variant: 'outline', icon: Ban },
  ],
  completed: [],
  cancelled: [],
};

interface Props {
  trip: Trip;
  onUpdate: (status: TripStatus) => void;
  isUpdating: boolean;
}

export function TripStatusActions({ trip, onUpdate, isUpdating }: Props) {
  const actions = ACTIONS[trip.status] ?? [];

  if (actions.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
        Trip is <span className="font-medium">{trip.status}</span>. No further actions available.
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((action) => {
        const Icon = action.icon;
        return (
          <Button
            key={action.status}
            variant={action.variant}
            onClick={() => {
              if (
                action.status === 'cancelled' &&
                !window.confirm('Cancel this trip? This cannot be undone.')
              ) {
                return;
              }
              onUpdate(action.status);
            }}
            disabled={isUpdating}
            className="flex-1 sm:flex-none"
          >
            {isUpdating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Icon className="h-4 w-4" />
            )}
            {action.label}
          </Button>
        );
      })}
    </div>
  );
}