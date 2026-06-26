import { PixelIcon } from '@/pixel/PixelIcon';
import { ICONS } from '@/pixel/icons';

// Map legacy emoji (and concepts) to pixel-icon keys.
const ALIAS: Record<string, string> = {
  '🏋️': 'dumbbell',
  '👟': 'shoe',
  '🤸': 'dumbbell',
  '🏃': 'shoe',
  '🚴': 'shoe',
  '📖': 'book',
  '📑': 'scroll',
  '🧠': 'target',
  '💻': 'gear',
  '🛠️': 'gear',
  '📥': 'scroll',
  '🧾': 'coin',
  '🛡️': 'shield',
  '🌙': 'moon',
  '😴': 'moon',
  '🧘': 'meditate',
  '💧': 'drop',
  '📱': 'phone',
  '📵': 'phone',
  '🍟': 'apple',
  '🍕': 'apple',
  '🥗': 'apple',
  '🐌': 'clock',
  '🚬': 'skull',
  '✅': 'check',
  '⭐': 'star',
  '🔥': 'flame',
  '🎯': 'target',
  '🎮': 'gift',
  '🎬': 'sparkle',
  '🎧': 'gift',
  '🏖️': 'sparkle',
  '🎁': 'gift',
  '☕': 'drop',
  '💰': 'coin',
  '⚔️': 'sword',
  '🐲': 'crown',
  '👑': 'crown',
};

export function resolveIconKey(icon: string): string {
  if (ICONS[icon]) return icon;
  return ALIAS[icon] ?? 'star';
}

export function TaskIcon({ icon, size = 22, dim }: { icon: string; size?: number; dim?: boolean }) {
  return (
    <span className="inline-flex shrink-0 items-center justify-center" style={{ opacity: dim ? 0.55 : 1 }}>
      <PixelIcon name={resolveIconKey(icon)} size={size} />
    </span>
  );
}
