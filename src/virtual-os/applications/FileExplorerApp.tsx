'use client';
import { useEffect, useMemo, useState } from 'react';
import type { ComputerDef } from '@/types';
import { vfs } from '@/virtual-os/filesystem/instance';
import { VfsError, VirtualFileSystem as VFS, byteLength, isHidden } from '@/virtual-os/filesystem/vfs';
import { detectFileType } from '@/virtual-os/terminal/commands';
import { emitGameEvent } from '@/lib/progression/events';
import { useVfsVersion } from './useVfs';

export default function FileExplorerApp({ computer, openFile }: { computer: ComputerDef; openFile: (p: string) => void }) {
  const version = useVfsVersion();
  const user = computer.user;
  const [path, setPath] = useState(computer.startCwd);
  const [showHidden, setShowHidden] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState<'file' | 'dir' | null>(null);
  const [newName, setNewName] = useState('');
  const [query, setQuery] = useState('');

  const listing = useMemo(() => {
    void version;
    try {
      return { entries: vfs.list(path, user, showHidden), err: '' };
    } catch (e) {
      return { entries: [], err: e instanceof VfsError ? `${path}: ${e.message}` : String(e) };
    }
  }, [path, user, showHidden, version]);

  const searchResults = useMemo(() => {
    void version;
    if (!query.trim()) return null;
    const out: string[] = [];
    try {
      vfs.walk(path, user, (p, n) => {
        const base = VFS.basename(p);
        if ((showHidden || !isHidden(base, n)) && base.toLowerCase().includes(query.toLowerCase()) && p !== path) out.push(p);
      });
    } catch {
      /* ignore */
    }
    return out;
  }, [query, path, user, showHidden, version]);

  const selPath = selected ? VFS.join(path, selected) : null;
  const preview = useMemo(() => {
    void version;
    if (!selPath) return null;
    try {
      const node = vfs.stat(selPath, user);
      if (node.type === 'dir') return { kind: 'dir' as const };
      const content = vfs.readFile(selPath, user);
      return { kind: 'file' as const, content, node };
    } catch (e) {
      return { kind: 'err' as const, msg: e instanceof VfsError ? e.message : String(e) };
    }
  }, [selPath, user, version]);

  // Showing a file's details (including metadata) counts as inspecting it.
  useEffect(() => {
    if (selPath && preview?.kind === 'file' && preview.node.meta) emitGameEvent({ type: 'file-inspect', path: selPath });
  }, [selPath, preview]);

  const go = (p: string) => {
    setError('');
    setSelected(null);
    setQuery('');
    setPath(p);
  };

  const create = () => {
    try {
      const target = VFS.join(path, newName.trim());
      if (!newName.trim() || newName.includes('/')) throw new VfsError('EINVAL', newName);
      if (creating === 'dir') vfs.mkdir(target, user);
      else vfs.writeFile(target, '', user);
      setCreating(null);
      setNewName('');
      setError('');
    } catch (e) {
      setError(e instanceof VfsError ? `Cannot create: ${e.message}` : String(e));
    }
  };

  const del = () => {
    if (!selPath) return;
    try {
      vfs.remove(selPath, user, { recursive: true });
      setSelected(null);
      setError('');
    } catch (e) {
      setError(e instanceof VfsError ? `Cannot delete "${selected}": ${e.message}` : String(e));
    }
  };

  const crumb = path === '/' ? ['/'] : ['/', ...VFS.split(path)];
  const btn = 'border border-[#2c4fa8] px-2 py-0.5 text-xs hover:border-[#37d6f0] disabled:opacity-40';

  return (
    <div className="flex h-full flex-col bg-[#0a1030] text-sm text-[#cfe8ff]">
      <div className="flex flex-wrap items-center gap-1 border-b border-[#23407a] p-2">
        <button className={btn} onClick={() => go(VFS.dirname(path))} disabled={path === '/'} aria-label="Up">↑ Up</button>
        <button className={btn} onClick={() => go(computer.home)}>Home</button>
        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto px-2 text-xs text-[#6b86a8]">
          {crumb.map((c, i) => {
            const p = i === 0 ? '/' : '/' + crumb.slice(1, i + 1).join('/');
            return (
              <button key={p} onClick={() => go(p)} className="hover:text-[#37d6f0]">{c === '/' ? '/' : c + ' /'}</button>
            );
          })}
        </div>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search names…" className="w-36 border border-[#2c4fa8] bg-transparent px-2 py-0.5 text-xs outline-none focus:border-[#37d6f0]" aria-label="Search files" />
      </div>
      <div className="flex flex-wrap items-center gap-1 border-b border-[#23407a] p-2">
        <button className={btn} onClick={() => setCreating('dir')}>New folder</button>
        <button className={btn} onClick={() => setCreating('file')}>New file</button>
        <button className={btn} onClick={del} disabled={!selected}>Delete</button>
        <label className="ml-2 flex items-center gap-1 text-xs text-[#6b86a8]"><input type="checkbox" checked={showHidden} onChange={(e) => setShowHidden(e.target.checked)} /> Show hidden files</label>
        {creating && (
          <span className="ml-2 flex items-center gap-1">
            <input autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && create()} placeholder={creating === 'dir' ? 'folder name' : 'file name'} className="w-36 border border-[#37d6f0] bg-transparent px-2 py-0.5 text-xs outline-none" aria-label="New item name" />
            <button className={btn} onClick={create}>Create</button>
            <button className={btn} onClick={() => { setCreating(null); setNewName(''); }}>Cancel</button>
          </span>
        )}
      </div>
      {(error || listing.err) && <div className="border-b border-red-900 bg-red-950/40 px-3 py-1 text-xs text-[#ff6b78]">{error || listing.err}</div>}
      <div className="grid min-h-0 flex-1 grid-cols-[1fr_1fr]">
        <div className="overflow-y-auto border-r border-[#23407a]" data-testid="explorer-list">
          {searchResults ? (
            searchResults.length === 0 ? <p className="p-3 text-xs text-[#6b86a8]">No matches.</p> :
            searchResults.map((p) => (
              <button key={p} className="block w-full truncate px-3 py-1 text-left text-xs hover:bg-[#0c1446]" onClick={() => (vfs.isDir(p, user) ? go(p) : (go(VFS.dirname(p)), setSelected(VFS.basename(p))))}>{p}</button>
            ))
          ) : (
            listing.entries.map(({ name, node }) => (
              <button
                key={name}
                onClick={() => setSelected(name)}
                onDoubleClick={() => (node.type === 'dir' ? go(VFS.join(path, name)) : openFile(VFS.join(path, name)))}
                className={`flex w-full items-center gap-2 px-3 py-1 text-left ${selected === name ? 'bg-[#1b3f8a]' : 'hover:bg-[#0c1446]'}`}
              >
                <span className={node.type === 'dir' ? 'text-[#f0b429]' : 'text-[#6b86a8]'}>{node.type === 'dir' ? '▣' : '▤'}</span>
                <span className={`flex-1 truncate ${isHidden(name, node) ? 'italic text-[#6b86a8]' : ''}`}>{name}</span>
                {node.type === 'file' && <span className="text-[10px] text-[#5d7186]">{byteLength(node.content)} B</span>}
                {node.readOnly && <span className="text-[10px] text-[#5d7186]">ro</span>}
              </button>
            ))
          )}
          {!searchResults && listing.entries.length === 0 && !listing.err && <p className="p-3 text-xs text-[#6b86a8]">Empty folder.</p>}
        </div>
        <div className="flex min-h-0 flex-col p-3 text-xs">
          {!preview && <p className="text-[#6b86a8]">Select a file to preview it. Double-click to open.</p>}
          {preview?.kind === 'err' && <p className="text-[#ff6b78]">{preview.msg}</p>}
          {preview?.kind === 'dir' && <p className="text-[#6b86a8]">Folder. Double-click to open.</p>}
          {preview?.kind === 'file' && (
            <>
              <div className="mb-2 space-y-0.5 text-[#6b86a8]">
                <div className="font-bold text-white">{selected}</div>
                <div>Type: {detectFileType(preview.content, selected ?? '')}</div>
                <div>Size: {byteLength(preview.content)} bytes &nbsp; Modified: {preview.node.mtime}</div>
                <div>Permissions: {preview.node.readOnly ? 'read-only' : 'read/write'}</div>
                {preview.node.meta && Object.entries(preview.node.meta).map(([k, v]) => <div key={k}>{k}: {v}</div>)}
              </div>
              <pre className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap break-all border border-[#23407a] bg-[#050820] p-2 text-[#aebfd8]">{preview.content.slice(0, 1500)}</pre>
              <button className={`${btn} mt-2 self-start`} onClick={() => selPath && openFile(selPath)}>Open in Text Editor</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
