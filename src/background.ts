import Phaser from 'phaser';
import { createNoise2D } from 'simplex-noise';

export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 854;

export interface Background {
  update(dt: number): void;
  setSpeed(multiplier: number): void;
}

interface Streak {
  sprite: Phaser.GameObjects.Image;
  speed: number;
}

export function createBackground(scene: Phaser.Scene, inMenu = false): Background {
  let seed = 92471;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const noise = createNoise2D(rnd);

  const nebula = scene.add
    .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'nebula')
    .setOrigin(0)
    .setDepth(-30)
    .setAlpha(0.85)
    .setTileScale(1.15, 1.15);

  const far = scene.add
    .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'stars-far')
    .setOrigin(0)
    .setDepth(-24)
    .setAlpha(0.8);
  const mid = scene.add
    .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'stars-mid')
    .setOrigin(0)
    .setDepth(-22);
  const near = scene.add
    .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'stars-near')
    .setOrigin(0)
    .setDepth(-20)
    .setAlpha(0.95);

  const clouds: Phaser.GameObjects.Image[] = [];
  for (let i = 0; i < 3; i++) {
    const cloud = scene.add
      .image(rnd() * GAME_WIDTH, -100 + i * 430 + rnd() * 180, 'cloud')
      .setDepth(-26)
      .setScale(0.85 + rnd() * 0.8)
      .setAlpha(0.5 + rnd() * 0.3)
      .setTint(i === 1 ? 0x9b7bff : 0x6fd8ff);
    clouds.push(cloud);
  }

  const streaks: Streak[] = [];
  if (!inMenu) {
    for (let i = 0; i < 5; i++) {
      const sprite = scene.add
        .image(rnd() * GAME_WIDTH, rnd() * GAME_HEIGHT, 'flare')
        .setDepth(-23)
        .setTint(0x66e5ff)
        .setAlpha(0.05 + rnd() * 0.06)
        .setScale(0.16 + rnd() * 0.14);
      streaks.push({ sprite, speed: 160 + rnd() * 120 });
    }
  }

  let speedMult = 1;
  let t = 0;

  return {
    update(dt: number) {
      t += dt;
      const drift = noise(t * 0.06, 3.2) * 0.35 + 0.85;
      nebula.tilePositionY -= 5 * dt * drift;
      far.tilePositionY -= 18 * dt * speedMult;
      mid.tilePositionY -= 42 * dt * speedMult;
      near.tilePositionY -= 88 * dt * speedMult;
      nebula.tilePositionX = Math.sin(t * 0.02) * 20;

      for (const cloud of clouds) {
        cloud.y += 9 * dt * speedMult;
        cloud.x += Math.sin(t * 0.12 + cloud.y * 0.004) * 6 * dt;
        if (cloud.y > GAME_HEIGHT + 180) {
          cloud.y = -180;
          cloud.x = 40 + rnd() * (GAME_WIDTH - 80);
          cloud.setScale(0.85 + rnd() * 0.8);
          cloud.setAlpha(0.45 + rnd() * 0.3);
        }
      }

      for (const streak of streaks) {
        streak.sprite.y += streak.speed * dt * speedMult;
        if (streak.sprite.y > GAME_HEIGHT + 20) {
          streak.sprite.y = -20;
          streak.sprite.x = rnd() * GAME_WIDTH;
        }
      }

    },
    setSpeed(multiplier: number) {
      speedMult = multiplier;
    }
  };
}
