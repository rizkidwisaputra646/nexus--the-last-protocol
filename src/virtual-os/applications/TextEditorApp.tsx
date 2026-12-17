'use client';
import { useEffect, useMemo, useState } from 'react';
import type { ComputerDef } from '@/types';
import { vfs } from '@/virtual-os/filesystem/instance';
import { VfsError, VirtualFileSystem as VFS } from '@/virtual-os/filesystem/vfs';

export default function TextEditorApp({ computer, path: initial }: { computer: ComputerDef; path?: string }) {
  const user = computer.user;
  const [pathInput, setPathInput] = useState(initial ?? '');
  const [path, setPath] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [orig, setOrig] = useState('');
  const [readOnly, setReadOnly] = useState(true);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [find, setFind] = useState('');

  const open = (p: string) => {
    const abs = VFS.normalize(p.startsWith('~') ? computer.home + p.slice(1) : p, computer.startCwd);
    try {
      const node = vfs.stat(abs, user);
      if (node.type === 'dir') throw new VfsError('EISDIR', abs);
      const content = vfs.readFile(abs, user);
      setPath(abs);
      setPathInput(abs);
      setText(content);
      setOrig(content);
      setReadOnly(!!node.readOnly);
      setMsg(null);
    } catch (e) {
      setMsg({ ok: false, text: e instanceof VfsError ? `${p}: ${e.message}` : String(e) });
    }
  };

  useEffect(() => {
    if (initial) open(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  const matches = useMemo(() => {
    if (!find) return [];
    const f = find.toLowerCase();
    return text.split('\n').map((l, i) => ({ n: i + 1, l })).filter((x) => x.l.toLowerCase().includes(f));
  }, [find, text]);

  const save = () => {
    if (!path) return;
    try {
      vfs.writeFile(path, text, user);
      setOrig(text);
      setMsg({ ok: true, text: 'Saved.' });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof VfsError ? `Cannot save: ${e.message}` : String(e) });
    }
  };

  const btn = 'border border-[#2c4fa8] px-2 py-0.5 text-xs hover:border-[#37d6f0] disabled:opacity-40';
  return (
    <div className="flex h-full flex-col bg-[#0a1030] text-sm text-[#cfe8ff]">
      <div className="flex items-center gap-1 border-b border-[#23407a] p-2">
        <input value={pathInput} onChange={(e) => setPathInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && open(pathInput)} placeholder="/path/to/file" className="min-w-0 flex-1 border border-[#2c4fa8] bg-transparent px-2 py-0.5 text-xs outline-none focus:border-[#37d6f0]" aria-label="File path" />
        <button className={btn} onClick={() => open(pathInput)}>Open</button>
        <button className={btn} onClick={save} disabled={!path || readOnly || text === orig}>Save</button>
        <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find…" className="w-28 border border-[#2c4fa8] bg-transparent px-2 py-0.5 text-xs outline-none focus:border-[#37d6f0]" aria-label="Find in file" />
      </div>
      {msg && <div className={`px-3 py-1 text-xs ${msg.ok ? 'text-[#5fe39a]' : 'bg-red-950/40 text-[#ff6b78]'}`}>{msg.text}</div>}
      {path ? (
        <>
          <div className="px-3 py-1 text-[11px] text-[#6b86a8]">{path} {readOnly ? '(read-only)' : ''}{text !== orig ? ' • modified' : ''}</div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} readOnly={readOnly} spellCheck={false} aria-label="File contents" data-testid="editor-text" className="min-h-0 flex-1 resize-none bg-[#050820] p-3 font-mono text-[13px] text-[#aebfd8] outline-none" />
          {find && (
            <div className="max-h-28 overflow-y-auto border-t border-[#23407a] p-2 text-xs">
              <div className="mb-1 text-[#6b86a8]">{matches.length} matching line(s)</div>
              {matches.slice(0, 50).map((m) => <div key={m.n}><span className="text-[#37d6f0]">{m.n}:</span> {m.l}</div>)}
            </div>
          )}
        </>
      ) : (
        <p className="p-4 text-xs text-[#6b86a8]">Enter a path above, or double-click a file in the File Explorer.</p>
      )}
    </div>
  );
}
