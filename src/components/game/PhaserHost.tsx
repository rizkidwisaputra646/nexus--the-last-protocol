'use client';
import { useEffect, useRef } from 'react';

export default function PhaserHost() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let game: { destroy(removeCanvas: boolean): void } | undefined;
    let cancelled = false;
    import('@/game/createGame').then(({ createGame }) => {
      if (cancelled || !ref.current) return;
      game = createGame(ref.current);
    });
    return () => {
      cancelled = true;
      game?.destroy(true);
    };
  }, []);
  return <div ref={ref} className="absolute inset-0" data-testid="phaser-host" />;
}
