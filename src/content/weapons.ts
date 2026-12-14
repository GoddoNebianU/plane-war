import type { TKey } from '../i18n';

export type WeaponId = 'pulse' | 'spread' | 'homing' | 'beam' | 'orbit';

export type EvolutionId =
  | 'pulse_lance'
  | 'pulse_cyclone'
  | 'spread_nova'
  | 'spread_flechette'
  | 'homing_swarm'
  | 'homing_siege'
  | 'beam_prism'
  | 'beam_rail'
  | 'orbit_ring'
  | 'orbit_bastion';

export interface WeaponTier {
  fireInterval: number;
  damage: number;
  projectiles: number;
  /** 0 fires parallel lanes; > 0 fans the projectiles across this many radians. */
  spread: number;
  speed: number;
  pierce: number;
  splash: number;
  homing: boolean;
  bulletTexture: string;
  bulletScale: number;
  /** Number of orbiting drones; drones fire for orbit weapons. */
  drones: number;
  /** Bastion drones shoot down enemy bullets that pass close to them. */
  droneIntercept: boolean;
}

export interface EvolutionDef {
  id: EvolutionId;
  parent: WeaponId;
  nameKey: TKey;
  descKey: TKey;
  accent: number;
  tier: WeaponTier;
}

export interface WeaponDef {
  id: WeaponId;
  nameKey: TKey;
  shortKey: TKey;
  descKey: TKey;
  iconKey: string;
  accent: number;
  /** Campaign level that unlocks the weapon in mission select. */
  unlockLevel: number;
  tiers: [WeaponTier, WeaponTier, WeaponTier];
  evolutions: [EvolutionDef, EvolutionDef];
}

const tier = (
  fireInterval: number,
  damage: number,
  projectiles: number,
  spread: number,
  speed: number,
  bulletTexture: string,
  extra: Partial<WeaponTier> = {}
): WeaponTier => ({
  fireInterval,
  damage,
  projectiles,
  spread,
  speed,
  pierce: 0,
  splash: 0,
  homing: false,
  bulletTexture,
  bulletScale: 1,
  drones: 0,
  droneIntercept: false,
  ...extra
});

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  pulse: {
    id: 'pulse',
    nameKey: 'weapon.pulse',
    shortKey: 'weapon.pulse.short',
    descKey: 'weapon.pulse.desc',
    iconKey: 'icon-pulse',
    accent: 0x39f5ff,
    unlockLevel: 1,
    tiers: [
      tier(130, 20, 1, 0, 950, 'bullet-player'),
      tier(115, 22, 2, 0, 980, 'bullet-player'),
      tier(100, 24, 3, 0, 1010, 'bullet-player')
    ],
    evolutions: [
      {
        id: 'pulse_lance',
        parent: 'pulse',
        nameKey: 'evo.pulse_lance',
        descKey: 'evo.pulse_lance.desc',
        accent: 0x9ff6ff,
        tier: tier(185, 42, 2, 0, 1250, 'bullet-player-lance', { pierce: 5, bulletScale: 1.15 })
      },
      {
        id: 'pulse_cyclone',
        parent: 'pulse',
        nameKey: 'evo.pulse_cyclone',
        descKey: 'evo.pulse_cyclone.desc',
        accent: 0x8affd9,
        tier: tier(105, 17, 2, 0.34, 900, 'bullet-player')
      }
    ]
  },
  spread: {
    id: 'spread',
    nameKey: 'weapon.spread',
    shortKey: 'weapon.spread.short',
    descKey: 'weapon.spread.desc',
    iconKey: 'icon-spread',
    accent: 0x5affa8,
    unlockLevel: 2,
    tiers: [
      tier(300, 17, 3, 0.24, 760, 'bullet-pellet'),
      tier(280, 18, 4, 0.4, 780, 'bullet-pellet'),
      tier(250, 19, 5, 0.52, 800, 'bullet-pellet')
    ],
    evolutions: [
      {
        id: 'spread_nova',
        parent: 'spread',
        nameKey: 'evo.spread_nova',
        descKey: 'evo.spread_nova.desc',
        accent: 0xffd93d,
        tier: tier(320, 23, 7, 0.85, 720, 'bullet-pellet', { bulletScale: 1.1 })
      },
      {
        id: 'spread_flechette',
        parent: 'spread',
        nameKey: 'evo.spread_flechette',
        descKey: 'evo.spread_flechette.desc',
        accent: 0xbff8ff,
        tier: tier(215, 24, 5, 0.26, 1280, 'bullet-needle', { pierce: 2 })
      }
    ]
  },
  homing: {
    id: 'homing',
    nameKey: 'weapon.homing',
    shortKey: 'weapon.homing.short',
    descKey: 'weapon.homing.desc',
    iconKey: 'icon-homing',
    accent: 0xffa53d,
    unlockLevel: 5,
    tiers: [
      tier(470, 34, 1, 0, 390, 'bullet-missile', { homing: true, splash: 30 }),
      tier(435, 34, 2, 0, 400, 'bullet-missile', { homing: true, splash: 30 }),
      tier(400, 36, 3, 0, 410, 'bullet-missile', { homing: true, splash: 32 })
    ],
    evolutions: [
      {
        id: 'homing_swarm',
        parent: 'homing',
        nameKey: 'evo.homing_swarm',
        descKey: 'evo.homing_swarm.desc',
        accent: 0xffc46b,
        tier: tier(510, 27, 4, 0, 430, 'bullet-missile', { homing: true, splash: 26, bulletScale: 0.9 })
      },
      {
        id: 'homing_siege',
        parent: 'homing',
        nameKey: 'evo.homing_siege',
        descKey: 'evo.homing_siege.desc',
        accent: 0xff6a3d,
        tier: tier(820, 110, 1, 0, 310, 'bullet-torpedo', {
          homing: true,
          splash: 92,
          bulletScale: 1.4,
          pierce: 1
        })
      }
    ]
  },
  beam: {
    id: 'beam',
    nameKey: 'weapon.beam',
    shortKey: 'weapon.beam.short',
    descKey: 'weapon.beam.desc',
    iconKey: 'icon-beam',
    accent: 0xff4fd8,
    unlockLevel: 9,
    tiers: [
      tier(600, 44, 1, 0, 1580, 'bullet-beam', { pierce: 3, bulletScale: 1.25 }),
      tier(560, 48, 1, 0, 1600, 'bullet-beam', { pierce: 4, bulletScale: 1.35 }),
      tier(520, 52, 1, 0, 1620, 'bullet-beam', { pierce: 6, bulletScale: 1.5 })
    ],
    evolutions: [
      {
        id: 'beam_prism',
        parent: 'beam',
        nameKey: 'evo.beam_prism',
        descKey: 'evo.beam_prism.desc',
        accent: 0xffb3f3,
        tier: tier(610, 35, 3, 0.2, 1520, 'bullet-beam', { pierce: 3, bulletScale: 1.2 })
      },
      {
        id: 'beam_rail',
        parent: 'beam',
        nameKey: 'evo.beam_rail',
        descKey: 'evo.beam_rail.desc',
        accent: 0xffffff,
        tier: tier(940, 155, 1, 0, 1950, 'bullet-rail', { pierce: 99, bulletScale: 1.6 })
      }
    ]
  },
  orbit: {
    id: 'orbit',
    nameKey: 'weapon.orbit',
    shortKey: 'weapon.orbit.short',
    descKey: 'weapon.orbit.desc',
    iconKey: 'icon-orbit',
    accent: 0x9dff5c,
    unlockLevel: 14,
    tiers: [
      tier(175, 12, 1, 0, 720, 'bullet-drone', { drones: 2 }),
      tier(162, 13, 1, 0, 740, 'bullet-drone', { drones: 3 }),
      tier(150, 14, 1, 0, 760, 'bullet-drone', { drones: 4 })
    ],
    evolutions: [
      {
        id: 'orbit_ring',
        parent: 'orbit',
        nameKey: 'evo.orbit_ring',
        descKey: 'evo.orbit_ring.desc',
        accent: 0xd6ff8a,
        tier: tier(145, 13, 1, 0, 780, 'bullet-drone', { drones: 4, bulletScale: 1.15 })
      },
      {
        id: 'orbit_bastion',
        parent: 'orbit',
        nameKey: 'evo.orbit_bastion',
        descKey: 'evo.orbit_bastion.desc',
        accent: 0x5affa8,
        tier: tier(215, 19, 1, 0, 700, 'bullet-drone', {
          drones: 2,
          droneIntercept: true,
          bulletScale: 1.4
        })
      }
    ]
  }
};

export const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];

export const EVOLUTIONS: Record<EvolutionId, EvolutionDef> = (() => {
  const out = {} as Record<EvolutionId, EvolutionDef>;
  for (const weapon of Object.values(WEAPONS)) {
    for (const evo of weapon.evolutions) out[evo.id] = evo;
  }
  return out;
})();

export const EVOLUTION_IDS = Object.keys(EVOLUTIONS) as EvolutionId[];

export function isWeaponId(value: string): value is WeaponId {
  return Object.prototype.hasOwnProperty.call(WEAPONS, value);
}

export function isEvolutionId(value: string): value is EvolutionId {
  return Object.prototype.hasOwnProperty.call(EVOLUTIONS, value);
}

export function currentTier(
  weapon: WeaponDef,
  levelIndex: number,
  evolution?: EvolutionId
): WeaponTier {
  if (evolution) return EVOLUTIONS[evolution].tier;
  return weapon.tiers[Math.max(0, Math.min(weapon.tiers.length - 1, levelIndex))];
}

/** Which campaign level unlocks each weapon (levels are 1-based). */
export function unlockedWeapons(unlockedLevel: number): WeaponId[] {
  return WEAPON_IDS.filter((id) => WEAPONS[id].unlockLevel <= unlockedLevel);
}
