import { chooseSkin, dailyWalk, dayKey, settleRun, activeMissions, MISSIONS, SKINS, DAILY_BONUS, type RunResult } from '../src/engine/meta';
import { DEFAULT_PROGRESS, load, sanitizeProgress, save, type KV, type Progress } from '../src/storage/storage';

const none: RunResult = { score: 0, buttons: 0, cleared: 0, passed: 0, rainbows: 0, justInTimes: 0, bestStreak: 0 };

describe('banking a walk', () => {
  it('pays buttons, missions and postcards', () => {
    const r = settleRun(DEFAULT_PROGRESS, { ...none, score: 300, buttons: 22, cleared: 21, passed: 24, rainbows: 1 }, { easy: false });
    expect(r.completed.map((m) => m.id)).toEqual(['clear10', 'rainbow1']);
    expect(r.progress).toMatchObject({ coins: 22 + 30, best: 300, easyBest: 0, runs: 1, places: 2 });
    expect(r.postcards).toEqual(['Clover meadow', 'Sandy bay']); expect(r.newBest).toBe(true);
  });
  it('a second chance pays only the difference and counts once', () => {
    const first = { ...none, score: 100, buttons: 12, cleared: 12, passed: 15 };
    const a = settleRun(DEFAULT_PROGRESS, first, { easy: false });
    const b = settleRun(a.progress, { ...first, score: 180, buttons: 18, cleared: 18 }, { easy: false, banked: first });
    expect(b.progress).toMatchObject({ coins: 18 + 15, best: 180, runs: 1 });
  });
  it('keeps Easy scores apart', () => {
    expect(settleRun(DEFAULT_PROGRESS, { ...none, score: 90 }, { easy: true }).progress).toMatchObject({ best: 0, easyBest: 90 });
  });
  it("pays today's bonus once a day and keeps a daily best", () => {
    const run = { ...none, score: 50, passed: 12 };
    const a = settleRun(DEFAULT_PROGRESS, run, { easy: false, day: '2026-12-22' });
    const b = settleRun(a.progress, { ...run, score: 40 }, { easy: false, day: '2026-12-22' });
    const c = settleRun(b.progress, run, { easy: false, day: '2026-12-23' });
    expect([a.dailyBonus, b.dailyBonus, c.dailyBonus]).toEqual([DAILY_BONUS, 0, DAILY_BONUS]);
    expect(b.progress.daily.best).toBe(50); expect(c.progress.dailyDays).toBe(2); expect(c.progress.best).toBe(0);
  });
  it('counts a great walk towards goals not yet shown, and pays each goal once', () => {
    const run = { ...none, bestStreak: 40, cleared: 40 };
    const a = settleRun(DEFAULT_PROGRESS, run, { easy: false });
    expect(a.completed.map((m) => m.id)).toEqual(['clear10', 'streak12', 'streak30']);
    expect(settleRun(a.progress, run, { easy: false }).completed).toEqual([]);
  });
  it('shows three missions at a time until all are done', () => {
    expect(activeMissions(DEFAULT_PROGRESS)).toHaveLength(3);
    expect(activeMissions({ ...DEFAULT_PROGRESS, missions: Object.fromEntries(MISSIONS.map((m) => [m.id, m.target])) })).toHaveLength(0);
  });
});
describe('daily walk', () => {
  it('is the same all day, changes daily, and visits every kind of weather', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(dailyWalk('2026-12-22')).toEqual(dailyWalk('2026-12-22'));
    const days = Array.from({ length: 60 }, (_, i) => dailyWalk(dayKey(new Date(2026, 0, 1 + i))));
    expect(new Set(days.map((d) => d.seed)).size).toBe(60); expect(new Set(days.map((d) => d.theme)).size).toBe(4);
  });
});
describe('wardrobe', () => {
  it('sells friends once and refuses when short of buttons', () => {
    expect(chooseSkin(DEFAULT_PROGRESS, 1)).toBeNull();
    const p = chooseSkin({ ...DEFAULT_PROGRESS, coins: SKINS[1].cost }, 1)!;
    expect(p).toMatchObject({ coins: 0, skin: 1, unlocked: [0, 1] });
    expect(chooseSkin(p, 0)).toMatchObject({ skin: 0, coins: 0 }); expect(chooseSkin(p, 99)).toBeNull();
  });
});
describe('saving', () => {
  const memory = (): KV => { const m = new Map<string, string>(); return { get: async (k) => m.get(k) ?? null, set: async (k, v) => { m.set(k, v); } }; };
  it('survives a round trip and a broken save', async () => {
    const kv = memory(); await save(kv, 'p', { ...DEFAULT_PROGRESS, best: 7 });
    expect((await load(kv, 'p', DEFAULT_PROGRESS)).best).toBe(7);
    await kv.set('p', '{oops'); expect(await load(kv, 'p', DEFAULT_PROGRESS)).toEqual(DEFAULT_PROGRESS);
  });
  it('repairs nonsense', () => {
    expect(sanitizeProgress({ ...DEFAULT_PROGRESS, coins: -5, best: NaN, skin: 6, unlocked: null, missions: null, daily: null } as unknown as Progress)).toEqual(DEFAULT_PROGRESS);
  });
});
