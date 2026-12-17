import type { GameEvent } from '@/types';
import { VfsError, VirtualFileSystem as VFS } from '@/virtual-os/filesystem/vfs';
import { COMMAND_MAP, resolvePath, type CommandContext } from './commands';
import { ShellSyntaxError, parsePipeline, tokenize } from './tokenizer';

export interface OutputLine {
  text: string;
  kind: 'out' | 'err';
}

export interface ShellSession {
  vfs: VFS;
  computerId: string;
  user: string;
  home: string;
  cwd: string;
  history: string[];
}

export interface ExecResult {
  lines: OutputLine[];
  clear: boolean;
}

function toLines(text: string, kind: OutputLine['kind']): OutputLine[] {
  if (text === '') return [];
  const parts = text.split('\n');
  if (parts[parts.length - 1] === '') parts.pop();
  return parts.map((t) => ({ text: t, kind }));
}

/**
 * Execute one command line against the virtual filesystem.
 * `emit` receives a GameEvent per executed command so the CTF engine can react
 * to what the player actually did (never to what they typed).
 */
export function executeLine(session: ShellSession, line: string, emit: (e: GameEvent) => void): ExecResult {
  const result: ExecResult = { lines: [], clear: false };
  if (line.trim() === '') return result;

  let segments;
  try {
    segments = parsePipeline(tokenize(line));
  } catch (e) {
    if (e instanceof ShellSyntaxError) {
      result.lines.push({ text: `bash: ${e.message}`, kind: 'err' });
      return result;
    }
    throw e;
  }

  const ctx: CommandContext = {
    vfs: session.vfs,
    user: session.user,
    home: session.home,
    get cwd() {
      return session.cwd;
    },
    history: session.history,
    setCwd: (p) => {
      session.cwd = p;
    },
    emit,
  };

  let stdin: string | null = null;
  for (const seg of segments) {
    const [name, ...args] = seg.argv;
    const cmd = COMMAND_MAP.get(name);
    if (!cmd) {
      result.lines.push({ text: `bash: ${name}: command not found`, kind: 'err' });
      stdin = '';
      continue;
    }
    const r = cmd.run(args, stdin, ctx);
    if (r.clear) result.clear = true;
    if (r.stderr) result.lines.push(...toLines(r.stderr, 'err'));

    let stdout = r.stdout ?? '';
    let displayed = stdout;
    if (seg.redirect) {
      try {
        session.vfs.writeFile(resolvePath(ctx, seg.redirect.target), stdout, session.user, {
          append: seg.redirect.mode === '>>',
        });
        displayed = '';
      } catch (e) {
        if (e instanceof VfsError) {
          result.lines.push({ text: `bash: ${seg.redirect.target}: ${e.message}`, kind: 'err' });
          displayed = '';
        } else throw e;
      }
      stdout = '';
    }
    emit({ type: 'terminal', computerId: session.computerId, command: name, args, stdout: displayed, ok: r.code === 0 });
    stdin = stdout;
  }
  // Only the last segment's stdout reaches the screen.
  if (stdin) result.lines.push(...toLines(stdin, 'out'));
  return result;
}

/** Tab completion for the command name or a path operand. */
export function completeLine(session: ShellSession, line: string): { completed: string; options: string[] } {
  const m = line.match(/(^|[\s|>])([^\s|>]*)$/);
  const word = m ? m[2] : '';
  const prefixLine = line.slice(0, line.length - word.length);
  const isFirstWord = prefixLine.trim() === '' || /[|]\s*$/.test(prefixLine);

  let candidates: string[] = [];
  if (isFirstWord) {
    candidates = [...COMMAND_MAP.keys()].filter((c) => c.startsWith(word));
  } else {
    const slash = word.lastIndexOf('/');
    const dirPart = slash >= 0 ? word.slice(0, slash + 1) : '';
    const namePart = slash >= 0 ? word.slice(slash + 1) : word;
    const ctx = { cwd: session.cwd, home: session.home } as CommandContext;
    const absDir = resolvePath(ctx, dirPart === '' ? '.' : dirPart);
    try {
      candidates = session.vfs
        .list(absDir, session.user, namePart.startsWith('.'))
        .filter((e) => e.name.startsWith(namePart))
        .map((e) => dirPart + e.name + (e.node.type === 'dir' ? '/' : ''));
    } catch {
      candidates = [];
    }
  }
  if (candidates.length === 0) return { completed: line, options: [] };
  if (candidates.length === 1) {
    const c = candidates[0];
    return { completed: prefixLine + c + (isFirstWord || !c.endsWith('/') ? ' ' : ''), options: [] };
  }
  // longest common prefix
  let common = candidates[0];
  for (const c of candidates) while (!c.startsWith(common)) common = common.slice(0, -1);
  return { completed: prefixLine + common, options: candidates };
}
