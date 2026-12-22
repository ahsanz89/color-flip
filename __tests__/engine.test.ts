import { LESSONS, PHRASES, PROMISE, RAIN, SLOTS, STEP, SUN, WORLD, tapsBetween } from '../src/engine/config';
import { advance, createGame, multiplier, nextCurtain, pause, resume, revive, secondsTo, tap } from '../src/engine/game';
import type { Curtain, GameEvent, GameState, Weather } from '../src/engine/types';

const TICK = STEP * 1.0001;
const run = (s: GameState, secs: number) => {
  const out: GameEvent[] = [];
  for (let i = 0; i < Math.round(secs * 60); i++) out.push(...advance(s, 1 / 60));
  return out;
};
const curtain = (over: Partial<Curtain> = {}): Curtain => ({
  id: 1, n: 0, slot: 0, x: WORLD.front + 20, main: 0, alt: -1, fog: false, revealed: true, gap: 2, taps: 0, entered: false, result: 0, ...over,
});
/** A walk holding only the given curtains. */
const only = (curtains: Curtain[], over: Partial<GameState> = {}) =>
  Object.assign(createGame({ seed: 1 }), { curtains, spawned: 1e9, phase: 'playing', mode: 'demo', sinceTap: -1e9 }, over) as GameState;

/**
 * Plays like a person who looks only at the world, never at the forecast: a curtain can be read
 * once its symbol is on screen, out of the mist, and the one before is finished with. Then the
 * player needs time to react, and time between taps, both varying at random.
 */
function human(o: { seed: number; easy?: boolean; curtains: number; react: number; reactVary: number; tap: number; tapVary: number; view?: number; theme?: number; forecast?: boolean }) {
  const view = o.view ?? 360;
  const s = createGame({ seed: o.seed, easy: o.easy, viewWidth: view, theme: o.theme });
  let r = (o.seed * 7919 + 13) >>> 0;
  const vary = (by: number) => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return ((r / 4294967296) * 2 - 1) * by; };
  let reading = -1, at = 0, taps = 0, oops = 0;
  const events: GameEvent[] = [];
  tap(s);
  while (s.phase === 'playing' && s.passed < o.curtains) {
    const c = nextCurtain(s);
    if (c && c.id !== reading && (o.forecast || (c.revealed && c.x + WORLD.curtainWidth / 2 < view))) {
      reading = c.id;
      at = s.time + o.react + vary(o.reactVary);
      taps = Math.min(tapsBetween(s.outfit, c.main), c.alt < 0 ? 9 : tapsBetween(s.outfit, c.alt));
    }
    if (taps > 0 && s.time >= at) { tap(s); taps--; at = s.time + o.tap + vary(o.tapVary); }
    const e = advance(s, TICK);
    oops += e.filter((q) => q === 'oops').length;
    events.push(...e);
  }
  return { s, oops, events };
}

describe('fairness', () => {
  /** Rebuilds the promise from positions alone, so it does not trust the generator's own numbers. */
  it('every gap on 400 walks leaves the promised time for the worst case', () => {
    let checked = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const easy = seed % 4 === 0;
      const s = createGame({ seed, easy, theme: (seed % 5) - 1 });
      tap(s);
      let from: number[] = [s.outfit], entered = 0;
      while (s.phase === 'playing' && s.passed < (easy ? 59 : 200)) {
        const c = nextCurtain(s)!;
        const accepted = c.alt < 0 ? [c.main] : [c.main, c.alt];
        const worst = Math.max(...from.map((f) => Math.min(...accepted.map((a) => (a - f + 4) % 4))));
        const passed = s.passed;
        while (s.passed === passed && s.phase === 'playing') {
          if (c.x - WORLD.front < 3) s.outfit = c.main;
          advance(s, TICK);
        }
        const need = entered === 0 ? 1 : easy ? PROMISE.easyReact + PROMISE.easyTap * worst : PROMISE.react + PROMISE.tap * worst;
        const took = s.time - entered;
        if (took < need - 0.02) throw new Error(`seed ${seed} curtain ${passed}: ${took.toFixed(2)} s for ${worst} taps, promised ${need.toFixed(2)}`);
        entered = s.time;
        from = accepted;
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(60000);
  });
  it('a player who never looks at the forecast can walk 150 curtains without a mix-up, on every seed and screen', () => {
    for (let seed = 1; seed <= 150; seed++) {
      const { s, oops } = human({ seed, curtains: 150, react: 0.32, reactVary: 0.08, tap: 0.15, tapVary: 0.03, view: [360, 528, 717][seed % 3], theme: (seed % 5) - 1 });
      if (oops) throw new Error(`seed ${seed}: ${oops} mix-ups`);
      expect(s.passed).toBe(150);
    }
  });
  it('slower hands still get past the third place: 0.45 s to react, 0.2 s a tap', () => {
    let good = 0;
    for (let seed = 1; seed <= 100; seed++) if (human({ seed, curtains: 60, react: 0.45, reactVary: 0.12, tap: 0.2, tapVary: 0.05 }).s.passed >= 60) good++;
    expect(good).toBeGreaterThanOrEqual(98);
  });
  it('a small child on Easy (0.8 s to react, 0.27 s a tap) never mixes up', () => {
    for (let seed = 1; seed <= 100; seed++) expect(human({ seed, easy: true, curtains: 60, react: 0.8, reactVary: 0.15, tap: 0.27, tapVary: 0.02 }).oops).toBe(0);
  });
  it('mist lifts with time to react and tap, and the forecast is never empty', () => {
    let fogs = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const s = createGame({ seed }); tap(s);
      while (s.passed < 150) {
        const c = nextCurtain(s)!;
        if (s.curtains.filter((q) => q.result === 0).length < WORLD.ahead) throw new Error('forecast ran short');
        if (c.x - WORLD.front < 3) s.outfit = c.main;
        const events = advance(s, TICK);
        for (const q of s.curtains) if (events.includes('reveal') && q.fog && q.revealed && q.result === 0 && !q.entered && secondsTo(s, q) > 0.75) {
          expect(secondsTo(s, q)).toBeGreaterThan(PROMISE.fogReact + PROMISE.tap * q.taps - 0.15);
          fogs++;
        }
      }
    }
    expect(fogs).toBeGreaterThan(100);
  });
  it('after a mix-up the duckling is dressed right, so the next curtain is never out of reach', () => {
    const s = only([curtain({ main: 2 })], { outfit: 3 });
    expect(run(s, 1)).toContain('oops');
    expect(s.outfit).toBe(2);
  });
  it('every pattern gets used, and nearby curtains never share a view', () => {
    const seen = new Set<number>();
    for (let seed = 1; seed <= 40; seed++) {
      const s = createGame({ seed }); tap(s);
      while (s.passed < 120) {
        const c = nextCurtain(s)!;
        if (c.x - WORLD.front < 3) s.outfit = c.main;
        advance(s, TICK);
        seen.add(s.phrase);
        if (new Set(s.curtains.map((q) => q.slot)).size !== s.curtains.length) throw new Error('two curtains share a view');
        if (s.curtains.some((q) => q.slot >= SLOTS)) throw new Error('not enough views');
      }
    }
    expect(seen.size).toBe(PHRASES.length);
  });
});

describe('dressing', () => {
  it('each tap moves one peg along and wraps round', () => {
    const s = only([], { outfit: 0 });
    const seen = [0, 1, 2, 3].map(() => { tap(s); return s.outfit; });
    expect(seen).toEqual([1, 2, 3, 0]);
  });
  it('the first tap only starts the walk', () => {
    const s = createGame({ seed: 4 }); const before = s.outfit;
    expect(tap(s)).toBe(false);
    expect(s).toMatchObject({ phase: 'playing', outfit: before });
  });
  it.each([0, 1, 2, 3] as Weather[])('weather %i accepts its own outfit and no other', (main) => {
    for (const outfit of [0, 1, 2, 3] as Weather[]) {
      const events = run(only([curtain({ main })], { outfit }), 1);
      expect(events.includes('clear')).toBe(outfit === main);
      expect(events.includes('oops')).toBe(outfit !== main);
    }
  });
  it('a mixed curtain accepts either outfit', () => {
    for (const outfit of [0, 1, 2, 3] as Weather[]) expect(run(only([curtain({ main: 2, alt: 0 })], { outfit }), 1).includes('clear')).toBe(outfit === 0 || outfit === 2);
  });
  it('a tap just after stepping in still counts, a later one does not', () => {
    const late = (secs: number) => {
      const s = only([curtain({ main: 1, x: WORLD.front + 0.01 })], { outfit: 0 });
      const events: GameEvent[] = [];
      for (let t = 0; t < 0.5; t += STEP) { if (t >= secs && s.outfit === 0 && s.lock === 0) tap(s); events.push(...advance(s, TICK)); }
      return events;
    };
    expect(late(0.1)).toContain('clear');
    expect(late(0.2)).toContain('oops');
  });
  it('once through the edge you may already change for the next one', () => {
    const s = only([curtain({ main: 1 })], { outfit: 1 });
    while (s.cleared === 0) advance(s, TICK);
    tap(s);
    expect(run(s, 1)).not.toContain('oops');
  });
  it('a tap already on its way when a mix-up happens is ignored', () => {
    const s = only([curtain({ main: 1 })], { outfit: 0 });
    while (s.lock === 0) advance(s, TICK);
    expect(tap(s)).toBe(false);
    run(s, 0.3);
    expect(tap(s)).toBe(true);
  });
});

describe('scoring', () => {
  const pair = (a: Partial<Curtain>, b: Partial<Curtain>) => [curtain(a), curtain({ id: 2, n: 1, slot: 1, x: WORLD.front + 220, ...b })];
  const wear = (s: GameState, outfits: Weather[]) => {
    const events: GameEvent[] = [];
    for (const o of outfits) { s.outfit = o; const p = s.passed; while (s.passed === p) events.push(...advance(s, TICK)); }
    return events;
  };
  it('rain straight into sun makes a rainbow', () => {
    const s = only(pair({ main: 0 }, { main: 1 }), { outfit: 0 });
    expect(wear(s, [0, 1])).toContain('rainbow');
    expect(s).toMatchObject({ rainbows: 1, score: 10 + 10 + 50, buttons: 1 + 1 + 5 });
  });
  it('sun into rain does not, nor does rain into sun after a mix-up', () => {
    expect(wear(only(pair({ main: 1 }, { main: 0 })), [1, 0])).not.toContain('rainbow');
    expect(wear(only(pair({ main: 0 }, { main: 1 })), [3, 1])).not.toContain('rainbow');
  });
  it('on a mixed curtain only choosing the umbrella sets up the rainbow', () => {
    expect(wear(only(pair({ main: RAIN, alt: 2 }, { main: SUN })), [0, 1])).toContain('rainbow');
    expect(wear(only(pair({ main: RAIN, alt: 2 }, { main: SUN })), [2, 1])).not.toContain('rainbow');
  });
  it('changing just in time doubles the curtain', () => {
    const s = only([curtain({ main: 1 })], { outfit: 0 }); tap(s); run(s, 0.4);
    expect(s).toMatchObject({ score: 20, justInTimes: 1 });
  });
  it('a streak raises the multiplier to five at most, and a mix-up resets it', () => {
    expect([0, 5, 6, 12, 24, 99].map((streak) => multiplier(only([], { streak })))).toEqual([1, 1, 2, 3, 5, 5]);
    const s = only([curtain({ main: 0 })], { outfit: 3, streak: 20 }); run(s, 1);
    expect(s).toMatchObject({ streak: 0, score: 0, buttons: 0, cocoa: 2 });
  });
  it('twelve in a row pours another cup, up to three', () => {
    const s = only([curtain({ main: 0 })], { outfit: 0, streak: 11, cocoa: 1 });
    expect(run(s, 1)).toContain('refill'); expect(s.cocoa).toBe(2);
    const full = only([curtain({ main: 0 })], { outfit: 0, streak: 11 }); run(full, 1); expect(full.cocoa).toBe(3);
  });
});

describe('session', () => {
  it('three mix-ups end a walk', () => {
    const s = createGame({ seed: 5 }); tap(s); let oops = 0;
    for (let i = 0; i < 6000 && s.phase === 'playing'; i++) {
      const c = nextCurtain(s)!;
      if (c.x - WORLD.front < 3) s.outfit = ([0, 1, 2, 3] as Weather[]).find((o) => o !== c.main && o !== c.alt)!;
      oops += advance(s, TICK).filter((e) => e === 'oops').length;
    }
    expect(s.phase).toBe('over'); expect(oops).toBe(3); expect(run(s, 2)).toEqual([]);
  });
  it('easy cannot be lost: nobody taps, and the walk still reaches its end', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = createGame({ seed, easy: true }); tap(s);
      const events = run(s, 300);
      expect(s.phase).toBe('done'); expect(s.passed).toBe(WORLD.easyLength); expect(events).not.toContain('over');
      expect(events).not.toContain('reveal');
    }
  });
  it('gives one second chance, paused, with two cups', () => {
    const s = only([curtain({ main: 0 })], { outfit: 1, cocoa: 1, mode: 'walk' }); run(s, 1);
    expect(s.phase).toBe('over'); expect(revive(s)).toBe(true); expect(s).toMatchObject({ phase: 'paused', cocoa: 2 });
    s.phase = 'over'; expect(revive(s)).toBe(false);
  });
  it('a second chance continues straight into a fair curtain', () => {
    const s = createGame({ seed: 9 }); tap(s);
    while (s.phase === 'playing') advance(s, TICK);
    revive(s); resume(s);
    const c = nextCurtain(s)!;
    expect(secondsTo(s, c)).toBeGreaterThan(PROMISE.react - WORLD.grace);
    expect(s.curtains.filter((q) => q.result === 0).length).toBeGreaterThanOrEqual(4);
  });
  it('pausing freezes everything, taps included', () => {
    const s = createGame({ seed: 2 }); tap(s); run(s, 0.5); pause(s);
    const frozen = JSON.stringify(s); run(s, 5); tap(s);
    expect(JSON.stringify(s)).toBe(frozen);
    resume(s); run(s, 0.1); expect(JSON.stringify(s)).not.toBe(frozen);
  });
  it('a long stall does not throw the player into a curtain', () => {
    const s = createGame({ seed: 2 }); tap(s); const d = s.distance; advance(s, 30); expect(s.distance - d).toBeLessThan(20);
  });
  it('the same seed gives the same walk at any frame rate', () => {
    const at = (fps: number) => { const s = createGame({ seed: 42 }); tap(s); for (let i = 0; i < fps * 12; i++) advance(s, 1 / fps); return s; };
    expect(Math.abs(at(30).distance - at(120).distance)).toBeLessThan(3);
    expect(at(30).curtains.map((c) => [c.id, c.main, c.alt])).toEqual(at(120).curtains.map((c) => [c.id, c.main, c.alt]));
    expect(createGame({ seed: 42 })).toEqual(createGame({ seed: 42 }));
  });
  it('the tutorial waits for the player, cannot be failed, and shows a rainbow', () => {
    const s = createGame({ seed: 1, mode: 'tutorial' }); tap(s);
    const events = run(s, 30);
    expect(events).toEqual(['wait']); expect(s.passed).toBe(0);
    while (s.phase === 'playing') {
      if (s.waiting) { tap(s); events.push('change'); }
      events.push(...advance(s, TICK));
    }
    expect(s.phase).toBe('done'); expect(s.passed).toBe(LESSONS.length);
    expect(events).not.toContain('oops'); expect(events).toContain('rainbow');
  });
  it('the home screen duckling dresses itself for a hundred curtains', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = createGame({ seed, mode: 'demo' }); const events: GameEvent[] = [];
      while (s.passed < 100) events.push(...advance(s, TICK));
      expect(events).not.toContain('oops');
    }
  });
});
