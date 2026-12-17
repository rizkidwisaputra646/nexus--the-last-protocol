import type { GameEvent } from '@/types';
import { base64Decode, base64Encode, rot13 } from '@/lib/utilities/encoding';
import { handleRequest, parseTarget } from '@/virtual-os/web/server';
import {
  VfsError,
  VirtualFileSystem as VFS,
  byteLength,
  isHidden,
  type VNode,
} from '@/virtual-os/filesystem/vfs';

export interface CommandContext {
  vfs: VFS;
  user: string;
  home: string;
  cwd: string;
  history: string[];
  setCwd(path: string): void;
  emit(e: GameEvent): void;
}

export interface CommandResult {
  stdout?: string;
  stderr?: string;
  code: number;
  /** Command asked the terminal to clear the screen. */
  clear?: boolean;
}

export interface Command {
  name: string;
  summary: string;
  usage: string;
  run(args: string[], stdin: string | null, ctx: CommandContext): CommandResult;
}

// ---- helpers ---------------------------------------------------------------

export function resolvePath(ctx: CommandContext, p: string): string {
  if (p === '~') return ctx.home;
  if (p.startsWith('~/')) return VFS.normalize(p.slice(2), ctx.home);
  return VFS.normalize(p, ctx.cwd);
}

const fail = (cmd: string, target: string, e: unknown): string => {
  if (e instanceof VfsError) return `${cmd}: ${target}: ${e.message}\n`;
  throw e;
};

/** Split args into short/long flags and operands. `-n 5` style values handled per command. */
function parseFlags(args: string[], valued: string[] = []) {
  const flags = new Set<string>();
  const values: Record<string, string> = {};
  const operands: string[] = [];
  let endOfFlags = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (endOfFlags || a === '-' || !a.startsWith('-')) {
      operands.push(a);
    } else if (a === '--') {
      endOfFlags = true;
    } else if (a.startsWith('--')) {
      const [name, val] = a.slice(2).split('=');
      if (valued.includes(name)) values[name] = val ?? args[++i] ?? '';
      else flags.add(name);
    } else {
      const chars = a.slice(1);
      for (let k = 0; k < chars.length; k++) {
        const c = chars[k];
        if (valued.includes(c)) {
          const rest = chars.slice(k + 1);
          values[c] = rest || args[++i] || '';
          break;
        }
        flags.add(c);
      }
    }
  }
  return { flags, values, operands };
}

function globToRegExp(glob: string): RegExp {
  const esc = glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
  return new RegExp(`^${esc}$`);
}

function lines(text: string): string[] {
  if (text === '') return [];
  const l = text.split('\n');
  if (l[l.length - 1] === '') l.pop();
  return l;
}

function perms(node: VNode): string {
  const t = node.type === 'dir' ? 'd' : '-';
  return node.readOnly ? `${t}r--r--r--` : `${t}rw-r--r--`;
}

// ---- file type detection ---------------------------------------------------

export function detectFileType(content: string, name: string): string {
  if (content.length === 0) return 'empty';
  if (content.startsWith('\u0089PNG')) return 'PNG image data';
  if (content.startsWith('PK\u0003\u0004')) return 'Zip archive data';
  if (content.startsWith('\u007fELF')) return 'ELF 64-bit LSB executable';
  // eslint-disable-next-line no-control-regex
  const binary = /[\x00-\x08\x0e-\x1f]/.test(content);
  if (binary) return 'data';
  const longest = Math.max(...content.split('\n').map((l) => l.length));
  const crlf = content.includes('\r\n') ? ', with CRLF line terminators' : '';
  const noEol = !content.includes('\n') ? ', with no line terminators' : '';
  const long = longest > 300 ? ', with very long lines' : '';
  const kind = name.endsWith('.md') ? 'Unicode text, UTF-8 text' : 'ASCII text';
  return `${kind}${long}${crlf}${noEol}`;
}

// ---- commands --------------------------------------------------------------

const commands: Command[] = [];
const def = (c: Command) => commands.push(c);

def({
  name: 'help',
  summary: 'List commands, or show usage for one command',
  usage: 'help [command]',
  run(args) {
    if (args[0]) {
      const c = commands.find((x) => x.name === args[0]);
      if (!c) return { stderr: `help: no help topics match '${args[0]}'\n`, code: 1 };
      return { stdout: `${c.name} -- ${c.summary}\nUsage: ${c.usage}\n`, code: 0 };
    }
    const width = Math.max(...commands.map((c) => c.name.length));
    const out = commands.map((c) => `  ${c.name.padEnd(width + 2)}${c.summary}`).join('\n');
    return {
      stdout: `NEXUS OS shell (simulated). Available commands:\n${out}\n\nPipes (|) and redirection (>, >>) are supported.\nTip: Tab completes commands and paths. Up/Down browse history.\n`,
      code: 0,
    };
  },
});

def({
  name: 'pwd',
  summary: 'Print the current directory',
  usage: 'pwd',
  run: (_a, _s, ctx) => ({ stdout: ctx.cwd + '\n', code: 0 }),
});

def({
  name: 'whoami',
  summary: 'Print the current user',
  usage: 'whoami',
  run: (_a, _s, ctx) => ({ stdout: ctx.user + '\n', code: 0 }),
});

def({
  name: 'clear',
  summary: 'Clear the terminal screen',
  usage: 'clear',
  run: () => ({ code: 0, clear: true }),
});

def({
  name: 'history',
  summary: 'Show commands entered in this terminal',
  usage: 'history',
  run: (_a, _s, ctx) => ({
    stdout: ctx.history.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join('\n') + (ctx.history.length ? '\n' : ''),
    code: 0,
  }),
});

def({
  name: 'echo',
  summary: 'Print text',
  usage: 'echo [-n] [text...]',
  run(args) {
    const noNl = args[0] === '-n';
    const text = (noNl ? args.slice(1) : args).join(' ');
    return { stdout: noNl ? text : text + '\n', code: 0 };
  },
});

def({
  name: 'ls',
  summary: 'List directory contents (-a hidden, -l long)',
  usage: 'ls [-a] [-l] [path...]',
  run(args, _s, ctx) {
    const { flags, operands } = parseFlags(args);
    const all = flags.has('a');
    const long = flags.has('l');
    const targets = operands.length ? operands : ['.'];
    let out = '';
    let err = '';
    const render = (names: { name: string; node: VNode }[]) => {
      if (long) {
        return (
          names
            .map(({ name, node }) => {
              const size = node.type === 'file' ? byteLength(node.content) : 4096;
              return `${perms(node)} 1 ${'user'.padEnd(5)} ${String(size).padStart(6)} ${node.mtime} ${name}${node.type === 'dir' ? '/' : ''}`;
            })
            .join('\n') + (names.length ? '\n' : '')
        );
      }
      return names.length ? names.map(({ name, node }) => name + (node.type === 'dir' ? '/' : '')).join('  ') + '\n' : '';
    };
    targets.forEach((t, idx) => {
      const abs = resolvePath(ctx, t);
      try {
        const node = ctx.vfs.stat(abs, ctx.user);
        if (node.type === 'file') {
          out += render([{ name: t, node }]);
          return;
        }
        const entries = ctx.vfs.list(abs, ctx.user, all);
        if (targets.length > 1) out += `${idx > 0 ? '\n' : ''}${t}:\n`;
        out += render(entries);
      } catch (e) {
        err += fail('ls', t, e).replace(`ls: ${t}:`, `ls: cannot access '${t}':`);
      }
    });
    return { stdout: out, stderr: err, code: err ? 2 : 0 };
  },
});

def({
  name: 'cd',
  summary: 'Change directory',
  usage: 'cd [path]',
  run(args, _s, ctx) {
    const target = args[0] ?? '~';
    const abs = resolvePath(ctx, target);
    try {
      const node = ctx.vfs.stat(abs, ctx.user);
      if (node.type !== 'dir') return { stderr: `cd: ${target}: Not a directory\n`, code: 1 };
      ctx.vfs.list(abs, ctx.user, true); // enforces access
      ctx.setCwd(abs);
      return { code: 0 };
    } catch (e) {
      return { stderr: fail('cd', target, e), code: 1 };
    }
  },
});

def({
  name: 'cat',
  summary: 'Print file contents',
  usage: 'cat [file...]',
  run(args, stdin, ctx) {
    if (args.length === 0 || (args.length === 1 && args[0] === '-')) {
      if (stdin === null) return { stderr: 'cat: missing file operand\n', code: 1 };
      return { stdout: stdin, code: 0 };
    }
    let out = '';
    let err = '';
    for (const a of args) {
      try {
        out += ctx.vfs.readFile(resolvePath(ctx, a), ctx.user);
      } catch (e) {
        err += fail('cat', a, e);
      }
    }
    return { stdout: out, stderr: err, code: err ? 1 : 0 };
  },
});

function headTail(which: 'head' | 'tail'): Command {
  return {
    name: which,
    summary: `Output the ${which === 'head' ? 'first' : 'last'} lines of a file (default 10)`,
    usage: `${which} [-n N] [file...]`,
    run(args, stdin, ctx) {
      // support -n N, -nN and -N
      let n = 10;
      const rest: string[] = [];
      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === '-n') n = parseInt(args[++i] ?? '', 10);
        else if (/^-n\d+$/.test(a)) n = parseInt(a.slice(2), 10);
        else if (/^-\d+$/.test(a)) n = parseInt(a.slice(1), 10);
        else rest.push(a);
      }
      if (!Number.isFinite(n) || n < 0) return { stderr: `${which}: invalid number of lines\n`, code: 1 };
      const take = (text: string) => {
        const l = lines(text);
        const part = which === 'head' ? l.slice(0, n) : n === 0 ? [] : l.slice(-n);
        return part.length ? part.join('\n') + '\n' : '';
      };
      if (rest.length === 0) {
        if (stdin === null) return { stderr: `${which}: missing file operand\n`, code: 1 };
        return { stdout: take(stdin), code: 0 };
      }
      let out = '';
      let err = '';
      rest.forEach((f, idx) => {
        try {
          const content = ctx.vfs.readFile(resolvePath(ctx, f), ctx.user);
          if (rest.length > 1) out += `${idx ? '\n' : ''}==> ${f} <==\n`;
          out += take(content);
        } catch (e) {
          err += fail(which, f, e);
        }
      });
      return { stdout: out, stderr: err, code: err ? 1 : 0 };
    },
  };
}
def(headTail('head'));
def(headTail('tail'));

def({
  name: 'file',
  summary: 'Identify the type of a file',
  usage: 'file <file...>',
  run(args, _s, ctx) {
    if (args.length === 0) return { stderr: 'file: missing file operand\n', code: 1 };
    let out = '';
    let err = '';
    for (const a of args) {
      try {
        const abs = resolvePath(ctx, a);
        const node = ctx.vfs.stat(abs, ctx.user);
        if (node.type === 'dir') out += `${a}: directory\n`;
        else out += `${a}: ${detectFileType(ctx.vfs.readFile(abs, ctx.user, { silent: true }), a)}\n`;
      } catch (e) {
        err += e instanceof VfsError ? `${a}: cannot open (${e.message})\n` : fail('file', a, e);
      }
    }
    return { stdout: out, stderr: err, code: err ? 1 : 0 };
  },
});

def({
  name: 'grep',
  summary: 'Search for a pattern (-i ignore case, -n line numbers, -v invert, -c count, -r recursive)',
  usage: 'grep [-invcr] <pattern> [file...]',
  run(args, stdin, ctx) {
    const { flags, operands } = parseFlags(args);
    if (operands.length === 0) return { stderr: 'Usage: grep [-invcr] PATTERN [FILE...]\n', code: 2 };
    const [pattern, ...files] = operands;
    let re: RegExp;
    try {
      re = new RegExp(pattern, flags.has('i') ? 'i' : '');
    } catch {
      return { stderr: 'grep: invalid regular expression\n', code: 2 };
    }
    const invert = flags.has('v');
    const num = flags.has('n');
    const count = flags.has('c');
    let out = '';
    let err = '';
    let matched = false;
    const scan = (text: string, label: string | null) => {
      let c = 0;
      lines(text).forEach((line, i) => {
        if (re.test(line) !== invert) {
          c++;
          matched = true;
          if (!count) out += `${label ? label + ':' : ''}${num ? i + 1 + ':' : ''}${line}\n`;
        }
      });
      if (count) out += `${label ? label + ':' : ''}${c}\n`;
    };
    if (files.length === 0) {
      if (flags.has('r')) files.push('.');
      else if (stdin === null) return { stderr: 'grep: no input (pipe data or name a file)\n', code: 2 };
      else scan(stdin, null);
    }
    const multi = files.length > 1 || flags.has('r');
    for (const f of files) {
      const abs = resolvePath(ctx, f);
      try {
        const node = ctx.vfs.stat(abs, ctx.user);
        if (node.type === 'dir') {
          if (!flags.has('r')) {
            err += `grep: ${f}: Is a directory\n`;
            continue;
          }
          ctx.vfs.walk(
            abs,
            ctx.user,
            (p, n) => {
              if (n.type === 'file') {
                const rel = f === '.' ? p.slice(ctx.cwd === '/' ? 1 : ctx.cwd.length + 1) || p : p;
                scan(ctx.vfs.readFile(p, ctx.user), rel);
              }
            },
            (p) => (err += `grep: ${p}: Permission denied\n`),
          );
        } else {
          scan(ctx.vfs.readFile(abs, ctx.user), multi ? f : null);
        }
      } catch (e) {
        err += fail('grep', f, e);
      }
    }
    return { stdout: out, stderr: err, code: err ? 2 : matched ? 0 : 1 };
  },
});

def({
  name: 'find',
  summary: 'Search for files (-name glob, -type f|d)',
  usage: 'find [path] [-name pattern] [-type f|d]',
  run(args, _s, ctx) {
    let start = '.';
    let name: RegExp | null = null;
    let type: string | null = null;
    let i = 0;
    if (args[0] && !args[0].startsWith('-')) start = args[i++];
    for (; i < args.length; i++) {
      if (args[i] === '-name') name = globToRegExp(args[++i] ?? '');
      else if (args[i] === '-type') type = args[++i] ?? null;
      else return { stderr: `find: unknown predicate '${args[i]}'\n`, code: 1 };
    }
    const abs = resolvePath(ctx, start);
    let out = '';
    let err = '';
    try {
      ctx.vfs.walk(
        abs,
        ctx.user,
        (p, n) => {
          const base = VFS.basename(p);
          if (name && !name.test(base)) return;
          if (type === 'f' && n.type !== 'file') return;
          if (type === 'd' && n.type !== 'dir') return;
          const shown = start.startsWith('/') || start === '~' ? p : p === abs ? start : `${start.replace(/\/$/, '')}${p.slice(abs.length)}`;
          out += shown + '\n';
        },
        (p) => (err += `find: '${p}': Permission denied\n`),
      );
    } catch (e) {
      err += fail('find', start, e).replace(`find: ${start}:`, `find: '${start}':`);
    }
    return { stdout: out, stderr: err, code: err ? 1 : 0 };
  },
});

def({
  name: 'strings',
  summary: 'Extract printable strings from a file (-n min length)',
  usage: 'strings [-n N] [file]',
  run(args, stdin, ctx) {
    const { values, operands } = parseFlags(args, ['n']);
    const min = values.n ? parseInt(values.n, 10) : 4;
    if (!Number.isFinite(min) || min < 1) return { stderr: 'strings: invalid minimum string length\n', code: 1 };
    let text: string;
    if (operands.length === 0) {
      if (stdin === null) return { stderr: 'strings: missing file operand\n', code: 1 };
      text = stdin;
    } else {
      try {
        text = ctx.vfs.readFile(resolvePath(ctx, operands[0]), ctx.user);
      } catch (e) {
        return { stderr: fail('strings', operands[0], e), code: 1 };
      }
    }
    const found = text.match(new RegExp(`[\\x20-\\x7e]{${min},}`, 'g')) ?? [];
    return { stdout: found.length ? found.join('\n') + '\n' : '', code: 0 };
  },
});

def({
  name: 'base64',
  summary: 'Encode or decode Base64 (-d decode, -w N wrap width)',
  usage: 'base64 [-d] [-w N] [file]',
  run(args, stdin, ctx) {
    const { flags, values, operands } = parseFlags(args, ['w']);
    const decode = flags.has('d') || flags.has('decode');
    const wrap = values.w !== undefined ? parseInt(values.w, 10) : 76;
    if (!Number.isFinite(wrap) || wrap < 0) return { stderr: `base64: invalid wrap size: '${values.w}'\n`, code: 1 };
    let input: string;
    if (operands.length === 0 || operands[0] === '-') {
      if (stdin === null) return { stderr: 'base64: no input (pipe data or name a file)\n', code: 1 };
      input = stdin;
    } else {
      try {
        input = ctx.vfs.readFile(resolvePath(ctx, operands[0]), ctx.user);
      } catch (e) {
        return { stderr: fail('base64', operands[0], e), code: 1 };
      }
    }
    if (decode) {
      const r = base64Decode(input);
      if (!r.ok) return { stderr: `base64: ${r.error}\n`, code: 1 };
      return { stdout: r.text, code: 0 };
    }
    const enc = base64Encode(input, wrap);
    return { stdout: enc + '\n', code: 0 };
  },
});

def({
  name: 'rot13',
  summary: 'Apply the ROT13 letter substitution to a file or piped text',
  usage: 'rot13 [file]',
  run(args, stdin, ctx) {
    if (args.length === 0) {
      if (stdin === null) return { stderr: 'rot13: no input (pipe data or name a file)\n', code: 1 };
      return { stdout: rot13(stdin), code: 0 };
    }
    try {
      return { stdout: rot13(ctx.vfs.readFile(resolvePath(ctx, args[0]), ctx.user)), code: 0 };
    } catch (e) {
      return { stderr: fail('rot13', args[0], e), code: 1 };
    }
  },
});

def({
  name: 'mkdir',
  summary: 'Create directories (-p create parents)',
  usage: 'mkdir [-p] <dir...>',
  run(args, _s, ctx) {
    const { flags, operands } = parseFlags(args);
    if (!operands.length) return { stderr: 'mkdir: missing operand\n', code: 1 };
    let err = '';
    for (const o of operands) {
      try {
        ctx.vfs.mkdir(resolvePath(ctx, o), ctx.user, { parents: flags.has('p') });
      } catch (e) {
        err += e instanceof VfsError ? `mkdir: cannot create directory '${o}': ${e.message}\n` : fail('mkdir', o, e);
      }
    }
    return { stderr: err, code: err ? 1 : 0 };
  },
});

def({
  name: 'touch',
  summary: 'Create an empty file',
  usage: 'touch <file...>',
  run(args, _s, ctx) {
    if (!args.length) return { stderr: 'touch: missing file operand\n', code: 1 };
    let err = '';
    for (const o of args) {
      const abs = resolvePath(ctx, o);
      try {
        if (!ctx.vfs.exists(abs, ctx.user)) ctx.vfs.writeFile(abs, '', ctx.user);
      } catch (e) {
        err += e instanceof VfsError ? `touch: cannot touch '${o}': ${e.message}\n` : fail('touch', o, e);
      }
    }
    return { stderr: err, code: err ? 1 : 0 };
  },
});

def({
  name: 'rm',
  summary: 'Remove files (-r directories, -f ignore missing)',
  usage: 'rm [-rf] <path...>',
  run(args, _s, ctx) {
    const { flags, operands } = parseFlags(args);
    if (!operands.length) return { stderr: 'rm: missing operand\n', code: 1 };
    let err = '';
    for (const o of operands) {
      try {
        ctx.vfs.remove(resolvePath(ctx, o), ctx.user, { recursive: flags.has('r') || flags.has('R') });
      } catch (e) {
        if (e instanceof VfsError && e.code === 'ENOENT' && flags.has('f')) continue;
        err += e instanceof VfsError ? `rm: cannot remove '${o}': ${e.message}\n` : fail('rm', o, e);
      }
    }
    return { stderr: err, code: err ? 1 : 0 };
  },
});

def({
  name: 'cp',
  summary: 'Copy files (-r directories)',
  usage: 'cp [-r] <source> <dest>',
  run(args, _s, ctx) {
    const { flags, operands } = parseFlags(args);
    if (operands.length !== 2) return { stderr: 'cp: usage: cp [-r] SOURCE DEST\n', code: 1 };
    try {
      ctx.vfs.copy(resolvePath(ctx, operands[0]), resolvePath(ctx, operands[1]), ctx.user, {
        recursive: flags.has('r') || flags.has('R'),
      });
      return { code: 0 };
    } catch (e) {
      return {
        stderr: e instanceof VfsError ? `cp: cannot copy '${operands[0]}': ${e.message}\n` : fail('cp', operands[0], e),
        code: 1,
      };
    }
  },
});

def({
  name: 'mv',
  summary: 'Move or rename files',
  usage: 'mv <source> <dest>',
  run(args, _s, ctx) {
    if (args.length !== 2) return { stderr: 'mv: usage: mv SOURCE DEST\n', code: 1 };
    try {
      ctx.vfs.move(resolvePath(ctx, args[0]), resolvePath(ctx, args[1]), ctx.user);
      return { code: 0 };
    } catch (e) {
      return {
        stderr: e instanceof VfsError ? `mv: cannot move '${args[0]}': ${e.message}\n` : fail('mv', args[0], e),
        code: 1,
      };
    }
  },
});


def({
  name: 'stat',
  summary: 'Show file details and metadata',
  usage: 'stat <file...>',
  run(args, _s, ctx) {
    if (!args.length) return { stderr: 'stat: missing operand\n', code: 1 };
    let out = '';
    let err = '';
    for (const a of args) {
      try {
        const abs = resolvePath(ctx, a);
        const node = ctx.vfs.stat(abs, ctx.user);
        const size = node.type === 'file' ? byteLength(node.content) : 4096;
        const type = node.type === 'dir' ? 'directory' : detectFileType(ctx.vfs.readFile(abs, ctx.user, { silent: true }), a);
        out += `  File: ${a}\n  Size: ${size}\tType: ${type}\nAccess: ${perms(node)}\nModify: ${node.mtime}\n`;
        if (node.type === 'file' && node.meta) for (const [k, v] of Object.entries(node.meta)) out += ` Meta: ${k}: ${v}\n`;
      } catch (e) {
        err += fail('stat', a, e).replace(`stat: ${a}:`, `stat: cannot stat '${a}':`);
      }
    }
    return { stdout: out, stderr: err, code: err ? 1 : 0 };
  },
});

def({
  name: 'unzip',
  summary: 'List (-l) or extract (-d dir) a zip archive',
  usage: 'unzip [-l] <archive.zip> [-d dir]',
  run(args, _s, ctx) {
    const { flags, values, operands } = parseFlags(args, ['d']);
    if (!operands.length) return { stderr: 'Usage: unzip [-l] file.zip [-d dir]\n', code: 1 };
    const name = operands[0];
    let raw: string;
    try {
      raw = ctx.vfs.readFile(resolvePath(ctx, name), ctx.user);
    } catch (e) {
      return { stderr: fail('unzip', name, e).replace(`unzip: ${name}:`, `unzip: cannot find or open ${name}:`), code: 9 };
    }
    let entries: { name: string; content: string }[];
    try {
      if (!raw.startsWith('PK\u0003\u0004')) throw new Error('sig');
      const parsed = JSON.parse(raw.slice(4)) as { entries?: unknown };
      if (!Array.isArray(parsed.entries)) throw new Error('shape');
      entries = parsed.entries.map((x) => {
        const e = x as { name?: unknown; content?: unknown };
        if (typeof e.name !== 'string' || typeof e.content !== 'string' || !/^[^/\\]+$/.test(e.name) || e.name === '..') throw new Error('entry');
        return { name: e.name, content: e.content };
      });
    } catch {
      return { stderr: `Archive:  ${name}\n  End-of-central-directory signature not found. Either this file is not a zipfile, or it constitutes one disk of a multi-part archive.\n`, code: 9 };
    }
    if (flags.has('l')) {
      const rows = entries.map((e) => `${String(byteLength(e.content)).padStart(8)}  ${e.name}`).join('\n');
      return { stdout: `Archive:  ${name}\n  Length  Name\n--------  ----\n${rows}\n--------  ----\n${String(entries.length).padStart(8)}  ${entries.length} files\n`, code: 0 };
    }
    const dir = resolvePath(ctx, values.d ?? '.');
    let out = `Archive:  ${name}\n`;
    try {
      ctx.vfs.mkdir(dir, ctx.user, { parents: true });
      for (const e of entries) {
        ctx.vfs.writeFile(VFS.join(dir, e.name), e.content, ctx.user);
        out += `  inflating: ${(values.d ? values.d.replace(/\/$/, '') + '/' : '') + e.name}\n`;
      }
    } catch (e) {
      return { stdout: out, stderr: fail('unzip', values.d ?? '.', e).replace('unzip:', 'unzip: cannot extract to'), code: 1 };
    }
    return { stdout: out, code: 0 };
  },
});

def({
  name: 'curl',
  summary: 'Fetch a page from the virtual network (only nexus.local exists)',
  usage: 'curl [-i] [-X METHOD] [-d data] [-H "Name: value"] [-b "name=value"] <url>',
  run(args, _s, ctx) {
    let include = false;
    let method: string | null = null;
    let data: string | null = null;
    let cookie = '';
    const headers: Record<string, string> = {};
    let url = '';
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-i' || a === '--include') include = true;
      else if (a === '-s' || a === '--silent') continue;
      else if (a === '-X') method = (args[++i] ?? '').toUpperCase();
      else if (a === '-d' || a === '--data') data = args[++i] ?? '';
      else if (a === '-b' || a === '--cookie') cookie = args[++i] ?? '';
      else if (a === '-H') {
        const h = args[++i] ?? '';
        const k = h.indexOf(':');
        if (k > 0) headers[h.slice(0, k).trim()] = h.slice(k + 1).trim();
      } else if (a.startsWith('-')) return { stderr: `curl: option ${a}: is unknown\n`, code: 2 };
      else url = a;
    }
    if (!url) return { stderr: 'curl: try \'curl --help\' or \'help curl\' for more information\n', code: 2 };
    const target = parseTarget(url);
    if (!target.ok) {
      const code = target.error.startsWith('DNS') ? 6 : 1;
      const msg = code === 6 ? `curl: (6) Could not resolve host: ${url.replace(/^https?:\/\//, '').split('/')[0]}` : `curl: (1) ${target.error}`;
      return { stderr: msg + '\n', code };
    }
    const m = method ?? (data !== null ? 'POST' : 'GET');
    if (cookie) headers.Cookie = headers.Cookie ? `${headers.Cookie}; ${cookie}` : cookie;
    if (data !== null && !Object.keys(headers).some((k) => k.toLowerCase() === 'content-type')) headers['Content-Type'] = 'application/x-www-form-urlencoded';
    const { res } = handleRequest({ method: m, url: target.url.toString(), headers, body: data ?? undefined });
    ctx.emit({ type: 'web', source: 'curl', method: m, path: target.url.pathname, query: target.url.search, status: res.status, body: res.body });
    let out = '';
    if (include) {
      out += `HTTP/1.1 ${res.status} ${res.statusText}\n`;
      for (const [k, v] of Object.entries(res.headers)) out += `${k}: ${v}\n`;
      out += '\n';
    }
    out += res.body;
    if (!out.endsWith('\n')) out += '\n';
    return { stdout: out, code: 0 };
  },
});

def({
  name: 'xxd',
  summary: 'Display hex dump of a file or stdin',
  usage: 'xxd [file]',
  run(args, stdin, ctx) {
    let content = stdin ?? '';
    if (args[0]) {
      try {
        content = ctx.vfs.readFile(resolvePath(ctx, args[0]), ctx.user);
      } catch (e) {
        return { stderr: fail('xxd', args[0], e), code: 1 };
      }
    }
    const bytes = Array.from(content).map((c) => c.charCodeAt(0) & 0xff);
    let out = '';
    for (let i = 0; i < bytes.length; i += 16) {
      const slice = bytes.slice(i, i + 16);
      const off = i.toString(16).padStart(8, '0');
      const hex = slice.map((b) => b.toString(16).padStart(2, '0')).join(' ').padEnd(47, ' ');
      const asc = slice.map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.')).join('');
      out += `${off}: ${hex}  ${asc}\n`;
    }
    return { stdout: out, code: 0 };
  },
});

def({
  name: 'xor',
  summary: 'XOR hex bytes with a hex key (e.g. xor 0x55 27 3a 3a)',
  usage: 'xor <hex_key> <hex_bytes...>',
  run(args, stdin) {
    if (args.length < 1) return { stderr: 'xor: missing key (usage: xor <hex_key> <hex_bytes...>)\n', code: 2 };
    const keyClean = args[0].replace(/^0x/i, '');
    if (!/^[0-9a-f]{1,2}$/i.test(keyClean)) return { stderr: `xor: invalid hex key '${args[0]}'\n`, code: 2 };
    const key = parseInt(keyClean, 16);
    const rawTokens = (args.length > 1 ? args.slice(1).join(' ') : (stdin ?? '')).trim().split(/[\s,]+/).filter(Boolean);
    if (!rawTokens.length) return { stderr: 'xor: no hex bytes provided\n', code: 2 };
    const decoded: number[] = [];
    for (const t of rawTokens) {
      const c = t.replace(/^0x/i, '');
      if (!/^[0-9a-f]{1,2}$/i.test(c)) return { stderr: `xor: invalid hex byte '${t}'\n`, code: 2 };
      decoded.push(parseInt(c, 16) ^ key);
    }
    const text = decoded.map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.')).join('');
    return { stdout: text + '\n', code: 0 };
  },
});

export const COMMANDS: ReadonlyArray<Command> = commands;
export const COMMAND_MAP: ReadonlyMap<string, Command> = new Map(commands.map((c) => [c.name, c]));
export { isHidden };
