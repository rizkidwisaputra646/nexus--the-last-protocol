import { beforeEach, describe, expect, it } from 'vitest';
import { submitFlag } from '@/challenges/engine';
import {
  FLAG_CHAPTER4,
  FLAG_CHAPTER5,
  FLAG_OPTIONAL_DNS,
  FLAG_OPTIONAL_RECORDING,
} from '@/data/nocFs';
import { emitGameEvent } from '@/lib/progression/events';
import { resetGame, setBossDefeated, setChapter, gameStore } from '@/lib/progression/state';
import { validateSettings } from '@/lib/storage/save';
import { resetVfs, vfs } from '@/virtual-os/filesystem/instance';
import { executeLine, type ShellSession } from '@/virtual-os/terminal/shell';

describe('Chapters 4 & 5, Secret Room, Achievements, and Audio Settings', () => {
  beforeEach(() => {
    resetGame();
    resetVfs();
  });

  it('mounts NOC and Core filesystems with expected evidence and no plaintext Chapter 5 flag', () => {
    const pcap = vfs.readFile('/noc/network_capture.pcap', 'nocadmin');
    expect(pcap).toContain(FLAG_CHAPTER4);

    const core = vfs.readFile('/core/nexus_core', 'root');
    expect(core).toContain('FUNC_AUTH_GATE');
    expect(core).toContain('NCS{nice_try_strings}');
    expect(core).not.toContain(FLAG_CHAPTER5);

    const rec = vfs.readFile('/core/.nexus_rec', 'root');
    expect(rec.length).toBeGreaterThan(10);
  });

  it('solves Chapter 5 reversing via xxd and xor terminal tools', () => {
    const session: ShellSession = { vfs, computerId: 'core_ws', user: 'root', home: '/core', cwd: '/core', history: [] };
    const dump = executeLine(session, 'xxd /core/nexus_core', () => {});
    expect(dump.lines.map((l) => l.text).join('\n')).toContain('4e 45 58 55 53');

    const dec1 = executeLine(session, 'xor 0x55 27 3a 3a 21 0a 32 34 21 30', () => {});
    expect(dec1.lines[0]?.text).toBe('root_gate');

    const dec3 = executeLine(session, 'xor 0x00 61 6c 70 68 61', () => {});
    expect(dec3.lines[0]?.text).toBe('alpha');
  });

  it('validates Chapter 4 & 5 mandatory and optional flags and unlocks doors & achievements', () => {
    setChapter(4);
    const ch4 = submitFlag(FLAG_CHAPTER4);
    expect(ch4.status).toBe('correct');
    expect(gameStore.get().unlockedDoors).toContain('core_door');
    expect(gameStore.get().achievements).toContain('packet_hunter');

    const ch4Opt = submitFlag(FLAG_OPTIONAL_DNS);
    expect(ch4Opt.status).toBe('correct');

    setChapter(5);
    const ch5 = submitFlag(FLAG_CHAPTER5);
    expect(ch5.status).toBe('correct');
    expect(gameStore.get().storyFlags).toContain('root_key_ready');
    expect(gameStore.get().achievements).toContain('root_analyst');

    const ch5Opt = submitFlag(FLAG_OPTIONAL_RECORDING);
    expect(ch5Opt.status).toBe('correct');
    expect(gameStore.get().storyFlags).toContain('adrian_rec_found');
  });

  it('unlocks secret_door when OBELISK-09 is observed in terminal output', () => {
    emitGameEvent({
      type: 'terminal',
      computerId: 'noc_ws',
      command: 'grep',
      args: ['OBELISK-09', '/noc/network_capture.pcap'],
      stdout: 'Heartbeat OBELISK-09',
      ok: true,
    });
    expect(gameStore.get().unlockedDoors).toContain('secret_door');
  });

  it('unlocks nexus_destroyer, no_hint_used, and untouched on clean boss victory', () => {
    setChapter(5);
    setBossDefeated(true);
    const res = submitFlag(FLAG_CHAPTER5);
    expect(res.status).toBe('correct');
    const ach = gameStore.get().achievements ?? [];
    expect(ach).toContain('nexus_destroyer');
    expect(ach).toContain('no_hint_used');
    expect(ach).toContain('untouched');
  });

  it('validates audio, typewriter, and language settings with safe defaults', () => {
    const s = validateSettings({ sfxVolume: 0.8, musicVolume: 0.25, muted: true, typewriter: false, language: 'id' });
    expect(s.sfxVolume).toBe(0.8);
    expect(s.musicVolume).toBe(0.25);
    expect(s.muted).toBe(true);
    expect(s.typewriter).toBe(false);
    expect(s.language).toBe('id');
  });
});
