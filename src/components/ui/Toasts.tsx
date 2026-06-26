import { createPortal } from 'react-dom';
import { cn } from '@/lib/cn';
import { useGame } from '@/store/gameStore';

const TONE: Record<string, string> = {
  good: 'border-success text-success',
  bad: 'border-danger text-hp',
  info: 'border-wood-light text-parchment',
};

export function Toasts() {
  const toasts = useGame((s) => s.toasts);
  const dismiss = useGame((s) => s.dismissToast);

  return createPortal(
    <div className="pointer-events-none fixed left-1/2 top-2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2 pad-safe-top">
      {toasts.map((t) => (
        <button
          key={t.id}
          onClick={() => dismiss(t.id)}
          className={cn(
            'rr-panel pointer-events-auto animate-pop-in whitespace-nowrap px-3 py-2 font-ui text-[11px] shadow-pixel',
            TONE[t.tone],
          )}
        >
          {t.text}
        </button>
      ))}
    </div>,
    document.body,
  );
}
