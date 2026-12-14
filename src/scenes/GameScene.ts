import Phaser from 'phaser';
import gsap from 'gsap';
import { clamp, random, shuffle } from 'lodash-es';
import { createNoise2D } from 'simplex-noise';
import { audio } from '../audio';
import { GAME_HEIGHT, GAME_WIDTH, createBackground, type Background } from '../background';
import { Bullet, Enemy, Pickup, type PickupKind } from '../entities';
import { onLangChange, t, type TKey } from '../i18n';
import { addText, makeButton, makeLangToggle, setButtonLabel, textStyle } from '../ui';
import { BOSSES, BOSS_IDS, type BossAttackDef, type BossDef } from '../content/bosses';
import type { EnemyKind } from '../content/enemies';
import {
  TOTAL_LEVELS,
  endlessPool,
  getLevel,
  type Formation,
  type LevelDef,
  type SpawnGroup,
  type WaveDef
} from '../content/levels';
import { UPGRADES, type UpgradeId } from '../content/upgrades';
import {
  WEAPONS,
  currentTier,
  type EvolutionDef,
  type EvolutionId,
  type WeaponDef,
  type WeaponId,
  type WeaponTier
} from '../content/weapons';
import {
  loadProgress,
  recordEndlessResult,
  recordLevelResult,
  saveProgress,
  setProgressWeapon,
  type Progress
} from '../progress';

const W = GAME_WIDTH;
const H = GAME_HEIGHT;
const PLAYER_SPEED = 440;
const MAX_ENEMY_BULLETS = 420;
const DRONE_RADIUS = 52;
const PAGE = 3;

interface DebugWindow extends Window {
  __NEON_DEBUG?: unknown;
}

export interface GameSceneData {
  mode?: 'campaign' | 'endless';
  levelId?: number;
  weaponId?: WeaponId;
}

type GameState = 'playing' | 'paused' | 'upgrade' | 'gameover' | 'victory';
type Phase = 'intro' | 'intermission' | 'active' | 'bossWarning' | 'boss' | 'complete';
type RunMode = 'campaign' | 'endless';
type DraftChoice =
  | { kind: 'weapon' }
  | { kind: 'evolution'; evo: EvolutionDef }
  | { kind: 'module'; upgrade: (typeof UPGRADES)[UpgradeId] };

interface SpawnEntry {
  at: number;
  kind: EnemyKind;
  x: number;
  y: number;
  hpFraction: number;
}

interface FloatingText {
  txt: Phaser.GameObjects.Text;
  life: number;
  maxLife: number;
  vy: number;
  key?: TKey;
  vars?: Record<string, string | number>;
}

interface PointerDrag {
  active: boolean;
  offsetX: number;
  offsetY: number;
  targetX: number;
  targetY: number;
}

interface RunStats {
  fireRateMult: number;
  damageMult: number;
  moveSpeedMult: number;
  bonusPierce: number;
  critChance: number;
  magnet: boolean;
}

interface BossLaser {
  activeUntil: number;
  fireAt: number;
  angles: number[];
  originX: number;
  originY: number;
}

export class GameScene extends Phaser.Scene {
  private bg!: Background;
  private noise = createNoise2D();

  private mode: RunMode = 'campaign';
  private levelId = 1;
  private level!: LevelDef;
  private weaponId: WeaponId = 'pulse';
  private weapon!: WeaponDef;
  private weaponLevel = 0;
  private evolutionId?: EvolutionId;
  private progress!: Progress;
  private runBest = 0;

  private player!: Phaser.Physics.Arcade.Image;
  private playerGlow!: Phaser.GameObjects.Image;
  private flameL!: Phaser.GameObjects.Image;
  private flameR!: Phaser.GameObjects.Image;
  private shieldRing!: Phaser.GameObjects.Image;
  private drones: Phaser.GameObjects.Image[] = [];
  private droneFireAt: number[] = [];
  private droneSoundAt = 0;

  private playerBullets!: Phaser.Physics.Arcade.Group;
  private enemyBullets!: Phaser.Physics.Arcade.Group;
  private enemies!: Phaser.Physics.Arcade.Group;
  private pickups!: Phaser.Physics.Arcade.Group;

  private boomFx!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparkFx!: Phaser.GameObjects.Particles.ParticleEmitter;
  private trailFx!: Phaser.GameObjects.Particles.ParticleEmitter;
  private flarePool: Phaser.GameObjects.Image[] = [];
  private ringPool: Phaser.GameObjects.Image[] = [];
  private flareIndex = 0;
  private ringIndex = 0;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;

  private state: GameState = 'playing';
  private phase: Phase = 'intro';
  private gameTime = 0;
  private score = 0;
  private highScore = 0;
  private newRecord = false;
  private lives = 3;
  private bombs = 3;
  private shield = false;
  private invulnUntil = 0;
  private nextFire = 0;
  private lastShotSfx = 0;
  private bombCooldownUntil = 0;
  private combo = 0;
  private multiplier = 1;
  private comboExpire = 0;
  private kills = 0;
  private shotCounter = 0;

  private stats: RunStats = {
    fireRateMult: 1,
    damageMult: 1,
    moveSpeedMult: 1,
    bonusPierce: 0,
    critChance: 0,
    magnet: false
  };
  private upgradeStacks: Partial<Record<UpgradeId, number>> = {};

  private xp = 0;
  private xpNext = 7;
  private draftCount = 0;
  private draftPanel?: Phaser.GameObjects.Container;
  private draftChoices: DraftChoice[] = [];

  private waveIndex = -1;
  private wave = 0;
  private phaseTimer = 0;
  private pendingSpawns: SpawnEntry[] = [];
  private hpScale = 1;
  private speedScale = 1;
  private bossIndex = 0;

  private bossDef?: BossDef;
  private bossHpScale = 1;
  private boss?: Phaser.Physics.Arcade.Image;
  private bossAura?: Phaser.GameObjects.Image;
  private bossCollider?: Phaser.Physics.Arcade.Collider;
  private bossTouch?: Phaser.Physics.Arcade.Collider;
  private bossAlive = false;
  private bossEntering = false;
  private bossHp = 0;
  private bossMaxHp = 0;
  private bossPhase = 0;
  private bossAttackNext: number[] = [];
  private radialAngle = 0;
  private spiralAngle = 0;
  private teleportAt = 0;
  private bossBarColor = 0xb84cff;
  private laserG?: Phaser.GameObjects.Graphics;
  private laser?: BossLaser;

  private pointer: PointerDrag = { active: false, offsetX: 0, offsetY: 0, targetX: W / 2, targetY: H - 140 };

  private levelText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private highText!: Phaser.GameObjects.Text;
  private subText!: Phaser.GameObjects.Text;
  private weaponText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private shieldText!: Phaser.GameObjects.Text;
  private lifeIcons: Phaser.GameObjects.Image[] = [];
  private xpG!: Phaser.GameObjects.Graphics;
  private bossBarG!: Phaser.GameObjects.Graphics;
  private bossName!: Phaser.GameObjects.Text;
  private bombG!: Phaser.GameObjects.Graphics;
  private bombLabelText!: Phaser.GameObjects.Text;
  private bombCountText!: Phaser.GameObjects.Text;
  private bombButton!: Phaser.GameObjects.Container;
  private pauseText!: Phaser.GameObjects.Text;
  private soundText!: Phaser.GameObjects.Text;
  private banner!: Phaser.GameObjects.Text;
  private warningGroup!: Phaser.GameObjects.Container;
  private hint!: Phaser.GameObjects.Text;
  private pausePanel?: Phaser.GameObjects.Container;
  private endPanel?: Phaser.GameObjects.Container;
  private warningTitle!: Phaser.GameObjects.Text;
  private warningSub!: Phaser.GameObjects.Text;
  private bannerKey?: TKey;
  private bannerVars?: Record<string, string | number>;
  private panelRefresh?: () => void;
  private langUnsub?: () => void;
  private endReady = false;
  private endKind: 'clear' | 'fail' | 'endless' = 'clear';
  private completionPending = false;
  private floatPool: FloatingText[] = [];
  private floatIndex = 0;

  constructor() {
    super('Game');
  }

  create(data?: GameSceneData): void {
    this.physics.resume();
    this.time.paused = false;
    this.tweens.resumeAll();
    this.state = 'playing';
    this.phase = 'intro';
    this.gameTime = 0;
    this.score = 0;
    this.newRecord = false;
    this.lives = 3;
    this.bombs = 3;
    this.shield = false;
    this.invulnUntil = 0;
    this.nextFire = 0;
    this.lastShotSfx = 0;
    this.bombCooldownUntil = 0;
    this.combo = 0;
    this.multiplier = 1;
    this.comboExpire = 0;
    this.kills = 0;
    this.shotCounter = 0;
    this.stats = {
      fireRateMult: 1,
      damageMult: 1,
      moveSpeedMult: 1,
      bonusPierce: 0,
      critChance: 0,
      magnet: false
    };
    this.upgradeStacks = {};
    this.xp = 0;
    this.xpNext = 7;
    this.draftCount = 0;
    this.draftPanel = undefined;
    this.draftChoices = [];
    this.pendingSpawns = [];
    this.waveIndex = -1;
    this.wave = 0;
    this.phaseTimer = 0;
    this.hpScale = 1;
    this.speedScale = 1;
    this.bossIndex = 0;
    this.bossDef = undefined;
    this.boss = undefined;
    this.bossAura = undefined;
    this.bossCollider = undefined;
    this.bossTouch = undefined;
    this.bossAlive = false;
    this.bossEntering = false;
    this.bossHp = 0;
    this.bossMaxHp = 0;
    this.bossPhase = 0;
    this.bossAttackNext = [];
    this.radialAngle = 0;
    this.spiralAngle = 0;
    this.laserG = undefined;
    this.laser = undefined;
    this.pointer = { active: false, offsetX: 0, offsetY: 0, targetX: W / 2, targetY: H - 140 };
    this.endReady = false;
    this.completionPending = false;
    this.pausePanel = undefined;
    this.endPanel = undefined;
    this.panelRefresh = undefined;
    this.bannerKey = undefined;
    this.bannerVars = undefined;
    this.lifeIcons = [];
    this.flarePool = [];
    this.ringPool = [];
    this.flareIndex = 0;
    this.ringIndex = 0;
    this.floatPool = [];
    this.floatIndex = 0;
    this.drones = [];
    this.droneFireAt = [];
    this.droneSoundAt = 0;

    this.progress = loadProgress();
    this.mode = data?.mode === 'endless' ? 'endless' : 'campaign';
    this.levelId = clamp(Math.floor(data?.levelId ?? this.progress.unlocked), 1, TOTAL_LEVELS);
    this.level = getLevel(this.levelId);
    this.hpScale = this.level.hpMult;
    this.speedScale = this.level.speedMult;
    this.weaponId = data?.weaponId && WEAPONS[data.weaponId] ? data.weaponId : this.progress.weapon;
    this.weapon = WEAPONS[this.weaponId];
    this.weaponLevel = 0;
    this.evolutionId = undefined;
    this.runBest =
      this.mode === 'endless'
        ? this.progress.endlessBest
        : this.progress.levels[String(this.levelId)]?.best ?? 0;
    this.highScore = this.runBest;

    this.bg = createBackground(this);
    this.createPools();
    this.createPlayer();
    this.createDrones();
    this.createFx();
    this.createHud();
    this.createCollisions();
    this.bindInput();
    this.langUnsub?.();
    this.langUnsub = onLangChange(() => this.refreshLanguage());

    this.cameras.main.fadeIn(350, 0, 0, 0);
    this.showBanner(
      this.mode === 'endless' ? 'banner.endless' : 'banner.level',
      0x8ff6ff,
      this.mode === 'endless' ? 36 : 34,
      this.mode === 'endless' ? undefined : { n: this.levelId, name: t(this.level.nameKey) }
    );
    this.phaseTimer = this.gameTime + 1700;
    this.updateWaveHud();
    this.updateStatsHud();
    this.refreshXp();
    audio.duckMusic(false);
    audio.startMusic();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    this.exposeDebugHooks();
  }

  /* ------------------------------------------------------------------ */
  /* setup                                                              */
  /* ------------------------------------------------------------------ */

  private createPools(): void {
    this.playerBullets = this.physics.add.group({ classType: Bullet, maxSize: 320 });
    this.enemyBullets = this.physics.add.group({ classType: Bullet, maxSize: MAX_ENEMY_BULLETS });
    this.enemies = this.physics.add.group({ classType: Enemy, maxSize: 110 });
    this.pickups = this.physics.add.group({ classType: Pickup, maxSize: 20 });

    for (let i = 0; i < 140; i++) {
      const b = this.playerBullets.create(-200, -200, 'bullet-player') as Bullet;
      b.disableBody(true, true);
    }
    for (let i = 0; i < 200; i++) {
      const b = this.enemyBullets.create(-200, -200, 'bullet-enemy') as Bullet;
      b.disableBody(true, true);
    }
    for (let i = 0; i < 64; i++) {
      const e = this.enemies.create(-200, -200, 'enemy-diver') as Enemy;
      e.disableBody(true, true);
    }
    for (let i = 0; i < 12; i++) {
      const p = this.pickups.create(-200, -200, 'pickup-w') as Pickup;
      p.disableBody(true, true);
    }

    for (let i = 0; i < 20; i++) {
      const img = this.add
        .image(-100, -100, 'flare')
        .setDepth(74)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false);
      this.flarePool.push(img);
    }
    for (let i = 0; i < 10; i++) {
      const img = this.add
        .image(-100, -100, 'ring')
        .setDepth(73)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false);
      this.ringPool.push(img);
    }
    for (let i = 0; i < 20; i++) {
      const txt = this.add
        .text(0, 0, '', textStyle(16, '#9ff6ff'))
        .setOrigin(0.5)
        .setDepth(92)
        .setVisible(false);
      this.floatPool.push({ txt, life: 0, maxLife: 1, vy: 54 });
    }
  }

  private createFx(): void {
    this.boomFx = this.add
      .particles(0, 0, 'spark', {
        lifespan: { min: 260, max: 700 },
        speed: { min: 50, max: 330 },
        scale: { start: 1.15, end: 0 },
        alpha: { start: 1, end: 0 },
        quantity: 1,
        blendMode: 'ADD',
        emitting: false,
        tint: [0xffffff, 0xffe08a, 0xff8a3d, 0xff2b5e]
      })
      .setDepth(76);

    this.sparkFx = this.add
      .particles(0, 0, 'spark', {
        lifespan: { min: 140, max: 320 },
        speed: { min: 30, max: 150 },
        scale: { start: 0.5, end: 0 },
        alpha: { start: 0.9, end: 0 },
        blendMode: 'ADD',
        emitting: false,
        tint: [0xffffff, 0x9ff6ff, 0x39eaff]
      })
      .setDepth(75);

    this.trailFx = this.add
      .particles(0, 0, 'spark', {
        lifespan: { min: 180, max: 320 },
        speedY: { min: 70, max: 140 },
        speedX: { min: -16, max: 16 },
        scale: { start: 0.6, end: 0 },
        alpha: { start: 0.5, end: 0 },
        frequency: 26,
        quantity: 1,
        blendMode: 'ADD',
        tint: [0x9ff6ff, 0x3fc9ff]
      })
      .setDepth(28);
    this.trailFx.startFollow(this.player, 0, 30, false);
  }

  private createPlayer(): void {
    this.playerGlow = this.add
      .image(W / 2, H - 140, 'flare')
      .setScale(0.95)
      .setTint(0x39f5ff)
      .setAlpha(0.3)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(37);

    this.flameL = this.add
      .image(W / 2 - 7, H - 105, 'flame')
      .setOrigin(0.5, 0)
      .setScale(0.7, 0.9)
      .setAlpha(0.9)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(38);
    this.flameR = this.add
      .image(W / 2 + 7, H - 105, 'flame')
      .setOrigin(0.5, 0)
      .setScale(0.7, 0.9)
      .setAlpha(0.9)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(38);

    this.player = this.physics.add
      .image(W / 2, H - 140, 'player')
      .setDepth(40)
      .setCollideWorldBounds(false);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(26, 44, true);
    body.setAllowGravity(false);

    this.shieldRing = this.add
      .image(W / 2, H - 140, 'shield-ring')
      .setScale(0.72)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(41)
      .setVisible(false);
  }

  private createDrones(): void {
    for (let i = 0; i < 4; i++) {
      const drone = this.add
        .image(this.player.x, this.player.y, 'drone')
        .setDepth(39)
        .setVisible(false);
      this.drones.push(drone);
      this.droneFireAt.push(0);
    }
  }

  private createHud(): void {
    const hud = this.add.graphics().setDepth(100);
    hud.fillStyle(0x020711, 0.92).fillRect(0, 0, W, 78);
    hud.fillStyle(0x39f5ff, 0.35).fillRect(0, 77, W, 1);
    hud.fillStyle(0xff4fd8, 0.5).fillRect(0, 0, 46, 2);
    hud.fillStyle(0x39f5ff, 0.5).fillRect(W - 46, 0, 46, 2);

    this.levelText = addText(this, W / 2, 8, '', 11, '#bff8ff', 0.5)
      .setLetterSpacing(2)
      .setDepth(105);
    this.subText = addText(this, W / 2, 26, '', 10, '#7fb8c9', 0.5)
      .setLetterSpacing(1)
      .setDepth(105);

    this.scoreText = addText(this, 16, 18, '0000000', 26, '#ffffff').setDepth(105);
    this.highText = addText(this, 16, 52, '', 11, '#ffd93d').setLetterSpacing(1).setDepth(105);

    for (let i = 0; i < 5; i++) {
      const icon = this.add.image(W - 26 - i * 20, 22, 'player').setScale(0.22).setDepth(105);
      this.lifeIcons.push(icon);
    }
    this.weaponText = addText(this, W - 16, 50, '', 10, '#9ff6ff', 1, 0.5)
      .setLetterSpacing(0.5)
      .setDepth(105);

    this.shieldText = addText(this, W / 2, 48, t('hud.shieldOnline'), 10, '#5affa8', 0.5)
      .setLetterSpacing(2)
      .setVisible(false)
      .setDepth(106);

    this.comboText = addText(this, 16, 96, '', 15, '#ffd93d')
      .setLetterSpacing(1)
      .setVisible(false)
      .setDepth(106);

    this.xpG = this.add.graphics().setDepth(104);
    this.bossBarG = this.add.graphics().setDepth(104);
    this.bossName = addText(this, W / 2, 86, '', 10, '#ff9bf0', 0.5)
      .setLetterSpacing(3)
      .setVisible(false)
      .setDepth(106);

    this.bombG = this.add.graphics();
    this.bombButton = this.add.container(W - 58, H - 68, [this.bombG]).setDepth(110);
    this.bombLabelText = addText(this, 0, -8, t('hud.bomb'), 12, '#ffe98a', 0.5).setLetterSpacing(1);
    this.bombCountText = addText(this, 0, 10, '×3', 13, '#ffffff', 0.5);
    this.bombButton.add([this.bombLabelText, this.bombCountText]);
    this.bombButton
      .setSize(72, 72)
      .setInteractive({
        hitArea: new Phaser.Geom.Circle(36, 36, 36),
        hitAreaCallback: Phaser.Geom.Circle.Contains,
        useHandCursor: true
      })
      .on('pointerdown', () => this.useBomb());

    this.pauseText = addText(this, 12, H - 32, t('hud.pause'), 11, '#78a3b8')
      .setPadding(8, 10, 8, 10)
      .setInteractive({ useHandCursor: true })
      .setLetterSpacing(1)
      .setDepth(106)
      .on('pointerdown', () => this.togglePause());
    this.soundText = addText(this, 106, H - 32, '', 11, '#78a3b8')
      .setPadding(8, 10, 8, 10)
      .setInteractive({ useHandCursor: true })
      .setLetterSpacing(1)
      .setDepth(106)
      .on('pointerdown', () => {
        audio.toggleMute();
        this.refreshSoundLabel();
      });
    this.refreshSoundLabel();

    this.highText.setText(t('hud.high', { score: this.highScore.toString().padStart(7, '0') }));
    this.hint = addText(this, W / 2 - 34, H - 58, t('hud.hint'), 9, '#5f7f91', 0.5)
      .setLetterSpacing(0.5)
      .setDepth(106);
    this.tweens.add({ targets: this.hint, alpha: 0, delay: 8000, duration: 1200 });

    this.banner = addText(this, W / 2, 330, '', 44, '#ffffff', 0.5)
      .setDepth(130)
      .setAlpha(0)
      .setLetterSpacing(3);

    this.warningGroup = this.createWarning();
    this.warningGroup.setDepth(130).setVisible(false);
  }

  private createWarning(): Phaser.GameObjects.Container {
    const group = this.add.container(W / 2, 330);
    const glow = this.add
      .image(0, 0, 'flare')
      .setScale(2.4, 0.85)
      .setTint(0xff2b5e)
      .setAlpha(0.3)
      .setBlendMode(Phaser.BlendModes.ADD);
    const frame = this.add.graphics();
    frame.fillStyle(0x1a000a, 0.85).fillRoundedRect(-170, -44, 340, 88, 8);
    frame.lineStyle(2, 0xff3b5c, 0.9).strokeRoundedRect(-170, -44, 340, 88, 8);
    this.warningTitle = addText(this, 0, -12, t('warning.title'), 42, '#ff3b5c', 0.5).setLetterSpacing(4);
    this.warningSub = addText(this, 0, 22, t('warning.sub'), 12, '#ffb3c0', 0.5).setLetterSpacing(3);
    group.add([glow, frame, this.warningTitle, this.warningSub]);
    return group;
  }

  private createCollisions(): void {
    this.physics.add.overlap(this.playerBullets, this.enemies, (a, b) => {
      const bullet = a instanceof Bullet ? a : b instanceof Bullet ? b : null;
      const enemy = a instanceof Enemy ? a : b instanceof Enemy ? b : null;
      if (!bullet || !enemy) return;
      this.bulletHitsEnemy(bullet, enemy);
    });
    this.physics.add.overlap(this.player, this.enemyBullets, (a, b) => {
      const bullet = a instanceof Bullet ? a : b instanceof Bullet ? b : null;
      if (!bullet || !bullet.active) return;
      bullet.kill();
      this.hitPlayer();
    });
    this.physics.add.overlap(this.player, this.enemies, (a, b) => {
      const enemy = a instanceof Enemy ? a : b instanceof Enemy ? b : null;
      if (!enemy || !enemy.active) return;
      this.destroyEnemy(enemy, false);
      this.hitPlayer();
    });
    this.physics.add.overlap(this.player, this.pickups, (a, b) => {
      const pickup = a instanceof Pickup ? a : b instanceof Pickup ? b : null;
      if (!pickup || !pickup.active) return;
      this.collectPickup(pickup);
    });
  }

  private bindInput(): void {
    this.input.keyboard?.addCapture(['UP', 'DOWN', 'LEFT', 'RIGHT', 'SPACE']);
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys('W,A,S,D') as Record<
      'W' | 'A' | 'S' | 'D',
      Phaser.Input.Keyboard.Key
    >;
    this.input.keyboard!.on('keydown', this.onKeyDown);

    this.input.on('pointerdown', this.onPointerDown);
    this.input.on('pointermove', this.onPointerMove);
    this.input.on('pointerup', this.onPointerUp);
    this.input.on('pointerupoutside', this.onPointerUp);
  }

  private handleShutdown(): void {
    this.input.keyboard?.off('keydown', this.onKeyDown);
    this.input.off('pointerdown', this.onPointerDown);
    this.input.off('pointermove', this.onPointerMove);
    this.input.off('pointerup', this.onPointerUp);
    this.input.off('pointerupoutside', this.onPointerUp);
    gsap.killTweensOf(this.children.list);
    audio.duckMusic(false);
    this.langUnsub?.();
    this.langUnsub = undefined;
    this.panelRefresh = undefined;
  }

  /* ------------------------------------------------------------------ */
  /* input                                                              */
  /* ------------------------------------------------------------------ */

  private onPointerDown = (pointer: Phaser.Input.Pointer): void => {
    if (this.state !== 'playing') return;
    if (pointer.y > H - 130 && pointer.x > W - 130) return;
    if (pointer.y > H - 60 && pointer.x < 200) return;
    this.pointer.active = true;
    this.pointer.offsetX = this.player.x - pointer.worldX;
    this.pointer.offsetY = this.player.y - pointer.worldY;
    this.pointer.targetX = this.player.x;
    this.pointer.targetY = this.player.y;
  };

  private onPointerMove = (pointer: Phaser.Input.Pointer): void => {
    if (!this.pointer.active || this.state !== 'playing') return;
    this.pointer.targetX = clamp(pointer.worldX + this.pointer.offsetX, 30, W - 30);
    this.pointer.targetY = clamp(pointer.worldY + this.pointer.offsetY, 150, H - 54);
  };

  private onPointerUp = (): void => {
    this.pointer.active = false;
  };

  private onKeyDown = (event: KeyboardEvent): void => {
    if (event.code === 'KeyM') {
      audio.toggleMute();
      this.refreshSoundLabel();
      return;
    }
    if (this.state === 'upgrade') {
      if (event.code === 'Digit1' || event.code === 'Digit2' || event.code === 'Digit3') {
        const index = Number(event.code.slice(-1)) - 1;
        this.pickDraft(index);
      }
      return;
    }
    if (this.state === 'gameover' || this.state === 'victory') {
      if (!this.endReady) return;
      if (event.code === 'KeyR' || event.code === 'Enter' || event.code === 'Space') {
        this.restartRun();
      } else if (event.code === 'Escape') {
        this.toLevelSelect();
      }
      return;
    }
    if (event.code === 'Escape' || event.code === 'KeyP') {
      this.togglePause();
      return;
    }
    if (this.state === 'playing' && event.code === 'KeyX') {
      this.useBomb();
    }
  };

  /* ------------------------------------------------------------------ */
  /* main loop                                                          */
  /* ------------------------------------------------------------------ */

  update(_time: number, delta: number): void {
    const ms = Math.min(delta, 50);
    if (this.state !== 'playing') return;

    this.gameTime += ms;
    const dt = ms / 1000;
    this.bg.update(dt);
    this.updatePlayer();
    this.updateFiring();
    this.updateDrones();
    this.updateBullets(ms);
    this.updateEnemies(ms);
    this.updatePickups(dt);
    this.updateBoss();
    this.updateSpawns();
    this.updateWaveFlow();
    this.updateCombo();
    this.updateFloatingTexts(dt);
    this.updateBossBar();
  }

  /* ------------------------------------------------------------------ */
  /* player                                                             */
  /* ------------------------------------------------------------------ */

  private tier(): WeaponTier {
    return currentTier(this.weapon, this.weaponLevel, this.evolutionId);
  }

  private updatePlayer(): void {
    const left = this.cursors.left.isDown || this.wasd.A.isDown;
    const right = this.cursors.right.isDown || this.wasd.D.isDown;
    const up = this.cursors.up.isDown || this.wasd.W.isDown;
    const down = this.cursors.down.isDown || this.wasd.S.isDown;
    let kx = (right ? 1 : 0) - (left ? 1 : 0);
    let ky = (down ? 1 : 0) - (up ? 1 : 0);
    const speed = PLAYER_SPEED * this.stats.moveSpeedMult;

    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky) || 1;
      kx /= len;
      ky /= len;
      this.player.setVelocity(kx * speed, ky * speed);
    } else if (this.pointer.active) {
      const dx = this.pointer.targetX - this.player.x;
      const dy = this.pointer.targetY - this.player.y;
      const vx = Math.abs(dx) < 1.5 ? 0 : clamp(dx * 13, -720, 720);
      const vy = Math.abs(dy) < 1.5 ? 0 : clamp(dy * 13, -720, 720);
      this.player.setVelocity(vx, vy);
    } else {
      this.player.setVelocity(0, 0);
    }

    this.player.x = clamp(this.player.x, 30, W - 30);
    this.player.y = clamp(this.player.y, 150, H - 54);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (this.player.x <= 30 || this.player.x >= W - 30) body.velocity.x = 0;
    if (this.player.y <= 150 || this.player.y >= H - 54) body.velocity.y = 0;

    const invuln = this.gameTime < this.invulnUntil;
    this.player.setAlpha(invuln ? (Math.floor(this.gameTime / 80) % 2 === 0 ? 0.25 : 1) : 1);

    const flick = 0.7 + Math.sin(this.gameTime * 0.03) * 0.2;
    this.flameL
      .setPosition(this.player.x - 7, this.player.y + 30)
      .setScale(0.7, flick + 0.15)
      .setAlpha(this.player.alpha);
    this.flameR
      .setPosition(this.player.x + 7, this.player.y + 30)
      .setScale(0.7, 1.15 - flick * 0.35)
      .setAlpha(this.player.alpha);
    this.playerGlow
      .setPosition(this.player.x, this.player.y)
      .setAlpha(0.3 * this.player.alpha);

    if (this.shield) {
      this.shieldRing
        .setVisible(true)
        .setPosition(this.player.x, this.player.y)
        .setRotation(this.gameTime * 0.0012)
        .setAlpha(0.55 + Math.sin(this.gameTime * 0.006) * 0.2);
    } else {
      this.shieldRing.setVisible(false);
    }
  }

  private updateFiring(): void {
    const tier = this.tier();
    if (tier.drones > 0) return;
    if (this.gameTime < this.nextFire) return;
    this.nextFire = this.gameTime + tier.fireInterval / this.stats.fireRateMult;
    this.shotCounter++;
    const dmg = Math.max(1, Math.round(tier.damage * this.stats.damageMult));
    const pierce = tier.pierce + this.stats.bonusPierce;
    const x = this.player.x;
    const y = this.player.y - 36;
    const count = tier.projectiles;

    if (tier.spread > 0) {
      for (let i = 0; i < count; i++) {
        const angle = count === 1 ? 0 : ((i - (count - 1) / 2) / (count - 1)) * tier.spread * Math.PI;
        const dir = -Math.PI / 2 + angle;
        this.firePlayerBullet(
          x + (i - (count - 1) / 2) * 3,
          y,
          Math.cos(dir) * tier.speed,
          Math.sin(dir) * tier.speed,
          tier,
          dmg,
          pierce
        );
      }
    } else {
      for (let i = 0; i < count; i++) {
        const lane = (i - (count - 1) / 2) * 13;
        this.firePlayerBullet(x + lane, y + Math.abs(lane) * 0.12, 0, -tier.speed, tier, dmg, pierce);
      }
    }

    this.showFlare(x, y - 6, 0.5, 0x9ff6ff, 150);
    this.playShotTone(tier);
    this.lastShotSfx = this.gameTime;
  }

  private firePlayerBullet(
    x: number,
    y: number,
    vx: number,
    vy: number,
    tier: WeaponTier,
    baseDmg: number,
    pierce: number
  ): void {
    const bullet = this.playerBullets.get(x, y) as Bullet | null;
    if (!bullet) return;
    const crit = this.stats.critChance > 0 && Math.random() < this.stats.critChance;
    const dmg = crit ? baseDmg * 2 : baseDmg;
    if (crit) this.showFloat(x, y - 10, t('float.crit'), '#ffd93d');
    bullet.fire(x, y, vx, vy, tier.bulletTexture, dmg, {
      scale: tier.bulletScale,
      pierce,
      splash: tier.splash,
      homing: tier.homing,
      bulletSpeed: tier.speed
    });
  }

  private playShotTone(tier: WeaponTier): void {
    if (this.gameTime - this.lastShotSfx < 90) return;
    if (tier.bulletTexture === 'bullet-beam' || tier.bulletTexture === 'bullet-rail') {
      audio.play('laser', 0.9 + Math.random() * 0.15);
    } else if (tier.homing) {
      audio.play('missile', 0.85 + Math.random() * 0.2);
    } else {
      audio.play('shot', 0.94 + Math.random() * 0.12);
    }
  }

  private updateDrones(): void {
    const tier = this.tier();
    const count = Math.min(4, tier.drones);
    const angleBase = this.gameTime * 0.003;
    for (let i = 0; i < this.drones.length; i++) {
      const drone = this.drones[i];
      if (i >= count) {
        drone.setVisible(false);
        continue;
      }
      const angle = angleBase + (i / count) * Math.PI * 2;
      const x = this.player.x + Math.cos(angle) * DRONE_RADIUS;
      const y = this.player.y + Math.sin(angle) * DRONE_RADIUS * 0.72;
      drone.setVisible(true).setPosition(x, y).setRotation(angle + Math.PI / 2);

      if (this.gameTime < this.droneFireAt[i]) continue;
      this.droneFireAt[i] = this.gameTime + tier.fireInterval / this.stats.fireRateMult;
      const target = this.nearestTarget(x, y);
      const aim = target ? Math.atan2(target.y - y, target.x - x) : -Math.PI / 2;
      const bullet = this.playerBullets.get(x, y) as Bullet | null;
      if (!bullet) continue;
      const baseDmg = Math.max(1, Math.round(tier.damage * this.stats.damageMult));
      const crit = this.stats.critChance > 0 && Math.random() < this.stats.critChance;
      bullet.fire(x, y, Math.cos(aim) * tier.speed, Math.sin(aim) * tier.speed, tier.bulletTexture, crit ? baseDmg * 2 : baseDmg, {
        scale: tier.bulletScale,
        pierce: tier.pierce + this.stats.bonusPierce,
        splash: tier.splash,
        bulletSpeed: tier.speed
      });
      if (this.gameTime - this.droneSoundAt > 110) {
        this.droneSoundAt = this.gameTime;
        audio.play('shot', 1.18);
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* bullets                                                            */
  /* ------------------------------------------------------------------ */

  private updateBullets(ms: number): void {
    for (const child of this.playerBullets.getChildren()) {
      const b = child as Bullet;
      if (!b.active) continue;
      if (b.life > 0) {
        b.life -= ms;
        if (b.life <= 0) {
          b.kill();
          continue;
        }
      }
      if (b.homing) this.steerBullet(b);
      if (b.y < -70 || b.y > H + 70 || b.x < -70 || b.x > W + 70) b.kill();
    }

    const intersect = this.tier().droneIntercept;
    for (const child of this.enemyBullets.getChildren()) {
      const b = child as Bullet;
      if (!b.active) continue;
      if (b.burst > 0) {
        b.burst -= ms;
        if (b.burst <= 0) {
          const count = b.burstCount || 5;
          for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2 + Math.random() * 0.2;
            this.fireEnemyBullet(
              b.x,
              b.y,
              angle,
              145,
              'bullet-enemy-orange',
              1,
              {}
            );
          }
          this.sparkFx.explode(6, b.x, b.y);
          b.kill();
          continue;
        }
      }
      if (intersect) {
        for (let i = 0; i < this.drones.length; i++) {
          const drone = this.drones[i];
          if (!drone.visible) continue;
          if (Math.hypot(drone.x - b.x, drone.y - b.y) < 28) {
            this.sparkFx.explode(3, b.x, b.y);
            audio.play('hit', 1.3);
            b.kill();
            break;
          }
        }
        if (!b.active) continue;
      }
      if (b.y < -70 || b.y > H + 70 || b.x < -70 || b.x > W + 70) b.kill();
    }
  }

  private steerBullet(b: Bullet): void {
    const target = this.nearestTarget(b.x, b.y);
    if (!target) return;
    const body = b.body as Phaser.Physics.Arcade.Body;
    const current = Math.atan2(body.velocity.y, body.velocity.x);
    const desired = Math.atan2(target.y - b.y, target.x - b.x);
    let diff = desired - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const turn = clamp(diff, -0.16, 0.16);
    const angle = current + turn;
    const speed = b.bulletSpeed || 400;
    b.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    b.setRotation(angle + Math.PI / 2);
  }

  private nearestTarget(x: number, y: number): { x: number; y: number } | null {
    let best: { x: number; y: number } | null = null;
    let bestDist = Infinity;
    for (const child of this.enemies.getChildren()) {
      const e = child as Enemy;
      if (!e.active) continue;
      const dist = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (dist < bestDist) {
        bestDist = dist;
        best = { x: e.x, y: e.y };
      }
    }
    if (this.bossAlive && this.boss) {
      const dist = (this.boss.x - x) ** 2 + (this.boss.y - y) ** 2;
      if (dist < bestDist) best = { x: this.boss.x, y: this.boss.y };
    }
    return best;
  }

  /* ------------------------------------------------------------------ */
  /* enemies                                                            */
  /* ------------------------------------------------------------------ */

  private updateEnemies(ms: number): void {
    for (const child of this.enemies.getChildren()) {
      const e = child as Enemy;
      if (!e.active) continue;
      e.age += ms;
      const def = e.def;
      const dt = ms / 1000;

      switch (def.movement) {
        case 'dive': {
          e.setVelocity(0, e.speed);
          break;
        }
        case 'kamikaze': {
          if (e.mode === 'enter') {
            e.setVelocity(0, e.speed);
            if (e.y > 100) {
              const angle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
              e.diveVx = Math.cos(angle) * e.speed * 1.7;
              e.diveVy = Math.sin(angle) * e.speed * 1.7;
              e.mode = 'dive';
              e.setRotation(Math.atan2(e.diveVy, e.diveVx) - Math.PI / 2);
            }
          } else {
            e.setVelocity(e.diveVx, e.diveVy);
          }
          break;
        }
        case 'sine': {
          const targetX = e.spawnX + Math.sin(e.age * 0.001 * e.ampFreq + e.phase) * e.amp;
          e.setVelocity((targetX - e.x) * 8, e.speed);
          break;
        }
        case 'weave': {
          const targetX =
            e.spawnX +
            Math.sin(e.age * 0.0016 + e.phase) * e.amp +
            Math.sin(e.age * 0.0031 + e.phase * 1.7) * e.amp * 0.35;
          e.setVelocity((targetX - e.x) * 7, e.speed);
          break;
        }
        case 'hold': {
          if (e.mode === 'enter') {
            e.setVelocity(0, e.speed);
            if (e.y >= e.targetY) e.mode = 'hold';
          } else {
            const targetX = e.spawnX + Math.sin(e.age * 0.0011 + e.phase) * 55;
            e.setVelocity((targetX - e.x) * 6, Math.sin(e.age * 0.002 + e.phase) * 20);
          }
          break;
        }
        case 'snipe': {
          if (e.mode === 'enter') {
            e.setVelocity(0, e.speed);
            if (e.y >= e.targetY) e.mode = 'hold';
          } else {
            e.setVelocity(Math.sin(e.age * 0.0011 + e.phase) * 18, 0);
          }
          break;
        }
        case 'orbit': {
          e.orbitCenterY += e.speed * dt * 0.32;
          e.orbitAngle += ms * 0.0012;
          e.setPosition(
            e.orbitCenterX + Math.cos(e.orbitAngle) * e.orbitRadius,
            e.orbitCenterY + Math.sin(e.orbitAngle) * e.orbitRadius
          );
          e.setVelocity(0, 0);
          break;
        }
        case 'drift': {
          if (e.mode === 'enter') {
            e.setVelocity(0, e.speed);
            if (e.y >= e.targetY) e.mode = 'hold';
          } else {
            e.setVelocity(Math.sin(e.age * 0.0008 + e.phase) * 16, 0);
          }
          break;
        }
        case 'strafe': {
          if (e.mode === 'enter') {
            e.setVelocity(0, e.speed);
            if (e.y >= e.targetY) e.mode = 'hold';
          } else {
            if (e.x < 50) e.dir = 1;
            if (e.x > W - 50) e.dir = -1;
            e.setVelocity(e.dir * e.speed * 1.6, 0);
            e.setRotation(e.dir * 0.18);
          }
          break;
        }
        case 'lancer': {
          if (e.mode === 'enter') {
            e.setVelocity(0, e.speed);
            if (e.y >= e.targetY) {
              e.mode = 'charge';
              e.telegraphing = true;
              e.setTintFill(0xffffff);
            }
          } else if (e.mode === 'charge') {
            e.setVelocity(0, 0);
            e.telegraphing = Math.floor(e.age / 90) % 2 === 0;
            if (e.age >= 1200) {
              e.mode = 'dive';
              e.clearTint();
              e.dir = this.player.x < e.x ? -1 : 1;
              e.setVelocity(e.dir * e.speed * 2.6, 0);
              e.setRotation(e.dir > 0 ? 0 : Math.PI);
            }
          } else {
            e.setVelocity(e.dir * e.speed * 2.6, 0);
          }
          break;
        }
      }

      this.enemyAttack(e, ms);
      if (e.y > H + 80 || e.x < -110 || e.x > W + 110) e.kill();
    }
  }

  private enemyAttack(e: Enemy, ms: number): void {
    const def = e.def;
    if (def.attack === 'none' || e.y < 40) return;
    e.fireTimer -= ms;
    if (e.fireTimer > 0) return;
    e.fireTimer = def.fireInterval;

    const spec = def.bullet;
    switch (def.attack) {
      case 'aimed': {
        const base = Math.atan2(this.player.y - e.y, this.player.x - e.x);
        for (let i = 0; i < spec.count; i++) {
          const offset = (i - (spec.count - 1) / 2) * spec.spread;
          this.fireEnemyBullet(e.x, e.y + 18, base + offset, spec.speed, spec.texture, 1, {});
        }
        audio.play('shot', 0.55);
        break;
      }
      case 'spread': {
        const base = Math.atan2(this.player.y - e.y, this.player.x - e.x);
        for (let i = 0; i < spec.count; i++) {
          const offset = (i - (spec.count - 1) / 2) * spec.spread;
          this.fireEnemyBullet(e.x, e.y + 22, base + offset, spec.speed, spec.texture, 1, {});
        }
        audio.play('shot', 0.5);
        break;
      }
      case 'ring': {
        const base = e.age * 0.0016;
        for (let i = 0; i < spec.count; i++) {
          this.fireEnemyBullet(
            e.x,
            e.y,
            base + (i / spec.count) * Math.PI * 2,
            spec.speed,
            spec.texture,
            1,
            {}
          );
        }
        break;
      }
      case 'wall': {
        const count = spec.count;
        const gap = Math.floor(Math.random() * count);
        for (let i = 0; i < count; i++) {
          if (i === gap) continue;
          const x = 28 + (i / (count - 1)) * (W - 56);
          this.fireEnemyBullet(x, e.y + 24, Math.PI / 2, spec.speed, spec.texture, 1, {});
        }
        audio.play('shot', 0.7);
        break;
      }
      case 'spiral': {
        const angle = e.age * 0.0028 + e.phase;
        this.fireEnemyBullet(e.x, e.y + 12, angle, spec.speed, spec.texture, 1, {});
        audio.play('shot', 0.8);
        break;
      }
      case 'drop': {
        this.fireEnemyBullet(e.x, e.y + 20, Math.PI / 2, spec.speed, spec.texture, 1, {
          burst: spec.burst ?? 500,
          burstCount: spec.burstCount ?? 5
        });
        audio.play('shot', 0.45);
        break;
      }
      case 'snipe': {
        this.telegraphSnipe(e);
        break;
      }
      case 'summon': {
        if (this.enemies.countActive(true) > 34) break;
        for (let i = 0; i < 2; i++) {
          this.spawnEnemy('diver', e.x + (i === 0 ? -26 : 26), e.y + 20, 0.8);
        }
        this.showFlare(e.x, e.y, 1.1, 0x7dffb0, 260);
        break;
      }
    }
  }

  private telegraphSnipe(e: Enemy): void {
    const angle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
    const line = this.add.graphics().setDepth(71);
    line.lineStyle(1.5, 0xff8a9a, 0.7);
    line.lineBetween(e.x, e.y, e.x + Math.cos(angle) * 1000, e.y + Math.sin(angle) * 1000);
    this.tweens.add({ targets: line, alpha: 0.15, duration: 140, yoyo: true, repeat: 3 });
    e.setTintFill(0xffffff);
    this.time.delayedCall(150, () => {
      if (e.active) e.clearTint();
    });
    this.time.delayedCall(e.def.bullet.telegraph ?? 780, () => {
      line.destroy();
      if (!e.active) return;
      const target = Math.atan2(this.player.y - e.y, this.player.x - e.x);
      this.fireEnemyBullet(e.x, e.y + 10, target, e.def.bullet.speed, e.def.bullet.texture, 1, {});
      audio.play('laser', 1.4);
    });
  }

  private fireEnemyBullet(
    x: number,
    y: number,
    angle: number,
    speed: number,
    texture: string,
    scale: number,
    opts: { burst?: number; burstCount?: number }
  ): void {
    if (this.enemyBullets.countActive(true) >= MAX_ENEMY_BULLETS - 4) return;
    const bullet = this.enemyBullets.get(x, y) as Bullet | null;
    if (!bullet) return;
    bullet.fire(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, texture, 0, {
      scale,
      burst: opts.burst ?? 0,
      burstCount: opts.burstCount ?? 0,
      bulletSpeed: speed
    });
  }

  private spawnEnemy(kind: EnemyKind, x: number, y: number, hpFraction = 1): void {
    const enemy = this.enemies.get(x, y) as Enemy | null;
    if (!enemy) return;
    enemy.resetEnemy(kind, x, y, this.hpScale, this.speedScale);
    if (hpFraction < 1) {
      enemy.hp = Math.max(1, Math.round(enemy.hp * hpFraction));
      enemy.maxHp = enemy.hp;
    }
    const pop = { t: 0 };
    this.tweens.add({
      targets: pop,
      t: 1,
      duration: 240,
      ease: 'Quad.out',
      onUpdate: () => {
        if (!enemy.active) return;
        enemy.setScale(0.5 + pop.t * 0.5).setAlpha(pop.t);
      },
      onComplete: () => {
        if (enemy.active) enemy.setScale(enemy.def.scale).setAlpha(1);
      }
    });
  }

  private bulletHitsEnemy(bullet: Bullet, enemy: Enemy): void {
    if (!bullet.active || !enemy.active) return;
    if (bullet.hits.has(enemy.uid)) return;
    bullet.hits.add(enemy.uid);
    const x = bullet.x;
    const y = bullet.y;
    if (bullet.pierce > 0) {
      bullet.pierce--;
    } else {
      bullet.kill();
    }
    this.sparkFx.explode(3, x, y);
    this.damageEnemy(enemy, bullet.dmg);
    if (bullet.splash > 0) this.splashDamage(x, y, bullet.splash, bullet.dmg * 0.6, enemy);
    if (Math.random() < 0.35) audio.play('hit', 0.9 + Math.random() * 0.35);
  }

  private splashDamage(x: number, y: number, radius: number, dmg: number, exclude: Enemy): void {
    this.showRing(x, y, radius / 140, 0xffa53d, 300);
    for (const child of this.enemies.getChildren()) {
      const e = child as Enemy;
      if (!e.active || e === exclude) continue;
      if (Math.hypot(e.x - x, e.y - y) <= radius) this.damageEnemy(e, dmg);
    }
  }

  private damageEnemy(enemy: Enemy, dmg: number): void {
    if (!enemy.active) return;
    enemy.hp -= dmg;
    enemy.setTintFill(0xffffff);
    this.time.delayedCall(45, () => {
      if (enemy.active) enemy.clearTint();
    });
    if (enemy.hp <= 0) this.destroyEnemy(enemy, true);
  }

  private destroyEnemy(enemy: Enemy, award: boolean): void {
    if (!enemy.active) return;
    const x = enemy.x;
    const y = enemy.y;
    const def = enemy.def;
    const value = enemy.scoreValue;
    enemy.kill();

    const scale = def.kind === 'gunner' || def.kind === 'brood' ? 1.35 : 1;
    this.spawnExplosion(x, y, scale);
    if (!award) return;

    this.kills++;
    this.combo = Math.min(this.combo + 1, 99);
    this.comboExpire = this.gameTime + 2600;
    this.multiplier = 1 + Math.min(this.combo, 20) * 0.1;
    const pts = Math.round(value * this.multiplier);
    this.addScore(pts);
    this.showFloat(x, y - 8, `+${pts}`, this.multiplier >= 2 ? '#ffd93d' : '#9ff6ff');
    this.updateComboHud();
    this.gainXp(def.xp);

    if (def.splitOnDeath) {
      for (const dx of [-16, 16]) {
        this.spawnEnemy('diver', x + dx, y + 8, 0.45);
      }
    }

    if (Math.random() < def.dropChance) {
      const roll = Math.random();
      const type: PickupKind = roll < 0.58 ? 'weapon' : roll < 0.86 ? 'shield' : 'bomb';
      this.spawnPickup(x, y, type);
    }
    if (scale > 1) this.cameras.main.shake(90, 0.004);
  }

  private spawnExplosion(x: number, y: number, scale: number): void {
    this.boomFx.explode(Math.round(14 * scale), x, y);
    this.sparkFx.explode(Math.round(6 * scale), x, y);
    this.showFlare(x, y, 1.5 * scale, 0xffb15e, 320);
    this.showRing(x, y, 0.32 * scale, 0xff8a3d, 380);
    audio.play('explosion', 0.85 + Math.random() * 0.3);
  }

  /* ------------------------------------------------------------------ */
  /* pickups                                                            */
  /* ------------------------------------------------------------------ */

  private spawnPickup(x: number, y: number, kind: PickupKind): void {
    if (this.pickups.countActive(true) >= 8) return;
    const pickup = this.pickups.get(x, y) as Pickup | null;
    if (!pickup) return;
    pickup.resetPickup(kind, x, clamp(y, 40, H - 80));
  }

  private updatePickups(dt: number): void {
    for (const child of this.pickups.getChildren()) {
      const p = child as Pickup;
      if (!p.active) continue;
      p.age += dt;
      p.y += p.driftSpeed * dt;
      if (this.stats.magnet) {
        const dx = this.player.x - p.x;
        const dy = this.player.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 240 && dist > 1) {
          p.baseX += (dx / dist) * 260 * dt;
          p.y += (dy / dist) * 200 * dt;
        }
      }
      p.x = p.baseX + Math.sin(p.age * 2.6) * 20;
      p.setRotation(Math.sin(p.age * 2) * 0.25);
      const pulse = 1 + Math.sin(p.age * 6) * 0.06;
      p.setScale(pulse);
      if (p.y > H + 40) p.kill();
    }
  }

  private collectPickup(pickup: Pickup): void {
    const kind = pickup.kind;
    const px = pickup.x;
    const py = pickup.y;
    pickup.kill();
    this.showFlare(px, py, 1.1, 0x9ff6ff, 260);
    this.sparkFx.explode(10, px, py);

    if (kind === 'weapon') {
      if (this.weaponLevel < 2) {
        this.weaponLevel++;
        this.showFloat(px, py - 14, t('float.weaponUp'), '#34e8ff', 'float.weaponUp');
        this.updateStatsHud();
        if (this.weaponLevel >= 2 && !this.evolutionId) {
          this.openDraft('evolution');
        }
      } else if (!this.evolutionId) {
        this.openDraft('evolution');
      } else {
        this.addScore(500);
        this.showFloat(px, py - 14, '+500', '#34e8ff');
      }
      audio.play('pickup', 1);
    } else if (kind === 'shield') {
      if (!this.shield) {
        this.shield = true;
        this.showFloat(px, py - 14, t('float.shield'), '#5affa8', 'float.shield');
        this.showRing(this.player.x, this.player.y, 0.4, 0x5affa8, 420);
      } else {
        this.addScore(400);
        this.showFloat(px, py - 14, '+400', '#5affa8');
      }
      audio.play('shield', 1);
    } else {
      if (this.bombs < 5) {
        this.bombs++;
        this.showFloat(px, py - 14, t('float.bombUp'), '#ffd93d', 'float.bombUp');
      } else {
        this.addScore(300);
        this.showFloat(px, py - 14, '+300', '#ffd93d');
      }
      audio.play('pickup', 0.9);
    }
    this.updateStatsHud();
  }

  /* ------------------------------------------------------------------ */
  /* player damage + bomb                                               */
  /* ------------------------------------------------------------------ */

  private hitPlayer(): void {
    if (this.state !== 'playing' || this.gameTime < this.invulnUntil) return;

    if (this.shield) {
      this.shield = false;
      this.invulnUntil = this.gameTime + 1300;
      this.shieldRing.setVisible(false);
      this.showRing(this.player.x, this.player.y, 0.5, 0x5affa8, 480);
      this.showFloat(this.player.x, this.player.y - 40, t('float.shieldDown'), '#5affa8', 'float.shieldDown');
      this.cameras.main.flash(110, 90, 255, 180, false);
      this.cameras.main.shake(160, 0.006);
      audio.play('shield', 0.7);
      this.updateStatsHud();
      return;
    }

    this.lives--;
    this.combo = 0;
    this.multiplier = 1;
    this.comboText.setVisible(false);
    this.cameras.main.shake(320, 0.013);
    this.cameras.main.flash(160, 255, 70, 90, false);
    this.spawnExplosion(this.player.x, this.player.y, 1.5);
    this.clearBulletsNear(this.player.x, this.player.y, 250);
    this.showFloat(this.player.x, this.player.y - 46, t('float.hit'), '#ff5c7a', 'float.hit');
    this.updateStatsHud();

    if (this.lives <= 0) {
      this.player.setVisible(false);
      this.playerGlow.setVisible(false);
      this.flameL.setVisible(false);
      this.flameR.setVisible(false);
      this.shieldRing.setVisible(false);
      this.player.disableBody(true, true);
      this.trailFx.stop();
      this.drones.forEach((drone) => drone.setVisible(false));
      this.bossAura?.setVisible(false);
      this.finishRun(false);
    } else {
      this.invulnUntil = this.gameTime + 2400;
      this.showRing(this.player.x, this.player.y, 0.55, 0x9ff6ff, 500);
    }
  }

  private clearBulletsNear(x: number, y: number, radius: number): void {
    for (const child of this.enemyBullets.getChildren()) {
      const b = child as Bullet;
      if (!b.active) continue;
      if (Math.hypot(b.x - x, b.y - y) < radius) {
        this.sparkFx.explode(2, b.x, b.y);
        b.kill();
      }
    }
  }

  private useBomb(): void {
    if (this.state !== 'playing' || this.bombs <= 0 || this.gameTime < this.bombCooldownUntil) {
      return;
    }
    this.bombs--;
    this.bombCooldownUntil = this.gameTime + 900;
    this.combo = 0;
    this.multiplier = 1;
    this.comboText.setVisible(false);

    audio.play('bomb');
    this.cameras.main.shake(420, 0.016);
    this.cameras.main.flash(180, 140, 230, 255, false);
    this.showRing(this.player.x, this.player.y, 2.6, 0x9ff6ff, 700);
    this.showFlare(this.player.x, this.player.y, 4.5, 0x9ff6ff, 500);

    for (const child of this.enemyBullets.getChildren()) {
      const b = child as Bullet;
      if (!b.active) continue;
      if (Math.random() < 0.18) this.sparkFx.explode(2, b.x, b.y);
      b.kill();
    }

    const waveScale = this.mode === 'endless' ? this.wave : this.levelId;
    const targets = (this.enemies.getChildren() as Enemy[]).filter((e) => e.active);
    for (const enemy of targets) this.damageEnemy(enemy, 180 + waveScale * 12);
    if (this.bossAlive) this.damageBoss(300);
    this.updateStatsHud();
    this.showFloat(this.player.x, this.player.y - 70, t('float.bomb'), '#ffd93d', 'float.bomb');
  }

  /* ------------------------------------------------------------------ */
  /* waves                                                              */
  /* ------------------------------------------------------------------ */

  private startCampaignWave(index: number): void {
    this.waveIndex = index;
    const wave = this.level.waves[index];
    if (!wave) return;
    this.wave = index + 1;
    this.phase = 'active';
    this.showBanner('banner.wave', 0x8ff6ff, 30, { n: this.wave, max: this.level.waves.length });
    this.planWave(wave);
    this.updateWaveHud();
    this.bg.setSpeed(1 + index * 0.02);
  }

  private startEndlessWave(wave: number): void {
    this.wave = wave;
    this.waveIndex = wave - 1;
    this.hpScale = 1 + (wave - 1) * 0.085;
    this.speedScale = 1 + Math.min(0.75, (wave - 1) * 0.03);
    const def = this.makeEndlessWave(wave);
    this.phase = 'active';
    this.showBanner('banner.endlessWave', 0x8ff6ff, 30, { n: wave });
    this.planWave(def);
    this.updateWaveHud();
    this.bg.setSpeed(1 + Math.min(0.8, wave * 0.03));
  }

  private makeEndlessWave(wave: number): WaveDef {
    const pool = endlessPool(wave);
    const kinds = shuffle(pool);
    const groups = 2 + Math.min(2, Math.floor(wave / 4));
    const out: SpawnGroup[] = [];
    const formations: Formation[] = ['line', 'vee', 'arc', 'sides'];
    for (let i = 0; i < groups; i++) {
      const kind = kinds[i % kinds.length];
      const count =
        kind === 'brood' || kind === 'gunner' ? 1 + Math.min(2, Math.floor(wave / 8)) : 3 + Math.min(3, Math.floor(wave / 6));
      out.push({
        kind,
        count,
        formation: formations[(i + wave) % formations.length],
        delay: i * 720
      });
    }
    return { gap: 1200, groups: out };
  }

  private planWave(wave: WaveDef): void {
    const entries: SpawnEntry[] = [];
    const now = this.gameTime + 450;
    wave.groups.forEach((group, gi) => {
      const start = now + (group.delay ?? gi * 650);
      const positions = this.formationPositions(group.formation, group.count);
      positions.forEach((pos, i) => {
        entries.push({
          at: start + i * (group.kind === 'gunner' || group.kind === 'brood' ? 220 : 95),
          kind: group.kind,
          x: pos.x,
          y: pos.y,
          hpFraction: 1
        });
      });
    });
    entries.sort((a, b) => a.at - b.at);
    this.pendingSpawns = entries;
  }

  private formationPositions(formation: Formation, count: number): Array<{ x: number; y: number }> {
    const center = random(110, W - 110);
    const positions: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < count; i++) {
      let x = center;
      let y = -50;
      if (formation === 'line') {
        x = center + (i - (count - 1) / 2) * 54;
      } else if (formation === 'vee') {
        x = center + (i - (count - 1) / 2) * 50;
        y = -50 - Math.abs(i - (count - 1) / 2) * 22;
      } else if (formation === 'sides') {
        x = i % 2 === 0 ? 58 + random(0, 24) : W - 58 - random(0, 24);
        y = -50 - Math.floor(i / 2) * 44;
      } else if (formation === 'arc') {
        const denom = Math.max(1, count - 1);
        x = W * 0.16 + W * 0.68 * (i / denom);
        y = -50 - Math.sin((i / denom) * Math.PI) * 46;
      } else {
        x = random(50, W - 50);
        y = -50 - random(0, 60);
      }
      x = clamp(x + this.noise(x * 0.01, this.wave * 1.7) * 16, 36, W - 36);
      positions.push({ x, y });
    }
    return positions;
  }

  private updateSpawns(): void {
    while (this.pendingSpawns.length > 0 && this.pendingSpawns[0].at <= this.gameTime) {
      const spawn = this.pendingSpawns.shift()!;
      this.spawnEnemy(spawn.kind, spawn.x, spawn.y, spawn.hpFraction);
    }
  }

  private updateWaveFlow(): void {
    if (this.state !== 'playing') return;

    if (this.phase === 'intro' && this.gameTime >= this.phaseTimer) {
      if (this.mode === 'endless') this.startEndlessWave(1);
      else this.startCampaignWave(0);
      return;
    }

    if (this.phase === 'intermission' && this.gameTime >= this.phaseTimer) {
      if (this.mode === 'endless') {
        this.startEndlessWave(this.wave + 1);
      } else if (this.waveIndex + 1 < this.level.waves.length) {
        this.startCampaignWave(this.waveIndex + 1);
      } else if (this.level.bossId) {
        this.beginBossWarning();
      } else {
        this.completeLevel();
      }
      return;
    }

    if (this.phase === 'bossWarning' && this.gameTime >= this.phaseTimer) {
      this.spawnBoss();
      return;
    }

    if (
      this.phase === 'active' &&
      this.pendingSpawns.length === 0 &&
      this.enemies.countActive(true) === 0
    ) {
      if (this.mode === 'endless') {
        if (this.wave % 5 === 0) {
          this.queueEndlessBoss();
        } else {
          this.phase = 'intermission';
          this.phaseTimer = this.gameTime + 1100;
          this.showBanner('banner.waveCleared', 0x8ff6ff, 26);
        }
      } else if (this.waveIndex + 1 < this.level.waves.length) {
        this.phase = 'intermission';
        this.phaseTimer = this.gameTime + (this.level.waves[this.waveIndex + 1]?.gap ?? 1200);
        this.showBanner('banner.waveCleared', 0x8ff6ff, 26);
      } else if (this.level.bossId) {
        this.beginBossWarning();
      } else {
        this.completeLevel();
      }
    }
  }

  private queueEndlessBoss(): void {
    this.bossIndex++;
    this.bossDef = BOSSES[BOSS_IDS[(this.bossIndex - 1) % BOSS_IDS.length]];
    this.bossHpScale = 1 + 0.16 * (this.bossIndex - 1);
    this.beginBossWarning();
  }

  private beginBossWarning(): void {
    if (this.mode === 'campaign' && this.level.bossId) {
      this.bossDef = BOSSES[this.level.bossId];
      this.bossHpScale = this.level.hpMult;
    }
    if (!this.bossDef) return;
    this.phase = 'bossWarning';
    this.phaseTimer = this.gameTime + 2900;
    this.showBanner('banner.bossInbound', 0xff3b5c, 30);
    audio.play('warning');
    this.bg.setSpeed(1.45);
    this.warningGroup.setVisible(true).setAlpha(0).setScale(1);
    this.tweens.add({
      targets: this.warningGroup,
      alpha: 1,
      duration: 180,
      yoyo: true,
      repeat: 6,
      hold: 120,
      onComplete: () => {
        this.warningGroup.setVisible(false);
      }
    });
    this.cameras.main.shake(500, 0.006);
  }

  /* ------------------------------------------------------------------ */
  /* boss                                                               */
  /* ------------------------------------------------------------------ */

  private spawnBoss(): void {
    const def = this.bossDef;
    if (!def) return;
    this.phase = 'boss';
    this.pendingSpawns = [];
    this.tweens.killTweensOf(this.warningGroup);
    this.warningGroup.setVisible(false);
    this.bossAlive = true;
    this.bossEntering = true;
    this.bossMaxHp = Math.round(def.hp * this.bossHpScale);
    this.bossHp = this.bossMaxHp;
    this.bossPhase = 1;
    this.radialAngle = 0;
    this.spiralAngle = 0;
    this.teleportAt = 0;
    this.bossBarColor = def.barColor;
    this.bossAttackNext = def.attacks.map((attack) => this.gameTime + attack.offset);
    this.bossName.setText(t(def.nameKey)).setVisible(true);

    this.bossAura = this.add
      .image(W / 2, -60, 'flare')
      .setScale(2.8, 1.6)
      .setTint(def.tint)
      .setAlpha(0.32)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(31);

    this.boss = this.physics.add.image(W / 2, -200, def.texture).setDepth(33);
    const body = this.boss.body as Phaser.Physics.Arcade.Body;
    body.setSize(def.bodyW, def.bodyH, true);
    body.setAllowGravity(false);
    body.setImmovable(true);

    this.bossCollider = this.physics.add.overlap(this.playerBullets, this.boss, (a, b) => {
      const bullet = a instanceof Bullet ? a : b instanceof Bullet ? b : null;
      if (!bullet || !bullet.active || !this.bossAlive) return;
      if (bullet.hits.has(-1)) return;
      bullet.hits.add(-1);
      const hitX = bullet.x;
      const hitY = bullet.y;
      if (bullet.pierce > 0) bullet.pierce--;
      else bullet.kill();
      this.sparkFx.explode(3, hitX, hitY);
      this.damageBoss(bullet.dmg);
    });
    this.bossTouch = this.physics.add.overlap(this.player, this.boss, () => this.hitPlayer());

    this.laserG = this.add.graphics().setDepth(72);
    this.updateWaveHud();

    this.tweens.add({
      targets: this.boss,
      y: def.entryY,
      duration: 1800,
      ease: 'Cubic.out',
      onComplete: () => {
        if (!this.boss) return;
        this.bossEntering = false;
        this.bossAttackNext = def.attacks.map((attack) => this.gameTime + attack.offset);
        this.showBanner(def.nameKey, def.tint, 34);
      }
    });
    audio.play('warning', 0.8);
  }

  private updateBoss(): void {
    if (!this.boss || !this.bossAlive) {
      this.drawLaser(false);
      return;
    }
    const boss = this.boss;
    const def = this.bossDef!;
    this.bossAura?.setPosition(boss.x, boss.y + 15);
    if (this.bossAura) {
      this.bossAura.setAlpha(0.24 + Math.sin(this.gameTime * 0.004) * 0.08);
    }

    if (this.bossEntering) {
      this.drawLaser(false);
      return;
    }

    const ratio = this.bossHp / this.bossMaxHp;
    const phase = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
    if (phase !== this.bossPhase) {
      this.bossPhase = phase;
      this.cameras.main.shake(300, 0.01);
      this.cameras.main.flash(130, 255, 120, 255, false);
      this.showRing(boss.x, boss.y, 0.7, def.tint, 600);
      this.showFloat(boss.x, boss.y + 80, t('banner.phase', { n: phase }), '#ff9bf0', 'banner.phase', {
        n: phase
      });
      audio.play('warning', 1.25);
    }

    this.moveBoss(boss, def);

    for (let i = 0; i < def.attacks.length; i++) {
      const attack = def.attacks[i];
      if (attack.phase > this.bossPhase) continue;
      if (this.gameTime < this.bossAttackNext[i]) continue;
      this.bossAttackNext[i] = this.gameTime + attack.interval;
      this.executeBossAttack(attack, boss, def);
    }

    this.drawLaser(true);
  }

  private moveBoss(boss: Phaser.Physics.Arcade.Image, def: BossDef): void {
    const t = this.gameTime;
    if (def.movement === 'sway') {
      boss.x = W / 2 + Math.sin(t * 0.00055) * 76;
      boss.y = def.entryY + Math.sin(t * 0.0011) * 12;
      boss.setRotation(Math.sin(t * 0.0004) * 0.035);
    } else if (def.movement === 'strafe') {
      boss.x = W / 2 + Math.sin(t * 0.0008) * W * 0.22;
      boss.y = def.entryY + Math.sin(t * 0.0016) * 16;
      boss.setRotation(Math.cos(t * 0.0008) * 0.06);
    } else if (def.movement === 'figure8') {
      boss.x = W / 2 + Math.sin(t * 0.00062) * W * 0.25;
      boss.y = def.entryY + Math.sin(t * 0.00124) * 46;
      boss.setRotation(Math.cos(t * 0.00062) * 0.08);
    } else {
      if (this.teleportAt === 0) this.teleportAt = t + 2600;
      if (t >= this.teleportAt) {
        const oldX = boss.x;
        const oldY = boss.y;
        this.teleportAt = t + 2400;
        this.showFlare(oldX, oldY, 1.4, def.tint, 320);
        this.sparkFx.explode(12, oldX, oldY);
        boss.x = random(120, W - 120);
        boss.y = def.entryY + random(-24, 24);
        this.showFlare(boss.x, boss.y, 1.8, def.tint, 420);
        this.showRing(boss.x, boss.y, 0.5, def.tint, 420);
        audio.play('shield', 1.1);
      }
      boss.setRotation(Math.sin(t * 0.001) * 0.1);
    }
  }

  private executeBossAttack(attack: BossAttackDef, boss: Phaser.Physics.Arcade.Image, def: BossDef): void {
    const texture = attack.texture ?? 'bullet-enemy';
    const speed = attack.speed ?? 200;
    switch (attack.type) {
      case 'aimed': {
        const turrets = attack.turrets ?? 2;
        const shots = attack.shots ?? 3;
        const spread = attack.spread ?? 0.17;
        for (let i = 0; i < turrets; i++) {
          const offset = (i - (turrets - 1) / 2) * 92;
          const sx = boss.x + offset;
          const sy = boss.y + 46;
          const base = Math.atan2(this.player.y - sy, this.player.x - sx);
          for (let k = 0; k < shots; k++) {
            const fan = (k - (shots - 1) / 2) * spread;
            this.fireEnemyBullet(sx, sy, base + fan, speed, texture, 1, {});
          }
        }
        audio.play('shot', 0.6);
        break;
      }
      case 'radial': {
        const count = attack.count ?? 14;
        for (let i = 0; i < count; i++) {
          const angle = this.radialAngle + (i / count) * Math.PI * 2;
          this.fireEnemyBullet(boss.x, boss.y, angle, speed, texture, 1, {});
        }
        this.radialAngle += 0.23;
        this.showRing(boss.x, boss.y, 0.4, def.tint, 320);
        break;
      }
      case 'wall': {
        const count = attack.count ?? 9;
        const gap = Math.floor(Math.random() * count);
        for (let i = 0; i < count; i++) {
          if (i === gap) continue;
          const x = 24 + (i / (count - 1)) * (W - 48);
          this.fireEnemyBullet(x, boss.y + 66, Math.PI / 2, speed, texture, 1, {});
        }
        audio.play('shot', 0.7);
        break;
      }
      case 'spiral': {
        const count = attack.count ?? 3;
        for (let i = 0; i < count; i++) {
          const angle = this.spiralAngle + (i / count) * Math.PI * 2;
          this.fireEnemyBullet(boss.x, boss.y, angle, speed, texture, 1, {});
        }
        this.spiralAngle += 0.19;
        break;
      }
      case 'snipe': {
        this.bossSnipe(boss);
        break;
      }
      case 'laser': {
        this.startBossLaser(boss, attack.laserCount ?? 3);
        break;
      }
      case 'summon': {
        const count = attack.minionCount ?? 2;
        for (let i = 0; i < count; i++) {
          const x = clamp(boss.x + (i - (count - 1) / 2) * 46, 40, W - 40);
          this.spawnEnemy(attack.minions ?? 'diver', x, boss.y + 60, 1);
        }
        this.showFlare(boss.x, boss.y + 50, 1.4, 0xffd93d, 300);
        break;
      }
    }
  }

  private bossSnipe(boss: Phaser.Physics.Arcade.Image): void {
    const angle = Math.atan2(this.player.y - boss.y, this.player.x - boss.x);
    const line = this.add.graphics().setDepth(72);
    line.lineStyle(2, 0xff3b5c, 0.75);
    line.lineBetween(boss.x, boss.y, boss.x + Math.cos(angle) * 1200, boss.y + Math.sin(angle) * 1200);
    this.tweens.add({ targets: line, alpha: 0.2, duration: 120, yoyo: true, repeat: 4 });
    this.cameras.main.shake(90, 0.003);
    this.time.delayedCall(720, () => {
      line.destroy();
      if (!this.bossAlive || !this.boss) return;
      const target = Math.atan2(this.player.y - this.boss.y, this.player.x - this.boss.x);
      this.fireEnemyBullet(this.boss.x, this.boss.y + 30, target, 560, 'bullet-enemy-needle', 1.3, {});
      audio.play('laser', 1.5);
    });
  }

  private startBossLaser(boss: Phaser.Physics.Arcade.Image, count: number): void {
    const base = Math.atan2(this.player.y - boss.y, this.player.x - boss.x);
    const angles: number[] = [];
    for (let i = 0; i < count; i++) angles.push(base + (i / count) * Math.PI * 2);
    this.laser = {
      activeUntil: this.gameTime + 1650,
      fireAt: this.gameTime + 700,
      angles,
      originX: boss.x,
      originY: boss.y
    };
    this.showFlare(boss.x, boss.y, 2.2, 0xff3b5c, 500);
    audio.play('warning', 1.35);
  }

  private drawLaser(follow: boolean): void {
    const g = this.laserG;
    if (!g) return;
    g.clear();
    const laser = this.laser;
    if (!laser || this.gameTime > laser.activeUntil || !this.bossAlive) {
      this.laser = undefined;
      return;
    }
    if (follow && this.boss) {
      laser.originX = this.boss.x;
      laser.originY = this.boss.y;
    }
    const firing = this.gameTime >= laser.fireAt;
    const alpha = firing ? 0.85 : 0.35;
    const width = firing ? 7 : 2;
    for (const angle of laser.angles) {
      const ex = laser.originX + Math.cos(angle) * 1100;
      const ey = laser.originY + Math.sin(angle) * 1100;
      g.lineStyle(width + 5, 0xff3b5c, alpha * 0.35);
      g.lineBetween(laser.originX, laser.originY, ex, ey);
      g.lineStyle(width, firing ? 0xffffff : 0xffb3c0, alpha);
      g.lineBetween(laser.originX, laser.originY, ex, ey);
      if (firing && this.state === 'playing') {
        const dist = this.pointToRayDistance(
          this.player.x,
          this.player.y,
          laser.originX,
          laser.originY,
          angle
        );
        if (dist < 16) this.hitPlayer();
      }
    }
  }

  private pointToRayDistance(px: number, py: number, ox: number, oy: number, angle: number): number {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const t = (px - ox) * dx + (py - oy) * dy;
    if (t < 0 || t > 1100) return Infinity;
    return Math.abs((px - ox) * dy - (py - oy) * dx);
  }

  private damageBoss(dmg: number): void {
    if (!this.bossAlive) return;
    this.bossHp = Math.max(0, this.bossHp - dmg);
    if (this.boss) {
      this.boss.setTintFill(0xffffff);
      this.time.delayedCall(40, () => {
        if (this.boss && this.bossAlive) this.boss.clearTint();
      });
    }
    if (this.bossHp <= 0) this.killBoss();
  }

  private updateBossBar(): void {
    const g = this.bossBarG;
    g.clear();
    if (!this.bossAlive) {
      this.bossName.setVisible(false);
      return;
    }
    const x = 46;
    const y = 98;
    const w = W - 92;
    const h = 8;
    const ratio = clamp(this.bossHp / this.bossMaxHp, 0, 1);
    g.fillStyle(0x000000, 0.55).fillRoundedRect(x, y, w, h, 3);
    g.lineStyle(1, this.bossBarColor, 0.8).strokeRoundedRect(x, y, w, h, 3);
    if (ratio > 0) {
      g.fillStyle(this.bossBarColor, 0.95).fillRoundedRect(x + 2, y + 2, (w - 4) * ratio, h - 4, 2);
    }
    g.lineStyle(1, 0xffffff, 0.3);
    g.beginPath();
    g.moveTo(x + w * 0.33, y);
    g.lineTo(x + w * 0.33, y + h);
    g.moveTo(x + w * 0.66, y);
    g.lineTo(x + w * 0.66, y + h);
    g.strokePath();
  }

  private killBoss(): void {
    if (!this.boss || !this.bossAlive) return;
    this.bossAlive = false;
    this.bossHp = 0;
    this.bossCollider?.destroy();
    this.bossCollider = undefined;
    this.bossTouch?.destroy();
    this.bossTouch = undefined;
    this.bossBarG.clear();
    this.bossName.setVisible(false);
    this.laser = undefined;
    this.laserG?.clear();
    this.clearAllEnemyBullets();
    for (const child of this.enemies.getChildren()) {
      const enemy = child as Enemy;
      if (enemy.active) enemy.kill();
    }
    this.phase = 'boss';

    const bx = this.boss.x;
    const by = this.boss.y;
    (this.boss.body as Phaser.Physics.Arcade.Body).enable = false;
    const bonus = this.mode === 'endless' ? 3000 + this.wave * 400 : 5000 + this.levelId * 400;
    this.addScore(bonus);
    this.showFloat(bx, by + 60, `+${bonus}`, '#ffd93d');
    this.cameras.main.shake(750, 0.02);
    this.cameras.main.flash(220, 255, 255, 255, false);
    this.showRing(bx, by, 1.4, 0xffffff, 900);
    audio.play('bigExplosion');
    this.showBanner('banner.bossDown', 0xffd93d, 30);

    for (let i = 1; i <= 9; i++) {
      this.time.delayedCall(i * 190, () => {
        const ex = bx + random(-130, 130);
        const ey = by + random(-70, 70);
        this.boomFx.explode(18, ex, ey);
        this.showFlare(ex, ey, 1.8, 0xffb15e, 360);
        if (i % 3 === 0) this.cameras.main.shake(160, 0.006);
      });
    }

    this.tweens.add({
      targets: [this.boss, this.bossAura],
      alpha: 0,
      duration: 1200,
      delay: 900,
      ease: 'Quad.in'
    });
    this.time.delayedCall(1900, () => {
      this.laserG?.destroy();
      this.laserG = undefined;
      this.boss?.destroy();
      this.boss = undefined;
      this.bossAura?.destroy();
      this.bossAura = undefined;
      if (this.mode === 'endless') {
        this.wave++;
        this.phase = 'intermission';
        this.phaseTimer = this.gameTime + 1300;
        this.showBanner('banner.waveCleared', 0xffd93d, 26);
      } else {
        this.completeLevel();
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* score / xp / upgrades                                              */
  /* ------------------------------------------------------------------ */

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.highScore) this.highScore = this.score;
    if (this.score > this.runBest) this.newRecord = true;
    this.scoreText.setText(this.score.toString().padStart(7, '0'));
    this.highText.setText(t('hud.high', { score: this.highScore.toString().padStart(7, '0') }));
    if (points >= 300) {
      gsap.fromTo(
        this.scoreText,
        { scale: 1.15 },
        { scale: 1, duration: 0.22, ease: 'power2.out', overwrite: true }
      );
    }
  }

  private gainXp(amount: number): void {
    if (this.state !== 'playing') return;
    this.xp += amount;
    if (this.xp < this.xpNext) {
      this.refreshXp();
      return;
    }
    this.xp -= this.xpNext;
    this.draftCount++;
    this.xpNext = 6 + this.draftCount * 4;
    this.refreshXp();
    this.openDraft('xp');
  }

  private refreshXp(): void {
    if (!this.xpG) return;
    const g = this.xpG;
    g.clear();
    g.fillStyle(0x03101c, 0.9).fillRect(0, 75, W, 3);
    const ratio = clamp(this.xp / this.xpNext, 0, 1);
    if (ratio > 0) {
      g.fillStyle(0x39f5ff, 0.9).fillRect(0, 75, W * ratio, 3);
      g.fillStyle(0xbff8ff, 0.9).fillRect(Math.max(0, W * ratio - 10), 75, 10, 3);
    }
  }

  private buildDraftChoices(mode: 'xp' | 'evolution'): DraftChoice[] {
    const choices: DraftChoice[] = [];
    const maxed = this.weaponLevel >= 2;
    if (mode === 'evolution' && maxed && !this.evolutionId) {
      for (const evo of this.weapon.evolutions) choices.push({ kind: 'evolution', evo });
    } else if (!maxed) {
      choices.push({ kind: 'weapon' });
    } else if (!this.evolutionId) {
      for (const evo of this.weapon.evolutions) choices.push({ kind: 'evolution', evo });
    }
    const available = (Object.keys(UPGRADES) as UpgradeId[]).filter(
      (id) => (this.upgradeStacks[id] ?? 0) < UPGRADES[id].maxStacks
    );
    for (const id of shuffle(available)) {
      if (choices.length >= PAGE) break;
      choices.push({ kind: 'module', upgrade: UPGRADES[id] });
    }
    let guard = 0;
    while (choices.length < PAGE && guard++ < 10) choices.push({ kind: 'module', upgrade: UPGRADES.power });
    return choices.slice(0, PAGE);
  }

  private openDraft(mode: 'xp' | 'evolution'): void {
    if (this.state !== 'playing' || this.draftPanel) return;
    this.draftChoices = this.buildDraftChoices(mode);
    this.state = 'upgrade';
    this.pointer.active = false;
    this.physics.pause();
    this.trailFx.pause();
    this.boomFx.pause();
    this.sparkFx.pause();
    audio.play('upgrade');

    const panel = this.add.container(W / 2, H / 2).setDepth(700).setAlpha(0);
    const dim = this.add.rectangle(0, 0, W, H, 0x01030a, 0.84).setInteractive();
    const frame = this.add.graphics();
    frame.fillStyle(0x061224, 0.98).fillRoundedRect(-204, -292, 408, 584, 18);
    frame.lineStyle(2, 0x39f5ff, 0.85).strokeRoundedRect(-204, -292, 408, 584, 18);
    frame.fillStyle(0x39f5ff, 0.8).fillRect(-52, -248, 104, 2);
    const title = addText(this, 0, -272, t('upgrade.title'), 30, '#bff8ff', 0.5).setLetterSpacing(5);
    const sub = addText(this, 0, -238, t('upgrade.sub'), 10, '#7fb8c9', 0.5).setLetterSpacing(3);
    panel.add([dim, frame, title, sub]);

    const positions = [-138, 14, 166];
    this.draftChoices.forEach((choice, index) => {
      panel.add(this.createDraftCard(choice, positions[index] ?? 0, index));
    });
    const hint = addText(this, 0, 262, '1  ·  2  ·  3', 10, '#6f93a8', 0.5).setLetterSpacing(3);
    panel.add(hint);

    this.draftPanel = panel;
    gsap.fromTo(panel, { alpha: 0 }, { alpha: 1, duration: 0.18 });
    gsap.fromTo(frame, { scaleX: 0.94, scaleY: 0.94 }, { scaleX: 1, scaleY: 1, duration: 0.24, ease: 'back.out(1.4)' });
  }

  private createDraftCard(choice: DraftChoice, y: number, index: number): Phaser.GameObjects.Container {
    const accent =
      choice.kind === 'evolution'
        ? choice.evo.accent
        : choice.kind === 'module'
          ? choice.upgrade.accent
          : this.weapon.accent;
    const tag =
      choice.kind === 'evolution' ? t('upgrade.evoTag') : choice.kind === 'module' ? t('upgrade.modTag') : t('upgrade.waveTag');
    const name =
      choice.kind === 'evolution'
        ? t(choice.evo.nameKey)
        : choice.kind === 'module'
          ? t(choice.upgrade.nameKey)
          : t('upgrade.weaponUp', {
              name: t(this.weapon.nameKey),
              n: Math.min(3, this.weaponLevel + 2)
            });
    const desc =
      choice.kind === 'evolution'
        ? t(choice.evo.descKey)
        : choice.kind === 'module'
          ? t(choice.upgrade.descKey)
          : t('upgrade.weaponUpDesc');

    const card = this.add.container(0, y).setSize(356, 122);
    const bg = this.add.graphics();
    bg.fillStyle(0x081a2e, 0.96).fillRoundedRect(-178, -61, 356, 122, 12);
    bg.lineStyle(2, accent, 0.9).strokeRoundedRect(-178, -61, 356, 122, 12);
    bg.fillStyle(accent, 0.9).fillRect(-178, -61, 5, 122);
    const tagText = addText(this, -156, -44, `${index + 1}  ·  ${tag}`, 9, '#' + accent.toString(16).padStart(6, '0')).setLetterSpacing(2);
    const nameText = addText(this, -156, -22, name, 20, '#ffffff');
    const descText = addText(this, -156, 14, desc, 11, '#9fc6d8');
    card.add([bg, tagText, nameText, descText]);
    card
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => {
        card.setScale(1.015);
        nameText.setColor('#ffffff');
      })
      .on('pointerout', () => card.setScale(1))
      .on('pointerdown', () => this.pickDraft(index));
    return card;
  }

  private pickDraft(index: number): void {
    if (this.state !== 'upgrade' || !this.draftPanel) return;
    const choice = this.draftChoices[index];
    if (!choice) return;
    this.applyDraftChoice(choice);

    const panel = this.draftPanel;
    this.draftPanel = undefined;
    this.state = 'playing';
    this.physics.resume();
    this.trailFx.resume();
    this.boomFx.resume();
    this.sparkFx.resume();
    this.invulnUntil = Math.max(this.invulnUntil, this.gameTime + 500);
    gsap.killTweensOf(panel);
    panel.destroy();
    audio.play('pickup', 1.15);
    if (this.completionPending) {
      this.completionPending = false;
      this.completeLevel();
    }
  }

  private applyDraftChoice(choice: DraftChoice): void {
    if (choice.kind === 'weapon') {
      this.weaponLevel = Math.min(2, this.weaponLevel + 1);
      this.showFloat(this.player.x, this.player.y - 60, t('float.weaponUp'), '#34e8ff', 'float.weaponUp');
    } else if (choice.kind === 'evolution') {
      this.evolutionId = choice.evo.id;
      this.weaponLevel = 2;
      this.showRing(this.player.x, this.player.y, 0.8, choice.evo.accent, 620);
      this.showBanner(choice.evo.nameKey, choice.evo.accent, 28);
      audio.play('upgrade', 1.2);
    } else {
      const id = choice.upgrade.id;
      this.upgradeStacks[id] = (this.upgradeStacks[id] ?? 0) + 1;
      switch (id) {
        case 'power':
          this.stats.damageMult += 0.15;
          break;
        case 'rapid':
          this.stats.fireRateMult += 0.12;
          break;
        case 'thruster':
          this.stats.moveSpeedMult += 0.1;
          break;
        case 'pierce':
          this.stats.bonusPierce += 1;
          break;
        case 'crit':
          this.stats.critChance += 0.12;
          break;
        case 'aegis':
          this.shield = true;
          this.showRing(this.player.x, this.player.y, 0.45, 0x5affa8, 480);
          break;
        case 'stockpile':
          this.bombs = Math.min(7, this.bombs + 1);
          break;
        case 'life':
          this.lives = Math.min(5, this.lives + 1);
          break;
        case 'magnet':
          this.stats.magnet = true;
          break;
        case 'surge':
          this.stats.damageMult += 0.08;
          this.stats.fireRateMult += 0.08;
          break;
      }
    }
    this.updateStatsHud();
    this.refreshXp();
  }

  /* ------------------------------------------------------------------ */
  /* combo / floating text                                              */
  /* ------------------------------------------------------------------ */

  private updateComboHud(): void {
    if (this.combo < 2) {
      this.comboText.setVisible(false);
      return;
    }
    this.comboText.setVisible(true).setText(t('hud.chain', { mult: this.multiplier.toFixed(1), kills: this.combo }));
    gsap.fromTo(
      this.comboText,
      { scale: 1.3 },
      { scale: 1, duration: 0.18, ease: 'power2.out', overwrite: true }
    );
  }

  private updateCombo(): void {
    if (this.combo > 0 && this.gameTime > this.comboExpire) {
      this.combo = 0;
      this.multiplier = 1;
      this.comboText.setVisible(false);
    }
  }

  private showFloat(
    x: number,
    y: number,
    content: string,
    color: string,
    key?: TKey,
    vars?: Record<string, string | number>
  ): void {
    let item: FloatingText | undefined = this.floatPool.find((f) => f.life <= 0);
    if (!item) {
      item = this.floatPool[this.floatIndex % this.floatPool.length];
      this.floatIndex++;
    }
    item.life = 0.8;
    item.maxLife = 0.8;
    item.vy = 56;
    item.key = key;
    item.vars = vars;
    item.txt
      .setPosition(x, y)
      .setText(content)
      .setColor(color)
      .setAlpha(1)
      .setScale(1.15)
      .setVisible(true);
  }

  private updateFloatingTexts(dt: number): void {
    for (const item of this.floatPool) {
      if (item.life <= 0 || !item.txt.visible) continue;
      item.life -= dt;
      item.txt.y -= item.vy * dt;
      const tNorm = 1 - item.life / item.maxLife;
      item.txt.setAlpha(item.life <= 0 ? 0 : Math.min(1, item.life * 3));
      item.txt.setScale(1.15 - Math.min(0.15, tNorm * 0.5));
      if (item.life <= 0) item.txt.setVisible(false);
    }
  }

  /* ------------------------------------------------------------------ */
  /* fx helpers                                                         */
  /* ------------------------------------------------------------------ */

  private showFlare(x: number, y: number, scale: number, tint: number, duration: number): void {
    const img = this.flarePool[this.flareIndex % this.flarePool.length];
    this.flareIndex++;
    this.tweens.killTweensOf(img);
    img
      .setPosition(x, y)
      .setTint(tint)
      .setScale(scale * 0.35)
      .setAlpha(0.9)
      .setVisible(true);
    this.tweens.add({
      targets: img,
      scale,
      alpha: 0,
      duration,
      ease: 'Quad.out',
      onComplete: () => img.setVisible(false)
    });
  }

  private showRing(x: number, y: number, scale: number, tint: number, duration: number): void {
    const img = this.ringPool[this.ringIndex % this.ringPool.length];
    this.ringIndex++;
    this.tweens.killTweensOf(img);
    img
      .setPosition(x, y)
      .setTint(tint)
      .setScale(0.05)
      .setAlpha(0.85)
      .setVisible(true);
    this.tweens.add({
      targets: img,
      scale,
      alpha: 0,
      duration,
      ease: 'Cubic.out',
      onComplete: () => img.setVisible(false)
    });
  }

  private showBanner(key: TKey, color: number, size: number, vars?: Record<string, string | number>): void {
    this.bannerKey = key;
    this.bannerVars = vars;
    this.banner
      .setText(t(key, vars))
      .setColor('#' + color.toString(16).padStart(6, '0'))
      .setFontSize(size)
      .setAlpha(0)
      .setScale(1.3)
      .setVisible(true);
    gsap.killTweensOf(this.banner);
    gsap
      .timeline()
      .to(this.banner, { alpha: 1, scale: 1, duration: 0.28, ease: 'back.out(2)' })
      .to(this.banner, { alpha: 1, duration: 0.7 })
      .to(this.banner, {
        alpha: 0,
        scale: 1.08,
        duration: 0.4,
        ease: 'power2.in',
        onComplete: () => this.banner.setVisible(false)
      });
  }

  /* ------------------------------------------------------------------ */
  /* HUD + language                                                     */
  /* ------------------------------------------------------------------ */

  private refreshSoundLabel(): void {
    this.soundText.setText(audio.muted ? t('hud.soundOff') : t('hud.soundOn'));
  }

  private updateWaveHud(): void {
    if (!this.levelText) return;
    if (this.mode === 'endless') {
      this.levelText.setText(t('hud.endless', { n: Math.max(1, this.wave) }));
      this.subText.setText(this.phase === 'boss' || this.phase === 'bossWarning' ? t('hud.boss') : '');
      return;
    }
    this.levelText.setText(t('hud.level', { n: this.levelId, max: TOTAL_LEVELS }));
    if (this.phase === 'bossWarning') this.subText.setText(t('hud.bossInbound'));
    else if (this.phase === 'boss') this.subText.setText(`${t('hud.boss')}  ·  ${t(this.level.nameKey)}`);
    else if (this.phase === 'complete') this.subText.setText(t('hud.sectorCleared'));
    else this.subText.setText(`${t(this.level.nameKey)}  ·  ${t('hud.wave', { n: Math.max(1, this.waveIndex + 1), max: this.level.waves.length })}`);
  }

  private updateStatsHud(): void {
    for (let i = 0; i < this.lifeIcons.length; i++) {
      this.lifeIcons[i].setVisible(i < this.lives);
    }
    const evo = this.evolutionId ? WEAPONS[this.weaponId].evolutions.find((e) => e.id === this.evolutionId) : undefined;
    const name = evo ? t(evo.nameKey) : t(this.weapon.shortKey);
    this.weaponText.setText(t('hud.weaponLabel', { name, n: this.weaponLevel + 1 }));
    this.shieldText.setVisible(this.shield);
    this.bombCountText.setText('×' + this.bombs);
    const active = this.bombs > 0;
    this.bombButton.setAlpha(active ? 1 : 0.5);
    this.bombG.clear();
    this.bombG.fillStyle(0x2a2103, 0.88).fillCircle(0, 0, 34);
    this.bombG.lineStyle(2, 0xffd93d, active ? 0.95 : 0.28).strokeCircle(0, 0, 34);
    this.bombG.lineStyle(1, 0xffd93d, active ? 0.35 : 0.1).strokeCircle(0, 0, 28);
  }

  private refreshLanguage(): void {
    this.highText?.setText(t('hud.high', { score: this.highScore.toString().padStart(7, '0') }));
    this.shieldText?.setText(t('hud.shieldOnline'));
    this.bombLabelText?.setText(t('hud.bomb'));
    this.pauseText?.setText(t('hud.pause'));
    this.hint?.setText(t('hud.hint'));
    this.warningTitle?.setText(t('warning.title'));
    this.warningSub?.setText(t('warning.sub'));
    if (this.bossDef) this.bossName?.setText(t(this.bossDef.nameKey));
    this.updateWaveHud();
    this.updateStatsHud();
    this.refreshSoundLabel();
    if (this.comboText?.visible) {
      this.comboText.setText(t('hud.chain', { mult: this.multiplier.toFixed(1), kills: this.combo }));
    }
    if (this.banner.visible && this.bannerKey) {
      const text =
        this.bannerKey === 'banner.level'
          ? t('banner.level', { n: this.levelId, name: t(this.level.nameKey) })
          : t(this.bannerKey, this.bannerVars);
      this.banner.setText(text);
    }
    for (const item of this.floatPool) {
      if (item.life > 0 && item.key) item.txt.setText(t(item.key, item.vars));
    }
    this.panelRefresh?.();
  }

  /* ------------------------------------------------------------------ */
  /* pause                                                              */
  /* ------------------------------------------------------------------ */

  private togglePause = (): void => {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.physics.pause();
      this.tweens.pauseAll();
      this.time.paused = true;
      this.trailFx.pause();
      this.boomFx.pause();
      this.sparkFx.pause();
      audio.duckMusic(true);
      this.openPausePanel();
    } else if (this.state === 'paused') {
      this.resumeGame();
    }
  };

  private resumeGame = (): void => {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.physics.resume();
    this.tweens.resumeAll();
    this.time.paused = false;
    this.trailFx.resume();
    this.boomFx.resume();
    this.sparkFx.resume();
    audio.duckMusic(false);
    if (this.pausePanel) {
      const panel = this.pausePanel;
      this.pausePanel = undefined;
      this.panelRefresh = undefined;
      gsap.killTweensOf(panel);
      panel.destroy();
    }
    if (this.completionPending) {
      this.completionPending = false;
      this.completeLevel();
    }
  };

  private openPausePanel(): void {
    if (this.pausePanel) return;
    const panel = this.add.container(W / 2, H / 2).setDepth(500).setAlpha(0);
    const dim = this.add.rectangle(0, 0, W, H, 0x01030a, 0.8).setInteractive();
    const frame = this.add.graphics();
    frame.fillStyle(0x061224, 0.96).fillRoundedRect(-176, -186, 352, 372, 16);
    frame.lineStyle(2, 0x39f5ff, 0.85).strokeRoundedRect(-176, -186, 352, 372, 16);
    frame.fillStyle(0x39f5ff, 0.8).fillRect(-60, -118, 120, 2);
    const title = addText(this, 0, -146, t('pause.title'), 36, '#bff8ff', 0.5).setLetterSpacing(5);
    const score = addText(
      this,
      0,
      -80,
      t('pause.score', { score: this.score.toString().padStart(7, '0') }),
      15,
      '#ffd93d',
      0.5
    );
    const resume = makeButton(this, {
      x: 0,
      y: 10,
      w: 240,
      h: 52,
      label: t('pause.resume'),
      accent: 0x39f5ff,
      onClick: () => this.resumeGame()
    });
    const menu = makeButton(this, {
      x: 0,
      y: 78,
      w: 240,
      h: 48,
      label: t('pause.abandon'),
      accent: 0xff4fd8,
      filled: false,
      fontSize: 16,
      onClick: () => this.toLevelSelect()
    });
    const hint = addText(this, 0, 140, t('pause.hint'), 11, '#6f93a8', 0.5).setLetterSpacing(2);
    const lang = makeLangToggle(this, 0, 178, 11);
    const refresh = (): void => {
      title.setText(t('pause.title'));
      score.setText(t('pause.score', { score: this.score.toString().padStart(7, '0') }));
      setButtonLabel(resume, t('pause.resume'));
      setButtonLabel(menu, t('pause.abandon'));
      hint.setText(t('pause.hint'));
    };
    this.panelRefresh = refresh;
    refresh();
    panel.add([dim, frame, title, score, resume, menu, hint, lang.container]);
    this.pausePanel = panel;
    gsap.fromTo(panel, { alpha: 0 }, { alpha: 1, duration: 0.2 });
    gsap.fromTo(frame, { scaleX: 0.92, scaleY: 0.92 }, { scaleX: 1, scaleY: 1, duration: 0.25, ease: 'back.out(1.4)' });
  }

  /* ------------------------------------------------------------------ */
  /* run end                                                            */
  /* ------------------------------------------------------------------ */

  private completeLevel(): void {
    if (this.state !== 'playing') {
      if (this.state === 'paused' || this.state === 'upgrade') this.completionPending = true;
      return;
    }
    const clearBonus = 800 + this.levelId * 120;
    this.addScore(clearBonus);
    this.showFloat(this.player.x, this.player.y - 70, `+${clearBonus}`, '#ffd93d');
    const stars = 1 + (this.score >= this.level.star2 ? 1 : 0) + (this.score >= this.level.star3 ? 1 : 0);
    this.newRecord = this.score > this.runBest;
    this.progress = recordLevelResult(this.progress, this.levelId, stars, this.score);
    this.progress = setProgressWeapon(this.progress, this.weaponId);
    saveProgress(this.progress);
    this.runBest = Math.max(this.runBest, this.score);
    this.highScore = Math.max(this.highScore, this.score);
    this.phase = 'complete';
    this.updateWaveHud();
    this.finishRun(true);
  }

  private finishRun(victory: boolean): void {
    if (this.state !== 'playing') return;
    this.state = victory ? 'victory' : 'gameover';
    this.endKind = victory ? 'clear' : this.mode === 'endless' ? 'endless' : 'fail';
    this.endReady = false;
    this.physics.pause();
    this.pointer.active = false;
    this.trailFx.stop();
    this.pauseText.disableInteractive();
    this.soundText.disableInteractive();
    this.bombButton.disableInteractive();
    this.comboText.setVisible(false);
    this.warningGroup.setVisible(false);
    this.bossBarG.clear();
    this.bossName.setVisible(false);
    this.laserG?.clear();
    audio.duckMusic(true);
    audio.play(victory ? 'victory' : 'gameover');

    if (!victory) {
      this.newRecord = this.score > this.runBest;
      if (this.mode === 'endless') {
        this.progress = recordEndlessResult(this.progress, this.score);
      } else {
        this.progress = recordLevelResult(this.progress, this.levelId, 0, this.score);
        this.progress = setProgressWeapon(this.progress, this.weaponId);
      }
      saveProgress(this.progress);
      this.runBest = Math.max(this.runBest, this.score);
    }
    this.highText.setText(t('hud.high', { score: this.highScore.toString().padStart(7, '0') }));
    this.updateWaveHud();

    this.time.delayedCall(victory ? 550 : 900, () => this.showEndPanel());
  }

  private showEndPanel(): void {
    if (this.endPanel) return;
    this.endReady = true;
    const victory = this.endKind === 'clear';
    const endless = this.endKind === 'endless';
    const campaignDone = victory && this.levelId >= TOTAL_LEVELS;
    const accent = victory ? 0x5affa8 : endless ? 0xffd93d : 0xff5c7a;
    const accentCss = victory ? '#5affa8' : endless ? '#ffd93d' : '#ff5c7a';
    const panel = this.add.container(W / 2, H / 2).setDepth(600).setAlpha(0);
    const dim = this.add.rectangle(0, 0, W, H, 0x01030a, 0.86).setInteractive();
    const frame = this.add.graphics();
    frame.fillStyle(0x061224, 0.97).fillRoundedRect(-202, -300, 404, 600, 18);
    frame.lineStyle(2, accent, 0.9).strokeRoundedRect(-202, -300, 404, 600, 18);
    frame.fillStyle(accent, 0.9).fillRect(-76, -248, 152, 2);
    frame.fillStyle(0x39f5ff, 0.55).fillRect(-202, -26, 404, 1);

    const eyebrow = addText(
      this,
      0,
      -272,
      endless ? t('end.endlessEyebrow') : victory ? t('end.clearedEyebrow') : t('end.failedEyebrow'),
      9,
      endless ? '#ffd93d' : victory ? '#8ff6ff' : '#ffb3c0',
      0.5
    ).setLetterSpacing(3);
    const title = addText(
      this,
      0,
      -226,
      endless ? t('end.endlessOver') : campaignDone ? t('end.campaignDone') : victory ? t('end.levelClear') : t('end.levelFailed'),
      28,
      accentCss,
      0.5
    ).setLetterSpacing(3);

    const children: Phaser.GameObjects.GameObject[] = [dim, frame, eyebrow, title];

    if (victory) {
      const stars = 1 + (this.score >= this.level.star2 ? 1 : 0) + (this.score >= this.level.star3 ? 1 : 0);
      const starG = this.add.graphics();
      this.drawStars(starG, 0, -182, 16, stars);
      children.push(starG);
    }

    const statsText = addText(
      this,
      0,
      -132,
      endless
        ? t('end.endlessStats', { wave: Math.max(1, this.wave), kills: this.kills })
        : t('end.levelStats', {
            n: this.levelId,
            wave: Math.max(1, Math.min(this.waveIndex + 1, this.level.waves.length)),
            waves: this.level.waves.length,
            kills: this.kills
          }),
      10,
      '#8fb6c9',
      0.5
    ).setLetterSpacing(1);
    const scoreLabel = addText(this, 0, -82, t('end.finalScore'), 10, '#7fb8c9', 0.5).setLetterSpacing(3);
    const scoreValue = addText(this, 0, -54, this.score.toString(), 40, '#ffffff', 0.5);
    const bestValue = endless ? Math.max(this.runBest, this.score) : this.runBest;
    const bestLabel = addText(this, 0, 8, t('end.bestScore', { score: bestValue.toString().padStart(7, '0') }), 12, '#ffd93d', 0.5).setLetterSpacing(1);
    let recordText: Phaser.GameObjects.Text | undefined;
    if (this.newRecord && this.score > 0) {
      recordText = addText(this, 0, 34, t('end.newRecord'), 12, '#ffd93d', 0.5).setLetterSpacing(2);
    }
    children.push(statsText, scoreLabel, scoreValue, bestLabel);
    if (recordText) children.push(recordText);

    const buttons: Phaser.GameObjects.Container[] = [];
    const buttonY = 88;
    if (victory) {
      const lastLevel = this.levelId >= TOTAL_LEVELS;
      const next = makeButton(this, {
        x: 0,
        y: buttonY,
        w: 260,
        h: 50,
        label: lastLevel ? t('select.endless') : t('end.nextLevel'),
        accent: lastLevel ? 0xffd93d : 0x39f5ff,
        onClick: () => (lastLevel ? this.startEndless() : this.restartRun(this.levelId + 1))
      });
      const retry = makeButton(this, {
        x: 0,
        y: buttonY + 60,
        w: 260,
        h: 44,
        label: t('end.retry'),
        accent: 0xff4fd8,
        filled: false,
        fontSize: 15,
        onClick: () => this.restartRun()
      });
      const select = makeButton(this, {
        x: 0,
        y: buttonY + 116,
        w: 260,
        h: 44,
        label: t('end.menu'),
        accent: 0x8ff6ff,
        filled: false,
        fontSize: 15,
        onClick: () => this.toLevelSelect()
      });
      buttons.push(next, retry, select);
      children.push(next, retry, select);
    } else {
      const retry = makeButton(this, {
        x: 0,
        y: buttonY,
        w: 260,
        h: 50,
        label: endless ? t('end.retryEndless') : t('end.retry'),
        accent: 0x39f5ff,
        onClick: () => this.restartRun()
      });
      const select = makeButton(this, {
        x: 0,
        y: buttonY + 60,
        w: 260,
        h: 44,
        label: t('end.menu'),
        accent: 0xff4fd8,
        filled: false,
        fontSize: 15,
        onClick: () => this.toLevelSelect()
      });
      buttons.push(retry, select);
      children.push(retry, select);
    }

    const hint = addText(this, 0, 238, t('end.hint'), 10, '#6f93a8', 0.5).setLetterSpacing(2);
    const lang = makeLangToggle(this, 0, 270, 11);
    children.push(hint, lang.container);

    const refresh = (): void => {
      eyebrow.setText(
        endless ? t('end.endlessEyebrow') : victory ? t('end.clearedEyebrow') : t('end.failedEyebrow')
      );
      title.setText(
        endless
          ? t('end.endlessOver')
          : campaignDone
            ? t('end.campaignDone')
            : victory
              ? t('end.levelClear')
              : t('end.levelFailed')
      );
      statsText.setText(
        endless
          ? t('end.endlessStats', { wave: Math.max(1, this.wave), kills: this.kills })
          : t('end.levelStats', {
              n: this.levelId,
              wave: Math.max(1, Math.min(this.waveIndex + 1, this.level.waves.length)),
              waves: this.level.waves.length,
              kills: this.kills
            })
      );
      scoreLabel.setText(t('end.finalScore'));
      bestLabel.setText(t('end.bestScore', { score: bestValue.toString().padStart(7, '0') }));
      recordText?.setText(t('end.newRecord'));
      setButtonLabel(buttons[0], victory ? (this.levelId >= TOTAL_LEVELS ? t('select.endless') : t('end.nextLevel')) : endless ? t('end.retryEndless') : t('end.retry'));
      if (buttons[1]) setButtonLabel(buttons[1], victory ? t('end.retry') : t('end.menu'));
      if (buttons[2]) setButtonLabel(buttons[2], t('end.menu'));
      hint.setText(t('end.hint'));
    };
    this.panelRefresh = refresh;
    refresh();

    panel.add(children);
    this.endPanel = panel;
    gsap.fromTo(panel, { alpha: 0, y: H / 2 + 24 }, { alpha: 1, y: H / 2, duration: 0.42, ease: 'power3.out' });
    gsap.fromTo(frame, { scaleX: 0.9, scaleY: 0.9 }, { scaleX: 1, scaleY: 1, duration: 0.5, ease: 'back.out(1.5)' });
    if (victory) this.cameras.main.flash(260, 120, 255, 190, false);
  }

  private drawStars(g: Phaser.GameObjects.Graphics, cx: number, cy: number, size: number, filled: number): void {
    for (let i = 0; i < 3; i++) {
      const x = cx + (i - 1) * 44;
      const isFilled = i < filled;
      g.fillStyle(isFilled ? 0xffd93d : 0x0a1a2b, isFilled ? 0.95 : 0.9);
      g.lineStyle(2, isFilled ? 0xffe98a : 0x2a4a5e, 0.95);
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const angle = -Math.PI / 2 + (k * Math.PI) / 5;
        const r = k % 2 === 0 ? size : size * 0.45;
        const px = x + Math.cos(angle) * r;
        const py = cy + Math.sin(angle) * r;
        if (k === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fillPath();
      g.strokePath();
    }
  }

  private restartRun(levelId?: number): void {
    if (!this.endReady && levelId === undefined) return;
    audio.duckMusic(false);
    audio.play('pickup', 1.3);
    this.scene.restart({
      mode: this.mode,
      levelId: this.mode === 'campaign' ? (levelId ?? this.levelId) : this.levelId,
      weaponId: this.weaponId
    });
  }

  private startEndless(): void {
    audio.duckMusic(false);
    audio.play('pickup', 1.3);
    this.scene.restart({ mode: 'endless', levelId: this.levelId, weaponId: this.weaponId });
  }

  private toLevelSelect(): void {
    audio.duckMusic(false);
    this.scene.start('LevelSelect');
  }

  /* ------------------------------------------------------------------ */
  /* misc                                                               */
  /* ------------------------------------------------------------------ */

  private clearAllEnemyBullets(): void {
    for (const child of this.enemyBullets.getChildren()) {
      const b = child as Bullet;
      if (b.active) b.kill();
    }
  }

  private exposeDebugHooks(): void {
    if (!import.meta.env.DEV) return;
    // Dev-only QA bridge: lets the screenshot harness jump to a boss or an upgrade draft.
    const debugWindow = window as unknown as DebugWindow;
    debugWindow.__NEON_DEBUG = {
      scene: this,
      jumpToBoss: () => {
        this.pendingSpawns = [];
        for (const child of this.enemies.getChildren()) {
          const e = child as Enemy;
          if (e.active) e.kill();
        }
        if (this.mode === 'campaign' && this.level.bossId) {
          this.bossDef = BOSSES[this.level.bossId];
          this.bossHpScale = this.level.hpMult;
        } else {
          this.bossDef = BOSSES[BOSS_IDS[(this.bossIndex + 1) % BOSS_IDS.length]];
          this.bossHpScale = 1.2;
        }
        this.spawnBoss();
      },
      openUpgrade: () => {
        this.weaponLevel = 2;
        this.evolutionId = undefined;
        this.updateStatsHud();
        this.openDraft('evolution');
      },
      grantXp: (amount: number) => this.gainXp(amount)
    };
  }
}
