import { zzfx, unlockAudio } from './zzfx';

let muted = false;
export function setSfxMuted(m: boolean): void {
  muted = m;
}
export function initAudio(): void {
  unlockAudio();
}

export type SfxName =
  | 'tap'
  | 'confirm'
  | 'coin'
  | 'levelup'
  | 'hit'
  | 'crit'
  | 'victory'
  | 'defeat'
  | 'error'
  | 'heal'
  | 'unlock';

// ZzFX parameter presets (volume, randomness, frequency, attack, sustain,
// release, shape, shapeCurve, slide, deltaSlide, pitchJump, pitchJumpTime, ...).
const PRESETS: Record<Exclude<SfxName, 'victory'>, number[]> = {
  tap: [0.35, 0, 420, 0, 0.01, 0.03, 1, 1.5],
  confirm: [0.5, 0, 600, 0, 0.03, 0.08, 1, 1.5, 0, 0, 150, 0.02],
  coin: [0.9, 0, 1675, 0.02, 0.05, 0.18, 1, 1.8, 0, 0, 640, 0.06],
  levelup: [0.55, 0, 330, 0.05, 0.2, 0.35, 1, 1.5, 5, 0, 180, 0.08],
  hit: [0.5, 0.1, 180, 0, 0.03, 0.12, 4, 1, 0, 0, 0, 0, 0, 0.6],
  crit: [0.7, 0.1, 260, 0, 0.04, 0.18, 4, 1, 0, 0, 0, 0, 0, 0.8],
  defeat: [0.6, 0, 200, 0, 0.1, 0.4, 1, 1, -4],
  error: [0.45, 0, 140, 0, 0.05, 0.1, 2, 1],
  heal: [0.4, 0, 520, 0.02, 0.08, 0.2, 0, 1, 0, 0, 260, 0.05],
  unlock: [0.5, 0, 820, 0.01, 0.05, 0.2, 0, 1, 0, 0, 420, 0.04, 0.05],
};

export function sfx(name: SfxName): void {
  if (muted) return;
  if (name === 'victory') {
    [523, 659, 784].forEach((f, i) =>
      setTimeout(() => zzfx(0.5, 0, f, 0.01, 0.08, 0.18, 1, 1.6), i * 110),
    );
    return;
  }
  const p = PRESETS[name];
  if (p) zzfx(...p);
}
