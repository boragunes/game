import { useState } from 'react';
import { Sheet, Button, Field, TextInput, NumberInput, Segmented, IconPicker } from '@/components/ui';
import { useGame } from '@/store/gameStore';
import type { Reward, RewardType } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
  reward?: Reward;
}

export function RewardEditor({ open, onClose, reward }: Props) {
  const create = useGame((s) => s.createReward);
  const edit = useGame((s) => s.editReward);
  const remove = useGame((s) => s.removeReward);

  const [type, setType] = useState<RewardType>(reward?.type ?? 'shop');
  const [name, setName] = useState(reward?.name ?? '');
  const [icon, setIcon] = useState(reward?.icon ?? 'gift');
  const [cost, setCost] = useState(reward?.cost ?? 500);

  function save() {
    const input = { type, name, icon, cost };
    if (reward) edit(reward.id, input);
    else create(input);
    onClose();
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={reward ? 'Edit Reward' : 'New Reward'}
      footer={
        <div className="flex gap-2">
          {reward && (
            <Button
              variant="danger"
              onClick={() => {
                remove(reward.id);
                onClose();
              }}
            >
              Delete
            </Button>
          )}
          <Button variant="gold" full disabled={!name.trim()} onClick={save}>
            {reward ? 'Save' : 'Add Reward'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Type" hint="Shop = buy now. Savings = save toward a big treat.">
          <Segmented
            value={type}
            onChange={(v) => setType(v as RewardType)}
            options={[
              { value: 'shop', label: 'Shop' },
              { value: 'savings', label: 'Savings' },
            ]}
          />
        </Field>
        <Field label="Name">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Movie night" maxLength={40} />
        </Field>
        <Field label="Icon">
          <IconPicker value={icon} onChange={setIcon} />
        </Field>
        <Field label={type === 'savings' ? 'Gold goal' : 'Gold price'}>
          <NumberInput
            value={cost}
            min={1}
            step={50}
            onChange={(e) => setCost(Math.max(1, Number(e.target.value) || 1))}
          />
        </Field>
      </div>
    </Sheet>
  );
}
