'use client';
import { useEffect, useRef, useState } from 'react';
import { Btn } from '@/components/ui';
import { drawEnemy, type EnemyKind } from '@/game/art/enemies';
import { drawCharacter } from '@/game/art/characters';
import { playSfx } from '@/lib/audio/soundEngine';
import { emitGameEvent } from '@/lib/progression/events';
import {
  damagePlayer,
  gameStore,
  hasFlag,
  resetPlayerHp,
  setBossDefeated,
  setFlag,
  setObjective,
} from '@/lib/progression/state';
import { pushToast, setOverlay, uiStore } from '@/lib/ui/uiStore';
import { useStore } from '@/lib/utilities/store';

interface EncounterSpec {
  id: string;
  name: string;
  kind: EnemyKind;
  maxHp: number;
  speed: number;
  fireMs: number;
  isBoss: boolean;
  hard?: boolean;
}

const ENCOUNTERS: Record<string, EncounterSpec> = {
  noc_drone: {
    id: 'noc_drone',
    name: 'Security Drone NOC',
    kind: 'drone',
    maxHp: 90,
    speed: 85,
    fireMs: 1250,
    isBoss: false,
  },
  core_guardian: {
    id: 'core_guardian',
    name: 'Firewall Sentinel',
    kind: 'sentry',
    maxHp: 140,
    speed: 70,
    fireMs: 1050,
    isBoss: false,
  },
  nexus_boss: {
    id: 'nexus_boss',
    name: 'NEXUS — Protokol Terakhir',
    kind: 'warden',
    maxHp: 300,
    speed: 75,
    fireMs: 900,
    isBoss: true,
  },
  nexus_boss_hard: {
    id: 'nexus_boss_hard',
    name: 'NEXUS — Mode Lanjutan',
    kind: 'warden',
    maxHp: 420,
    speed: 105,
    fireMs: 650,
    isBoss: true,
    hard: true,
  },
};

interface Proj {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromPlayer: boolean;
  color: string;
  r: number;
}

interface PhasePuzzle {
  phase: 1 | 2;
  title: string;
  prompt: string;
  options: { label: string; ok: boolean }[];
}

const PHASE_PUZZLES: Record<1 | 2, PhasePuzzle> = {
  1: {
    phase: 1,
    title: 'JENDELA AMAN — FASE 1: FIREWALL',
    prompt: 'Perisai biru NEXUS aktif! Pilih port anomali dari rekaman NOC untuk memutus sinkronisasi firewall:',
    options: [
      { label: 'Port 80 (HTTP Standar)', ok: false },
      { label: 'Port 9443 (TLS-CUSTOM Tunnel)', ok: true },
      { label: 'Port 22 (SSH Keepalive)', ok: false },
    ],
  },
  2: {
    phase: 2,
    title: 'JENDELA AMAN — FASE 2: KORUPSI MEMORI',
    prompt: 'NEXUS mengacak sinyal! Fungsi mana di /core/nexus_core yang memeriksa kunci akses Root Core?',
    options: [
      { label: 'INIT_DAEMON()', ok: false },
      { label: 'CHECK_FIREWALL_SHIELD()', ok: false },
      { label: 'FUNC_AUTH_GATE()', ok: true },
    ],
  },
};

const W = 680;
const H = 420;

export default function CombatArena() {
  const encounterId = useStore(uiStore, (s) => s.combatEncounterId) ?? 'noc_drone';
  const spec = ENCOUNTERS[encounterId] ?? ENCOUNTERS.noc_drone;
  const playerHp = useStore(gameStore, (s) => s.player.hp);
  const maxHp = useStore(gameStore, (s) => s.player.maxHp);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [enemyHp, setEnemyHp] = useState(spec.maxHp);
  const [phase, setPhase] = useState<1 | 2 | 3>(1);
  const [puzzle, setPuzzle] = useState<PhasePuzzle | null>(null);
  const [dead, setDead] = useState(false);
  const [won, setWon] = useState(false);

  const stateRef = useRef({
    px: 140,
    py: H / 2,
    ex: W - 140,
    ey: H / 2,
    evx: 0,
    evy: spec.speed,
    ehp: spec.maxHp,
    phase: 1 as 1 | 2 | 3,
    p1Solved: false,
    p2Solved: false,
    iframeUntil: 0,
    dodgeCooldownUntil: 0,
    dodgeUntil: 0,
    dvx: 0,
    dvy: 0,
    attackCooldownUntil: 0,
    lastFire: 0,
    telegraphUntil: 0,
    projs: [] as Proj[],
    keys: new Set<string>(),
    paused: false,
  });

  useEffect(() => {
    const st = stateRef.current;
    const onDown = (e: KeyboardEvent) => {
      st.keys.add(e.code);
      if (e.code === 'Space' || e.code === 'KeyJ') e.preventDefault();
    };
    const onUp = (e: KeyboardEvent) => st.keys.delete(e.code);
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  useEffect(() => {
    stateRef.current.paused = !!puzzle || dead || won;
  }, [puzzle, dead, won]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const playerSprite = drawCharacter('player', 'right', 0);
    const enemySprite = drawEnemy(spec.kind);

    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stateRef.current;

      if (!st.paused) {
        // Movement
        let mx = 0;
        let my = 0;
        if (st.keys.has('KeyW') || st.keys.has('ArrowUp')) my -= 1;
        if (st.keys.has('KeyS') || st.keys.has('ArrowDown')) my += 1;
        if (st.keys.has('KeyA') || st.keys.has('ArrowLeft')) mx -= 1;
        if (st.keys.has('KeyD') || st.keys.has('ArrowRight')) mx += 1;
        if (mx !== 0 && my !== 0) {
          mx *= Math.SQRT1_2;
          my *= Math.SQRT1_2;
        }

        // Dodge
        if ((st.keys.has('ShiftLeft') || st.keys.has('ShiftRight') || st.keys.has('KeyK')) && now >= st.dodgeCooldownUntil && (mx !== 0 || my !== 0)) {
          st.dodgeUntil = now + 180;
          st.iframeUntil = now + 380;
          st.dodgeCooldownUntil = now + 900;
          st.dvx = mx * 430;
          st.dvy = my * 430;
          playSfx('dodge');
        }

        if (now < st.dodgeUntil) {
          st.px += st.dvx * dt;
          st.py += st.dvy * dt;
        } else {
          st.px += mx * 195 * dt;
          st.py += my * 195 * dt;
        }
        st.px = Math.max(24, Math.min(W - 24, st.px));
        st.py = Math.max(24, Math.min(H - 24, st.py));

        // Player attack
        if ((st.keys.has('Space') || st.keys.has('KeyJ')) && now >= st.attackCooldownUntil) {
          st.attackCooldownUntil = now + 240;
          const dx = st.ex - st.px;
          const dy = st.ey - st.py;
          const len = Math.hypot(dx, dy) || 1;
          st.projs.push({
            x: st.px,
            y: st.py,
            vx: (dx / len) * 420,
            vy: (dy / len) * 420,
            fromPlayer: true,
            color: '#37d6f0',
            r: 5,
          });
          playSfx('attack_player');
        }

        // Enemy movement
        const spd = spec.speed * (st.phase === 3 ? 1.35 : st.phase === 2 ? 1.15 : 1);
        st.ey += st.evy * dt;
        if (st.ey < 48) { st.ey = 48; st.evy = Math.abs(spd); }
        if (st.ey > H - 48) { st.ey = H - 48; st.evy = -Math.abs(spd); }

        // Enemy telegraph & firing
        const fireInterval = spec.fireMs * (st.phase === 3 ? 0.65 : st.phase === 2 ? 0.8 : 1);
        if (now - st.lastFire > fireInterval - 260 && st.telegraphUntil < st.lastFire) {
          st.telegraphUntil = now + 260;
        }
        if (now - st.lastFire > fireInterval) {
          st.lastFire = now;
          playSfx('attack_enemy');
          const dx = st.px - st.ex;
          const dy = st.py - st.ey;
          const baseAngle = Math.atan2(dy, dx);
          const count = spec.isBoss ? (st.phase === 3 ? 5 : st.phase === 2 ? 4 : 3) : spec.id === 'core_guardian' ? 3 : 1;
          const spread = 0.25;
          for (let i = 0; i < count; i++) {
            const ang = baseAngle + (i - (count - 1) / 2) * spread;
            const pSpd = spec.hard ? 260 : 210;
            st.projs.push({
              x: st.ex,
              y: st.ey,
              vx: Math.cos(ang) * pSpd,
              vy: Math.sin(ang) * pSpd,
              fromPlayer: false,
              color: st.phase === 2 ? '#f0b429' : '#ff4d6d',
              r: 6,
            });
          }
        }

        // Update projectiles
        const nextProjs: Proj[] = [];
        for (const p of st.projs) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.x < -10 || p.x > W + 10 || p.y < -10 || p.y > H + 10) continue;

          if (p.fromPlayer) {
            if (Math.hypot(p.x - st.ex, p.y - st.ey) < (spec.isBoss ? 30 : 20)) {
              st.ehp = Math.max(0, st.ehp - 15);
              setEnemyHp(st.ehp);
              playSfx('hit_enemy');

              if (spec.isBoss) {
                if (!st.p1Solved && st.ehp <= spec.maxHp * 0.66) {
                  st.p1Solved = true;
                  st.phase = 2;
                  setPhase(2);
                  playSfx('boss_phase');
                  setPuzzle(PHASE_PUZZLES[1]);
                } else if (!st.p2Solved && st.ehp <= spec.maxHp * 0.33) {
                  st.p2Solved = true;
                  st.phase = 3;
                  setPhase(3);
                  playSfx('boss_phase');
                  setPuzzle(PHASE_PUZZLES[2]);
                }
              }

              if (st.ehp <= 0) {
                setWon(true);
                playSfx('victory');
                emitGameEvent({ type: 'combat-win', encounterId: spec.id });
                if (spec.isBoss) {
                  setFlag('boss_defeated');
                  setBossDefeated(true);
                  setObjective('campaign_complete');
                  emitGameEvent({ type: 'boss-win', mode: spec.hard ? 'rematch' : 'normal' });
                }
              }
              continue;
            }
          } else {
            if (now >= st.iframeUntil && Math.hypot(p.x - st.px, p.y - st.py) < 16) {
              st.iframeUntil = now + 650;
              playSfx('hit_player');
              const remaining = damagePlayer(spec.hard ? 18 : 12);
              if (remaining <= 0) setDead(true);
              continue;
            }
          }
          nextProjs.push(p);
        }
        st.projs = nextProjs;
      }

      // Draw Arena
      ctx.fillStyle = st.phase === 2 ? '#120820' : '#060c1a';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = st.phase === 3 ? '#4a1228' : '#13244a';
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      // Telegraph ring
      if (now < st.telegraphUntil) {
        ctx.strokeStyle = '#ff4d6d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(st.ex, st.ey, spec.isBoss ? 42 : 28, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Boss shield visual in Phase 1
      if (spec.isBoss && st.phase === 1) {
        ctx.strokeStyle = 'rgba(55,214,240,0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(st.ex, st.ey, 38, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Player
      ctx.save();
      if (now < st.iframeUntil && Math.floor(now / 60) % 2 === 0) ctx.globalAlpha = 0.45;
      ctx.drawImage(playerSprite, st.px - 16, st.py - 16, 32, 32);
      ctx.restore();

      // Enemy
      const eSize = spec.isBoss ? 64 : 36;
      ctx.drawImage(enemySprite, st.ex - eSize / 2, st.ey - eSize / 2, eSize, eSize);

      // Projectiles
      for (const p of st.projs) {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [spec]);

  const finishVictory = () => {
    playSfx('ui_click');
    if (spec.isBoss) {
      const hidden = hasFlag('secret_ledger_found') && hasFlag('adrian_rec_found');
      uiStore.set((s) => ({
        ...s,
        combatEncounterId: null,
        endingKind: hidden ? 'hidden' : 'normal',
        overlay: 'ending',
      }));
      return;
    }
    uiStore.set((s) => ({ ...s, combatEncounterId: null, overlay: 'none' }));
  };

  const respawn = () => {
    playSfx('heal');
    resetPlayerHp();
    stateRef.current.ehp = spec.maxHp;
    stateRef.current.projs = [];
    stateRef.current.phase = 1;
    stateRef.current.p1Solved = false;
    stateRef.current.p2Solved = false;
    setEnemyHp(spec.maxHp);
    setPhase(1);
    setPuzzle(null);
    setDead(false);
  };

  const answerPuzzle = (ok: boolean) => {
    if (ok) {
      playSfx('flag_ok');
      pushToast('Pertahanan NEXUS berhasil ditembus!');
      setPuzzle(null);
    } else {
      playSfx('flag_err');
      damagePlayer(10);
      pushToast('Jawaban salah! Sistem keamanan menyerang balik (-10 HP).');
    }
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/85 p-4">
      <div className="nx-panel relative flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="nx-title text-sm text-[#ff6b78]">{spec.name}</div>
            {spec.isBoss && <div className="text-[11px] text-[#37d6f0]">Fase {phase} / 3</div>}
          </div>
          <div className="w-64">
            <div className="mb-0.5 flex justify-between text-[11px] text-[#aebfd8]">
              <span>HP Musuh</span>
              <span>{enemyHp} / {spec.maxHp}</span>
            </div>
            <div className="h-3 border border-[#1c3266] bg-[#1a0914]">
              <div className="h-full bg-[#e03a4a]" style={{ width: `${(enemyHp / spec.maxHp) * 100}%` }} />
            </div>
          </div>
          <div className="w-44">
            <div className="mb-0.5 flex justify-between text-[11px] text-[#aebfd8]">
              <span>HP Analis</span>
              <span>{playerHp} / {maxHp}</span>
            </div>
            <div className="h-3 border border-[#1c3266] bg-[#0a1d2a]">
              <div className="h-full bg-[#5fe39a]" style={{ width: `${(playerHp / maxHp) * 100}%` }} />
            </div>
          </div>
        </div>

        <div className="relative">
          <canvas ref={canvasRef} width={W} height={H} className="border border-[#23407a] bg-[#060c1a]" />

          {puzzle && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#04070e]/90 p-6">
              <div className="nx-panel max-w-md p-4">
                <div className="nx-title mb-2 text-sm text-[#f0b429]">{puzzle.title}</div>
                <p className="mb-3 text-sm text-[#cfe8ff]">{puzzle.prompt}</p>
                <div className="flex flex-col gap-2">
                  {puzzle.options.map((o, i) => (
                    <button
                      key={i}
                      onClick={() => answerPuzzle(o.ok)}
                      className="nx-slot px-3 py-2 text-left text-xs text-white hover:border-[#37d6f0]"
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {dead && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#140409]/90">
              <div className="nx-title text-xl text-[#ff6b78]">KONEKSI ANALIS TERPUTUS</div>
              <p className="text-xs text-[#aebfd8]">HP mencapai 0. Pulihkan diri dan coba lagi dari checkpoint.</p>
              <div className="flex gap-2">
                <Btn onClick={respawn}>Respawn di Checkpoint</Btn>
                <Btn onClick={() => setOverlay('none')}>Mundur dari Arena</Btn>
              </div>
            </div>
          )}

          {won && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#041410]/90">
              <div className="nx-title text-xl text-[#5fe39a]">ANCAMAN DILUMPUHKAN!</div>
              <p className="text-xs text-[#cfe8ff]">
                {spec.isBoss ? 'Inti NEXUS berhasil dinonaktifkan!' : `${spec.name} berhasil dikalahkan.`}
              </p>
              <Btn onClick={finishVictory}>{spec.isBoss ? 'Lihat Akhir Cerita' : 'Lanjutkan'}</Btn>
            </div>
          )}
        </div>

        <div className="flex justify-between text-[11px] text-[#6b86a8]">
          <span>Gerak: WASD / Panah • Serang: Spasi / J • Dodge (i-frame): Shift / K</span>
          <button onClick={() => setOverlay('none')} className="hover:text-white">Keluar</button>
        </div>
      </div>
    </div>
  );
}
