'use client';
import { useState } from 'react';
import { playSfx } from '@/lib/audio/soundEngine';
import { emitGameEvent } from '@/lib/progression/events';
import { gameStore } from '@/lib/progression/state';
import { useStore } from '@/lib/utilities/store';

interface MailMsg {
  id: string;
  from: string;
  to: string;
  subject: string;
  time: string;
  minChapter: number;
  body: string;
}

const MAILS: MailMsg[] = [
  {
    id: 'mail_audit',
    from: 'adrian.reyes@nexacore.local',
    to: 'security-team@nexacore.local',
    subject: 'URGENT: Anomali Sesi Root',
    time: '02:14',
    minChapter: 0,
    body: 'Tim,\n\nAda sesi login tanpa lencana fisik di ruang arsip. Jangan gunakan saluran suara kantor.\nKalau sesuatu terjadi malam ini, cek workstation saya.\n\n- Adrian',
  },
  {
    id: 'mail_it_notice',
    from: 'itadmin@nexacore.local',
    to: 'all-staff@nexacore.local',
    subject: 'Gateway Internal & Port 9443',
    time: '02:29',
    minChapter: 3,
    body: 'Pemberitahuan internal:\nKami mendeteksi lalu lintas keluar menuju 10.99.4.12 pada port 9443 dari node NOC.\nAturan firewall tidak memblokirnya karena ditandai sebagai "CORE_SYNC".',
  },
  {
    id: 'mail_noc_alert',
    from: 'noc-monitor@nexacore.local',
    to: 'itadmin@nexacore.local',
    subject: 'Rekaman Paket NOC Tersimpan',
    time: '03:12',
    minChapter: 4,
    body: 'Tangkapan paket otomatis disimpan ke /noc/network_capture.pcap.\nTerdapat query DNS mencurigakan ke shadow-core.nexus.internal dan aliran TLS-CUSTOM ke 10.99.4.12:9443.',
  },
  {
    id: 'mail_adrian_core',
    from: 'adrian.reyes@nexacore.local',
    to: 'root@core.nexus.local',
    subject: 'Protokol Terakhir (Draft Terenkripsi)',
    time: '02:41',
    minChapter: 5,
    body: 'Siapa pun yang berhasil sampai ke Root Core:\n\nBiner /core/nexus_core menyimpan kunci otorisasi di fungsi AUTH_GATE.\nSaya menyembunyikan rekaman pribadi saya di direktori /core/.nexus_rec.\nJangan biarkan NEXUS menyelesaikan sinkronisasi ke OBELISK-09.',
  },
];

export default function EmailApp() {
  const chapter = useStore(gameStore, (s) => s.chapter);
  const visible = MAILS.filter((m) => chapter >= m.minChapter);
  const [selectedId, setSelectedId] = useState<string>(visible[visible.length - 1]?.id ?? MAILS[0].id);
  const selected = visible.find((m) => m.id === selectedId) ?? visible[0];

  const selectMail = (m: MailMsg) => {
    playSfx('ui_click');
    setSelectedId(m.id);
    emitGameEvent({ type: 'file-read', path: `/mail/${m.id}` });
  };

  return (
    <div className="grid h-full grid-cols-[200px_1fr] bg-[#070c13] text-xs text-[#cfe8ff]">
      <div className="overflow-y-auto border-r border-[#1c3266]">
        <div className="border-b border-[#1c3266] px-2.5 py-2 text-[11px] font-bold uppercase tracking-wider text-[#37d6f0]">
          Kotak Masuk ({visible.length})
        </div>
        {visible.map((m) => (
          <button
            key={m.id}
            onClick={() => selectMail(m)}
            className={`w-full border-b border-[#101e3d] px-2.5 py-2 text-left hover:bg-[#0d1933] ${selected?.id === m.id ? 'bg-[#12244a] text-white' : ''}`}
          >
            <div className="truncate font-semibold text-[#8cecfa]">{m.subject}</div>
            <div className="mt-0.5 flex justify-between text-[10px] text-[#6b86a8]">
              <span className="truncate">{m.from.split('@')[0]}</span>
              <span>{m.time}</span>
            </div>
          </button>
        ))}
      </div>
      <div className="flex flex-col overflow-y-auto p-3">
        {selected ? (
          <>
            <h3 className="text-sm font-bold text-white">{selected.subject}</h3>
            <div className="mt-1 border-b border-[#1c3266] pb-2 text-[11px] text-[#6b86a8]">
              <div>Dari: <span className="text-[#aebfd8]">{selected.from}</span></div>
              <div>Kepada: <span className="text-[#aebfd8]">{selected.to}</span> • {selected.time}</div>
            </div>
            <pre className="mt-3 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#dbeafe]">
              {selected.body}
            </pre>
          </>
        ) : (
          <p className="text-[#6b86a8]">Tidak ada pesan.</p>
        )}
      </div>
    </div>
  );
}
