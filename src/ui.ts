import Phaser from 'phaser';

export const FONT_STACK = '"Trebuchet MS", "Arial Black", Arial, sans-serif';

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
