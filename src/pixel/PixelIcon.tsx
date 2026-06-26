import { useMemo } from 'react';
import { PixelCanvas } from './PixelCanvas';
import { ICONS } from './icons';

interface Props {
  name: string;
  size?: number;
  className?: string;
}

export function PixelIcon({ name, size = 20, className }: Props) {
  const frames = useMemo(() => [ICONS[name] ?? ICONS.star], [name]);
  return <PixelCanvas frames={frames} size={size} playing={false} className={className} />;
}
