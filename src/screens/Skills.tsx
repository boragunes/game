import { useMemo } from 'react';
import { useParams, Navigate, Link } from 'react-router-dom';
import { PageTitle } from '@/components/PageTitle';
import { Button } from '@/components/ui';
import { PixelIcon } from '@/pixel/PixelIcon';
import { useGame } from '@/store/gameStore';
import { skillsForCategory, SKILL_BY_ID } from '@/config/skills';
import { skillPrereqsMet } from '@/game/economy';
import { CATEGORY_BY_KEY, COLOR_HEX } from '@/config/categories';
import type { CategoryKey } from '@/types';
import { cn } from '@/lib/cn';

const VALID: CategoryKey[] = ['sports', 'academics', 'work', 'finances', 'others'];

export default function Skills() {
  const { key } = useParams<{ key: string }>();
  const state = useGame((s) => s.state);
  const unlock = useGame((s) => s.unlockSkillNode);

  const ck = key && VALID.includes(key as CategoryKey) ? (key as CategoryKey) : null;
  const nodes = useMemo(() => (ck ? skillsForCategory(ck) : []), [ck]);

  if (!state) return null;
  if (!ck) return <Navigate to="/" replace />;

  const cat = CATEGORY_BY_KEY[ck];
  const accent = COLOR_HEX[cat.stat];
  const tiers = [...new Set(nodes.map((n) => n.tier))].sort((a, b) => a - b);

  return (
    <div>
      <Link to={`/category/${ck}`} className="font-ui text-[9px] uppercase text-parchment/50">
        ‹ {cat.name}
      </Link>
      <PageTitle title={`${cat.statName} Skills`} subtitle="Spend Gold to learn abilities & passives" />

      <div className="space-y-4">
        {tiers.map((tier) => (
          <div key={tier} className="space-y-1.5">
            <p className="px-1 font-ui text-[9px] uppercase text-parchment/40">Tier {tier}</p>
            {nodes
              .filter((n) => n.tier === tier)
              .map((node) => {
                const unlocked = state.unlockedSkills.includes(node.id);
                const prereqMet = skillPrereqsMet(state, node.id);
                const afford = state.hero.gold >= node.cost;
                const reqNames = (node.requires ?? [])
                  .filter((r) => !state.unlockedSkills.includes(r))
                  .map((r) => SKILL_BY_ID[r]?.name)
                  .filter(Boolean);

                return (
                  <div
                    key={node.id}
                    className={cn(
                      'flex items-center gap-3 rounded-md border-2 px-3 py-2',
                      unlocked ? 'border-success/60 bg-success/8' : 'border-wood-dark bg-black/20',
                    )}
                    style={unlocked ? {} : { borderLeftColor: accent, borderLeftWidth: 4 }}
                  >
                    <PixelIcon name={node.grantsAbility ? 'sparkle' : 'star'} size={20} />
                    <div className="min-w-0 flex-1">
                      <p className="font-body text-lg text-parchment-light">{node.name}</p>
                      <p className="font-ui text-[9px] uppercase text-parchment/55">{node.description}</p>
                      {!unlocked && !prereqMet && reqNames.length > 0 && (
                        <p className="flex items-center gap-1 font-ui text-[8px] uppercase text-hp/80">
                          <PixelIcon name="lock" size={9} /> needs {reqNames.join(', ')}
                        </p>
                      )}
                    </div>
                    {unlocked ? (
                      <span className="font-ui text-[9px] uppercase text-success">Learned ✓</span>
                    ) : (
                      <Button
                        variant="gold"
                        disabled={!prereqMet || !afford}
                        onClick={() => unlock(node.id)}
                      >
                        {node.cost}
                        <PixelIcon name="coin" size={12} />
                      </Button>
                    )}
                  </div>
                );
              })}
          </div>
        ))}
      </div>
    </div>
  );
}
