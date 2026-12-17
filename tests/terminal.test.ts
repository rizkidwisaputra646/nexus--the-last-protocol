import { beforeEach, describe, expect, it } from 'vitest';
import { createInitialFilesystem } from '@/data/filesystem';
import { VirtualFileSystem } from '@/virtual-os/filesystem/vfs';
import { executeLine, completeLine, type ShellSession } from '@/virtual-os/terminal/shell';
import { tokenize, parsePipeline } from '@/virtual-os/terminal/tokenizer';
import type { GameEvent } from '@/types';

let vfs: VirtualFileSystem;
let events: GameEvent[];
const emit = (e: GameEvent) => events.push(e);

function session(user: 'analyst' | 'adrian'): ShellSession {
  return {
    vfs,
    computerId: user === 'analyst' ? 'lab_ws' : 'adrian_ws',
    user,
    home: `/home/${user}`,
    cwd: user === 'analyst' ? '/lab' : '/home/adrian',
    history: [],
  };
}
const run = (s: ShellSession, line: string) => {
  const r = executeLine(s, line, emit);
  return r.lines.map((l) => l.text).join('\n');
};

beforeEach(() => {
  vfs = new VirtualFileSystem(createInitialFilesystem());
  events = [];
});

describe('tokenizer', () => {
  it('handles quotes, pipes and redirects', () => {
    expect(tokenize(`echo "a b" 'c d' e|cat>out`).map((t) => (t.t === 'word' ? t.v : t.t))).toEqual([
      'echo', 'a b', 'c d', 'e', 'pipe', 'cat', 'redir', 'out',
    ]);
  });
  it('reports unterminated quotes and bad pipes', () => {
    expect(() => tokenize('echo "oops')).toThrow();
    expect(() => parsePipeline(tokenize('| cat'))).toThrow();
    expect(() => parsePipeline(tokenize('cat |'))).toThrow();
    expect(() => parsePipeline(tokenize('echo hi >'))).toThrow();
  });
});

describe('terminal basics', () => {
  it('pwd / whoami / ls / cd', () => {
    const s = session('analyst');
    expect(run(s, 'pwd')).toBe('/lab');
    expect(run(s, 'whoami')).toBe('analyst');
    expect(run(s, 'ls')).toBe('challenge.txt  dev_notes.md  README_LAB.txt');
    run(s, 'cd /var/log');
    expect(run(s, 'pwd')).toBe('/var/log');
    run(s, 'cd ~');
    expect(run(s, 'pwd')).toBe('/home/analyst');
  });
  it('ls -a reveals hidden files, plain ls does not', () => {
    const s = session('analyst');
    expect(run(s, 'ls')).not.toContain('.vault_note');
    expect(run(s, 'ls -a')).toContain('.vault_note');
    expect(run(s, 'ls -a')).toContain('.bash_history');
  });
  it('unknown commands and missing files give real errors', () => {
    const s = session('analyst');
    expect(run(s, 'frobnicate')).toBe('bash: frobnicate: command not found');
    expect(run(s, 'cat nope.txt')).toBe('cat: nope.txt: No such file or directory');
    expect(run(s, 'cd challenge.txt')).toContain('Not a directory');
  });
  it('permissions: adrian cannot enter /lab, analyst can read adrian reports', () => {
    expect(run(session('adrian'), 'cat /lab/challenge.txt')).toContain('Permission denied');
    expect(run(session('adrian'), 'cd /lab')).toContain('Permission denied');
    expect(run(session('analyst'), 'ls /home/adrian')).toContain('reports');
  });
  it('grep, head, tail, find, strings, file', () => {
    const s = session('analyst');
    expect(run(s, 'grep -n Base64 dev_notes.md')).toBe('');
    expect(run(s, 'grep -i encoded dev_notes.md')).toContain('encoded in /lab/challenge.txt');
    expect(run(s, 'head -n 1 dev_notes.md')).toBe('# Dev notes (archive subsystem)');
    expect(run(s, 'tail -n 1 README_LAB.txt')).toContain('Use the right flags');
    expect(run(s, 'find /lab -name "*.txt"')).toBe('/lab/README_LAB.txt\n/lab/challenge.txt');
    expect(run(s, 'strings -n 30 dev_notes.md')).toContain('Encoded is NOT the same as encrypted');
    expect(run(s, 'file challenge.txt')).toBe('challenge.txt: ASCII text');
    expect(run(s, 'file dev_notes.md')).toContain('text');
    expect(run(s, 'grep -r archive /lab')).toContain('dev_notes.md');
  });
});

describe('file operations', () => {
  it('mkdir/touch/echo redirect/cp/mv/rm work and persist in the VFS', () => {
    const s = session('analyst');
    run(s, 'mkdir work');
    run(s, 'echo hello > work/a.txt');
    run(s, 'echo more >> work/a.txt');
    expect(run(s, 'cat work/a.txt')).toBe('hello\nmore');
    run(s, 'cp work/a.txt work/b.txt');
    run(s, 'mv work/b.txt work/c.txt');
    expect(run(s, 'ls work')).toBe('a.txt  c.txt');
    run(s, 'rm work/a.txt');
    expect(run(s, 'ls work')).toBe('c.txt');
    run(s, 'touch work/empty');
    expect(run(s, 'file work/empty')).toBe('work/empty: empty');
    expect(run(s, 'rm work')).toContain('Is a directory');
    run(s, 'rm -r work');
    expect(run(s, 'ls')).not.toContain('work');
  });
  it('protects evidence files from deletion/overwrite', () => {
    const s = session('analyst');
    expect(run(s, 'rm challenge.txt')).toContain('Permission denied');
    expect(run(s, 'echo x > challenge.txt')).toContain('Permission denied');
    expect(run(s, 'mv challenge.txt gone.txt')).toContain('Permission denied');
    expect(run(s, 'rm -r /lab')).toContain('Permission denied');
    expect(run(s, 'cat challenge.txt')).toContain('=');
  });
  it('a copy of a protected file is the player\'s own and editable', () => {
    const s = session('analyst');
    run(s, 'cp challenge.txt ~/copy.txt');
    expect(run(s, 'echo x > ~/copy.txt')).toBe('');
    expect(run(s, 'cat ~/copy.txt')).toBe('x');
    expect(run(s, 'cat challenge.txt')).not.toBe('x');
  });
  it('snapshot restores the exact filesystem', () => {
    const s = session('analyst');
    run(s, 'echo persisted > ~/note.txt');
    const snap = vfs.snapshot();
    const vfs2 = new VirtualFileSystem(createInitialFilesystem());
    vfs2.load(snap);
    expect(vfs2.readFile('/home/analyst/note.txt', 'analyst')).toBe('persisted\n');
  });
});

describe('chapter 1 puzzle is genuinely solvable via the terminal', () => {
  it('base64 -d challenge.txt yields the flag line', () => {
    const out = run(session('analyst'), 'base64 -d challenge.txt');
    expect(out).toContain('FLAG: NCS{first_access}');
    expect(out).toContain('ARCHIVE ACCESS TOKEN');
  });
  it('works through a pipe too, and head hides the flag line', () => {
    const s = session('analyst');
    expect(run(s, 'cat challenge.txt | base64 -d')).toContain('NCS{first_access}');
    expect(run(s, 'base64 -d challenge.txt | head -n 2')).not.toContain('NCS{');
    expect(run(s, 'base64 -d challenge.txt | grep FLAG')).toBe('FLAG: NCS{first_access}');
  });
  it('decoding the encoded flag text with garbage input fails like GNU base64', () => {
    const s = session('analyst');
    expect(run(s, 'echo "not base64!!" | base64 -d')).toContain('base64: invalid input');
  });
  it('encoding then decoding via pipes round-trips', () => {
    const s = session('analyst');
    expect(run(s, 'echo -n hello | base64')).toBe('aGVsbG8=');
    expect(run(s, 'echo -n hello | base64 | base64 -d')).toBe('hello');
  });
  it('optional vault note needs base64 twice then rot13', () => {
    const s = session('analyst');
    const one = run(s, 'base64 -d .vault_note');
    expect(one).toMatch(/^[A-Za-z0-9+/=]+$/); // still base64
    const two = run(s, 'base64 -d .vault_note | base64 -d');
    expect(two).not.toContain('NCS{');
    expect(run(s, 'cat .vault_note | base64 -d | base64 -d | rot13')).toContain('NCS{layers_upon_layers}');
  });
  it('prologue: rot13 reveals the incident report', () => {
    const s = session('adrian');
    s.cwd = '/home/adrian/reports';
    expect(run(s, 'cat incident_report.enc')).not.toContain('INCIDENT REPORT');
    expect(run(s, 'rot13 incident_report.enc')).toContain('INCIDENT REPORT NC-0412 -- CLASSIFIED');
  });
  it('emits terminal events with real stdout', () => {
    const s = session('analyst');
    run(s, 'base64 -d challenge.txt');
    const e = events.find((x) => x.type === 'terminal' && x.command === 'base64');
    expect(e && e.type === 'terminal' && e.stdout).toContain('NCS{first_access}');
  });
});

describe('tab completion', () => {
  it('completes commands and paths', () => {
    const s = session('analyst');
    expect(completeLine(s, 'base6').completed).toBe('base64 ');
    expect(completeLine(s, 'cat chal').completed).toBe('cat challenge.txt ');
    expect(completeLine(s, 'cat /v').completed).toBe('cat /var/');
    expect(completeLine(s, 'cat .vau').completed).toBe('cat .vault_note ');
    const many = completeLine(s, 'cat ');
    expect(many.options.length).toBeGreaterThan(1);
  });
});
