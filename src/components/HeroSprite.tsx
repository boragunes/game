import { useMemo } from 'react';
import { PixelCanvas } from '@/pixel/PixelCanvas';
import { heroIdleFrames, lookFromState } from '@/pixel/hero';
import { tintedPalette } from '@/pixel/palette';
import type { Frame } from '@/pixel/engine';
import { categoryLevel } from '@/game/core';
import { useGame } from '@/store/gameStore';

interface Props {
  size?: number;
  playing?: boolean;
  shadow?: boolean;
  flip?: boolean;
  /** Override the animation frames (e.g. activity/attack animations). */
  framesOverride?: Frame[];
  fps?: number;
}

/** The evolving hero, driven by Sports physique + Academics scholar level. */
export function HeroSprite({ size = 64, playing = true, shadow = false, flip = false, framesOverride, fps = 2 }: Props) {
  const sportsXp = useGame((s) => s.state?.statXp.sports ?? 0);
  const acadXp = useGame((s) => s.state?.statXp.academics ?? 0);
  const tint = useGame((s) => s.state?.hero.appearance.tint);

  const look = useMemo(
    () => lookFromState(categoryLevel(sportsXp), categoryLevel(acadXp)),
    [sportsXp, acadXp],
  );
  const frames = useMemo(() => framesOverride ?? heroIdleFrames(look), [framesOverride, look]);
  const palette = useMemo(() => tintedPalette(tint), [tint]);

  return <PixelCanvas frames={frames} size={size} fps={fps} playing={playing} shadow={shadow} flip={flip} palette={palette} />;
}
