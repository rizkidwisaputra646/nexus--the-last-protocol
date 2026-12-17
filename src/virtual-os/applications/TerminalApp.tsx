'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ComputerDef } from '@/types';
import { vfs } from '@/virtual-os/filesystem/instance';
import { completeLine, executeLine, type OutputLine, type ShellSession } from '@/virtual-os/terminal/shell';
import { emitGameEvent } from '@/lib/progression/events';

interface Line extends OutputLine {
  prompt?: boolean;
}

export default function TerminalApp({ computer }: { computer: ComputerDef }) {
  const session = useMemo<ShellSession>(
    () => ({ vfs, computerId: computer.id, user: computer.user, home: computer.home, cwd: computer.startCwd, history: [] }),
    [computer],
  );
  const [lines, setLines] = useState<Line[]>([
    { text: `NEXUS OS shell on ${computer.hostname} -- simulated environment, nothing here touches your real system.`, kind: 'out' },
    { text: "Type 'help' to list commands.", kind: 'out' },
  ]);
  const [input, setInput] = useState('');
  const [cursor, setCursor] = useState(-1); // history navigation index
  const [, force] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [lines]);
  useEffect(() => inputRef.current?.focus(), []);

  const promptText = () => {
    const cwd = session.cwd === session.home ? '~' : session.cwd.startsWith(session.home + '/') ? '~' + session.cwd.slice(session.home.length) : session.cwd;
    return `${session.user}@${computer.hostname}:${cwd}$`;
  };

  const submit = () => {
    const line = input;
    const shown: Line = { text: `${promptText()} ${line}`, kind: 'out', prompt: true };
    if (line.trim()) session.history.push(line);
    setCursor(-1);
    setInput('');
    const res = executeLine(session, line, emitGameEvent);
    setLines((prev) => (res.clear ? [] : [...prev, shown, ...res.lines]));
    force((n) => n + 1); // cwd may have changed
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const h = session.history;
      if (!h.length) return;
      const idx = cursor === -1 ? h.length - 1 : Math.max(0, cursor - 1);
      setCursor(idx);
      setInput(h[idx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const h = session.history;
      if (cursor === -1) return;
      const idx = cursor + 1;
      if (idx >= h.length) {
        setCursor(-1);
        setInput('');
      } else {
        setCursor(idx);
        setInput(h[idx]);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const { completed, options } = completeLine(session, input);
      if (options.length) setLines((p) => [...p, { text: `${promptText()} ${input}`, kind: 'out', prompt: true }, { text: options.join('  '), kind: 'out' }]);
      setInput(completed);
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#050820] p-2 text-[14px] text-[#cfe8ff]" onClick={() => inputRef.current?.focus()}>
      <div className="min-h-0 flex-1 overflow-y-auto whitespace-pre-wrap break-all" data-testid="terminal-output">
        {lines.map((l, i) => (
          <div key={i} className={l.kind === 'err' ? 'text-[#ff6b78]' : l.prompt ? 'text-[#5fe39a]' : 'text-[#cfe8ff]'}>{l.text || ' '}</div>
        ))}
        <div ref={endRef} />
      </div>
      <div className="flex items-center gap-2 border-t border-[#1c3266] pt-1">
        <span className="shrink-0 text-[#5fe39a]">{promptText()}</span>
        <input
          ref={inputRef}
          data-testid="terminal-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          aria-label="Terminal input"
          className="min-w-0 flex-1 bg-transparent text-white caret-[#5fe39a] outline-none"
        />
      </div>
    </div>
  );
}
