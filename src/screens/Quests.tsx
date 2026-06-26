import { useMemo, useState } from 'react';
import { PageTitle } from '@/components/PageTitle';
import { Panel, Button, Segmented } from '@/components/ui';
import { QuestCard } from '@/components/QuestCard';
import { QuestDetailSheet } from '@/components/QuestDetailSheet';
import { QuestEditor } from '@/components/QuestEditor';
import { useGame } from '@/store/gameStore';
import type { Quest } from '@/types';

export default function Quests() {
  const state = useGame((s) => s.state);
  const [filter, setFilter] = useState<'active' | 'done'>('active');
  const [detailId, setDetailId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Quest | undefined>();

  const { active, completed } = useMemo(() => {
    const qs = state?.quests ?? [];
    return {
      active: qs.filter((q) => q.status === 'active').sort((a, b) => a.sortOrder - b.sortOrder),
      completed: qs
        .filter((q) => q.status === 'completed')
        .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '')),
    };
  }, [state]);

  if (!state) return null;
  const list = filter === 'active' ? active : completed;

  return (
    <div>
      <PageTitle
        title="Quests"
        subtitle="Goals worth fighting for"
        right={
          <Button
            onClick={() => {
              setEditing(undefined);
              setEditorOpen(true);
            }}
          >
            + New
          </Button>
        }
      />

      <Segmented
        className="mb-3"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'active', label: `Active (${active.length})` },
          { value: 'done', label: `Cleared (${completed.length})` },
        ]}
      />

      {list.length === 0 ? (
        <Panel className="text-center font-body text-lg text-parchment/55">
          {filter === 'active' ? 'No active quests yet. Tap “+ New” to begin one.' : 'No cleared quests yet.'}
        </Panel>
      ) : (
        <div className="space-y-2">
          {list.map((q) => (
            <QuestCard key={q.id} quest={q} onOpen={() => setDetailId(q.id)} />
          ))}
        </div>
      )}

      <QuestDetailSheet
        questId={detailId}
        onClose={() => setDetailId(null)}
        onEdit={() => {
          const q = state.quests.find((x) => x.id === detailId);
          setEditing(q);
          setDetailId(null);
          setEditorOpen(true);
        }}
      />

      {editorOpen && (
        <QuestEditor
          key={editing?.id ?? 'new'}
          open
          quest={editing}
          onClose={() => {
            setEditorOpen(false);
            setEditing(undefined);
          }}
        />
      )}
    </div>
  );
}
