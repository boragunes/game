import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { ICON_KEYS } from '@/pixel/icons';
import { PixelIcon } from '@/pixel/PixelIcon';

const base =
  'w-full rounded-md border-2 border-wood-dark bg-black/40 px-3 py-2 font-body text-xl text-parchment-light placeholder:text-parchment/35 focus:border-gold focus:outline-none';

export function Field({ label, hint, children }: { label?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      {label && (
        <span className="font-ui text-[10px] uppercase tracking-wide text-parchment/70">{label}</span>
      )}
      {children}
      {hint && <span className="block font-body text-base text-parchment/45">{hint}</span>}
    </label>
  );
}

export function TextInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(base, className)} {...rest} />;
}

export function NumberInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input type="number" inputMode="numeric" className={cn(base, 'tabular-nums', className)} {...rest} />;
}

export function TextArea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(base, 'min-h-[72px] resize-none', className)} {...rest} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(base, 'appearance-none', className)} {...rest}>
      {children}
    </select>
  );
}

export function IconPicker({ value, onChange }: { value: string; onChange: (e: string) => void }) {
  return (
    <div className="grid grid-cols-8 gap-1 rounded-md border-2 border-wood-dark bg-black/30 p-2">
      {ICON_KEYS.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => onChange(k)}
          className={cn(
            'flex aspect-square items-center justify-center rounded active:scale-90',
            value === k ? 'bg-wood shadow-pixel-sm' : 'hover:bg-white/5',
          )}
        >
          <PixelIcon name={k} size={20} />
        </button>
      ))}
    </div>
  );
}
