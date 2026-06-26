import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/cn';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  placement?: 'bottom' | 'center';
}

export function Sheet({ open, onClose, title, children, footer, placement = 'bottom' }: SheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 z-50 flex',
        placement === 'bottom' ? 'flex-col justify-end' : 'items-center justify-center p-4',
      )}
    >
      <div className="absolute inset-0 bg-black/65 backdrop-blur-[1px]" onClick={onClose} />
      <div
        className={cn(
          'relative rr-panel flex max-h-[88vh] w-full flex-col overflow-hidden animate-pop-in',
          placement === 'bottom' ? 'rounded-b-none pad-safe-bottom' : 'max-w-md',
        )}
      >
        {title && (
          <div className="flex items-center justify-between border-b-2 border-wood-dark px-4 py-3">
            <h2 className="font-display text-xs uppercase tracking-wide text-parchment-light text-shadow-pixel">
              {title}
            </h2>
            <button
              onClick={onClose}
              className="font-ui text-lg leading-none text-parchment/70 active:scale-90"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
        {footer && (
          <div className="border-t-2 border-wood-dark bg-black/20 p-3 pad-safe-bottom">{footer}</div>
        )}
      </div>
    </div>,
    document.body,
  );
}
