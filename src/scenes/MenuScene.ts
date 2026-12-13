import Phaser from 'phaser';
import gsap from 'gsap';
import { audio } from '../audio';
import { GAME_WIDTH, createBackground, type Background } from '../background';
import { addText, makeButton, textStyle } from '../ui';

const W = GAME_WIDTH;

export class MenuScene extends Phaser.Scene {
  private bg!: Background;
  private starting = false;
  private soundLabel!: Phaser.GameObjects.Text;
  private ring!: Phaser.GameObjects.Image;
  private ship!: Phaser.GameObjects.Image;
  private flames: Phaser.GameObjects.Image[] = [];

  constructor() {
    super('Menu');
  }

  create(): void {
    this.starting = false;
    this.flames = [];
    this.bg = createBackground(this, true);

    const backGlow = this.add
      .image(W / 2, 330, 'flare')
      .setScale(3.2, 3.2)
      .setTint(0x9a25ff)
      .setAlpha(0.22)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.ring = this.add
      .image(W / 2, 340, 'ring')
      .setScale(1.35)
      .setTint(0x39f5ff)
      .setAlpha(0.18)
      .setBlendMode(Phaser.BlendModes.ADD);

    const eyebrow = addText(this, W / 2, 78, 'SECTOR 07  //  ARCADE STRIKE', 12, '#8ff6ff', 0.5)
      .setLetterSpacing(3)
      .setAlpha(0.85);

    const titleGlow = this.add
      .image(W / 2, 148, 'flare')
      .setScale(3.4, 1.05)
      .setTint(0xff2bd6)
      .setAlpha(0.28)
      .setBlendMode(Phaser.BlendModes.ADD);
    const title = this.add
      .text(W / 2, 138, 'NEON WING', textStyle(54, '#ff6ade'))
      .setOrigin(0.5)
      .setLetterSpacing(2);

    const subtitle = addText(this, W / 2, 192, 'VERTICAL ASSAULT', 14, '#bff8ff', 0.5).setLetterSpacing(7);

    const line = this.add.graphics();
    line.lineStyle(1, 0x39f5ff, 0.55);
    line.beginPath();
    line.moveTo(W / 2 - 110, 214);
    line.lineTo(W / 2 + 110, 214);
    line.strokePath();
    line.fillStyle(0xff4fd8, 0.9);
    line.fillCircle(W / 2, 214, 2.5);

    this.ship = this.add.image(W / 2, 344, 'player').setScale(1.4).setDepth(5);
    const shipGlow = this.add
      .image(W / 2, 360, 'flare')
      .setScale(1.2)
      .setTint(0x39f5ff)
      .setAlpha(0.35)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(4);
    shipGlow.setData('float', true);
    for (const dx of [-11, 11]) {
      const flame = this.add
        .image(W / 2 + dx, 424, 'flame')
        .setScale(0.9, 1.1)
        .setAlpha(0.9)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(4);
      this.flames.push(flame);
    }

    const playButton = makeButton(this, {
      x: W / 2,
      y: 512,
      w: 246,
      h: 58,
      label: 'LAUNCH MISSION',
      accent: 0x39f5ff,
      fontSize: 22,
      onClick: () => this.startGame()
    });

    const controlsY = 602;
    addText(this, W / 2, controlsY, 'DRAG  /  WASD  —  MOVE', 14, '#c8f4ff', 0.5).setLetterSpacing(1);
    addText(this, W / 2, controlsY + 26, 'AUTO-FIRE  —  ALWAYS ON', 13, '#7fb8c9', 0.5);
    addText(this, W / 2, controlsY + 50, 'X  —  BOMB      P  —  PAUSE', 13, '#7fb8c9', 0.5);

    let high = 0;
    try {
      high = Number(localStorage.getItem('neonwing.highscore') ?? 0) || 0;
    } catch {
      high = 0;
    }
    const highText = addText(
      this,
      W / 2,
      714,
      `HIGH SCORE  ${high.toString().padStart(7, '0')}`,
      15,
      '#ffd93d',
      0.5
    ).setLetterSpacing(1);

    const topScore = addText(this, W / 2, 744, 'TOP PILOT RECORD', 10, '#7a8fa8', 0.5).setLetterSpacing(3);

    this.soundLabel = addText(this, W / 2, 786, '', 13, '#9fd8e6', 0.5)
      .setInteractive({ useHandCursor: true })
      .setLetterSpacing(2);
    const refreshSound = () => this.soundLabel.setText(audio.muted ? 'SOUND  OFF' : 'SOUND  ON');
    refreshSound();
    this.soundLabel
      .on('pointerover', () => this.soundLabel.setColor('#ffffff'))
      .on('pointerout', () => this.soundLabel.setColor('#9fd8e6'))
      .on('pointerdown', () => {
        audio.toggleMute();
        refreshSound();
      });

    addText(this, W / 2, 818, 'PROCEDURAL AUDIO  ·  NO EXTERNAL ASSETS', 9, '#51657a', 0.5).setLetterSpacing(1);

    for (let i = 0; i < 3; i++) {
      const enemy = this.add
        .image(70 + i * 170, 268 + (i % 2) * 26, i === 1 ? 'enemy-swayer' : 'enemy-diver')
        .setAlpha(0.45)
        .setScale(0.8)
        .setDepth(2);
      this.tweens.add({
        targets: enemy,
        y: enemy.y + 14,
        alpha: 0.6,
        duration: 2100 + i * 300,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut'
      });
    }

    this.tweens.add({
      targets: this.ship,
      y: 338,
      duration: 1900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut'
    });
    this.tweens.add({
      targets: this.ring,
      angle: 360,
      duration: 18000,
      repeat: -1
    });
    this.tweens.add({
      targets: titleGlow,
      alpha: 0.42,
      duration: 2400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut'
    });
    this.tweens.add({
      targets: shipGlow,
      alpha: 0.5,
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut'
    });
    this.tweens.add({
      targets: backGlow,
      alpha: 0.3,
      scale: 3.5,
      duration: 2600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut'
    });

    gsap.from(eyebrow, { alpha: 0, y: 66, duration: 0.7, delay: 0.05, ease: 'power3.out' });
    gsap.from(title, { alpha: 0, scale: 0.75, duration: 1.1, ease: 'elastic.out(1, 0.5)' });
    gsap.from(titleGlow, { alpha: 0, scale: 3, duration: 1.1, ease: 'power2.out' });
    gsap.from(subtitle, { alpha: 0, y: 206, duration: 0.7, delay: 0.25, ease: 'power3.out' });
    gsap.from([this.ship, ...this.flames], {
      alpha: 0,
      y: '+=30',
      duration: 0.9,
      delay: 0.35,
      stagger: 0.04,
      ease: 'power3.out'
    });
    gsap.from(playButton, { alpha: 0, y: 536, duration: 0.8, delay: 0.5, ease: 'back.out(1.6)' });
    gsap.from([highText, topScore], {
      alpha: 0,
      duration: 0.7,
      delay: 0.7,
      stagger: 0.08,
      ease: 'power2.out'
    });

    this.input.keyboard?.once('keydown-ENTER', () => this.startGame());
    this.input.keyboard?.once('keydown-SPACE', () => this.startGame());
    this.input.once('pointerdown', () => audio.unlock());

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      gsap.killTweensOf(this.children.list);
    });
  }

  private startGame(): void {
    if (this.starting) return;
    this.starting = true;
    audio.unlock();
    audio.startMusic();
    audio.play('pickup', 1.25);
    this.cameras.main.flash(220, 120, 245, 255, false);
    this.cameras.main.shake(180, 0.004);
    this.time.delayedCall(120, () => this.scene.start('Game'));
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    this.bg.update(dt);
    for (let i = 0; i < this.flames.length; i++) {
      const flame = this.flames[i];
      flame.setAlpha(0.65 + Math.sin(this.time.now * 0.018 + i * 1.7) * 0.25);
      flame.setScale(0.9, 1.0 + Math.sin(this.time.now * 0.025 + i) * 0.18);
    }
  }
}
