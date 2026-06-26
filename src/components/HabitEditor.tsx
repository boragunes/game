import { useState } from 'react';
import { Sheet, Button, Field, TextInput, NumberInput, Select, Segmented, Toggle, IconPicker } from '@/components/ui';
import { useGame } from '@/store/gameStore';
import { CATEGORIES } from '@/config/categories';
import type { CategoryKey, Difficulty, Habit } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
  habit?: Habit;
  defaultCategory?: CategoryKey;
}

export function HabitEditor({ open, onClose, habit, defaultCategory }: Props) {
  const create = useGame((s) => s.createHabit);
  const edit = useGame((s) => s.editHabit);
  const remove = useGame((s) => s.removeHabit);

  const [name, setName] = useState(habit?.name ?? '');
  const [icon, setIcon] = useState(habit?.icon ?? 'check');
  const [category, setCategory] = useState<CategoryKey>(habit?.category ?? defaultCategory ?? 'sports');
  const [cadence, setCadence] = useState<Habit['cadence']>(habit?.cadence ?? 'daily');
  const [weeklyTarget, setWeeklyTarget] = useState(habit?.weeklyTarget ?? 3);
  const [everyDays, setEveryDays] = useState(habit?.everyDays ?? 2);
  const [isNegative, setIsNegative] = useState(habit?.isNegative ?? false);
  const [auto, setAuto] = useState(habit?.auto ?? false);
  const [difficulty, setDifficulty] = useState<Difficulty>(habit?.difficulty ?? 2);
  const [measured, setMeasured] = useState(habit?.measured ?? false);
  const [unit, setUnit] = useState(habit?.unit ?? 'km');
  const [xpPerUnit, setXpPerUnit] = useState(habit?.xpPerUnit ?? 6);
  const [goldPerUnit, setGoldPerUnit] = useState(habit?.goldPerUnit ?? 4);
  const [maxUnits, setMaxUnits] = useState(habit?.maxUnits ?? 0);
  const [rewardMode, setRewardMode] = useState<'value' | 'decrease'>(habit?.rewardMode ?? 'value');

  const isAuto = isNegative && auto;
  const canMeasure = !isAuto; // abstinence habits aren't measured
  const finalMeasured = measured && canMeasure;

  function save() {
    const input = {
      name, icon, category,
      cadence: isNegative ? ('daily' as const) : cadence,
      weeklyTarget, everyDays,
      isNegative, auto: isNegative ? auto : false,
      difficulty,
      measured: finalMeasured,
      unit, xpPerUnit, goldPerUnit, maxUnits: maxUnits || undefined,
      rewardMode: isNegative ? 'value' : rewardMode,
    };
    if (habit) edit(habit.id, input);
    else create(input);
    onClose();
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={habit ? 'Edit Habit' : 'New Habit'}
      footer={
        <div className="flex gap-2">
          {habit && (
            <Button variant="danger" onClick={() => { remove(habit.id); onClose(); }}>Delete</Button>
          )}
          <Button variant="gold" full disabled={!name.trim()} onClick={save}>
            {habit ? 'Save' : 'Add Habit'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Name">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Morning run" maxLength={40} />
        </Field>

        <Field label="Icon">
          <IconPicker value={icon} onChange={setIcon} />
        </Field>

        <Field label="Life area">
          <Select value={category} onChange={(e) => setCategory(e.target.value as CategoryKey)}>
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>{c.name} ({c.statName})</option>
            ))}
          </Select>
        </Field>

        <Field label="Type">
          <Segmented
            value={isNegative ? 'bad' : 'good'}
            onChange={(v) => setIsNegative(v === 'bad')}
            options={[
              { value: 'good', label: 'Good habit' },
              { value: 'bad', label: 'Temptation' },
            ]}
          />
        </Field>

        {/* Abstinence toggle for temptations */}
        {isNegative && (
          <Toggle
            label="Abstinence (auto clean-day points)"
            hint="Each clean day auto-grants points that grow with your streak. Tap only when you slip."
            checked={auto}
            onChange={setAuto}
          />
        )}

        {/* Frequency for good habits */}
        {!isNegative && (
          <Field label="Frequency">
            <Segmented
              value={cadence}
              onChange={(v) => setCadence(v as Habit['cadence'])}
              options={[
                { value: 'daily', label: 'Daily' },
                { value: 'interval', label: 'Every N days' },
                { value: 'weekly', label: 'Weekly' },
              ]}
            />
          </Field>
        )}
        {!isNegative && cadence === 'interval' && (
          <Field label="Do it at least every… (days)" hint="Streak survives gaps up to this; great for the gym.">
            <NumberInput value={everyDays} min={1} max={14} onChange={(e) => setEveryDays(Math.max(1, Number(e.target.value) || 1))} />
          </Field>
        )}
        {!isNegative && cadence === 'weekly' && (
          <Field label="Times per week">
            <NumberInput value={weeklyTarget} min={1} max={7} onChange={(e) => setWeeklyTarget(Math.max(1, Math.min(7, Number(e.target.value) || 1)))} />
          </Field>
        )}

        {/* Measured toggle */}
        {canMeasure && (
          <Toggle
            label={isNegative ? 'Count each occurrence' : 'Measured (scales with amount)'}
            hint={isNegative ? 'Penalty scales with how many times today.' : 'e.g. how many km / minutes — reward scales.'}
            checked={measured}
            onChange={setMeasured}
          />
        )}

        {finalMeasured && (
          <div className="space-y-3 rounded-md border-2 border-wood-dark bg-black/20 p-3">
            {!isNegative && (
              <Field label="Scoring">
                <Segmented
                  value={rewardMode}
                  onChange={(v) => setRewardMode(v as 'value' | 'decrease')}
                  options={[
                    { value: 'value', label: 'Per amount' },
                    { value: 'decrease', label: 'Per drop (weigh-in)' },
                  ]}
                />
              </Field>
            )}
            <Field label="Unit">
              <TextInput value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="km / min / kg / cups" maxLength={10} />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label={isNegative ? `−XP per ${unit}` : `XP per ${unit}${rewardMode === 'decrease' ? ' dropped' : ''}`}>
                <NumberInput value={xpPerUnit} min={0} onChange={(e) => setXpPerUnit(Math.max(0, Number(e.target.value) || 0))} />
              </Field>
              <Field label={isNegative ? `−Gold per ${unit}` : `Gold per ${unit}`}>
                <NumberInput value={goldPerUnit} min={0} onChange={(e) => setGoldPerUnit(Math.max(0, Number(e.target.value) || 0))} />
              </Field>
            </div>
            {rewardMode !== 'decrease' && (
              <Field label="Daily cap (0 = none)">
                <NumberInput value={maxUnits} min={0} onChange={(e) => setMaxUnits(Math.max(0, Number(e.target.value) || 0))} />
              </Field>
            )}
          </div>
        )}

        {!finalMeasured && (
          <Field label={isNegative ? 'Severity' : 'Difficulty'} hint={isNegative ? 'Bigger slip = bigger penalty.' : 'Harder = more reward.'}>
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
        )}
      </div>
    </Sheet>
  );
}
