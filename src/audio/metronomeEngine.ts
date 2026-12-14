import { guitarEngine } from './guitarEngine';
import type { GuitarMode } from '../types';

export interface MetronomeConfig {
  bpm: number;
  beatsPerBar: number; // 2, 3, 4
  subdivision: 1 | 2 | 4; // 1 = quarter, 2 = eighth, 4 = sixteenth
  accentFirstBeat: boolean;
  muted?: boolean;
}

export interface StepScheduleCallbackPayload {
  stepIndex: number; // 0 .. (beatsPerBar * subdivision - 1)
  beatIndex: number; // 0 .. (beatsPerBar - 1)
  isDownbeat: boolean;
  isMainBeat: boolean;
  scheduledTime: number;
}

/**
 * Drift-free Web Audio Lookahead Scheduler (Chris Wilson pattern).
 * Schedules clicks & guitar strums 100ms ahead on AudioContext hardware clock.
 */
export class PrecisionMetronomeEngine {
  private timerId: number | null = null;
  private isRunning = false;
  private nextNoteTime = 0;
  private currentStep = 0;
  private config: MetronomeConfig = {
    bpm: 80,
    beatsPerBar: 4,
    subdivision: 1,
    accentFirstBeat: true,
  };
  private onStepCallback: ((payload: StepScheduleCallbackPayload) => void) | null = null;
  private readonly lookaheadMs = 25;
  private readonly scheduleAheadSec = 0.1;

  public updateConfig(partial: Partial<MetronomeConfig>) {
    this.config = { ...this.config, ...partial };
  }

  public getRunning(): boolean {
    return this.isRunning;
  }

  public async start(
    config: MetronomeConfig,
    onStep?: (payload: StepScheduleCallbackPayload) => void
  ): Promise<void> {
    this.stop();
    const ctx = await guitarEngine.ensureReady();
    this.config = { ...config };
    this.onStepCallback = onStep ?? null;
    this.currentStep = 0;
    this.nextNoteTime = ctx.currentTime + 0.05;
    this.isRunning = true;

    this.scheduler();
    this.timerId = window.setInterval(() => this.scheduler(), this.lookaheadMs);
  }

  public stop() {
    this.isRunning = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private scheduler() {
    const ctx = guitarEngine.getContext();
    if (!ctx || !this.isRunning) return;

    while (this.nextNoteTime < ctx.currentTime + this.scheduleAheadSec) {
      const totalSteps = this.config.beatsPerBar * this.config.subdivision;
      const stepIndex = this.currentStep % totalSteps;
      const beatIndex = Math.floor(stepIndex / this.config.subdivision);
      const isMainBeat = stepIndex % this.config.subdivision === 0;
      const isDownbeat = stepIndex === 0;

      if (!this.config.muted) {
        this.scheduleClick(ctx, this.nextNoteTime, isDownbeat, isMainBeat);
      }

      const payload: StepScheduleCallbackPayload = {
        stepIndex,
        beatIndex,
        isDownbeat,
        isMainBeat,
        scheduledTime: this.nextNoteTime,
      };

      // Sync visual callback closely to actual audio time
      const delayMs = Math.max(0, (this.nextNoteTime - ctx.currentTime) * 1000);
      const cb = this.onStepCallback;
      if (cb) {
        window.setTimeout(() => {
          if (this.isRunning) cb(payload);
        }, delayMs);
      }

      const secondsPerBeat = 60 / Math.max(30, Math.min(240, this.config.bpm));
      this.nextNoteTime += secondsPerBeat / this.config.subdivision;
      this.currentStep = (this.currentStep + 1) % totalSteps;
    }
  }

  private scheduleClick(ctx: AudioContext, time: number, isDownbeat: boolean, isMainBeat: boolean) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const freq = isDownbeat && this.config.accentFirstBeat
      ? 1320
      : isMainBeat
        ? 880
        : 620;
    const vol = isDownbeat && this.config.accentFirstBeat
      ? 0.45
      : isMainBeat
        ? 0.28
        : 0.14;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.65, time + 0.032);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol * guitarEngine.getVolume(), time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.042);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(time);
    osc.stop(time + 0.048);
  }

  /** Helper to schedule a guitar strum or arpeggio event at the exact audio time. */
  public static triggerGuitarAction(
    symbol: string,
    chordMidis: number[],
    scheduledTime: number,
    mode: GuitarMode = 'acoustic',
    stringNum?: number
  ) {
    if (symbol === '↓') {
      void guitarEngine.strumNotes(chordMidis, {
        mode,
        direction: 'down',
        spreadMs: 18,
        velocity: 0.72,
        startTime: scheduledTime,
      });
    } else if (symbol === '↑') {
      void guitarEngine.strumNotes(chordMidis.slice(-4), {
        mode,
        direction: 'up',
        spreadMs: 16,
        velocity: 0.62,
        startTime: scheduledTime,
      });
    } else if (symbol === '×') {
      void guitarEngine.playMuteChuck(scheduledTime, 0.55);
    } else if (stringNum !== undefined) {
      // Pick specific string from chordMidis (ordered 6->1 by default or mapped)
      const idx = Math.max(0, Math.min(chordMidis.length - 1, chordMidis.length - stringNum));
      const midi = chordMidis[idx];
      if (midi !== undefined) {
        void guitarEngine.playNote(midi, { mode, velocity: 0.78, startTime: scheduledTime, duration: 1.5 });
      }
    }
  }
}

export const metronomeEngine = new PrecisionMetronomeEngine();
