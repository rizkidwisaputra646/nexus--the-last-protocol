'use client';
import dynamic from 'next/dynamic';
import { useEffect } from 'react';
import MainMenu from '@/components/menu/MainMenu';
import PauseMenu from '@/components/menu/PauseMenu';
import SettingsPanel from '@/components/menu/SettingsPanel';
import AchievementsPanel from '@/components/menu/AchievementsPanel';
import DialogueBox from '@/components/dialogue/DialogueBox';
import InventoryPanel from '@/components/inventory/InventoryPanel';
import JournalPanel from '@/components/journal/JournalPanel';
import Desktop from '@/components/computer/Desktop';
import CombatArena from '@/components/combat/CombatArena';
import EndingScreen from '@/components/ending/EndingScreen';
import Hud from './Hud';
import Toasts from './Toasts';
import { useHotkeys } from './useHotkeys';
import { setMusicTrack, unlockAudio } from '@/lib/audio/soundEngine';
import { gameStore } from '@/lib/progression/state';
import { loadSettingsFromDb } from '@/lib/progression/session';
import { uiStore } from '@/lib/ui/uiStore';
import { useStore } from '@/lib/utilities/store';

const PhaserHost = dynamic(() => import('./PhaserHost'), { ssr: false });

export default function GameRoot() {
  const screen = useStore(uiStore, (s) => s.screen);
  const overlay = useStore(uiStore, (s) => s.overlay);
  const combatEncounterId = useStore(uiStore, (s) => s.combatEncounterId);
  const chapter = useStore(gameStore, (s) => s.chapter);
  const ready = useStore(uiStore, (s) => s.sceneReady);
  useHotkeys();

  useEffect(() => {
    void loadSettingsFromDb();
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    if (screen === 'menu') {
      setMusicTrack('menu');
    } else if (overlay === 'ending') {
      setMusicTrack('victory');
    } else if (overlay === 'combat') {
      setMusicTrack(combatEncounterId?.startsWith('nexus_boss') ? 'boss' : 'combat');
    } else if (chapter === 0) {
      setMusicTrack('tense');
    } else {
      setMusicTrack('explore');
    }
  }, [screen, overlay, combatEncounterId, chapter]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#05080d]">
      {screen === 'game' && (
        <>
          <PhaserHost />
          {!ready && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#060a1c]" data-testid="loading">
              <span className="nx-title text-sm">Memuat NEXUS<span className="bob inline-block"> ...</span></span>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 z-[5]" style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(2,4,16,0.5) 100%)' }} />
          {chapter === 0 && <div className="emergency pointer-events-none absolute inset-0 z-[5]" />}
          <Hud />
          {ready && overlay === 'dialogue' && <DialogueBox />}
          {overlay === 'inventory' && <InventoryPanel />}
          {overlay === 'journal' && <JournalPanel />}
          {overlay === 'computer' && <Desktop />}
          {overlay === 'combat' && <CombatArena />}
          {overlay === 'ending' && <EndingScreen />}
          {overlay === 'achievements' && <AchievementsPanel />}
          {overlay === 'pause' && <PauseMenu />}
        </>
      )}
      {screen === 'menu' && <MainMenu />}
      {overlay === 'settings' && <SettingsPanel />}
      <Toasts />
    </main>
  );
}
