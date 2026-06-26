import { useRef, useState, type ChangeEvent } from 'react';
import { PageTitle } from '@/components/PageTitle';
import { Panel, Button, Toggle, Field, TextInput, Sheet, IconPicker } from '@/components/ui';
import { TaskIcon } from '@/components/TaskIcon';
import { PixelCanvas } from '@/pixel/PixelCanvas';
import { PixelIcon } from '@/pixel/PixelIcon';
import { heroIdleFrames, lookFromState } from '@/pixel/hero';
import { tintedPalette } from '@/pixel/palette';
import { categoryLevel } from '@/game/core';
import { useGame } from '@/store/gameStore';
import { catList } from '@/game/views';
import { HERO_TINTS } from '@/config/heroes';
import { enablePush, sendTestNotification, pushSupported } from '@/lib/push';
import { getSupabase } from '@/lib/supabase';
import { todayStr } from '@/lib/date';
import type { CategoryKey, GameState } from '@/types';
import { cn } from '@/lib/cn';

function HeroSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const state = useGame((s) => s.state);
  const onboard = useGame((s) => s.onboard);
  const [name, setName] = useState(state?.hero.name ?? '');
  const [tint, setTint] = useState(state?.hero.appearance.tint ?? '#f2c14e');
  if (!state) return null;
  const look = lookFromState(categoryLevel(state.statXp.sports), categoryLevel(state.statXp.academics));
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Customize Hero"
      footer={
        <Button
          variant="gold"
          full
          disabled={!name.trim()}
          onClick={() => {
            onboard(name, { spriteSet: 'hero', tint });
            onClose();
          }}
        >
          Save
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex justify-center">
          <PixelCanvas frames={heroIdleFrames(look)} size={110} fps={2} palette={tintedPalette(tint)} shadow />
        </div>
        <Field label="Name">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} maxLength={20} />
        </Field>
        <div>
          <p className="mb-1 font-ui text-[10px] uppercase text-parchment/70">Tunic color</p>
          <div className="grid grid-cols-6 gap-1.5">
            {HERO_TINTS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTint(t.hex)}
                className={cn('aspect-square rounded-md border-2 active:scale-90', tint === t.hex ? 'border-parchment-light' : 'border-wood-dark')}
                style={{ backgroundColor: t.hex }}
              />
            ))}
          </div>
        </div>
        <p className="font-body text-base text-parchment/45">
          Your hero’s look evolves automatically as your Sports & Academics levels rise.
        </p>
      </div>
    </Sheet>
  );
}

function CategorySheet({ ckey, onClose }: { ckey: CategoryKey | null; onClose: () => void }) {
  const state = useGame((s) => s.state);
  const rename = useGame((s) => s.renameCategory);
  const cat = state && ckey ? catList(state).find((c) => c.key === ckey) : null;
  const [name, setName] = useState(cat?.displayName ?? '');
  const [icon, setIcon] = useState(cat?.displayIcon ?? 'star');
  if (!ckey || !cat) return null;
  return (
    <Sheet
      open={!!ckey}
      onClose={onClose}
      title={`Rename ${cat.statName} area`}
      footer={
        <Button
          variant="gold"
          full
          onClick={() => {
            rename(ckey, { name: name.trim() || cat.name, icon });
            onClose();
          }}
        >
          Save
        </Button>
      }
    >
      <div className="space-y-4">
        <Field label="Name">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} maxLength={20} />
        </Field>
        <Field label="Icon">
          <IconPicker value={icon} onChange={setIcon} />
        </Field>
      </div>
    </Sheet>
  );
}

export default function Settings() {
  const state = useGame((s) => s.state);
  const update = useGame((s) => s.updateSettings);
  const hardReset = useGame((s) => s.hardReset);
  const importState = useGame((s) => s.importState);
  const loadPlan = useGame((s) => s.loadPlan);
  const pushToast = useGame((s) => s.pushToast);
  const repoMode = useGame((s) => s.repoMode);

  const [heroOpen, setHeroOpen] = useState(false);
  const [catKey, setCatKey] = useState<CategoryKey | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!state) return null;
  const { settings } = state;

  function exportSave() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `realm-of-resolve-${todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function onImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as GameState;
        void importState(parsed);
      } catch {
        pushToast('Could not read that file.', 'bad');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  async function toggleNotifications(on: boolean) {
    if (on) {
      const res = await enablePush();
      pushToast(res.message, res.ok ? 'good' : 'bad');
      if (res.ok) update({ notificationsEnabled: true });
    } else {
      update({ notificationsEnabled: false });
    }
  }

  return (
    <div className="space-y-5">
      <PageTitle title="Settings" />

      {/* Hero */}
      <section className="space-y-2">
        <p className="px-1 font-display text-[10px] uppercase text-parchment/80">Hero</p>
        <Button full onClick={() => setHeroOpen(true)}>
          <PixelIcon name="person" size={14} /> Customize Hero
        </Button>
      </section>

      {/* Game */}
      <section className="space-y-2">
        <p className="px-1 font-display text-[10px] uppercase text-parchment/80">Game</p>
        <Field label="Game name">
          <TextInput value={settings.gameName} maxLength={28} onChange={(e) => update({ gameName: e.target.value })} />
        </Field>
        <Toggle label="Sound effects" checked={settings.sfxEnabled} onChange={(v) => update({ sfxEnabled: v })} />
      </section>

      {/* Reminders */}
      <section className="space-y-2">
        <p className="px-1 font-display text-[10px] uppercase text-parchment/80">Reminders</p>
        <Toggle
          label="Daily push reminders"
          hint={pushSupported() ? 'Add to Home Screen for iOS notifications.' : 'Not supported in this browser.'}
          checked={settings.notificationsEnabled}
          onChange={(v) => void toggleNotifications(v)}
        />
        <Field label="Reminder time">
          <TextInput type="time" value={settings.reminderTime} onChange={(e) => update({ reminderTime: e.target.value })} />
        </Field>
        {settings.notificationsEnabled && (
          <Button variant="ghost" full onClick={() => void sendTestNotification()}>
            Send test notification
          </Button>
        )}
      </section>

      {/* Categories */}
      <section className="space-y-2">
        <p className="px-1 font-display text-[10px] uppercase text-parchment/80">Life Areas</p>
        <div className="space-y-1.5">
          {catList(state).map((c) => (
            <button
              key={c.key}
              onClick={() => setCatKey(c.key)}
              className="flex w-full items-center gap-3 rounded-md border-2 border-wood-dark bg-black/20 px-3 py-2 text-left active:scale-[0.99]"
            >
              <TaskIcon icon={c.displayIcon} size={20} />
              <span className="flex-1 font-body text-lg text-parchment-light">{c.displayName}</span>
              <span className="font-ui text-[9px] uppercase text-parchment/45">{c.statName} · rename ›</span>
            </button>
          ))}
        </div>
      </section>

      {/* Data & cloud */}
      <section className="space-y-2">
        <p className="px-1 font-display text-[10px] uppercase text-parchment/80">Data</p>
        <Panel className="font-body text-base text-parchment/60">
          Storage: <span className="text-gold">{repoMode === 'cloud' ? 'Cloud (synced)' : 'On-device'}</span>.
          {repoMode === 'local' && ' Cloud sync across devices activates after deployment setup.'}
        </Panel>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={exportSave}>Export</Button>
          <Button onClick={() => fileRef.current?.click()}>Import</Button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onImportFile} />
        <Button
          full
          onClick={() => {
            if (window.confirm('Replace your habits, quests & rewards with the curated real-life plan? (Hero level, gold and history are kept.)')) loadPlan();
          }}
        >
          Load real-life plan
        </Button>
        <Button
          variant="danger"
          full
          onClick={() => {
            if (window.confirm('Erase ALL progress and start over? This cannot be undone.')) void hardReset();
          }}
        >
          Reset everything
        </Button>
        {repoMode === 'cloud' && (
          <Button variant="ghost" full onClick={() => void getSupabase()?.auth.signOut()}>
            Sign out
          </Button>
        )}
      </section>

      <p className="pb-4 text-center font-ui text-[8px] uppercase tracking-widest text-parchment/30">
        Realm of Resolve · v{state.version}.0
      </p>

      <HeroSheet open={heroOpen} onClose={() => setHeroOpen(false)} />
      <CategorySheet ckey={catKey} onClose={() => setCatKey(null)} />
    </div>
  );
}
