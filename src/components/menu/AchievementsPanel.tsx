'use client';
import { Panel } from '@/components/ui';
import { ACHIEVEMENTS } from '@/data/achievements';
import { gameStore } from '@/lib/progression/state';
import { setOverlay } from '@/lib/ui/uiStore';
import { useStore } from '@/lib/utilities/store';

export default function AchievementsPanel() {
  const unlocked = useStore(gameStore, (s) => s.achievements ?? []);

  return (
    <Panel title={`Pencapaian (${unlocked.length} / ${ACHIEVEMENTS.length})`} onClose={() => setOverlay('pause')} wide>
      <div className="grid gap-2 sm:grid-cols-2">
        {ACHIEVEMENTS.map((a) => {
          const ok = unlocked.includes(a.id);
          return (
            <div key={a.id} className={`nx-slot p-3 ${ok ? 'sel border-[#5fe39a]' : 'opacity-60'}`}>
              <div className="flex items-center justify-between">
                <h3 className={`text-sm font-bold ${ok ? 'text-[#5fe39a]' : 'text-[#aebfd8]'}`}>{a.title}</h3>
                <span className="text-xs">{ok ? '✓' : '🔒'}</span>
              </div>
              <p className="mt-1 text-xs text-[#6b86a8]">{a.description}</p>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
