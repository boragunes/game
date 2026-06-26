import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { sfx, initAudio } from '@/lib/sfx';

type Variant = 'default' | 'gold' | 'danger' | 'ghost';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  full?: boolean;
}

const VARIANT: Record<Variant, string> = {
  default: 'rr-btn',
  gold: 'rr-btn-gold',
  danger: 'rr-btn-danger',
  ghost: 'rr-btn-ghost',
};

export function Button({ variant = 'default', full, className, onPointerDown, disabled, children, ...rest }: ButtonProps) {
  return (
    <button
      disabled={disabled}
      onPointerDown={(e) => {
        if (!disabled) {
          initAudio();
          sfx('tap');
        }
        onPointerDown?.(e);
      }}
      className={cn(
        VARIANT[variant],
        full && 'w-full',
        'disabled:cursor-not-allowed disabled:opacity-40 disabled:active:translate-y-0 disabled:active:shadow-pixel',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
