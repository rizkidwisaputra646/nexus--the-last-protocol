'use client';
import { useEffect, useRef } from 'react';
import { MAP_H, MAP_W, TILE, buildGrid } from '@/data/chapters/world';
import { DOOR_CELLS } from '@/data/chapters/world';
import { P } from '@/game/art/palette';
import { anchors } from '@/game/systems/anchors';
import { gameStore } from '@/lib/progression/state';
import { useStore } from '@/lib/utilities/store';

const S = 3; // pixels per tile
const ZONE: Record<string, string> = { office: P.navy600, lab: '#0e5f7d', archive: '#4b1d63', it: '#14506a', noc: '#243a9a', core: '#5a1628', secret: '#3d4c1c' };
const DOOR_IDS = ['lab_door', 'archive_door', 'it_door', 'noc_door', 'core_door', 'secret_door'];

export default function Minimap() {
  const unlocked = useStore(gameStore, (s) => s.unlockedDoors.join(','));
  const base = useRef<HTMLCanvasElement>(null);
  const dot = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const c = base.current;
    if (!c) return;
    const g = c.getContext('2d')!;
    g.clearRect(0, 0, c.width, c.height);
    const grid = buildGrid();
    grid.forEach((row, y) =>
      row.forEach((cell, x) => {
        if (cell.kind === 'floor') { g.fillStyle = ZONE[cell.zone]; g.fillRect(x * S, y * S, S, S); }
        else if (cell.kind === 'wall') { g.fillStyle = P.steel600; g.fillRect(x * S, y * S, S, S); }
      }),
    );
    DOOR_CELLS.forEach((d, i) => {
      g.fillStyle = unlocked.split(',').includes(DOOR_IDS[i]) ? P.green400 : P.red500;
      g.fillRect(d.x * S, d.y * S, S, S);
    });
  }, [unlocked]);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const el = dot.current;
      if (el) el.style.transform = `translate(${(anchors.player.x / TILE) * S - 2}px, ${(anchors.player.y / TILE) * S - 2}px)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="nx-panel absolute bottom-7 right-3 p-1.5" aria-label="Minimap" role="img">
      <div className="relative" style={{ width: MAP_W * S, height: MAP_H * S }}>
        <canvas ref={base} width={MAP_W * S} height={MAP_H * S} />
        <span ref={dot} className="absolute left-0 top-0 h-[5px] w-[5px] bg-[#8cecfa] outline outline-1 outline-[#04061a]" />
      </div>
    </div>
  );
}
