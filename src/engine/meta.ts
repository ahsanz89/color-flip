import type { Progress } from '../storage/storage';
import { PLACES, WORLD } from './config';

export interface RunResult { score: number; buttons: number; cleared: number; passed: number; rainbows: number; justInTimes: number; bestStreak: number }

/** `extra` is drawn by the duckling art, so friends differ by more than colour. */
export const SKINS = [
  { name: 'Puddle', body: '#FFD25E', shade: '#F0AE3C', light: '#FFE79B', extra: 'none', cost: 0 },
  { name: 'Blossom', body: '#F9B4B8', shade: '#E58B95', light: '#FFD9DA', extra: 'flower', cost: 80 },
  { name: 'Pebble', body: '#B9BFC6', shade: '#8D96A1', light: '#DDE1E4', extra: 'speckles', cost: 160 },
  { name: 'Moss', body: '#8DBB7A', shade: '#648F58', light: '#BBDDA6', extra: 'collar', cost: 260 },
  { name: 'Patch', body: '#FBF3E2', shade: '#DCCDB4', light: '#FFFFFF', extra: 'patches', cost: 400 },
  { name: 'Cocoa', body: '#A9745A', shade: '#80523E', light: '#CB9A7D', extra: 'curl', cost: 550 },
  { name: 'Indigo', body: '#5F6BB0', shade: '#434C8A', light: '#8F9AD6', extra: 'stars', cost: 750 },
  { name: 'Royal', body: '#C7A3DC', shade: '#9D76B8', light: '#E3CDF0', extra: 'crown', cost: 1000 },
] as const;

type Measure = keyof RunResult;
export interface Mission { id: string; label: string; measure: Measure; target: number; reward: number }

/** All are "in one walk", and every walk counts towards all of them. The first three still open are shown. */
export const MISSIONS: Mission[] = [
  { id: 'clear10', label: 'Dress right 10 times', measure: 'cleared', target: 10, reward: 15 },
  { id: 'rainbow1', label: 'Make a rainbow', measure: 'rainbows', target: 1, reward: 15 },
  { id: 'streak12', label: 'Get 12 right in a row', measure: 'bestStreak', target: 12, reward: 20 },
  { id: 'late3', label: 'Change just in time 3 times', measure: 'justInTimes', target: 3, reward: 25 },
  { id: 'rainbow4', label: 'Make 4 rainbows', measure: 'rainbows', target: 4, reward: 30 },
  { id: 'score1500', label: 'Score 1,500', measure: 'score', target: 1500, reward: 40 },
  { id: 'streak30', label: 'Get 30 right in a row', measure: 'bestStreak', target: 30, reward: 50 },
  { id: 'late12', label: 'Change just in time 12 times', measure: 'justInTimes', target: 12, reward: 60 },
  { id: 'clear80', label: 'Dress right 80 times', measure: 'cleared', target: 80, reward: 80 },
  { id: 'rainbow12', label: 'Make 12 rainbows', measure: 'rainbows', target: 12, reward: 100 },
  { id: 'score8000', label: 'Score 8,000', measure: 'score', target: 8000, reward: 120 },
  { id: 'streak75', label: 'Get 75 right in a row', measure: 'bestStreak', target: 75, reward: 200 },
];
export const activeMissions = (p: Progress): Mission[] => MISSIONS.filter((m) => (p.missions[m.id] ?? 0) < m.target).slice(0, 3);

/* ---- Today's walk ---- */
export const DAILY_BONUS = 25;
/** Curtains to pass before the daily bonus is paid. */
export const DAILY_MIN = 10;
export const DAILY_THEMES = ['Showery', 'Sunny', 'Snowy', 'Breezy'] as const;

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
/** Everyone gets the same walk on the same date. */
export function dailyWalk(day: string): { seed: number; theme: number } {
  let h = 2166136261;
  for (let i = 0; i < day.length; i++) h = Math.imul(h ^ day.charCodeAt(i), 16777619) >>> 0;
  return { seed: h, theme: (h >>> 9) % 4 };
}

export interface Settled { progress: Progress; completed: Mission[]; newBest: boolean; best: number; postcards: string[]; dailyBonus: number }

/**
 * Banks a walk. A walk with a second chance is settled twice, so pass what was already banked:
 * only the difference is paid, and it still counts as one walk.
 */
export function settleRun(p: Progress, run: RunResult, o: { easy: boolean; day?: string; banked?: RunResult | null }): Settled {
  const banked = o.banked ?? null;
  const missions = { ...p.missions };
  const completed: Mission[] = [];
  for (const m of MISSIONS) {
    if ((missions[m.id] ?? 0) >= m.target) continue;
    missions[m.id] = Math.max(missions[m.id] ?? 0, Math.min(run[m.measure], m.target));
    if (missions[m.id] >= m.target) completed.push(m);
  }
  const reward = completed.reduce((sum, m) => sum + m.reward, 0);
  const places = Math.min(PLACES.length, 1 + Math.floor(run.passed / WORLD.curtainsPerPlace));
  const next: Progress = { ...p, missions, runs: p.runs + (banked ? 0 : 1), places: Math.max(p.places, places) };
  const key = o.easy ? 'easyBest' as const : 'best' as const;
  let before = p[key];
  let dailyBonus = 0;
  if (o.day) {
    const daily = p.daily.day === o.day ? { ...p.daily } : { day: o.day, best: 0, easyBest: 0, paid: false };
    before = daily[key];
    daily[key] = Math.max(daily[key], run.score);
    if (!daily.paid && run.passed >= DAILY_MIN) {
      daily.paid = true;
      dailyBonus = DAILY_BONUS;
      next.dailyDays = p.dailyDays + 1;
    }
    next.daily = daily;
  } else next[key] = Math.max(before, run.score);
  next.coins = p.coins + run.buttons - (banked?.buttons ?? 0) + reward + dailyBonus;
  return { progress: next, completed, newBest: run.score > before, best: Math.max(before, run.score), postcards: PLACES.slice(p.places, next.places), dailyBonus };
}

/** Equips an owned friend or buys one. Returns null when there are not enough buttons. */
export function chooseSkin(p: Progress, i: number): Progress | null {
  if (!SKINS[i]) return null;
  if (p.unlocked.includes(i)) return { ...p, skin: i };
  if (p.coins < SKINS[i].cost) return null;
  return { ...p, coins: p.coins - SKINS[i].cost, unlocked: [...p.unlocked, i], skin: i };
}
