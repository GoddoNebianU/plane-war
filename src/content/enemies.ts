import type { TKey } from '../i18n';

export type EnemyKind =
  | 'diver'
  | 'swayer'
  | 'gunner'
  | 'kamikaze'
  | 'weaver'
  | 'sniper'
  | 'circler'
  | 'bomber'
  | 'turret'
  | 'splitter'
  | 'mirror'
  | 'brood'
  | 'lancer';

export type EnemyMovement =
  | 'dive'
  | 'sine'
  | 'hold'
  | 'weave'
  | 'snipe'
  | 'orbit'
  | 'drift'
  | 'strafe'
  | 'lancer'
  | 'kamikaze';

export type EnemyAttack =
  | 'none'
  | 'aimed'
  | 'spread'
  | 'ring'
  | 'snipe'
  | 'wall'
  | 'spiral'
  | 'drop'
  | 'summon';

export interface EnemyBulletSpec {
  texture: string;
  speed: number;
  count: number;
  spread: number;
  /** Telegraph time in ms before a sniper shot is released. */
  telegraph?: number;
  /** Bomber shells break into a radial burst after this many ms. */
  burst?: number;
  burstCount?: number;
}

export interface EnemyDef {
  kind: EnemyKind;
  nameKey: TKey;
  texture: string;
  /** Accent color, reused by the enemy-intro telegraph and level select. */
  tint: number;
  hp: number;
  speed: number;
  score: number;
  xp: number;
  hitRadius: number;
  scale: number;
  movement: EnemyMovement;
  attack: EnemyAttack;
  fireInterval: number;
  bullet: EnemyBulletSpec;
  dropChance: number;
  /** Split into two divers when destroyed. */
  splitOnDeath?: boolean;
}

const noShot = { texture: 'bullet-enemy', speed: 0, count: 0, spread: 0 };

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  diver: {
    kind: 'diver',
    nameKey: 'enemy.diver',
    texture: 'enemy-diver',
    tint: 0xff4d5e,
    hp: 26,
    speed: 122,
    score: 100,
    xp: 1,
    hitRadius: 15,
    scale: 1,
    movement: 'dive',
    attack: 'none',
    fireInterval: 999999,
    bullet: noShot,
    dropChance: 0.14
  },
  swayer: {
    kind: 'swayer',
    nameKey: 'enemy.swayer',
    texture: 'enemy-swayer',
    tint: 0xb95cff,
    hp: 44,
    speed: 76,
    score: 150,
    xp: 1,
    hitRadius: 17,
    scale: 1,
    movement: 'sine',
    attack: 'aimed',
    fireInterval: 2200,
    bullet: { texture: 'bullet-enemy', speed: 195, count: 1, spread: 0 },
    dropChance: 0.16
  },
  gunner: {
    kind: 'gunner',
    nameKey: 'enemy.gunner',
    texture: 'enemy-gunner',
    tint: 0xff9a1f,
    hp: 150,
    speed: 58,
    score: 350,
    xp: 3,
    hitRadius: 24,
    scale: 1,
    movement: 'hold',
    attack: 'spread',
    fireInterval: 1550,
    bullet: { texture: 'bullet-enemy-orange', speed: 205, count: 3, spread: 0.18 },
    dropChance: 0.72
  },
  kamikaze: {
    kind: 'kamikaze',
    nameKey: 'enemy.kamikaze',
    texture: 'enemy-kamikaze',
    tint: 0x2bf27d,
    hp: 22,
    speed: 148,
    score: 130,
    xp: 1,
    hitRadius: 12,
    scale: 1,
    movement: 'kamikaze',
    attack: 'none',
    fireInterval: 999999,
    bullet: noShot,
    dropChance: 0.12
  },
  weaver: {
    kind: 'weaver',
    nameKey: 'enemy.weaver',
    texture: 'enemy-weaver',
    tint: 0x39d7ff,
    hp: 62,
    speed: 72,
    score: 220,
    xp: 2,
    hitRadius: 18,
    scale: 1,
    movement: 'weave',
    attack: 'aimed',
    fireInterval: 1850,
    bullet: { texture: 'bullet-enemy-teal', speed: 225, count: 2, spread: 0.07 },
    dropChance: 0.2
  },
  sniper: {
    kind: 'sniper',
    nameKey: 'enemy.sniper',
    texture: 'enemy-sniper',
    tint: 0xdff7ff,
    hp: 58,
    speed: 92,
    score: 260,
    xp: 2,
    hitRadius: 16,
    scale: 1,
    movement: 'snipe',
    attack: 'snipe',
    fireInterval: 2700,
    bullet: {
      texture: 'bullet-enemy-needle',
      speed: 430,
      count: 1,
      spread: 0,
      telegraph: 780
    },
    dropChance: 0.2
  },
  circler: {
    kind: 'circler',
    nameKey: 'enemy.circler',
    texture: 'enemy-circler',
    tint: 0xffd93d,
    hp: 72,
    speed: 62,
    score: 260,
    xp: 2,
    hitRadius: 18,
    scale: 1,
    movement: 'orbit',
    attack: 'ring',
    fireInterval: 2450,
    bullet: { texture: 'bullet-enemy-yellow', speed: 132, count: 4, spread: 0 },
    dropChance: 0.3
  },
  bomber: {
    kind: 'bomber',
    nameKey: 'enemy.bomber',
    texture: 'enemy-bomber',
    tint: 0xff6a3d,
    hp: 118,
    speed: 54,
    score: 320,
    xp: 3,
    hitRadius: 22,
    scale: 1,
    movement: 'drift',
    attack: 'drop',
    fireInterval: 2600,
    bullet: {
      texture: 'bullet-enemy-bomb',
      speed: 118,
      count: 1,
      spread: 0,
      burst: 520,
      burstCount: 5
    },
    dropChance: 0.55
  },
  turret: {
    kind: 'turret',
    nameKey: 'enemy.turret',
    texture: 'enemy-turret',
    tint: 0xff7ad9,
    hp: 138,
    speed: 34,
    score: 300,
    xp: 3,
    hitRadius: 21,
    scale: 1,
    movement: 'drift',
    attack: 'spiral',
    fireInterval: 430,
    bullet: { texture: 'bullet-enemy', speed: 165, count: 1, spread: 0 },
    dropChance: 0.6
  },
  splitter: {
    kind: 'splitter',
    nameKey: 'enemy.splitter',
    texture: 'enemy-splitter',
    tint: 0x9dff5c,
    hp: 68,
    speed: 88,
    score: 200,
    xp: 2,
    hitRadius: 19,
    scale: 1,
    movement: 'dive',
    attack: 'none',
    fireInterval: 999999,
    bullet: noShot,
    dropChance: 0.22,
    splitOnDeath: true
  },
  mirror: {
    kind: 'mirror',
    nameKey: 'enemy.mirror',
    texture: 'enemy-mirror',
    tint: 0x9fb8ff,
    hp: 92,
    speed: 118,
    score: 300,
    xp: 3,
    hitRadius: 18,
    scale: 1,
    movement: 'strafe',
    attack: 'wall',
    fireInterval: 2350,
    bullet: { texture: 'bullet-enemy-red', speed: 158, count: 9, spread: 0 },
    dropChance: 0.45
  },
  brood: {
    kind: 'brood',
    nameKey: 'enemy.brood',
    texture: 'enemy-brood',
    tint: 0x7dffb0,
    hp: 230,
    speed: 40,
    score: 500,
    xp: 5,
    hitRadius: 27,
    scale: 1,
    movement: 'drift',
    attack: 'summon',
    fireInterval: 4600,
    bullet: noShot,
    dropChance: 0.9
  },
  lancer: {
    kind: 'lancer',
    nameKey: 'enemy.lancer',
    texture: 'enemy-lancer',
    tint: 0xff3d5c,
    hp: 104,
    speed: 96,
    score: 350,
    xp: 3,
    hitRadius: 19,
    scale: 1,
    movement: 'lancer',
    attack: 'none',
    fireInterval: 999999,
    bullet: noShot,
    dropChance: 0.35
  }
};

export const ENEMY_KINDS = Object.keys(ENEMIES) as EnemyKind[];

export function isEnemyKind(value: string): value is EnemyKind {
  return Object.prototype.hasOwnProperty.call(ENEMIES, value);
}

export function enemyHp(def: EnemyDef, hpMult: number): number {
  return Math.max(1, Math.round(def.hp * hpMult));
}

export function enemySpeed(def: EnemyDef, speedMult: number): number {
  return def.speed * speedMult;
}
