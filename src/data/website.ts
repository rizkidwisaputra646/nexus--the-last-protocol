/**
 * The simulated internal site http://nexus.local. Vulnerabilities are INTENTIONAL and purely
 * simulated: debug flag leak, predictable backup path, unauthenticated user enumeration and a
 * client-controlled role cookie. Nothing here talks to a real network.
 */
export const SITE_HOST = 'nexus.local';
export const ADMIN_USER = 'nx_root';
export const ADMIN_PASSWORD = 'Gw-2026!relay';
export const SESSION_TOKEN = 'sess_9f3a71c0';
export const FLAG_CHAPTER3 = 'NCS{gateway_left_open}';
export const FLAG_OPTIONAL_COOKIE = 'NCS{trust_no_cookie}';
export const AI_MARKER = 'AUTONOMOUS FACILITY INTELLIGENCE';

export interface RouteContext {
  method: string;
  path: string;
  query: URLSearchParams;
  form: URLSearchParams;
  cookies: Record<string, string>;
}
export interface RouteResult {
  status: number;
  contentType: string;
  body: string;
  setCookies?: Record<string, string>;
}

const page = (title: string, body: string, extra = '') =>
  `<!DOCTYPE html>\n<html>\n<head><title>${title}</title></head>\n<body>\n${body}\n${extra}</body>\n</html>\n`;
const html = (status: number, title: string, body: string, extra = ''): RouteResult => ({
  status, contentType: 'text/html', body: page(title, body, extra),
});
const json = (status: number, obj: unknown): RouteResult => ({
  status, contentType: 'application/json', body: JSON.stringify(obj, null, 2) + '\n',
});
const text = (status: number, body: string): RouteResult => ({ status, contentType: 'text/plain', body });

const USERS: Record<string, unknown> = {
  '0': { id: 0, username: ADMIN_USER, display: 'NEXUS_ADMIN', role: 'admin', last_login: '2026-03-14 02:38:55' },
  '1': { id: 1, username: 'mayas', display: 'Maya Santoso', role: 'operations', last_login: '2026-03-14 02:24:18' },
  '2': { id: 2, username: 'adrian', display: 'Adrian Reyes', role: 'security', last_login: '2026-03-14 02:22:40' },
  '3': { id: 3, username: 'rafi', display: 'Rafi', role: 'facility', last_login: '2026-03-13 22:01:09' },
};

const b64 = (s: string) => btoa(s);
const unb64 = (s: string) => {
  try { return atob(s); } catch { return ''; }
};

function route(c: RouteContext): RouteResult {
  const get = c.method === 'GET';
  switch (c.path) {
    case '/':
      if (!get) break;
      return html(200, 'NexaCore Gateway',
        `<h1>NexaCore Internal Gateway</h1>
<p>Authorized personnel only. All activity is logged by the facility.</p>
<ul>
<li><a href="/status">Service status</a></li>
<li><a href="/login">Operator login</a></li>
</ul>`,
        '<!-- TODO(dev): staging docs are still live at /old-docs. Remove before launch. -->\n');
    case '/status':
      if (!get) break;
      return html(200, 'Service status', '<h1>Service status</h1>\n<p>All systems nominal.</p>\n<p>Machine-readable status: <a href="/api/status">/api/status</a></p>');
    case '/old-docs':
      if (!get) break;
      return html(200, 'Endpoint reference (legacy)',
        `<h1>ENDPOINT REFERENCE (legacy)</h1>
<p>Version 1 documentation. Kept for the migration team.</p>
<ul>
<li><code>GET /api/status</code> : service status. Staging builds accept <code>?debug=1</code> for extra output.</li>
<li><code>GET /api/user?id=N</code> : public profile of user N. Ids start at 1.</li>
<li><code>POST /login</code> : fields <code>username</code> and <code>password</code>.</li>
</ul>
<p>NOTE: debug output includes internal paths. Disable it in production.</p>`);
    case '/api/status': {
      if (!get) break;
      const base: Record<string, unknown> = { service: 'nexus-gateway', version: '2.3.1', uptime: '11d 04h', env: 'production' };
      if (c.query.get('debug') === '1') base.debug = { admin_user: ADMIN_USER, auth: 'password', backup: '/backup/gateway.bak' };
      return json(200, base);
    }
    case '/api/user': {
      if (!get) break;
      const id = c.query.get('id');
      if (id === null) return json(400, { error: 'missing parameter: id' });
      const user = USERS[id];
      return user ? json(200, user) : json(404, { error: 'user not found' });
    }
    case '/backup/gateway.bak':
      if (!get) break;
      return text(200, `# gateway config backup 2026-02-28\nadmin_user=${ADMIN_USER}\nadmin_password=${ADMIN_PASSWORD}\nsession_ttl=3600\n`);
    case '/robots.txt':
      if (!get) break;
      return text(200, 'User-agent: *\nDisallow: /backup/\nDisallow: /n3xus-admin\n');
    case '/login':
      if (get) {
        return html(200, 'Operator login',
          `<h1>Operator login</h1>
<form action="/login" method="POST">
<label>Username <input type="text" name="username"></label>
<label>Password <input type="password" name="password"></label>
<input type="submit" value="Sign in">
</form>`);
      }
      if (c.method === 'POST') {
        if (c.form.get('username') === ADMIN_USER && c.form.get('password') === ADMIN_PASSWORD) {
          const r = html(200, 'Signed in', `<h1>Welcome, ${ADMIN_USER}</h1>\n<p>Session started.</p>\n<p><a href="/admin">Open the operator console</a></p>`);
          r.setCookies = { session: SESSION_TOKEN };
          return r;
        }
        return html(401, 'Sign in failed', '<h1>Sign in failed</h1>\n<p>Invalid credentials.</p>\n<p><a href="/login">Try again</a></p>');
      }
      break;
    case '/admin':
      if (!get) break;
      if (c.cookies.session !== SESSION_TOKEN) return html(403, 'Forbidden', '<h1>403 Forbidden</h1>\n<p>An operator session is required.</p>\n<p><a href="/login">Operator login</a></p>');
      return html(200, 'Operator console',
        `<h1>NEXUS CORE -- ${AI_MARKER}</h1>
<p>Operator: ${ADMIN_USER}. Session verified.</p>
<p>NEXUS is not software that the facility runs. NEXUS runs the facility: doors, cameras, power, backups and every automated response you have seen tonight.</p>
<p>FLAG: ${FLAG_CHAPTER3}</p>`);
    case '/n3xus-admin': {
      if (!get) break;
      const role = unb64(c.cookies.role ?? '');
      if (role === 'admin') {
        return html(200, 'Hidden admin', `<h1>Hidden administration endpoint</h1>\n<p>Role verified from the client cookie. Nobody signs these.</p>\n<p>FLAG: ${FLAG_OPTIONAL_COOKIE}</p>`);
      }
      return html(403, 'Forbidden', `<h1>403 Forbidden</h1>\n<p>Access denied for role '${role || 'none'}'.</p>`);
    }
  }
  const known = ['/', '/status', '/old-docs', '/api/status', '/api/user', '/backup/gateway.bak', '/robots.txt', '/login', '/admin', '/n3xus-admin'];
  if (known.includes(c.path)) return html(405, 'Method Not Allowed', '<h1>405 Method Not Allowed</h1>');
  return html(404, 'Not Found', '<h1>404 Not Found</h1>\n<p>The page you asked for does not exist on this server.</p>');
}

/** Every response may hand out the (weak, client-controlled) role cookie on first visit. */
export function routeRequest(c: RouteContext): RouteResult {
  const r = route(c);
  if (c.cookies.role === undefined && r.contentType === 'text/html') {
    r.setCookies = { ...(r.setCookies ?? {}), role: b64('guest') };
  }
  return r;
}
