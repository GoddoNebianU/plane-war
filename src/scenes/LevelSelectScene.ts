import Phaser from 'phaser';
import gsap from 'gsap';
import { audio } from '../audio';
import { GAME_WIDTH, createBackground, type Background } from '../background';
import { LEVELS, TOTAL_LEVELS } from '../content/levels';
import { WEAPONS, type WeaponId } from '../content/weapons';
import { onLangChange, t } from '../i18n';
import { addText, makeButton, makeLangToggle } from '../ui';
import {
  isEndlessUnlocked,
  loadProgress,
  saveProgress,
  setProgressWeapon,
  totalStars,
  type Progress
} from '../progress';

const W = GAME_WIDTH;
const TILE_W = 100;
const TILE_H = 88;
const TILE_PITCH_X = 108;
const TILE_PITCH_Y = 95;
const GRID_X = 78;
const GRID_Y = 206;
const SECTOR_COLORS = [0x39f5ff, 0x9b5cff, 0xff9a1f, 0xff4fd8];

interface WeaponSlot {
  id: WeaponId;
  ring: Phaser.GameObjects.Graphics;
  icon: Phaser.GameObjects.Image;
  lock: Phaser.GameObjects.Text;
}

export class LevelSelectScene extends Phaser.Scene {
  private bg!: Background;
  private progress!: Progress;
  private selected: WeaponId = 'pulse';
  private weaponSlots: WeaponSlot[] = [];
  private weaponName!: Phaser.GameObjects.Text;
  private weaponDesc!: Phaser.GameObjects.Text;
  private starsText!: Phaser.GameObjects.Text;
  private soundLabel!: Phaser.GameObjects.Text;
  private backText!: Phaser.GameObjects.Text;
  private langUnsub?: () => void;

  constructor() {
    super('LevelSelect');
  }

  create(): void {
    this.progress = loadProgress();
    this.selected = WEAPONS[this.progress.weapon] ? this.progress.weapon : 'pulse';
    if (this.progress.unlocked < WEAPONS[this.selected].unlockLevel) this.selected = 'pulse';
    this.weaponSlots = [];
    this.bg = createBackground(this, true);

    const glow = this.add
      .image(W / 2, 120, 'flare')
      .setScale(3.2, 1.1)
      .setTint(0x39f5ff)
      .setAlpha(0.14)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.22, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.backText = addText(this, 14, 14, t('select.back'), 11, '#9fd8e6')
      .setPadding(6, 6, 6, 6)
      .setLetterSpacing(1)
      .setDepth(10)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.toMenu());
    this.backText.on('pointerover', () => this.backText.setColor('#ffffff')).on('pointerout', () => this.backText.setColor('#9fd8e6'));

    addText(this, W / 2, 8, t('select.title'), 30, '#bff8ff', 0.5).setLetterSpacing(6);
    addText(this, W / 2, 44, t('select.subtitle'), 9, '#7fb8c9', 0.5).setLetterSpacing(4);
    this.starsText = addText(this, W / 2, 62, '', 11, '#ffd93d', 0.5).setLetterSpacing(1);

    this.buildWeaponStrip();
    this.weaponName = addText(this, W / 2, 136, '', 13, '#bff8ff', 0.5, 0.5).setLetterSpacing(2);
    this.weaponDesc = addText(this, W / 2, 150, '', 9, '#7fb8c9', 0.5, 0.5).setLetterSpacing(1);

    this.buildGrid();
    this.buildFooter();

    this.input.keyboard?.on('keydown-ESC', () => this.toMenu());
    this.input.once('pointerdown', () => audio.unlock());
    this.input.keyboard?.on('keydown-M', () => {
      audio.toggleMute();
      this.refreshSoundLabel();
    });

    this.refreshSelection();
    this.refreshStars();

    this.langUnsub = onLangChange(() => this.scene.restart());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.langUnsub?.();
      this.langUnsub = undefined;
      gsap.killTweensOf(this.children.list);
    });

    this.cameras.main.fadeIn(280, 0, 0, 0);
  }

  update(_time: number, delta: number): void {
    this.bg.update(Math.min(delta, 50) / 1000);
  }

  private buildWeaponStrip(): void {
    let index = 0;
    for (const id of Object.keys(WEAPONS) as WeaponId[]) {
      const weapon = WEAPONS[id];
      const x = 78 + index * 81;
      const y = 98;
      const container = this.add.container(x, y);
      const ring = this.add.graphics();
      const flare = this.add
        .image(0, 0, 'flare')
        .setScale(0.55)
        .setTint(weapon.accent)
        .setAlpha(0.18)
        .setBlendMode(Phaser.BlendModes.ADD);
      const icon = this.add.image(0, 0, weapon.iconKey).setScale(0.82);
      const lock = addText(this, 0, 21, '', 7, '#6f93a8', 0.5).setLetterSpacing(0.5);
      container.add([flare, ring, icon, lock]);
      container
        .setSize(56, 56)
        .setInteractive({ useHandCursor: true })
        .on('pointerover', () => container.setScale(1.08))
        .on('pointerout', () => container.setScale(1))
        .on('pointerdown', () => this.selectWeapon(id));
      this.weaponSlots.push({ id, ring, icon, lock });
      index++;
    }
  }

  private buildGrid(): void {
    LEVELS.forEach((level, index) => {
      const col = index % 4;
      const row = Math.floor(index / 4);
      const x = GRID_X + col * TILE_PITCH_X;
      const y = GRID_Y + row * TILE_PITCH_Y;
      const color = SECTOR_COLORS[(level.sector - 1) % SECTOR_COLORS.length];
      const unlocked = level.id <= this.progress.unlocked;
      const record = this.progress.levels[String(level.id)];
      const container = this.add.container(x, y).setSize(TILE_W, TILE_H);

      const frame = this.add.graphics();
      frame.fillStyle(unlocked ? 0x061224 : 0x040810, 0.94).fillRoundedRect(-TILE_W / 2, -TILE_H / 2, TILE_W, TILE_H, 10);
      frame.lineStyle(unlocked ? 1.6 : 1, color, unlocked ? 0.7 : 0.2).strokeRoundedRect(-TILE_W / 2, -TILE_H / 2, TILE_W, TILE_H, 10);
      if (level.bossId) {
        frame.fillStyle(0xff3b5c, unlocked ? 0.9 : 0.25).fillRect(-TILE_W / 2 + 8, -TILE_H / 2, TILE_W - 16, 2);
      }

      const number = addText(this, -40, -38, String(level.id).padStart(2, '0'), 17, unlocked ? '#ffffff' : '#58788d')
        .setLetterSpacing(1);
      const name = addText(this, -40, -10, t(level.nameKey), 8, unlocked ? '#bff8ff' : '#58788d')
        .setWordWrapWidth(80)
        .setLineSpacing(-1);
      const bossTag = level.bossId
        ? addText(this, 40, -38, t('select.boss'), 7, unlocked ? '#ff8a9a' : '#4a2a32', 1, 0).setLetterSpacing(1)
        : undefined;

      container.add([frame, number, name]);
      if (bossTag) container.add(bossTag);

      const starTexts: Phaser.GameObjects.Text[] = [];
      for (let i = 0; i < 3; i++) {
        const filled = (record?.stars ?? 0) > i;
        const star = addText(this, -38 + i * 18, 14, filled ? '★' : '☆', 12, filled ? '#ffd93d' : '#2f4a5c');
        starTexts.push(star);
        container.add(star);
      }
      if (record?.best) {
        container.add(addText(this, 40, 32, record.best.toString().padStart(6, '0'), 7, '#7fb8c9', 1, 0).setLetterSpacing(0.5));
      }
      if (!unlocked) {
        const lock = this.add.graphics();
        lock.lineStyle(1.6, 0x58788d, 0.9);
        lock.strokeCircle(34, 3, 5.5);
        lock.fillStyle(0x58788d, 0.9).fillRoundedRect(24, 7, 20, 13, 3);
        container.add(lock);
        container.add(
          addText(this, 0, 30, t('select.lockedAt', { n: level.id - 1 }), 8, '#6f93a8', 0.5).setLetterSpacing(0.5)
        );
      } else {
        if (level.id === this.progress.unlocked) {
          const halo = this.add.graphics();
          halo.lineStyle(2, color, 0.9).strokeRoundedRect(-TILE_W / 2 - 2, -TILE_H / 2 - 2, TILE_W + 4, TILE_H + 4, 12);
          container.add(halo);
          this.tweens.add({ targets: halo, alpha: 0.25, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        }
        container
          .setInteractive({ useHandCursor: true })
          .on('pointerover', () => container.setScale(1.04))
          .on('pointerout', () => container.setScale(1))
          .on('pointerdown', () => this.startLevel(level.id));
      }
    });
  }

  private buildFooter(): void {
    const endlessUnlocked = isEndlessUnlocked(this.progress);
    makeButton(this, {
      x: W / 2,
      y: 772,
      w: 300,
      h: 44,
      label: endlessUnlocked ? t('select.endless') : t('select.endlessLocked', { n: TOTAL_LEVELS }),
      accent: endlessUnlocked ? 0xffd93d : 0x546a7a,
      filled: endlessUnlocked,
      fontSize: 15,
      onClick: () => {
        if (!isEndlessUnlocked(this.progress)) {
          audio.play('warning', 1.4);
          return;
        }
        audio.play('pickup', 1.2);
        this.saveWeapon();
        this.scene.start('Game', { mode: 'endless', levelId: this.progress.unlocked, weaponId: this.selected });
      }
    });
    addText(
      this,
      W / 2,
      800,
      t('select.endlessBest', { score: this.progress.endlessBest.toString().padStart(7, '0') }),
      9,
      '#7fb8c9',
      0.5
    ).setLetterSpacing(1);

    this.soundLabel = addText(this, 14, 808, '', 10, '#9fd8e6')
      .setPadding(6, 6, 6, 6)
      .setLetterSpacing(1)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        audio.toggleMute();
        this.refreshSoundLabel();
      });
    this.refreshSoundLabel();
    makeLangToggle(this, W - 58, 818, 11);
  }

  private refreshSoundLabel(): void {
    this.soundLabel.setText(audio.muted ? t('menu.soundOff') : t('menu.soundOn'));
  }

  private refreshStars(): void {
    this.starsText.setText(
      `★  ${t('select.stars', {
        stars: totalStars(this.progress),
        max: TOTAL_LEVELS * 3
      })}`
    );
  }

  private refreshSelection(): void {
    for (const slot of this.weaponSlots) {
      const weapon = WEAPONS[slot.id];
      const unlocked = this.progress.unlocked >= weapon.unlockLevel;
      const selected = slot.id === this.selected;
      slot.ring.clear();
      if (selected) {
        slot.ring.lineStyle(2, weapon.accent, 0.95).strokeCircle(0, 0, 25);
        slot.ring.lineStyle(1, weapon.accent, 0.4).strokeCircle(0, 0, 29);
      } else {
        slot.ring.lineStyle(1, unlocked ? weapon.accent : 0x2f4a5c, unlocked ? 0.35 : 0.25).strokeCircle(0, 0, 25);
      }
      slot.icon.setAlpha(unlocked ? 1 : 0.35);
      if (!unlocked) slot.icon.setTint(0x334455);
      else slot.icon.clearTint();
      slot.lock.setText(unlocked ? '' : t('select.lockLevel', { n: weapon.unlockLevel }));
    }
    const weapon = WEAPONS[this.selected];
    if (this.progress.unlocked >= weapon.unlockLevel) {
      this.weaponName.setText(t(weapon.nameKey)).setColor('#bff8ff');
      this.weaponDesc.setText(t(weapon.descKey)).setColor('#7fb8c9');
    } else {
      this.weaponName.setText(t('select.weapon')).setColor('#6f93a8');
      this.weaponDesc.setText(t('select.weaponLocked', { n: weapon.unlockLevel }));
    }
  }

  private selectWeapon(id: WeaponId): void {
    const weapon = WEAPONS[id];
    if (this.progress.unlocked < weapon.unlockLevel) {
      audio.play('warning', 1.4);
      return;
    }
    this.selected = id;
    this.progress = setProgressWeapon(this.progress, id);
    saveProgress(this.progress);
    audio.play('pickup', 1.1);
    this.refreshSelection();
  }

  private startLevel(levelId: number): void {
    audio.play('pickup', 1.25);
    this.saveWeapon();
    this.scene.start('Game', { mode: 'campaign', levelId, weaponId: this.selected });
  }

  private saveWeapon(): void {
    this.progress = setProgressWeapon(this.progress, this.selected);
    saveProgress(this.progress);
  }

  private toMenu(): void {
    audio.play('pickup', 0.9);
    this.scene.start('Menu');
  }
}
