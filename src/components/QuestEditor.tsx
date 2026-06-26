import { useState } from 'react';
import { Sheet, Button, Field, TextInput, TextArea, Select, Segmented } from '@/components/ui';
import { useGame } from '@/store/gameStore';
import { CATEGORIES } from '@/config/categories';
import type { CategoryKey, Difficulty, Quest } from '@/types';
import { cn } from '@/lib/cn';

interface Props {
  open: boolean;
  onClose: () => void;
  quest?: Quest;
  defaultCategory?: CategoryKey;
}

export function QuestEditor({ open, onClose, quest, defaultCategory }: Props) {
  const create = useGame((s) => s.createQuest);
  const edit = useGame((s) => s.editQuest);
  const remove = useGame((s) => s.removeQuest);

  const [title, setTitle] = useState(quest?.title ?? '');
  const [description, setDescription] = useState(quest?.description ?? '');
  const [category, setCategory] = useState<CategoryKey>(quest?.category ?? defaultCategory ?? 'academics');
  const [difficulty, setDifficulty] = useState<Difficulty>(quest?.difficulty ?? 2);
  const [isBoss, setIsBoss] = useState(quest?.isBoss ?? true);
  const [deadline, setDeadline] = useState(quest?.deadline ?? '');
  const [steps, setSteps] = useState<string[]>(quest?.steps.map((s) => s.label) ?? ['']);

  function setStep(i: number, v: string) {
    setSteps((arr) => arr.map((s, idx) => (idx === i ? v : s)));
  }
  function addStep() {
    setSteps((arr) => [...arr, '']);
  }
  function removeStep(i: number) {
    setSteps((arr) => arr.filter((_, idx) => idx !== i));
  }

  function save() {
    const cleanSteps = steps.map((s) => s.trim()).filter(Boolean);
    const input = {
      title,
      description: description.trim() || undefined,
      category,
      difficulty,
      isBoss,
      deadline: deadline || undefined,
      steps: cleanSteps,
    };
    if (quest) edit(quest.id, input);
    else create(input);
    onClose();
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={quest ? 'Edit Quest' : 'New Quest'}
      footer={
        <div className="flex gap-2">
          {quest && (
            <Button
              variant="danger"
              onClick={() => {
                remove(quest.id);
                onClose();
              }}
            >
              Delete
            </Button>
          )}
          <Button variant="gold" full disabled={!title.trim()} onClick={save}>
            {quest ? 'Save' : 'Add Quest'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Title">
          <TextInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Finish thesis chapter" maxLength={60} />
        </Field>

        <Field label="Description (optional)">
          <TextArea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What does victory look like?" maxLength={200} />
        </Field>

        <Field label="Life area">
          <Select value={category} onChange={(e) => setCategory(e.target.value as CategoryKey)}>
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.name} ({c.statName})
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Difficulty" hint="Sets the XP & Gold reward.">
          <Segmented
            value={String(difficulty)}
            onChange={(v) => setDifficulty(Number(v) as Difficulty)}
            options={[
              { value: '1', label: 'Easy' },
              { value: '2', label: 'Medium' },
              { value: '3', label: 'Hard' },
            ]}
          />
        </Field>

        <Field label="Boss quest?" hint="Boss quests are sealed by a battle when all steps are done.">
          <Segmented
            value={isBoss ? 'boss' : 'normal'}
            onChange={(v) => setIsBoss(v === 'boss')}
            options={[
              { value: 'boss', label: 'Boss' },
              { value: 'normal', label: 'Normal' },
            ]}
          />
        </Field>

        <Field label="Deadline (optional)">
          <TextInput type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        </Field>

        <div>
          <p className="mb-1 font-ui text-[10px] uppercase tracking-wide text-parchment/70">Steps</p>
          <div className="space-y-2">
            {steps.map((s, i) => (
              <div key={i} className="flex gap-2">
                <TextInput value={s} onChange={(e) => setStep(i, e.target.value)} placeholder={`Step ${i + 1}`} />
                <button
                  onClick={() => removeStep(i)}
                  className={cn(
                    'shrink-0 rounded-md border-2 border-wood-dark bg-black/30 px-3 font-ui text-sm text-hp active:scale-90',
                    steps.length <= 1 && 'opacity-30',
                  )}
                  disabled={steps.length <= 1}
                  aria-label="Remove step"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <button onClick={addStep} className="mt-2 font-ui text-[10px] uppercase text-gold active:opacity-70">
            + Add step
          </button>
        </div>
      </div>
    </Sheet>
  );
}
