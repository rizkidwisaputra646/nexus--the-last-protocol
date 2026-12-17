/**
 * Virtual filesystem shared by every NEXUS OS application.
 * It lives purely in memory (and in the save file); it never touches real files.
 */

export interface VFile {
  type: 'file';
  content: string;
  readOnly?: boolean;
  hidden?: boolean;
  meta?: Record<string, string>;
  mtime: string;
}

export interface VDir {
  type: 'dir';
  children: Record<string, VNode>;
  /** Only these users may list / enter / read below this directory. */
  restrictedTo?: string[];
  readOnly?: boolean;
  hidden?: boolean;
  mtime: string;
}

export type VNode = VFile | VDir;

export type VfsErrorCode =
  | 'ENOENT'
  | 'EACCES'
  | 'EISDIR'
  | 'ENOTDIR'
  | 'EEXIST'
  | 'ENOTEMPTY'
  | 'EINVAL';

const ERROR_TEXT: Record<VfsErrorCode, string> = {
  ENOENT: 'No such file or directory',
  EACCES: 'Permission denied',
  EISDIR: 'Is a directory',
  ENOTDIR: 'Not a directory',
  EEXIST: 'File exists',
  ENOTEMPTY: 'Directory not empty',
  EINVAL: 'Invalid argument',
};

export class VfsError extends Error {
  constructor(
    public code: VfsErrorCode,
    public path: string,
  ) {
    super(ERROR_TEXT[code]);
  }
}

export interface DirEntry {
  name: string;
  node: VNode;
}

export function isHidden(name: string, node: VNode): boolean {
  return name.startsWith('.') || !!node.hidden;
}

export function nowStamp(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

export function byteLength(s: string): number {
  return new TextEncoder().encode(s).length;
}

export class VirtualFileSystem {
  private root: VDir;
  private listeners = new Set<() => void>();
  private version = 0;
  private readListener: ((path: string) => void) | null = null;

  constructor(root: VDir) {
    this.root = root;
  }

  // ---- reactivity -------------------------------------------------------
  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };
  getVersion = (): number => this.version;
  private emit() {
    this.version++;
    this.listeners.forEach((l) => l());
  }
  setReadListener(fn: ((path: string) => void) | null) {
    this.readListener = fn;
  }

  /** Replace the whole tree (new game / load). */
  load(root: VDir) {
    this.root = root;
    this.emit();
  }
  snapshot(): VDir {
    return JSON.parse(JSON.stringify(this.root)) as VDir;
  }

  // ---- paths -------------------------------------------------------------
  static normalize(path: string, cwd = '/'): string {
    const parts = (path.startsWith('/') ? path : `${cwd}/${path}`).split('/');
    const out: string[] = [];
    for (const p of parts) {
      if (p === '' || p === '.') continue;
      if (p === '..') out.pop();
      else out.push(p);
    }
    return '/' + out.join('/');
  }
  static split(abs: string): string[] {
    return abs.split('/').filter(Boolean);
  }
  static basename(abs: string): string {
    const p = VirtualFileSystem.split(abs);
    return p.length ? p[p.length - 1] : '/';
  }
  static dirname(abs: string): string {
    const p = VirtualFileSystem.split(abs);
    p.pop();
    return '/' + p.join('/');
  }
  static join(dir: string, name: string): string {
    return dir === '/' ? `/${name}` : `${dir}/${name}`;
  }

  // ---- lookup ------------------------------------------------------------
  private lookup(abs: string, user: string, needContents = false): VNode {
    const parts = VirtualFileSystem.split(abs);
    let node: VNode = this.root;
    for (let i = 0; i < parts.length; i++) {
      if (node.type !== 'dir') throw new VfsError('ENOTDIR', abs);
      if (node.restrictedTo && !node.restrictedTo.includes(user)) throw new VfsError('EACCES', abs);
      const child: VNode | undefined = node.children[parts[i]];
      if (!child) throw new VfsError('ENOENT', abs);
      node = child;
    }
    if (needContents && node.type === 'dir' && node.restrictedTo && !node.restrictedTo.includes(user)) {
      throw new VfsError('EACCES', abs);
    }
    return node;
  }

  exists(abs: string, user: string): boolean {
    try {
      this.lookup(abs, user);
      return true;
    } catch {
      return false;
    }
  }
  stat(abs: string, user: string): VNode {
    return this.lookup(abs, user);
  }
  isDir(abs: string, user: string): boolean {
    try {
      return this.lookup(abs, user).type === 'dir';
    } catch {
      return false;
    }
  }

  list(abs: string, user: string, showHidden = false): DirEntry[] {
    const node = this.lookup(abs, user, true);
    if (node.type !== 'dir') throw new VfsError('ENOTDIR', abs);
    return Object.entries(node.children)
      .filter(([name, n]) => showHidden || !isHidden(name, n))
      .map(([name, n]) => ({ name, node: n }))
      .sort((a, b) => {
        if (a.node.type !== b.node.type) return a.node.type === 'dir' ? -1 : 1;
        return a.name.replace(/^\./, '').localeCompare(b.name.replace(/^\./, ''));
      });
  }

  readFile(abs: string, user: string, opts: { silent?: boolean } = {}): string {
    const node = this.lookup(abs, user);
    if (node.type === 'dir') throw new VfsError('EISDIR', abs);
    if (!opts.silent) this.readListener?.(abs);
    return node.content;
  }

  // ---- mutation ----------------------------------------------------------
  private parentFor(abs: string, user: string): { dir: VDir; name: string } {
    if (abs === '/') throw new VfsError('EINVAL', abs);
    const parent = this.lookup(VirtualFileSystem.dirname(abs), user, true);
    if (parent.type !== 'dir') throw new VfsError('ENOTDIR', abs);
    return { dir: parent, name: VirtualFileSystem.basename(abs) };
  }

  writeFile(abs: string, content: string, user: string, opts: { append?: boolean } = {}) {
    const { dir, name } = this.parentFor(abs, user);
    const existing = dir.children[name];
    if (existing) {
      if (existing.type === 'dir') throw new VfsError('EISDIR', abs);
      if (existing.readOnly) throw new VfsError('EACCES', abs);
      existing.content = opts.append ? existing.content + content : content;
      existing.mtime = nowStamp();
    } else {
      if (dir.readOnly) throw new VfsError('EACCES', abs);
      dir.children[name] = { type: 'file', content, mtime: nowStamp() };
    }
    dir.mtime = nowStamp();
    this.emit();
  }

  mkdir(abs: string, user: string, opts: { parents?: boolean } = {}) {
    if (opts.parents) {
      let cur = '/';
      for (const part of VirtualFileSystem.split(abs)) {
        cur = VirtualFileSystem.join(cur, part);
        if (!this.exists(cur, user)) this.mkdir(cur, user);
        else if (!this.isDir(cur, user)) throw new VfsError('ENOTDIR', cur);
      }
      return;
    }
    const { dir, name } = this.parentFor(abs, user);
    if (dir.children[name]) throw new VfsError('EEXIST', abs);
    if (dir.readOnly) throw new VfsError('EACCES', abs);
    dir.children[name] = { type: 'dir', children: {}, mtime: nowStamp() };
    dir.mtime = nowStamp();
    this.emit();
  }

  remove(abs: string, user: string, opts: { recursive?: boolean } = {}) {
    const node = this.lookup(abs, user);
    const { dir, name } = this.parentFor(abs, user);
    if (dir.readOnly || node.readOnly) throw new VfsError('EACCES', abs);
    if (node.type === 'dir') {
      if (!opts.recursive) throw new VfsError('EISDIR', abs);
      if (this.containsProtected(node)) throw new VfsError('EACCES', abs);
    }
    delete dir.children[name];
    dir.mtime = nowStamp();
    this.emit();
  }

  private containsProtected(d: VDir): boolean {
    return Object.values(d.children).some((c) =>
      c.type === 'file' ? !!c.readOnly : !!c.readOnly || this.containsProtected(c),
    );
  }

  copy(src: string, dst: string, user: string, opts: { recursive?: boolean } = {}) {
    const node = this.lookup(src, user);
    let target = dst;
    if (this.exists(dst, user) && this.isDir(dst, user)) {
      target = VirtualFileSystem.join(dst, VirtualFileSystem.basename(src));
    }
    if (node.type === 'dir') {
      if (!opts.recursive) throw new VfsError('EISDIR', src);
      if (target === src || target.startsWith(src + '/')) throw new VfsError('EINVAL', dst);
    }
    const { dir, name } = this.parentFor(target, user);
    if (dir.readOnly) throw new VfsError('EACCES', target);
    const existing = dir.children[name];
    if (existing && (existing.type === 'dir' || existing.readOnly)) {
      throw new VfsError(existing.type === 'dir' ? 'EISDIR' : 'EACCES', target);
    }
    const clone = JSON.parse(JSON.stringify(node)) as VNode;
    // Copies are the player's own files: drop protection flags.
    const strip = (n: VNode) => {
      delete n.readOnly;
      n.mtime = nowStamp();
      if (n.type === 'dir') {
        delete n.restrictedTo;
        Object.values(n.children).forEach(strip);
      }
    };
    strip(clone);
    dir.children[name] = clone;
    dir.mtime = nowStamp();
    this.emit();
  }

  move(src: string, dst: string, user: string) {
    const node = this.lookup(src, user);
    const { dir: sdir, name: sname } = this.parentFor(src, user);
    if (sdir.readOnly || node.readOnly) throw new VfsError('EACCES', src);
    let target = dst;
    if (this.exists(dst, user) && this.isDir(dst, user)) {
      target = VirtualFileSystem.join(dst, sname);
    }
    if (node.type === 'dir' && (target === src || target.startsWith(src + '/'))) {
      throw new VfsError('EINVAL', dst);
    }
    const { dir: ddir, name: dname } = this.parentFor(target, user);
    if (ddir.readOnly) throw new VfsError('EACCES', target);
    const existing = ddir.children[dname];
    if (existing && (existing.type === 'dir' || existing.readOnly)) {
      throw new VfsError(existing.type === 'dir' ? 'EISDIR' : 'EACCES', target);
    }
    delete sdir.children[sname];
    ddir.children[dname] = node;
    sdir.mtime = ddir.mtime = nowStamp();
    this.emit();
  }

  /** Recursive walk (used by find / grep -r / search). Skips unreadable dirs. */
  walk(abs: string, user: string, visit: (path: string, node: VNode) => void, onDenied?: (p: string) => void) {
    const node = this.lookup(abs, user);
    visit(abs, node);
    if (node.type !== 'dir') return;
    if (node.restrictedTo && !node.restrictedTo.includes(user)) {
      onDenied?.(abs);
      return;
    }
    for (const name of Object.keys(node.children).sort()) {
      const childPath = VirtualFileSystem.join(abs, name);
      const child = node.children[name];
      if (child.type === 'dir' && child.restrictedTo && !child.restrictedTo.includes(user)) {
        visit(childPath, child);
        onDenied?.(childPath);
        continue;
      }
      this.walk(childPath, user, visit, onDenied);
    }
  }
}

/** Structural validation used when restoring a save. */
export function isValidDir(value: unknown, depth = 0): value is VDir {
  if (depth > 12 || typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  if (v.type !== 'dir' || typeof v.children !== 'object' || v.children === null) return false;
  if (typeof v.mtime !== 'string') return false;
  for (const [name, child] of Object.entries(v.children as Record<string, unknown>)) {
    if (!name || name.includes('/')) return false;
    if (typeof child !== 'object' || child === null) return false;
    const c = child as Record<string, unknown>;
    if (c.type === 'file') {
      if (typeof c.content !== 'string' || typeof c.mtime !== 'string') return false;
    } else if (!isValidDir(child, depth + 1)) return false;
  }
  return true;
}
