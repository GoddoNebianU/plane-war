import Phaser from 'phaser';

export type EnemyKind = 'diver' | 'swayer' | 'gunner' | 'kamikaze';
export type PickupKind = 'weapon' | 'shield' | 'bomb';

export class Bullet extends Phaser.Physics.Arcade.Image {
  dmg = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'bullet-player');
  }

  fire(
    x: number,
    y: number,
    vx: number,
    vy: number,
    texture: string,
    dmg: number,
    scale = 1,
    tint = 0xffffff
  ): void {
    this.enableBody(true, x, y, true, true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.setAllowGravity(false);
    body.setSize(10, 10, true);
    this.setTexture(texture)
      .setScale(scale)
      .setTint(tint)
      .setActive(true)
      .setVisible(true)
      .setDepth(52)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(1);
    this.dmg = dmg;
    this.setVelocity(vx, vy);
    this.setRotation(Math.atan2(vy, vx) + Math.PI / 2);
  }

  kill(): void {
    this.disableBody(true, true);
  }
}

export class Enemy extends Phaser.Physics.Arcade.Image {
  kind: EnemyKind = 'diver';
  hp = 1;
  maxHp = 1;
  speed = 100;
  scoreValue = 100;
  spawnX = 0;
  age = 0;
  amp = 60;
  ampFreq = 2;
  phase = 0;
  targetY = 200;
  fireAt = 0;
  mode: 'enter' | 'hold' | 'dive' = 'enter';
  diveVx = 0;
  diveVy = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'enemy-diver');
  }

  resetEnemy(kind: EnemyKind, x: number, y: number, wave: number): void {
    this.kind = kind;
    this.hp = this.maxHp = enemyHp(kind, wave);
    this.speed = enemySpeed(kind, wave);
    this.scoreValue = enemyScore(kind);
    this.spawnX = x;
    this.age = 0;
    this.fireAt = kind === 'gunner' ? 900 : kind === 'swayer' ? 1700 : 999999;
    this.mode = 'enter';
    this.targetY = kind === 'gunner' ? 150 + Math.random() * 110 : 0;
    this.amp = kind === 'swayer' ? 55 + Math.random() * 65 : 0;
    this.ampFreq = 1.6 + Math.random() * 1.1;
    this.phase = Math.random() * Math.PI * 2;
    this.diveVx = 0;
    this.diveVy = 0;

    this.enableBody(true, x, y, true, true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.setAllowGravity(false);
    this.setTexture(`enemy-${kind}`)
      .setActive(true)
      .setVisible(true)
      .setAlpha(1)
      .setScale(1)
      .setDepth(30)
      .clearTint()
      .setRotation(0)
      .setBlendMode(Phaser.BlendModes.NORMAL);
    this.setVelocity(0, 0);

    switch (kind) {
      case 'diver':
        body.setCircle(15, 10, 12);
        break;
      case 'swayer':
        body.setCircle(17, 12, 7);
        break;
      case 'gunner':
        body.setCircle(23, 10, 6);
        break;
      case 'kamikaze':
        body.setCircle(11, 7, 15);
        break;
    }
  }

  kill(): void {
    this.disableBody(true, true);
  }
}

export class Pickup extends Phaser.Physics.Arcade.Image {
  kind: PickupKind = 'weapon';
  baseX = 0;
  age = 0;
  driftSpeed = 70;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'pickup-w');
  }

  resetPickup(kind: PickupKind, x: number, y: number): void {
    const texture = kind === 'weapon' ? 'pickup-w' : kind === 'shield' ? 'pickup-s' : 'pickup-b';
    this.kind = kind;
    this.baseX = x;
    this.age = 0;
    this.driftSpeed = 58 + Math.random() * 30;
    this.enableBody(true, x, y, true, true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.setAllowGravity(false);
    body.setCircle(18, 5, 5);
    this.setTexture(texture)
      .setActive(true)
      .setVisible(true)
      .setDepth(24)
      .setScale(1)
      .setAlpha(1)
      .setRotation(0)
      .clearTint();
    this.setVelocity(0, 0);
  }

  kill(): void {
    this.disableBody(true, true);
  }
}

export function enemyHp(kind: EnemyKind, wave: number): number {
  const scale = 1 + Math.max(0, wave - 1) * 0.13;
  switch (kind) {
    case 'diver':
      return Math.round(18 * scale);
    case 'swayer':
      return Math.round(26 * scale);
    case 'gunner':
      return Math.round(95 * scale);
    case 'kamikaze':
      return Math.round(16 * scale);
  }
}

export function enemySpeed(kind: EnemyKind, wave: number): number {
  const boost = Math.min(70, Math.max(0, wave - 1) * 9);
  switch (kind) {
    case 'diver':
      return 115 + boost;
    case 'swayer':
      return 70 + boost * 0.55;
    case 'gunner':
      return 70 + boost * 0.3;
    case 'kamikaze':
      return 150 + boost;
  }
}

export function enemyScore(kind: EnemyKind): number {
  switch (kind) {
    case 'diver':
      return 100;
    case 'swayer':
      return 150;
    case 'gunner':
      return 350;
    case 'kamikaze':
      return 130;
  }
}
