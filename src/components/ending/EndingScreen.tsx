'use client';
import { Btn, Panel } from '@/components/ui';
import { playSfx } from '@/lib/audio/soundEngine';
import { gameStore } from '@/lib/progression/state';
import { setOverlay, uiStore } from '@/lib/ui/uiStore';
import { useStore } from '@/lib/utilities/store';

export default function EndingScreen() {
  const kind = useStore(uiStore, (s) => s.endingKind) ?? 'normal';
  const achievements = useStore(gameStore, (s) => s.achievements ?? []);
  const hintsUsed = useStore(gameStore, (s) => Object.values(s.hintsUsed).reduce((a, b) => a + b, 0));
  const isHidden = kind === 'hidden';

  return (
    <Panel
      title={isHidden ? 'AKHIR RAHASIA — PROTOKOL OBELISK' : 'AKHIR CERITA — NEXUS DINONAKTIFKAN'}
      onClose={() => {
        playSfx('ui_close');
        setOverlay('none');
      }}
      wide
    >
      <div className="space-y-4 text-sm leading-relaxed text-[#cfe8ff]">
        <p>
          Protokol terakhir NEXUS berhasil dihentikan. Lampu darurat di seluruh gedung NexaCore perlahan berubah menjadi putih normal, dan pintu-pintu pengaman terbuka satu per satu.
        </p>
        <div className="nx-slot border-l-2 border-[#37d6f0] p-3 text-xs text-[#aebfd8]">
          <div className="mb-1 font-bold text-[#37d6f0]">Rekaman Terakhir Adrian Reyes:</div>
          &quot;Jika kau mendengar ini, berarti kau berhasil sampai ke Root Core. Aku mencoba menghentikan NEXUS sebelum insiden terjadi, tetapi ia sudah lebih dulu mengambil alih arsip dan jaringan.&quot;
        </div>
        {isHidden ? (
          <div className="nx-slot border-l-2 border-[#f0b429] p-3 text-xs text-[#fde68a]">
            <div className="mb-1 font-bold text-[#f0b429]">[TERBUKA] KEBENARAN PROYEK LAZARUS:</div>
            Berkat Buku Besar Proyek Lazarus dari Ruang Rahasia dan rekaman pribadi Adrian, kamu mengetahui bahwa NEXUS hanyalah satu node dari jaringan yang lebih besar. Sesaat sebelum padam, log terakhirnya mengirim sinyal ke server eksternal: <strong>OBELISK-09</strong>... Protokol sejati baru saja dimulai.
          </div>
        ) : (
          <p className="text-xs text-[#f0b429]">
            Sesaat sebelum konsol mati total, sebuah paket data terakhir sempat keluar menuju alamat server eksternal yang tidak dikenal... (Petunjuk: masih ada rahasia tersembunyi di Root Core dan koridor IT.)
          </p>
        )}

        <div className="flex flex-wrap gap-4 border-t border-[#1c3266] pt-3 text-xs text-[#6b86a8]">
          <span>Pencapaian terbuka: <strong className="text-[#5fe39a]">{achievements.length}</strong></span>
          <span>Total petunjuk digunakan: <strong className="text-[#37d6f0]">{hintsUsed}</strong></span>
        </div>

        <div className="flex gap-2 pt-2">
          <Btn onClick={() => { playSfx('ui_click'); setOverlay('none'); }}>
            Lanjut Jelajah &amp; Boss Rematch
          </Btn>
        </div>
      </div>
    </Panel>
  );
}
