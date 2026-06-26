import { cn } from '@/lib/cn';

interface SpriteProps {
  emoji: string;
  size?: number;
  className?: string;
  animate?: 'bob' | 'shake' | 'pulse' | 'none';
  flip?: boolean;
}

const ANIM: Record<string, string> = {
  bob: 'animate-bob',
  shake: 'animate-shake',
  pulse: 'animate-pulse-soft',
  none: '',
};

/**
 * Renders a character/icon. Emoji are placeholders; the polish pass swaps in
 * curated CC0 image sprites here without touching callers.
 */
export function Sprite({ emoji, size = 56, className, animate = 'none', flip }: SpriteProps) {
  return (
    <span
      className={cn('inline-flex select-none items-center justify-center leading-none', ANIM[animate], className)}
      style={{
        fontSize: size,
        lineHeight: 1,
        transform: flip ? 'scaleX(-1)' : undefined,
        filter: 'drop-shadow(2px 3px 0 rgba(0,0,0,0.45))',
      }}
    >
      {emoji}
    </span>
  );
}
