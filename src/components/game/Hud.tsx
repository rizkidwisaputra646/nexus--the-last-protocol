'use client';
import PixelCanvas from '@/components/PixelCanvas';
import { OBJECTIVES } from '@/data/objectives';
import { drawPortrait } from '@/game/art/characters';
import { gameStore, settingsStore } from '@/lib/progression/state';
import { useStore } from '@/lib/utilities/store';
import { keyLabel } from '@/lib/utilities/keys';
import InteractBubble from './InteractBubble';
import Minimap from './Minimap';

const CHAPTER_NAMES = [
  'Prolog: Insiden',
  'Bab 1: Berkas yang Hilang',
  'Bab 2: Jejak Digital',
  'Bab 3: Gerbang Retak',
  'Bab 4: Lalu Lintas Senyap',
  'Bab 5: Akar Kebenaran',
];

export default function Hud() {
  const objective = useStore(gameStore, (s) => s.objective.current);
  const chapter = useStore(gameStore, (s) => s.chapter);
  const hp = useStore(gameStore, (s) => s.player.hp);
  const maxHp = useStore(gameStore, (s) => s.player.maxHp);
  const inv = useStore(settingsStore, (s) => s.keys.inventory);
  const jr = useStore(settingsStore, (s) => s.keys.journal);

  return (
    <div className="pointer-events-none absolute inset-0 z-10 select-none">
      {/* player card */}
      <div className="nx-panel absolute left-3 top-3 flex w-72 gap-3 p-2">
        <div className="nx-slot shrink-0 overflow-hidden" style={{ width: 62, height: 62 }}>
          <PixelCanvas source={() => drawPortrait('player')} scale={3} crop={{ x: 2, y: 0, w: 20, h: 20 }} label="Your portrait" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="nx-title truncate text-sm text-white">Analis</div>
          <div className="relative mt-1 h-4 border border-[#04061a] bg-[#2a0d1c]">
            <div className="h-full bg-[#c0283a]" style={{ width: `${(hp / maxHp) * 100}%` }} />
            <span className="font-ui absolute inset-0 flex items-center justify-center text-[11px] font-bold text-white">{hp} / {maxHp}</span>
          </div>
          <div className="mt-1.5 text-[11px] leading-tight text-[#6b86a8]">{CHAPTER_NAMES[chapter] ?? `Bab ${chapter}`}</div>
        </div>
      </div>

      {/* objective */}
      <div className="nx-panel absolute right-3 top-3 flex w-72 gap-2 p-2.5">
        <span className="mt-0.5 text-lg leading-none text-[#f0b429]">◆</span>
        <div>
          <div className="font-ui text-sm font-bold text-[#f0b429]">Tujuan Utama:</div>
          <div className="text-[13px] leading-snug text-[#cfe8ff]">{OBJECTIVES[objective]?.text ?? ''}</div>
        </div>
      </div>

      <InteractBubble />
      <Minimap />

      <div className="absolute bottom-2 right-3 flex gap-3 text-[11px] text-[#6b86a8]">
        <span>[{keyLabel(inv)}] Inventaris</span>
        <span>[{keyLabel(jr)}] Jurnal</span>
        <span>[Esc] Jeda</span>
      </div>
    </div>
  );
}
