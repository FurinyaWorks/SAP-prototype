// Pure Web Audio API cartoon sound synthesizer for frame-accurate SAP battle & shop juice

export type SfxKind =
  | 'hop'
  | 'windup'
  | 'hit_light'
  | 'hit_heavy'
  | 'skill_trigger'
  | 'projectile'
  | 'buff'
  | 'summon'
  | 'ko'
  | 'shift'
  | 'coin'
  | 'roll'
  | 'freeze'
  | 'error'
  | 'victory'
  | 'defeat'
  | 'draw'
  | 'click';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.7;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public getMuted() {
    return this.muted;
  }

  public setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  public getVolume() {
    return this.volume;
  }

  public play(kind: SfxKind) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(this.volume * 0.35, now);
    masterGain.connect(ctx.destination);

    const tone = (
      freqStart: number,
      freqEnd: number,
      duration: number,
      type: OscillatorType,
      delay = 0,
      gainPeak = 0.65
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now + delay);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + delay + duration);

      gain.gain.setValueAtTime(0.001, now + delay);
      gain.gain.linearRampToValueAtTime(gainPeak, now + delay + Math.min(0.012, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now + delay);
      osc.stop(now + delay + duration + 0.02);
    };

    const noiseBurst = (duration: number, filterFreq: number, delay = 0, gainPeak = 0.5) => {
      const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.5);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, now + delay);
      filter.Q.setValueAtTime(1.2, now + delay);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(gainPeak, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      src.start(now + delay);
    };

    switch (kind) {
      case 'click':
        tone(520, 740, 0.055, 'triangle', 0, 0.45);
        break;
      case 'hop':
        tone(280, 480, 0.08, 'sine', 0, 0.35);
        break;
      case 'windup':
        tone(260, 170, 0.12, 'triangle', 0, 0.32);
        break;
      case 'hit_light':
        tone(210, 68, 0.11, 'square', 0, 0.58);
        noiseBurst(0.075, 950, 0, 0.55);
        break;
      case 'hit_heavy':
        tone(175, 42, 0.18, 'sawtooth', 0, 0.72);
        tone(340, 95, 0.12, 'square', 0.01, 0.5);
        noiseBurst(0.13, 620, 0, 0.8);
        break;
      case 'skill_trigger':
        tone(523.25, 659.25, 0.09, 'triangle', 0, 0.5);
        tone(783.99, 1046.5, 0.14, 'triangle', 0.07, 0.55);
        break;
      case 'projectile':
        tone(760, 320, 0.14, 'sine', 0, 0.42);
        break;
      case 'buff':
        tone(587.33, 587.33, 0.07, 'sine', 0, 0.4);
        tone(783.99, 783.99, 0.08, 'sine', 0.06, 0.45);
        tone(1174.66, 1318.5, 0.15, 'triangle', 0.12, 0.52);
        break;
      case 'summon':
        tone(320, 690, 0.11, 'sine', 0, 0.48);
        tone(690, 880, 0.09, 'triangle', 0.08, 0.4);
        break;
      case 'ko':
        tone(540, 115, 0.26, 'sawtooth', 0, 0.52);
        noiseBurst(0.12, 480, 0.02, 0.42);
        break;
      case 'shift':
        tone(290, 410, 0.07, 'sine', 0, 0.25);
        break;
      case 'coin':
        tone(987.77, 1318.51, 0.08, 'sine', 0, 0.45);
        tone(1318.51, 1567.98, 0.14, 'triangle', 0.06, 0.45);
        break;
      case 'roll':
        tone(420, 560, 0.05, 'triangle', 0, 0.38);
        tone(520, 680, 0.05, 'triangle', 0.055, 0.4);
        tone(640, 820, 0.06, 'triangle', 0.11, 0.45);
        break;
      case 'freeze':
        tone(1280, 1760, 0.09, 'sine', 0, 0.35);
        tone(1620, 2093, 0.12, 'triangle', 0.04, 0.32);
        break;
      case 'error':
        tone(220, 150, 0.11, 'sawtooth', 0, 0.42);
        tone(160, 110, 0.13, 'sawtooth', 0.09, 0.42);
        break;
      case 'victory':
        tone(523.25, 523.25, 0.1, 'triangle', 0, 0.5);
        tone(659.25, 659.25, 0.1, 'triangle', 0.1, 0.5);
        tone(783.99, 783.99, 0.12, 'triangle', 0.2, 0.55);
        tone(1046.5, 1046.5, 0.32, 'triangle', 0.32, 0.65);
        break;
      case 'defeat':
        tone(392.0, 369.99, 0.18, 'sawtooth', 0, 0.42);
        tone(349.23, 311.13, 0.2, 'sawtooth', 0.18, 0.42);
        tone(261.63, 196.0, 0.38, 'triangle', 0.38, 0.48);
        break;
      case 'draw':
        tone(440, 440, 0.14, 'triangle', 0, 0.45);
        tone(440, 392, 0.26, 'triangle', 0.15, 0.45);
        break;
    }
  }
}

export const sfx = new SoundEngine();
