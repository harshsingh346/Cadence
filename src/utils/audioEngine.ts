import { EQ_FREQUENCIES } from '../types/music';

/**
 * Real Web Audio API audio graph wrapping an HTMLAudioElement:
 * HTMLAudioElement -> MediaElementAudioSourceNode -> Preamp GainNode ->
 * 10x BiquadFilterNode (32Hz lowshelf .. 16kHz highshelf) -> Fade GainNode ->
 * AnalyserNode -> AudioContext.destination
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private source: MediaElementAudioSourceNode | null = null;
  private preamp: GainNode | null = null;
  private filters: BiquadFilterNode[] = [];
  private fadeGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private audioEl: HTMLAudioElement;
  private attached = false;
  private enabled = true;
  private lastGains: number[] = Array(10).fill(0);
  private lastPreampDb = 0;

  constructor(audioEl: HTMLAudioElement) {
    this.audioEl = audioEl;
  }

  public ensureConnected(): void {
    if (this.attached) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.source = this.ctx.createMediaElementSource(this.audioEl);
      this.preamp = this.ctx.createGain();
      this.fadeGain = this.ctx.createGain();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.82;

      this.filters = EQ_FREQUENCIES.map((freq, index) => {
        const filter = this.ctx!.createBiquadFilter();
        filter.frequency.value = freq;
        if (index === 0) {
          filter.type = 'lowshelf';
        } else if (index === EQ_FREQUENCIES.length - 1) {
          filter.type = 'highshelf';
        } else {
          filter.type = 'peaking';
          filter.Q.value = 1.4;
        }
        filter.gain.value = 0;
        return filter;
      });

      let currentNode: AudioNode = this.source;
      currentNode.connect(this.preamp);
      currentNode = this.preamp;
      for (const f of this.filters) {
        currentNode.connect(f);
        currentNode = f;
      }
      currentNode.connect(this.fadeGain);
      this.fadeGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.attached = true;
      this.applyEq(this.enabled, this.lastPreampDb, this.lastGains);
    } catch {
      // Gracefully continue using plain HTMLAudioElement playback
    }
  }

  public applyEq(enabled: boolean, preampDb: number, gains: number[]): void {
    this.enabled = enabled;
    this.lastPreampDb = preampDb;
    this.lastGains = [...gains];

    if (!this.attached || !this.ctx || !this.preamp) return;
    const now = this.ctx.currentTime;
    const targetPreampLinear = enabled ? Math.pow(10, preampDb / 20) : 1;
    this.preamp.gain.setTargetAtTime(targetPreampLinear, now, 0.02);

    this.filters.forEach((filter, idx) => {
      const targetGain = enabled ? Math.max(-12, Math.min(12, gains[idx] ?? 0)) : 0;
      filter.gain.setTargetAtTime(targetGain, now, 0.02);
    });
  }

  public setFadeMultiplier(multiplier: number): void {
    const safe = Math.max(0, Math.min(1, multiplier));
    if (this.attached && this.ctx && this.fadeGain) {
      this.fadeGain.gain.setTargetAtTime(safe, this.ctx.currentTime, 0.05);
    }
  }

  public getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  public getTimeDomainData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteTimeDomainData(target);
    return true;
  }

  public getBinCount(): number {
    return this.analyser ? this.analyser.frequencyBinCount : 64;
  }

  public dispose(): void {
    try {
      if (this.ctx) {
        void this.ctx.close();
      }
    } catch {
      // Ignore
    }
  }
}
