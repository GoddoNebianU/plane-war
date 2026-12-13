import Phaser from 'phaser';
import gsap from 'gsap';
import { clamp, random, sample, shuffle } from 'lodash-es';
import { createNoise2D } from 'simplex-noise';
import { audio } from '../audio';
import { GAME_HEIGHT, GAME_WIDTH, createBackground, type Background } from '../background';
import { Bullet, Enemy, Pickup, type EnemyKind, type PickupKind } from '../entities';
import { onLangChange, t, type TKey } from '../i18n';
import { addText, makeButton, makeLangToggle, setButtonLabel, textStyle } from '../ui';

const W = GAME_WIDTH;
const H = GAME_HEIGHT;
const MAX_WAVES = 6;
const HIGH_KEY = 'neonwing.highscore';
const FIRE_INTERVAL = 110;
const PLAYER_SPEED = 440;

type GameState = 'playing' | 'paused' | 'gameover' | 'victory';
type WavePhase = 'intermission' | 'active' | 'warning' | 'boss' | 'done';

interface SpawnEntry {
  at: number;
  kind: EnemyKind;
  x: number;
  y: number;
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

export class GameScene extends Phaser.Scene {
  private bg!: Background;
  private noise = createNoise2D();

  private player!: Phaser.Physics.Arcade.Image;
  private playerGlow!: Phaser.GameObjects.Image;
  private flameL!: Phaser.GameObjects.Image;
  private flameR!: Phaser.GameObjects.Image;
  private shieldRing!: Phaser.GameObjects.Image;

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
  private wavePhase: WavePhase = 'intermission';
  private gameTime = 0;
  private score = 0;
  private highScore = 0;
  private startHighScore = 0;
  private newRecord = false;
  private lives = 3;
  private bombs = 3;
  private weapon = 1;
  private shield = false;
  private invulnUntil = 0;
  private nextFire = 0;
  private bombCooldownUntil = 0;
  private combo = 0;
  private multiplier = 1;
  private comboExpire = 0;
  private kills = 0;

  private wave = 0;
  private nextWave = 1;
  private waveTimer = 0;
  private pendingSpawns: SpawnEntry[] = [];

  private boss?: Phaser.Physics.Arcade.Image;
  private bossAura?: Phaser.GameObjects.Image;
  private bossCollider?: Phaser.Physics.Arcade.Collider;
  private bossAlive = false;
  private bossEntering = false;
  private bossHp = 0;
  private bossMaxHp = 0;
  private bossPhase = 0;
  private bossNextAimed = 0;
  private bossNextRadial = 0;
  private radialAngle = 0;

  private pointer: PointerDrag = { active: false, offsetX: 0, offsetY: 0, targetX: 0, targetY: 0 };

  private scoreLabel!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private highText!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;
  private weaponText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private shieldText!: Phaser.GameObjects.Text;
  private lifeIcons: Phaser.GameObjects.Image[] = [];
  private barG!: Phaser.GameObjects.Graphics;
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
  private floatPool: FloatingText[] = [];
  private floatIndex = 0;

  constructor() {
    super('Game');
  }

  create(): void {
    this.physics.resume();
    this.time.paused = false;
    this.tweens.resumeAll();
    this.state = 'playing';
    this.wavePhase = 'intermission';
    this.gameTime = 0;
    this.score = 0;
    this.newRecord = false;
    this.lives = 3;
    this.bombs = 3;
    this.weapon = 1;
    this.shield = false;
    this.invulnUntil = 0;
    this.nextFire = 0;
    this.bombCooldownUntil = 0;
    this.combo = 0;
    this.multiplier = 1;
    this.comboExpire = 0;
    this.kills = 0;
    this.wave = 0;
    this.nextWave = 1;
    this.waveTimer = 0;
    this.pendingSpawns = [];
    this.pointer = { active: false, offsetX: 0, offsetY: 0, targetX: W / 2, targetY: H - 140 };
    this.endReady = false;
    this.pausePanel = undefined;
    this.endPanel = undefined;
    this.panelRefresh = undefined;
    this.bannerKey = undefined;
    this.bannerVars = undefined;
    this.boss = undefined;
    this.bossAura = undefined;
    this.bossCollider = undefined;
    this.bossAlive = false;
    this.bossEntering = false;
    this.bossHp = 0;
    this.bossPhase = 0;
    this.radialAngle = 0;
    this.bossBarColor = 0xb84cff;
    this.lifeIcons = [];
    this.flarePool = [];
    this.ringPool = [];
    this.flareIndex = 0;
    this.ringIndex = 0;
    this.floatPool = [];
    this.floatIndex = 0;
    this.startHighScore = this.readHighScore();
    this.highScore = this.startHighScore;

    this.bg = createBackground(this);
    this.createPools();
    this.createPlayer();
    this.createFx();
    this.createHud();
    this.createCollisions();
    this.bindInput();
    this.langUnsub?.();
    this.langUnsub = onLangChange(() => this.refreshLanguage());

    this.cameras.main.fadeIn(350, 0, 0, 0);
    this.showBanner('banner.ready', 0x8ff6ff, 34);
    this.waveTimer = this.gameTime + 1800;
    this.waveText.setText(this.waveLabel());
    audio.duckMusic(false);
    audio.startMusic();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
  }

  /* ------------------------------------------------------------------ */
  /* setup                                                              */
  /* ------------------------------------------------------------------ */

  private readHighScore(): number {
    try {
      return Number(localStorage.getItem(HIGH_KEY) ?? 0) || 0;
    } catch {
      return 0;
    }
  }

  private createPools(): void {
    this.playerBullets = this.physics.add.group({ classType: Bullet, maxSize: 180 });
    this.enemyBullets = this.physics.add.group({ classType: Bullet, maxSize: 240 });
    this.enemies = this.physics.add.group({ classType: Enemy, maxSize: 70 });
    this.pickups = this.physics.add.group({ classType: Pickup, maxSize: 18 });

    for (let i = 0; i < 110; i++) {
      const b = this.playerBullets.create(-200, -200, 'bullet-player') as Bullet;
      b.disableBody(true, true);
    }
    for (let i = 0; i < 150; i++) {
      const b = this.enemyBullets.create(-200, -200, 'bullet-enemy') as Bullet;
      b.disableBody(true, true);
    }
    for (let i = 0; i < 48; i++) {
      const e = this.enemies.create(-200, -200, 'enemy-diver') as Enemy;
      e.disableBody(true, true);
    }
    for (let i = 0; i < 12; i++) {
      const p = this.pickups.create(-200, -200, 'pickup-w') as Pickup;
      p.disableBody(true, true);
    }

    for (let i = 0; i < 18; i++) {
      const img = this.add
        .image(-100, -100, 'flare')
        .setDepth(74)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false);
      this.flarePool.push(img);
    }
    for (let i = 0; i < 8; i++) {
      const img = this.add
        .image(-100, -100, 'ring')
        .setDepth(73)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false);
      this.ringPool.push(img);
    }
    for (let i = 0; i < 18; i++) {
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

  private createHud(): void {
    const hud = this.add.graphics().setDepth(100);
    hud.fillStyle(0x020711, 0.92).fillRect(0, 0, W, 78);
    hud.fillStyle(0x39f5ff, 0.35).fillRect(0, 77, W, 1);
    hud.fillStyle(0xff4fd8, 0.5).fillRect(0, 0, 46, 2);
    hud.fillStyle(0x39f5ff, 0.5).fillRect(W - 46, 0, 46, 2);

    this.scoreLabel = addText(this, 16, 8, t('hud.score'), 10, '#7fb8c9').setLetterSpacing(2).setDepth(105);
    this.scoreText = addText(this, 16, 18, '0000000', 26, '#ffffff').setDepth(105);
    this.highText = addText(
      this,
      16,
      52,
      t('hud.high', { score: this.highScore.toString().padStart(7, '0') }),
      11,
      '#ffd93d'
    )
      .setLetterSpacing(1)
      .setDepth(105);

    this.waveText = addText(this, W / 2, 12, t('hud.wave', { n: 1, max: MAX_WAVES }), 12, '#bff8ff', 0.5)
      .setLetterSpacing(2)
      .setDepth(105);

    for (let i = 0; i < 3; i++) {
      const icon = this.add
        .image(W - 26 - i * 22, 26, 'player')
        .setScale(0.24)
        .setDepth(105);
      this.lifeIcons.push(icon);
    }
    this.weaponText = addText(this, W - 16, 52, t('hud.weapon', { n: 1 }), 11, '#9ff6ff', 1, 0.5)
      .setLetterSpacing(1)
      .setDepth(105);

    this.shieldText = addText(this, W / 2, 50, t('hud.shieldOnline'), 11, '#5affa8', 0.5)
      .setLetterSpacing(2)
      .setVisible(false)
      .setDepth(106);

    this.comboText = addText(this, 16, 112, '', 15, '#ffd93d')
      .setLetterSpacing(1)
      .setVisible(false)
      .setDepth(106);

    this.barG = this.add.graphics().setDepth(104);
    this.bossName = addText(this, W / 2, 86, t('boss.name'), 10, '#ff9bf0', 0.5)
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

    this.hint = addText(
      this,
      W / 2 - 34,
      H - 58,
      t('hud.hint'),
      9,
      '#5f7f91',
      0.5
    ).setLetterSpacing(0.5).setDepth(106);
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
    if (this.state === 'gameover' || this.state === 'victory') {
      if (!this.endReady) return;
      if (event.code === 'KeyR' || event.code === 'Enter' || event.code === 'Space') {
        this.restartGame();
      } else if (event.code === 'Escape') {
        this.toMenu();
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
    if (this.state === 'paused') return;
    if (this.state !== 'playing') return;

    this.gameTime += ms;
    const dt = ms / 1000;
    this.bg.update(dt);
    this.updatePlayer();
    this.updateFiring();
    this.updateBullets();
    this.updateEnemies(dt);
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

  private updatePlayer(): void {
    const left = this.cursors.left.isDown || this.wasd.A.isDown;
    const right = this.cursors.right.isDown || this.wasd.D.isDown;
    const up = this.cursors.up.isDown || this.wasd.W.isDown;
    const down = this.cursors.down.isDown || this.wasd.S.isDown;
    let kx = (right ? 1 : 0) - (left ? 1 : 0);
    let ky = (down ? 1 : 0) - (up ? 1 : 0);

    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky) || 1;
      kx /= len;
      ky /= len;
      this.player.setVelocity(kx * PLAYER_SPEED, ky * PLAYER_SPEED);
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
    if (this.gameTime < this.nextFire) return;
    this.nextFire = this.gameTime + FIRE_INTERVAL;
    const x = this.player.x;
    const y = this.player.y - 36;
    if (this.weapon === 1) {
      this.shoot(x, y, 0);
    } else if (this.weapon === 2) {
      this.shoot(x - 10, y + 4, 0);
      this.shoot(x + 10, y + 4, 0);
    } else {
      this.shoot(x, y - 2, 0);
      this.shoot(x - 9, y + 6, -170);
      this.shoot(x + 9, y + 6, 170);
    }
    this.showFlare(x, y - 6, 0.5, 0x9ff6ff, 150);
    audio.play('shot', 0.94 + Math.random() * 0.12);
  }

  private shoot(x: number, y: number, vx: number): void {
    const bullet = this.playerBullets.get(x, y) as Bullet | null;
    if (!bullet) return;
    bullet.fire(x, y, vx, -880, 'bullet-player', 9, 1);
  }

  private updateBullets(): void {
    for (const child of this.playerBullets.getChildren()) {
      const b = child as Bullet;
      if (!b.active) continue;
      if (b.y < -50 || b.y > H + 50 || b.x < -40 || b.x > W + 40) b.kill();
    }
    for (const child of this.enemyBullets.getChildren()) {
      const b = child as Bullet;
      if (!b.active) continue;
      if (b.y < -60 || b.y > H + 60 || b.x < -60 || b.x > W + 60) b.kill();
    }
  }

  /* ------------------------------------------------------------------ */
  /* enemies                                                            */
  /* ------------------------------------------------------------------ */

  private updateEnemies(dt: number): void {
    const ms = dt * 1000;
    for (const child of this.enemies.getChildren()) {
      const e = child as Enemy;
      if (!e.active) continue;
      e.age += ms;

      switch (e.kind) {
        case 'diver': {
          e.setVelocity(0, e.speed);
          break;
        }
        case 'swayer': {
          const targetX = e.spawnX + Math.sin(e.age * 0.001 * e.ampFreq + e.phase) * e.amp;
          e.setVelocity((targetX - e.x) * 8, e.speed);
          e.fireAt -= ms;
          if (e.fireAt <= 0 && e.y > 40) {
            const angle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
            this.fireEnemyBullet(e.x, e.y + 18, angle, 185, 'bullet-enemy', 0.85);
            e.fireAt = 2100 + Math.random() * 1100;
          }
          break;
        }
        case 'gunner': {
          if (e.mode === 'enter') {
            e.setVelocity(0, e.speed);
            if (e.y >= e.targetY) e.mode = 'hold';
          } else {
            const targetX = e.spawnX + Math.sin(e.age * 0.0011 + e.phase) * 55;
            e.setVelocity((targetX - e.x) * 6, Math.sin(e.age * 0.002 + e.phase) * 20);
            e.fireAt -= ms;
            if (e.fireAt <= 0) {
              const base = Math.atan2(this.player.y - e.y, this.player.x - e.x);
              for (let k = -1; k <= 1; k++) {
                this.fireEnemyBullet(e.x, e.y + 22, base + k * 0.18, 205, 'bullet-enemy-orange', 1);
              }
              e.fireAt = 1500 + Math.random() * 600;
            }
          }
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
      }

      if (e.y > H + 70 || e.x < -90 || e.x > W + 90) e.kill();
    }
  }

  private fireEnemyBullet(
    x: number,
    y: number,
    angle: number,
    speed: number,
    texture: string,
    scale: number
  ): void {
    const bullet = this.enemyBullets.get(x, y) as Bullet | null;
    if (!bullet) return;
    bullet.fire(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, texture, 0, scale);
  }

  private spawnEnemy(kind: EnemyKind, x: number, y: number): void {
    const enemy = this.enemies.get(x, y) as Enemy | null;
    if (!enemy) return;
    enemy.resetEnemy(kind, x, y, this.wave);
    const pop = { t: 0 };
    this.tweens.add({
      targets: pop,
      t: 1,
      duration: 240,
      ease: 'Quad.out',
      onUpdate: () => {
        if (!enemy.active) return;
        enemy.setScale(0.5 + pop.t * 0.5);
        enemy.setAlpha(pop.t);
      },
      onComplete: () => {
        if (enemy.active) enemy.setScale(1).setAlpha(1);
      }
    });
  }

  private bulletHitsEnemy(bullet: Bullet, enemy: Enemy): void {
    if (!bullet.active || !enemy.active) return;
    const x = bullet.x;
    const y = bullet.y;
    bullet.kill();
    this.sparkFx.explode(3, x, y);
    this.damageEnemy(enemy, bullet.dmg);
    if (Math.random() < 0.35) audio.play('hit', 0.9 + Math.random() * 0.35);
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
    const kind = enemy.kind;
    const value = enemy.scoreValue;
    enemy.kill();

    const scale = kind === 'gunner' ? 1.35 : 1;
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

    const dropChance = kind === 'gunner' ? 0.8 : 0.22;
    if (Math.random() < dropChance) {
      const roll = Math.random();
      const type: PickupKind = roll < 0.6 ? 'weapon' : roll < 0.87 ? 'shield' : 'bomb';
      this.spawnPickup(x, y, type);
    }
    if (kind === 'gunner') this.cameras.main.shake(90, 0.004);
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
      p.x = p.baseX + Math.sin(p.age * 2.6) * 20;
      p.setRotation(Math.sin(p.age * 2) * 0.25);
      const pulse = 1 + Math.sin(p.age * 6) * 0.06;
      p.setScale(pulse);
      if (p.y > H + 40) p.kill();
    }
  }

  private collectPickup(pickup: Pickup): void {
    const kind = pickup.kind;
    pickup.kill();
    this.showFlare(pickup.x, pickup.y, 1.1, 0x9ff6ff, 260);
    this.sparkFx.explode(10, pickup.x, pickup.y);

    if (kind === 'weapon') {
      if (this.weapon < 3) {
        this.weapon++;
        this.showFloat(pickup.x, pickup.y - 14, t('float.weaponUp'), '#34e8ff', 'float.weaponUp');
      } else {
        this.addScore(300);
        this.showFloat(pickup.x, pickup.y - 14, '+300', '#34e8ff');
      }
      audio.play('pickup', 1);
    } else if (kind === 'shield') {
      if (!this.shield) {
        this.shield = true;
        this.showFloat(pickup.x, pickup.y - 14, t('float.shield'), '#5affa8', 'float.shield');
        this.showRing(this.player.x, this.player.y, 0.4, 0x5affa8, 420);
      } else {
        this.addScore(400);
        this.showFloat(pickup.x, pickup.y - 14, '+400', '#5affa8');
      }
      audio.play('shield', 1);
    } else {
      if (this.bombs < 5) {
        this.bombs++;
        this.showFloat(pickup.x, pickup.y - 14, t('float.bombUp'), '#ffd93d', 'float.bombUp');
      } else {
        this.addScore(300);
        this.showFloat(pickup.x, pickup.y - 14, '+300', '#ffd93d');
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
    this.weapon = Math.max(1, this.weapon - 1);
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
      this.bossAura?.setVisible(false);
      this.finishGame(false);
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

    const targets = (this.enemies.getChildren() as Enemy[]).filter((e) => e.active);
    for (const enemy of targets) this.damageEnemy(enemy, 160);
    if (this.bossAlive) this.damageBoss(220);
    this.updateStatsHud();
    this.showFloat(this.player.x, this.player.y - 70, t('float.bomb'), '#ffd93d', 'float.bomb');
  }

  /* ------------------------------------------------------------------ */
  /* waves + boss                                                       */
  /* ------------------------------------------------------------------ */

  private updateSpawns(): void {
    while (this.pendingSpawns.length > 0 && this.pendingSpawns[0].at <= this.gameTime) {
      const spawn = this.pendingSpawns.shift()!;
      this.spawnEnemy(spawn.kind, spawn.x, spawn.y);
    }
  }

  private startWave(n: number): void {
    this.wave = n;
    this.wavePhase = 'active';
    this.waveText.setText(this.waveLabel());
    this.showBanner('banner.wave', n >= MAX_WAVES ? 0xffd93d : 0x8ff6ff, 40, { n });
    this.planWave(n);
    audio.play('warning', 1.55);
    this.bg.setSpeed(1 + n * 0.03);
  }

  private planWave(wave: number): void {
    const pools: Record<number, EnemyKind[]> = {
      1: ['diver', 'diver', 'swayer'],
      2: ['diver', 'swayer', 'swayer', 'gunner'],
      3: ['diver', 'swayer', 'gunner', 'kamikaze'],
      4: ['diver', 'swayer', 'gunner', 'kamikaze', 'diver'],
      5: ['diver', 'swayer', 'gunner', 'kamikaze', 'gunner'],
      6: ['diver', 'swayer', 'gunner', 'kamikaze', 'gunner', 'swayer']
    };
    const kinds = pools[wave] ?? pools[6];
    const groupCount = clamp(3 + Math.floor(wave / 2), 3, 6);
    const formations = shuffle(['line', 'vee', 'sides', 'arc']);
    const entries: SpawnEntry[] = [];
    const now = this.gameTime + 550;
    const groupGap = Math.max(520, 1350 - wave * 90);

    for (let g = 0; g < groupCount; g++) {
      const kind = sample(kinds) as EnemyKind;
      const formation = formations[g % formations.length];
      const count =
        kind === 'gunner' ? (wave >= 4 ? 2 : 1) : kind === 'kamikaze' ? 3 : 4;
      const center = random(100, W - 100);
      const groupStart = now + g * groupGap;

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
        } else {
          const denom = Math.max(1, count - 1);
          x = W * 0.18 + W * 0.64 * (i / denom);
          y = -50 - Math.sin((i / denom) * Math.PI) * 46;
        }
        x = clamp(x + this.noise(x * 0.01, wave * 1.7) * 16, 36, W - 36);
        entries.push({
          at: groupStart + i * (kind === 'gunner' ? 160 : 110),
          kind,
          x,
          y
        });
      }
    }
    entries.sort((a, b) => a.at - b.at);
    this.pendingSpawns = entries;
  }

  private updateWaveFlow(): void {
    if (this.wavePhase === 'intermission' && this.gameTime >= this.waveTimer) {
      if (this.nextWave > 0) {
        this.startWave(this.nextWave);
      } else {
        this.beginBossWarning();
      }
      return;
    }

    if (this.wavePhase === 'warning' && this.gameTime >= this.waveTimer) {
      this.spawnBoss();
      return;
    }

    if (
      this.wavePhase === 'active' &&
      this.pendingSpawns.length === 0 &&
      this.enemies.countActive(true) === 0
    ) {
      if (this.wave >= MAX_WAVES) {
        this.wavePhase = 'intermission';
        this.nextWave = 0;
        this.waveTimer = this.gameTime + 1600;
        this.waveText.setText(this.waveLabel());
        this.showBanner('banner.finalSquad', 0xffd93d, 28);
      } else {
        this.wavePhase = 'intermission';
        this.nextWave = this.wave + 1;
        this.waveTimer = this.gameTime + 1700;
        this.showBanner('banner.waveCleared', 0x8ff6ff, 28);
        this.waveText.setText(this.waveLabel());
      }
    }
  }

  private beginBossWarning(): void {
    this.wavePhase = 'warning';
    this.waveTimer = this.gameTime + 2900;
    this.waveText.setText(this.waveLabel());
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

  private spawnBoss(): void {
    this.wavePhase = 'boss';
    this.pendingSpawns = [];
    this.tweens.killTweensOf(this.warningGroup);
    this.warningGroup.setVisible(false);
    this.bossAlive = true;
    this.bossEntering = true;
    this.bossHp = 2400;
    this.bossMaxHp = 2400;
    this.bossPhase = 1;
    this.radialAngle = 0;

    this.bossAura = this.add
      .image(W / 2, -60, 'flare')
      .setScale(2.8, 1.6)
      .setTint(0xb83cff)
      .setAlpha(0.32)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(31);

    this.boss = this.physics.add.image(W / 2, -170, 'boss').setDepth(33);
    const body = this.boss.body as Phaser.Physics.Arcade.Body;
    body.setSize(280, 140, true);
    body.setAllowGravity(false);
    body.setImmovable(true);

    this.bossCollider = this.physics.add.overlap(this.playerBullets, this.boss, (a, b) => {
      const bullet = a instanceof Bullet ? a : b instanceof Bullet ? b : null;
      if (!bullet || !bullet.active || !this.bossAlive) return;
      const hitX = bullet.x;
      const hitY = bullet.y;
      bullet.kill();
      this.sparkFx.explode(3, hitX, hitY);
      this.damageBoss(bullet.dmg);
    });
    this.physics.add.overlap(this.player, this.boss, () => this.hitPlayer());

    this.bossName.setVisible(true);
    this.waveText.setText(this.waveLabel());
    this.bossNextAimed = this.gameTime + 2500;
    this.bossNextRadial = this.gameTime + 4000;

    this.tweens.add({
      targets: this.boss,
      y: 205,
      duration: 1800,
      ease: 'Cubic.out',
      onComplete: () => {
        if (!this.boss) return;
        this.bossEntering = false;
        this.bossNextAimed = this.gameTime + 800;
        this.bossNextRadial = this.gameTime + 2600;
        this.showBanner('boss.name', 0xff4fd8, 36);
      }
    });
    audio.play('warning', 0.8);
  }

  private updateBoss(): void {
    if (!this.boss || !this.bossAlive) return;
    const boss = this.boss;
    this.bossAura?.setPosition(boss.x, boss.y + 15);
    if (this.bossAura) {
      this.bossAura.setAlpha(0.24 + Math.sin(this.gameTime * 0.004) * 0.08);
    }
    if (this.bossEntering) return;

    const ratio = this.bossHp / this.bossMaxHp;
    const phase = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
    if (phase !== this.bossPhase) {
      this.bossPhase = phase;
      this.cameras.main.shake(300, 0.01);
      this.cameras.main.flash(130, 255, 120, 255, false);
      this.showRing(boss.x, boss.y, 0.7, 0xff4fd8, 600);
      this.showFloat(boss.x, boss.y + 80, t('banner.phase', { n: phase }), '#ff9bf0', 'banner.phase', {
        n: phase
      });
      audio.play('warning', 1.25);
    }

    const sway = this.bossPhase === 3 ? 1.6 : 1;
    boss.x = W / 2 + Math.sin(this.gameTime * 0.00055 * sway) * 76;
    boss.y = 205 + Math.sin(this.gameTime * 0.0011) * 12;
    boss.setRotation(Math.sin(this.gameTime * 0.0004) * 0.035);

    if (this.gameTime >= this.bossNextAimed) {
      const shots = this.bossPhase === 1 ? 3 : 5;
      const speed = 195 + this.bossPhase * 22;
      for (const dir of [-1, 1]) {
        const sx = boss.x + dir * 100;
        const sy = boss.y + 48;
        const base = Math.atan2(this.player.y - sy, this.player.x - sx);
        for (let k = 0; k < shots; k++) {
          const spread = (k - (shots - 1) / 2) * 0.17;
          this.fireEnemyBullet(sx, sy, base + spread, speed, 'bullet-enemy', 1);
        }
      }
      this.bossNextAimed =
        this.gameTime + (this.bossPhase === 1 ? 1600 : this.bossPhase === 2 ? 1250 : 950);
    }

    if (this.bossPhase >= 2 && this.gameTime >= this.bossNextRadial) {
      const count = this.bossPhase === 2 ? 14 : 20;
      const speed = 155 + this.bossPhase * 18;
      for (let i = 0; i < count; i++) {
        const angle = this.radialAngle + (i / count) * Math.PI * 2;
        this.fireEnemyBullet(boss.x, boss.y, angle, speed, 'bullet-enemy-orange', 1);
      }
      this.radialAngle += 0.23;
      this.bossNextRadial = this.gameTime + (this.bossPhase === 2 ? 2600 : 1800);
    }

    this.bossBarColor = this.bossPhase === 1 ? 0xb84cff : this.bossPhase === 2 ? 0xff4fd8 : 0xff3b5c;
  }

  private bossBarColor = 0xb84cff;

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
    const g = this.barG;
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
    g.lineStyle(1, 0xb84cff, 0.8).strokeRoundedRect(x, y, w, h, 3);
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
    this.barG.clear();
    this.bossName.setVisible(false);
    this.clearAllEnemyBullets();
    this.wavePhase = 'done';
    this.waveText.setText(this.waveLabel());

    const bx = this.boss.x;
    const by = this.boss.y;
    (this.boss.body as Phaser.Physics.Arcade.Body).enable = false;
    this.addScore(5000);
    this.showFloat(bx, by + 60, '+5000', '#ffd93d');
    this.cameras.main.shake(750, 0.02);
    this.cameras.main.flash(220, 255, 255, 255, false);
    this.showRing(bx, by, 1.4, 0xffffff, 900);
    audio.play('bigExplosion');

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
    this.time.delayedCall(1900, () => this.finishGame(true));
  }


  /* ------------------------------------------------------------------ */
  /* score / combo / floating text                                      */
  /* ------------------------------------------------------------------ */

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.highScore) this.highScore = this.score;
    if (this.score > this.startHighScore) this.newRecord = true;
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

  private updateComboHud(): void {
    if (this.combo < 2) {
      this.comboText.setVisible(false);
      return;
    }
    this.comboText
      .setVisible(true)
      .setText(
        t('hud.chain', { mult: this.multiplier.toFixed(1), kills: this.combo })
      );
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
      const t = 1 - item.life / item.maxLife;
      item.txt.setAlpha(item.life <= 0 ? 0 : Math.min(1, item.life * 3));
      item.txt.setScale(1.15 - Math.min(0.15, t * 0.5));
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
  /* HUD + end states                                                   */
  /* ------------------------------------------------------------------ */

  private refreshSoundLabel(): void {
    this.soundText.setText(audio.muted ? t('hud.soundOff') : t('hud.soundOn'));
  }

  private waveLabel(): string {
    if (this.wavePhase === 'warning') return t('hud.bossInbound');
    if (this.wavePhase === 'boss') return t('hud.boss');
    if (this.wavePhase === 'done') return t('hud.sectorCleared');
    if (this.wavePhase === 'active') {
      return t('hud.wave', { n: this.wave, max: MAX_WAVES });
    }
    if (this.wave === 0) return t('hud.wave', { n: 1, max: MAX_WAVES });
    if (this.nextWave > 0) return t('hud.nextWave', { n: this.nextWave, max: MAX_WAVES });
    return t('hud.wave', { n: this.wave, max: MAX_WAVES });
  }

  private refreshLanguage(): void {
    this.scoreLabel?.setText(t('hud.score'));
    this.highText?.setText(
      t('hud.high', { score: this.highScore.toString().padStart(7, '0') })
    );
    this.waveText?.setText(this.waveLabel());
    this.weaponText?.setText(t('hud.weapon', { n: this.weapon }));
    this.shieldText?.setText(t('hud.shieldOnline'));
    this.bombLabelText?.setText(t('hud.bomb'));
    this.pauseText?.setText(t('hud.pause'));
    this.hint?.setText(t('hud.hint'));
    this.warningTitle?.setText(t('warning.title'));
    this.warningSub?.setText(t('warning.sub'));
    this.bossName?.setText(t('boss.name'));
    this.refreshSoundLabel();
    if (this.comboText?.visible) {
      this.comboText.setText(
        t('hud.chain', { mult: this.multiplier.toFixed(1), kills: this.combo })
      );
    }
    if (this.banner.visible && this.bannerKey) {
      this.banner.setText(t(this.bannerKey, this.bannerVars));
    }
    for (const item of this.floatPool) {
      if (item.life > 0 && item.key) item.txt.setText(t(item.key, item.vars));
    }
    this.panelRefresh?.();
  }

  private updateStatsHud(): void {
    for (let i = 0; i < this.lifeIcons.length; i++) {
      this.lifeIcons[i].setVisible(i < this.lives);
    }
    this.weaponText.setText(t('hud.weapon', { n: this.weapon }));
    this.shieldText.setVisible(this.shield);
    this.bombCountText.setText('×' + this.bombs);
    const active = this.bombs > 0;
    this.bombButton.setAlpha(active ? 1 : 0.5);
    this.bombG.clear();
    this.bombG.fillStyle(0x2a2103, 0.88).fillCircle(0, 0, 34);
    this.bombG.lineStyle(2, 0xffd93d, active ? 0.95 : 0.28).strokeCircle(0, 0, 34);
    this.bombG.lineStyle(1, 0xffd93d, active ? 0.35 : 0.1).strokeCircle(0, 0, 28);
  }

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
      onClick: () => this.toMenu()
    });
    const hint = addText(this, 0, 140, t('pause.hint'), 11, '#6f93a8', 0.5).setLetterSpacing(2);
    const lang = makeLangToggle(this, 0, 270, 11);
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

  private finishGame(victory: boolean): void {
    if (this.state !== 'playing') return;
    this.state = victory ? 'victory' : 'gameover';
    this.endReady = false;
    this.physics.pause();
    this.pointer.active = false;
    this.trailFx.stop();
    this.pauseText.disableInteractive();
    this.soundText.disableInteractive();
    this.bombButton.disableInteractive();
    this.comboText.setVisible(false);
    this.warningGroup.setVisible(false);
    this.barG.clear();
    this.bossName.setVisible(false);
    audio.duckMusic(true);
    audio.play(victory ? 'victory' : 'gameover');

    const stored = this.readHighScore();
    if (this.score > stored) {
      try {
        localStorage.setItem(HIGH_KEY, String(this.score));
      } catch {
        /* storage unavailable */
      }
    }
    this.highScore = Math.max(this.highScore, this.score);
    this.highText.setText(t('hud.high', { score: this.highScore.toString().padStart(7, '0') }));

    this.time.delayedCall(victory ? 500 : 900, () => this.showEndPanel(victory));
  }

  private showEndPanel(victory: boolean): void {
    if (this.endPanel) return;
    this.endReady = true;
    const accent = victory ? 0x5affa8 : 0xff5c7a;
    const accentCss = victory ? '#5affa8' : '#ff5c7a';
    const panel = this.add.container(W / 2, H / 2).setDepth(600).setAlpha(0);
    const dim = this.add.rectangle(0, 0, W, H, 0x01030a, 0.86).setInteractive();
    const frame = this.add.graphics();
    frame.fillStyle(0x061224, 0.97).fillRoundedRect(-188, -240, 376, 480, 18);
    frame.lineStyle(2, accent, 0.9).strokeRoundedRect(-188, -240, 376, 480, 18);
    frame.fillStyle(accent, 0.9).fillRect(-76, -172, 152, 2);
    frame.fillStyle(0x39f5ff, 0.55).fillRect(-188, -1, 376, 1);

    const eyebrow = addText(
      this,
      0,
      -218,
      victory ? t('end.clearedEyebrow') : t('end.failedEyebrow'),
      10,
      victory ? '#8ff6ff' : '#ffb3c0',
      0.5
    ).setLetterSpacing(3);
    const title = addText(
      this,
      0,
      -150,
      victory ? t('end.victory') : t('end.gameover'),
      36,
      accentCss,
      0.5
    ).setLetterSpacing(4);
    const killsText = addText(
      this,
      0,
      -108,
      t('end.stats', {
        wave: Math.max(1, this.wave),
        kills: this.kills,
        weapon: this.weapon
      }),
      11,
      '#8fb6c9',
      0.5
    ).setLetterSpacing(1);

    const scoreLabel = addText(this, 0, -58, t('end.finalScore'), 11, '#7fb8c9', 0.5).setLetterSpacing(3);
    const scoreValue = addText(this, 0, -34, this.score.toString(), 42, '#ffffff', 0.5);
    const highLabel = addText(
      this,
      0,
      26,
      t('end.highScore', { score: this.highScore.toString().padStart(7, '0') }),
      13,
      '#ffd93d',
      0.5
    ).setLetterSpacing(1);
    let recordText: Phaser.GameObjects.Text | undefined;
    if (this.newRecord && this.score > 0) {
      recordText = addText(this, 0, 56, t('end.newRecord'), 13, '#ffd93d', 0.5).setLetterSpacing(2);
    }

    const again = makeButton(this, {
      x: 0,
      y: 120,
      w: 248,
      h: 54,
      label: victory ? t('end.flyAgain') : t('end.redeploy'),
      accent: 0x39f5ff,
      onClick: () => this.restartGame()
    });
    const menu = makeButton(this, {
      x: 0,
      y: 184,
      w: 248,
      h: 46,
      label: t('end.menu'),
      accent: 0xff4fd8,
      filled: false,
      fontSize: 17,
      onClick: () => this.toMenu()
    });
    const hint = addText(this, 0, 222, t('end.hint'), 10, '#6f93a8', 0.5).setLetterSpacing(2);
    const lang = makeLangToggle(this, 0, 300, 11);
    const refresh = (): void => {
      eyebrow.setText(victory ? t('end.clearedEyebrow') : t('end.failedEyebrow'));
      title.setText(victory ? t('end.victory') : t('end.gameover'));
      killsText.setText(
        t('end.stats', {
          wave: Math.max(1, this.wave),
          kills: this.kills,
          weapon: this.weapon
        })
      );
      scoreLabel.setText(t('end.finalScore'));
      highLabel.setText(
        t('end.highScore', { score: this.highScore.toString().padStart(7, '0') })
      );
      recordText?.setText(t('end.newRecord'));
      setButtonLabel(again, victory ? t('end.flyAgain') : t('end.redeploy'));
      setButtonLabel(menu, t('end.menu'));
      hint.setText(t('end.hint'));
    };
    this.panelRefresh = refresh;
    refresh();

    const children: Phaser.GameObjects.GameObject[] = [
      dim,
      frame,
      eyebrow,
      title,
      killsText,
      scoreLabel,
      scoreValue,
      highLabel,
      again,
      menu,
      hint,
      lang.container
    ];
    if (recordText) children.push(recordText);
    panel.add(children);
    this.endPanel = panel;

    gsap.fromTo(
      panel,
      { alpha: 0, y: H / 2 + 24 },
      { alpha: 1, y: H / 2, duration: 0.42, ease: 'power3.out' }
    );
    gsap.fromTo(
      frame,
      { scaleX: 0.9, scaleY: 0.9 },
      { scaleX: 1, scaleY: 1, duration: 0.5, ease: 'back.out(1.5)' }
    );
    if (victory) {
      this.cameras.main.flash(260, 120, 255, 190, false);
    }
  }

  private restartGame = (): void => {
    if (!this.endReady) return;
    audio.duckMusic(false);
    audio.play('pickup', 1.3);
    this.scene.restart();
  };

  private toMenu = (): void => {
    audio.duckMusic(false);
    this.scene.start('Menu');
  };

  /* ------------------------------------------------------------------ */
  /* misc                                                               */
  /* ------------------------------------------------------------------ */

  private clearAllEnemyBullets(): void {
    for (const child of this.enemyBullets.getChildren()) {
      const b = child as Bullet;
      if (b.active) b.kill();
    }
  }

}
