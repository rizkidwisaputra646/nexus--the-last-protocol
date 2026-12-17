'use client';
import { useState } from 'react';
import { Btn, Panel } from '@/components/ui';
import { quitToMenu } from '@/lib/progression/session';
import { saveNow } from '@/lib/storage/autosave';
import { pushToast, setOverlay, uiStore } from '@/lib/ui/uiStore';

export default function PauseMenu() {
  const [busy, setBusy] = useState(false);
  return (
    <Panel title="Jeda" onClose={() => setOverlay('none')}>
      <div className="mx-auto flex w-64 flex-col gap-2">
        <Btn onClick={() => setOverlay('none')}>Lanjutkan</Btn>
        <Btn
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const ok = await saveNow();
            pushToast(ok ? 'Permainan disimpan' : 'Gagal menyimpan: penyimpanan tidak tersedia');
            setBusy(false);
          }}
        >
          Simpan Permainan
        </Btn>
        <Btn onClick={() => setOverlay('achievements')}>Pencapaian</Btn>
        <Btn onClick={() => { uiStore.set((s) => ({ ...s, settingsFrom: 'pause' })); setOverlay('settings'); }}>Pengaturan</Btn>
        <Btn onClick={() => quitToMenu()}>Simpan &amp; Keluar ke Menu</Btn>
      </div>
      <p className="mt-4 text-center text-xs text-[#6b86a8]">Progres juga disimpan secara otomatis.</p>
    </Panel>
  );
}
