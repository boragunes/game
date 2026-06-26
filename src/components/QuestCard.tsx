import type { Quest } from '@/types';
import { Bar } from '@/components/ui';
import { PixelIcon } from '@/pixel/PixelIcon';
import { questProgress } from '@/game/tasks';
import { CATEGORY_BY_KEY, COLOR_HEX } from '@/config/categories';
import { prettyDate } from '@/lib/date';
import { cn } from '@/lib/cn';

export function QuestCard({ quest, onOpen }: { quest: Quest; onOpen: () => void }) {
  const p = questProgress(quest);
  const color = COLOR_HEX[CATEGORY_BY_KEY[quest.category].stat];
  const completed = quest.status === 'completed';

  return (
    <button
      onClick={onOpen}
      className={cn(
        'block w-full rounded-md border-2 border-wood-dark bg-black/20 p-3 text-left active:scale-[0.99]',
        completed && 'opacity-60',
      )}
      style={{ borderLeftColor: color, borderLeftWidth: 4 }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1 truncate font-body text-xl text-parchment-light">
          {quest.isBoss && <PixelIcon name="crown" size={14} />}
          {quest.title}
        </span>
        {completed ? (
          <span className="shrink-0 font-ui text-[9px] uppercase text-success">cleared ✓</span>
        ) : p.allDone ? (
          <span className="shrink-0 animate-pulse-soft font-ui text-[9px] uppercase text-gold">ready!</span>
        ) : (
          <span className="shrink-0 font-ui text-[9px] tabular-nums text-parchment/50">
            {p.done}/{p.total}
          </span>
        )}
      </div>
      <div className="mt-2">
        <Bar value={p.done} max={p.total} color={color} height="h-2" />
      </div>
      <div className="mt-2 flex items-center gap-2">
        <span className="font-ui text-[9px] uppercase text-xp">+{quest.xp} XP</span>
        <span className="font-ui text-[9px] uppercase text-gold">+{quest.gold}g</span>
        {quest.deadline && !completed && (
          <span className="ml-auto font-ui text-[9px] uppercase text-parchment/45">
            Due {prettyDate(quest.deadline)}
          </span>
        )}
      </div>
    </button>
  );
}
