import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

interface PanelProps extends HTMLAttributes<HTMLDivElement> {
  parchment?: boolean;
  pad?: boolean;
}

export function Panel({ parchment, pad = true, className, children, ...rest }: PanelProps) {
  return (
    <div
      className={cn(parchment ? 'rr-panel-parchment' : 'rr-panel', pad && 'p-3', className)}
      {...rest}
    >
      {children}
    </div>
  );
}
