const CHORD_PROGRESSION: ReadonlyArray<ReadonlyArray<number>> = [
  [261.63, 329.63, 392.0, 493.88],
  [220.0, 261.63, 329.63, 392.0],
  [174.61, 220.0, 261.63, 329.63],
  [196.0, 246.94, 293.66, 329.63],
];

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private playing = false;
  private chordIndex = 0;
  private intervalId: ReturnType<typeof setInterval> | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    if (!this.ctx) {
      const AudioCtor = window.AudioContext;
      if (!AudioCtor) {
        return null;
      }
      this.ctx = new AudioCtor();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.08;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playChord(frequencies: ReadonlyArray<number>): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || !this.playing) {
      return;
    }

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, now);
    filter.connect(master);

    for (const freq of frequencies) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.18 / frequencies.length, now + 0.6);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 3.6);

      osc.connect(env);
      env.connect(filter);
      osc.start(now);
      osc.stop(now + 3.7);
    }
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public start(): boolean {
    const ctx = this.ensureContext();
    if (!ctx) {
      return false;
    }
    if (this.playing) {
      return true;
    }
    this.playing = true;
    const first = CHORD_PROGRESSION[this.chordIndex % CHORD_PROGRESSION.length];
    if (first) {
      this.playChord(first);
    }
    this.intervalId = setInterval(() => {
      if (!this.playing) {
        return;
      }
      this.chordIndex = (this.chordIndex + 1) % CHORD_PROGRESSION.length;
      const chord = CHORD_PROGRESSION[this.chordIndex];
      if (chord) {
        this.playChord(chord);
      }
    }, 3600);
    return true;
  }

  public stop(): void {
    this.playing = false;
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  public toggle(): boolean {
    if (this.playing) {
      this.stop();
      return false;
    }
    return this.start();
  }

  public playCompletionChime(): void {
    if (!this.ctx || this.ctx.state !== 'running' || !this.masterGain) {
      return;
    }
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    for (let i = 0; i < notes.length; i += 1) {
      const freq = notes[i];
      if (freq === undefined) {
        continue;
      }
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const start = now + i * 0.14;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(0.18, start + 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.6);
    }
  }
}

export const ambientAudio = new AmbientAudioEngine();
