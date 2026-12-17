'use client';
import { useEffect, useRef } from 'react';

/** Renders a procedurally drawn pixel-art canvas at an integer scale with no smoothing. */
export default function PixelCanvas({
  source,
  scale = 2,
  className = '',
  crop,
  label,
}: {
  source: () => HTMLCanvasElement;
  scale?: number;
  className?: string;
  crop?: { x: number; y: number; w: number; h: number };
  label?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const src = source();
    const c = crop ?? { x: 0, y: 0, w: src.width, h: src.height };
    el.width = c.w * scale;
    el.height = c.h * scale;
    const g = el.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, el.width, el.height);
    g.drawImage(src, c.x, c.y, c.w, c.h, 0, 0, el.width, el.height);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scale, label]);
  return <canvas ref={ref} className={className} style={{ imageRendering: 'pixelated' }} role="img" aria-label={label} />;
}
