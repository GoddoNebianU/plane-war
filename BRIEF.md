# BRIEF: 全民飞机大战 clone (arcade vertical shmup)

Build a complete, playable vertical scrolling shooter in THIS folder only. Work autonomously end to end. Never ask for confirmation; decide and proceed. Do not read or modify sibling project folders.

## Stack (required)
- Bun for install/scripts/dev/build. Vite + TypeScript.
- Phaser 3 (Arcade physics) for rendering/scenes/input. Object pooling for bullets/enemies/particles.
- Use at least 5 real third-party libs that are actually used: phaser, howler, gsap, and 2+ more (e.g. simplex-noise for starfield/formations, lodash-es, stats.js). No remote assets.
- `bun install` clean. Dev server port 5175. `bun run build` passes.

## Gameplay (must all work)
- Player fighter near bottom: drag with mouse/touch to move, arrow keys/WASD also move. Auto-fire always on.
- Weapon levels: pickups upgrade from single shot -> double -> triple/spread; show level in HUD. Shield pickup absorbs one hit; bomb clears bullets and damages all enemies (limited count, key X / on-screen button).
- Enemy waves: at least 4 enemy types with distinct movement/fire patterns (straight divers, sine swayers, tanky gunners, kamikaze). Formation spawner with increasing difficulty.
- Boss after waves: large multi-phase boss with aimed spreads, radial bursts, and a health bar; kill to win.
- Player has 3 lives (or HP), invulnerability blink after hit; game over screen with score and high score (localStorage).
- Score + combo multiplier, floating score text, screen shake, hit flashes, explosions with particles.
- Starfield parallax (2–3 layers), scrolling cloud/nebula accents, engine flames.
- HUD: score, high score, lives, weapon level, bombs. Pause (Esc/P) overlay. Main menu -> Play. Victory screen.
- Visuals: neon arcade look, procedural planes via Graphics/generated textures, glowing bullets, readable contrast. No copyrighted assets.
- Audio: shot, enemy hit, explosion, pickup, boss warning, BGM loop (generated or tiny local assets via Howler/WebAudio), mute toggle.

## Acceptance
- `bun run build` passes with zero TypeScript errors.
- Dev server serves the game; playable with mouse and keyboard. Verify waves -> boss -> win/lose in a browser if tooling available (screenshot evidence); otherwise state verification.
- 60fps-friendly: pooling, no unbounded object creation per frame.
- No TODOs, stubs, or fake buttons. Short README with controls.

Start by scaffolding, then implement and verify incrementally. Do not stop until the game is fully playable and the build passes.
