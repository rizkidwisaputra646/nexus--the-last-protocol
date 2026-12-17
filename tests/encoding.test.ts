import { describe, expect, it } from 'vitest';
import { base64Decode, base64Encode, rot13 } from '@/lib/utilities/encoding';

describe('base64', () => {
  it('matches known vectors (RFC 4648)', () => {
    expect(base64Encode('')).toBe('');
    expect(base64Encode('f')).toBe('Zg==');
    expect(base64Encode('fo')).toBe('Zm8=');
    expect(base64Encode('foo')).toBe('Zm9v');
    expect(base64Encode('foobar')).toBe('Zm9vYmFy');
  });
  it('agrees with Node Buffer on arbitrary text incl. unicode', () => {
    for (const s of ['hello world', 'NCS{first_access}\n', 'héllo ✓ 世界', 'a'.repeat(1000)]) {
      expect(base64Encode(s)).toBe(Buffer.from(s, 'utf8').toString('base64'));
    }
  });
  it('round-trips and ignores whitespace when decoding', () => {
    const enc = base64Encode('The quick brown fox jumps over the lazy dog', 16);
    expect(enc).toContain('\n');
    expect(base64Decode(enc)).toEqual({ ok: true, text: 'The quick brown fox jumps over the lazy dog' });
  });
  it('rejects invalid input', () => {
    expect(base64Decode('abc').ok).toBe(false); // bad length
    expect(base64Decode('ab!d').ok).toBe(false); // bad char
    expect(base64Decode('Zg=a').ok).toBe(false); // padding in middle
  });
});

describe('rot13', () => {
  it('is its own inverse and only shifts letters', () => {
    expect(rot13('Hello, World 123!')).toBe('Uryyb, Jbeyq 123!');
    expect(rot13(rot13('NCS{first_access}'))).toBe('NCS{first_access}');
  });
});
