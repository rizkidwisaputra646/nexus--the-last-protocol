import { settingsStore } from '@/lib/progression/state';

export type SfxId =
  | 'step'
  | 'ui_click'
  | 'ui_open'
  | 'ui_close'
  | 'dialogue_blip'
  | 'type_key'
  | 'flag_ok'
  | 'flag_err'
  | 'door_unlock'
  | 'item_pickup'
  | 'attack_player'
  | 'attack_enemy'
  | 'hit_player'
  | 'hit_enemy'
  | 'dodge'
  | 'heal'
  | 'boss_phase'
  | 'victory';

export type MusicTrack = 'none' | 'menu' | 'tense' | 'explore' | 'combat' | 'boss' | 'victory';

interface TrackSpec {
  bpm: number;
  bass: number[];
  arp: number[];
  pad: number[];
  bassWave: OscillatorType;
  arpWave: OscillatorType;
}

const TRACKS: Record<Exclude<MusicTrack, 'none'>, TrackSpec> = {
  menu: {
    bpm: 92,
    bass: [55, 55, 65.41, 49, 55, 55, 73.42, 65.41],
    arp: [220, 261.63, 329.63, 392, 329.63, 261.63, 293.66, 392],
    pad: [110, 164.81, 220],
    bassWave: 'triangle',
    arpWave: 'sine',
  },
  tense: {
    bpm: 84,
    bass: [49, 49, 51.91, 49, 46.25, 49, 55, 49],
    arp: [196, 207.65, 246.94, 207.65, 196, 233.08, 246.94, 293.66],
    pad: [98, 146.83, 185],
    bassWave: 'sawtooth',
    arpWave: 'triangle',
  },
  explore: {
    bpm: 105,
    bass: [65.41, 65.41, 73.42, 73.42, 82.41, 82.41, 73.42, 58.27],
    arp: [261.63, 329.63, 392, 523.25, 392, 329.63, 293.66, 392],
    pad: [130.81, 196, 261.63],
    bassWave: 'triangle',
    arpWave: 'sine',
  },
  combat: {
    bpm: 138,
    bass: [73.42, 73.42, 87.31, 73.42, 98, 87.31, 82.41, 65.41],
    arp: [293.66, 349.23, 440, 587.33, 440, 349.23, 523.25, 440],
    pad: [146.83, 220, 293.66],
    bassWave: 'sawtooth',
    arpWave: 'square',
  },
  boss: {
    bpm: 152,
    bass: [55, 55, 61.74, 55, 65.41, 61.74, 73.42, 51.91],
    arp: [220, 261.63, 329.63, 440, 493.88, 440, 349.23, 329.63],
    pad: [110, 164.81, 207.65],
    bassWave: 'sawtooth',
    arpWave: 'sawtooth',
  },
  victory: {
    bpm: 112,
    bass: [65.41, 82.41, 98, 82.41, 73.42, 98, 110, 98],
    arp: [261.63, 329.63, 392, 523.25, 587.33, 523.25, 392, 329.63],
    pad: [130.81, 196, 261.63],
    bassWave: 'triangle',
    arpWave: 'sine',
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private currentTrack: MusicTrack = 'none';
  private timer: ReturnType<typeof setInterval> | null = null;
  private stepIndex = 0;
  private unlocked = false;
  private unsub: (() => void) | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.connect(this.ctx.destination);
      this.musicGain.connect(this.ctx.destination);
      this.syncVolumes();
      if (!this.unsub) {
        this.unsub = settingsStore.subscribe(() => this.syncVolumes());
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private syncVolumes() {
    if (!this.ctx || !this.sfxGain || !this.musicGain) return;
    const s = settingsStore.get();
    const muted = s.muted ?? false;
    const sfx = muted ? 0 : (s.sfxVolume ?? 0.65);
    const mus = muted ? 0 : (s.musicVolume ?? 0.4);
    const now = this.ctx.currentTime;
    this.sfxGain.gain.setTargetAtTime(sfx, now, 0.03);
    this.musicGain.gain.setTargetAtTime(mus, now, 0.08);
  }

  public unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    const ctx = this.ensureContext();
    if (ctx && this.currentTrack !== 'none' && !this.timer) {
      this.startScheduler();
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const len = ctx.sampleRate * 0.5;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
    return buf;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainVal: number,
    dest: GainNode,
    delay = 0,
    endFreq?: number,
  ) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gainVal, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  private noise(duration: number, gainVal: number, filterFreq: number, dest: GainNode, delay = 0) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainVal, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(t);
    src.stop(t + duration + 0.02);
  }

  public playSfx(id: SfxId) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const d = this.sfxGain;
    switch (id) {
      case 'step':
        this.noise(0.045, 0.07, 420 + Math.random() * 140, d);
        break;
      case 'ui_click':
        this.tone(760, 0.05, 'sine', 0.14, d, 0, 980);
        break;
      case 'ui_open':
        this.tone(420, 0.11, 'triangle', 0.16, d, 0, 840);
        break;
      case 'ui_close':
        this.tone(680, 0.1, 'triangle', 0.14, d, 0, 320);
        break;
      case 'dialogue_blip':
        this.tone(440 + Math.random() * 160, 0.04, 'square', 0.06, d);
        break;
      case 'type_key':
        this.noise(0.025, 0.05, 1600 + Math.random() * 500, d);
        break;
      case 'flag_ok':
        this.tone(523.25, 0.12, 'triangle', 0.2, d, 0);
        this.tone(659.25, 0.12, 'triangle', 0.2, d, 0.08);
        this.tone(783.99, 0.14, 'triangle', 0.22, d, 0.16);
        this.tone(1046.5, 0.28, 'sine', 0.24, d, 0.24);
        break;
      case 'flag_err':
        this.tone(220, 0.15, 'sawtooth', 0.18, d, 0, 150);
        this.tone(150, 0.22, 'sawtooth', 0.18, d, 0.12, 110);
        break;
      case 'door_unlock':
        this.tone(330, 0.1, 'triangle', 0.2, d, 0);
        this.tone(660, 0.18, 'sine', 0.22, d, 0.09);
        this.noise(0.12, 0.12, 600, d, 0.05);
        break;
      case 'item_pickup':
        this.tone(659.25, 0.09, 'sine', 0.18, d, 0);
        this.tone(987.77, 0.18, 'sine', 0.2, d, 0.07);
        break;
      case 'attack_player':
        this.tone(580, 0.1, 'sawtooth', 0.18, d, 0, 180);
        this.noise(0.08, 0.12, 1200, d);
        break;
      case 'attack_enemy':
        this.tone(920, 0.12, 'square', 0.12, d, 0, 340);
        break;
      case 'hit_player':
        this.tone(160, 0.18, 'sawtooth', 0.26, d, 0, 60);
        this.noise(0.16, 0.2, 320, d);
        break;
      case 'hit_enemy':
        this.tone(320, 0.08, 'square', 0.16, d, 0, 140);
        this.noise(0.06, 0.12, 900, d);
        break;
      case 'dodge':
        this.noise(0.12, 0.14, 900, d);
        this.tone(360, 0.1, 'sine', 0.1, d, 0, 620);
        break;
      case 'heal':
        this.tone(440, 0.12, 'sine', 0.18, d, 0);
        this.tone(554.37, 0.12, 'sine', 0.18, d, 0.09);
        this.tone(659.25, 0.22, 'sine', 0.2, d, 0.18);
        break;
      case 'boss_phase':
        this.tone(180, 0.45, 'sawtooth', 0.26, d, 0, 55);
        this.tone(540, 0.35, 'square', 0.15, d, 0.1, 220);
        this.noise(0.3, 0.18, 500, d, 0.05);
        break;
      case 'victory':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          this.tone(f, i === 4 ? 0.55 : 0.16, 'triangle', 0.22, d, i * 0.11);
        });
        break;
    }
  }

  public setMusicTrack(track: MusicTrack) {
    if (this.currentTrack === track) return;
    this.currentTrack = track;
    this.stepIndex = 0;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (track === 'none') return;
    if (this.unlocked) {
      this.ensureContext();
      this.startScheduler();
    }
  }

  private startScheduler() {
    if (this.timer || this.currentTrack === 'none') return;
    const spec = TRACKS[this.currentTrack];
    const stepMs = Math.round((60 / spec.bpm / 2) * 1000);
    this.tickMusic();
    this.timer = setInterval(() => this.tickMusic(), stepMs);
  }

  private tickMusic() {
    if (this.currentTrack === 'none') return;
    const ctx = this.ctx;
    if (!ctx || !this.musicGain || ctx.state !== 'running') return;
    const spec = TRACKS[this.currentTrack];
    const idx = this.stepIndex % spec.bass.length;
    const stepSec = 60 / spec.bpm / 2;

    // Bass on every step (accented on even)
    const bassFreq = spec.bass[idx];
    this.tone(bassFreq, stepSec * 0.9, spec.bassWave, idx % 2 === 0 ? 0.22 : 0.13, this.musicGain);

    // Arp melody
    const arpFreq = spec.arp[this.stepIndex % spec.arp.length];
    this.tone(arpFreq, stepSec * 0.75, spec.arpWave, 0.08, this.musicGain);

    // Soft pad every 8 steps
    if (idx === 0) {
      for (const pf of spec.pad) {
        this.tone(pf, stepSec * 7.5, 'sine', 0.045, this.musicGain);
      }
    }

    // Subtle hi-hat / snare pulse in combat & boss
    if (this.currentTrack === 'combat' || this.currentTrack === 'boss') {
      if (this.stepIndex % 2 === 1) this.noise(0.03, 0.05, 4200, this.musicGain);
      if (this.stepIndex % 4 === 2) this.noise(0.07, 0.08, 1200, this.musicGain);
    }

    this.stepIndex++;
  }
}

export const soundEngine = new SoundEngine();

export function playSfx(id: SfxId) {
  soundEngine.playSfx(id);
}

export function setMusicTrack(track: MusicTrack) {
  soundEngine.setMusicTrack(track);
}

export function unlockAudio() {
  soundEngine.unlock();
}
