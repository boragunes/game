import { useMemo, useState } from 'react';
import { PageTitle } from '@/components/PageTitle';
import { Panel, Segmented } from '@/components/ui';
import { RecapView } from '@/components/RecapView';
import { computeRecap, dayRange, weekRange, monthRange } from '@/game/recap';
import { useGame } from '@/store/gameStore';
import { useLevel } from '@/store/useDerived';
import { catList } from '@/game/views';
import { CATEGORIES, COLOR_HEX } from '@/config/categories';
import { lastNDays, weekdayShort } from '@/lib/date';
import { BALANCE } from '@/config/balance';

const REASON_LABEL: { prefix: string; label: string }[] = [
  { prefix: 'habit', label: 'Habit' },
  { prefix: 'slip', label: 'Slip' },
  { prefix: 'quest', label: 'Quest' },
  { prefix: 'undo-quest', label: 'Undo' },
  { prefix: 'undo', label: 'Undo' },
  { prefix: 'battle', label: 'Battle' },
  { prefix: 'shop', label: 'Shop' },
  { prefix: 'skill', label: 'Skill' },
  { prefix: 'reward', label: 'Reward' },
  { prefix: 'savings', label: 'Savings' },
];

function labelFor(reason: string): string {
  const key = reason.split(':')[0];
  return REASON_LABEL.find((r) => r.prefix === key)?.label ?? 'Event';
}

export default function Stats() {
  const state = useGame((s) => s.state);
  const level = useLevel();
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('day');

  const recap = useMemo(() => {
    if (!state) return null;
    const [from, to] = period === 'day' ? dayRange() : period === 'week' ? weekRange() : monthRange();
    return computeRecap(state, from, to);
  }, [state, period]);

  const data = useMemo(() => {
    if (!state) return null;
    const days = lastNDays(14);
    const xpByDay = new Map<string, number>(days.map((d) => [d, 0]));
    for (const e of state.ledger) {
      if (e.kind === 'xp' && e.amount > 0 && xpByDay.has(e.date)) {
        xpByDay.set(e.date, (xpByDay.get(e.date) ?? 0) + e.amount);
      }
    }
    const series = days.map((d) => ({ date: d, xp: xpByDay.get(d) ?? 0 }));
    const maxXp = Math.max(1, ...series.map((s) => s.xp));

    const habitsLogged = state.habitLogs.filter((l) => l.status === 'done').length;
    const questsCleared = state.quests.filter((q) => q.status === 'completed').length;
    const recent = [...state.ledger].slice(-14).reverse();

    return { series, maxXp, habitsLogged, questsCleared, recent };
  }, [state]);

  if (!state || !data) return null;
  const cats = catList(state);
  const maxStatXp = Math.max(1, ...CATEGORIES.map((c) => state.statXp[c.key]));

  return (
    <div className="space-y-5">
      <PageTitle title="Chronicle" subtitle="What went well — and what didn't" />

      <Segmented
        value={period}
        onChange={setPeriod}
        options={[
          { value: 'day', label: 'Today' },
          { value: 'week', label: '7 days' },
          { value: 'month', label: '30 days' },
        ]}
      />
      {recap && <RecapView data={recap} />}

      <p className="px-1 pt-1 font-display text-[10px] uppercase text-parchment/80">Lifetime</p>
      {/* Lifetime stats */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { label: 'Level', value: level.level, color: COLOR_HEX.gold },
          { label: 'Total XP', value: state.hero.xp.toLocaleString(), color: COLOR_HEX.xp },
          { label: 'Habits Logged', value: data.habitsLogged, color: COLOR_HEX.energy },
          { label: 'Quests Cleared', value: data.questsCleared, color: COLOR_HEX.str },
          { label: 'Stages Cleared', value: state.world.clearedStages.length, color: COLOR_HEX.spirit },
          { label: 'Skills Learned', value: state.unlockedSkills.length, color: COLOR_HEX.int },
        ].map((s) => (
          <Panel key={s.label} className="flex items-center justify-between">
            <span className="font-ui text-[9px] uppercase text-parchment/55">{s.label}</span>
            <span className="font-display text-[13px] tabular-nums" style={{ color: s.color }}>
              {s.value}
            </span>
          </Panel>
        ))}
      </div>

      {/* XP last 14 days */}
      <div>
        <p className="mb-2 px-1 font-display text-[10px] uppercase text-parchment/80">XP · Last 14 Days</p>
        <Panel>
          <div className="flex h-28 items-end justify-between gap-[3px]">
            {data.series.map((d) => (
              <div key={d.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <div
                  className="w-full rounded-sm transition-[height] duration-500"
                  style={{
                    height: `${Math.max(3, (d.xp / data.maxXp) * 100)}%`,
                    backgroundColor: d.xp > 0 ? COLOR_HEX.xp : '#3a2e20',
                  }}
                  title={`${d.xp} XP`}
                />
              </div>
            ))}
          </div>
          <div className="mt-1 flex justify-between">
            {data.series.map((d, i) => (
              <span key={d.date} className="flex-1 text-center font-ui text-[7px] text-parchment/35">
                {i % 2 === 0 ? weekdayShort(d.date)[0] : ''}
              </span>
            ))}
          </div>
        </Panel>
      </div>

      {/* Attribute distribution */}
      <div>
        <p className="mb-2 px-1 font-display text-[10px] uppercase text-parchment/80">Attribute Growth</p>
        <Panel className="space-y-2">
          {cats.map((c) => {
            const xp = state.statXp[c.key];
            return (
              <div key={c.key} className="flex items-center gap-2">
                <span className="w-16 shrink-0 font-ui text-[9px] uppercase" style={{ color: COLOR_HEX[c.stat] }}>
                  {c.statName.slice(0, 6)}
                </span>
                <div className="h-3 flex-1 overflow-hidden rounded-sm border-2 border-wood-dark bg-black/40">
                  <div
                    className="h-full transition-[width] duration-500"
                    style={{ width: `${(xp / maxStatXp) * 100}%`, backgroundColor: COLOR_HEX[c.stat] }}
                  />
                </div>
                <span className="w-12 text-right font-ui text-[8px] tabular-nums text-parchment/50">
                  {Math.floor(BALANCE.statGrowth(xp))}
                </span>
              </div>
            );
          })}
        </Panel>
      </div>

      {/* Recent activity */}
      <div>
        <p className="mb-2 px-1 font-display text-[10px] uppercase text-parchment/80">Recent Activity</p>
        <Panel className="space-y-1">
          {data.recent.length === 0 && (
            <p className="text-center font-body text-base text-parchment/45">No activity yet.</p>
          )}
          {data.recent.map((e) => (
            <div key={e.id} className="flex items-center justify-between gap-2 font-ui text-[9px]">
              <span className="text-parchment/55">{labelFor(e.reason)}</span>
              <span
                className={
                  e.kind === 'gold'
                    ? e.amount >= 0
                      ? 'text-gold'
                      : 'text-hp'
                    : e.kind === 'xp'
                      ? e.amount >= 0
                        ? 'text-xp'
                        : 'text-hp'
                      : 'text-parchment/50'
                }
              >
                {e.amount >= 0 ? '+' : ''}
                {e.amount} {e.kind === 'gold' ? 'g' : e.kind.toUpperCase()}
              </span>
            </div>
          ))}
        </Panel>
      </div>
    </div>
  );
}
