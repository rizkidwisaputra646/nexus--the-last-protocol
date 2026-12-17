'use client';
import { useState } from 'react';
import { ITEMS } from '@/data/items';
import { OBJECTIVES } from '@/data/objectives';
import { Btn, Panel } from '@/components/ui';
import { requestHint, revealedHints, visibleChallenges } from '@/challenges/engine';
import { gameStore } from '@/lib/progression/state';
import { setOverlay } from '@/lib/ui/uiStore';
import { useStore } from '@/lib/utilities/store';

type Tab = 'objectives' | 'notes' | 'evidence' | 'hints' | 'flags';
const TABS: [Tab, string][] = [
  ['objectives', 'Tujuan'],
  ['notes', 'Catatan'],
  ['evidence', 'Bukti'],
  ['hints', 'Petunjuk'],
  ['flags', 'Flag'],
];

export default function JournalPanel() {
  const state = useStore(gameStore, (s) => s);
  const [tab, setTab] = useState<Tab>('objectives');
  const evidence = state.inventory.map((id) => ITEMS[id]).filter((i) => i?.category === 'evidence');
  const challenges = visibleChallenges();
  const totalHints = Object.values(state.hintsUsed).reduce((a, b) => a + b, 0);

  return (
    <Panel title="Jurnal" onClose={() => setOverlay('none')} wide>
      <div className="mb-4 flex flex-wrap gap-2 text-xs">
        {TABS.map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} className={`nx-btn px-3 py-1 ${tab === id ? '!border-[#37d6f0] !text-[#37d6f0]' : ''}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'objectives' && (
        <ul className="space-y-1.5 text-sm" aria-label="Tujuan">
          <li className="nx-slot sel flex gap-3 p-3">
            <span className="text-[#f0b429]">◆</span>
            <div><div className="nx-title mb-0.5 !text-[#f0b429] text-xs">Saat Ini</div>{OBJECTIVES[state.objective.current]?.text}</div>
          </li>
          {[...state.objective.completed].reverse().map((id) => (
            <li key={id} className="nx-slot flex gap-3 p-3 text-[#6b86a8]">
              <span className="text-[#5fe39a]">✓</span>
              <span className="line-through decoration-[#23407a]">{OBJECTIVES[id]?.text}</span>
            </li>
          ))}
        </ul>
      )}

      {tab === 'notes' && (
        <div className="space-y-3">
          {state.journal.length === 0 && <p className="text-sm text-[#6b86a8]">Belum ada catatan. Temuan akan tercatat di sini secara otomatis.</p>}
          {[...state.journal].reverse().map((j) => (
            <article key={j.id} className="nx-slot p-3">
              <h3 className="mb-1 text-sm font-bold text-white">{j.title}</h3>
              <p className="text-sm leading-relaxed text-[#aebfd8]">{j.text}</p>
            </article>
          ))}
        </div>
      )}

      {tab === 'evidence' && (
        <div className="space-y-2">
          {evidence.length === 0 && <p className="text-sm text-[#6b86a8]">Belum ada bukti terkumpul.</p>}
          {evidence.map((e) => (
            <article key={e.id} className="nx-slot p-3 text-sm">
              <h3 className="mb-1 font-bold text-[#5fe39a]">{e.name}</h3>
              <p className="text-[#aebfd8]">{e.description}</p>
            </article>
          ))}
        </div>
      )}

      {tab === 'hints' && (
        <div className="space-y-4 text-sm">
          <p className="text-xs text-[#6b86a8]">Petunjuk bersifat opsional dan bertahap (arah, teknik, panduan rinci). Digunakan sejauh ini: {totalHints}. Menyelesaikan tanpa petunjuk membuka pencapaian &quot;Tanpa Petunjuk&quot;.</p>
          {challenges.filter((c) => !state.completedChallenges.includes(c.id)).length === 0 && <p className="text-[#6b86a8]">Tidak ada tantangan terbuka.</p>}
          {challenges
            .filter((c) => !state.completedChallenges.includes(c.id))
            .map((c) => {
              const shown = revealedHints(c.id);
              return (
                <div key={c.id} className="nx-slot p-3">
                  <h3 className="mb-2 font-bold text-white">{c.title}{c.optional && <span className="ml-2 text-[10px] text-[#f0b429]">OPSIONAL</span>}</h3>
                  {shown.map((h, i) => (
                    <p key={i} className="mb-2 border-l-2 border-[#37d6f0] pl-3 text-[#aebfd8]"><span className="text-[#37d6f0]">Petunjuk {i + 1}:</span> {h}</p>
                  ))}
                  <Btn className="!py-1 text-xs" disabled={shown.length >= 3} onClick={() => requestHint(c.id)}>
                    {shown.length >= 3 ? 'Semua petunjuk terbuka' : `Buka petunjuk ${shown.length + 1} dari 3`}
                  </Btn>
                </div>
              );
            })}
        </div>
      )}

      {tab === 'flags' && (
        <div className="space-y-2 text-sm">
          {state.obtainedFlags.length === 0 && <p className="text-[#6b86a8]">No flags captured yet.</p>}
          {state.obtainedFlags.map((f) => (
            <div key={f} className="border border-emerald-500/40 bg-emerald-950/20 p-3 font-bold text-[#5fe39a]">{f}</div>
          ))}
        </div>
      )}
    </Panel>
  );
}
