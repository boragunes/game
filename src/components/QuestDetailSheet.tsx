import { Sheet, Button } from '@/components/ui';
import { PixelIcon } from '@/pixel/PixelIcon';
import { useGame } from '@/store/gameStore';
import { questProgress } from '@/game/tasks';
import { CATEGORY_BY_KEY, COLOR_HEX } from '@/config/categories';
import { cn } from '@/lib/cn';

interface Props {
  questId: string | null;
  onClose: () => void;
  onEdit: () => void;
}

export function QuestDetailSheet({ questId, onClose, onEdit }: Props) {
  const quest = useGame((s) => s.state?.quests.find((q) => q.id === questId));
  const setStep = useGame((s) => s.setStep);
  const complete = useGame((s) => s.completeQuestAction);
  const startQuestBattle = useGame((s) => s.startQuestBattle);

  if (!quest) return null;
  const p = questProgress(quest);
  const color = COLOR_HEX[CATEGORY_BY_KEY[quest.category].stat];
  const completed = quest.status === 'completed';

  let footer;
  if (completed) {
    footer = (
      <Button full disabled>
        Quest Cleared ✓
      </Button>
    );
  } else if (p.allDone) {
    footer = quest.isBoss ? (
      <Button
        variant="gold"
        full
        onClick={() => {
          startQuestBattle(quest.id);
          onClose();
        }}
      >
        <PixelIcon name="sword" size={14} /> Face the Boss
      </Button>
    ) : (
      <Button
        variant="gold"
        full
        onClick={() => {
          complete(quest.id);
          onClose();
        }}
      >
        <PixelIcon name="crown" size={14} /> Complete Quest
      </Button>
    );
  } else {
    footer = (
      <Button full disabled>
        Finish all steps to claim
      </Button>
    );
  }

  return (
    <Sheet
      open={!!questId}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          {quest.isBoss && <PixelIcon name="crown" size={14} />} {quest.title}
        </span>
      }
      footer={footer}
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="font-ui text-[9px] uppercase" style={{ color }}>
            {CATEGORY_BY_KEY[quest.category].name}
          </span>
          <span className="font-ui text-[9px] uppercase text-xp">+{quest.xp} XP</span>
          <span className="font-ui text-[9px] uppercase text-gold">+{quest.gold}g</span>
          <button onClick={onEdit} className="ml-auto font-ui text-[9px] uppercase text-parchment/60 underline">
            edit
          </button>
        </div>

        {quest.description && (
          <p className="font-body text-lg text-parchment/70">{quest.description}</p>
        )}

        <div className="space-y-2">
          <p className="font-ui text-[10px] uppercase tracking-wide text-parchment/70">
            Steps · {p.done}/{p.total}
          </p>
          {quest.steps.map((step) => (
            <button
              key={step.id}
              disabled={completed}
              onClick={() => setStep(quest.id, step.id, !step.done)}
              className={cn(
                'flex w-full items-center gap-3 rounded-md border-2 px-3 py-2 text-left active:scale-[0.99]',
                step.done ? 'border-success bg-success/12' : 'border-wood-dark bg-black/20',
              )}
            >
              <span
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded border-2 font-ui text-xs',
                  step.done ? 'border-success bg-success text-ink' : 'border-wood-light text-transparent',
                )}
              >
                ✓
              </span>
              <span
                className={cn(
                  'font-body text-lg',
                  step.done ? 'text-parchment/55 line-through' : 'text-parchment-light',
                )}
              >
                {step.label}
              </span>
            </button>
          ))}
          {quest.steps.length === 0 && (
            <p className="font-body text-base text-parchment/40">No steps — edit to add some.</p>
          )}
        </div>
      </div>
    </Sheet>
  );
}
