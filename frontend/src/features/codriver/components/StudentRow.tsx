import { ChevronDown, User } from 'lucide-react';
import { format } from 'date-fns';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { AttendanceItem, ManifestStatus, Student } from '@/types/domain';
import { ManifestStatusBadge } from './StatusBadge';

const ACTIONS: { value: ManifestStatus; label: string }[] = [
  { value: 'boarded', label: 'Mark Boarded' },
  { value: 'dropped', label: 'Mark Dropped' },
  { value: 'no-show', label: 'Mark No-show' },
  { value: 'excused', label: 'Mark Excused' },
  { value: 'expected', label: 'Reset to Expected' },
];

interface Props {
  item: AttendanceItem;
  onChange: (status: ManifestStatus) => void;
  disabled?: boolean;
}

export function StudentRow({ item, onChange, disabled }: Props) {
  const student = typeof item.studentId === 'string' ? null : (item.studentId as Student);
  const initials = student
    ? `${student.firstName[0] ?? ''}${student.lastName[0] ?? ''}`.toUpperCase()
    : '??';

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
          {initials || <User className="h-4 w-4" />}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            {student ? `${student.firstName} ${student.lastName}` : 'Unknown student'}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {student?.gradeOrClass ?? '—'} · {student?.qrCodeIdentifier ?? '—'}
          </p>
          {item.timestamp && (
            <p className="text-xs text-muted-foreground">
              {format(new Date(item.timestamp), 'h:mm a')}
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <ManifestStatusBadge status={item.status} />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" disabled={disabled} aria-label="Change status">
              <ChevronDown className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {ACTIONS.map((action) => (
              <DropdownMenuItem
                key={action.value}
                disabled={action.value === item.status}
                onClick={() => onChange(action.value)}
              >
                {action.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}