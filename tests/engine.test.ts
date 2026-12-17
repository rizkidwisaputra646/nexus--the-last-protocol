import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { createInitialFilesystem } from '@/data/filesystem';
import { VirtualFileSystem } from '@/virtual-os/filesystem/vfs';
import { executeLine, type ShellSession } from '@/virtual-os/terminal/shell';
import { gameStore, newGameState, hasFlag, hasItem, setWebCookie, deleteWebCookie, pushWebHistory } from '@/lib/progression/state';
import { validateState } from '@/lib/storage/save';
import { applyEffects } from '@/lib/progression/effects';
import { emitGameEvent } from '@/lib/progression/events';
import { submitFlag, requestHint, revealedHints, visibleChallenges } from '@/challenges/engine';
import { COMPUTERS } from '@/data/computers';
import { startDialogue, chooseDialogue, advanceDialogue, endDialogue } from '@/game/systems/dialogue';
import { uiStore } from '@/lib/ui/uiStore';
import { DIALOGUES } from '@/data/dialogues';
import { ITEMS } from '@/data/items';
import { OBJECTIVES } from '@/data/objectives';
import { CHALLENGES } from '@/data/challenges';
import { TRIGGERS } from '@/data/triggers';
import type { Effect } from '@/types';

let vfs: VirtualFileSystem;
const sess = (id: 'adrian_ws' | 'lab_ws' | 'archive_ws' | 'it_ws', cwd?: string): ShellSession => {
  const c = COMPUTERS[id];
  return { vfs, computerId: id, user: c.user, home: c.home, cwd: cwd ?? c.startCwd, history: [] };
};
const sh = (s: ShellSession, line: string) =>
  executeLine(s, line, emitGameEvent).lines.map((l) => l.text).join('\n');

beforeEach(() => {
  gameStore.set(newGameState());
  vfs = new VirtualFileSystem(createInitialFilesystem());
  vfs.setReadListener((path) => emitGameEvent({ type: 'file-read', path }));
  uiStore.set((s) => ({ ...s, overlay: 'none', dialogue: null, toasts: [] }));
});

describe('content integrity', () => {
  it('every referenced item, objective, dialogue and door exists', () => {
    const effects: Effect[] = [];
    CHALLENGES.forEach((c) => effects.push(...c.reward));
    TRIGGERS.forEach((t) => effects.push(...t.effects));
    Object.values(COMPUTERS).forEach((c) => effects.push(...(c.onFirstLogin ?? [])));
    for (const d of Object.values(DIALOGUES)) {
      for (const [nid, n] of Object.entries(d.nodes)) {
        effects.push(...(n.effects ?? []));
        if (n.next) expect(d.nodes[n.next], `${d.id}.${nid}.next`).toBeDefined();
        n.choices?.forEach((c) => {
          effects.push(...(c.effects ?? []));
          if (c.next) expect(d.nodes[c.next], `${d.id}.${nid} choice`).toBeDefined();
        });
      }
      expect(d.nodes[d.start]).toBeDefined();
    }
    for (const e of effects) {
      if (e.type === 'item' || e.type === 'removeItem') expect(ITEMS[e.id], `item ${e.id}`).toBeDefined();
      if (e.type === 'objective') expect(OBJECTIVES[e.id], `objective ${e.id}`).toBeDefined();
    }
  });
  it('no hint contains the flag itself', () => {
    for (const c of CHALLENGES) {
      if (c.completion.kind === 'flag') c.hints.forEach((h) => expect(h).not.toContain(c.completion.kind === 'flag' ? c.completion.flag : ''));
    }
  });
});

describe('flag validation', () => {
  beforeEach(() => applyEffects([{ type: 'chapter', value: 1 }]));

  it('rejects malformed input as a format error', () => {
    for (const bad of ['', 'first_access', 'NCS{}', 'ncs{first_access}', 'NCS{has space}', 'NCS{a}{b}']) {
      expect(submitFlag(bad).status).toBe('format');
    }
  });
  it('rejects wrong flags without leaking anything', () => {
    const r = submitFlag('NCS{wrong_answer}');
    expect(r.status).toBe('incorrect');
    expect(r.message).not.toContain('first_access');
    expect(gameStore.get().obtainedFlags).toEqual([]);
    expect(gameStore.get().unlockedDoors).toEqual([]);
  });
  it('accepts the correct flag once: reward, door unlock, objective', () => {
    const r = submitFlag('  NCS{first_access}  ');
    expect(r.status).toBe('correct');
    const s = gameStore.get();
    expect(s.obtainedFlags).toContain('NCS{first_access}');
    expect(s.unlockedDoors).toContain('archive_door');
    expect(s.inventory).toContain('archive_token');
    expect(s.objective.current).toBe('enter_archive');
    expect(s.completedChallenges).toContain('ch1_base64');
  });
  it('does not duplicate rewards on resubmission', () => {
    submitFlag('NCS{first_access}');
    const before = gameStore.get();
    const r = submitFlag('NCS{first_access}');
    expect(r.status).toBe('duplicate');
    const after = gameStore.get();
    expect(after.inventory).toEqual(before.inventory);
    expect(after.obtainedFlags).toEqual(before.obtainedFlags);
    expect(after.journal.length).toBe(before.journal.length);
  });
  it('a locked challenge looks exactly like a wrong flag (no leak)', () => {
    gameStore.set(newGameState()); // chapter 0: chapter-1 flag not yet available
    const r = submitFlag('NCS{first_access}');
    expect(r.status).toBe('incorrect');
    expect(gameStore.get().unlockedDoors).toEqual([]);
  });
});

describe('hints', () => {
  it('reveal progressively and count usage', () => {
    applyEffects([{ type: 'chapter', value: 1 }]);
    expect(revealedHints('ch1_base64')).toEqual([]);
    const h1 = requestHint('ch1_base64')!;
    const h2 = requestHint('ch1_base64')!;
    const h3 = requestHint('ch1_base64')!;
    expect([h1.level, h2.level, h3.level]).toEqual([1, 2, 3]);
    expect(requestHint('ch1_base64')!.level).toBe(3); // capped
    expect(gameStore.get().hintsUsed['ch1_base64']).toBe(3);
    expect(revealedHints('ch1_base64')).toHaveLength(3);
  });
  it('are unavailable for locked or solved challenges', () => {
    expect(requestHint('ch1_base64')).toBeNull();
    applyEffects([{ type: 'chapter', value: 1 }]);
    submitFlag('NCS{first_access}');
    expect(requestHint('ch1_base64')).toBeNull();
  });
});

describe('dialogue system', () => {
  it('walks nodes, applies effects once, supports choices', () => {
    startDialogue('maya');
    expect(uiStore.get().overlay).toBe('dialogue');
    chooseDialogue(1); // Where is Adrian?
    expect(hasFlag('met_maya')).toBe(true);
    expect(gameStore.get().objective.current).toBe('find_workstation');
    expect(gameStore.get().journal.map((j) => j.id)).toContain('j_maya');
    advanceDialogue(); // back to the start node
    chooseDialogue(1); // ask again: must not duplicate journal / objective
    advanceDialogue();
    expect(gameStore.get().journal.filter((j) => j.id === 'j_maya')).toHaveLength(1);
    chooseDialogue(2); // end
    expect(uiStore.get().overlay).toBe('none');
  });
  it('linear dialogue advances and ends', () => {
    startDialogue('intro');
    advanceDialogue();
    advanceDialogue();
    expect(uiStore.get().dialogue).toBeNull();
    endDialogue();
  });
});

describe('FULL PLAYTHROUGH: prologue -> chapter 1 -> archive', () => {
  it('can be completed using only actions available to the player', () => {
    // Prologue exploration
    startDialogue('maya'); chooseDialogue(1); endDialogue();
    startDialogue('rafi'); chooseDialogue(0); endDialogue();
    startDialogue('pinboard'); endDialogue();
    expect(hasItem('pinboard_photo')).toBe(true);

    // Adrian's workstation: wrong password is data, right password is 'biscuit2019'
    const adrian = COMPUTERS.adrian_ws;
    expect(adrian.password).toBe('biscuit2019');
    applyEffects([{ type: 'flag', id: `login:${adrian.id}` }, ...(adrian.onFirstLogin ?? [])]);
    expect(gameStore.get().objective.current).toBe('decrypt_report');

    // Drawer is gated until the report is decrypted
    expect(hasFlag('report_decrypted')).toBe(false);
    const s = sess('adrian_ws');
    expect(sh(s, 'cat messages/final_message.txt')).toContain('rot13');
    sh(s, 'cd reports');
    sh(s, 'cat incident_report.enc'); // scrambled: must NOT complete it
    expect(hasFlag('report_decrypted')).toBe(false);
    expect(sh(s, 'rot13 incident_report.enc')).toContain('INCIDENT REPORT');
    expect(hasFlag('report_decrypted')).toBe(true);
    expect(hasItem('incident_report')).toBe(true);
    expect(gameStore.get().objective.current).toBe('get_keycard');

    // Keycard -> lab door
    applyEffects([{ type: 'item', id: 'adrian_keycard' }]);
    applyEffects([{ type: 'unlockDoor', id: 'lab_door' }, { type: 'chapter', value: 1 }, { type: 'objective', id: 'lab_explore' }]);
    expect(gameStore.get().chapter).toBe(1);

    // Lab: gather clues, use terminal
    startDialogue('sticky_b64'); endDialogue();
    startDialogue('whiteboard'); endDialogue();
    const lab = COMPUTERS.lab_ws;
    applyEffects([{ type: 'flag', id: `login:${lab.id}` }, ...(lab.onFirstLogin ?? [])]);
    const ls = sess('lab_ws');
    expect(sh(ls, 'ls')).toContain('challenge.txt');
    sh(ls, 'cat .bash_history');
    expect(hasItem('terminal_history')).toBe(true);
    const decoded = sh(ls, 'base64 -d challenge.txt');
    const flag = decoded.match(/FLAG: (NCS\{[^}]+\})/)![1];

    // Wrong then right
    expect(submitFlag('NCS{nope}').status).toBe('incorrect');
    expect(gameStore.get().unlockedDoors).not.toContain('archive_door');
    expect(submitFlag(flag).status).toBe('correct');
    expect(gameStore.get().unlockedDoors).toContain('archive_door');

    // Optional challenge discovered via hidden file, solved via layered decode
    expect(visibleChallenges().some((c) => c.id === 'ch1_vault_optional')).toBe(false);
    const vault = sh(ls, 'cat .vault_note | base64 -d | base64 -d | rot13');
    expect(hasFlag('vault_found')).toBe(true);
    expect(visibleChallenges().some((c) => c.id === 'ch1_vault_optional')).toBe(true);
    const vflag = vault.match(/FLAG: (NCS\{[^}]+\})/)![1];
    expect(submitFlag(vflag).status).toBe('correct');
    expect(hasItem('vault_note')).toBe(true);

  });
});

describe('CHAPTER 2: Digital Footprints', () => {
  const login = () => {
    applyEffects([{ type: 'chapter', value: 1 }, { type: 'flag', id: 'login:archive_ws' }, ...(COMPUTERS.archive_ws.onFirstLogin ?? [])]);
    return sess('archive_ws');
  };

  it('archive is closed to other accounts', () => {
    expect(sh(sess('lab_ws'), 'cat /archive/system.log')).toContain('Permission denied');
    expect(sh(sess('adrian_ws'), 'ls /archive')).toContain('Permission denied');
  });

  it('first login starts chapter 2 and the objective', () => {
    login();
    expect(gameStore.get().chapter).toBe(2);
    expect(gameStore.get().objective.current).toBe('archive_investigate');
    expect(visibleChallenges().map((c) => c.id)).toContain('ch2_forensics');
  });

  it('file / stat identify the evidence by content, not by name', () => {
    const s = login();
    expect(sh(s, 'file image.png')).toBe('image.png: PNG image data');
    expect(sh(s, 'file deleted_files.zip')).toBe('deleted_files.zip: Zip archive data');
    expect(sh(s, 'file backup.bin')).toBe('backup.bin: data');
    expect(sh(s, 'file system.log')).toContain('ASCII text');
    const st = sh(s, 'stat image.png');
    expect(st).toContain('Created: 2026-03-14 02:41:07');
    expect(st).toContain('Type: PNG image data');
  });

  it('unzip lists, extracts (hidden entries become dotfiles), and rejects non-zips', () => {
    const s = login();
    expect(sh(s, 'unzip -l deleted_files.zip')).toContain('.employee_0042.rec');
    expect(sh(s, 'unzip system.log')).toContain('End-of-central-directory signature not found');
    expect(hasFlag('zip_extracted')).toBe(false); // listing / failure does not count
    sh(s, 'unzip deleted_files.zip -d out');
    expect(sh(s, 'ls out')).not.toContain('.employee_0042.rec');
    expect(sh(s, 'ls -a out')).toContain('.employee_0042.rec');
    expect(hasFlag('zip_extracted')).toBe(true);
    expect(sh(s, 'cat out/session_dump.txt')).toContain('opened_by=NEXUS_ADMIN');
  });

  it('strings on backup.bin reveals text without printable noise', () => {
    const s = login();
    const out = sh(s, 'strings backup.bin');
    expect(out.split('\n')).toContain('owner=NEXUS_ADMIN');
    expect(out.split('\n').every((l) => l.length >= 4)).toBe(true);
    expect(hasFlag('found_nexus_admin')).toBe(true); // discovery trigger from real output
  });

  it('the main flag requires combining the image message with the log', () => {
    const s = login();
    const b64 = sh(s, 'strings image.png').split('\n').find((l) => l.length > 60 && /^[A-Za-z0-9+/=]+$/.test(l))!;
    const msg = sh(s, `echo ${b64} | base64 -d`);
    expect(msg).toContain('NCS{trace_<session>}');
    expect(msg).not.toContain('sid7731'); // the message alone does not give the answer
    expect(submitFlag('NCS{trace_<session>}').status).toBe('incorrect'); // well-formed, just not the answer
    expect(submitFlag('NCS{trace_sid7704}').status).toBe('incorrect'); // the decoy cleanup session
    expect(gameStore.get().unlockedDoors).not.toContain('it_door');
    const big = sh(s, 'grep delete system.log').split('\n').find((l) => l.includes('count=312'))!;
    const sid = big.match(/SID-\d+/)![0];
    expect(sh(s, `grep ${sid} system.log`)).toContain('user=NEXUS_ADMIN');
    expect(submitFlag(`NCS{trace_${sid.toLowerCase().replace('-', '')}}`).status).toBe('correct');
    expect(gameStore.get().unlockedDoors).toContain('it_door');
    expect(hasItem('session_trace')).toBe(true);
    expect(gameStore.get().objective.current).toBe('enter_it_room');
    expect(submitFlag('NCS{trace_sid7731}').status).toBe('duplicate');
  });

  it('optional ghost record: discovered by extracting, solved from the hidden file', () => {
    const s = login();
    expect(visibleChallenges().some((c) => c.id === 'ch2_record_optional')).toBe(false);
    sh(s, 'unzip deleted_files.zip -d out');
    expect(visibleChallenges().some((c) => c.id === 'ch2_record_optional')).toBe(true);
    const flag = sh(s, 'cat out/.employee_0042.rec').match(/FLAG: (NCS\{[^}]+\})/)![1];
    expect(submitFlag(flag).status).toBe('correct');
    expect(hasItem('ghost_record')).toBe(true);
  });

  it('optional metadata challenge: found via stat or the explorer, solved by decoding a metadata field', () => {
    const s = login();
    expect(visibleChallenges().some((c) => c.id === 'ch2_metadata_optional')).toBe(false);
    const st = sh(s, 'stat backup.bin');
    expect(st).toContain('Meta: Serial: ');
    expect(visibleChallenges().some((c) => c.id === 'ch2_metadata_optional')).toBe(true);
    const serial = st.match(/Serial: (\S+)/)![1];
    const flag = sh(s, `echo ${serial} | base64 -d`).match(/(NCS\{[^}]+\})/)![1];
    expect(submitFlag(flag).status).toBe('correct');
    expect(hasItem('serial_tag')).toBe(true);
  });

  it('the explorer can reveal the same optional challenge (file-inspect event)', () => {
    login();
    emitGameEvent({ type: 'file-inspect', path: '/archive/backup.bin' });
    expect(visibleChallenges().some((c) => c.id === 'ch2_metadata_optional')).toBe(true);
  });
});

describe('CHAPTER 3: Broken Gateway', () => {
  const login = () => {
    applyEffects([{ type: 'chapter', value: 2 }, { type: 'flag', id: 'login:it_ws' }, ...(COMPUTERS.it_ws.onFirstLogin ?? [])]);
    return sess('it_ws');
  };

  it('the IT volume is closed to other accounts; first login starts chapter 3', () => {
    expect(sh(sess('archive_ws'), 'cat /it/server.conf')).toContain('Permission denied');
    login();
    expect(gameStore.get().chapter).toBe(3);
    expect(gameStore.get().objective.current).toBe('gateway_investigate');
    expect(visibleChallenges().map((c) => c.id)).toContain('ch3_gateway');
  });

  it('environmental clues exist as files', () => {
    const s = login();
    expect(sh(s, 'cat server.conf')).toContain('/old-docs');
    expect(sh(s, 'cat dev_notes.txt')).toContain('debug flag');
    expect(sh(s, 'cat dev_notes.txt')).toContain('Base64');
  });

  it('exploring the site produces evidence from real requests', () => {
    const s = login();
    sh(s, 'curl nexus.local/old-docs');
    expect(hasItem('web_docs')).toBe(true);
    sh(s, 'curl nexus.local/api/status');
    expect(gameStore.get().journal.some((j) => j.id === 'j_web_debug')).toBe(false); // no debug flag, no leak
    sh(s, 'curl nexus.local/api/status?debug=1');
    expect(gameStore.get().journal.some((j) => j.id === 'j_web_debug')).toBe(true);
    sh(s, 'curl nexus.local/api/user?id=0');
    expect(gameStore.get().journal.some((j) => j.id === 'j_web_user0')).toBe(true);
    expect(hasFlag('found_nexus_admin')).toBe(true); // ties back to chapter 2
    sh(s, 'curl nexus.local/backup/gateway.bak');
    expect(hasItem('gateway_backup')).toBe(true);
    expect(hasFlag('nexus_is_ai')).toBe(false); // not yet
  });

  it('full solve: leak -> credentials -> login -> admin -> flag -> NOC door', () => {
    const s = login();
    const bak = sh(s, 'curl nexus.local/backup/gateway.bak');
    const user = bak.match(/admin_user=(\S+)/)![1];
    const pass = bak.match(/admin_password=(\S+)/)![1];
    expect(sh(s, `curl -d "username=${user}&password=wrong" nexus.local/login`)).toContain('Invalid credentials');
    expect(sh(s, 'curl nexus.local/admin')).toContain('403 Forbidden');
    const hdr = sh(s, `curl -i -d "username=${user}&password=${pass}" nexus.local/login`);
    const token = hdr.match(/Set-Cookie: session=([^,\s;]+)/)![1];
    const admin = sh(s, `curl -b "session=${token}" nexus.local/admin`);
    expect(hasFlag('nexus_is_ai')).toBe(true);
    expect(hasItem('nexus_ai_proof')).toBe(true);
    const flag = admin.match(/FLAG: (NCS\{[^}]+\})/)![1];
    expect(submitFlag('NCS{gateway_open}').status).toBe('incorrect');
    expect(gameStore.get().unlockedDoors).not.toContain('noc_door');
    expect(submitFlag(flag).status).toBe('correct');
    expect(gameStore.get().unlockedDoors).toContain('noc_door');
    expect(hasItem('gateway_access')).toBe(true);
    expect(gameStore.get().objective.current).toBe('enter_noc');
    expect(submitFlag(flag).status).toBe('duplicate');
  });

  it('optional hidden endpoint: forge the client-side role cookie', () => {
    const s = login();
    expect(visibleChallenges().some((c) => c.id === 'ch3_hidden_admin_optional')).toBe(false);
    sh(s, 'curl nexus.local/robots.txt');
    expect(visibleChallenges().some((c) => c.id === 'ch3_hidden_admin_optional')).toBe(true);
    const guest = sh(s, 'curl -i nexus.local/').match(/Set-Cookie: role=([^,\s;]+)/)![1];
    expect(sh(s, `curl -H "Cookie: role=${guest}" nexus.local/n3xus-admin`)).toContain("role 'guest'");
    const forged = sh(s, 'echo -n admin | base64');
    const flag = sh(s, `curl -H "Cookie: role=${forged}" nexus.local/n3xus-admin`).match(/FLAG: (NCS\{[^}]+\})/)![1];
    expect(submitFlag(flag).status).toBe('correct');
    expect(hasItem('hidden_admin_proof')).toBe(true);
  });

  it('browser state: cookies and history are stored, capped and validated; old saves still load', () => {
    expect(gameStore.get().web.history.length).toBeGreaterThan(0); // seeded "someone was here" history
    setWebCookie('role', 'Z3Vlc3Q=');
    expect(gameStore.get().web.cookies.role).toBe('Z3Vlc3Q=');
    deleteWebCookie('role');
    expect(gameStore.get().web.cookies.role).toBeUndefined();
    for (let i = 0; i < 80; i++) pushWebHistory(`http://nexus.local/p${i}`);
    expect(gameStore.get().web.history.length).toBe(50);
    const old = JSON.parse(JSON.stringify(newGameState()));
    delete old.web; // a save written before Chapter 3
    expect(validateState(old)!.web.history.length).toBeGreaterThan(0);
    old.web = { cookies: { 'bad name!': 'x', ok: 'y', long: 'z'.repeat(500) }, history: ['http://nexus.local/', 5] };
    const v = validateState(old)!;
    expect(v.web.cookies).toEqual({ ok: 'y' });
    expect(v.web.history).toEqual(['http://nexus.local/']);
  });

  it('the NOC console leads into Chapter 4', () => {
    startDialogue('noc_terminal'); advanceDialogue();
    expect(hasFlag('build_complete')).toBe(true);
    expect(gameStore.get().objective.current).toBe('noc_investigate');
  });
});
