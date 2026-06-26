import { cn } from '@/lib/cn';

interface BarProps {
  value: number;
  max: number;
  color: string;
  className?: string;
  height?: string;
  /** Subtle striped sheen on the fill. */
  glossy?: boolean;
}

export function Bar({ value, max, color, className, height = 'h-3', glossy = true }: BarProps) {
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <div
      className={cn(
        'relative w-full overflow-hidden rounded-sm border-2 border-wood-dark bg-black/50',
        height,
        className,
      )}
    >
      <div
        className="h-full transition-[width] duration-300 ease-out"
        style={{
          width: `${pct * 100}%`,
          backgroundColor: color,
          backgroundImage: glossy
            ? 'linear-gradient(180deg, rgba(255,255,255,0.35), rgba(0,0,0,0.18))'
            : undefined,
        }}
      />
    </div>
  );
}

interface StatBarProps extends BarProps {
  label?: string;
  icon?: string;
  showValue?: boolean;
}

export function StatBar({ label, icon, showValue = true, value, max, ...rest }: StatBarProps) {
  return (
    <div className="flex items-center gap-2">
      {icon && <span className="w-4 text-center text-sm leading-none">{icon}</span>}
      <div className="relative flex-1">
        <Bar value={value} max={max} {...rest} height={rest.height ?? 'h-4'} />
      </div>
      {showValue && (
        <span className="min-w-[3.5rem] text-right font-ui text-[10px] tabular-nums text-parchment/80">
          {Math.round(value)}/{Math.round(max)}
        </span>
      )}
      {label && !showValue && (
        <span className="font-ui text-[10px] uppercase text-parchment/70">{label}</span>
      )}
    </div>
  );
}
