import { createPortal } from 'react-dom';
import { useGame } from '@/store/gameStore';
import { PixelIcon } from '@/pixel/PixelIcon';

export function LevelUpFlash() {
  const celebrate = useGame((s) => s.celebrate);
  if (!celebrate) return null;
  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[70] flex items-center justify-center">
      <div className="animate-pop-in rounded-md border-[3px] border-gold bg-panel/95 px-8 py-6 text-center shadow-pixel">
        <p className="animate-pulse-soft font-display text-xl text-gold text-shadow-pixel">LEVEL UP!</p>
        <p className="mt-3 font-display text-sm text-parchment-light">{celebrate}</p>
        <div className="mt-3 flex justify-center">
          <PixelIcon name="star" size={32} />
        </div>
      </div>
    </div>,
    document.body,
  );
}
