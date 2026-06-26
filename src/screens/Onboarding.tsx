import { useState } from 'react';
import { Button, Field, Panel, TextInput } from '@/components/ui';
import { PixelCanvas } from '@/pixel/PixelCanvas';
import { heroIdleFrames } from '@/pixel/hero';
import { tintedPalette } from '@/pixel/palette';
import { HERO_TINTS } from '@/config/heroes';
import { useGame } from '@/store/gameStore';
import { cn } from '@/lib/cn';

export default function Onboarding() {
  const onboard = useGame((s) => s.onboard);
  const gameName = useGame((s) => s.state?.settings.gameName) ?? 'Realm of Resolve';
  const [name, setName] = useState('');
  const [tint, setTint] = useState('#f2c14e');

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col gap-4 px-5 py-8 pad-safe-top pad-safe-bottom">
      <div className="text-center">
        <h1 className="font-display text-xl leading-relaxed text-gold text-shadow-pixel">{gameName}</h1>
        <p className="mt-2 font-body text-xl text-parchment/70">
          Forge a hero. Every real-life win makes them stronger — and they’ll visibly grow.
        </p>
      </div>

      <Panel parchment className="flex flex-col items-center">
        <PixelCanvas frames={heroIdleFrames({ build: 0, scholar: 0 })} size={120} fps={2} palette={tintedPalette(tint)} shadow />
        <p className="mt-1 font-display text-[10px] text-wood-dark">{name.trim() || 'Your Hero'}</p>
        <p className="font-ui text-[9px] uppercase text-wood">Novice · Lv 1</p>
      </Panel>

      <Field label="Hero name">
        <TextInput
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name your hero…"
          maxLength={20}
          autoFocus
        />
      </Field>

      <div>
        <p className="mb-1 font-ui text-[10px] uppercase tracking-wide text-parchment/70">Tunic color</p>
        <div className="grid grid-cols-6 gap-1.5">
          {HERO_TINTS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTint(t.hex)}
              className={cn(
                'aspect-square rounded-md border-2 active:scale-90',
                tint === t.hex ? 'border-parchment-light' : 'border-wood-dark',
              )}
              style={{ backgroundColor: t.hex }}
              aria-label={t.id}
            />
          ))}
        </div>
      </div>

      <div className="mt-auto pt-2">
        <Button
          variant="gold"
          full
          disabled={!name.trim()}
          onClick={() => onboard(name, { spriteSet: 'hero', tint })}
        >
          Begin your journey
        </Button>
      </div>
    </div>
  );
}
