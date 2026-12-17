'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import PixelCanvas from '@/components/PixelCanvas';
import { COMPUTERS } from '@/data/computers';
import { drawIcon, type IconKind } from '@/game/art/icons';
import type { AppId, ComputerDef } from '@/types';
import TerminalApp from '@/virtual-os/applications/TerminalApp';
import FileExplorerApp from '@/virtual-os/applications/FileExplorerApp';
import TextEditorApp from '@/virtual-os/applications/TextEditorApp';
import FlagPortalApp from '@/virtual-os/applications/FlagPortalApp';
import BrowserApp from '@/virtual-os/applications/BrowserApp';
import EmailApp from '@/virtual-os/applications/EmailApp';
import HexEditorApp from '@/virtual-os/applications/HexEditorApp';
import NetworkMonitorApp from '@/virtual-os/applications/NetworkMonitorApp';
import { playSfx } from '@/lib/audio/soundEngine';
import { applyEffects } from '@/lib/progression/effects';
import { emitGameEvent } from '@/lib/progression/events';
import { gameStore, hasFlag, setFlag } from '@/lib/progression/state';
import { setOverlay, uiStore } from '@/lib/ui/uiStore';
import { useStore } from '@/lib/utilities/store';

const APP_META: Record<AppId, { title: string; icon: IconKind }> = {
  terminal: { title: 'Terminal', icon: 'terminal' },
  files: { title: 'Penjelajah', icon: 'folder' },
  editor: { title: 'Editor', icon: 'editor' },
  flags: { title: 'Flag Portal', icon: 'flag' },
  browser: { title: 'Browser', icon: 'globe' },
  email: { title: 'Email', icon: 'mail' },
  hex: { title: 'Hex Editor', icon: 'hex' },
  netmon: { title: 'NetMonitor', icon: 'netmon' },
};

interface Win {
  id: number;
  app: AppId;
  x: number;
  y: number;
  z: number;
  minimized: boolean;
  maximized: boolean;
  arg?: string;
}

/** Called once per computer; only the first successful login applies story effects. */
function completeLogin(c: ComputerDef) {
  const key = `login:${c.id}`;
  if (!hasFlag(key)) {
    setFlag(key);
    applyEffects(c.onFirstLogin);
    emitGameEvent({ type: 'login', computerId: c.id });
  }
}

function Login({ computer, onOk }: { computer: ComputerDef; onOk: () => void }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [tries, setTries] = useState(0);

  const attempt = () => {
    if (pw === computer.password) {
      completeLogin(computer);
      onOk();
    } else {
      setErr('Authentication failed.');
      setTries((t) => t + 1);
      setPw('');
    }
  };

  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#070c13]">
      <div className="text-xs uppercase tracking-[0.4em] text-[#37d6f0]">NEXUS OS</div>
      <div className="text-lg font-bold text-white">{computer.name}</div>
      <div className="text-xs text-[#6b86a8]">user: {computer.user}@{computer.hostname}</div>
      <input
        autoFocus
        type="password"
        value={pw}
        onChange={(e) => { setPw(e.target.value); setErr(''); }}
        onKeyDown={(e) => e.key === 'Enter' && attempt()}
        placeholder="password"
        aria-label="Password"
        data-testid="login-password"
        className="w-64 border border-[#2c4fa8] bg-[#050820] px-3 py-2 text-center outline-none focus:border-[#37d6f0]"
      />
      <button onClick={attempt} data-testid="login-submit" className="w-64 border border-[#37d6f0] py-1.5 text-[#8cecfa] hover:bg-cyan-950/40">Log in</button>
      {err && <p role="alert" className="text-xs text-[#ff6b78]">{err}</p>}
      {(showHint || tries >= 2) ? (
        <p className="max-w-xs text-center text-xs text-[#f0b429]">{computer.passwordHint}</p>
      ) : (
        <button onClick={() => setShowHint(true)} className="text-xs text-[#6b86a8] hover:text-white">Show password hint</button>
      )}
      <button onClick={() => setOverlay('none')} className="mt-4 text-xs text-[#6b86a8] hover:text-white">[ESC] step away</button>
    </div>
  );
}

export default function Desktop() {
  const computerId = useStore(uiStore, (s) => s.computerId);
  const computer = computerId ? COMPUTERS[computerId] : null;
  const loggedIn = useStore(gameStore, (s) => (computerId ? s.storyFlags.includes(`login:${computerId}`) : false));
  const [wins, setWins] = useState<Win[]>([]);
  const zRef = useRef(10);
  const idRef = useRef(1);

  // Computers without a password log in on first use.
  useEffect(() => {
    if (computer && !computer.password) completeLogin(computer);
  }, [computer]);

  const focus = useCallback((id: number) => {
    setWins((w) => w.map((x) => (x.id === id ? { ...x, z: ++zRef.current, minimized: false } : x)));
  }, []);

  const open = useCallback((app: AppId, arg?: string) => {
    setWins((w) => {
      const existing = w.find((x) => x.app === app);
      if (existing) return w.map((x) => (x.id === existing.id ? { ...x, z: ++zRef.current, minimized: false, arg: arg ?? x.arg } : x));
      const n = w.length;
      return [...w, { id: idRef.current++, app, x: 60 + n * 28, y: 30 + n * 24, z: ++zRef.current, minimized: false, maximized: false, arg }];
    });
  }, []);

  // Esc closes the topmost open window first; if none are open, it exits NEXUS OS.
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.code !== 'Escape' || e.repeat) return;
      e.preventDefault();
      if (!loggedIn) {
        playSfx('ui_close');
        setOverlay('none');
        return;
      }
      setWins((all) => {
        const visible = all.filter((w) => !w.minimized);
        if (visible.length === 0) {
          queueMicrotask(() => {
            playSfx('ui_close');
            setOverlay('none');
          });
          return all;
        }
        const top = visible.reduce((a, b) => (a.z >= b.z ? a : b));
        playSfx('ui_close');
        return all.filter((w) => w.id !== top.id);
      });
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [loggedIn]);

  // Open a terminal automatically the first time the desktop is ready.
  const autoOpened = useRef(false);
  useEffect(() => {
    if (computer && loggedIn && !autoOpened.current) {
      autoOpened.current = true;
      open('terminal');
    }
  }, [computer, loggedIn, open]);

  const startDrag = (e: React.PointerEvent, w: Win) => {
    if (w.maximized) return;
    focus(w.id);
    const ox = e.clientX - w.x;
    const oy = e.clientY - w.y;
    const move = (ev: PointerEvent) =>
      setWins((all) => all.map((x) => (x.id === w.id ? { ...x, x: Math.max(0, ev.clientX - ox), y: Math.max(0, ev.clientY - oy) } : x)));
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  if (!computer) return null;

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-[#04070b]" data-testid="desktop">
      {!loggedIn ? (
        <Login computer={computer} onOk={() => undefined} />
      ) : (
        <>
          <div className="relative min-h-0 flex-1 overflow-hidden" style={{ background: computer.theme === 'lab' ? '#0a1c30' : computer.theme === 'archive' ? '#140f2e' : computer.theme === 'it' ? '#0b1d2c' : '#0a1030' }}>
            <div className="absolute inset-y-0 left-0 flex w-24 flex-col items-center gap-3 border-r border-[#23407a] bg-[#080d2a]/90 py-4">
              {computer.apps.map((a) => (
                <button key={a} onClick={() => open(a)} className="flex w-20 flex-col items-center gap-1 py-1 text-[11px] text-[#cfe8ff] hover:text-[#37d6f0]" aria-label={`Open ${APP_META[a].title}`}>
                  <PixelCanvas source={() => drawIcon(APP_META[a].icon)} scale={3} label={APP_META[a].title} />
                  <span className="font-ui text-xs font-semibold tracking-wide">{APP_META[a].title}</span>
                </button>
              ))}
            </div>
            {wins.map((w) => {
              const meta = APP_META[w.app];
              const style = w.maximized
                ? { left: 0, top: 0, right: 0, bottom: 0, zIndex: w.z }
                : { left: w.x + 96, top: w.y, width: w.app === 'browser' ? 'min(860px, 84%)' : 'min(720px, 80%)', height: w.app === 'browser' ? 'min(560px, 92%)' : 'min(460px, 85%)', zIndex: w.z };
              return (
                <div key={w.id} style={style} onPointerDown={() => focus(w.id)} className={`nx-panel absolute flex-col ${w.minimized ? 'hidden' : 'flex'}`} data-testid={`window-${w.app}`}>
                  <div onPointerDown={(e) => startDrag(e, w)} className="flex cursor-move select-none items-center justify-between border-b border-[#23407a] bg-[#0c1446] px-3 py-1 text-xs">
                    <span className="nx-title text-xs">{meta.title}</span>
                    <span className="flex gap-1" onPointerDown={(e) => e.stopPropagation()}>
                      <button aria-label="Minimize" className="px-2 hover:bg-[#1b3f8a]" onClick={() => setWins((all) => all.map((x) => (x.id === w.id ? { ...x, minimized: true } : x)))}>_</button>
                      <button aria-label="Maximize" className="px-2 hover:bg-[#1b3f8a]" onClick={() => setWins((all) => all.map((x) => (x.id === w.id ? { ...x, maximized: !x.maximized } : x)))}>□</button>
                      <button aria-label="Close" className="px-2 hover:bg-red-900" onClick={() => setWins((all) => all.filter((x) => x.id !== w.id))}>×</button>
                    </span>
                  </div>
                  <div className="min-h-0 flex-1">
                    {w.app === 'terminal' && <TerminalApp computer={computer} />}
                    {w.app === 'files' && <FileExplorerApp computer={computer} openFile={(p) => open('editor', p)} />}
                    {w.app === 'editor' && <TextEditorApp computer={computer} path={w.arg} />}
                    {w.app === 'flags' && <FlagPortalApp />}
                    {w.app === 'browser' && <BrowserApp computer={computer} />}
                    {w.app === 'email' && <EmailApp />}
                    {w.app === 'hex' && <HexEditorApp computer={computer} initialPath={w.arg} />}
                    {w.app === 'netmon' && <NetworkMonitorApp computer={computer} />}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-2 border-t border-[#23407a] bg-[#080d2a] px-3 py-1 text-xs">
            <span className="nx-title mr-2 text-xs">NEXUS OS</span>
            {wins.map((w) => (
              <button key={w.id} onClick={() => (w.minimized ? focus(w.id) : setWins((all) => all.map((x) => (x.id === w.id ? { ...x, minimized: true } : x))))} className={`border px-2 py-0.5 ${w.minimized ? 'border-[#1c3266] text-[#6b86a8]' : 'border-[#37d6f0] text-[#8cecfa]'}`}>{APP_META[w.app].title}</button>
            ))}
            <span className="ml-auto text-[#6b86a8]">{computer.user}@{computer.hostname}</span>
            <button onClick={() => { playSfx('ui_close'); setOverlay('none'); }} className="border border-[#2c4fa8] px-2 py-0.5 hover:border-red-400 hover:text-[#ff6b78]">Keluar [Esc]</button>
          </div>
        </>
      )}
    </div>
  );
}
