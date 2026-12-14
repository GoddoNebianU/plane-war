import Phaser from 'phaser';
import { ENEMIES, enemyHp, enemySpeed, type EnemyDef, type EnemyKind } from './content/enemies';

export type PickupKind = 'weapon' | 'shield' | 'bomb';

export interface BulletOptions {
  scale?: number;
  tint?: number;
  pierce?: number;
  splash?: number;
  homing?: boolean;
  /** Lifetime in ms; 0 means until it leaves the screen. */
  life?: number;
  /** Explode into a radial burst after this many ms (bomber shells). */
  burst?: number;
  burstCount?: number;
  bulletSpeed?: number;
}

export class Bullet extends Phaser.Physics.Arcade.Image {
  dmg = 0;
  pierce = 0;
  splash = 0;
  homing = false;
  life = 0;
  burst = 0;
  burstCount = 0;
  bulletSpeed = 0;
  hits = new Set<number>();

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
    options: BulletOptions = {}
  ): void {
    const scale = options.scale ?? 1;
    this.enableBody(true, x, y, true, true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.setAllowGravity(false);
    body.setSize(Math.max(6, 10 * scale), Math.max(6, 10 * scale), true);
    this.setTexture(texture)
      .setScale(scale)
      .setTint(options.tint ?? 0xffffff)
      .setActive(true)
      .setVisible(true)
      .setDepth(52)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(1);
    this.dmg = dmg;
    this.pierce = options.pierce ?? 0;
    this.splash = options.splash ?? 0;
    this.homing = options.homing ?? false;
    this.life = options.life ?? 0;
    this.burst = options.burst ?? 0;
    this.burstCount = options.burstCount ?? 0;
    this.bulletSpeed = options.bulletSpeed ?? Math.hypot(vx, vy);
    this.hits.clear();
    this.setVelocity(vx, vy);
    this.setRotation(Math.atan2(vy, vx) + Math.PI / 2);
  }

  kill(): void {
    this.disableBody(true, true);
  }
}

let nextEnemyUid = 1;

export class Enemy extends Phaser.Physics.Arcade.Image {
  uid = 0;
  kind: EnemyKind = 'diver';
  def: EnemyDef = ENEMIES.diver;
  hp = 1;
  maxHp = 1;
  speed = 100;
  scoreValue = 100;
  xp = 1;
  spawnX = 0;
  age = 0;
  phase = 0;
  amp = 55;
  ampFreq = 1.8;
  targetY = 200;
  fireTimer = 0;
  orbitAngle = 0;
  orbitSpeed = 0;
  orbitCenterX = 0;
  orbitCenterY = 0;
  orbitRadius = 60;
  dir = 1;
  diveVx = 0;
  diveVy = 0;
  mode: 'enter' | 'hold' | 'dive' | 'charge' = 'enter';
  telegraphing = false;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'enemy-diver');
  }

  resetEnemy(kind: EnemyKind, x: number, y: number, hpMult: number, speedMult: number): void {
    const def = ENEMIES[kind];
    this.uid = nextEnemyUid++;
    this.kind = kind;
    this.def = def;
    this.hp = this.maxHp = enemyHp(def, hpMult);
    this.speed = enemySpeed(def, speedMult);
    this.scoreValue = def.score;
    this.xp = def.xp;
    this.spawnX = x;
    this.age = 0;
    this.phase = Math.random() * Math.PI * 2;
    this.amp = 52 + Math.random() * 44;
    this.ampFreq = 1.5 + Math.random() * 0.7;
    this.fireTimer = def.fireInterval * (0.55 + Math.random() * 0.6);
    this.mode = 'enter';
    this.telegraphing = false;
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.diveVx = 0;
    this.diveVy = 0;
    this.orbitAngle = Math.random() * Math.PI * 2;
    this.orbitCenterX = x;
    this.orbitCenterY = -40;
    this.orbitRadius = 46 + Math.random() * 26;
    this.orbitSpeed = (0.0009 + Math.random() * 0.0004) * (Math.random() < 0.5 ? -1 : 1);
    this.targetY =
      def.movement === 'hold'
        ? 150 + Math.random() * 110
        : def.movement === 'snipe'
          ? 110 + Math.random() * 70
          : def.movement === 'drift'
            ? 120 + Math.random() * 110
            : def.movement === 'strafe'
              ? 130 + Math.random() * 80
              : def.movement === 'lancer'
                ? 150 + Math.random() * 90
                : 0;

    this.enableBody(true, x, y, true, true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.setAllowGravity(false);
    this.setTexture(def.texture)
      .setActive(true)
      .setVisible(true)
      .setAlpha(1)
      .setScale(def.scale)
      .setDepth(30)
      .clearTint()
      .setRotation(0)
      .setBlendMode(Phaser.BlendModes.NORMAL);
    this.setVelocity(0, 0);
    const radius = def.hitRadius;
    body.setCircle(radius, this.width / 2 - radius, this.height / 2 - radius);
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
