import { ChevronDown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Vehicle, VehicleStatus } from '@/types/domain';

const STATUSES: {
  value: VehicleStatus;
  label: string;
  variant: 'success' | 'warning' | 'destructive';
}[] = [
  { value: 'active', label: 'Active', variant: 'success' },
  { value: 'maintenance', label: 'Maintenance', variant: 'warning' },
  { value: 'out-of-service', label: 'Out of Service', variant: 'destructive' },
];

interface Props {
  vehicle: Vehicle;
  onUpdate: (status: VehicleStatus) => void;
  isUpdating: boolean;
  disabled?: boolean;
}

export function VehicleStatusCard({ vehicle, onUpdate, isUpdating, disabled }: Props) {
  const current = STATUSES.find((s) => s.value === vehicle.status) ?? STATUSES[0];

  // Defensive: populated vehicle may lack currentOdometer if backend projection is narrow
  const odometer =
    typeof vehicle.currentOdometer === 'number' && Number.isFinite(vehicle.currentOdometer)
      ? vehicle.currentOdometer.toLocaleString()
      : null;

  return (
    <Card>
      <CardContent className="flex items-center justify-between gap-3 pt-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{vehicle.plateNumber}</p>
          <p className="truncate text-xs text-muted-foreground">
            {odometer ? `${odometer} km` : 'Odometer unavailable'}
            {vehicle.makeModel ? ` · ${vehicle.makeModel}` : ''}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Badge variant={current.variant}>{current.label}</Badge>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                disabled={isUpdating || disabled}
                aria-label="Change vehicle status"
              >
                <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {STATUSES.map((s) => (
                <DropdownMenuItem
                  key={s.value}
                  disabled={s.value === vehicle.status}
                  onClick={() => onUpdate(s.value)}
                >
                  {s.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}