import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

interface ChipProps extends HTMLAttributes<HTMLSpanElement> {
  color?: string;
}

export function Chip({ color, className, style, children, ...rest }: ChipProps) {
  return (
    <span
      className={cn('rr-chip', className)}
      style={{ borderColor: color, color: color, ...style }}
      {...rest}
    >
      {children}
    </span>
  );
}
