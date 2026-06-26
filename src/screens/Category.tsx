import { useMemo, useState } from 'react';
import { useParams, Navigate, Link } from 'react-router-dom';
import { Panel, Button, Bar } from '@/components/ui';
import { PageTitle } from '@/components/PageTitle';
import { HabitRow } from '@/components/HabitRow';
import { HabitEditor } from '@/components/HabitEditor';
import { QuestCard } from '@/components/QuestCard';
import { QuestDetailSheet } from '@/components/QuestDetailSheet';
import { QuestEditor } from '@/components/QuestEditor';
import { PixelIcon } from '@/pixel/PixelIcon';
import { PixelCanvas } from '@/pixel/PixelCanvas';
import { HeroSprite } from '@/components/HeroSprite';
import { activityFrames, activityLabel } from '@/pixel/activities';
import { tintedPalette } from '@/pixel/palette';
import { useGame } from '@/store/gameStore';
import { useDerived } from '@/store/useDerived';
import { catView } from '@/game/views';
import { BALANCE } from '@/config/balance';
import { COLOR_HEX } from '@/config/categories';
import type { CategoryKey, Habit, Quest } from '@/types';

const VALID: CategoryKey[] = ['sports', 'academics', 'work', 'finances', 'others'];

export default function Category() {
  const { key } = useParams<{ key: string }>();
  const state = useGame((s) => s.state);
  const derived = useDerived();

  const [habitEditor, setHabitEditor] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | undefined>();
  const [detailId, setDetailId] = useState<string | null>(null);
  const [questEditor, setQuestEditor] = useState(false);
  const [editingQuest, setEditingQuest] = useState<Quest | undefined>();

  const cat = useMemo(
    () => (state && key && VALID.includes(key as CategoryKey) ? catView(state, key as CategoryKey) : null),
    [state, key],
  );

  if (!state || !derived) return null;
  if (!cat) return <Navigate to="/" replace />;
  const ck = cat.key;
  const color = COLOR_HEX[cat.stat];

  const habits = state.habits.filter((h) => h.category === ck && !h.archived);
  const quests = state.quests.filter((q) => q.category === ck && q.status !== 'abandoned');

  // Stat progress toward next point
  const statXp = state.statXp[ck];
  const fromXp = Math.floor(BALANCE.statGrowth(statXp));
  const prevXp = 18 * Math.pow(fromXp / 2, 2);
  const nextXp = 18 * Math.pow((fromXp + 1) / 2, 2);

  return (
    <div>
      <PageTitle title={cat.displayName} subtitle={cat.blurb} />

      <Panel className="mb-3 flex flex-col items-center bg-gradient-to-b from-[#2a2440] to-[#1c150e]">
        {(() => {
          const frames = activityFrames(ck);
          return frames ? (
            <PixelCanvas frames={frames} size={132} fps={2} palette={tintedPalette(state.hero.appearance.tint)} />
          ) : (
            <HeroSprite size={120} shadow />
          );
        })()}
        <p className="mt-1 font-ui text-[9px] uppercase text-parchment/45">{activityLabel(ck)}</p>
      </Panel>

      <Panel className="mb-4">
        <div className="flex items-center justify-between">
          <span className="font-ui text-[10px] uppercase" style={{ color }}>
            {cat.statName}
          </span>
          <span className="font-display text-lg" style={{ color }}>
            {derived.stats[cat.stat]}
          </span>
        </div>
        <div className="mt-2">
          <Bar value={statXp - prevXp} max={Math.max(1, nextXp - prevXp)} color={color} height="h-2.5" />
        </div>
        <p className="mt-1 font-ui text-[9px] uppercase text-parchment/45">
          {Math.round(statXp - prevXp)}/{Math.round(nextXp - prevXp)} to next point
        </p>
      </Panel>

      {/* Habits */}
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="font-display text-[10px] uppercase text-parchment/80">Habits</span>
        <Button
          onClick={() => {
            setEditingHabit(undefined);
            setHabitEditor(true);
          }}
        >
          + Habit
        </Button>
      </div>
      <div className="space-y-1.5">
        {habits.length === 0 && (
          <Panel className="text-center font-body text-base text-parchment/50">No habits here yet.</Panel>
        )}
        {habits.map((h) => (
          <div key={h.id} className="flex items-stretch gap-1.5">
            <div className="min-w-0 flex-1">
              <HabitRow habit={h} />
            </div>
            <button
              onClick={() => {
                setEditingHabit(h);
                setHabitEditor(true);
              }}
              className="shrink-0 rounded-md border-2 border-wood-dark bg-black/20 px-2.5 font-ui text-sm text-parchment/60 active:scale-90"
              aria-label="Edit habit"
            >
              ✎
            </button>
          </div>
        ))}
      </div>

      {/* Quests */}
      <div className="mb-2 mt-5 flex items-center justify-between px-1">
        <span className="font-display text-[10px] uppercase text-parchment/80">Quests</span>
        <Button
          onClick={() => {
            setEditingQuest(undefined);
            setQuestEditor(true);
          }}
        >
          + Quest
        </Button>
      </div>
      <div className="space-y-2">
        {quests.length === 0 && (
          <Panel className="text-center font-body text-base text-parchment/50">No quests here yet.</Panel>
        )}
        {quests.map((q) => (
          <QuestCard key={q.id} quest={q} onOpen={() => setDetailId(q.id)} />
        ))}
      </div>

      {/* Skill tree link (built in Skills screen) */}
      <Link to={`/skills/${ck}`} className="mt-5 block">
        <Panel className="flex items-center justify-between active:scale-[0.99]">
          <span className="flex items-center gap-1 font-display text-[10px] uppercase" style={{ color }}>
            <PixelIcon name="sparkle" size={13} /> {cat.statName} Skill Tree
          </span>
          <span className="font-ui text-[9px] uppercase text-gold">unlock abilities ›</span>
        </Panel>
      </Link>

      {/* Editors & detail */}
      {habitEditor && (
        <HabitEditor
          key={editingHabit?.id ?? 'new'}
          open
          habit={editingHabit}
          defaultCategory={ck}
          onClose={() => {
            setHabitEditor(false);
            setEditingHabit(undefined);
          }}
        />
      )}

      <QuestDetailSheet
        questId={detailId}
        onClose={() => setDetailId(null)}
        onEdit={() => {
          const q = state.quests.find((x) => x.id === detailId);
          setEditingQuest(q);
          setDetailId(null);
          setQuestEditor(true);
        }}
      />

      {questEditor && (
        <QuestEditor
          key={editingQuest?.id ?? 'new'}
          open
          quest={editingQuest}
          defaultCategory={ck}
          onClose={() => {
            setQuestEditor(false);
            setEditingQuest(undefined);
          }}
        />
      )}
    </div>
  );
}
