// Pure Web Audio API cartoon sound synthesizer + Miliastra 2-Channel Semantic Audio Arbiter
// Note: Web Audio synthesis is placeholder only (UI_MOCK_ONLY) — does not replicate Miliastra asset timbre.

export type SfxKind =
  | 'hop'
  | 'windup'
  | 'hit_light'
  | 'hit_heavy'
  | 'hurt_independent'
  | 'skill_trigger'
  | 'projectile'
  | 'buff'
  | 'summon'
  | 'faint_non_melee'
  | 'shield_block'
  | 'shield_break'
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

export type SemanticAudioCategory =
  | 'hit_light'
  | 'hit_heavy'
  | 'hurt_independent'
  | 'skill'
  | 'buff'
  | 'summon'
  | 'faint_non_melee'
  | 'shield_block'
  | 'shield_break'
  | 'victory'
  | 'defeat'
  | 'draw'
  | 'motion'
  | 'ui';

export interface SemanticAudioRule {
  semantic: SemanticAudioCategory;
  priority: number;
  cooldownMs: number;
  protectMs: number;
  refDurationMs: number;
  isSettlement?: boolean;
  isCombat?: boolean;
}

export const PRODUCTION_AUDIO_CONTRACT: Record<SemanticAudioCategory, SemanticAudioRule> = {
  hit_light: { semantic: 'hit_light', priority: 6, cooldownMs: 120, protectMs: 96, refDurationMs: 501, isCombat: true },
  hit_heavy: { semantic: 'hit_heavy', priority: 6, cooldownMs: 140, protectMs: 110, refDurationMs: 501, isCombat: true },
  hurt_independent: { semantic: 'hurt_independent', priority: 5, cooldownMs: 120, protectMs: 90, refDurationMs: 500, isCombat: true },
  skill: { semantic: 'skill', priority: 3, cooldownMs: 120, protectMs: 90, refDurationMs: 1223, isCombat: true },
  buff: { semantic: 'buff', priority: 4, cooldownMs: 130, protectMs: 96, refDurationMs: 785, isCombat: true },
  summon: { semantic: 'summon', priority: 5, cooldownMs: 130, protectMs: 100, refDurationMs: 775, isCombat: true },
  faint_non_melee: { semantic: 'faint_non_melee', priority: 6, cooldownMs: 140, protectMs: 100, refDurationMs: 314, isCombat: true },
  shield_block: { semantic: 'shield_block', priority: 7, cooldownMs: 130, protectMs: 96, refDurationMs: 612, isCombat: true },
  shield_break: { semantic: 'shield_break', priority: 8, cooldownMs: 140, protectMs: 120, refDurationMs: 1065, isCombat: true },
  victory: { semantic: 'victory', priority: 9, cooldownMs: 450, protectMs: 320, refDurationMs: 1977, isSettlement: true },
  defeat: { semantic: 'defeat', priority: 9, cooldownMs: 450, protectMs: 320, refDurationMs: 6004, isSettlement: true },
  draw: { semantic: 'draw', priority: 9, cooldownMs: 450, protectMs: 240, refDurationMs: 6211, isSettlement: true },
  motion: { semantic: 'motion', priority: 1, cooldownMs: 90, protectMs: 30, refDurationMs: 140 },
  ui: { semantic: 'ui', priority: 2, cooldownMs: 40, protectMs: 40, refDurationMs: 160 },
};

export const SETTLEMENT_PROTECTION_WINDOW_MS = 800;

export function mapSfxToSemantic(kind: SfxKind): SemanticAudioCategory {
  switch (kind) {
    case 'hit_light':
      return 'hit_light';
    case 'hit_heavy':
      return 'hit_heavy';
    case 'hurt_independent':
      return 'hurt_independent';
    case 'skill_trigger':
    case 'projectile':
      return 'skill';
    case 'buff':
      return 'buff';
    case 'summon':
      return 'summon';
    case 'faint_non_melee':
    case 'ko':
      return 'faint_non_melee';
    case 'shield_block':
      return 'shield_block';
    case 'shield_break':
      return 'shield_break';
    case 'victory':
      return 'victory';
    case 'defeat':
      return 'defeat';
    case 'draw':
      return 'draw';
    case 'windup':
    case 'shift':
    case 'hop':
      return 'motion';
    default:
      return 'ui';
  }
}

export interface ActiveSemanticVoice {
  id: number;
  semantic: SemanticAudioCategory;
  kind: SfxKind;
  priority: number;
  startedAtMs: number;
  protectUntilMs: number;
  endsAtMs: number;
  isSettlement: boolean;
}

export interface ArbitrationDecision {
  accepted: boolean;
  reason:
    | 'accepted_free_channel'
    | 'accepted_preempted_voice'
    | 'accepted_bypass'
    | 'dropped_cooldown'
    | 'dropped_melee_suppression'
    | 'dropped_settlement_protection'
    | 'dropped_channels_busy'
    | 'dropped_batch_dedup';
  voiceId?: number;
  preemptedVoiceId?: number;
  semantic: SemanticAudioCategory;
}

export interface AudioArbiterSnapshot {
  enabled: boolean;
  maxChannels: number;
  activeVoices: ActiveSemanticVoice[];
  acceptedCount: number;
  droppedCount: number;
  preemptedCount: number;
  lastDecision: string;
}

export class SemanticAudioArbiter {
  public readonly maxChannels = 2;
  private enabled = true;
  private voices: ActiveSemanticVoice[] = [];
  private lastPlayedBySemantic = new Map<SemanticAudioCategory, number>();
  private lastMeleeHitAtMs = -Infinity;
  private nextVoiceId = 1;
  private acceptedCount = 0;
  private droppedCount = 0;
  private preemptedCount = 0;
  private lastDecision = 'idle';

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  public isEnabled() {
    return this.enabled;
  }

  public reset() {
    this.voices = [];
    this.lastPlayedBySemantic.clear();
    this.lastMeleeHitAtMs = -Infinity;
    this.lastDecision = 'reset';
  }

  public pruneExpired(nowMs: number) {
    this.voices = this.voices.filter((v) => v.endsAtMs > nowMs);
  }

  public request(kind: SfxKind, nowMs: number, options?: { isMeleeSource?: boolean }): ArbitrationDecision {
    const semantic = mapSfxToSemantic(kind);
    const rule = PRODUCTION_AUDIO_CONTRACT[semantic];
    this.pruneExpired(nowMs);

    if (!this.enabled) {
      const voiceId = this.nextVoiceId++;
      this.acceptedCount += 1;
      this.lastDecision = `${semantic} (unconstrained)`;
      return { accepted: true, reason: 'accepted_bypass', voiceId, semantic };
    }

    if (
      options?.isMeleeSource &&
      (semantic === 'hurt_independent' || semantic === 'faint_non_melee') &&
      nowMs - this.lastMeleeHitAtMs < 180
    ) {
      this.droppedCount += 1;
      this.lastDecision = `drop ${semantic} (melee-suppress)`;
      return { accepted: false, reason: 'dropped_melee_suppression', semantic };
    }

    const lastAt = this.lastPlayedBySemantic.get(semantic);
    if (lastAt !== undefined && nowMs - lastAt < rule.cooldownMs) {
      this.droppedCount += 1;
      this.lastDecision = `drop ${semantic} (cooldown)`;
      return { accepted: false, reason: 'dropped_cooldown', semantic };
    }

    const activeSettlement = this.voices.find(
      (v) => v.isSettlement && nowMs - v.startedAtMs < SETTLEMENT_PROTECTION_WINDOW_MS
    );

    if (this.voices.length < this.maxChannels) {
      const voiceId = this.allocateVoice(kind, rule, nowMs);
      this.acceptedCount += 1;
      this.lastDecision = `play ${semantic} (ch ${this.voices.length}/${this.maxChannels})`;
      return { accepted: true, reason: 'accepted_free_channel', voiceId, semantic };
    }

    let victimIdx = -1;
    for (let i = 0; i < this.voices.length; i++) {
      const v = this.voices[i];
      if (v.isSettlement && nowMs - v.startedAtMs < SETTLEMENT_PROTECTION_WINDOW_MS && rule.priority <= v.priority) {
        continue;
      }
      const pastProtect = nowMs >= v.protectUntilMs;
      const higherPriority = rule.priority > v.priority;
      if (higherPriority || pastProtect) {
        if (victimIdx === -1) {
          victimIdx = i;
        } else {
          const cur = this.voices[victimIdx];
          if (v.priority < cur.priority || (v.priority === cur.priority && v.startedAtMs < cur.startedAtMs)) {
            victimIdx = i;
          }
        }
      }
    }

    if (victimIdx === -1) {
      this.droppedCount += 1;
      const reason = activeSettlement ? 'dropped_settlement_protection' : 'dropped_channels_busy';
      this.lastDecision = `drop ${semantic} (${reason === 'dropped_settlement_protection' ? 'settlement-lock' : 'busy'})`;
      return { accepted: false, reason, semantic };
    }

    const [removed] = this.voices.splice(victimIdx, 1);
    const voiceId = this.allocateVoice(kind, rule, nowMs);
    this.acceptedCount += 1;
    this.preemptedCount += 1;
    this.lastDecision = `preempt ${removed.semantic} -> ${semantic}`;
    return {
      accepted: true,
      reason: 'accepted_preempted_voice',
      voiceId,
      preemptedVoiceId: removed.id,
      semantic,
    };
  }

  public arbitrateBatch(
    items: Array<{ kind: SfxKind; isMeleeSource?: boolean }>,
    nowMs: number
  ): Array<{ kind: SfxKind; decision: ArbitrationDecision }> {
    const settlementItems: Array<{ kind: SfxKind; isMeleeSource?: boolean }> = [];
    const combatItems: Array<{ kind: SfxKind; isMeleeSource?: boolean }> = [];
    const otherItems: Array<{ kind: SfxKind; isMeleeSource?: boolean }> = [];

    for (const item of items) {
      const sem = mapSfxToSemantic(item.kind);
      const rule = PRODUCTION_AUDIO_CONTRACT[sem];
      if (rule.isSettlement) settlementItems.push(item);
      else if (rule.isCombat) combatItems.push(item);
      else otherItems.push(item);
    }

    const results: Array<{ kind: SfxKind; decision: ArbitrationDecision }> = [];

    const seenCombat = new Set<SemanticAudioCategory>();
    const uniqueCombat = combatItems
      .filter((it) => {
        const sem = mapSfxToSemantic(it.kind);
        if (seenCombat.has(sem)) return false;
        seenCombat.add(sem);
        return true;
      })
      .sort((a, b) => {
        const pa = PRODUCTION_AUDIO_CONTRACT[mapSfxToSemantic(a.kind)].priority;
        const pb = PRODUCTION_AUDIO_CONTRACT[mapSfxToSemantic(b.kind)].priority;
        return pb - pa;
      });

    let combatWon = false;
    for (const item of uniqueCombat) {
      if (combatWon && this.enabled) {
        const sem = mapSfxToSemantic(item.kind);
        this.droppedCount += 1;
        results.push({
          kind: item.kind,
          decision: { accepted: false, reason: 'dropped_batch_dedup', semantic: sem },
        });
        continue;
      }
      const decision = this.request(item.kind, nowMs, { isMeleeSource: item.isMeleeSource });
      if (decision.accepted) combatWon = true;
      results.push({ kind: item.kind, decision });
    }

    for (const item of settlementItems) {
      const decision = this.request(item.kind, nowMs);
      results.push({ kind: item.kind, decision });
    }

    for (const item of otherItems) {
      const decision = this.request(item.kind, nowMs);
      results.push({ kind: item.kind, decision });
    }

    return results;
  }

  private allocateVoice(kind: SfxKind, rule: SemanticAudioRule, nowMs: number): number {
    if (rule.semantic === 'hit_light' || rule.semantic === 'hit_heavy') {
      this.lastMeleeHitAtMs = nowMs;
    }
    this.lastPlayedBySemantic.set(rule.semantic, nowMs);
    const id = this.nextVoiceId++;
    this.voices.push({
      id,
      semantic: rule.semantic,
      kind,
      priority: rule.priority,
      startedAtMs: nowMs,
      protectUntilMs: nowMs + rule.protectMs,
      endsAtMs: nowMs + rule.refDurationMs,
      isSettlement: Boolean(rule.isSettlement),
    });
    return id;
  }

  public getSnapshot(nowMs: number): AudioArbiterSnapshot {
    this.pruneExpired(nowMs);
    return {
      enabled: this.enabled,
      maxChannels: this.maxChannels,
      activeVoices: [...this.voices],
      acceptedCount: this.acceptedCount,
      droppedCount: this.droppedCount,
      preemptedCount: this.preemptedCount,
      lastDecision: this.lastDecision,
    };
  }
}

export interface StoppableAudioHandle {
  stop: () => void;
  disconnect: () => void;
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.7;
  /** Maps semantic voiceId -> active Web Audio nodes so logical preemption physically stops preempted sound! */
  private nodesByVoiceId = new Map<number, Set<StoppableAudioHandle>>();
  public readonly arbiter = new SemanticAudioArbiter();

  private nowMs(): number {
    return typeof performance !== 'undefined' ? performance.now() : Date.now();
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
    if (muted) {
      this.stopAll();
    }
  }

  public getMuted() {
    return this.muted;
  }

  public setArbitrationEnabled(enabled: boolean) {
    this.arbiter.setEnabled(enabled);
  }

  /** Register a handle under a voiceId (used both by Web Audio synthesis and preemption unit tests). */
  public attachVoiceHandle(voiceId: number, handle: StoppableAudioHandle) {
    let bucket = this.nodesByVoiceId.get(voiceId);
    if (!bucket) {
      bucket = new Set();
      this.nodesByVoiceId.set(voiceId, bucket);
    }
    bucket.add(handle);
  }

  /** Physically stop & disconnect all Web Audio nodes belonging to a preempted voiceId. */
  public stopVoice(voiceId: number): boolean {
    const bucket = this.nodesByVoiceId.get(voiceId);
    if (!bucket) return false;
    for (const node of bucket) {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Already stopped
      }
    }
    this.nodesByVoiceId.delete(voiceId);
    return true;
  }

  public getTrackedVoiceIds(): number[] {
    return Array.from(this.nodesByVoiceId.keys());
  }

  public stopAll() {
    for (const voiceId of Array.from(this.nodesByVoiceId.keys())) {
      this.stopVoice(voiceId);
    }
    this.arbiter.reset();
  }

  public getArbiterSnapshot(): AudioArbiterSnapshot {
    return this.arbiter.getSnapshot(this.nowMs());
  }

  public playBatch(items: Array<{ kind: SfxKind; isMeleeSource?: boolean }>) {
    const decisions = this.arbiter.arbitrateBatch(items, this.nowMs());
    for (const item of decisions) {
      if (item.decision.preemptedVoiceId !== undefined) {
        this.stopVoice(item.decision.preemptedVoiceId);
      }
      if (item.decision.accepted && item.decision.voiceId !== undefined) {
        this.synthesizePlaceholder(item.kind, item.decision.voiceId);
      }
    }
    return decisions;
  }

  public play(kind: SfxKind, options?: { isMeleeSource?: boolean }): ArbitrationDecision {
    const decision = this.arbiter.request(kind, this.nowMs(), options);
    if (decision.preemptedVoiceId !== undefined) {
      this.stopVoice(decision.preemptedVoiceId);
    }
    if (decision.accepted && decision.voiceId !== undefined) {
      this.synthesizePlaceholder(kind, decision.voiceId);
    }
    return decision;
  }

  private synthesizePlaceholder(kind: SfxKind, voiceId: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(this.volume * 0.34, now);
    masterGain.connect(ctx.destination);

    const trackNode = (node: AudioScheduledSourceNode) => {
      const handle: StoppableAudioHandle = {
        stop: () => node.stop(),
        disconnect: () => {
          node.disconnect();
          try {
            masterGain.disconnect();
          } catch {
            // ignore
          }
        },
      };
      this.attachVoiceHandle(voiceId, handle);
      node.onended = () => {
        const bucket = this.nodesByVoiceId.get(voiceId);
        if (bucket) {
          bucket.delete(handle);
          if (bucket.size === 0) this.nodesByVoiceId.delete(voiceId);
        }
      };
    };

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
      trackNode(osc);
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
      trackNode(src);
      src.start(now + delay);
    };

    switch (kind) {
      case 'click':
        tone(520, 740, 0.055, 'triangle', 0, 0.45);
        break;
      case 'hop':
        tone(280, 480, 0.08, 'sine', 0, 0.32);
        break;
      case 'windup':
        tone(240, 155, 0.11, 'triangle', 0, 0.28);
        break;
      case 'hit_light':
        tone(215, 68, 0.11, 'square', 0, 0.58);
        noiseBurst(0.075, 950, 0, 0.55);
        break;
      case 'hit_heavy':
        tone(175, 42, 0.19, 'sawtooth', 0, 0.76);
        tone(340, 95, 0.12, 'square', 0.01, 0.52);
        noiseBurst(0.14, 600, 0, 0.82);
        break;
      case 'hurt_independent':
        tone(310, 130, 0.1, 'triangle', 0, 0.55);
        noiseBurst(0.06, 1100, 0, 0.45);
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
      case 'shield_block':
        tone(680, 440, 0.12, 'triangle', 0, 0.52);
        break;
      case 'shield_break':
        tone(920, 260, 0.18, 'sawtooth', 0, 0.6);
        noiseBurst(0.11, 1600, 0, 0.55);
        break;
      case 'faint_non_melee':
      case 'ko':
        tone(540, 110, 0.24, 'sawtooth', 0, 0.55);
        noiseBurst(0.12, 460, 0.02, 0.44);
        break;
      case 'shift':
        tone(290, 410, 0.07, 'sine', 0, 0.24);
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
