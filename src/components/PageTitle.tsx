import type { ReactNode } from 'react';

export function PageTitle({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-display text-base leading-relaxed text-parchment-light text-shadow-pixel">
          {title}
        </h1>
        {subtitle && <p className="font-body text-lg text-parchment/60">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}
