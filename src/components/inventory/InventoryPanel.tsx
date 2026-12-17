'use client';
import { useState } from 'react';
import PixelCanvas from '@/components/PixelCanvas';
import { ITEMS } from '@/data/items';
import { drawIcon, ITEM_ICON } from '@/game/art/icons';
import type { ItemCategory } from '@/types';
import { Panel } from '@/components/ui';
import { gameStore } from '@/lib/progression/state';
import { setOverlay } from '@/lib/ui/uiStore';
import { useStore } from '@/lib/utilities/store';

const TABS: { id: ItemCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'key', label: 'Kunci' },
  { id: 'evidence', label: 'Bukti' },
  { id: 'item', label: 'Item' },
];
const SLOTS = 20;

export default function InventoryPanel() {
  const inventory = useStore(gameStore, (s) => s.inventory);
  const [tab, setTab] = useState<ItemCategory | 'all'>('all');
  const [sel, setSel] = useState<string | null>(null);
  const items = inventory.map((id) => ITEMS[id]).filter((i) => i && (tab === 'all' || i.category === tab));
  const selected = sel ? ITEMS[sel] : null;
  const tone = (c: string) => (c === 'key' ? 'text-[#f0b429]' : c === 'evidence' ? 'text-[#5fe39a]' : 'text-[#6b86a8]');

  return (
    <Panel title="Inventaris" onClose={() => setOverlay('none')} wide>
      <div className="mb-3 flex items-center gap-2">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`nx-btn px-3 py-1 text-xs ${tab === t.id ? '!border-[#37d6f0] !text-[#37d6f0]' : ''}`}>{t.label}</button>
        ))}
        <span className="ml-auto text-xs text-[#6b86a8]">{inventory.length} terkumpul</span>
      </div>
      <div className="grid gap-4 md:grid-cols-[auto_1fr]">
        <div className="grid grid-cols-5 gap-1.5" role="list" aria-label="Slot item">
          {Array.from({ length: SLOTS }, (_, i) => {
            const it = items[i];
            return it ? (
              <button key={it.id} role="listitem" aria-label={it.name} title={it.name} onClick={() => setSel(it.id)} className={`nx-slot flex h-16 w-16 items-center justify-center ${sel === it.id ? 'sel' : 'hover:border-[#2c4fa8]'}`}>
                <PixelCanvas source={() => drawIcon(ITEM_ICON[it.id] ?? 'doc')} scale={3} label={it.name} />
              </button>
            ) : (
              <div key={`e${i}`} className="nx-slot h-16 w-16 opacity-50" />
            );
          })}
        </div>
        <div className="nx-slot min-h-40 p-3 text-sm leading-relaxed">
          {selected ? (
            <>
              <div className="mb-1 flex items-center gap-2">
                <h3 className="nx-title !text-white">{selected.name}</h3>
                <span className={`text-[10px] uppercase ${tone(selected.category)}`}>{selected.category}</span>
              </div>
              <p className="text-[#aebfd8]">{selected.description}</p>
            </>
          ) : (
            <p className="text-[#6b86a8]">{inventory.length ? 'Pilih item untuk membaca deskripsinya.' : 'Belum ada item. Jelajahi ruangan, ajak bicara staf, dan periksa objek.'}</p>
          )}
        </div>
      </div>
    </Panel>
  );
}
