import { TOTAL_LEVELS } from './content/levels';
import { isWeaponId, type WeaponId } from './content/weapons';

export interface LevelRecord {
  stars: number;
  best: number;
}

export interface Progress {
  version: 1;
  /** Highest campaign level that may be played (1-based). */
  unlocked: number;
  levels: Record<string, LevelRecord>;
  endlessBest: number;
  weapon: WeaponId;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const PROGRESS_KEY = 'neonwing.progress';

export function defaultProgress(): Progress {
  return { version: 1, unlocked: 1, levels: {}, endlessBest: 0, weapon: 'pulse' };
}

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage !== undefined) return storage;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function clampStars(value: unknown): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : 0;
  return Math.max(0, Math.min(3, n));
}

function clampScore(value: unknown): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : 0;
  return Math.max(0, n);
}

export function sanitizeProgress(raw: unknown, totalLevels = TOTAL_LEVELS): Progress {
  const base = defaultProgress();
  if (!raw || typeof raw !== 'object') return base;
  const input = raw as Partial<Progress> & { levels?: unknown };
  const out: Progress = {
    version: 1,
    unlocked: Math.max(1, Math.min(totalLevels, clampScore(input.unlocked) || 1)),
    levels: {},
    endlessBest: clampScore(input.endlessBest),
    weapon: typeof input.weapon === 'string' && isWeaponId(input.weapon) ? input.weapon : 'pulse'
  };
  if (input.levels && typeof input.levels === 'object') {
    for (const [key, value] of Object.entries(input.levels as Record<string, unknown>)) {
      const id = Number(key);
      if (!Number.isInteger(id) || id < 1 || id > totalLevels) continue;
      if (!value || typeof value !== 'object') continue;
      const record = value as Partial<LevelRecord>;
      out.levels[key] = {
        stars: clampStars(record.stars),
        best: clampScore(record.best)
      };
    }
  }
  return out;
}

export function loadProgress(storage?: StorageLike | null, totalLevels = TOTAL_LEVELS): Progress {
  const store = resolveStorage(storage);
  if (!store) return defaultProgress();
  try {
    const text = store.getItem(PROGRESS_KEY);
    if (!text) return defaultProgress();
    return sanitizeProgress(JSON.parse(text), totalLevels);
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(progress: Progress, storage?: StorageLike | null): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    /* storage unavailable */
  }
}

/** Merge one campaign result: keeps the best score/stars and unlocks the next level on a clear. */
export function recordLevelResult(
  progress: Progress,
  levelId: number,
  stars: number,
  score: number,
  totalLevels = TOTAL_LEVELS
): Progress {
  const id = Math.max(1, Math.min(totalLevels, Math.floor(levelId)));
  const earned = clampStars(stars);
  const points = clampScore(score);
  const key = String(id);
  const previous = progress.levels[key];
  const next: Progress = {
    ...progress,
    levels: { ...progress.levels },
    unlocked: progress.unlocked
  };
  next.levels[key] = {
    stars: Math.max(previous?.stars ?? 0, earned),
    best: Math.max(previous?.best ?? 0, points)
  };
  if (earned > 0 && id < totalLevels) {
    next.unlocked = Math.max(next.unlocked, id + 1);
  }
  return next;
}

export function recordEndlessResult(progress: Progress, score: number): Progress {
  return {
    ...progress,
    endlessBest: Math.max(progress.endlessBest, clampScore(score))
  };
}

export function setProgressWeapon(progress: Progress, weapon: WeaponId): Progress {
  return { ...progress, weapon };
}

export function totalStars(progress: Progress): number {
  return Object.values(progress.levels).reduce((sum, record) => sum + clampStars(record.stars), 0);
}

export function bestOverall(progress: Progress): number {
  let best = progress.endlessBest;
  for (const record of Object.values(progress.levels)) {
    if (record.best > best) best = record.best;
  }
  return best;
}

export function isEndlessUnlocked(progress: Progress, totalLevels = TOTAL_LEVELS): boolean {
  return Boolean(progress.levels[String(totalLevels)]);
}

export function isLevelUnlocked(progress: Progress, levelId: number): boolean {
  return levelId <= progress.unlocked;
}
