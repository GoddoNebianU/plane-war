# NEON WING · Arcade Strike

[简体中文](README.zh-CN.md) · [Play on GitHub Pages](https://GoddoNebianU.github.io/plane-war/)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.4-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Phaser](https://img.shields.io/badge/Phaser-3.90-8E44AD)](https://phaser.io/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Howler](https://img.shields.io/badge/Howler-2.2-FF6F61)](https://howlerjs.com/)

A vertical arcade shoot 'em up campaign: fly with drag or WASD, auto-fire through 24 missions across four sectors, earn upgrade drafts, evolve your weapon, and break five bosses. The whole 480×854 cabinet — neon ships, glowing bullets, parallax space, sound effects and looping music — is generated at runtime, so there are no image or audio files to download. The interface ships in English by default with a live EN / 中文 switch and a full Chinese translation.

![NEON WING title screen](screenshots/menu.png)

![Campaign map with stars, locks and weapon selection](screenshots/campaign.png)

![Mid-campaign combat with mirror walls and prism beams](screenshots/gameplay.png)

![Weapon evolution draft](screenshots/upgrade.png)

![HYDRA boss with phase health bar](screenshots/boss.png)

## Features

- **24-mission campaign** — four sectors of six missions. Bosses close each sector at missions 6, 12, 18 and 24. Missions unlock on clear; every mission stores its best score and a 1–3 star rating (clear, score target, higher score target). 72 stars total.
- **Endless Assault** — unlocked by clearing mission 24, then runs forever with escalating waves, a boss every fifth wave, rotating boss roster and its own persisted best score.
- **Five weapons, ten evolutions** — each weapon has three tiers and two mutually exclusive evolution branches. Weapons unlock as the campaign progresses and can be chosen before every mission.
- **Meaningful upgrade drafts** — kills grant XP; every threshold pauses the action with three cards. A draft can raise the current weapon, offer both evolution branches at max tier, or add a module (damage, fire rate, speed, pierce, crit, shield, bombs, lives, pickup magnet, surge). Max-tier weapon pickups also open the evolution draft.
- **Thirteen hostile types** — dive, weave, orbit, snipe, strafe, drop, summon, split, dash and hold patterns, each with its own silhouette, palette, projectile and cadence.
- **Five bosses** — distinct hulls, movement and attack suites: aimed fans, radial bursts, bullet walls with gaps, spirals, telegraphed sniper shots, rotating laser crosses and summoned escorts.
- **Survival kit** — 3 lives, one-hit shield (`S`), bombs (`B`, start ×3, cap ×5) that clear every enemy bullet and damage the whole screen, brief invulnerability after a hit, and shield/overshield module drops.
- **Readable feedback** — chain multiplier up to ×3.0, floating score/crit text, screen shake, flashes, particle explosions, level/wave/boss banners, XP bar and boss health bar divided into phases.
- **Bilingual interface** — English default; the **EN / 中文** switch in the menu, campaign map, pause and result panels retranslates labels immediately, persists in `localStorage`, and updates `document.documentElement.lang`.
- **Procedural presentation** — canvas-drawn ships, bosses, bullets, icons and pickups; nebula, three-layer starfield and cloud parallax; engine flames; scanline overlay; synthesized WAV sound effects and looping BGM through Howler.
- **Desktop and touch** — drag with mouse/touch or fly with keyboard; on-screen BOMB/PAUSE/SOUND controls; layout verified at 390×844 and 1280×720.

## Weapons

| Starting weapon | How it plays | Evolution A | Evolution B |
| --- | --- | --- | --- |
| PULSE CANNON | Fast straight bolts; extra parallel lanes per tier | TWIN LANCE — pair of piercing lances | CYCLONE — rapid diagonal twin stream |
| SCATTER GUN | Wide close-range pellet fan | NOVA SCATTER — seven-pellet wall | FLECHETTE — long-range piercing needles |
| HOMING POD | Seeking missiles with splash | SWARM — four missiles per volley | SIEGE TORPEDO — huge wide-blast torpedo |
| LANCE BEAM | Slow, heavy piercing lances | PRISM BEAM — three beams per volley | RAIL DRIVER — one full-pierce heavy round |
| ORBITAL DRONES | Orbiting wingmen fire automatically | RING GUARD — four faster drones | BASTION — drones also shoot down bullets |

Unlock levels: PULSE 1, SCATTER 2, HOMING 5, LANCE 9, DRONES 14.

## Hostiles

| Enemy | Movement | Attack |
| --- | --- | --- |
| DIVER | Straight dive | Contact only |
| SWAYER | Sine weave | Aimed orb |
| GUNNER | Enters, holds, sways | Aimed 3-shot fan |
| KAMIKAZE | Locks on, accelerates | Contact only |
| WEAVER | Double sine | Paired teal darts |
| SNIPER | Holds high, telegraphed line | Fast needle shot |
| CIRCLER | Wide circular path | Slow radial ring |
| BOMBER | Drifts, holds | Bomb that bursts into a radial |
| TURRET | Slow descent, holds | Continuous spiral |
| SPLITTER | Dive | Splits into two divers |
| MIRROR | Fast left/right strafe | Bullet wall with a gap |
| BROOD SHIP | Slow drift | Summons divers |
| LANCER | Telegraphs, then dashes | Horizontal charge |

## Bosses

| Boss | Movement | Signature attacks |
| --- | --- | --- |
| DREADNOUGHT | Sway | Twin aimed fans; radial bursts |
| HYDRA | Strafe | Triple aimed fans; gap walls; spiral; summon |
| WARDEN | Figure-8 | Radial rings; telegraphed snipe; spiral; laser cross |
| NEXUS | Teleport | 7-shot fans; radial; rotating lasers; gap walls; summon |
| OVERLORD | Sway (endless) | Dense fans, walls, spiral, laser cross, summons |

Boss HP bars split at 66% and 33%; attacks gate by phase and speed up as the bar falls.

## Balance and persistence

Missions reward 1 star for a clear, then 2 and 3 stars at per-mission score thresholds. A clear bonus is added before stars are computed, and boss kills award a large bonus. Scores are stored per mission; the campaign map shows each mission's stars and best score. Progress lives under `neonwing.progress` in `localStorage`:

```json
{
  "version": 1,
  "unlocked": 13,
  "levels": { "12": { "stars": 3, "best": 38600 } },
  "endlessBest": 28450,
  "weapon": "homing"
}
```

Language (`neonwing.lang`) and mute (`neonwing.muted`) are stored separately.

## Controls

| Action | Input |
| --- | --- |
| Move | Drag with mouse / touch, or `W` `A` `S` `D` / arrow keys |
| Fire | Automatic, always on |
| Bomb | `X` or the on-screen **BOMB** button |
| Pause | `P` or `Esc` |
| Choose an upgrade | Click a card or press `1` / `2` / `3` |
| Retry / next mission | Buttons on the result panel, or `R` / `Enter` / `Space` |
| Mission select from result | `Esc` or the **MISSION SELECT** button |
| Mute | `M` or the SOUND label |
| Language | **EN / 中文** in the menu, campaign map, pause and result panels |

## Upgrade modules

POWER CORE (+15% damage), RAPID LOADER (+12% fire rate), THRUSTERS (+10% speed), PIERCING ROUNDS (+1 pierce), CRIT ARRAY (+12% double damage), AEGIS FIELD (shield), BOMB BAY (+1 bomb), HULL PATCH (+1 life), TRACTOR BEAM (pickups fly to you), SURGE (+8% damage and fire rate). Each module has a stack cap and stops appearing when maxed.

## Tech stack

| Layer | Choice |
| --- | --- |
| Runtime / package manager | [Bun](https://bun.sh) 1.4 |
| Build | [Vite](https://vite.dev) 6 (ES2022 output, relative `base: './'`, manual Phaser/audio/motion chunks) |
| Language | TypeScript strict (`tsc --noEmit` gate) |
| Game engine | [Phaser](https://phaser.io) 3.90, Arcade physics, object pools |
| Audio | [Howler](https://howlerjs.com) 2.2 playing WAVs synthesized in the browser |
| Motion | [GSAP](https://gsap.com) for menu, banner and panel animation |
| Background | [simplex-noise](https://github.com/jwagner/simplex-noise.js) 4 for drift and formation jitter |
| Utilities | lodash-es 4 (`clamp`, `random`, `shuffle`) |
| Content | Typed data modules in `src/content/`, validated by `bun test` |
| i18n | Small typed English/Chinese dictionary in `src/i18n.ts` |
| Art / audio assets | None — all textures and sounds generated at runtime |
| Deployment | GitHub Actions Pages workflow (tests + build gate) |

## Quick start

Requires **Bun 1.4+**.

```bash
bun install
bun run dev      # http://localhost:5175
```

```bash
bun test         # content + progression validation
bun run build    # tsc --noEmit && vite build
bun run preview  # serve dist/ on http://localhost:5175
```

No configuration files or environment variables are needed.

## Project structure

```text
.github/workflows/pages.yml    # test, build, upload and deploy dist/ to GitHub Pages
src/
├── content/
│   ├── enemies.ts    # 13 enemy definitions: stats, movement, attacks, drops
│   ├── bosses.ts     # 5 bosses and phase-gated attack suites
│   ├── weapons.ts    # 5 weapons, 3 tiers each, 10 evolution branches
│   ├── upgrades.ts   # 10 module definitions and stack caps
│   └── levels.ts     # 24 missions, formations and star thresholds
├── scenes/
│   ├── BootScene.ts       # procedural texture and audio initialization
│   ├── MenuScene.ts       # title, best score, launch, sound and language
│   ├── LevelSelectScene.ts# campaign map, stars, locks, weapon loadout
│   └── GameScene.ts       # waves, XP drafts, weapons, bosses, HUD, pause, results
├── progress.ts       # versioned localStorage progress, unlocks, stars, bests
├── i18n.ts           # typed EN/中文 dictionary and persistence
├── entities.ts       # pooled bullets, enemies and pickups
├── textures.ts       # canvas-generated neon art for every ship and bullet
├── audio.ts          # synthesized SFX and looping BGM
├── background.ts     # parallax starfield, nebula and clouds
├── ui.ts             # shared text, buttons and language toggle
└── style.css         # portrait cabinet and scanline frame
tests/
├── content.test.ts   # counts, references, uniqueness and translation checks
└── progress.test.ts  # unlock, star, best-score and sanitization rules
```

## Verification

Measured on the committed tree:

- `bun test` — 22 tests, 1,960 assertions, all passing. Tests validate level/enemy/boss/weapon/upgrade references and counts, unique silhouettes and behavior signatures, both evolution branches per weapon, star ordering, campaign boss intervals, every translation key, progress unlocking and corrupt-save sanitization.
- `bun run build` — zero TypeScript errors, 671 modules transformed; app chunks 151 kB + 71 kB + 37 kB, Phaser chunk 1.48 MB (340 kB gzip), CSS 0.9 kB.
- Played in Chromium at 390×844 and 1280×720: menu → campaign map → mission → combat, pause/language, upgrade drafts, boss phases, level clear, defeat, endless waves and endless bosses. The production bundle was separately smoke-tested through `vite preview` (menu → mission select → mission, pause/resume) with no console errors.
- Screenshot sources: 390×844 portrait captures for menu, campaign map, combat, upgrade and boss; 1280×720 desktop capture below. All are from this build.
- Automated browser checks exercised all 13 enemy behaviors and all five bosses (including phase-3 lasers) with no page errors; campaign clear unlocked the next mission; endless saved its best score on defeat.

![1280×720 desktop layout](screenshots/desktop.png)

## License

[MIT](./LICENSE) © 2026 GoddoNebianU
