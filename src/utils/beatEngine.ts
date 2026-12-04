import { ThemeId } from '../types/album';

export type BeatCallback = (beatIndex: number, isDownbeat: boolean, energy: number) => void;

export class BeatEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private isPlaying = false;
  private themeId: ThemeId = 'stadium';
  private bpm = 128;
  private stepIndex = 0;
  private nextNoteTime = 0;
  private schedulerTimer: number | null = null;
  private rafId: number | null = null;

  private customAudioEl: HTMLAudioElement | null = null;
  private customSourceNode: MediaElementAudioSourceNode | null = null;
  private lastEnergySpikeTime = 0;
  private prevBassEnergy = 0;
  private customBeatCount = 0;

  private onBeatCb: BeatCallback | null = null;
  private frequencyData: Uint8Array<ArrayBuffer> = new Uint8Array(64);
  private volume = 0.75;
  private muted = false;

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.75;
      this.frequencyData = new Uint8Array(this.analyser.frequencyBinCount);

      this.streamDest = this.ctx.createMediaStreamDestination();

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      this.analyser.connect(this.streamDest);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 0.5;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.03
      );
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.03
      );
    }
  }

  public getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  public getFrequencyBytes(): Uint8Array<ArrayBuffer> {
    if (!this.analyser) return this.frequencyData;
    this.analyser.getByteFrequencyData(this.frequencyData);
    return this.frequencyData;
  }

  public getAudioStream(): MediaStream | null {
    this.ensureContext();
    return this.streamDest?.stream ?? null;
  }

  public async start(
    themeId: ThemeId,
    bpm: number,
    customAudioUrl: string | undefined,
    onBeat: BeatCallback
  ) {
    this.stop();
    this.ensureContext();
    this.themeId = themeId;
    this.bpm = bpm;
    this.onBeatCb = onBeat;
    this.isPlaying = true;

    if (customAudioUrl && this.ctx && this.masterGain) {
      try {
        const audio = new Audio(customAudioUrl);
        audio.crossOrigin = 'anonymous';
        audio.loop = true;
        this.customAudioEl = audio;
        this.customSourceNode = this.ctx.createMediaElementSource(audio);
        this.customSourceNode.connect(this.masterGain);
        await audio.play();
        this.startCustomAudioLoop();
        return;
      } catch (err) {
        console.warn('Fallback to built-in beat synthesizer:', err);
        this.cleanupCustomAudio();
      }
    }

    if (this.ctx) {
      this.stepIndex = 0;
      this.nextNoteTime = this.ctx.currentTime + 0.05;
      this.schedulerTimer = window.setInterval(() => this.scheduleSynthNotes(), 25);
    }
  }

  private startCustomAudioLoop() {
    this.customBeatCount = 0;
    this.prevBassEnergy = 0;
    this.lastEnergySpikeTime = performance.now();

    const tick = () => {
      if (!this.isPlaying || !this.analyser) return;
      const bytes = this.getFrequencyBytes();
      const bassAvg = (bytes[0] + bytes[1] + bytes[2] + bytes[3]) / 4;
      const now = performance.now();
      const delta = bassAvg - this.prevBassEnergy;

      if (
        ((bassAvg > 165 && delta > 18) || now - this.lastEnergySpikeTime > (60000 / this.bpm)) &&
        now - this.lastEnergySpikeTime > 260
      ) {
        this.lastEnergySpikeTime = now;
        const beat = this.customBeatCount++;
        const isDownbeat = beat % 4 === 0;
        this.onBeatCb?.(beat, isDownbeat, Math.min(1, bassAvg / 255));
      }

      this.prevBassEnergy = bassAvg * 0.7 + this.prevBassEnergy * 0.3;
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private scheduleSynthNotes() {
    if (!this.ctx || !this.isPlaying) return;
    const lookahead = 0.12;
    const sixteenthDur = 60 / this.bpm / 4;

    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      const step = this.stepIndex % 16;
      const time = this.nextNoteTime;

      this.triggerThemeStep(step, time);

      if (step % 4 === 0) {
        const beatIndex = Math.floor(this.stepIndex / 4);
        const isDownbeat = step === 0;
        const delayMs = Math.max(0, (time - this.ctx.currentTime) * 1000);
        window.setTimeout(() => {
          if (this.isPlaying) {
            this.onBeatCb?.(beatIndex, isDownbeat, isDownbeat ? 1 : 0.72);
          }
        }, delayMs);
      }

      this.nextNoteTime += sixteenthDur;
      this.stepIndex++;
    }
  }

  private triggerThemeStep(step: number, time: number) {
    if (!this.ctx || !this.masterGain) return;

    if (this.themeId === 'stadium') {
      // Energetic 4-on-the-floor stadium rock/electro pulse
      if (step % 4 === 0) this.playKick(time, 125, 0.9);
      if (step === 4 || step === 12) this.playSnare(time, 0.55);
      if (step % 2 === 1) this.playHat(time, 0.18);
      if (step === 0 || step === 6 || step === 10 || step === 14) {
        const freqs = [110, 110, 130.81, 146.83];
        this.playBass(time, freqs[Math.floor(step / 4)] || 110, 0.28, 'sawtooth');
      }
      if (step === 0 || step === 8) {
        this.playPadChord(time, [220, 261.63, 329.63], 0.45);
      }
    } else if (this.themeId === 'urban') {
      // Trap / Urban 140 BPM syncopated bounce
      if (step === 0 || step === 6 || step === 10) this.playKick(time, 95, 1.0);
      if (step === 8) this.playSnare(time, 0.65);
      if (step % 2 === 0 || step === 11 || step === 15) this.playHat(time, 0.16);
      if (step === 0 || step === 6 || step === 10) {
        this.playBass(time, step === 10 ? 73.42 : 55, 0.42, 'triangle');
      }
      if (step === 4 || step === 12) {
        this.playPluck(time, step === 4 ? 440 : 523.25, 0.14);
      }
    } else if (this.themeId === 'editorial') {
      // Smooth 96 BPM documentary groove
      if (step === 0 || step === 10) this.playKick(time, 88, 0.72);
      if (step === 4 || step === 12) this.playHat(time, 0.12);
      if (step === 0) this.playPadChord(time, [196, 246.94, 293.66, 369.99], 0.85);
      if (step === 8) this.playPadChord(time, [164.81, 220, 261.63, 329.63], 0.8);
      if (step === 2 || step === 6 || step === 14) {
        this.playPluck(time, step === 6 ? 392 : 293.66, 0.11);
      }
    } else {
      // Nightfall 124 BPM driving synthwave
      if (step % 4 === 0) this.playKick(time, 118, 0.88);
      if (step === 4 || step === 12) this.playSnare(time, 0.5);
      if (step % 2 === 1) this.playHat(time, 0.2);
      const arp = [130.81, 155.56, 196, 233.08];
      this.playBass(time, arp[step % 4], 0.2, 'sawtooth');
      if (step === 0 || step === 8) {
        this.playPadChord(time, [261.63, 311.13, 392], 0.5);
      }
    }
  }

  private playKick(time: number, startFreq: number, gainPeak: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(38, time + 0.14);

    gain.gain.setValueAtTime(gainPeak, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.24);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.25);
  }

  private playSnare(time: number, gainPeak: number) {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(900, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(time);
    noise.stop(time + 0.17);
  }

  private playHat(time: number, gainPeak: number) {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6500, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(time);
    noise.stop(time + 0.06);
  }

  private playBass(time: number, freq: number, dur: number, type: OscillatorType) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, time);

    gain.gain.setValueAtTime(0.32, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playPluck(time: number, freq: number, gainPeak: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(gainPeak, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  private playPadChord(time: number, freqs: number[], dur: number) {
    if (!this.ctx || !this.masterGain) return;
    freqs.forEach((freq) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, time);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.055, time + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + dur + 0.03);
    });
  }

  private cleanupCustomAudio() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.customAudioEl) {
      this.customAudioEl.pause();
      this.customAudioEl.src = '';
      this.customAudioEl = null;
    }
    if (this.customSourceNode) {
      try {
        this.customSourceNode.disconnect();
      } catch {
        // ignore
      }
      this.customSourceNode = null;
    }
  }

  public stop() {
    this.isPlaying = false;
    if (this.schedulerTimer !== null) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.cleanupCustomAudio();
  }
}

export const sharedBeatEngine = new BeatEngine();
