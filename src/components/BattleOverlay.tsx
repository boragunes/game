import { useMemo, useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Bar, Button } from '@/components/ui';
import { HeroSprite } from '@/components/HeroSprite';
import { EnemySprite } from '@/components/EnemySprite';
import { PixelIcon } from '@/pixel/PixelIcon';
import { useGame } from '@/store/gameStore';
import { unlockedAbilities } from '@/game/stats';
import { BASIC_ATTACK } from '@/config/abilities';
import { ITEMS } from '@/config/items';
import { COLOR_HEX } from '@/config/categories';
import { RARITY_COLOR } from '@/config/items';
import { itemIconKey, abilityIconKey } from '@/lib/iconKeys';
import type { Combatant, FloatingNumber } from '@/game/combat';
import { sfx } from '@/lib/sfx';
import { cn } from '@/lib/cn';

const EFFECT_ICON: Record<string, string> = {
  poison: 'PSN',
  stun: 'STUN',
  defense_up: 'DEF+',
  attack_up: 'ATK+',
  defense_down: 'DEF-',
  regen: 'REG',
  lifesteal: 'LIF',
};

function Floats({ floats, target, round }: { floats: FloatingNumber[]; target: 'hero' | 'enemy'; round: number }) {
  const mine = floats.filter((f) => f.target === target);
  return (
    <div className="pointer-events-none absolute inset-0">
      {mine.map((f, i) => (
        <span
          key={`${round}-${target}-${i}`}
          className="absolute left-1/2 top-1/3 animate-float-up font-display text-lg text-stroke"
          style={{
            transform: `translateX(${-50 + (i - mine.length / 2) * 36}px)`,
            color: f.kind === 'heal' ? COLOR_HEX.energy : f.kind === 'crit' ? COLOR_HEX.gold : '#ff7a6b',
          }}
        >
          {f.kind === 'heal' ? '+' : '−'}
          {f.amount}
          {f.kind === 'crit' ? '!' : ''}
        </span>
      ))}
    </div>
  );
}

function EffectChips({ c }: { c: Combatant }) {
  if (c.effects.length === 0) return null;
  return (
    <div className="mt-1 flex flex-wrap justify-center gap-1">
      {c.effects.map((e, i) => (
        <span key={i} className="rounded bg-black/40 px-1 font-ui text-[8px]" title={e.type}>
          {EFFECT_ICON[e.type] ?? '✦'}
          {e.turns}
        </span>
      ))}
    </div>
  );
}

function SummaryView() {
  const summary = useGame((s) => s.runSummary);
  const close = useGame((s) => s.battleClose);
  if (!summary) return null;
  const win = summary.victory;
  return createPortal(
    <div className="fixed inset-0 z-[55] flex items-center justify-center bg-black/80 p-6">
      <div className="rr-panel w-full max-w-sm animate-pop-in p-6 text-center">
        <p className={cn('font-display text-lg text-shadow-pixel', win ? 'text-gold' : 'text-hp')}>
          {win ? 'VICTORY!' : 'DEFEAT'}
        </p>
        <div className="my-4 flex justify-center">
          <PixelIcon name={win ? 'crown' : 'skull'} size={56} />
        </div>
        <div className="space-y-1 font-ui text-xs">
          <p className="text-xp">+{summary.xp} XP</p>
          <p className="text-gold">+{summary.gold} Gold</p>
        </div>
        {summary.loot.length > 0 && (
          <div className="mt-3">
            <p className="font-ui text-[9px] uppercase text-parchment/60">Loot</p>
            <div className="mt-1 flex flex-wrap justify-center gap-2">
              {summary.loot.map((id, i) => {
                const item = ITEMS[id];
                return (
                  <span
                    key={i}
                    className="flex items-center gap-1 rounded border-2 border-wood-dark bg-black/30 px-2 py-1 font-ui text-[9px]"
                    style={{ color: item ? RARITY_COLOR[item.rarity] : undefined }}
                  >
                    {item && <PixelIcon name={itemIconKey(item)} size={14} />} {item?.name}
                  </span>
                );
              })}
            </div>
          </div>
        )}
        {!win && (
          <p className="mt-3 font-body text-base text-parchment/60">
            You retreat to recover. Rest, complete tasks, and try again.
          </p>
        )}
        <Button variant="gold" full className="mt-5" onClick={close}>
          Continue
        </Button>
      </div>
    </div>,
    document.body,
  );
}

export function BattleOverlay() {
  const battle = useGame((s) => s.battle);
  const runSummary = useGame((s) => s.runSummary);
  const queueLen = useGame((s) => s.battleQueue.length);
  const state = useGame((s) => s.state);
  const ability = useGame((s) => s.battleAbility);
  const useItem = useGame((s) => s.battleItem);
  const flee = useGame((s) => s.battleFlee);
  const advance = useGame((s) => s.battleAdvance);
  const finalize = useGame((s) => s.battleFinalize);
  const [showItems, setShowItems] = useState(false);
  const [autoSpeed, setAutoSpeed] = useState(1);

  const abilities = useMemo(() => (state ? unlockedAbilities(state) : []), [state]);
  const manualAbilities = useMemo(() => abilities.filter((a) => a.id !== 'basic_attack'), [abilities]);
  const logRef = useRef<HTMLDivElement>(null);

  // Idle auto-battler: hero auto-attacks on a timer; tapping abilities is an optional boost.
  useEffect(() => {
    if (battle?.status !== 'active' || autoSpeed <= 0) return;
    const id = setInterval(() => ability(BASIC_ATTACK), 1200 / autoSpeed);
    return () => clearInterval(id);
  }, [battle?.status, autoSpeed, ability]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [battle?.log.length]);

  // Combat SFX on each resolved action.
  useEffect(() => {
    const fl = battle?.floats ?? [];
    if (fl.some((f) => f.kind === 'crit')) sfx('crit');
    else if (fl.some((f) => f.kind === 'damage')) sfx('hit');
    if (fl.some((f) => f.kind === 'heal')) sfx('heal');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battle?.round]);

  useEffect(() => {
    if (battle?.status === 'won') sfx('victory');
    else if (battle?.status === 'lost') sfx('defeat');
  }, [battle?.status]);

  if (runSummary) return <SummaryView />;
  if (!battle || !state) return null;

  const enemyDmg = battle.floats.some((f) => f.target === 'enemy' && f.kind !== 'heal');
  const heroDmg = battle.floats.some((f) => f.target === 'hero' && f.kind !== 'heal');
  const active = battle.status === 'active';

  const battleItems = Object.entries(battle.consumables)
    .filter(([id, qty]) => qty > 0 && (ITEMS[id]?.consumable?.effect === 'heal' || ITEMS[id]?.consumable?.effect === 'restore_mp'))
    .map(([id, qty]) => ({ id, qty, def: ITEMS[id] }));

  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-[#241c2e] via-[#1c150e] to-[#2a1810] pad-safe-top pad-safe-bottom">
      <div className="mx-auto flex h-full w-full max-w-xl flex-col p-4">
        {/* Enemy */}
        <div className="relative flex flex-col items-center pt-2">
          <div className="w-full max-w-xs">
            <div className="flex items-center justify-between font-ui text-[10px]">
              <span className="text-parchment-light">{battle.enemy.name}</span>
              <span className="tabular-nums text-parchment/60">
                {Math.max(0, Math.round(battle.enemy.hp))}/{battle.enemy.maxHp}
              </span>
            </div>
            <Bar value={battle.enemy.hp} max={battle.enemy.maxHp} color={COLOR_HEX.hp} height="h-3" className="mt-1" />
            <EffectChips c={battle.enemy} />
          </div>
          <div className="relative mt-2">
            <Floats floats={battle.floats} target="enemy" round={battle.round} />
            <div key={`e${battle.round}`} className={cn(enemyDmg && 'animate-shake')}>
              <EnemySprite enemyId={battle.enemyDef.id} size={96} playing={active} />
            </div>
          </div>
          {battle.enemyDef.isBoss && (
            <span className="mt-1 rounded bg-hp/20 px-2 font-ui text-[8px] uppercase text-hp">Boss</span>
          )}
          {queueLen > 0 && active && (
            <span className="mt-1 font-ui text-[8px] uppercase text-parchment/40">{queueLen} foe(s) remain</span>
          )}
        </div>

        {/* Log */}
        <div
          ref={logRef}
          className="my-3 h-20 overflow-y-auto rounded-md border-2 border-wood-dark bg-black/40 p-2 no-scrollbar"
        >
          {battle.log.slice(-12).map((l) => (
            <p
              key={l.id}
              className={cn(
                'font-body text-base leading-tight',
                l.kind === 'crit' && 'text-gold',
                l.kind === 'heal' && 'text-energy',
                l.kind === 'enemy' && 'text-hp/90',
                l.kind === 'hero' && 'text-parchment-light',
                l.kind === 'victory' && 'text-gold',
                l.kind === 'defeat' && 'text-hp',
                (l.kind === 'info') && 'text-parchment/50',
              )}
            >
              {l.text}
            </p>
          ))}
        </div>

        {/* Hero */}
        <div className="relative flex items-end gap-3">
          <div className="relative shrink-0">
            <Floats floats={battle.floats} target="hero" round={battle.round} />
            <div key={`h${battle.round}`} className={cn(heroDmg && 'animate-shake')}>
              <HeroSprite size={68} flip />
            </div>
          </div>
          <div className="min-w-0 flex-1 pb-1">
            <p className="font-ui text-[10px] text-parchment-light">{state.hero.name}</p>
            <div className="mt-1 flex items-center gap-1">
              <span className="w-5 font-ui text-[8px] text-hp">HP</span>
              <Bar value={battle.hero.hp} max={battle.hero.maxHp} color={COLOR_HEX.hp} height="h-3" />
              <span className="w-12 text-right font-ui text-[8px] tabular-nums text-parchment/60">
                {Math.max(0, Math.round(battle.hero.hp))}/{battle.hero.maxHp}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1">
              <span className="w-5 font-ui text-[8px] text-mana">MP</span>
              <Bar value={battle.hero.mp} max={battle.hero.maxMp} color={COLOR_HEX.mana} height="h-2.5" />
              <span className="w-12 text-right font-ui text-[8px] tabular-nums text-parchment/60">
                {Math.round(battle.hero.mp)}/{battle.hero.maxMp}
              </span>
            </div>
            <EffectChips c={battle.hero} />
          </div>
        </div>

        {/* Actions */}
        <div className="mt-3">
          {active && !showItems && (
            <>
              <div className="mb-1.5 flex items-center justify-between px-0.5">
                <span className="font-ui text-[8px] uppercase text-parchment/45">
                  {autoSpeed > 0 ? 'Auto-battling' : 'Paused'}
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => setAutoSpeed(autoSpeed > 0 ? 0 : 1)}
                    className="rounded border-2 border-wood-dark bg-black/30 px-2 py-1 font-ui text-[9px] uppercase text-parchment/80 active:scale-95"
                  >
                    {autoSpeed > 0 ? 'Pause' : 'Play'}
                  </button>
                  <button
                    onClick={() => setAutoSpeed(autoSpeed === 2 ? 1 : 2)}
                    className={cn(
                      'rounded border-2 px-2 py-1 font-ui text-[9px] uppercase active:scale-95',
                      autoSpeed === 2 ? 'border-gold text-gold' : 'border-wood-dark text-parchment/80',
                    )}
                  >
                    2x
                  </button>
                </div>
              </div>
              {manualAbilities.length === 0 && (
                <p className="rounded-md border-2 border-wood-dark bg-black/20 px-3 py-2 text-center font-body text-base text-parchment/45">
                  Auto-battling… unlock skills for active abilities.
                </p>
              )}
              <div className="grid max-h-40 grid-cols-2 gap-1.5 overflow-y-auto no-scrollbar">
                {manualAbilities.map((a) => {
                  const cant = a.mpCost > battle.hero.mp;
                  return (
                    <button
                      key={a.id}
                      disabled={cant}
                      onClick={() => ability(a)}
                      className={cn(
                        'flex items-center gap-2 rounded-md border-2 border-wood-dark bg-wood/80 px-2 py-2 text-left active:translate-y-0.5',
                        cant && 'opacity-40',
                      )}
                    >
                      <PixelIcon name={abilityIconKey(a)} size={18} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-ui text-[10px] text-parchment-light">{a.name}</span>
                        {a.mpCost > 0 && <span className="font-ui text-[8px] text-mana">{a.mpCost} MP</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                <Button variant="ghost" onClick={() => setShowItems(true)} disabled={battleItems.length === 0}>
                  <PixelIcon name="bag" size={14} /> Item
                </Button>
                <Button variant="ghost" onClick={() => flee()}>
                  <PixelIcon name="run" size={14} /> Flee
                </Button>
              </div>
            </>
          )}

          {active && showItems && (
            <div className="space-y-1.5">
              {battleItems.map(({ id, qty, def }) => (
                <button
                  key={id}
                  onClick={() => {
                    useItem(id);
                    setShowItems(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-md border-2 border-wood-dark bg-wood/80 px-3 py-2 text-left active:translate-y-0.5"
                >
                  <PixelIcon name={itemIconKey(def)} size={18} />
                  <span className="flex-1 font-ui text-[10px] text-parchment-light">{def.name}</span>
                  <span className="font-ui text-[9px] text-parchment/50">×{qty}</span>
                </button>
              ))}
              <Button variant="ghost" full onClick={() => setShowItems(false)}>
                Back
              </Button>
            </div>
          )}

          {!active && (
            <div className="space-y-2 text-center">
              <p
                className={cn(
                  'font-display text-sm text-shadow-pixel',
                  battle.status === 'won' ? 'text-gold' : battle.status === 'fled' ? 'text-parchment' : 'text-hp',
                )}
              >
                {battle.status === 'won'
                  ? queueLen > 0
                    ? 'Foe defeated!'
                    : 'Victory!'
                  : battle.status === 'fled'
                    ? 'Got away safely.'
                    : 'You have fallen...'}
              </p>
              {battle.status === 'won' && queueLen > 0 ? (
                <Button variant="gold" full onClick={() => advance()}>
                  Next Foe →
                </Button>
              ) : (
                <Button variant="gold" full onClick={() => finalize()}>
                  {battle.status === 'won' ? 'Claim Rewards' : 'Continue'}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
