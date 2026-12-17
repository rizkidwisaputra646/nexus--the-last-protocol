'use client';
import { useEffect, useMemo, useState } from 'react';
import type { ComputerDef } from '@/types';
import { playSfx } from '@/lib/audio/soundEngine';
import { emitGameEvent } from '@/lib/progression/events';
import { vfs } from '@/virtual-os/filesystem/instance';
import { type VDir } from '@/virtual-os/filesystem/vfs';
import { useVfsVersion } from './useVfs';

type ViewMode = 'hex' | 'strings' | 'disasm';

function listAllFiles(dir: VDir, prefix = ''): string[] {
  const out: string[] = [];
  for (const [name, child] of Object.entries(dir.children)) {
    const p = `${prefix}/${name}`.replace('//', '/');
    if (child.type === 'file') out.push(p);
    else out.push(...listAllFiles(child, p));
  }
  return out;
}

function evalHexXor(hexInput: string, xorKeyInput: string): { ascii: string; xorAscii: string; dec: string } {
  const tokens = hexInput
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean);
  if (!tokens.length) return { ascii: '', xorAscii: '', dec: '' };
  const single = tokens.length === 1 ? tokens[0].replace(/^0x/i, '') : null;
  const dec = single && /^[0-9a-f]+$/i.test(single) ? String(parseInt(single, 16)) : '';
  const keyClean = xorKeyInput.trim().replace(/^0x/i, '');
  const key = /^[0-9a-f]{1,2}$/i.test(keyClean) ? parseInt(keyClean, 16) : 0;

  const bytes: number[] = [];
  for (const t of tokens) {
    const clean = t.replace(/^0x/i, '');
    if (/^[0-9a-f]{1,2}$/i.test(clean)) bytes.push(parseInt(clean, 16));
  }
  const toStr = (arr: number[]) => arr.map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.')).join('');
  return {
    ascii: toStr(bytes),
    xorAscii: key ? toStr(bytes.map((b) => b ^ key)) : toStr(bytes),
    dec,
  };
}

export default function HexEditorApp({ computer, initialPath }: { computer: ComputerDef; initialPath?: string }) {
  const vfsVer = useVfsVersion();
  const files = useMemo(() => {
    void vfsVer;
    return listAllFiles(vfs.snapshot());
  }, [vfsVer]);

  const defaultFile =
    initialPath ??
    files.find((f) => f === '/core/nexus_core') ??
    files.find((f) => f === '/archive/backup.bin') ??
    files[0] ??
    '/';
  const [path, setPath] = useState(defaultFile);
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<ViewMode>(defaultFile === '/core/nexus_core' ? 'disasm' : 'hex');
  const [hexCalc, setHexCalc] = useState('27 3a 3a 21 0a 32 34 21 30');
  const [xorKey, setXorKey] = useState('0x55');
  const [patchErr, setPatchErr] = useState('');

  const fileRes = useMemo(() => {
    void vfsVer;
    try {
      const node = vfs.stat(path, computer.user);
      return {
        ok: true as const,
        content: vfs.readFile(path, computer.user),
        readOnly: node.type === 'file' ? !!node.readOnly : true,
      };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : 'Error', readOnly: true };
    }
  }, [path, computer.user, vfsVer]);

  const content = fileRes.ok ? fileRes.content : '';

  useEffect(() => {
    if (fileRes.ok) emitGameEvent({ type: 'file-inspect', path });
  }, [path, fileRes.ok]);

  const rows = useMemo(() => {
    const bytes = Array.from(content).map((ch) => ch.charCodeAt(0) & 0xff);
    const out: { offsetNum: number; offset: string; bytes: number[]; hex: string; ascii: string }[] = [];
    for (let i = 0; i < bytes.length; i += 16) {
      const slice = bytes.slice(i, i + 16);
      const hex = slice.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
      const ascii = slice.map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.')).join('');
      out.push({ offsetNum: i, offset: '0x' + i.toString(16).padStart(4, '0').toUpperCase(), bytes: slice, hex, ascii });
    }
    return out;
  }, [content]);

  const extractedStrings = useMemo(() => content.match(/[ -~]{4,}/g) ?? [], [content]);
  const disasmLines = useMemo(() => content.split('\n'), [content]);

  const filteredRows = query.trim()
    ? rows.filter((r) => r.hex.toLowerCase().includes(query.toLowerCase()) || r.ascii.toLowerCase().includes(query.toLowerCase()))
    : rows;

  const calcOut = useMemo(() => evalHexXor(hexCalc, xorKey), [hexCalc, xorKey]);

  const patchByte = (absIdx: number, curByte: number) => {
    if (fileRes.readOnly) {
      setPatchErr('File read-only. Salin dulu ke /tmp (misal: cp /core/nexus_core /tmp/patch) untuk mengedit byte.');
      return;
    }
    const next = window.prompt(`Edit byte di 0x${absIdx.toString(16).padStart(4, '0')} (hex 00-FF):`, curByte.toString(16).padStart(2, '0').toUpperCase());
    if (!next) return;
    const clean = next.trim().replace(/^0x/i, '');
    if (!/^[0-9a-f]{1,2}$/i.test(clean)) {
      setPatchErr('Nilai hex tidak valid (harus 00-FF).');
      return;
    }
    const val = parseInt(clean, 16);
    const chars = Array.from(content);
    chars[absIdx] = String.fromCharCode(val);
    try {
      vfs.writeFile(path, chars.join(''), computer.user);
      setPatchErr('');
      playSfx('ui_click');
    } catch (e) {
      setPatchErr(e instanceof Error ? e.message : 'Gagal menulis file');
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#060b14] font-mono text-xs text-[#cfe8ff]">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#1c3266] bg-[#0a1324] px-2.5 py-1.5">
        <select
          value={path}
          onChange={(e) => { playSfx('ui_click'); setPath(e.target.value); setPatchErr(''); }}
          className="max-w-[190px] border border-[#2c4fa8] bg-[#050820] px-2 py-1 text-xs text-[#8cecfa] outline-none"
        >
          {files.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari hex / ASCII…"
          className="w-32 border border-[#1c3266] bg-[#050820] px-2 py-1 text-xs text-white outline-none focus:border-[#37d6f0]"
        />
        {(['hex', 'disasm', 'strings'] as ViewMode[]).map((m) => (
          <button
            key={m}
            onClick={() => { playSfx('ui_click'); setMode(m); }}
            className={`border px-2 py-1 text-[11px] ${mode === m ? 'border-[#37d6f0] bg-cyan-950/40 text-[#37d6f0]' : 'border-[#2c4fa8] text-[#aebfd8]'}`}
          >
            {m === 'hex' ? 'Hex' : m === 'disasm' ? 'Disassembly' : 'Strings'}
          </button>
        ))}
        {fileRes.ok && <span className="ml-auto text-[10px] text-[#6b86a8]">{content.length} B</span>}
      </div>

      {patchErr && <div className="border-b border-[#e03a4a]/40 bg-[#2a0d1c] px-2.5 py-1 text-[11px] text-[#ff6b78]">{patchErr}</div>}

      <div className="flex-1 overflow-y-auto p-2.5">
        {!fileRes.ok ? (
          <p className="text-[#ff6b78]">Gagal membaca file: {fileRes.error}</p>
        ) : mode === 'strings' ? (
          <div className="space-y-1">
            <div className="mb-2 text-[11px] text-[#5fe39a]">String terbaca ({extractedStrings.length}):</div>
            {extractedStrings.map((s: string, i: number) => (
              <div key={i} className="border-b border-[#0f1d38] py-0.5 text-[#dbeafe]">{s}</div>
            ))}
          </div>
        ) : mode === 'disasm' ? (
          <div className="space-y-0.5 text-[11px]">
            {disasmLines.map((line, i) => {
              const trimmed = line.trim();
              const isHeader = trimmed.startsWith('[SECTION') || /^[0-9a-fx]+\s+[A-Za-z0-9_]+\(/.test(trimmed);
              const isComment = trimmed.startsWith(';');
              const hasTrap = line.includes('UNREACHABLE') || line.includes('TRAP_STR');
              return (
                <div
                  key={i}
                  className={`whitespace-pre-wrap px-1.5 py-0.5 ${
                    hasTrap
                      ? 'bg-[#2a0d1c] text-[#ff6b78]'
                      : isHeader
                        ? 'mt-1.5 border-l-2 border-[#f0b429] bg-[#0e1b36] font-bold text-[#f0b429]'
                        : isComment
                          ? 'text-[#5fe39a]'
                          : 'text-[#8cecfa]'
                  }`}
                >
                  {line || ' '}
                </div>
              );
            })}
          </div>
        ) : (
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-[#1c3266] text-left text-[#6b86a8]">
                <th className="py-1 pr-3">OFFSET</th>
                <th className="py-1 pr-3">HEX (klik byte untuk patch)</th>
                <th className="py-1">ASCII</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((r) => (
                <tr key={r.offset} className="border-b border-[#0c162b] hover:bg-[#0e1b36]">
                  <td className="py-0.5 pr-3 text-[#f0b429]">{r.offset}</td>
                  <td className="py-0.5 pr-3">
                    {r.bytes.map((b, bi) => (
                      <button
                        key={bi}
                        onClick={() => patchByte(r.offsetNum + bi, b)}
                        className="mr-1 text-[#8cecfa] hover:bg-[#1c3266] hover:text-white"
                        title={`0x${(r.offsetNum + bi).toString(16).padStart(4, '0')}`}
                      >
                        {b.toString(16).padStart(2, '0').toUpperCase()}
                      </button>
                    ))}
                  </td>
                  <td className="py-0.5 text-[#5fe39a]">{r.ascii}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Built-in Hex / XOR / Decimal Calculator */}
      <div className="border-t border-[#1c3266] bg-[#081020] p-2 text-[11px]">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span className="font-bold text-[#37d6f0]">Kalkulator Hex/XOR:</span>
          <input
            value={hexCalc}
            onChange={(e) => setHexCalc(e.target.value)}
            placeholder="Hex (misal: 27 3a 3a atau 0x1E45)"
            className="min-w-[180px] flex-1 border border-[#1c3266] bg-[#050820] px-2 py-0.5 text-white outline-none focus:border-[#37d6f0]"
          />
          <span className="text-[#6b86a8]">XOR Key:</span>
          <input
            value={xorKey}
            onChange={(e) => setXorKey(e.target.value)}
            placeholder="0x55"
            className="w-16 border border-[#1c3266] bg-[#050820] px-2 py-0.5 text-[#f0b429] outline-none focus:border-[#37d6f0]"
          />
        </div>
        <div className="flex flex-wrap gap-4 text-[#aebfd8]">
          <span>ASCII: <strong className="text-[#5fe39a]">{calcOut.ascii || '-'}</strong></span>
          <span>XOR ASCII: <strong className="text-[#f0b429]">{calcOut.xorAscii || '-'}</strong></span>
          {calcOut.dec && <span>Desimal: <strong className="text-[#8cecfa]">{calcOut.dec}</strong></span>}
        </div>
      </div>
    </div>
  );
}
