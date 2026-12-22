import type { Weather } from './types';

export const STEP = 1 / 120;
export const RAIN = 0, SUN = 1, SNOW = 2, WIND = 3;
export const WEATHER_NAMES = ['Rain', 'Sun', 'Snow', 'Wind'] as const;
export const OUTFIT_NAMES = ['Umbrella', 'Sun hat', 'Scarf', 'Kite'] as const;
export const SLOTS = 10;

/** Distances are in world units; the game view shows at least 360 of them across. */
export const WORLD = {
  duckX: 84,
  /** A curtain is reached when its left edge gets here (the duckling's beak). */
  front: 112,
  curtainWidth: 76,
  spacing: 200,
  /** Curtains always queued ahead, so the forecast is never empty. */
  ahead: 6,
  /** A tap this soon after stepping in still counts. */
  grace: 0.15,
  /** Taps are ignored this long after a mix-up, when the duckling dresses itself. */
  lock: 0.25,
  justInTime: 0.35,
  fullCocoa: 3,
  streakPerMultiplier: 6,
  maxMultiplier: 5,
  streakPerRefill: 12,
  curtainsPerPlace: 20,
  easyLength: 60,
};
export const POINTS = { clear: 10, justInTime: 10, rainbow: 50 };
export const BUTTONS = { clear: 1, rainbow: 5 };
export const PLACES = ['Clover meadow', 'Sandy bay', 'Pumpkin lane', 'Lavender hill', 'Moonlit lake'] as const;

/** Time a player is promised: to notice, plus this much for every tap needed. */
export const PROMISE = { react: 0.5, tap: 0.17, easyReact: 1, easyTap: 0.3, fogReact: 0.8 };

/** Seconds per ordinary curtain. Gets shorter all the way, but never below the floor. */
export function pace(n: number, easy: boolean): number {
  'worklet';
  return easy ? 2.2 + 0.8 * Math.exp(-n / 40) : 1 + 1.4 * Math.exp(-n / 60);
}
export function speedFor(n: number, easy: boolean): number {
  'worklet';
  return WORLD.spacing / pace(n, easy);
}

/** Taps to get from one outfit to another; the pegs go round in one direction. */
export function tapsBetween(from: number, to: number): number {
  'worklet';
  return (to - from + 4) % 4;
}

/** Fewest taps that satisfy a curtain from a known outfit. */
export function tapsFor(from: number, main: number, alt: number): number {
  'worklet';
  const a = tapsBetween(from, main);
  return alt < 0 ? a : Math.min(a, tapsBetween(from, alt));
}

/**
 * Patterns of weather. Each step is [taps from the weather before, length of the gap, kind].
 * Kind 1 is a mixed curtain, 2 is mist, 3 is "rain or something else, then sun": a rainbow chance.
 */
export interface Phrase { name: string; from: number; easy: boolean; steps: [number, number, number][] }
export const PHRASES: Phrase[] = [
  { name: 'Gentle stroll', from: 0, easy: true, steps: [[1, 1, 0], [0, 1, 0], [1, 1, 0], [1, 1, 0]] },
  { name: 'Round the pegs', from: 0, easy: true, steps: [[1, 1, 0], [1, 1, 0], [1, 1, 0], [1, 1, 0]] },
  { name: 'Two by two', from: 5, easy: true, steps: [[2, 1.1, 0], [0, 0.7, 0], [1, 1.1, 0], [0, 0.7, 0]] },
  { name: 'Rainbow chance', from: 8, easy: true, steps: [[-1, 1.1, 3], [1, 1, 0], [1, 1, 0]] },
  { name: 'There and back', from: 10, easy: true, steps: [[2, 1.15, 0], [2, 1.1, 0], [2, 1.1, 0]] },
  { name: 'Either or', from: 14, easy: true, steps: [[2, 1.1, 1], [1, 1.05, 0], [2, 1.1, 1]] },
  { name: 'Quick change', from: 20, easy: false, steps: [[1, 1.1, 0], [1, 0.75, 0], [1, 0.75, 0], [0, 0.7, 0]] },
  { name: 'Long way round', from: 24, easy: false, steps: [[3, 1.2, 0], [1, 0.9, 0], [3, 1.2, 0]] },
  { name: 'Morning mist', from: 28, easy: false, steps: [[1, 1.15, 2], [2, 1.2, 2], [1, 1.15, 2]] },
  { name: 'Misty rainbow', from: 45, easy: false, steps: [[-1, 1.1, 3], [1, 1.1, 2], [3, 1.2, 0], [1, 0.8, 0]] },
];

/** The five curtains of the tutorial. */
export const LESSONS: [Weather, number][] = [[0, -1], [1, -1], [3, -1], [2, 0], [1, -1]];
