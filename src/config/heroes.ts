// Hero appearance options. Emoji are placeholders now; the polish pass swaps in
// curated CC0 character sprites keyed by the same ids (see Sprite component).
export interface HeroSprite {
  id: string;
  label: string;
  emoji: string;
}

export const HERO_SPRITES: HeroSprite[] = [
  { id: 'knight', label: 'Knight', emoji: '🤺' },
  { id: 'mage', label: 'Mage', emoji: '🧙' },
  { id: 'ranger', label: 'Ranger', emoji: '🏹' },
  { id: 'monk', label: 'Monk', emoji: '🧘' },
  { id: 'rogue', label: 'Rogue', emoji: '🥷' },
  { id: 'bard', label: 'Bard', emoji: '🎻' },
];

export const HERO_TINTS: { id: string; hex: string }[] = [
  { id: 'crimson', hex: '#c0392b' },
  { id: 'azure', hex: '#2e6fb0' },
  { id: 'amber', hex: '#d98e2b' },
  { id: 'emerald', hex: '#2e9e5b' },
  { id: 'violet', hex: '#7e57c2' },
  { id: 'gold', hex: '#f2c14e' },
];

export const HERO_SPRITE_BY_ID: Record<string, HeroSprite> = Object.fromEntries(
  HERO_SPRITES.map((h) => [h.id, h]),
);
