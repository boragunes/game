import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { HeroSprite } from '@/components/HeroSprite';
import { PixelIcon } from '@/pixel/PixelIcon';
import { PixelCanvas } from '@/pixel/PixelCanvas';
import { activityFrames } from '@/pixel/activities';
import { tintedPalette } from '@/pixel/palette';
import { useGame } from '@/store/gameStore';
import { useDerived, useLevel } from '@/store/useDerived';
import { CATEGORIES, COLOR_HEX, classTitle } from '@/config/categories';
import type { CategoryKey } from '@/types';

function LeftPanel() {
  const state = useGame((s) => s.state);
  const derived = useDerived();
  if (!state || !derived) return null;
  const maxStat = Math.max(6, ...CATEGORIES.map((c) => derived.stats[c.stat]));
  return (
    <aside className="hidden w-56 shrink-0 flex-col gap-3 xl:flex">
      <div className="rr-panel p-4">
        <p className="font-display text-[10px] uppercase text-gold text-shadow-pixel">
          {state.settings.gameName}
        </p>
        <div className="mt-3 space-y-2">
          {CATEGORIES.map((c) => (
            <div key={c.key} className="flex items-center gap-2">
              <PixelIcon name={c.icon} size={14} />
              <span className="w-12 font-ui text-[8px] uppercase text-parchment/55">
                {c.statName.slice(0, 3)}
              </span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-sm border-2 border-wood-dark bg-black/40">
                <div
                  className="h-full"
                  style={{ width: `${(derived.stats[c.stat] / maxStat) * 100}%`, backgroundColor: COLOR_HEX[c.stat] }}
                />
              </div>
              <span className="w-5 text-right font-ui text-[9px] tabular-nums" style={{ color: COLOR_HEX[c.stat] }}>
                {derived.stats[c.stat]}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="rr-panel flex items-center justify-around p-3">
        <span className="flex items-center gap-1 font-ui text-[11px] text-gold">
          <PixelIcon name="coin" size={14} />
          {state.hero.gold}
        </span>
        <span className="flex items-center gap-1 font-ui text-[11px] text-energy">
          <PixelIcon name="bolt" size={13} />
          {state.hero.energy}/{derived.maxEnergy}
        </span>
      </div>
    </aside>
  );
}

function RightPanel() {
  const state = useGame((s) => s.state);
  const derived = useDerived();
  const level = useLevel();
  const location = useLocation();
  if (!state || !derived) return null;

  const match = location.pathname.match(/^\/category\/(\w+)$/);
  const ck = match?.[1] as CategoryKey | undefined;
  const frames = ck ? activityFrames(ck) : null;

  return (
    <aside className="hidden w-56 shrink-0 flex-col gap-3 lg:flex">
      <div className="rr-panel flex flex-col items-center p-4">
        <div className="flex h-40 w-full items-end justify-center rounded-md border-2 border-wood-dark bg-gradient-to-b from-[#2a2440] to-[#1c150e] p-2">
          {frames ? (
            <PixelCanvas frames={frames} size={120} fps={2} palette={tintedPalette(state.hero.appearance.tint)} />
          ) : (
            <HeroSprite size={120} shadow />
          )}
        </div>
        <p className="mt-3 font-display text-[11px] text-parchment-light text-shadow-pixel">{state.hero.name}</p>
        <p className="font-ui text-[9px] uppercase text-gold">
          Lv {level.level} · {classTitle(derived.stats)}
        </p>
      </div>
      <div className="rr-panel p-3 text-center font-body text-base text-parchment/55">
        Complete real-life tasks to grow your hero.
      </div>
    </aside>
  );
}

/** Wraps the app in a 16:9 "game stage" on desktop; full-bleed on mobile. */
export function Stage({ children }: { children: ReactNode }) {
  return (
    <div className="h-full w-full lg:flex lg:items-center lg:justify-center lg:gap-5 lg:overflow-hidden lg:bg-gradient-to-b lg:from-[#191226] lg:to-[#241810] lg:p-6">
      <LeftPanel />
      <div className="h-full w-full overflow-hidden bg-[#1c150e] lg:h-[92vh] lg:max-h-[860px] lg:w-[440px] lg:rounded-2xl lg:border-[3px] lg:border-wood-dark lg:shadow-pixel">
        {children}
      </div>
      <RightPanel />
    </div>
  );
}
