import { useEffect, useMemo, useRef } from 'react';
import { drawFrame, grid, mirror, type Frame } from './engine';
import { PALETTE, type Palette } from './palette';

interface PixelCanvasProps {
  frames: Frame[];
  /** Rendered height in CSS px (width scales to keep aspect & integer pixels). */
  size?: number;
  fps?: number;
  palette?: Palette;
  playing?: boolean;
  flip?: boolean;
  shadow?: boolean;
  className?: string;
}

export function PixelCanvas({
  frames,
  size = 64,
  fps = 4,
  palette = PALETTE,
  playing = true,
  flip = false,
  shadow = false,
  className,
}: PixelCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  const prepared = useMemo(() => (flip ? frames.map(mirror) : frames), [frames, flip]);
  const { w, h } = useMemo(() => {
    const g = grid(prepared[0] ?? ['']);
    return { w: g.w, h: g.h };
  }, [prepared]);

  const scale = Math.max(1, Math.floor(size / h));

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    let raf = 0;
    let idx = 0;
    let last = 0;
    const interval = 1000 / fps;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (shadow) {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        const cy = (h - 1.5) * scale;
        ctx.ellipse(canvas.width / 2, cy, (w * scale) / 3.2, scale * 1.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      drawFrame(ctx, prepared[idx] ?? prepared[0], scale, palette);
    };

    const loop = (t: number) => {
      if (!last) last = t;
      if (playing && prepared.length > 1 && t - last >= interval) {
        idx = (idx + 1) % prepared.length;
        last = t;
        render();
      }
      raf = requestAnimationFrame(loop);
    };

    render();
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [prepared, palette, scale, fps, playing, shadow, w, h]);

  return (
    <canvas
      ref={ref}
      width={w * scale}
      height={h * scale}
      className={className}
      style={{ width: w * scale, height: h * scale, imageRendering: 'pixelated' }}
    />
  );
}
