import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Panel, Button, Bar } from '@/components/ui';
import { HabitRow } from '@/components/HabitRow';
import { TaskIcon } from '@/components/TaskIcon';
import { PixelIcon } from '@/pixel/PixelIcon';
import { useGame } from '@/store/gameStore';
import { catList } from '@/game/views';
import { questProgress } from '@/game/tasks';
import { CATEGORY_BY_KEY, COLOR_HEX } from '@/config/categories';
import { todayStr, prettyDate } from '@/lib/date';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Burning the midnight oil';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function Home() {
  const state = useGame((s) => s.state);
  const [showTempt, setShowTempt] = useState(false);
  const today = todayStr();

  const cats = useMemo(() => (state ? catList(state) : []), [state]);

  const data = useMemo(() => {
    if (!state) return null;
    const positives = state.habits.filter((h) => !h.archived && !h.isNegative);
    const negatives = state.habits.filter((h) => !h.archived && h.isNegative);
    const activeQuests = state.quests
      .filter((q) => q.status === 'active')
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const completedToday = state.habitLogs.filter((l) => l.date === today && l.status === 'done').length;
    return { positives, negatives, activeQuests, completedToday };
  }, [state, today]);

  if (!state || !data) return null;
  const { positives, negatives, activeQuests, completedToday } = data;
  const allDone = positives.length > 0 && positives.every((h) => state.habitLogs.some((l) => l.habitId === h.id && l.date === today && l.status === 'done'));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-base text-parchment-light text-shadow-pixel">{greeting()},</h1>
        <p className="font-body text-xl text-parchment/70">
          {state.hero.name} · {prettyDate(today)} · {completedToday} done today
        </p>
      </div>

      {allDone && (
        <Panel className="border-success/60 text-center">
          <p className="font-display text-[10px] text-success">All habits cleared!</p>
          <p className="mt-1 font-body text-lg text-parchment/70">
            Spend your energy in <Link to="/world" className="text-gold underline">battle</Link>.
          </p>
        </Panel>
      )}

      {/* Habits grouped by life area */}
      {cats.map((cat) => {
        const rows = positives
          .filter((h) => h.category === cat.key)
          .sort((a, b) => a.sortOrder - b.sortOrder);
        if (rows.length === 0) return null;
        return (
          <section key={cat.key} className="space-y-2">
            <Link
              to={`/category/${cat.key}`}
              className="flex items-center gap-2 px-1 active:opacity-70"
            >
              <TaskIcon icon={cat.displayIcon} size={16} />
              <span className="font-display text-[10px] uppercase" style={{ color: COLOR_HEX[cat.stat] }}>
                {cat.displayName}
              </span>
              <span className="font-ui text-[9px] text-parchment/40">{cat.statName} ›</span>
            </Link>
            <div className="space-y-1.5">
              {rows.map((h) => (
                <HabitRow key={h.id} habit={h} date={today} />
              ))}
            </div>
          </section>
        );
      })}

      {/* Temptations (negative habits) */}
      {negatives.length > 0 && (
        <section className="space-y-2">
          <button
            onClick={() => setShowTempt((v) => !v)}
            className="flex w-full items-center gap-2 px-1 active:opacity-70"
          >
            <PixelIcon name="skull" size={16} />
            <span className="font-display text-[10px] uppercase text-hp">Temptations</span>
            <span className="font-ui text-[9px] text-parchment/40">{showTempt ? 'hide' : 'log a slip ›'}</span>
          </button>
          {showTempt && (
            <div className="space-y-1.5">
              {negatives.map((h) => (
                <HabitRow key={h.id} habit={h} date={today} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Active quests preview */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="font-display text-[10px] uppercase text-parchment/80">Active Quests</span>
          <Link to="/quests" className="font-ui text-[9px] uppercase text-gold">
            view all ›
          </Link>
        </div>
        {activeQuests.length === 0 ? (
          <Panel className="text-center font-body text-lg text-parchment/50">
            No active quests. <Link to="/quests" className="text-gold underline">Start one ›</Link>
          </Panel>
        ) : (
          <div className="space-y-1.5">
            {activeQuests.slice(0, 3).map((q) => {
              const p = questProgress(q);
              const color = COLOR_HEX[CATEGORY_BY_KEY[q.category].stat];
              return (
                <Link
                  key={q.id}
                  to="/quests"
                  className="block rounded-md border-2 border-wood-dark bg-black/20 px-3 py-2 active:scale-[0.99]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1 truncate font-body text-lg text-parchment-light">
                      {q.isBoss && <PixelIcon name="crown" size={13} />}
                      {q.title}
                    </span>
                    <span className="shrink-0 font-ui text-[9px] text-parchment/50">
                      {p.done}/{p.total}
                    </span>
                  </div>
                  <div className="mt-1.5">
                    <Bar value={p.done} max={p.total} color={color} height="h-2" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid grid-cols-2 gap-2 pt-1">
        <Link to="/world">
          <Button full>
            <PixelIcon name="sword" size={14} /> Battle
          </Button>
        </Link>
        <Link to="/rewards">
          <Button variant="gold" full>
            <PixelIcon name="gift" size={14} /> Rewards
          </Button>
        </Link>
      </div>
    </div>
  );
}
