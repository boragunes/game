import { cn } from '@/lib/cn';

interface ToggleProps {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}

export function Toggle({ checked, onChange, label, hint }: ToggleProps) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-md border-2 border-wood-dark bg-black/20 px-3 py-2.5 text-left active:scale-[0.99]"
    >
      <span className="min-w-0">
        <span className="block font-body text-lg text-parchment-light">{label}</span>
        {hint && <span className="block font-body text-sm text-parchment/45">{hint}</span>}
      </span>
      <span
        className={cn(
          'relative h-6 w-11 shrink-0 rounded-full border-2 transition-colors',
          checked ? 'border-success bg-success/40' : 'border-wood-light bg-black/40',
        )}
      >
        <span
          className={cn(
            'absolute top-[2px] h-4 w-4 rounded-full bg-parchment-light transition-all',
            checked ? 'left-[22px]' : 'left-[2px]',
          )}
        />
      </span>
    </button>
  );
}
