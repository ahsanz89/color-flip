import { create, step, tap, makeRow, colorAt, rowSpacing, dailySeed, pause, resume } from '../src/engine/game';
import { W, MIN_DWELL } from '../src/engine/config';

const placeRowAtOrb = (s: ReturnType<typeof create>, colorUnderOrb: number) => {
  s.rows = []; s.pickups = []; s.cursor = 1e9;
  const r = makeRow(s, W.orbY + 5); r.shift = 0; r.offset = 0; r.pattern = [0, 1, 2, 3]; // x=180 -> segment 2
  s.rows.push(r); s.colorIdx = colorUnderOrb; s.phase = 'playing'; return r;
};

describe('determinism', () => {
  it('same seed -> same rows; different seed differs', () => {
    expect(create(5).rows).toEqual(create(5).rows);
    expect(create(5).rows).not.toEqual(create(6).rows);
  });
  it('daily seed stable per date', () => { expect(dailySeed(new Date('2026-12-02T10:00:00Z'))).toBe(20261202); });
});

describe('colour rules', () => {
  it('colorAt maps x to segment with wraparound', () => {
    const s = create(1); const r = makeRow(s, 0); r.offset = 0; r.pattern = [3, 2, 1, 0];
    expect(colorAt(r, 10)).toBe(3); expect(colorAt(r, 100)).toBe(2); expect(colorAt(r, 359)).toBe(0);
    r.offset = 90; expect(colorAt(r, 100)).toBe(3);
  });
  it('matching colour passes, mismatch dies', () => {
    let s = create(1); placeRowAtOrb(s, 2);
    expect(step(s, 1 / 60).died).toBeUndefined(); expect(s.phase).toBe('playing');
    s = create(1); placeRowAtOrb(s, 0);
    expect(step(s, 1 / 60).died).toBe(true); expect(s.phase).toBe('over');
  });
  it('tap cycles through all four colours and wraps', () => {
    const s = create(1); tap(s); const seen = new Set([s.colorIdx]);
    for (let i = 0; i < 3; i++) { tap(s); seen.add(s.colorIdx); }
    expect(seen.size).toBe(4); tap(s); expect(s.colorIdx).toBe(1);
  });
});

describe('fairness', () => {
  it('each row has all four colours so a valid colour always exists', () => {
    const s = create(3); for (let i = 0; i < 300; i++) expect([...makeRow(s, 0).pattern].sort()).toEqual([0, 1, 2, 3]);
  });
  it('row spacing leaves >= 1.15s at every speed', () => {
    for (let v = W.startScroll; v <= W.maxScroll; v += 10) expect((rowSpacing(v) - W.rowH) / v).toBeGreaterThanOrEqual(W.minGapTime - 1e-9);
  });
  it('segment dwell time is long enough to react', () => { expect(MIN_DWELL).toBeGreaterThan(1.2); });
  it('row shift never exceeds max', () => {
    const s = create(9); s.scroll = W.maxScroll;
    for (let i = 0; i < 300; i++) expect(Math.abs(makeRow(s, 0).shift)).toBeLessThanOrEqual(W.maxShift);
  });
  it('a bot that taps to the needed colour survives 120s', () => {
    const s = create(11); tap(s);
    for (let t = 0; t < 120 * 60 && s.phase === 'playing'; t++) {
      const next = s.rows.find((r) => !r.passed);
      if (next && next.y - W.orbY < 220) { const need = colorAt(next, W.width / 2); while (s.colorIdx !== need) tap(s); }
      step(s, 1 / 60);
    }
    expect(s.phase).toBe('playing'); expect(s.rowsPassed).toBeGreaterThan(30);
  });
});

describe('lock', () => {
  it('rows stop sliding near the orb so colour at contact is fixed', () => {
    const s = create(4); s.phase = 'playing'; s.rows = []; s.pickups = []; s.cursor = 1e9;
    const r = makeRow(s, W.orbY + W.lockDistance - 5); r.shift = 60; r.offset = 10; s.rows.push(r);
    step(s, 0.02); expect(r.offset).toBe(10);
  });
  it('player always has >= 0.45s between lock and contact at max speed', () => { expect(W.lockDistance / W.maxScroll).toBeGreaterThan(0.45); });
});

describe('scoring and lifecycle', () => {
  it('passing a row adds combo-based score (cap 10)', () => {
    const s = create(2); s.phase = 'playing'; s.combo = 20; s.rows = []; s.cursor = 1e9;
    const r = makeRow(s, W.orbY - W.orbR + W.rowH + 0.1); r.shift = 0; s.rows.push(r); s.colorIdx = colorAt(r, 180);
    step(s, 0.01); expect(s.rowsPassed).toBe(1); expect(s.score).toBe(10);
  });
  it('pause freezes state', () => {
    const s = create(2); tap(s); step(s, 0.1); pause(s); const snap = JSON.stringify(s); step(s, 1); expect(JSON.stringify(s)).toBe(snap);
    resume(s); expect(s.phase).toBe('playing');
  });
  it('large dt is clamped', () => { const s = create(2); tap(s); const y = s.rows[0].y; step(s, 10); expect(y - s.rows[0].y).toBeLessThan(10); });
  it('pickup advances colour', () => {
    const s = create(2); s.phase = 'playing'; s.rows = []; s.cursor = 1e9; s.pickups = [{ id: 99, y: W.orbY, taken: false }]; s.colorIdx = 3;
    expect(step(s, 0.001).pickup).toBe(true); expect(s.colorIdx).toBe(0);
  });
});

import { applyRun, buySkin } from '../src/engine/meta';
import { DEFAULT_PROGRESS } from '../src/storage/storage';
describe('meta', () => {
  it('records best, coins and mission progress', () => {
    const p = applyRun(DEFAULT_PROGRESS, { score: 120, rows: 30, daily: false });
    expect(p.best).toBe(120); expect(p.coins).toBe(10); expect(p.missions.rows25).toBe(25);
  });
  it('daily runs do not overwrite the endless best but track the day', () => {
    const p: any = applyRun(DEFAULT_PROGRESS, { score: 50, rows: 5, daily: true, dailyKey: 20261202 });
    expect(p.best).toBe(0); expect(p.dailyBest[20261202]).toBe(50); expect(p.missions.daily).toBe(1);
  });
  it('skins need coins', () => { expect(buySkin(DEFAULT_PROGRESS, 1)).toBeNull(); expect(buySkin({ ...DEFAULT_PROGRESS, coins: 50 }, 1)!.coins).toBe(10); });
});
