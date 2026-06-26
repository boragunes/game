import { useNavigate } from 'react-router-dom';
import { Bar } from '@/components/ui';
import { HeroSprite } from '@/components/HeroSprite';
import { PixelIcon } from '@/pixel/PixelIcon';
import { useGame } from '@/store/gameStore';
import { useDerived, useLevel } from '@/store/useDerived';
import { COLOR_HEX, classTitle } from '@/config/categories';

export function Hud() {
  const state = useGame((s) => s.state);
  const derived = useDerived();
  const level = useLevel();
  const navigate = useNavigate();
  if (!state || !derived) return null;

  const { hero } = state;
  const title = classTitle(derived.stats);

  return (
    <header className="sticky top-0 z-30 border-b-[3px] border-wood-dark bg-panel/95 pad-safe-top backdrop-blur">
      <div className="mx-auto flex max-w-xl items-center gap-3 px-3 py-2">
        <button
          onClick={() => navigate('/hero')}
          className="flex items-center gap-2 active:scale-95"
          aria-label="Hero"
        >
          <span
            className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-md border-2 border-wood-dark bg-black/30"
            style={{ boxShadow: `inset 0 0 0 2px ${hero.appearance.tint}55` }}
          >
            <HeroSprite size={38} fps={1.4} />
          </span>
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="truncate font-display text-[11px] text-parchment-light text-shadow-pixel">
              {hero.name}
            </span>
            <span className="shrink-0 font-ui text-[9px] uppercase text-gold">Lv {level.level}</span>
            <span className="truncate font-ui text-[9px] uppercase text-parchment/50">{title}</span>
          </div>
          <div className="mt-1 space-y-1">
            <Bar value={hero.hp} max={derived.maxHp} color={COLOR_HEX.hp} height="h-2.5" />
            <Bar value={level.into} max={level.need} color={COLOR_HEX.xp} height="h-1.5" />
          </div>
        </div>

        <div className="flex flex-col items-end gap-1">
          <span className="flex items-center gap-1 font-ui text-[11px] tabular-nums text-gold">
            <PixelIcon name="coin" size={13} />
            {hero.gold.toLocaleString()}
          </span>
          <span className="flex items-center gap-1 font-ui text-[10px] tabular-nums text-energy">
            <PixelIcon name="bolt" size={12} />
            {hero.energy}/{derived.maxEnergy}
          </span>
        </div>
      </div>
    </header>
  );
}
