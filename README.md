# NEON WING · Arcade Strike

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.4-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Phaser](https://img.shields.io/badge/Phaser-3.90-8E44AD)](https://phaser.io/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Howler](https://img.shields.io/badge/Howler-2.2-FF6F61)](https://howlerjs.com/)

A vertical arcade shoot 'em up portrait game: drag or fly with WASD, auto-fire through six escalating enemy waves, then break a three-phase Dreadnought boss. The whole 480×854 cabinet — neon ships, glowing bullets, parallax space, sound effects and looping music — is generated at runtime, so there are no image or audio files to download.

![NEON WING title screen](screenshots/menu.png)

![Wave combat with chain multiplier and pickups](screenshots/gameplay.png)

![DREADNOUGHT boss with phase health bar](screenshots/boss.png)

## Features

- **Six waves, four enemy archetypes** — straight divers, sine swayers, tanky aimed-shot gunners and kamikaze divers, spawned in line, vee, sides and arc formations. Enemy HP scales 13% per wave; speed scales up to +70.
- **Three-phase boss** — the DREADNOUGHT has 2,400 HP. Its behavior changes at 66% and 33% HP: aimed 3-shot spreads become 5-shot spreads, radial bursts grow from 14 to 20 bullets, and the health bar tracks each third.
- **Weapon progression** — one to three levels: single shot, twin shot, triple spread. `W` pickups upgrade; at max level they award +300.
- **Survival kit** — 3 lives, one-hit shield (`S` pickup), and bombs (`B` pickup, start ×3, cap ×5). A bomb clears every enemy bullet, deals 160 damage to enemies and 220 to the boss.
- **Chain scoring** — each kill adds +0.1× multiplier (up to ×3.0) with a 2.6 s chain window; a hit or bomb resets it. Floating score text, screen shake, flashes and particle explosions accompany every impact.
- **Readable HUD** — score, persisted high score, wave counter, life icons, weapon level, bomb count and chain readout, plus pause and end-of-run panels.
- **Procedural presentation** — canvas-drawn ships and bullets, nebula / three-layer starfield / cloud parallax, engine flames, scanline overlay, and synthesized WAV sound effects with a looping generated BGM through Howler.
- **Persistence and mute** — high score and mute preference live in `localStorage`; `M` or the SOUND label toggles audio.
- **Desktop and touch** — mouse/touch drag or keyboard flight; on-screen BOMB, PAUSE and SOUND controls.

## Controls

| Action | Input |
| --- | --- |
| Move | Drag with mouse / touch, or `W` `A` `S` `D` / arrow keys |
| Fire | Automatic, always on |
| Bomb | `X` or the on-screen **BOMB** button |
| Pause | `P` or `Esc` |
| Mute | `M` or the **SOUND** label |
| Restart after game over / victory | `R`, `Enter` or `Space` |
| Back to menu from end screen | `Esc` |

## Tech stack

| Layer | Choice |
| --- | --- |
| Runtime / package manager | [Bun](https://bun.sh) 1.4 |
| Build | [Vite](https://vite.dev) 6 (ES2022 output, manual Phaser/audio/motion chunks) |
| Language | TypeScript 5.9 (`tsc --noEmit` gate) |
| Game engine | [Phaser](https://phaser.io) 3.90, Arcade physics, object pools |
| Audio | [Howler](https://howlerjs.com) 2.2 playing WAVs synthesized in the browser |
| Motion | [GSAP](https://gsap.com) 3.15 for menu and pickup animation |
| Background | [simplex-noise](https://github.com/jwagner/simplex-noise.js) 4 for drift and spawn jitter |
| Utilities | lodash-es 4 (`clamp`, `random`, `sample`, `shuffle`) |
| Art / audio assets | None — all textures and sounds generated at runtime |

## Quick start

Requires **Bun 1.4+**.

```bash
bun install
bun run dev      # http://localhost:5175
```

```bash
bun run build    # tsc --noEmit && vite build
bun run preview  # serve dist/ on http://localhost:5175
```

No configuration files or environment variables are needed.

## Project structure

```text
src/
├── main.ts            # Phaser bootstrap and window.__NEON_GAME test handle
├── scenes/
│   ├── BootScene.ts   # procedural texture and audio initialization
│   ├── MenuScene.ts   # title, high score, launch, sound toggle
│   └── GameScene.ts   # waves, boss, HUD, input, pause, end states
├── entities.ts        # pooled bullets, enemies, pickups and stat tables
├── textures.ts        # canvas-generated neon art
├── audio.ts           # synthesized SFX and looping BGM
├── background.ts      # parallax starfield, nebula and clouds
├── ui.ts              # shared text buttons
└── style.css          # portrait cabinet and scanline frame
```

## Verification

Measured on the committed tree:

- `bun run build` passes with zero TypeScript errors: 663 modules transformed, `dist/` is 1.6 MB (Phaser chunk 1.48 MB, 340 kB gzip).
- The production build was served with `vite preview` and played in Chromium, rendered at 432×768. The screenshots above come from that build: title screen, wave combat (score 345, chain ×1.2, two kills), and the DREADNOUGHT during the boss smoke test.
- A live run reached wave 2 with 20 kills and 3,440 points, then exercised the game-over and redeploy flow. A scripted smoke test through the `window.__NEON_GAME` handle confirmed the boss warning, spawn, damage phases and victory screen.
- There is no separate unit-test suite; `bun run build` (typecheck plus bundle) is the release gate.

## License

[MIT](./LICENSE) © 2026 GoddoNebianU
