import { useMemo, useState } from 'react';
import { PageTitle } from '@/components/PageTitle';
import { Panel, Button, Bar, Sheet, NumberInput } from '@/components/ui';
import { TaskIcon } from '@/components/TaskIcon';
import { PixelIcon } from '@/pixel/PixelIcon';
import { RewardEditor } from '@/components/RewardEditor';
import { useGame } from '@/store/gameStore';
import { prettyDate } from '@/lib/date';
import { COLOR_HEX } from '@/config/categories';
import type { Reward } from '@/types';
import { cn } from '@/lib/cn';

function DepositSheet({ rewardId, onClose }: { rewardId: string | null; onClose: () => void }) {
  const reward = useGame((s) => s.state?.rewards.find((r) => r.id === rewardId));
  const gold = useGame((s) => s.state?.hero.gold ?? 0);
  const deposit = useGame((s) => s.depositToSavings);
  const [amt, setAmt] = useState(100);
  if (!reward) return null;
  const room = Math.max(0, reward.cost - reward.saved);
  const maxDeposit = Math.min(room, gold);

  const chips = [100, 500, 1000].filter((c) => c <= maxDeposit);

  return (
    <Sheet
      open={!!rewardId}
      onClose={onClose}
      title={`Save toward ${reward.name}`}
      footer={
        <Button
          variant="gold"
          full
          disabled={maxDeposit <= 0 || amt <= 0}
          onClick={() => {
            deposit(reward.id, amt);
            onClose();
          }}
        >
          Deposit {Math.min(amt, maxDeposit)} Gold
        </Button>
      }
    >
      <div className="space-y-3">
        <p className="font-body text-lg text-parchment/70">
          You have <span className="text-gold">{gold} Gold</span>. {room} more needed.
        </p>
        <NumberInput
          value={amt}
          min={1}
          max={maxDeposit}
          onChange={(e) => setAmt(Math.max(1, Math.min(maxDeposit, Number(e.target.value) || 1)))}
        />
        <div className="flex flex-wrap gap-2">
          {chips.map((c) => (
            <button
              key={c}
              onClick={() => setAmt(c)}
              className="rounded border-2 border-wood-dark bg-black/30 px-3 py-1 font-ui text-[10px] text-parchment active:scale-95"
            >
              {c}
            </button>
          ))}
          {maxDeposit > 0 && (
            <button
              onClick={() => setAmt(maxDeposit)}
              className="rounded border-2 border-gold bg-gold/10 px-3 py-1 font-ui text-[10px] text-gold active:scale-95"
            >
              Max ({maxDeposit})
            </button>
          )}
        </div>
      </div>
    </Sheet>
  );
}

export default function Rewards() {
  const state = useGame((s) => s.state);
  const gold = useGame((s) => s.state?.hero.gold ?? 0);
  const redeemReward = useGame((s) => s.redeemReward);
  const redeemSaving = useGame((s) => s.redeemSaving);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Reward | undefined>();
  const [depositId, setDepositId] = useState<string | null>(null);

  const groups = useMemo(() => {
    const rs = state?.rewards ?? [];
    return {
      shop: rs.filter((r) => r.type === 'shop' && !r.redeemedAt).sort((a, b) => a.cost - b.cost),
      savings: rs.filter((r) => r.type === 'savings' && !r.redeemedAt).sort((a, b) => a.sortOrder - b.sortOrder),
      redeemed: rs.filter((r) => r.redeemedAt).sort((a, b) => (b.redeemedAt ?? '').localeCompare(a.redeemedAt ?? '')),
    };
  }, [state]);

  if (!state) return null;

  function openEdit(r: Reward) {
    setEditing(r);
    setEditorOpen(true);
  }

  return (
    <div className="space-y-5">
      <PageTitle
        title="Rewards"
        subtitle="Cash out Gold for real life"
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

      {/* Reward shop */}
      <section className="space-y-1.5">
        <p className="flex items-center gap-1 px-1 font-display text-[10px] uppercase text-gold">
          <PixelIcon name="bag" size={13} /> Reward Shop
        </p>
        {groups.shop.length === 0 && (
          <Panel className="text-center font-body text-base text-parchment/45">No treats yet — add one!</Panel>
        )}
        {groups.shop.map((r) => (
          <div key={r.id} className="flex items-center gap-3 rounded-md border-2 border-wood-dark bg-black/20 px-3 py-2">
            <button onClick={() => openEdit(r)} className="active:scale-90" aria-label="Edit">
              <TaskIcon icon={r.icon} size={26} />
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate font-body text-lg text-parchment-light">{r.name}</p>
              <p className="flex items-center gap-1 font-ui text-[9px] uppercase text-gold">
                {r.cost.toLocaleString()}
                <PixelIcon name="coin" size={10} />
              </p>
            </div>
            <Button variant="gold" disabled={gold < r.cost} onClick={() => redeemReward(r.id)}>
              Redeem
            </Button>
          </div>
        ))}
      </section>

      {/* Savings vault */}
      <section className="space-y-1.5">
        <p className="flex items-center gap-1 px-1 font-display text-[10px] uppercase text-fortune">
          <PixelIcon name="coin" size={13} /> Savings Vault
        </p>
        {groups.savings.length === 0 && (
          <Panel className="text-center font-body text-base text-parchment/45">No savings goals yet.</Panel>
        )}
        {groups.savings.map((r) => {
          const full = r.saved >= r.cost;
          return (
            <Panel key={r.id} className="space-y-2">
              <div className="flex items-center gap-3">
                <button onClick={() => openEdit(r)} className="active:scale-90" aria-label="Edit">
                  <TaskIcon icon={r.icon} size={26} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-body text-lg text-parchment-light">{r.name}</p>
                  <p className="flex items-center gap-1 font-ui text-[9px] uppercase text-parchment/55">
                    {r.saved.toLocaleString()} / {r.cost.toLocaleString()}
                    <PixelIcon name="coin" size={10} />
                  </p>
                </div>
                {full ? (
                  <Button variant="gold" onClick={() => redeemSaving(r.id)}>
                    Redeem!
                  </Button>
                ) : (
                  <Button onClick={() => setDepositId(r.id)}>Deposit</Button>
                )}
              </div>
              <Bar value={r.saved} max={r.cost} color={COLOR_HEX.fortune} height="h-3" />
            </Panel>
          );
        })}
      </section>

      {/* Redeemed (trophies) */}
      {groups.redeemed.length > 0 && (
        <section className="space-y-1.5">
          <p className="flex items-center gap-1 px-1 font-display text-[10px] uppercase text-parchment/60">
            <PixelIcon name="crown" size={13} /> Redeemed
          </p>
          {groups.redeemed.map((r) => (
            <div
              key={r.id}
              className={cn('flex items-center gap-3 rounded-md border-2 border-wood-dark/60 bg-black/10 px-3 py-2 opacity-80')}
            >
              <TaskIcon icon={r.icon} size={20} />
              <p className="flex-1 font-body text-lg text-parchment/70">{r.name}</p>
              <span className="font-ui text-[8px] uppercase text-success">
                ✓ {r.redeemedAt ? prettyDate(r.redeemedAt.slice(0, 10)) : ''}
              </span>
            </div>
          ))}
        </section>
      )}

      {editorOpen && (
        <RewardEditor
          key={editing?.id ?? 'new'}
          open
          reward={editing}
          onClose={() => {
            setEditorOpen(false);
            setEditing(undefined);
          }}
        />
      )}
      <DepositSheet rewardId={depositId} onClose={() => setDepositId(null)} />
    </div>
  );
}
