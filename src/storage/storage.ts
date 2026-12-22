import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Settings { sound: boolean; music: boolean; haptics: boolean; reduceEffects: boolean; easy: boolean }
export interface Daily { day: string; best: number; easyBest: number; paid: boolean }
export interface Progress {
  best: number; easyBest: number;
  /** Buttons, the currency of the wardrobe. */
  coins: number; runs: number; tutorialDone: boolean;
  skin: number; unlocked: number[]; missions: Record<string, number>;
  /** Places reached, in order: each one is a postcard. */
  places: number;
  daily: Daily; dailyDays: number;
}
export const DEFAULT_SETTINGS: Settings = { sound: true, music: true, haptics: true, reduceEffects: false, easy: false };
export const NO_DAILY: Daily = { day: '', best: 0, easyBest: 0, paid: false };
export const DEFAULT_PROGRESS: Progress = {
  best: 0, easyBest: 0, coins: 0, runs: 0, tutorialDone: false, skin: 0, unlocked: [0], missions: {}, places: 0, daily: NO_DAILY, dailyDays: 0,
};

/** Storage abstraction so the backend can be swapped, and faked in tests. */
export interface KV { get(k: string): Promise<string | null>; set(k: string, v: string): Promise<void> }
export const deviceKV: KV = { get: (k) => AsyncStorage.getItem(k), set: (k, v) => AsyncStorage.setItem(k, v) };

export async function load<T>(kv: KV, key: string, fallback: T): Promise<T> {
  try {
    const raw = await kv.get(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}
export const save = <T,>(kv: KV, key: string, v: T) => kv.set(key, JSON.stringify(v)).catch(() => {});

const count = (v: unknown) => Math.max(0, Math.floor(Number(v)) || 0);
const record = (v: unknown): Record<string, number> => (v && typeof v === 'object' ? (v as Record<string, number>) : {});
/** Guards against a save that no longer makes sense. */
export function sanitizeProgress(p: Progress): Progress {
  const unlocked = Array.isArray(p.unlocked) && p.unlocked.includes(0) ? p.unlocked : [0];
  const d = p.daily && typeof p.daily === 'object' && typeof p.daily.day === 'string' ? p.daily : NO_DAILY;
  return {
    ...p, unlocked, skin: unlocked.includes(p.skin) ? p.skin : 0, missions: record(p.missions),
    coins: count(p.coins), best: count(p.best), easyBest: count(p.easyBest), runs: count(p.runs),
    places: count(p.places), dailyDays: count(p.dailyDays),
    daily: { day: d.day, best: count(d.best), easyBest: count(d.easyBest), paid: !!d.paid },
  };
}
