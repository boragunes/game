import { Panel } from '@/components/ui';
import { TaskIcon } from '@/components/TaskIcon';
import { CATEGORIES, CATEGORY_BY_KEY, COLOR_HEX } from '@/config/categories';
import type { RecapData } from '@/game/recap';

export function RecapView({ data }: { data: RecapData }) {
  const maxXp = Math.max(1, ...CATEGORIES.map((c) => Math.abs(data.xpByCat[c.key])));
  const top = data.topCat ? CATEGORY_BY_KEY[data.topCat] : null;
  const quiet = data.quietCat ? CATEGORY_BY_KEY[data.quietCat] : null;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Panel className="flex items-center justify-between">
          <span className="font-ui text-[9px] uppercase text-parchment/55">Net XP</span>
          <span className="font-display text-[12px]" style={{ color: data.totalXp >= 0 ? COLOR_HEX.xp : COLOR_HEX.hp }}>
            {data.totalXp >= 0 ? '+' : ''}{data.totalXp}
          </span>
        </Panel>
        <Panel className="flex items-center justify-between">
          <span className="font-ui text-[9px] uppercase text-parchment/55">Net Gold</span>
          <span className="font-display text-[12px]" style={{ color: data.totalGold >= 0 ? COLOR_HEX.gold : COLOR_HEX.hp }}>
            {data.totalGold >= 0 ? '+' : ''}{data.totalGold}
          </span>
        </Panel>
        <Panel className="flex items-center justify-between">
          <span className="font-ui text-[9px] uppercase text-parchment/55">Tasks done</span>
          <span className="font-display text-[12px] text-success">{data.done}</span>
        </Panel>
        <Panel className="flex items-center justify-between">
          <span className="font-ui text-[9px] uppercase text-parchment/55">Slips</span>
          <span className="font-display text-[12px]" style={{ color: data.slips ? COLOR_HEX.hp : COLOR_HEX.energy }}>
            {data.slips}
          </span>
        </Panel>
      </div>

      {data.clean > 0 && (
        <Panel className="text-center font-body text-base text-success">
          {data.clean} clean-day bonus{data.clean === 1 ? '' : 'es'} earned — stay strong
        </Panel>
      )}

      {data.weightDelta != null && (
        <Panel className="flex items-center justify-between">
          <span className="font-ui text-[9px] uppercase text-parchment/55">Weight change</span>
          <span className="font-display text-[12px]" style={{ color: data.weightDelta <= 0 ? COLOR_HEX.fortune : COLOR_HEX.hp }}>
            {data.weightDelta <= 0 ? '' : '+'}{data.weightDelta.toFixed(1)} kg
          </span>
        </Panel>
      )}

      {/* Per-area XP */}
      <Panel className="space-y-2">
        <p className="font-ui text-[9px] uppercase text-parchment/60">XP by area</p>
        {CATEGORIES.map((c) => {
          const v = data.xpByCat[c.key];
          return (
            <div key={c.key} className="flex items-center gap-2">
              <TaskIcon icon={c.icon} size={14} />
              <span className="w-12 font-ui text-[8px] uppercase text-parchment/55">{c.statName.slice(0, 3)}</span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-sm border-2 border-wood-dark bg-black/40">
                <div className="h-full" style={{ width: `${(Math.max(0, v) / maxXp) * 100}%`, backgroundColor: COLOR_HEX[c.stat] }} />
              </div>
              <span className="w-8 text-right font-ui text-[8px] tabular-nums" style={{ color: COLOR_HEX[c.stat] }}>{v}</span>
            </div>
          );
        })}
      </Panel>

      {/* Highlights */}
      <Panel className="space-y-1.5">
        {top ? (
          <p className="font-body text-base text-parchment/80">
            Strongest area: <span style={{ color: COLOR_HEX[top.stat] }}>{top.name}</span>.
          </p>
        ) : (
          <p className="font-body text-base text-parchment/55">No wins logged in this period yet.</p>
        )}
        {quiet && top && quiet.key !== top.key && (
          <p className="font-body text-base text-parchment/60">
            Give some love to <span style={{ color: COLOR_HEX[quiet.stat] }}>{quiet.name}</span> next.
          </p>
        )}
        {data.slips > 0 && (
          <p className="font-body text-base text-hp/80">You slipped {data.slips} time{data.slips === 1 ? '' : 's'} — reset and go again.</p>
        )}
      </Panel>
    </div>
  );
}
