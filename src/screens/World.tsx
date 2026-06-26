import { useMemo } from 'react';
import { Panel, Button } from '@/components/ui';
import { PageTitle } from '@/components/PageTitle';
import { useGame } from '@/store/gameStore';
import { useDerived } from '@/store/useDerived';
import { EnemySprite } from '@/components/EnemySprite';
import { PixelIcon } from '@/pixel/PixelIcon';
import { REGIONS, isStageUnlocked } from '@/config/world';
import { COLOR_HEX } from '@/config/categories';
import { questProgress } from '@/game/tasks';
import { cn } from '@/lib/cn';

export default function World() {
  const state = useGame((s) => s.state);
  const derived = useDerived();
  const startStage = useGame((s) => s.startStageBattle);
  const startGrind = useGame((s) => s.startGrindBattle);
  const startQuestBattle = useGame((s) => s.startQuestBattle);

  const bossQuests = useMemo(
    () => (state?.quests ?? []).filter((q) => q.isBoss && q.status === 'active'),
    [state],
  );

  if (!state || !derived) return null;
  const cleared = new Set(state.world.clearedStages);
  const power = derived.power;

  return (
    <div className="space-y-4">
      <PageTitle title="World Map" subtitle={`Combat Power: ${power}`} />

      <div className="grid grid-cols-2 gap-2">
        <Button variant="gold" full onClick={() => startGrind()}>
          <PixelIcon name="sword" size={14} /> Train (2 EN)
        </Button>
        <div className="flex items-center justify-center gap-1 rounded-md border-2 border-wood-dark bg-black/20 font-ui text-[10px] text-energy">
          <PixelIcon name="bolt" size={12} /> {state.hero.energy}/{derived.maxEnergy} energy
        </div>
      </div>

      {/* Boss quests ready to fight */}
      {bossQuests.length > 0 && (
        <section className="space-y-2">
          <p className="px-1 font-display text-[10px] uppercase text-hp">Quest Bosses</p>
          {bossQuests.map((q) => {
            const p = questProgress(q);
            const ready = p.allDone;
            return (
              <Panel key={q.id} className="flex items-center gap-3">
                <PixelIcon name="crown" size={26} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-body text-lg text-parchment-light">{q.title}</p>
                  <p className="font-ui text-[9px] uppercase text-parchment/50">
                    {ready ? 'Ready to challenge!' : `${p.done}/${p.total} steps done`}
                  </p>
                </div>
                <Button
                  variant={ready ? 'gold' : 'ghost'}
                  disabled={!ready}
                  onClick={() => startQuestBattle(q.id)}
                >
                  Fight
                </Button>
              </Panel>
            );
          })}
        </section>
      )}

      {/* Regions */}
      {REGIONS.map((region) => {
        const regionStages = region.stages;
        const clearedCount = regionStages.filter((s) => cleared.has(s.id)).length;
        const accent = COLOR_HEX[region.theme] ?? COLOR_HEX.gold;
        return (
          <section key={region.id} className="space-y-2">
            <div className="px-1">
              <div className="flex items-center justify-between">
                <span className="font-display text-[11px]" style={{ color: accent }}>
                  {region.name}
                </span>
                <span className="font-ui text-[9px] text-parchment/45">
                  {clearedCount}/{regionStages.length}
                </span>
              </div>
              <p className="font-body text-base text-parchment/55">{region.blurb}</p>
            </div>

            <div className="space-y-1.5">
              {regionStages.map((stage) => {
                const isCleared = cleared.has(stage.id);
                const unlocked = isStageUnlocked(stage.id, state.world.clearedStages);
                const foes = [...stage.enemyIds, ...(stage.bossId ? [stage.bossId] : [])];
                const under = power < stage.recommendedPower;
                return (
                  <button
                    key={stage.id}
                    disabled={!unlocked}
                    onClick={() => startStage(stage.id)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-md border-2 px-3 py-2 text-left transition-transform active:scale-[0.99]',
                      !unlocked
                        ? 'border-wood-dark/50 bg-black/30 opacity-50'
                        : isCleared
                          ? 'border-success/50 bg-success/5'
                          : 'border-wood-dark bg-black/20',
                    )}
                  >
                    <PixelIcon name={!unlocked ? 'lock' : isCleared ? 'check' : stage.bossId ? 'crown' : 'sword'} size={22} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-body text-lg text-parchment-light">{stage.name}</p>
                      <p className="flex items-center gap-1 font-ui text-[9px] text-parchment/50">
                        {foes.slice(0, 4).map((id, i) => (
                          <EnemySprite key={i} enemyId={id} size={18} playing={false} />
                        ))}
                        <span className="ml-1">· {stage.energyCost} EN</span>
                        {unlocked && !isCleared && under && <span className="text-hp">· tough</span>}
                      </p>
                    </div>
                    {isCleared && <span className="font-ui text-[8px] uppercase text-success">replay</span>}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
