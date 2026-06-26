import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface SegmentedProps<T extends string> {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
  className?: string;
}

export function Segmented<T extends string>({ value, onChange, options, className }: SegmentedProps<T>) {
  return (
    <div className={cn('flex gap-1 rounded-md border-2 border-wood-dark bg-black/30 p-1', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'flex-1 rounded px-2 py-1.5 font-ui text-[10px] uppercase tracking-wide transition-colors',
            value === o.value
              ? 'bg-wood text-parchment-light shadow-pixel-sm'
              : 'text-parchment/55 active:text-parchment',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
