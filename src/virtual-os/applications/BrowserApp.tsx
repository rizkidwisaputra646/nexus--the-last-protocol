'use client';
import { createElement, useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ComputerDef } from '@/types';
import { emitGameEvent } from '@/lib/progression/events';
import { deleteWebCookie, gameStore, pushWebHistory, setWebCookie } from '@/lib/progression/state';
import { useStore } from '@/lib/utilities/store';
import { handleRequest, parseTarget, type HttpResponse } from '@/virtual-os/web/server';

interface Page {
  url: string;
  method: string;
  res: HttpResponse | null;
  error?: string;
}
interface NetEntry {
  id: number;
  method: string;
  url: string;
  reqHeaders: Record<string, string>;
  reqBody?: string;
  res: HttpResponse;
}

const ALLOWED = new Set(['h1', 'h2', 'h3', 'p', 'a', 'ul', 'ol', 'li', 'code', 'pre', 'form', 'input', 'label', 'button', 'div', 'span', 'br', 'hr', 'b', 'strong', 'em', 'table', 'tr', 'td', 'th']);

/**
 * Renders server HTML through a whitelist: only known tags and a few attributes survive.
 * Scripts, styles, event handlers and iframes can never reach the real page.
 */
function renderNodes(nodes: NodeListOf<ChildNode>, nav: (href: string, method?: 'GET' | 'POST', body?: string) => void, key = ''): ReactNode[] {
  const out: ReactNode[] = [];
  nodes.forEach((n, i) => {
    const k = `${key}.${i}`;
    if (n.nodeType === 3) {
      out.push(n.textContent);
      return;
    }
    if (n.nodeType !== 1) return; // comments are not rendered (they are visible in View Source)
    const el = n as HTMLElement;
    const tag = el.tagName.toLowerCase();
    if (!ALLOWED.has(tag)) {
      out.push(...renderNodes(el.childNodes, nav, k)); // unknown tag: keep its text, drop the tag
      return;
    }
    const props: Record<string, unknown> = { key: k };
    if (tag === 'a') {
      const href = el.getAttribute('href') ?? '';
      props.href = '#';
      props.onClick = (e: React.MouseEvent) => {
        e.preventDefault();
        nav(href);
      };
      props.className = 'text-[#1b4fd1] underline';
    }
    if (tag === 'input') {
      const type = (el.getAttribute('type') ?? 'text').toLowerCase();
      props.type = ['text', 'password', 'hidden', 'submit'].includes(type) ? type : 'text';
      props.name = el.getAttribute('name') ?? undefined;
      props.defaultValue = el.getAttribute('value') ?? undefined;
      props.placeholder = el.getAttribute('placeholder') ?? undefined;
      props.className = props.type === 'submit' ? 'border border-[#1b4fd1] bg-[#dbe6ff] px-3 py-0.5' : 'ml-1 border border-[#8aa0c8] bg-white px-1';
      props['aria-label'] = el.getAttribute('name') ?? 'input';
      out.push(createElement('input', props));
      return;
    }
    if (tag === 'form') {
      const action = el.getAttribute('action') ?? '';
      const method = (el.getAttribute('method') ?? 'GET').toUpperCase();
      props.onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const data = new URLSearchParams();
        new FormData(e.currentTarget).forEach((v, name) => typeof v === 'string' && data.append(name, v));
        nav(action, method === 'POST' ? 'POST' : 'GET', data.toString());
      };
      props.className = 'my-2 flex flex-col gap-2';
    }
    if (tag === 'h1') props.className = 'my-2 text-xl font-bold';
    if (tag === 'h2' || tag === 'h3') props.className = 'my-2 font-bold';
    if (tag === 'p') props.className = 'my-1';
    if (tag === 'ul') props.className = 'my-1 list-disc pl-6';
    if (tag === 'ol') props.className = 'my-1 list-decimal pl-6';
    if (tag === 'code') props.className = 'bg-[#e2e9f6] px-1';
    if (tag === 'pre') props.className = 'bg-[#e2e9f6] p-2';
    out.push(createElement(tag, props, ...(tag === 'br' || tag === 'hr' ? [] : renderNodes(el.childNodes, nav, k))));
  });
  return out;
}

function HtmlView({ html, nav }: { html: string; nav: (href: string, method?: 'GET' | 'POST', body?: string) => void }) {
  const doc = useMemo(() => new DOMParser().parseFromString(html, 'text/html'), [html]);
  return <div data-testid="page-content">{renderNodes(doc.body.childNodes, nav)}</div>;
}

const btn = 'border border-[#2c4fa8] px-2 py-0.5 text-xs hover:border-[#37d6f0] disabled:opacity-40';

export default function BrowserApp({ computer }: { computer: ComputerDef }) {
  void computer;
  const web = useStore(gameStore, (s) => s.web);
  const [address, setAddress] = useState('http://nexus.local/');
  const [page, setPage] = useState<Page | null>(null);
  const [back, setBack] = useState<Page[]>([]);
  const [fwd, setFwd] = useState<Page[]>([]);
  const [source, setSource] = useState(false);
  const [tools, setTools] = useState(false);
  const [tab, setTab] = useState<'network' | 'cookies' | 'history'>('network');
  const [net, setNet] = useState<NetEntry[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [newCookie, setNewCookie] = useState({ name: '', value: '' });
  const [cookieErr, setCookieErr] = useState('');
  const idRef = useRef(1);
  const cookiesRef = useRef(web.cookies);
  cookiesRef.current = web.cookies;

  const load = useCallback((target: string, method = 'GET', body?: string, pushBack = true, base?: string) => {
    const t = parseTarget(target, base);
    const next: Page = t.ok ? { url: t.url.toString(), method, res: null } : { url: target, method, res: null, error: t.error };
    if (t.ok) {
      const jar = cookiesRef.current;
      const headers: Record<string, string> = {};
      const cookie = Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');
      if (cookie) headers.Cookie = cookie;
      if (method === 'POST') headers['Content-Type'] = 'application/x-www-form-urlencoded';
      const { res, setCookies } = handleRequest({ method, url: next.url, headers, body });
      Object.entries(setCookies).forEach(([k, v]) => setWebCookie(k, v));
      next.res = res;
      if (method === 'GET') pushWebHistory(next.url);
      setNet((n) => [...n, { id: idRef.current++, method, url: next.url, reqHeaders: headers, reqBody: body, res }]);
      emitGameEvent({ type: 'web', source: 'browser', method, path: t.url.pathname, query: t.url.search, status: res.status, body: res.body });
    }
    setPage((cur) => {
      if (cur && pushBack) setBack((b) => [...b, cur]);
      return next;
    });
    if (pushBack) setFwd([]);
    setAddress(next.url);
    setSource(false);
  }, []);

  const nav = useCallback((href: string, method: 'GET' | 'POST' = 'GET', body?: string) => load(href, method, body, true, page?.url), [load, page]);

  const goBack = () => {
    const prev = back[back.length - 1];
    if (!prev) return;
    setBack(back.slice(0, -1));
    if (page) setFwd((f) => [page, ...f]);
    setPage(prev);
    setAddress(prev.url);
  };
  const goFwd = () => {
    const nxt = fwd[0];
    if (!nxt) return;
    setFwd(fwd.slice(1));
    if (page) setBack((b) => [...b, page]);
    setPage(nxt);
    setAddress(nxt.url);
  };

  const addCookie = () => {
    if (!/^[\w-]{1,40}$/.test(newCookie.name) || newCookie.value.length > 200) {
      setCookieErr('Cookie names use letters, digits, _ and - (max 40); values max 200 characters.');
      return;
    }
    setCookieErr('');
    setWebCookie(newCookie.name, newCookie.value);
    setNewCookie({ name: '', value: '' });
  };

  const entry = net.find((n) => n.id === sel) ?? null;
  const title = page?.res ? /<title>([^<]*)<\/title>/i.exec(page.res.body)?.[1] ?? page.url : 'New tab';

  return (
    <div className="flex h-full flex-col bg-[#0a1030] text-sm text-[#cfe8ff]">
      <div className="flex items-center gap-1 border-b border-[#23407a] p-2">
        <button className={btn} onClick={goBack} disabled={!back.length} aria-label="Back">◀</button>
        <button className={btn} onClick={goFwd} disabled={!fwd.length} aria-label="Forward">▶</button>
        <button className={btn} onClick={() => page && load(page.url, page.method === 'POST' ? 'GET' : page.method, undefined, false)} disabled={!page} aria-label="Reload">⟳</button>
        <input
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load(address)}
          spellCheck={false}
          aria-label="Address"
          data-testid="browser-address"
          className="min-w-0 flex-1 border border-[#2c4fa8] bg-[#050820] px-2 py-0.5 text-xs outline-none focus:border-[#37d6f0]"
        />
        <button className={btn} onClick={() => load(address)} data-testid="browser-go">Go</button>
        <button className={`${btn} ${source ? '!border-[#37d6f0] !text-[#37d6f0]' : ''}`} onClick={() => setSource((v) => !v)} disabled={!page?.res} data-testid="browser-source">View source</button>
        <button className={`${btn} ${tools ? '!border-[#37d6f0] !text-[#37d6f0]' : ''}`} onClick={() => setTools((v) => !v)} data-testid="browser-devtools">DevTools</button>
      </div>
      <div className="border-b border-[#23407a] px-3 py-0.5 text-[11px] text-[#6b86a8]" data-testid="browser-title">{title}{page?.res ? `  [${page.res.status} ${page.res.statusText}]` : ''}</div>

      <div className="min-h-0 flex-1 overflow-auto bg-[#e8eef9] p-4 text-[#10193f]">
        {!page && (
          <div>
            <h1 className="mb-2 text-lg font-bold">Sandbox browser</h1>
            <p>Type an address above. Only the internal network is reachable from this console: <code className="bg-[#d3dcf0] px-1">http://nexus.local</code>.</p>
          </div>
        )}
        {page?.error && <div role="alert" className="border border-[#a11d2b] bg-[#ffe3e6] p-3 text-[#6b0f1a]"><b>This site can’t be reached.</b><br />{page.error}</div>}
        {page?.res && source && (
          <pre className="whitespace-pre-wrap break-all text-xs" data-testid="page-source">{page.res.body.split('\n').map((l, i) => `${String(i + 1).padStart(3)}  ${l}`).join('\n')}</pre>
        )}
        {page?.res && !source && (page.res.headers['Content-Type'] === 'text/html'
          ? <HtmlView html={page.res.body} nav={nav} />
          : <pre className="whitespace-pre-wrap break-all text-xs" data-testid="page-content">{page.res.body}</pre>)}
      </div>

      {tools && (
        <div className="flex h-[42%] flex-col border-t-2 border-[#37d6f0] bg-[#070c2a]" data-testid="devtools">
          <div className="flex gap-1 border-b border-[#23407a] p-1">
            {(['network', 'cookies', 'history'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={`${btn} ${tab === t ? '!border-[#37d6f0] !text-[#37d6f0]' : ''}`}>{t[0].toUpperCase() + t.slice(1)}</button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-auto p-2 text-xs">
            {tab === 'network' && (
              <div className="grid grid-cols-2 gap-2">
                <ul>
                  {net.length === 0 && <li className="text-[#6b86a8]">No requests yet.</li>}
                  {net.map((n) => (
                    <li key={n.id}>
                      <button onClick={() => setSel(n.id)} className={`w-full truncate px-1 text-left hover:bg-[#122050] ${sel === n.id ? 'bg-[#1b3f8a]' : ''}`}>
                        <span className={n.res.status >= 400 ? 'text-[#ff6b78]' : 'text-[#5fe39a]'}>{n.res.status}</span> {n.method} {n.url.replace('http://nexus.local', '')}
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="overflow-auto break-all">
                  {entry ? (
                    <>
                      <div className="text-[#37d6f0]">Request headers</div>
                      {Object.keys(entry.reqHeaders).length === 0 && <div className="text-[#6b86a8]">(none)</div>}
                      {Object.entries(entry.reqHeaders).map(([k, v]) => <div key={k}>{k}: {v}</div>)}
                      {entry.reqBody && <div className="mt-1">Body: {entry.reqBody}</div>}
                      <div className="mt-2 text-[#37d6f0]">Response {entry.res.status} {entry.res.statusText}</div>
                      {Object.entries(entry.res.headers).map(([k, v]) => <div key={k}>{k}: {v}</div>)}
                    </>
                  ) : <span className="text-[#6b86a8]">Select a request.</span>}
                </div>
              </div>
            )}
            {tab === 'cookies' && (
              <div data-testid="cookie-panel">
                <table className="w-full">
                  <thead><tr className="text-left text-[#6b86a8]"><th>Name</th><th>Value</th><th /></tr></thead>
                  <tbody>
                    {Object.entries(web.cookies).map(([k, v]) => (
                      <tr key={k}>
                        <td className="pr-2 align-top">{k}</td>
                        <td className="pr-2">
                          <input defaultValue={v} aria-label={`Value of cookie ${k}`} onBlur={(e) => e.target.value !== v && setWebCookie(k, e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} className="w-full border border-[#2c4fa8] bg-[#050820] px-1" />
                        </td>
                        <td><button className={btn} onClick={() => deleteWebCookie(k)} aria-label={`Delete cookie ${k}`}>✕</button></td>
                      </tr>
                    ))}
                    <tr>
                      <td className="pr-2"><input value={newCookie.name} onChange={(e) => setNewCookie({ ...newCookie, name: e.target.value })} placeholder="name" aria-label="New cookie name" className="w-full border border-[#2c4fa8] bg-[#050820] px-1" /></td>
                      <td className="pr-2"><input value={newCookie.value} onChange={(e) => setNewCookie({ ...newCookie, value: e.target.value })} placeholder="value" aria-label="New cookie value" className="w-full border border-[#2c4fa8] bg-[#050820] px-1" /></td>
                      <td><button className={btn} onClick={addCookie}>Add</button></td>
                    </tr>
                  </tbody>
                </table>
                {cookieErr && <div className="mt-1 text-[#ff6b78]">{cookieErr}</div>}
                <div className="mt-2 text-[#6b86a8]">Cookies are sent with every request to nexus.local. Edit a value and press Enter.</div>
              </div>
            )}
            {tab === 'history' && (
              <ul data-testid="history-list">
                {[...web.history].reverse().map((u, i) => (
                  <li key={`${u}${i}`}><button className="w-full truncate px-1 text-left hover:bg-[#122050]" onClick={() => load(u)}>{u}</button></li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
