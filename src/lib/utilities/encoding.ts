/**
 * Real encoders/decoders used by the virtual terminal.
 * Nothing here is faked: `base64 -d` genuinely decodes the bytes it is given.
 */

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function base64Encode(text: string, wrap = 0): string {
  const bytes = new TextEncoder().encode(text);
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += ALPHABET[b0 >> 2];
    out += ALPHABET[((b0 & 3) << 4) | (b1 >> 4)];
    out += i + 1 < bytes.length ? ALPHABET[((b1 & 15) << 2) | (b2 >> 6)] : '=';
    out += i + 2 < bytes.length ? ALPHABET[b2 & 63] : '=';
  }
  if (wrap > 0) {
    const lines: string[] = [];
    for (let i = 0; i < out.length; i += wrap) lines.push(out.slice(i, i + wrap));
    return lines.join('\n');
  }
  return out;
}

export type Base64Result = { ok: true; text: string } | { ok: false; error: string };

/** Strict RFC 4648 decoder (whitespace ignored, like GNU `base64 -d`). */
export function base64Decode(input: string): Base64Result {
  const clean = input.replace(/\s+/g, '');
  if (clean.length === 0) return { ok: true, text: '' };
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean) || clean.length % 4 !== 0) {
    return { ok: false, error: 'invalid input' };
  }
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const c = [0, 1, 2, 3].map((k) => {
      const ch = clean[i + k];
      return ch === '=' ? 0 : ALPHABET.indexOf(ch);
    });
    bytes.push((c[0] << 2) | (c[1] >> 4));
    bytes.push(((c[1] & 15) << 4) | (c[2] >> 2));
    bytes.push(((c[2] & 3) << 6) | c[3]);
  }
  const trimmed = bytes.slice(0, bytes.length - padding);
  const arr = Uint8Array.from(trimmed);
  try {
    return { ok: true, text: new TextDecoder('utf-8', { fatal: true }).decode(arr) };
  } catch {
    // Not valid UTF-8: show raw bytes as Latin-1 so binary garbage is visible.
    return { ok: true, text: String.fromCharCode(...trimmed) };
  }
}

export function rot13(text: string): string {
  return text.replace(/[a-zA-Z]/g, (ch) => {
    const base = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + 13) % 26) + base);
  });
}
