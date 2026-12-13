import Phaser from 'phaser';
import { getLang, onLangChange, setLang } from './i18n';

export const FONT_STACK =
  '"Trebuchet MS", "Arial Black", Arial, "Noto Sans SC", "Microsoft YaHei", "PingFang SC", sans-serif';

export function textStyle(
  size: number,
  color = '#eafcff',
  weight = '700'
): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    fontFamily: FONT_STACK,
    fontSize: `${size}px`,
    fontStyle: weight,
    color,
    stroke: '#03101c',
    strokeThickness: Math.max(2, Math.round(size / 7))
  };
}

export function addText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  content: string,
  size: number,
  color = '#eafcff',
  originX = 0,
  originY = 0
): Phaser.GameObjects.Text {
  return scene.add.text(x, y, content, textStyle(size, color)).setOrigin(originX, originY);
}

export interface ButtonOptions {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  accent?: number;
  filled?: boolean;
  fontSize?: number;
  onClick: () => void;
}

export function makeButton(scene: Phaser.Scene, opts: ButtonOptions): Phaser.GameObjects.Container {
  const accent = opts.accent ?? 0x38f0ff;
  const g = scene.add.graphics();
  g.fillStyle(opts.filled === false ? 0x030913 : accent, opts.filled === false ? 0.92 : 0.16);
  g.fillRoundedRect(-opts.w / 2, -opts.h / 2, opts.w, opts.h, 10);
  g.lineStyle(2, accent, 0.95);
  g.strokeRoundedRect(-opts.w / 2, -opts.h / 2, opts.w, opts.h, 10);
  g.fillStyle(accent, 0.9);
  g.fillRect(-opts.w / 2 + 12, opts.h / 2 - 7, opts.w - 24, 2);

  const label = scene.add
    .text(0, 0, opts.label, textStyle(opts.fontSize ?? 20, opts.filled === false ? '#bfefff' : '#ffffff'))
    .setOrigin(0.5);

  const button = scene.add.container(opts.x, opts.y, [g, label]).setSize(opts.w, opts.h);
  button.setData('labelText', label);
  button
    .setInteractive({ useHandCursor: true })
    .on('pointerover', () => {
      scene.tweens.add({ targets: button, scale: 1.05, duration: 110, ease: 'Quad.out' });
      label.setColor('#ffffff');
    })
    .on('pointerout', () => {
      scene.tweens.add({ targets: button, scale: 1, duration: 110, ease: 'Quad.out' });
    })
    .on('pointerdown', () => {
      scene.tweens.add({
        targets: button,
        scale: 0.95,
        duration: 70,
        yoyo: true,
        ease: 'Quad.in'
      });
      opts.onClick();
    });

  return button;
}

export function setButtonLabel(button: Phaser.GameObjects.Container, label: string): void {
  const text = button.getData('labelText') as Phaser.GameObjects.Text | undefined;
  text?.setText(label);
}

export interface LangToggle {
  container: Phaser.GameObjects.Container;
  refresh(): void;
}

/** A two-state EN / 中文 switch that writes the shared language preference. */
export function makeLangToggle(
  scene: Phaser.Scene,
  x: number,
  y: number,
  size = 12
): LangToggle {
  const en = scene.add
    .text(-24, 0, 'EN', textStyle(size, '#eafcff'))
    .setOrigin(0.5)
    .setPadding(6, 4, 6, 4)
    .setInteractive({ useHandCursor: true });
  const slash = scene.add.text(0, 0, '/', textStyle(size, '#51657a')).setOrigin(0.5);
  const zh = scene.add
    .text(24, 0, '中文', textStyle(size, '#eafcff'))
    .setOrigin(0.5)
    .setPadding(6, 4, 6, 4)
    .setInteractive({ useHandCursor: true });

  const container = scene.add.container(x, y, [en, slash, zh]).setSize(84, 28);

  const refresh = (): void => {
    const active = getLang();
    en.setColor(active === 'en' ? '#39f5ff' : '#6f93a8').setAlpha(active === 'en' ? 1 : 0.85);
    zh.setColor(active === 'zh' ? '#39f5ff' : '#6f93a8').setAlpha(active === 'zh' ? 1 : 0.85);
    slash.setColor(active === 'en' ? '#39f5ff' : '#ff4fd8');
  };

  en.on('pointerover', () => en.setColor('#ffffff'));
  en.on('pointerout', refresh);
  en.on('pointerdown', () => setLang('en'));
  zh.on('pointerover', () => zh.setColor('#ffffff'));
  zh.on('pointerout', refresh);
  zh.on('pointerdown', () => setLang('zh'));

  const unsubscribe = onLangChange(refresh);
  const cleanup = (): void => {
    unsubscribe();
  };
  container.once(Phaser.GameObjects.Events.DESTROY, cleanup);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
  refresh();

  return { container, refresh };
}
