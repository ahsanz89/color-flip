import { createRng } from './rng';
import { W } from './config';

export interface Row { id: number; y: number; offset: number; shift: number; pattern: number[]; passed: boolean }
export interface Pickup { id: number; y: number; taken: boolean }
export interface State {
  phase: 'ready' | 'playing' | 'paused' | 'over';
  time: number; scroll: number; colorIdx: number;
  rows: Row[]; pickups: Pickup[];
  score: number; combo: number; rowsPassed: number; taps: number;
  nextId: number; cursor: number; seed: number; calls: number;
}
export interface Ev { passed?: boolean; pickup?: boolean; died?: boolean }

const rnd = (s: State) => createRng(s.seed + s.calls++ * 7919)();

/** Seed for the daily challenge: same for everyone on a given UTC date. */
export const dailySeed = (d: Date) => d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();

export function create(seed: number): State {
  const s: State = { phase: 'ready', time: 0, scroll: W.startScroll, colorIdx: 0, rows: [], pickups: [], score: 0, combo: 0,
    rowsPassed: 0, taps: 0, nextId: 1, cursor: 520, seed, calls: 0 };
  fill(s); return s;
}

export function makeRow(s: State, y: number): Row {
  const pattern = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [pattern[i], pattern[j]] = [pattern[j], pattern[i]]; }
  const diff = Math.min(1, (s.scroll - W.startScroll) / (W.maxScroll - W.startScroll));
  const speed = (20 + diff * (W.maxShift - 20)) * (0.6 + 0.4 * rnd(s));
  const dir = rnd(s) < 0.5 ? -1 : 1;
  return { id: s.nextId++, y, offset: Math.floor(rnd(s) * 360), shift: dir * speed, pattern, passed: false };
}

/** Spacing keeps >= minGapTime between rows at the current scroll speed. */
export const rowSpacing = (scroll: number) => Math.max(260, scroll * W.minGapTime + W.rowH);

function fill(s: State) {
  while (s.cursor < W.orbY + 1400) {
    s.rows.push(makeRow(s, s.cursor));
    const sp = rowSpacing(s.scroll);
    if (rnd(s) < 0.35) s.pickups.push({ id: s.nextId++, y: s.cursor + sp / 2, taken: false });
    s.cursor += sp;
  }
}

export const colorAt = (r: Row, x: number): number => {
  const m = (((x - r.offset) % 360) + 360) % 360;
  return r.pattern[Math.floor(m / W.segW)];
};

export function tap(s: State): boolean {
  if (s.phase === 'ready') s.phase = 'playing';
  if (s.phase !== 'playing') return false;
  s.colorIdx = (s.colorIdx + 1) % 4; s.taps++; return true;
}
export const pause = (s: State) => { if (s.phase === 'playing') s.phase = 'paused'; };
export const resume = (s: State) => { if (s.phase === 'paused') s.phase = 'playing'; };

export function overlaps(r: Row) {
  const f = W.hitForgiveness;
  return r.y - W.rowH < W.orbY + W.orbR - f && r.y > W.orbY - W.orbR + f;
}

export function step(s: State, dt: number): Ev {
  const ev: Ev = {};
  if (s.phase !== 'playing') return ev;
  dt = Math.min(dt, 1 / 30); s.time += dt;
  s.scroll = Math.min(W.maxScroll, s.scroll + W.scrollPerSec * dt);
  const dy = s.scroll * dt;
  for (const r of s.rows) { r.y -= dy; if (r.y - W.orbY > W.lockDistance) r.offset = (r.offset + r.shift * dt + 360) % 360; }
  for (const p of s.pickups) p.y -= dy;
  s.cursor -= dy;
  s.rows = s.rows.filter((r) => r.y > -W.rowH - 20);
  s.pickups = s.pickups.filter((p) => p.y > -20 && !p.taken);
  fill(s);
  const cx = W.width / 2;
  for (const r of s.rows) {
    if (overlaps(r) && colorAt(r, cx) !== s.colorIdx) { s.phase = 'over'; s.combo = 0; ev.died = true; return ev; }
    if (!r.passed && r.y - W.rowH < W.orbY - W.orbR) {
      r.passed = true; s.rowsPassed++; s.combo++; s.score += Math.min(s.combo, 10); ev.passed = true;
    }
  }
  for (const p of s.pickups) {
    if (!p.taken && Math.abs(p.y - W.orbY) < W.orbR + 10) { p.taken = true; s.colorIdx = (s.colorIdx + 1) % 4; s.score += 2; ev.pickup = true; }
  }
  return ev;
}
