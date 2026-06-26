import { useEffect, useMemo, useState } from 'react';
import { Sheet, Button } from '@/components/ui';
import { RecapView } from '@/components/RecapView';
import { useGame } from '@/store/gameStore';
import { computeRecap, dayRange } from '@/game/recap';
import { addDaysStr, prettyDate, todayStr } from '@/lib/date';

export function MorningRecap() {
  const state = useGame((s) => s.state);
  const update = useGame((s) => s.updateSettings);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!state) return;
    const today = todayStr();
    if (state.settings.lastRecapDate === today) return;
    const yesterday = addDaysStr(today, -1);
    const hadActivity =
      state.ledger.some((e) => e.date === yesterday) || state.habitLogs.some((l) => l.date === yesterday);
    if (hadActivity) setOpen(true);
    else update({ lastRecapDate: today });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.createdAt, state?.settings.lastRecapDate]);

  const yesterday = addDaysStr(todayStr(), -1);
  const recap = useMemo(() => (state ? computeRecap(state, ...dayRange(yesterday)) : null), [state, yesterday]);

  if (!open || !recap) return null;

  const close = () => {
    update({ lastRecapDate: todayStr() });
    setOpen(false);
  };

  return (
    <Sheet
      open={open}
      onClose={close}
      title={`Yesterday · ${prettyDate(yesterday)}`}
      footer={
        <Button variant="gold" full onClick={close}>
          Onward
        </Button>
      }
    >
      <p className="mb-3 font-body text-lg text-parchment/70">Here's how yesterday went, hero:</p>
      <RecapView data={recap} />
    </Sheet>
  );
}
