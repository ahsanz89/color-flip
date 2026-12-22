import {
  BUTTONS, LESSONS, PHRASES, POINTS, PROMISE, RAIN, SLOTS, STEP, SUN, WORLD, pace, speedFor, tapsBetween, tapsFor,
} from './config';
import { nextSeed, seedToFloat } from './rng';
import type { Curtain, GameEvent, GameState, Mode, Weather } from './types';

/*
 * Pure game rules: no React, no timers, no randomness outside the seed. Functions change the state
 * object in place and are worklets, so they run on the UI thread in the app and as plain functions
 * in tests. Every helper must appear above the functions that call it.
 *
 * What counts is the outfit worn on stepping into a curtain, or up to `grace` seconds after.
 * From then on the player is free to change for the next one.
 */

function random(s: GameState): number {
  'worklet';
  s.rng = nextSeed(s.rng);
  return seedToFloat(s.rng);
}

export function multiplier(s: GameState): number {
  'worklet';
  return Math.min(WORLD.maxMultiplier, 1 + Math.floor(s.streak / WORLD.streakPerMultiplier));
}

export function suits(c: Curtain, outfit: number): boolean {
  'worklet';
  return outfit === c.main || outfit === c.alt;
}

/** The nearest curtain still to be walked through. */
export function nextCurtain(s: GameState): Curtain | undefined {
  'worklet';
  for (const c of s.curtains) if (c.result === 0) return c;
  return undefined;
}

/** Seconds until the duckling steps into a curtain at the present speed. */
export function secondsTo(s: GameState, c: Curtain): number {
  'worklet';
  return (c.x - WORLD.front) / s.speed;
}

/** Seconds the game promises between two curtains when this many taps may be needed. */
export function promised(taps: number, easy: boolean): number {
  'worklet';
  return easy ? PROMISE.easyReact + PROMISE.easyTap * taps : PROMISE.react + PROMISE.tap * taps;
}

/** Works out the next curtain from the current pattern, choosing a new pattern when one ends. */
function choose(s: GameState, before: Curtain | undefined): { main: Weather; alt: number; fog: boolean; gap: number } {
  'worklet';
  const n = s.spawned;
  if (s.mode === 'tutorial') return { main: LESSONS[n][0], alt: LESSONS[n][1], fog: false, gap: 1 };
  if (s.step >= PHRASES[s.phrase].steps.length) {
    let options = 0;
    for (const p of PHRASES) if (n >= p.from && (p.easy || !s.easy)) options++;
    let pick = Math.floor(random(s) * options);
    for (let i = 0; i < PHRASES.length; i++) {
      if (n < PHRASES[i].from || (!PHRASES[i].easy && s.easy)) continue;
      if (pick-- === 0) { s.phrase = i; break; }
    }
    s.step = 0;
  }
  const from = before ? before.main : s.outfit;
  const [taps, length, kind] = PHRASES[s.phrase].steps[s.step];
  let main = (taps < 0 ? RAIN : (from + taps) % 4) as Weather;
  // A daily walk leans towards its own weather at the start of each pattern.
  if (s.theme >= 0 && s.step === 0 && taps >= 0 && random(s) < 0.6) main = s.theme as Weather;
  s.step += 1;
  let alt = -1;
  if (kind === 1 || kind === 3) alt = (main + 1 + Math.floor(random(s) * 3)) % 4;
  // "Rain or sun" followed by sun would make the choice pointless, so offer something else.
  if (kind === 3 && alt === SUN) alt = SUN + 1 + Math.floor(random(s) * 2);
  return { main, alt, fog: kind === 2, gap: length };
}

function spawn(s: GameState): void {
  'worklet';
  const before = s.curtains.length > 0 ? s.curtains[s.curtains.length - 1] : undefined;
  const next = choose(s, before);
  const n = s.spawned;
  let taps: number;
  if (!before) taps = tapsFor(s.outfit, next.main, next.alt);
  else {
    taps = tapsFor(before.main, next.main, next.alt);
    if (before.alt >= 0) taps = Math.max(taps, tapsFor(before.alt, next.main, next.alt));
  }
  const gap = before ? Math.max(next.gap * pace(n, s.easy), promised(taps, s.easy)) : 3;
  const speed = speedFor(n, s.easy);
  let slot = 0;
  while (s.curtains.some((c) => c.slot === slot)) slot++;
  s.curtains.push({
    id: n + 1, n, slot: slot % SLOTS, x: (before ? before.x : WORLD.front) + gap * speed,
    main: next.main, alt: next.alt, fog: next.fog, revealed: !next.fog, gap, taps, entered: false, result: 0,
  });
  s.spawned += 1;
}

function fill(s: GameState, events: GameEvent[]): void {
  'worklet';
  const last = s.mode === 'tutorial' ? LESSONS.length : s.mode === 'walk' && s.easy ? WORLD.easyLength : Infinity;
  let waiting = 0;
  for (const c of s.curtains) if (c.result === 0) waiting++;
  while (waiting < WORLD.ahead && s.spawned < last) {
    spawn(s);
    waiting++;
    events.push('spawn');
  }
}

export function createGame(o: { seed: number; mode?: Mode; easy?: boolean; theme?: number; viewWidth?: number }): GameState {
  'worklet';
  const mode = o.mode ?? 'walk';
  const easy = mode === 'walk' ? (o.easy ?? false) : true;
  const s: GameState = {
    phase: mode === 'demo' ? 'playing' : 'ready', mode, easy, theme: o.theme ?? -1,
    time: 0, carry: 0, speed: speedFor(0, easy), viewWidth: o.viewWidth ?? 360, distance: 0,
    outfit: 3, sinceChange: 9, lock: 0, curtains: [], score: 0, buttons: 0, cocoa: WORLD.fullCocoa, streak: 0, bestStreak: 0,
    passed: 0, cleared: 0, rainbows: 0, justInTimes: 0, revivesUsed: 0, lastWorn: -1, waiting: false,
    spawned: 0, rng: o.seed >>> 0, phrase: 0, step: 0, sinceTap: 9,
  };
  if (mode === 'walk') s.outfit = Math.floor(random(s) * 4) as Weather;
  fill(s, []);
  return s;
}

/** One tap: the next outfit along the pegs. Returns true if it changed. The first tap only starts the walk. */
export function tap(s: GameState): boolean {
  'worklet';
  if (s.phase === 'ready') {
    s.phase = 'playing';
    return false;
  }
  if (s.phase !== 'playing' || s.lock > 0) return false;
  s.outfit = ((s.outfit + 1) % 4) as Weather;
  s.sinceChange = 0;
  s.sinceTap = 0;
  return true;
}
export function pause(s: GameState): void {
  'worklet';
  if (s.phase === 'playing') s.phase = 'paused';
}
export function resume(s: GameState): void {
  'worklet';
  if (s.phase !== 'paused') return;
  s.phase = 'playing';
  s.carry = 0;
}
/** One second chance per walk: two cups of cocoa, waiting until the player is ready. */
export function revive(s: GameState): boolean {
  'worklet';
  if (s.phase !== 'over' || s.revivesUsed >= 1) return false;
  s.revivesUsed += 1;
  s.cocoa = 2;
  s.phase = 'paused';
  return true;
}

function finishCurtain(s: GameState, events: GameEvent[]): void {
  'worklet';
  s.passed += 1;
  const last = s.mode === 'tutorial' ? LESSONS.length : s.mode === 'walk' && s.easy ? WORLD.easyLength : Infinity;
  if (s.passed >= last) {
    s.phase = 'done';
    events.push('done');
    return;
  }
  if (s.mode !== 'tutorial' && s.passed % WORLD.curtainsPerPlace === 0) events.push('place');
  fill(s, events);
}

function clear(s: GameState, c: Curtain, events: GameEvent[]): void {
  'worklet';
  c.result = 1;
  const before = multiplier(s);
  s.cleared += 1;
  s.streak += 1;
  s.bestStreak = Math.max(s.bestStreak, s.streak);
  const m = multiplier(s);
  s.score += POINTS.clear * m;
  s.buttons += BUTTONS.clear;
  events.push('clear');
  if (s.sinceChange <= WORLD.justInTime) {
    s.justInTimes += 1;
    s.score += POINTS.justInTime * m;
    events.push('justInTime');
  }
  if (s.lastWorn === RAIN && s.outfit === SUN) {
    s.rainbows += 1;
    s.score += POINTS.rainbow * m;
    s.buttons += BUTTONS.rainbow;
    events.push('rainbow');
  }
  s.lastWorn = s.outfit;
  if (m > before) events.push('streak');
  if (s.streak % WORLD.streakPerRefill === 0 && s.cocoa < WORLD.fullCocoa) {
    s.cocoa += 1;
    events.push('refill');
  }
  finishCurtain(s, events);
}

function mixUp(s: GameState, c: Curtain, events: GameEvent[]): void {
  'worklet';
  c.result = 2;
  s.streak = 0;
  s.lastWorn = -1;
  s.cocoa = Math.max(s.easy ? 1 : 0, s.cocoa - 1);
  // The duckling grabs the right outfit itself, so the next curtain is always within reach.
  s.outfit = c.main;
  s.sinceChange = 9;
  s.lock = WORLD.lock;
  events.push('oops');
  if (s.cocoa === 0) {
    s.phase = 'over';
    s.passed += 1;
    fill(s, events);
    events.push('over');
    return;
  }
  finishCurtain(s, events);
}

/** Dresses the duckling by itself on the home screen. */
function autopilot(s: GameState, events: GameEvent[]): void {
  'worklet';
  const c = nextCurtain(s);
  if (!c || c.entered || s.sinceTap < 0.24 || secondsTo(s, c) > 1.5) return;
  let want: number = c.main;
  if (c.alt >= 0 && c.main !== RAIN && tapsBetween(s.outfit, c.alt) < tapsBetween(s.outfit, c.main)) want = c.alt;
  if (s.outfit !== want && tap(s)) events.push('change');
}

function tick(s: GameState, events: GameEvent[]): void {
  'worklet';
  s.time += STEP;
  s.sinceChange += STEP;
  s.sinceTap += STEP;
  s.lock = Math.max(0, s.lock - STEP);
  if (s.mode === 'demo') autopilot(s, events);

  if (s.mode === 'tutorial') {
    const c = nextCurtain(s);
    const wait = !!c && !c.entered && c.x - WORLD.front < 34 && !suits(c, s.outfit);
    if (wait && !s.waiting) events.push('wait');
    s.waiting = wait;
    if (wait) return;
  }

  const dx = s.speed * STEP;
  s.distance += dx;
  for (const c of s.curtains) c.x -= dx;

  const c = nextCurtain(s);
  if (c) {
    if (!c.entered && c.x <= WORLD.front) {
      c.entered = true;
      s.speed = speedFor(c.n + 1, s.easy);
    }
    if (c.entered) {
      if (suits(c, s.outfit)) clear(s, c, events);
      else if (WORLD.front - c.x > WORLD.grace * s.speed) mixUp(s, c, events);
      if (s.phase !== 'playing') return;
    }
  }
  for (const f of s.curtains) {
    if (!f.revealed && secondsTo(s, f) <= PROMISE.fogReact + PROMISE.tap * f.taps) {
      f.revealed = true;
      events.push('reveal');
    }
  }
  while (s.curtains.length > 0 && s.curtains[0].result !== 0 && s.curtains[0].x < -WORLD.curtainWidth - 30) s.curtains.shift();
}

/** Advances by a frame's worth of real time in fixed steps and returns what happened. */
export function advance(s: GameState, dt: number): GameEvent[] {
  'worklet';
  const events: GameEvent[] = [];
  if (s.phase !== 'playing') return events;
  s.carry += Math.min(dt, 0.1); // a long hitch slows the game down rather than skipping ahead
  while (s.carry >= STEP && s.phase === 'playing') {
    s.carry -= STEP;
    tick(s, events);
  }
  return events;
}
