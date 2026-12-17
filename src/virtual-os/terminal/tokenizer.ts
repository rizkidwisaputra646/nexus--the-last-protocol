/** Safe shell-like tokenizer. No evaluation of any kind is performed. */

export type Token = { t: 'word'; v: string } | { t: 'pipe' } | { t: 'redir'; mode: '>' | '>>' };

export class ShellSyntaxError extends Error {}

export function tokenize(line: string): Token[] {
  const tokens: Token[] = [];
  let cur = '';
  let has = false; // distinguishes empty quoted string "" from no word
  const flush = () => {
    if (has) tokens.push({ t: 'word', v: cur });
    cur = '';
    has = false;
  };
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === "'") {
      const end = line.indexOf("'", i + 1);
      if (end === -1) throw new ShellSyntaxError("unexpected EOF while looking for matching `''");
      cur += line.slice(i + 1, end);
      has = true;
      i = end;
    } else if (ch === '"') {
      let j = i + 1;
      let closed = false;
      while (j < line.length) {
        if (line[j] === '\\' && j + 1 < line.length && '"\\'.includes(line[j + 1])) {
          cur += line[j + 1];
          j += 2;
          continue;
        }
        if (line[j] === '"') {
          closed = true;
          break;
        }
        cur += line[j];
        j++;
      }
      if (!closed) throw new ShellSyntaxError('unexpected EOF while looking for matching `"\'');
      has = true;
      i = j;
    } else if (ch === '\\' && i + 1 < line.length) {
      cur += line[i + 1];
      has = true;
      i++;
    } else if (ch === ' ' || ch === '\t') {
      flush();
    } else if (ch === '|') {
      flush();
      tokens.push({ t: 'pipe' });
    } else if (ch === '>') {
      flush();
      if (line[i + 1] === '>') {
        tokens.push({ t: 'redir', mode: '>>' });
        i++;
      } else tokens.push({ t: 'redir', mode: '>' });
    } else {
      cur += ch;
      has = true;
    }
  }
  flush();
  return tokens;
}

export interface Segment {
  argv: string[];
  redirect?: { mode: '>' | '>>'; target: string };
}

export function parsePipeline(tokens: Token[]): Segment[] {
  const segments: Segment[] = [];
  let seg: Segment = { argv: [] };
  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    if (tk.t === 'word') seg.argv.push(tk.v);
    else if (tk.t === 'redir') {
      const target = tokens[i + 1];
      if (!target || target.t !== 'word') throw new ShellSyntaxError('syntax error near unexpected token `newline\'');
      if (seg.redirect) throw new ShellSyntaxError('ambiguous redirect');
      seg.redirect = { mode: tk.mode, target: target.v };
      i++;
    } else {
      if (seg.argv.length === 0) throw new ShellSyntaxError("syntax error near unexpected token `|'");
      segments.push(seg);
      seg = { argv: [] };
    }
  }
  if (seg.argv.length === 0) {
    if (segments.length > 0) throw new ShellSyntaxError("syntax error: unexpected end after `|'");
    return [];
  }
  segments.push(seg);
  return segments;
}
