import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './background';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { LevelSelectScene } from './scenes/LevelSelectScene';
import { GameScene } from './scenes/GameScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#02040a',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
      fps: 60
    }
  },
  input: { activePointers: 2 },
  render: {
    antialias: true,
    powerPreference: 'high-performance'
  },
  fps: { target: 60 },
  scene: [BootScene, MenuScene, LevelSelectScene, GameScene]
});

declare global {
  interface Window {
    __NEON_GAME?: Phaser.Game;
  }
}

// Kept for automated smoke tests / debugging the live build.
window.__NEON_GAME = game;
