import { beforeEach, describe, expect, it } from 'vitest';
import { createInitialFilesystem } from '@/data/filesystem';
import { VirtualFileSystem } from '@/virtual-os/filesystem/vfs';
import { executeLine, type ShellSession } from '@/virtual-os/terminal/shell';
import { handleRequest, parseTarget } from '@/virtual-os/web/server';
import { ADMIN_PASSWORD, ADMIN_USER, FLAG_CHAPTER3, FLAG_OPTIONAL_COOKIE, SESSION_TOKEN } from '@/data/website';
import type { GameEvent } from '@/types';

const get = (path: string, cookie = '') =>
  handleRequest({ method: 'GET', url: `http://nexus.local${path}`, headers: cookie ? { Cookie: cookie } : {} });
const post = (path: string, body: string, cookie = '') =>
  handleRequest({ method: 'POST', url: `http://nexus.local${path}`, headers: cookie ? { Cookie: cookie } : {}, body });

describe('isolation: only nexus.local resolves', () => {
  it('accepts the internal host in several spellings', () => {
    for (const t of ['nexus.local', 'nexus.local/old-docs', 'http://nexus.local/x?a=1']) expect(parseTarget(t).ok).toBe(true);
  });
  it('rejects real hosts and https without any request', () => {
    const real = parseTarget('http://example.com/');
    expect(real.ok).toBe(false);
    expect(!real.ok && real.error).toContain('NXDOMAIN');
    expect(parseTarget('https://nexus.local/').ok).toBe(false);
    expect(parseTarget('ftp://nexus.local/').ok).toBe(false);
    expect(parseTarget('http://localhost:3000/').ok).toBe(false);
    expect(parseTarget('http://127.0.0.1/').ok).toBe(false);
    expect(handleRequest({ method: 'GET', url: 'http://example.com/', headers: {} }).res.status).toBe(502);
  });
  it('resolves relative links against the current page', () => {
    const t = parseTarget('/login', 'http://nexus.local/old-docs');
    expect(t.ok && t.url.pathname).toBe('/login');
  });
});

describe('site behaviour', () => {
  it('home page: source comment points to the legacy docs; sets a weak role cookie', () => {
    const r = get('/');
    expect(r.res.status).toBe(200);
    expect(r.res.body).toContain('<!-- TODO(dev): staging docs are still live at /old-docs');
    expect(r.setCookies.role).toBe(btoa('guest'));
    expect(get('/', 'role=Z3Vlc3Q=').setCookies.role).toBeUndefined();
  });
  it('legacy docs describe the endpoints and the debug flag', () => {
    const b = get('/old-docs').res.body;
    expect(b).toContain('ENDPOINT REFERENCE (legacy)');
    expect(b).toContain('?debug=1');
    expect(b).toContain('/api/user?id=N');
  });
  it('/api/status leaks internal paths only with debug=1', () => {
    expect(get('/api/status').res.body).not.toContain('backup');
    expect(get('/api/status?debug=2').res.body).not.toContain('backup');
    expect(JSON.parse(get('/api/status?debug=1').res.body).debug.backup).toBe('/backup/gateway.bak');
  });
  it('/api/user: documented ids start at 1, but id=0 leaks the admin account', () => {
    expect(JSON.parse(get('/api/user?id=2').res.body).display).toBe('Adrian Reyes');
    const admin = JSON.parse(get('/api/user?id=0').res.body);
    expect(admin.username).toBe(ADMIN_USER);
    expect(admin.display).toBe('NEXUS_ADMIN');
    expect(get('/api/user?id=99').res.status).toBe(404);
    expect(get('/api/user').res.status).toBe(400);
  });
  it('/backup/gateway.bak exposes the admin password', () => {
    expect(get('/backup/gateway.bak').res.body).toContain(`admin_password=${ADMIN_PASSWORD}`);
  });
  it('login: wrong credentials -> 401 without a session; right ones -> session cookie', () => {
    const bad = post('/login', `username=${ADMIN_USER}&password=letmein`);
    expect(bad.res.status).toBe(401);
    expect(bad.setCookies.session).toBeUndefined();
    expect(post('/login', 'username=admin&password=admin').res.status).toBe(401);
    const ok = post('/login', `username=${ADMIN_USER}&password=${encodeURIComponent(ADMIN_PASSWORD)}`);
    expect(ok.res.status).toBe(200);
    expect(ok.setCookies.session).toBe(SESSION_TOKEN);
    expect(ok.res.headers['Set-Cookie']).toContain('session=');
  });
  it('/admin needs the server-issued session (a made-up cookie does not work)', () => {
    expect(get('/admin').res.status).toBe(403);
    expect(get('/admin', 'session=admin').res.status).toBe(403);
    expect(get('/admin', `role=${btoa('admin')}`).res.status).toBe(403);
    const r = get('/admin', `session=${SESSION_TOKEN}`);
    expect(r.res.status).toBe(200);
    expect(r.res.body).toContain(FLAG_CHAPTER3);
    expect(r.res.body).toContain('AUTONOMOUS FACILITY INTELLIGENCE');
  });
  it('hidden admin endpoint trusts a client-side cookie (optional challenge)', () => {
    expect(get('/robots.txt').res.body).toContain('Disallow: /n3xus-admin');
    expect(get('/n3xus-admin').res.body).toContain("role 'none'");
    expect(get('/n3xus-admin', `role=${btoa('guest')}`).res.body).toContain("role 'guest'");
    const r = get('/n3xus-admin', `role=${btoa('admin')}`);
    expect(r.res.status).toBe(200);
    expect(r.res.body).toContain(FLAG_OPTIONAL_COOKIE);
  });
  it('method and unknown path handling', () => {
    expect(post('/', 'x=1').res.status).toBe(405);
    expect(get('/nope').res.status).toBe(404);
  });
});

describe('curl in the virtual terminal', () => {
  let events: GameEvent[];
  let session: ShellSession;
  const run = (line: string) => executeLine(session, line, (e) => events.push(e)).lines.map((l) => l.text).join('\n');
  beforeEach(() => {
    events = [];
    session = { vfs: new VirtualFileSystem(createInitialFilesystem()), computerId: 'it_ws', user: 'itadmin', home: '/it', cwd: '/it', history: [] };
  });

  it('GET with a query string; headers with -i', () => {
    expect(run('curl nexus.local/api/user?id=0')).toContain('"display": "NEXUS_ADMIN"');
    const out = run('curl -i nexus.local/');
    expect(out).toContain('HTTP/1.1 200 OK');
    expect(out).toContain('Set-Cookie: role=Z3Vlc3Q=');
    expect(out).toContain('Content-Type: text/html');
  });
  it('POST login and cookie replay reach the flag', () => {
    const login = run(`curl -i -d "username=${ADMIN_USER}&password=${ADMIN_PASSWORD}" nexus.local/login`);
    expect(login).toContain('Set-Cookie: session=');
    expect(run('curl nexus.local/admin')).toContain('403 Forbidden');
    expect(run(`curl -b "session=${SESSION_TOKEN}" nexus.local/admin`)).toContain(FLAG_CHAPTER3);
    expect(run(`curl -H "Cookie: role=${btoa('admin')}" nexus.local/n3xus-admin`)).toContain(FLAG_OPTIONAL_COOKIE);
  });
  it('refuses real hosts and other schemes', () => {
    expect(run('curl http://example.com')).toContain('curl: (6) Could not resolve host: example.com');
    expect(run('curl https://nexus.local')).toContain('curl: (1)');
    expect(run('curl')).toContain("try 'curl --help'");
  });
  it('emits a web event per request with status and body', () => {
    run('curl nexus.local/old-docs');
    const e = events.find((x) => x.type === 'web');
    expect(e && e.type === 'web' && e.status).toBe(200);
    expect(e && e.type === 'web' && e.body).toContain('ENDPOINT REFERENCE');
    expect(e && e.type === 'web' && e.source).toBe('curl');
  });
});
