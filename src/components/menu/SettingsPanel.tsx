'use client';
import { useEffect, useState } from 'react';
import { Btn, Panel } from '@/components/ui';
import { DEFAULT_KEYS, settingsStore } from '@/lib/progression/state';
import { updateSettings } from '@/lib/progression/session';
import { deleteSaves } from '@/lib/storage/db';
import { pushToast, setOverlay, uiStore } from '@/lib/ui/uiStore';
import { keyLabel } from '@/lib/utilities/keys';
import { useStore } from '@/lib/utilities/store';
import type { KeyAction } from '@/types';

const ACTIONS: [KeyAction, string][] = [
  ['up', 'Gerak atas'],
  ['down', 'Gerak bawah'],
  ['left', 'Gerak kiri'],
  ['right', 'Gerak kanan'],
  ['interact', 'Interaksi'],
  ['inventory', 'Inventaris'],
  ['journal', 'Jurnal'],
];

export default function SettingsPanel() {
  const settings = useStore(settingsStore, (s) => s);
  const keys = settings.keys;
  const sfxVolume = settings.sfxVolume ?? 0.65;
  const musicVolume = settings.musicVolume ?? 0.4;
  const muted = settings.muted ?? false;
  const typewriter = settings.typewriter ?? true;
  const [listening, setListening] = useState<KeyAction | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const from = uiStore.get().settingsFrom;
  const screen = useStore(uiStore, (s) => s.screen);

  useEffect(() => {
    if (!listening) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') return setListening(null);
      const clash = (Object.keys(keys) as KeyAction[]).find((a) => a !== listening && keys[a] === e.code);
      if (clash) {
        pushToast(`${keyLabel(e.code)} sudah digunakan untuk "${clash}"`);
        return;
      }
      void updateSettings({ keys: { ...keys, [listening]: e.code } });
      setListening(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [listening, keys]);

  const back = () => setOverlay(from === 'pause' ? 'pause' : 'none');

  return (
    <Panel title="Pengaturan" onClose={listening ? undefined : back}>
      <h3 className="mb-2 text-xs uppercase tracking-widest text-[#6b86a8]">Audio &amp; Tampilan</h3>
      <div className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="flex items-center justify-between border border-[#1c3266] px-3 py-2 text-sm">
          <span>Volume SFX ({Math.round(sfxVolume * 100)}%)</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(sfxVolume * 100)}
            onChange={(e) => void updateSettings({ ...settings, sfxVolume: Number(e.target.value) / 100 })}
            className="w-28 accent-[#37d6f0]"
          />
        </div>
        <div className="flex items-center justify-between border border-[#1c3266] px-3 py-2 text-sm">
          <span>Volume Musik ({Math.round(musicVolume * 100)}%)</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(musicVolume * 100)}
            onChange={(e) => void updateSettings({ ...settings, musicVolume: Number(e.target.value) / 100 })}
            className="w-28 accent-[#37d6f0]"
          />
        </div>
        <div className="flex items-center justify-between border border-[#1c3266] px-3 py-2 text-sm">
          <span>Bisukan Semua Audio</span>
          <button
            onClick={() => void updateSettings({ ...settings, muted: !muted })}
            className={`min-w-20 border px-2 py-0.5 text-xs ${muted ? 'border-[#e03a4a] text-[#ff6b78]' : 'border-[#2c4fa8] text-[#5fe39a]'}`}
          >
            {muted ? 'Nonaktif' : 'Aktif'}
          </button>
        </div>
        <div className="flex items-center justify-between border border-[#1c3266] px-3 py-2 text-sm">
          <span>Efek Ketik Dialog</span>
          <button
            onClick={() => void updateSettings({ ...settings, typewriter: !typewriter })}
            className={`min-w-20 border px-2 py-0.5 text-xs ${typewriter ? 'border-[#2c4fa8] text-[#37d6f0]' : 'border-[#1c3266] text-[#6b86a8]'}`}
          >
            {typewriter ? 'Aktif' : 'Mati'}
          </button>
        </div>
      </div>

      <h3 className="mb-2 text-xs uppercase tracking-widest text-[#6b86a8]">Kontrol (tombol panah selalu aktif untuk bergerak)</h3>
      <div className="mb-4 grid grid-cols-1 gap-1 sm:grid-cols-2">
        {ACTIONS.map(([a, label]) => (
          <div key={a} className="flex items-center justify-between border border-[#1c3266] px-3 py-1.5 text-sm">
            <span>{label}</span>
            <button
              onClick={() => setListening(a)}
              className={`min-w-20 border px-2 py-0.5 text-xs ${listening === a ? 'border-amber-300 text-[#f0b429]' : 'border-[#2c4fa8] text-[#37d6f0] hover:border-[#37d6f0]'}`}
            >
              {listening === a ? 'tekan tombol…' : keyLabel(keys[a])}
            </button>
          </div>
        ))}
      </div>
      <div className="mb-6 flex gap-2">
        <Btn className="!py-1 text-xs" onClick={() => updateSettings({ ...settings, keys: { ...DEFAULT_KEYS } })}>Reset kontrol</Btn>
      </div>
      {screen === 'menu' && (
        <>
          <h3 className="mb-2 text-xs uppercase tracking-widest text-[#6b86a8]">Data Simpanan</h3>
          {!confirmDelete ? (
            <Btn className="!py-1 text-xs" onClick={() => setConfirmDelete(true)}>Hapus data simpanan…</Btn>
          ) : (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#ff6b78]">Hapus permanen data simpanan?</span>
              <Btn className="!py-1" onClick={async () => { await deleteSaves().catch(() => {}); setConfirmDelete(false); pushToast('Simpanan dihapus. Muat ulang halaman untuk memperbarui menu.'); }}>Hapus</Btn>
              <Btn className="!py-1" onClick={() => setConfirmDelete(false)}>Batal</Btn>
            </div>
          )}
        </>
      )}
      <div className="mt-6"><Btn onClick={back}>Kembali</Btn></div>
    </Panel>
  );
}
