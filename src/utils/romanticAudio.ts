export type MusicMood = 'tu-jaane-na' | 'waltz' | 'piano' | 'serenade' | 'custom' | 'none';

class RomanticAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private timerId: number | null = null;
  private nextBarAtMs = 0;
  private remainingBarDelayMs = 0;
  private step = 0;
  private isPlaying = false;
  private mood: MusicMood = 'tu-jaane-na';

  private customAudioEl: HTMLAudioElement | null = null;
  private customAudioUrl = '';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.28;

      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.36;

      const feedback = this.ctx.createGain();
      feedback.gain.value = 0.32;

      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1850;

      this.delayNode.connect(delayFilter);
      delayFilter.connect(feedback);
      feedback.connect(this.delayNode);

      this.masterGain.connect(this.ctx.destination);
      this.masterGain.connect(this.delayNode);
      delayFilter.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private clearSynthTimer(preserveRemainingDelay = false): void {
    if (this.timerId !== null) {
      this.remainingBarDelayMs = preserveRemainingDelay
        ? Math.max(0, this.nextBarAtMs - Date.now())
        : 0;
      window.clearTimeout(this.timerId);
      this.timerId = null;
      this.nextBarAtMs = 0;
    } else if (!preserveRemainingDelay) {
      this.remainingBarDelayMs = 0;
    }
  }

  private scheduleNextBarAfter(delayMs: number): void {
    this.nextBarAtMs = Date.now() + delayMs;
    this.timerId = window.setTimeout(() => {
      this.timerId = null;
      this.nextBarAtMs = 0;
      this.remainingBarDelayMs = 0;
      this.scheduleNextBar();
    }, delayMs);
  }

  public setCustomAudioUrl(url: string): void {
    if (this.customAudioUrl === url) return;
    this.customAudioUrl = url;

    if (this.customAudioEl) {
      this.customAudioEl.pause();
      this.customAudioEl.src = '';
      this.customAudioEl = null;
    }

    if (url && typeof Audio !== 'undefined') {
      const el = new Audio(url);
      el.loop = true;
      el.volume = 0.55;
      this.customAudioEl = el;
      if (this.isPlaying && this.mood === 'custom') {
        this.clearSynthTimer();
        void el.play().catch(() => {});
      }
    } else {
      if (this.mood === 'custom') {
        this.mood = 'tu-jaane-na';
      }
      if (this.isPlaying) {
        this.ensureContext();
        this.clearSynthTimer();
        this.scheduleNextBar();
      }
    }
  }

  public hasCustomAudio(): boolean {
    return Boolean(this.customAudioUrl);
  }

  public setMood(mood: MusicMood): void {
    if (mood === 'none') {
      this.mood = 'none';
      this.stop();
      return;
    }

    if (mood === 'custom' && !this.customAudioEl) {
      this.mood = 'tu-jaane-na';
    } else {
      this.mood = mood;
    }

    this.clearSynthTimer();
    if (!this.isPlaying) return;

    if (this.mood === 'custom' && this.customAudioEl) {
      void this.customAudioEl.play().catch(() => {});
    } else {
      if (this.customAudioEl) {
        this.customAudioEl.pause();
      }
      if (this.ensureContext()) {
        this.scheduleNextBar();
      }
    }
  }

  public getMood(): MusicMood {
    return this.mood;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public start(): boolean {
    if (this.mood === 'none') {
      return false;
    }

    return this.resume();
  }

  public pause(): boolean {
    if (!this.isPlaying) return false;
    this.clearSynthTimer(true);
    this.isPlaying = false;
    if (this.mood === 'custom' && this.customAudioEl) {
      this.customAudioEl.pause();
    } else if (this.ctx?.state === 'running') {
      void this.ctx.suspend();
    }
    return true;
  }

  public resume(): boolean {
    if (this.mood === 'none') return false;
    if (this.isPlaying) return true;

    this.isPlaying = true;
    if (this.mood === 'custom' && this.customAudioEl) {
      void this.customAudioEl.play().catch(() => {});
      return true;
    }

    const ctx = this.ensureContext();
    if (!ctx) {
      this.isPlaying = false;
      return false;
    }

    const continuePlayback = () => {
      if (!this.isPlaying) return;
      const delay = this.remainingBarDelayMs;
      this.remainingBarDelayMs = 0;
      if (delay > 0) this.scheduleNextBarAfter(delay);
      else this.scheduleNextBar();
    };

    if (ctx.state === 'suspended') {
      void ctx.resume().then(continuePlayback).catch(() => {
        this.isPlaying = false;
      });
    } else {
      continuePlayback();
    }
    return true;
  }

  public stop(): void {
    this.isPlaying = false;
    this.clearSynthTimer();
    if (this.customAudioEl) {
      this.customAudioEl.pause();
    }
  }

  public toggle(): boolean {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    return this.start();
  }

  private playTone(
    freq: number,
    startTime: number,
    duration: number,
    volume: number,
    type: OscillatorType,
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(
      this.mood === 'piano' ? 1500 : 2300,
      startTime,
    );

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  private scheduleTuJaaneNaBar(now: number): number {
    // Key of A Major: A -> E -> F#m -> D (8-bar romantic arrangement)
    const bars: Array<{
      bass: number;
      arp: number[];
      melody: Array<{ freq: number; beat: number; dur: number }>;
    }> = [
      {
        // Bar 1 (A): "Kaise bataye kyun tujhko chahein"
        bass: 110.0,
        arp: [220.0, 277.18, 329.63, 440.0],
        melody: [
          { freq: 554.37, beat: 0.0, dur: 0.65 },
          { freq: 493.88, beat: 0.5, dur: 0.55 },
          { freq: 440.0, beat: 1.0, dur: 0.6 },
          { freq: 493.88, beat: 1.75, dur: 0.6 },
          { freq: 554.37, beat: 2.4, dur: 0.75 },
          { freq: 493.88, beat: 3.1, dur: 0.7 },
        ],
      },
      {
        // Bar 2 (E): "Yaara bata na paaye"
        bass: 82.41,
        arp: [164.81, 246.94, 329.63, 493.88],
        melody: [
          { freq: 493.88, beat: 0.0, dur: 0.65 },
          { freq: 440.0, beat: 0.55, dur: 0.6 },
          { freq: 369.99, beat: 1.15, dur: 0.6 },
          { freq: 440.0, beat: 1.8, dur: 0.6 },
          { freq: 493.88, beat: 2.5, dur: 0.8 },
          { freq: 440.0, beat: 3.2, dur: 0.8 },
        ],
      },
      {
        // Bar 3 (F#m): "Baatein dilon ki dekho jo baaki"
        bass: 92.5,
        arp: [185.0, 220.0, 277.18, 369.99],
        melody: [
          { freq: 554.37, beat: 0.0, dur: 0.65 },
          { freq: 493.88, beat: 0.5, dur: 0.55 },
          { freq: 440.0, beat: 1.0, dur: 0.65 },
          { freq: 493.88, beat: 1.7, dur: 0.6 },
          { freq: 554.37, beat: 2.35, dur: 0.7 },
          { freq: 493.88, beat: 3.1, dur: 0.75 },
        ],
      },
      {
        // Bar 4 (D): "Aake tujhe samjhaaye"
        bass: 146.83,
        arp: [220.0, 293.66, 369.99, 440.0],
        melody: [
          { freq: 440.0, beat: 0.0, dur: 0.6 },
          { freq: 369.99, beat: 0.6, dur: 0.6 },
          { freq: 329.63, beat: 1.2, dur: 0.7 },
          { freq: 369.99, beat: 2.0, dur: 0.65 },
          { freq: 440.0, beat: 2.65, dur: 0.75 },
          { freq: 493.88, beat: 3.3, dur: 0.75 },
        ],
      },
      {
        // Bar 5 (A): "Tu jaane na..."
        bass: 110.0,
        arp: [220.0, 277.18, 329.63, 440.0],
        melody: [
          { freq: 554.37, beat: 0.0, dur: 0.7 },
          { freq: 659.25, beat: 0.65, dur: 0.65 },
          { freq: 587.33, beat: 1.3, dur: 0.65 },
          { freq: 554.37, beat: 1.95, dur: 0.65 },
          { freq: 493.88, beat: 2.6, dur: 1.25 },
        ],
      },
      {
        // Bar 6 (E): "Tu jaane na..."
        bass: 82.41,
        arp: [164.81, 246.94, 329.63, 493.88],
        melody: [
          { freq: 493.88, beat: 0.0, dur: 0.7 },
          { freq: 587.33, beat: 0.65, dur: 0.65 },
          { freq: 554.37, beat: 1.3, dur: 0.65 },
          { freq: 493.88, beat: 1.95, dur: 0.65 },
          { freq: 440.0, beat: 2.6, dur: 1.3 },
        ],
      },
      {
        // Bar 7 (F#m): "Milke bhi hum na mile"
        bass: 92.5,
        arp: [185.0, 220.0, 277.18, 369.99],
        melody: [
          { freq: 369.99, beat: 0.0, dur: 0.55 },
          { freq: 440.0, beat: 0.5, dur: 0.55 },
          { freq: 493.88, beat: 1.05, dur: 0.6 },
          { freq: 554.37, beat: 1.65, dur: 0.7 },
          { freq: 493.88, beat: 2.35, dur: 0.65 },
          { freq: 440.0, beat: 3.0, dur: 0.9 },
        ],
      },
      {
        // Bar 8 (D): "Tumse na jaane kyun..."
        bass: 146.83,
        arp: [220.0, 293.66, 369.99, 440.0],
        melody: [
          { freq: 369.99, beat: 0.0, dur: 0.55 },
          { freq: 440.0, beat: 0.55, dur: 0.55 },
          { freq: 493.88, beat: 1.1, dur: 0.65 },
          { freq: 554.37, beat: 1.75, dur: 0.7 },
          { freq: 493.88, beat: 2.45, dur: 0.65 },
          { freq: 440.0, beat: 3.1, dur: 1.0 },
        ],
      },
    ];

    const bar = bars[this.step % bars.length];
    const beatSec = 0.64;

    // Warm Rhodes / piano bass root
    this.playTone(bar.bass, now, beatSec * 3.8, 0.13, 'triangle');

    // Soft arpeggio accompaniment
    bar.arp.forEach((freq, idx) => {
      this.playTone(freq, now + idx * beatSec, beatSec * 1.6, 0.055, 'sine');
    });

    // Expressive Tu Jaane Na lead melody
    bar.melody.forEach((n) => {
      const start = now + n.beat * beatSec;
      this.playTone(n.freq, start, n.dur * 1.35, 0.105, 'sine');
      this.playTone(n.freq, start, n.dur * 0.95, 0.035, 'triangle');
    });

    this.step += 1;
    return beatSec * 4 * 1000;
  }

  private scheduleNextBar(): void {
    if (
      !this.isPlaying ||
      !this.ctx ||
      this.mood === 'none' ||
      (this.mood === 'custom' && this.customAudioEl)
    ) {
      return;
    }

    const now = this.ctx.currentTime + 0.05;

    if (this.mood === 'tu-jaane-na') {
      const barMs = this.scheduleTuJaaneNaBar(now);
      this.scheduleNextBarAfter(barMs);
      return;
    }

    if (this.mood === 'serenade') {
      // Soft D-major harp arpeggios: D -> A -> Bm -> G
      const harpBars = [
        [146.83, 220.0, 293.66, 369.99, 440.0, 587.33],
        [110.0, 220.0, 277.18, 329.63, 440.0, 554.37],
        [123.47, 246.94, 293.66, 369.99, 493.88, 587.33],
        [98.0, 196.0, 246.94, 293.66, 392.0, 493.88],
      ];
      const notes = harpBars[this.step % harpBars.length];
      const stepSec = 0.32;
      this.playTone(notes[0], now, 2.4, 0.12, 'triangle');
      notes.slice(1).forEach((freq, i) => {
        this.playTone(freq, now + i * stepSec, 1.4, 0.085, 'sine');
      });
      this.step += 1;
      this.scheduleNextBarAfter((notes.length - 1) * stepSec * 1000 + 280);
      return;
    }

    // Romantic Fmaj7 -> Dm9 -> Bbmaj7 -> C6 progression (Hz)
    const chords = [
      [174.61, 261.63, 329.63, 440.0, 523.25], // Fmaj7
      [146.83, 220.0, 261.63, 329.63, 440.0], // Dm9
      [116.54, 233.08, 293.66, 349.23, 440.0], // Bbmaj7
      [130.81, 261.63, 329.63, 392.0, 440.0], // C6
    ];

    const chord = chords[this.step % chords.length];
    const beatDur = this.mood === 'waltz' ? 0.56 : 0.72;

    // Warm pad bass root
    this.playTone(chord[0], now, beatDur * 3.8, 0.14, 'triangle');

    // Arpeggiated romantic melody notes
    const pattern = this.mood === 'waltz' ? [1, 2, 3, 4, 3, 2] : [1, 3, 2, 4];
    pattern.forEach((chordIdx, i) => {
      const noteFreq = chord[chordIdx] ?? chord[1];
      const noteTime = now + i * (beatDur * 0.52);
      this.playTone(
        noteFreq,
        noteTime,
        beatDur * 1.9,
        this.mood === 'waltz' ? 0.09 : 0.11,
        this.mood === 'waltz' ? 'sine' : 'triangle',
      );
      if (this.mood === 'waltz' && i % 2 === 0) {
        this.playTone(noteFreq * 2, noteTime, beatDur * 0.9, 0.025, 'sine');
      }
    });

    this.step += 1;
    const barMs = beatDur * pattern.length * 0.52 * 1000;
    this.scheduleNextBarAfter(barMs);
  }

  public playHeartChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + 0.01;
    const sparkleNotes = [523.25, 659.25, 783.99, 1046.5];
    sparkleNotes.forEach((freq, idx) => {
      this.playTone(freq, now + idx * 0.055, 0.85, 0.08, 'sine');
    });
  }
}

export const romanticAudio = new RomanticAudioEngine();
