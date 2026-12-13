import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface Props {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}

export function SearchInput({ value, onChange, placeholder = 'Search…' }: Props) {
  const [local, setLocal] = useState(value);
  const onChangeRef = useRef(onChange);
  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);

  useEffect(() => { setLocal(value); }, [value]);

  useEffect(() => {
    if (local === value) return;
    const t = setTimeout(() => onChangeRef.current(local), 300);
    return () => clearTimeout(t);
  }, [local, value]);

  return (
    <div className="relative">
      <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        placeholder={placeholder}
        className="pr-9 pl-9"
      />
      {local && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setLocal('')}
          className="absolute top-1/2 right-1 h-7 w-7 -translate-y-1/2"
          aria-label="Clear search"
        >
          <X className="h-3 w-3" />
        </Button>
      )}
    </div>
  );
}