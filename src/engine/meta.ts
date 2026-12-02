import type { Progress } from '../storage/storage';
export const SKINS = [
  { name: 'Classic', cost: 0, ring: '#FFFFFF' }, { name: 'Gold ring', cost: 40, ring: '#FFD166' },
  { name: 'Neon ring', cost: 80, ring: '#7CFFEA' }, { name: 'Violet ring', cost: 150, ring: '#C792FF' },
];
export const MISSIONS = [
  { id: 'rows25', label: 'Pass 25 rows in one run', target: 25, key: 'rows' },
  { id: 'score100', label: 'Score 100 in one run', target: 100, key: 'score' },
  { id: 'daily', label: 'Finish a daily challenge', target: 1, key: 'daily' },
];
export function applyRun(p: Progress, r: { score: number; rows: number; daily: boolean; dailyKey?: number }): Progress {
  const missions = { ...p.missions };
  const vals: Record<string, number> = { rows: r.rows, score: r.score, daily: r.daily ? 1 : 0 };
  for (const m of MISSIONS) missions[m.id] = Math.max(missions[m.id] ?? 0, Math.min(vals[m.key], m.target));
  const dailyBest = { ...(p as any).dailyBest };
  if (r.daily && r.dailyKey) dailyBest[r.dailyKey] = Math.max(dailyBest[r.dailyKey] ?? 0, r.score);
  return { ...p, best: Math.max(p.best, r.daily ? p.best : r.score), coins: p.coins + Math.floor(r.rows / 3), runs: p.runs + 1, missions, dailyBest } as Progress;
}
export function buySkin(p: Progress, i: number): Progress | null {
  if (p.unlocked.includes(i)) return { ...p, skin: i };
  if (p.coins < SKINS[i].cost) return null;
  return { ...p, coins: p.coins - SKINS[i].cost, unlocked: [...p.unlocked, i], skin: i };
}
