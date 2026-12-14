import type { TKey } from '../i18n';

export type UpgradeId =
  | 'power'
  | 'rapid'
  | 'thruster'
  | 'pierce'
  | 'crit'
  | 'aegis'
  | 'stockpile'
  | 'life'
  | 'magnet'
  | 'surge';

export interface UpgradeDef {
  id: UpgradeId;
  nameKey: TKey;
  descKey: TKey;
  accent: number;
  maxStacks: number;
}

export const UPGRADES: Record<UpgradeId, UpgradeDef> = {
  power: {
    id: 'power',
    nameKey: 'upgrade.power',
    descKey: 'upgrade.power.desc',
    accent: 0xff6a8a,
    maxStacks: 4
  },
  rapid: {
    id: 'rapid',
    nameKey: 'upgrade.rapid',
    descKey: 'upgrade.rapid.desc',
    accent: 0x39f5ff,
    maxStacks: 4
  },
  thruster: {
    id: 'thruster',
    nameKey: 'upgrade.thruster',
    descKey: 'upgrade.thruster.desc',
    accent: 0x5affa8,
    maxStacks: 3
  },
  pierce: {
    id: 'pierce',
    nameKey: 'upgrade.pierce',
    descKey: 'upgrade.pierce.desc',
    accent: 0xd6ff8a,
    maxStacks: 2
  },
  crit: {
    id: 'crit',
    nameKey: 'upgrade.crit',
    descKey: 'upgrade.crit.desc',
    accent: 0xffd93d,
    maxStacks: 3
  },
  aegis: {
    id: 'aegis',
    nameKey: 'upgrade.aegis',
    descKey: 'upgrade.aegis.desc',
    accent: 0x8ff6ff,
    maxStacks: 1
  },
  stockpile: {
    id: 'stockpile',
    nameKey: 'upgrade.stockpile',
    descKey: 'upgrade.stockpile.desc',
    accent: 0xffa53d,
    maxStacks: 2
  },
  life: {
    id: 'life',
    nameKey: 'upgrade.life',
    descKey: 'upgrade.life.desc',
    accent: 0xff5c7a,
    maxStacks: 2
  },
  magnet: {
    id: 'magnet',
    nameKey: 'upgrade.magnet',
    descKey: 'upgrade.magnet.desc',
    accent: 0xc6a6ff,
    maxStacks: 1
  },
  surge: {
    id: 'surge',
    nameKey: 'upgrade.surge',
    descKey: 'upgrade.surge.desc',
    accent: 0xff9bf0,
    maxStacks: 2
  }
};

export const UPGRADE_IDS = Object.keys(UPGRADES) as UpgradeId[];
