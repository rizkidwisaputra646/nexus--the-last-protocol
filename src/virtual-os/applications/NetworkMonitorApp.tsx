'use client';
import { useEffect, useMemo, useState } from 'react';
import type { ComputerDef } from '@/types';
import { playSfx } from '@/lib/audio/soundEngine';
import { emitGameEvent } from '@/lib/progression/events';
import { vfs } from '@/virtual-os/filesystem/instance';
import { useVfsVersion } from './useVfs';

interface PacketRow {
  no: number;
  time: string;
  src: string;
  dst: string;
  proto: string;
  port: string;
  info: string;
  payload: string;
  suspicious?: boolean;
}

function parsePcapText(raw: string): PacketRow[] {
  const rows: PacketRow[] = [];
  const lines = raw.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  for (const line of lines) {
    const parts = line.split('|').map((p) => p.trim());
    if (parts.length < 7) continue;
    rows.push({
      no: Number(parts[0]) || rows.length + 1,
      time: parts[1],
      src: parts[2],
      dst: parts[3],
      proto: parts[4],
      port: parts[5],
      info: parts[6],
      payload: parts[7] ?? '',
      suspicious: parts[8] === 'ALERT',
    });
  }
  return rows;
}

export default function NetworkMonitorApp({ computer }: { computer: ComputerDef }) {
  const vfsVer = useVfsVersion();
  const res = useMemo(() => {
    void vfsVer;
    try {
      return { ok: true as const, content: vfs.readFile('/noc/network_capture.pcap', computer.user) };
    } catch {
      return { ok: false as const, content: '' };
    }
  }, [computer.user, vfsVer]);

  const packets = useMemo(() => (res.ok ? parsePcapText(res.content) : []), [res]);
  const [proto, setProto] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [selectedNo, setSelectedNo] = useState<number | null>(null);

  useEffect(() => {
    if (res.ok) emitGameEvent({ type: 'file-inspect', path: '/noc/network_capture.pcap' });
  }, [res.ok]);

  const filtered = packets.filter((p) => {
    if (proto !== 'ALL' && p.proto !== proto) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return `${p.src} ${p.dst} ${p.proto} ${p.port} ${p.info} ${p.payload}`.toLowerCase().includes(q);
  });

  const selected = packets.find((p) => p.no === selectedNo) ?? filtered[0] ?? null;

  return (
    <div className="flex h-full flex-col bg-[#060b14] font-mono text-xs text-[#cfe8ff]">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#1c3266] bg-[#0a1324] px-2.5 py-1.5">
        {['ALL', 'TCP', 'DNS', 'HTTP', 'TLS-CUSTOM'].map((p) => (
          <button
            key={p}
            onClick={() => { playSfx('ui_click'); setProto(p); }}
            className={`border px-2 py-0.5 text-[11px] ${proto === p ? 'border-[#37d6f0] bg-cyan-950/40 text-[#37d6f0]' : 'border-[#1c3266] text-[#6b86a8]'}`}
          >
            {p}
          </button>
        ))}
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter IP / port / payload…"
          className="ml-auto w-44 border border-[#1c3266] bg-[#050820] px-2 py-0.5 text-xs text-white outline-none focus:border-[#37d6f0]"
        />
      </div>

      {!res.ok ? (
        <div className="p-4 text-[#ff6b78]">Berkas /noc/network_capture.pcap tidak ditemukan di workstation ini.</div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto border-b border-[#1c3266]">
            <table className="w-full border-collapse text-[11px]">
              <thead className="sticky top-0 bg-[#091122] text-left text-[#6b86a8]">
                <tr className="border-b border-[#1c3266]">
                  <th className="px-2 py-1">#</th>
                  <th className="px-2 py-1">Waktu</th>
                  <th className="px-2 py-1">Sumber</th>
                  <th className="px-2 py-1">Tujuan</th>
                  <th className="px-2 py-1">Proto</th>
                  <th className="px-2 py-1">Port</th>
                  <th className="px-2 py-1">Info</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr
                    key={p.no}
                    onClick={() => { playSfx('ui_click'); setSelectedNo(p.no); }}
                    className={`cursor-pointer border-b border-[#0d1830] ${selected?.no === p.no ? 'bg-[#142952]' : p.suspicious ? 'bg-[#280e1a] hover:bg-[#381324]' : 'hover:bg-[#0d1933]'}`}
                  >
                    <td className="px-2 py-1 text-[#6b86a8]">{p.no}</td>
                    <td className="px-2 py-1 text-[#aebfd8]">{p.time}</td>
                    <td className="px-2 py-1 text-[#8cecfa]">{p.src}</td>
                    <td className={`px-2 py-1 ${p.suspicious ? 'font-bold text-[#ff6b78]' : 'text-[#8cecfa]'}`}>{p.dst}</td>
                    <td className="px-2 py-1 text-[#f0b429]">{p.proto}</td>
                    <td className="px-2 py-1 text-[#5fe39a]">{p.port}</td>
                    <td className="px-2 py-1 text-white">{p.info}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {selected && (
            <div className="h-32 overflow-y-auto bg-[#070d1a] p-2.5 text-[11px]">
              <div className="mb-1 flex items-center gap-2 font-bold text-[#37d6f0]">
                <span>Paket #{selected.no} — {selected.src} → {selected.dst}:{selected.port} ({selected.proto})</span>
                {selected.suspicious && <span className="border border-[#e03a4a] px-1.5 py-0.2 text-[10px] text-[#ff6b78]">MENCURIGAKAN</span>}
              </div>
              <pre className="whitespace-pre-wrap text-[#5fe39a]">{selected.payload}</pre>
            </div>
          )}
        </>
      )}
    </div>
  );
}
