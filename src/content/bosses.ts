import type { TKey } from '../i18n';
import type { EnemyKind } from './enemies';

export type BossId = 'dreadnought' | 'hydra' | 'warden' | 'nexus' | 'overlord';

export type BossMovement = 'sway' | 'strafe' | 'figure8' | 'teleport';

export type BossAttackType =
  | 'aimed'
  | 'radial'
  | 'wall'
  | 'spiral'
  | 'snipe'
  | 'laser'
  | 'summon';

export interface BossAttackDef {
  type: BossAttackType;
  /** Lowest phase (1-3) in which this attack runs. */
  phase: 1 | 2 | 3;
  interval: number;
  offset: number;
  shots?: number;
  spread?: number;
  speed?: number;
  texture?: string;
  count?: number;
  turrets?: number;
  minions?: EnemyKind;
  minionCount?: number;
  laserCount?: number;
}

export interface BossDef {
  id: BossId;
  nameKey: TKey;
  texture: string;
  hp: number;
  bodyW: number;
  bodyH: number;
  movement: BossMovement;
  entryY: number;
  /** Accent tint for the aura and canvas art. */
  tint: number;
  barColor: number;
  attacks: BossAttackDef[];
}

export const BOSSES: Record<BossId, BossDef> = {
  dreadnought: {
    id: 'dreadnought',
    nameKey: 'boss.dreadnought',
    texture: 'boss-dreadnought',
    hp: 4400,
    bodyW: 280,
    bodyH: 140,
    movement: 'sway',
    entryY: 205,
    tint: 0xb83cff,
    barColor: 0xb84cff,
    attacks: [
      { type: 'aimed', phase: 1, interval: 1650, offset: 900, shots: 3, spread: 0.17, speed: 205, turrets: 2, texture: 'bullet-enemy' },
      { type: 'radial', phase: 2, interval: 2600, offset: 2800, count: 14, speed: 168, texture: 'bullet-enemy-orange' },
      { type: 'aimed', phase: 3, interval: 1000, offset: 600, shots: 5, spread: 0.16, speed: 245, turrets: 2, texture: 'bullet-enemy' },
      { type: 'radial', phase: 3, interval: 1850, offset: 1600, count: 20, speed: 198, texture: 'bullet-enemy-orange' }
    ]
  },
  hydra: {
    id: 'hydra',
    nameKey: 'boss.hydra',
    texture: 'boss-hydra',
    hp: 6800,
    bodyW: 300,
    bodyH: 150,
    movement: 'strafe',
    entryY: 195,
    tint: 0xff7a2b,
    barColor: 0xff8a3d,
    attacks: [
      { type: 'aimed', phase: 1, interval: 1450, offset: 800, shots: 3, spread: 0.2, speed: 215, turrets: 3, texture: 'bullet-enemy-orange' },
      { type: 'wall', phase: 2, interval: 2700, offset: 1800, count: 9, speed: 172, texture: 'bullet-enemy-red' },
      { type: 'spiral', phase: 2, interval: 380, offset: 1200, count: 3, speed: 178, texture: 'bullet-enemy' },
      { type: 'aimed', phase: 3, interval: 900, offset: 500, shots: 5, spread: 0.17, speed: 262, turrets: 3, texture: 'bullet-enemy-orange' },
      { type: 'summon', phase: 3, interval: 6200, offset: 2600, minions: 'kamikaze', minionCount: 3 }
    ]
  },
  warden: {
    id: 'warden',
    nameKey: 'boss.warden',
    texture: 'boss-warden',
    hp: 9200,
    bodyW: 260,
    bodyH: 250,
    movement: 'figure8',
    entryY: 210,
    tint: 0x2bd6b0,
    barColor: 0x2bd6b0,
    attacks: [
      { type: 'radial', phase: 1, interval: 2450, offset: 1000, count: 12, speed: 152, texture: 'bullet-enemy-teal' },
      { type: 'snipe', phase: 1, interval: 3100, offset: 2200 },
      { type: 'spiral', phase: 2, interval: 300, offset: 900, count: 2, speed: 170, texture: 'bullet-enemy-teal' },
      { type: 'wall', phase: 2, interval: 2900, offset: 1700, count: 11, speed: 168, texture: 'bullet-enemy-green' },
      { type: 'laser', phase: 3, interval: 4300, offset: 1100, laserCount: 4 },
      { type: 'radial', phase: 3, interval: 1750, offset: 500, count: 18, speed: 195, texture: 'bullet-enemy-teal' }
    ]
  },
  nexus: {
    id: 'nexus',
    nameKey: 'boss.nexus',
    texture: 'boss-nexus',
    hp: 11800,
    bodyW: 250,
    bodyH: 240,
    movement: 'teleport',
    entryY: 205,
    tint: 0xff45e0,
    barColor: 0xff4fd8,
    attacks: [
      { type: 'aimed', phase: 1, interval: 1200, offset: 800, shots: 7, spread: 0.12, speed: 225, turrets: 2, texture: 'bullet-enemy' },
      { type: 'snipe', phase: 1, interval: 2700, offset: 1800 },
      { type: 'radial', phase: 2, interval: 1950, offset: 1000, count: 18, speed: 185, texture: 'bullet-enemy-orange' },
      { type: 'laser', phase: 2, interval: 3700, offset: 700, laserCount: 3 },
      { type: 'spiral', phase: 3, interval: 250, offset: 600, count: 3, speed: 205, texture: 'bullet-enemy' },
      { type: 'wall', phase: 3, interval: 2300, offset: 1500, count: 13, speed: 195, texture: 'bullet-enemy-red' },
      { type: 'summon', phase: 3, interval: 5200, offset: 2400, minions: 'swayer', minionCount: 2 }
    ]
  },
  overlord: {
    id: 'overlord',
    nameKey: 'boss.overlord',
    texture: 'boss-overlord',
    hp: 14000,
    bodyW: 300,
    bodyH: 180,
    movement: 'sway',
    entryY: 200,
    tint: 0xffd93d,
    barColor: 0xffd93d,
    attacks: [
      { type: 'aimed', phase: 1, interval: 1050, offset: 700, shots: 5, spread: 0.15, speed: 230, turrets: 2, texture: 'bullet-enemy-orange' },
      { type: 'radial', phase: 1, interval: 2250, offset: 1500, count: 16, speed: 180, texture: 'bullet-enemy' },
      { type: 'wall', phase: 2, interval: 2400, offset: 900, count: 11, speed: 185, texture: 'bullet-enemy-red' },
      { type: 'spiral', phase: 2, interval: 260, offset: 1200, count: 3, speed: 200, texture: 'bullet-enemy-yellow' },
      { type: 'laser', phase: 3, interval: 3300, offset: 800, laserCount: 4 },
      { type: 'summon', phase: 3, interval: 5000, offset: 2200, minions: 'kamikaze', minionCount: 3 },
      { type: 'radial', phase: 3, interval: 1550, offset: 500, count: 22, speed: 210, texture: 'bullet-enemy-orange' }
    ]
  }
};

export const BOSS_IDS = Object.keys(BOSSES) as BossId[];
export const CAMPAIGN_BOSS_IDS: BossId[] = ['dreadnought', 'hydra', 'warden', 'nexus'];

export function isBossId(value: string): value is BossId {
  return Object.prototype.hasOwnProperty.call(BOSSES, value);
}
