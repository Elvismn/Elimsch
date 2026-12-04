import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { ManifestStatus } from '@/types/domain';

const FILTERS: { value: ManifestStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'expected', label: 'Expected' },
  { value: 'boarded', label: 'On Board' },
  { value: 'dropped', label: 'Dropped' },
  { value: 'no-show', label: 'No-show' },
  { value: 'excused', label: 'Excused' },
];

interface Props {
  search: string;
  onSearchChange: (v: string) => void;
  filter: ManifestStatus | 'all';
  onFilterChange: (v: ManifestStatus | 'all') => void;
}

export function ManifestToolbar({ search, onSearchChange, filter, onFilterChange }: Props) {
  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by name or QR…"
          className="pl-9"
        />
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => onFilterChange(f.value)}
            className={cn(
              'shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
              filter === f.value
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>
    </div>
  );
}