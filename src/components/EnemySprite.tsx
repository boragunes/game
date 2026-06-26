import { useMemo } from 'react';
import { PixelCanvas } from '@/pixel/PixelCanvas';
import { enemyFrames } from '@/pixel/enemies';

interface Props {
  enemyId: string;
  size?: number;
  playing?: boolean;
  shadow?: boolean;
}

export function EnemySprite({ enemyId, size = 64, playing = true, shadow = false }: Props) {
  const frames = useMemo(() => enemyFrames(enemyId), [enemyId]);
  return <PixelCanvas frames={frames} size={size} fps={2} playing={playing} shadow={shadow} />;
}
