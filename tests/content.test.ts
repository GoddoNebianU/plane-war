import { describe, expect, test } from 'bun:test';
import { BOSSES, BOSS_IDS, CAMPAIGN_BOSS_IDS, type BossAttackType } from '../src/content/bosses';
import { ENEMIES, ENEMY_KINDS } from '../src/content/enemies';
import { LEVELS, SECTORS, TOTAL_LEVELS, bossLevelIds } from '../src/content/levels';
import { EVOLUTIONS, EVOLUTION_IDS, WEAPONS, WEAPON_IDS } from '../src/content/weapons';
import { UPGRADES, UPGRADE_IDS } from '../src/content/upgrades';
import { hasTranslation, translationLangs, type TKey } from '../src/i18n';

const ATTACK_TYPES: BossAttackType[] = [
  'aimed',
  'radial',
  'wall',
  'spiral',
  'snipe',
  'laser',
  'summon'
];
const FORMATIONS = ['line', 'vee', 'sides', 'arc', 'random'];

function expectPair(key: TKey): void {
  const [en, zh] = translationLangs(key);
  expect(en.length).toBeGreaterThan(1);
  expect(zh.length).toBeGreaterThan(0);
}

describe('campaign content', () => {
  test('has at least 20 sequential levels across four sectors', () => {
    expect(LEVELS.length).toBeGreaterThanOrEqual(20);
    expect(TOTAL_LEVELS).toBe(LEVELS.length);
    LEVELS.forEach((level, index) => {
      expect(level.id).toBe(index + 1);
      expect(level.sector).toBeGreaterThanOrEqual(1);
      expect(level.sector).toBeLessThanOrEqual(SECTORS.length);
    });
  });

  test('every level is playable data: waves, formations, enemies, stars', () => {
    for (const level of LEVELS) {
      expect(hasTranslation(level.nameKey)).toBe(true);
      expectPair(level.nameKey);
      expect(level.waves.length).toBeGreaterThanOrEqual(3);
      expect(level.hpMult).toBeGreaterThan(0);
      expect(level.speedMult).toBeGreaterThan(0);
      expect(level.star3).toBeGreaterThan(level.star2);
      expect(level.star2).toBeGreaterThan(0);
      for (const wave of level.waves) {
        expect(wave.gap).toBeGreaterThanOrEqual(500);
        expect(wave.groups.length).toBeGreaterThan(0);
        for (const group of wave.groups) {
          expect(ENEMY_KINDS).toContain(group.kind);
          expect(FORMATIONS).toContain(group.formation);
          expect(group.count).toBeGreaterThan(0);
          expect(group.count).toBeLessThanOrEqual(8);
        }
      }
      if (level.bossId) {
        expect(BOSS_IDS).toContain(level.bossId);
      }
    }
  });

  test('difficulty ramps and bosses sit at the sector intervals', () => {
    expect(bossLevelIds()).toEqual([6, 12, 18, 24]);
    for (let i = 1; i < LEVELS.length; i++) {
      expect(LEVELS[i].hpMult).toBeGreaterThanOrEqual(LEVELS[i - 1].hpMult);
      expect(LEVELS[i].speedMult).toBeGreaterThanOrEqual(LEVELS[i - 1].speedMult);
    }
    const used = new Set(LEVELS.map((level) => level.bossId).filter(Boolean));
    for (const id of CAMPAIGN_BOSS_IDS) expect(used.has(id)).toBe(true);
  });

  test('level names are unique and every sector is translated', () => {
    const names = new Set(LEVELS.map((level) => translationLangs(level.nameKey)[0]));
    expect(names.size).toBe(LEVELS.length);
    expect(SECTORS.length).toBe(4);
    for (const sector of SECTORS) expectPair(sector);
  });
});

describe('enemy roster', () => {
  test('has 10+ regular types with unique visuals', () => {
    expect(ENEMY_KINDS.length).toBeGreaterThanOrEqual(10);
    const textures = new Set(ENEMY_KINDS.map((kind) => ENEMIES[kind].texture));
    expect(textures.size).toBe(ENEMY_KINDS.length);
    const colors = new Set(ENEMY_KINDS.map((kind) => ENEMIES[kind].tint));
    expect(colors.size).toBe(ENEMY_KINDS.length);
  });

  test('each enemy has distinct behavior and valid stats', () => {
    const signatures = new Set<string>();
    for (const kind of ENEMY_KINDS) {
      const def = ENEMIES[kind];
      expectPair(def.nameKey);
      expect(def.hp).toBeGreaterThan(0);
      expect(def.speed).toBeGreaterThan(0);
      expect(def.score).toBeGreaterThan(0);
      expect(def.xp).toBeGreaterThan(0);
      expect(def.hitRadius).toBeGreaterThan(0);
      expect(def.dropChance).toBeGreaterThanOrEqual(0);
      expect(def.dropChance).toBeLessThanOrEqual(1);
      expect(def.fireInterval).toBeGreaterThan(0);
      if (def.attack !== 'none' && def.attack !== 'summon') {
        expect(def.bullet.count).toBeGreaterThan(0);
        expect(def.bullet.speed).toBeGreaterThan(0);
      }
      const signature = [
        def.movement,
        def.attack,
        def.bullet.texture,
        def.bullet.count,
        def.splitOnDeath ? 'split' : ''
      ].join('|');
      expect(signatures.has(signature)).toBe(false);
      signatures.add(signature);
    }
  });

  test('every enemy appears in the campaign or endless intro list', () => {
    const used = new Set(LEVELS.flatMap((level) => level.waves.flatMap((wave) => wave.groups.map((group) => group.kind))));
    for (const kind of ENEMY_KINDS) expect(used.has(kind)).toBe(true);
  });
});

describe('boss roster', () => {
  test('has four campaign bosses plus an endless boss', () => {
    expect(BOSS_IDS.length).toBeGreaterThanOrEqual(4);
    expect(CAMPAIGN_BOSS_IDS.length).toBe(4);
    for (const id of CAMPAIGN_BOSS_IDS) expect(BOSSES[id]).toBeDefined();
  });

  test('bosses are visually and behaviorally distinct', () => {
    const textures = new Set(BOSS_IDS.map((id) => BOSSES[id].texture));
    expect(textures.size).toBe(BOSS_IDS.length);
    const patterns = new Set(
      BOSS_IDS.map((id) => BOSSES[id].movement + '|' + BOSSES[id].attacks.map((a) => a.type).join(','))
    );
    expect(patterns.size).toBe(BOSS_IDS.length);
    for (const id of BOSS_IDS) {
      const def = BOSSES[id];
      expectPair(def.nameKey);
      expect(def.hp).toBeGreaterThan(0);
      expect(def.bodyW).toBeGreaterThan(0);
      expect(def.bodyH).toBeGreaterThan(0);
      expect(def.attacks.length).toBeGreaterThanOrEqual(2);
      const types = new Set(def.attacks.map((attack) => attack.type));
      expect(types.size).toBeGreaterThanOrEqual(2);
      for (const attack of def.attacks) {
        expect(ATTACK_TYPES).toContain(attack.type);
        expect([1, 2, 3]).toContain(attack.phase);
        expect(attack.interval).toBeGreaterThan(0);
        expect(attack.offset).toBeGreaterThanOrEqual(0);
        if (attack.type === 'summon') expect(attack.minions).toBeDefined();
        if (attack.type === 'laser') expect(attack.laserCount ?? 0).toBeGreaterThan(0);
      }
    }
  });
});

describe('weapons', () => {
  test('has 5+ weapons, each with two evolution branches', () => {
    expect(WEAPON_IDS.length).toBeGreaterThanOrEqual(5);
    expect(EVOLUTION_IDS.length).toBeGreaterThanOrEqual(10);
    for (const id of WEAPON_IDS) {
      const weapon = WEAPONS[id];
      expectPair(weapon.nameKey);
      expectPair(weapon.shortKey);
      expectPair(weapon.descKey);
      expect(weapon.tiers.length).toBe(3);
      expect(weapon.evolutions.length).toBe(2);
      for (const tier of weapon.tiers) {
        expect(tier.fireInterval).toBeGreaterThan(0);
        expect(tier.damage).toBeGreaterThan(0);
        expect(tier.projectiles).toBeGreaterThan(0);
        expect(tier.speed).toBeGreaterThan(0);
        expect(tier.bulletTexture.length).toBeGreaterThan(0);
      }
      const evoIds = new Set<string>();
      for (const evo of weapon.evolutions) {
        expect(evo.parent).toBe(id);
        expect(evoIds.has(evo.id)).toBe(false);
        evoIds.add(evo.id);
        expectPair(evo.nameKey);
        expectPair(evo.descKey);
        expect(EVOLUTIONS[evo.id]).toBe(evo);
      }
      expect(evoIds.size).toBe(2);
    }
  });

  test('weapon unlock levels are ordered and inside the campaign', () => {
    const unlocks = WEAPON_IDS.map((id) => WEAPONS[id].unlockLevel).sort((a, b) => a - b);
    expect(unlocks[0]).toBe(1);
    for (const value of unlocks) {
      expect(value).toBeGreaterThanOrEqual(1);
      expect(value).toBeLessThanOrEqual(TOTAL_LEVELS);
    }
    for (let i = 1; i < unlocks.length; i++) expect(unlocks[i]).toBeGreaterThan(unlocks[i - 1]);
  });

  test('evolution mechanics differ from their parent tier', () => {
    for (const id of WEAPON_IDS) {
      const weapon = WEAPONS[id];
      for (const evo of weapon.evolutions) {
        const base = weapon.tiers[2];
        const signature = (tier: typeof base) =>
          [tier.damage, tier.projectiles, tier.spread, tier.pierce, tier.drones, tier.droneIntercept, tier.homing, tier.splash].join('|');
        expect(signature(evo.tier)).not.toBe(signature(base));
      }
    }
  });
});

describe('upgrades', () => {
  test('are unique, capped, and translated', () => {
    expect(UPGRADE_IDS.length).toBeGreaterThanOrEqual(8);
    for (const id of UPGRADE_IDS) {
      const upgrade = UPGRADES[id];
      expectPair(upgrade.nameKey);
      expectPair(upgrade.descKey);
      expect(upgrade.maxStacks).toBeGreaterThan(0);
    }
  });
});
