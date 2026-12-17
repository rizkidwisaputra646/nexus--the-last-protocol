'use client';
import { useEffect, useState } from 'react';
import PixelCanvas from '@/components/PixelCanvas';
import { Btn, Panel } from '@/components/ui';
import { drawCharacter } from '@/game/art/characters';
import { drawFloorPattern, drawLogo } from '@/game/art/tiles';
import { hasSave } from '@/lib/storage/db';
import { continueGame, startNewGame } from '@/lib/progression/session';
import { setOverlay, uiStore } from '@/lib/ui/uiStore';

export default function MainMenu() {
  const [canContinue, setCanContinue] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const [credits, setCredits] = useState(false);
  const [note, setNote] = useState('');
  const [bg, setBg] = useState('');

  useEffect(() => {
    hasSave().then(setCanContinue);
    setBg(drawFloorPattern().toDataURL());
  }, []);

  const onContinue = async () => {
    const status = await continueGame();
    if (status === 'corrupt') {
      setNote('Data simpanan rusak dan tidak dapat dipulihkan. Mulai permainan baru.');
      setCanContinue(false);
    }
  };

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center overflow-y-auto bg-[#060a1c]">
      <div className="pointer-events-none absolute inset-0 opacity-40" style={{ backgroundImage: bg ? `url(${bg})` : undefined, backgroundSize: '128px 128px', imageRendering: 'pixelated' }} />
      <div className="pointer-events-none absolute inset-0 bg-[#060a1c]/70" />
      <div className="relative flex flex-col items-center py-6 text-center">
        <p className="font-ui mb-3 text-xs font-semibold uppercase tracking-[0.5em] text-[#e03a4a]">Fasilitas NexaCore // Lockdown Level 3</p>
        <PixelCanvas source={drawLogo} scale={2} label="Lambang Nexus" />
        <h1 className="font-ui mt-2 text-6xl font-bold tracking-[0.25em] text-white">NEXUS</h1>
        <p className="nx-title mt-1 text-lg !tracking-[0.5em]">The Last Protocol</p>

        <div className="mt-8 flex w-64 flex-col gap-2">
          <Btn onClick={onContinue} disabled={!canContinue}>Lanjutkan</Btn>
          {!confirmNew ? (
            <Btn onClick={() => (canContinue ? setConfirmNew(true) : startNewGame())}>Permainan Baru</Btn>
          ) : (
            <div className="nx-panel p-3 text-xs">
              <p className="mb-2 text-[#ff6b78]">Ini akan menimpa data simpanan yang ada. Lanjutkan?</p>
              <div className="flex gap-2">
                <Btn className="flex-1 !py-1" onClick={() => startNewGame()}>Ya, mulai ulang</Btn>
                <Btn className="flex-1 !py-1" onClick={() => setConfirmNew(false)}>Batal</Btn>
              </div>
            </div>
          )}
          <Btn onClick={() => { uiStore.set((s) => ({ ...s, settingsFrom: 'menu' })); setOverlay('settings'); }}>Pengaturan</Btn>
          <Btn onClick={() => setCredits(true)}>Kredit</Btn>
        </div>
        {note && <p className="mt-4 max-w-xs text-xs text-[#f0b429]">{note}</p>}

        <div className="mt-8 flex items-end gap-2" aria-hidden>
          {['player', 'maya', 'rafi', 'lina'].map((l) => <PixelCanvas key={l} source={() => drawCharacter(l, 'down', 0)} scale={4} label={l} />)}
        </div>
        <p className="mt-4 text-[11px] text-[#6b86a8]">Berjalan sepenuhnya di browser Anda. Tanpa server, tanpa akun.</p>
      </div>
      {credits && (
        <Panel title="Kredit" onClose={() => setCredits(false)}>
          <p className="text-sm leading-relaxed">
            <strong className="text-[#37d6f0]">Dibuat oleh: Rizki Dwi Saputra</strong>
            <br />
            <br />
            NEXUS: The Last Protocol — Edisi Lengkap (Prolog + Bab 1–5 + Final Boss).
            <br />
            Dibangun dengan Next.js, Phaser 3, React, Tailwind CSS, IndexedDB, dan Web Audio API. Seluruh aset visual dan audio dihasilkan secara prosedural.
            Terminal virtual adalah simulasi aman dan tidak pernah menyentuh sistem asli Anda.
          </p>
        </Panel>
      )}
    </div>
  );
}
