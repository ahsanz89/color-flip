/** Weather and the outfit that suits it share a number: 0 rain, 1 sun, 2 snow, 3 wind. */
export type Weather = 0 | 1 | 2 | 3;
export type Mode = 'walk' | 'tutorial' | 'demo';
export type Phase = 'ready' | 'playing' | 'paused' | 'over' | 'done';
export type GameEvent =
  | 'change' | 'spawn' | 'clear' | 'rainbow' | 'justInTime' | 'streak' | 'oops' | 'refill' | 'place' | 'reveal' | 'wait' | 'over' | 'done';

export interface Curtain {
  id: number;
  /** Position in the walk, from 0. */
  n: number;
  /** Which reusable view draws it. */
  slot: number;
  /** Left edge, in world units from the left of the screen. */
  x: number;
  main: Weather;
  /** Second weather for a mixed curtain (either outfit works), or -1. */
  alt: number;
  /** Hidden by mist until it gets close. The forecast always shows it. */
  fog: boolean;
  revealed: boolean;
  /** Seconds between reaching the curtain before and reaching this one. */
  gap: number;
  /** Most taps this curtain can ask for, whatever was worn in the one before. */
  taps: number;
  entered: boolean;
  /** 0 not yet, 1 dressed for it, 2 mixed up. */
  result: 0 | 1 | 2;
}

export interface GameState {
  phase: Phase; mode: Mode; easy: boolean;
  /** Weather a daily walk has more of, or -1. */
  theme: number;
  time: number; carry: number; speed: number; viewWidth: number; distance: number;
  outfit: Weather;
  /** Seconds since the last change of outfit. */
  sinceChange: number;
  /** Seconds since the first tap was ignored after a mix-up. */
  lock: number;
  curtains: Curtain[];
  score: number; buttons: number; cocoa: number; streak: number; bestStreak: number;
  passed: number; cleared: number; rainbows: number; justInTimes: number; revivesUsed: number;
  /** Outfit worn cleanly through the last curtain, or -1. Rain then sun makes a rainbow. */
  lastWorn: number;
  /** Tutorial only: the duckling is waiting to be dressed. */
  waiting: boolean;
  spawned: number; rng: number;
  phrase: number; step: number;
  sinceTap: number;
}
