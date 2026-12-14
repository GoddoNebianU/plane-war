import { describe, expect, test } from 'bun:test';
import {
  PROGRESS_KEY,
  bestOverall,
  defaultProgress,
  isEndlessUnlocked,
  isLevelUnlocked,
  loadProgress,
  recordEndlessResult,
  recordLevelResult,
  sanitizeProgress,
  saveProgress,
  setProgressWeapon,
  totalStars,
  type StorageLike
} from '../src/progress';

function memoryStorage(initial?: Record<string, string>): StorageLike {
  const data = new Map(Object.entries(initial ?? {}));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    }
  };
}

const TOTAL = 24;

describe('progress defaults', () => {
  test('starts with only level 1 open and no stars', () => {
    const p = defaultProgress();
    expect(p.unlocked).toBe(1);
    expect(p.levels).toEqual({});
    expect(p.endlessBest).toBe(0);
    expect(p.weapon).toBe('pulse');
    expect(totalStars(p)).toBe(0);
    expect(isEndlessUnlocked(p, TOTAL)).toBe(false);
    expect(isLevelUnlocked(p, 1)).toBe(true);
    expect(isLevelUnlocked(p, 2)).toBe(false);
  });

  test('loads defaults when storage is empty, corrupt, or missing', () => {
    expect(loadProgress(memoryStorage(), TOTAL).unlocked).toBe(1);
    expect(loadProgress(memoryStorage({ [PROGRESS_KEY]: '{not json' }), TOTAL).unlocked).toBe(1);
    expect(loadProgress(null, TOTAL).unlocked).toBe(1);
  });

  test('round-trips through storage', () => {
    const storage = memoryStorage();
    const saved = recordLevelResult(defaultProgress(), 1, 2, 1200, TOTAL);
    saveProgress(saved, storage);
    const loaded = loadProgress(storage, TOTAL);
    expect(loaded.levels['1']).toEqual({ stars: 2, best: 1200 });
    expect(loaded.unlocked).toBe(2);
  });
});

describe('level results', () => {
  test('clearing unlocks the next level and keeps the best result', () => {
    let p = recordLevelResult(defaultProgress(), 1, 1, 900, TOTAL);
    expect(p.unlocked).toBe(2);
    p = recordLevelResult(p, 1, 3, 2400, TOTAL);
    expect(p.levels['1']).toEqual({ stars: 3, best: 2400 });
    p = recordLevelResult(p, 1, 1, 500, TOTAL);
    expect(p.levels['1']).toEqual({ stars: 3, best: 2400 });
    expect(totalStars(p)).toBe(3);
  });

  test('failing a level does not unlock the next one', () => {
    const p = recordLevelResult(defaultProgress(), 1, 0, 300, TOTAL);
    expect(p.unlocked).toBe(1);
    expect(p.levels['1']).toEqual({ stars: 0, best: 300 });
    expect(totalStars(p)).toBe(0);
  });

  test('out-of-range results are clamped', () => {
    const p = recordLevelResult(defaultProgress(), 99, 9, Number.NaN, TOTAL);
    expect(p.levels['24']).toBeDefined();
    expect(p.levels['24'].stars).toBe(3);
    expect(p.levels['24'].best).toBe(0);
    expect(p.unlocked).toBe(1);
  });

  test('clearing the final level unlocks endless mode', () => {
    let p = defaultProgress();
    p = { ...p, unlocked: TOTAL };
    p = recordLevelResult(p, TOTAL, 1, 5000, TOTAL);
    expect(isEndlessUnlocked(p, TOTAL)).toBe(true);
    expect(p.unlocked).toBe(TOTAL);
  });
});

describe('sanitizing and aggregate helpers', () => {
  test('drops malformed entries and clamps values', () => {
    const p = sanitizeProgress(
      {
        unlocked: 999,
        endlessBest: -50,
        weapon: 'nonsense',
        levels: {
          '0': { stars: 3, best: 100 },
          '2': { stars: 9, best: -5 },
          bad: { stars: 1 },
          '3': null
        }
      },
      TOTAL
    );
    expect(p.unlocked).toBe(TOTAL);
    expect(p.endlessBest).toBe(0);
    expect(p.weapon).toBe('pulse');
    expect(p.levels['0']).toBeUndefined();
    expect(p.levels['2']).toEqual({ stars: 3, best: 0 });
    expect(p.levels['bad']).toBeUndefined();
    expect(p.levels['3']).toBeUndefined();
  });

  test('tracks endless best, weapon choice and overall best', () => {
    let p = recordLevelResult(defaultProgress(), 3, 2, 4000, TOTAL);
    p = recordEndlessResult(p, 9000);
    p = recordEndlessResult(p, 7000);
    p = setProgressWeapon(p, 'beam');
    expect(p.endlessBest).toBe(9000);
    expect(p.weapon).toBe('beam');
    expect(bestOverall(p)).toBe(9000);
    expect(recordEndlessResult(p, -10).endlessBest).toBe(9000);
  });
});
