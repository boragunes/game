import { useState } from 'react';
import type { Habit } from '@/types';
import { useGame } from '@/store/gameStore';
import { logFor, habitStreak, doneThisWeek, abstinenceStreak, daysSinceLastDone } from '@/game/tasks';
import { CATEGORY_BY_KEY, COLOR_HEX } from '@/config/categories';
import { todayStr } from '@/lib/date';
import { cn } from '@/lib/cn';
import { TaskIcon } from '@/components/TaskIcon';
import { PixelIcon } from '@/pixel/PixelIcon';

function Streak({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span className="flex items-center gap-0.5 text-focus">
      <PixelIcon name="flame" size={11} />
      {n}
    </span>
  );
}

export function HabitRow({ habit, date = todayStr() }: { habit: Habit; date?: string }) {
  const state = useGame((s) => s.state);
  const toggle = useGame((s) => s.toggleHabitAction);
  const logMeasured = useGame((s) => s.logMeasuredAction);
  const log = state ? logFor(state, habit.id, date) : undefined;
  const [val, setVal] = useState<string>(log?.value != null ? String(log.value) : '');

  if (!state) return null;
  const color = COLOR_HEX[CATEGORY_BY_KEY[habit.category].stat];

  // --- Abstinence (auto) habit ---
  if (habit.isNegative && habit.auto) {
    const clean = abstinenceStreak(state, habit, date);
    const slipped = !!log;
    return (
      <div className={cn('flex items-center gap-3 rounded-md border-2 px-3 py-2', slipped ? 'border-danger bg-danger/15' : 'border-success/40 bg-success/8')}>
        <TaskIcon icon={habit.icon} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-body text-lg text-parchment-light">{habit.name}</p>
          <p className="flex items-center gap-2 font-ui text-[9px] uppercase">
            {slipped ? (
              <span className="text-hp/80">Slipped today</span>
            ) : (
              <span className="text-success">{clean} day{clean === 1 ? '' : 's'} clean</span>
            )}
            {!slipped && <Streak n={clean} />}
          </p>
        </div>
        <button
          onClick={() => toggle(habit.id, 'done', date)}
          className={cn('rounded-md border-2 px-3 py-2 font-ui text-[10px] uppercase active:scale-95', slipped ? 'border-success bg-wood text-parchment' : 'border-danger text-hp')}
        >
          {slipped ? 'Undo' : 'I slipped'}
        </button>
      </div>
    );
  }

  // --- Measured habit (positive, negative-count, or weigh-in) ---
  if (habit.measured) {
    const logged = !!log;
    const neg = habit.isNegative;
    const decrease = habit.rewardMode === 'decrease';
    const streak = !neg ? habitStreak(state, habit, date) : 0;
    return (
      <div className={cn('rounded-md border-2 px-3 py-2', logged ? (neg ? 'border-danger bg-danger/12' : 'border-success bg-success/12') : 'border-wood-dark bg-black/20')}>
        <div className="flex items-center gap-3">
          <TaskIcon icon={habit.icon} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-body text-lg text-parchment-light">{habit.name}</p>
            <p className="flex items-center gap-2 font-ui text-[9px] uppercase">
              <span style={{ color: neg ? '#d4504e' : color }}>
                {neg ? '−' : '+'}
                {habit.xpPerUnit ?? 5} XP/{habit.unit}
                {decrease ? ' lost' : ''}
              </span>
              {!neg && <Streak n={streak} />}
            </p>
          </div>
          {logged && (
            <span className={cn('font-ui text-[10px] uppercase', neg ? 'text-hp' : 'text-success')}>
              {log?.value} {habit.unit}
            </span>
          )}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <input
            type="number"
            inputMode="decimal"
            value={val}
            onChange={(e) => setVal(e.target.value)}
            placeholder="0"
            className="w-20 rounded-md border-2 border-wood-dark bg-black/40 px-2 py-1.5 text-center font-body text-xl tabular-nums text-parchment-light focus:border-gold focus:outline-none"
            style={{ fontSize: 16 }}
          />
          <span className="font-ui text-[10px] uppercase text-parchment/55">{habit.unit}</span>
          <button
            onClick={() => logMeasured(habit.id, Math.max(0, Number(val) || 0), date)}
            className={cn(
              'ml-auto rounded-md border-2 px-3 py-1.5 font-ui text-[10px] uppercase active:scale-95',
              neg ? 'border-danger bg-danger text-parchment-light' : 'border-[#7a5a17] bg-gold text-ink',
            )}
          >
            {logged ? 'Update' : 'Log'}
          </button>
          {logged && (
            <button onClick={() => { setVal(''); logMeasured(habit.id, 0, date); }} className="font-ui text-[9px] uppercase text-parchment/45">
              clear
            </button>
          )}
        </div>
      </div>
    );
  }

  // --- Plain temptation (non-measured, non-auto) ---
  if (habit.isNegative) {
    const slipped = !!log;
    return (
      <div className={cn('flex items-center gap-3 rounded-md border-2 px-3 py-2', slipped ? 'border-danger bg-danger/15' : 'border-wood-dark bg-black/20')}>
        <TaskIcon icon={habit.icon} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-body text-lg text-parchment-light">{habit.name}</p>
          <p className="font-ui text-[9px] uppercase text-hp/80">−{habit.xp} XP · −{habit.gold}g · −HP</p>
        </div>
        <button
          onClick={() => toggle(habit.id, 'done', date)}
          className={cn('rounded-md border-2 px-3 py-2 font-ui text-[10px] uppercase active:scale-95', slipped ? 'border-danger bg-danger text-parchment-light' : 'border-wood-dark bg-wood text-parchment')}
        >
          {slipped ? 'Undo' : 'Log slip'}
        </button>
      </div>
    );
  }

  // --- Standard positive (daily / weekly / interval) ---
  const done = log?.status === 'done';
  const streak = habitStreak(state, habit, date);
  const weekly = habit.cadence === 'weekly';
  const interval = habit.cadence === 'interval';
  const wk = weekly ? doneThisWeek(state, habit.id, date) : 0;
  const target = habit.weeklyTarget ?? 1;
  const since = daysSinceLastDone(state, habit, date);
  const overdue = interval && !done && (since == null || since >= (habit.everyDays ?? 2));

  return (
    <button
      onClick={() => toggle(habit.id, 'done', date)}
      className={cn(
        'flex w-full items-center gap-3 rounded-md border-2 px-3 py-2 text-left transition-transform active:scale-[0.99]',
        done ? 'border-success bg-success/12' : overdue ? 'border-focus/60 bg-black/20' : 'border-wood-dark bg-black/20',
      )}
    >
      <TaskIcon icon={habit.icon} dim={done} />
      <div className="min-w-0 flex-1">
        <p className={cn('truncate font-body text-lg', done ? 'text-parchment/55 line-through' : 'text-parchment-light')}>
          {habit.name}
        </p>
        <p className="flex items-center gap-2 font-ui text-[9px] uppercase">
          <span style={{ color }}>+{habit.xp} XP</span>
          <span className="text-gold">+{habit.gold}g</span>
          <Streak n={streak} />
          {weekly && <span className={wk >= target ? 'text-success' : 'text-parchment/50'}>{wk}/{target} wk</span>}
          {interval && <span className={overdue ? 'text-focus' : 'text-parchment/50'}>every {habit.everyDays}d{overdue ? ' · due' : ''}</span>}
        </p>
      </div>
      <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 font-ui text-sm', done ? 'border-success bg-success text-ink' : 'border-wood-light text-transparent')}>
        ✓
      </span>
    </button>
  );
}
