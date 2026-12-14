import type { TKey } from '../i18n';
import type { BossId } from './bosses';
import type { EnemyKind } from './enemies';

export type Formation = 'line' | 'vee' | 'sides' | 'arc' | 'random';

export interface SpawnGroup {
  kind: EnemyKind;
  count: number;
  formation: Formation;
  /** Offset from the wave start, in ms. Defaults to 650 ms per preceding group. */
  delay?: number;
}

export interface WaveDef {
  /** Delay after the previous wave is cleared, in ms. */
  gap: number;
  groups: SpawnGroup[];
}

export interface LevelDef {
  id: number;
  sector: number;
  nameKey: TKey;
  waves: WaveDef[];
  bossId?: BossId;
  hpMult: number;
  speedMult: number;
  star2: number;
  star3: number;
}

export const SECTORS: TKey[] = ['sector.1', 'sector.2', 'sector.3', 'sector.4'];

const g = (
  kind: EnemyKind,
  count: number,
  formation: Formation = 'line',
  delay?: number
): SpawnGroup => ({ kind, count, formation, delay });

const w = (gap: number, ...groups: SpawnGroup[]): WaveDef => ({ gap, groups });

const level = (
  id: number,
  sector: number,
  waves: WaveDef[],
  hpMult: number,
  speedMult: number,
  bossId?: BossId
): LevelDef => {
  const star2 = 2600 + id * 950;
  return {
    id,
    sector,
    nameKey: `level.${id}.name` as TKey,
    waves,
    bossId,
    hpMult,
    speedMult,
    star2,
    star3: Math.round(star2 * 1.45)
  };
};

export const LEVELS: LevelDef[] = [
  level(
    1,
    1,
    [
      w(1200, g('diver', 4, 'line')),
      w(1400, g('diver', 5, 'line')),
      w(1300, g('swayer', 3, 'vee'), g('diver', 3, 'line', 650)),
      w(1300, g('diver', 4, 'sides'), g('swayer', 4, 'arc', 700))
    ],
    1,
    1
  ),
  level(
    2,
    1,
    [
      w(1200, g('diver', 5, 'line')),
      w(1350, g('swayer', 4, 'vee'), g('diver', 4, 'line', 650)),
      w(1250, g('gunner', 1, 'line'), g('diver', 4, 'sides', 500)),
      w(1300, g('swayer', 5, 'arc'), g('diver', 4, 'line', 600))
    ],
    1.06,
    1.02
  ),
  level(
    3,
    1,
    [
      w(1150, g('diver', 4, 'sides'), g('gunner', 1, 'line', 700)),
      w(1300, g('gunner', 2, 'vee'), g('diver', 4, 'line', 500)),
      w(1250, g('swayer', 4, 'arc'), g('gunner', 1, 'line', 600)),
      w(1200, g('gunner', 2, 'line'), g('swayer', 4, 'arc', 500), g('diver', 4, 'sides', 900))
    ],
    1.12,
    1.04
  ),
  level(
    4,
    1,
    [
      w(1100, g('kamikaze', 3, 'line')),
      w(1200, g('kamikaze', 4, 'vee'), g('diver', 4, 'line', 500)),
      w(1200, g('swayer', 4, 'arc'), g('kamikaze', 3, 'line', 600)),
      w(1150, g('kamikaze', 5, 'arc'), g('gunner', 1, 'line', 500))
    ],
    1.18,
    1.06
  ),
  level(
    5,
    1,
    [
      w(1100, g('weaver', 3, 'vee')),
      w(1250, g('weaver', 4, 'line'), g('diver', 4, 'sides', 500)),
      w(1200, g('gunner', 2, 'line'), g('weaver', 3, 'arc', 600)),
      w(1150, g('weaver', 4, 'arc'), g('swayer', 4, 'line', 500))
    ],
    1.24,
    1.08
  ),
  level(
    6,
    1,
    [
      w(1300, g('gunner', 2, 'line'), g('diver', 4, 'sides', 500)),
      w(1400, g('weaver', 4, 'arc'), g('kamikaze', 4, 'line', 500)),
      w(1500, g('swayer', 5, 'vee'), g('gunner', 2, 'line', 600)),
      w(1600, g('weaver', 4, 'arc'), g('kamikaze', 5, 'arc', 500), g('diver', 4, 'sides', 800))
    ],
    1.3,
    1.1,
    'dreadnought'
  ),
  level(
    7,
    2,
    [
      w(1100, g('sniper', 2, 'line'), g('diver', 4, 'sides', 500)),
      w(1250, g('sniper', 3, 'vee'), g('swayer', 4, 'arc', 500)),
      w(1200, g('sniper', 2, 'line'), g('gunner', 2, 'vee', 500)),
      w(1150, g('sniper', 3, 'arc'), g('weaver', 4, 'line', 500))
    ],
    1.38,
    1.12
  ),
  level(
    8,
    2,
    [
      w(1100, g('circler', 3, 'vee')),
      w(1200, g('circler', 4, 'arc'), g('gunner', 1, 'line', 500)),
      w(1200, g('circler', 4, 'sides'), g('sniper', 2, 'line', 500)),
      w(1150, g('circler', 5, 'arc'), g('swayer', 4, 'line', 500))
    ],
    1.46,
    1.14
  ),
  level(
    9,
    2,
    [
      w(1100, g('bomber', 2, 'line'), g('diver', 4, 'sides', 500)),
      w(1250, g('bomber', 3, 'vee'), g('circler', 3, 'arc', 600)),
      w(1200, g('bomber', 2, 'line'), g('gunner', 2, 'line', 500)),
      w(1150, g('bomber', 4, 'arc'), g('sniper', 2, 'line', 500))
    ],
    1.55,
    1.16
  ),
  level(
    10,
    2,
    [
      w(1100, g('turret', 2, 'line'), g('diver', 5, 'line', 500)),
      w(1250, g('turret', 3, 'vee'), g('circler', 3, 'arc', 600)),
      w(1200, g('turret', 3, 'sides'), g('sniper', 2, 'line', 500)),
      w(1150, g('turret', 4, 'arc'), g('gunner', 2, 'line', 500), g('bomber', 2, 'sides', 900))
    ],
    1.64,
    1.18
  ),
  level(
    11,
    2,
    [
      w(1100, g('splitter', 4, 'line')),
      w(1200, g('splitter', 5, 'arc'), g('circler', 3, 'vee', 600)),
      w(1200, g('splitter', 4, 'sides'), g('turret', 2, 'line', 500)),
      w(1150, g('splitter', 6, 'arc'), g('bomber', 2, 'line', 600))
    ],
    1.74,
    1.2
  ),
  level(
    12,
    2,
    [
      w(1300, g('gunner', 2, 'line'), g('circler', 4, 'arc', 500)),
      w(1400, g('bomber', 3, 'vee'), g('sniper', 3, 'line', 600)),
      w(1500, g('turret', 3, 'line'), g('mirror', 2, 'sides', 700)),
      w(1600, g('splitter', 5, 'arc'), g('weaver', 4, 'line', 500), g('circler', 4, 'vee', 900))
    ],
    1.84,
    1.22,
    'hydra'
  ),
  level(
    13,
    3,
    [
      w(1050, g('mirror', 2, 'sides'), g('diver', 4, 'line', 500)),
      w(1200, g('mirror', 3, 'line'), g('turret', 2, 'vee', 600)),
      w(1150, g('mirror', 4, 'sides'), g('sniper', 2, 'line', 500)),
      w(1100, g('mirror', 4, 'arc'), g('circler', 4, 'line', 500))
    ],
    1.94,
    1.24
  ),
  level(
    14,
    3,
    [
      w(1050, g('brood', 1, 'line'), g('diver', 5, 'sides', 500)),
      w(1200, g('brood', 2, 'vee'), g('splitter', 4, 'line', 600)),
      w(1150, g('brood', 2, 'line'), g('mirror', 3, 'sides', 500)),
      w(1100, g('brood', 3, 'arc'), g('turret', 3, 'line', 500))
    ],
    2.06,
    1.26
  ),
  level(
    15,
    3,
    [
      w(1050, g('lancer', 2, 'line'), g('diver', 4, 'sides', 500)),
      w(1200, g('lancer', 3, 'vee'), g('gunner', 2, 'line', 600)),
      w(1150, g('lancer', 4, 'line'), g('mirror', 3, 'sides', 500)),
      w(1100, g('lancer', 5, 'arc'), g('splitter', 4, 'line', 500))
    ],
    2.18,
    1.28
  ),
  level(
    16,
    3,
    [
      w(1000, g('gunner', 2, 'line'), g('turret', 2, 'sides', 500)),
      w(1150, g('sniper', 3, 'line'), g('mirror', 3, 'vee', 500)),
      w(1100, g('bomber', 3, 'arc'), g('brood', 2, 'line', 600)),
      w(1050, g('circler', 4, 'sides'), g('weaver', 4, 'line', 500), g('lancer', 3, 'vee', 900))
    ],
    2.3,
    1.3
  ),
  level(
    17,
    3,
    [
      w(1000, g('kamikaze', 5, 'arc'), g('turret', 2, 'line', 500)),
      w(1100, g('brood', 2, 'line'), g('splitter', 5, 'arc', 600)),
      w(1100, g('mirror', 4, 'sides'), g('sniper', 3, 'line', 500)),
      w(1050, g('bomber', 3, 'vee'), g('lancer', 4, 'line', 500), g('circler', 4, 'arc', 900))
    ],
    2.42,
    1.32
  ),
  level(
    18,
    3,
    [
      w(1200, g('turret', 3, 'line'), g('circler', 4, 'arc', 500)),
      w(1300, g('brood', 2, 'line'), g('sniper', 3, 'vee', 600)),
      w(1400, g('mirror', 4, 'sides'), g('bomber', 3, 'line', 500)),
      w(1500, g('lancer', 5, 'arc'), g('splitter', 5, 'line', 500), g('weaver', 4, 'vee', 900))
    ],
    2.55,
    1.34,
    'warden'
  ),
  level(
    19,
    4,
    [
      w(950, g('gunner', 3, 'line'), g('sniper', 3, 'sides', 500)),
      w(1100, g('brood', 2, 'line'), g('mirror', 4, 'arc', 500)),
      w(1050, g('turret', 4, 'line'), g('bomber', 3, 'vee', 500)),
      w(1000, g('circler', 5, 'arc'), g('weaver', 5, 'line', 500), g('splitter', 4, 'sides', 900))
    ],
    2.7,
    1.36
  ),
  level(
    20,
    4,
    [
      w(950, g('circler', 5, 'arc'), g('turret', 3, 'line', 500)),
      w(1050, g('brood', 3, 'line'), g('lancer', 4, 'vee', 500)),
      w(1000, g('mirror', 5, 'sides'), g('sniper', 3, 'line', 500)),
      w(950, g('bomber', 4, 'arc'), g('splitter', 6, 'line', 500), g('circler', 5, 'vee', 900))
    ],
    2.85,
    1.38
  ),
  level(
    21,
    4,
    [
      w(950, g('mirror', 4, 'sides'), g('lancer', 4, 'line', 500)),
      w(1050, g('bomber', 4, 'arc'), g('turret', 3, 'line', 500)),
      w(1000, g('brood', 3, 'line'), g('kamikaze', 5, 'vee', 500)),
      w(950, g('lancer', 6, 'arc'), g('mirror', 5, 'line', 500), g('sniper', 3, 'sides', 900))
    ],
    3,
    1.4
  ),
  level(
    22,
    4,
    [
      w(900, g('gunner', 3, 'line'), g('bomber', 4, 'arc', 500)),
      w(1000, g('brood', 3, 'vee'), g('mirror', 5, 'line', 500)),
      w(950, g('turret', 4, 'sides'), g('splitter', 6, 'line', 500)),
      w(900, g('circler', 6, 'arc'), g('lancer', 5, 'line', 500), g('sniper', 4, 'vee', 900))
    ],
    3.15,
    1.42
  ),
  level(
    23,
    4,
    [
      w(900, g('brood', 3, 'line'), g('turret', 4, 'sides', 500)),
      w(1000, g('mirror', 6, 'arc'), g('gunner', 3, 'line', 500)),
      w(950, g('bomber', 5, 'vee'), g('lancer', 5, 'line', 500)),
      w(900, g('splitter', 7, 'arc'), g('circler', 6, 'line', 500), g('sniper', 4, 'sides', 900))
    ],
    3.3,
    1.44
  ),
  level(
    24,
    4,
    [
      w(1200, g('turret', 4, 'line'), g('brood', 3, 'arc', 500)),
      w(1300, g('mirror', 6, 'sides'), g('bomber', 4, 'line', 500)),
      w(1400, g('lancer', 6, 'arc'), g('splitter', 6, 'line', 500)),
      w(1500, g('circler', 6, 'arc'), g('gunner', 2, 'line', 500), g('sniper', 4, 'sides', 900))
    ],
    3.45,
    1.46,
    'nexus'
  )
];

export const TOTAL_LEVELS = LEVELS.length;

export function getLevel(id: number): LevelDef {
  const found = LEVELS.find((entry) => entry.id === id);
  return found ?? LEVELS[0];
}

export function bossLevelIds(): number[] {
  return LEVELS.filter((entry) => entry.bossId).map((entry) => entry.id);
}

export const KINDS_BY_INTRO: EnemyKind[] = [
  'diver',
  'swayer',
  'gunner',
  'kamikaze',
  'weaver',
  'sniper',
  'circler',
  'bomber',
  'turret',
  'splitter',
  'mirror',
  'brood',
  'lancer'
];

/** Pool used by endless mode, unlocked progressively by wave. */
export function endlessPool(wave: number): EnemyKind[] {
  const unlocked = Math.min(KINDS_BY_INTRO.length, 3 + Math.floor(wave * 0.9));
  return KINDS_BY_INTRO.slice(0, unlocked);
}
