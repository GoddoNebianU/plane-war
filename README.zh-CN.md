# NEON WING · 街机突袭

[English](README.md) · [GitHub Pages 在线试玩](https://GoddoNebianU.github.io/plane-war/)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.4-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Phaser](https://img.shields.io/badge/Phaser-3.90-8E44AD)](https://phaser.io/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Howler](https://img.shields.io/badge/Howler-2.2-FF6F61)](https://howlerjs.com/)

一款竖版街机弹幕射击游戏：拖动或用 WASD 飞行，自动开火穿过六波逐渐升级的敌机，再击破三阶段的无畏舰首领。整个 480×854 座舱——霓虹战机、发光子弹、视差星空、音效与循环音乐——全部在运行时生成，因此没有任何图片或音频素材需要下载。界面默认英文，提供实时 EN / 中文 切换和完整中文翻译。

![NEON WING 中文标题界面](screenshots/menu-zh.png)

![带连击倍率和道具的波次战斗](screenshots/gameplay.png)

![带阶段血条的无畏舰首领](screenshots/boss.png)

## 功能

- **六波、四类敌机** — 直线俯冲、正弦摆动、耐打且瞄准射击的炮艇、神风撞击；以线形、V 形、两侧、弧形编队出现。每波敌机 HP +13%，速度最多 +70。
- **三阶段首领** — 无畏舰有 2,400 HP，在 66% 和 33% 时改变行为：瞄准 3 连发变为 5 连发，环形弹幕从 14 发增加到 20 发，血条按三段显示。
- **武器成长** — 1–3 级：单发、双发、三向散射。`W` 道具升级；满级时改为 +300 分。
- **生存装备** — 3 条命、一次性护盾（`S` 道具）、炸弹（`B` 道具，初始 ×3，上限 ×5）。炸弹清除全部敌弹，对敌机造成 160 伤害，对首领造成 220 伤害。
- **连击得分** — 每次击杀 +0.1× 倍率（最高 ×3.0），连击窗口 2.6 秒；中弹或使用炸弹会重置。飘分、震屏、闪光和粒子爆炸伴随每次命中。
- **清晰 HUD** — 得分、持久化最高分、波次、生命图标、武器等级、炸弹数和连击读数，另有暂停与结算面板。
- **双语界面** — 默认英文；菜单和暂停 / 失败 / 胜利面板上的 **EN / 中文** 开关会立即重译所有标签和 HUD，写入 `localStorage`，并设置 `document.documentElement.lang`。
- **程序化表现** — Canvas 绘制战机与子弹，星云 / 三层星空 / 云层视差，引擎尾焰，扫描线，以及通过 Howler 播放的合成 WAV 音效与循环 BGM。
- **持久化与静音** — 最高分、语言和静音偏好保存在 `localStorage`；`M` 或 SOUND 标签切换声音。
- **桌面与触屏** — 鼠标 / 触摸拖动或键盘飞行；屏幕上的 BOMB、PAUSE、SOUND 控件。

## 操作

| 动作 | 输入 |
| --- | --- |
| 移动 | 鼠标 / 触摸拖动，或 `W` `A` `S` `D` / 方向键 |
| 射击 | 自动，始终开启 |
| 炸弹 | `X` 或屏幕上的 **BOMB** 按钮 |
| 暂停 | `P` 或 `Esc` |
| 静音 | `M` 或 **SOUND** 标签 |
| 失败 / 胜利后重开 | `R`、`Enter` 或 `Space` |
| 结算界面返回菜单 | `Esc` |
| 语言 | 菜单、暂停和结算面板中的 **EN / 中文** |

## 技术栈

| 层次 | 选择 |
| --- | --- |
| 运行时 / 包管理 | [Bun](https://bun.sh) 1.4 |
| 构建 | [Vite](https://vite.dev) 6（ES2022 输出，相对 `base: './'`，Phaser / 音频 / 动效独立分包） |
| 语言 | TypeScript 5.9（`tsc --noEmit` 作为检查门禁） |
| 游戏引擎 | [Phaser](https://phaser.io) 3.90，Arcade 物理，对象池 |
| 音频 | [Howler](https://howlerjs.com) 2.2，播放浏览器内合成的 WAV |
| 动效 | [GSAP](https://gsap.com) 3.15，用于菜单和道具动画 |
| 背景 | [simplex-noise](https://github.com/jwagner/simplex-noise.js) 4，用于漂移和生成抖动 |
| 工具库 | lodash-es 4（`clamp`、`random`、`sample`、`shuffle`） |
| 国际化 | `src/i18n.ts` 中的小型强类型中英文字典 |
| 美术 / 音频素材 | 无——所有纹理与声音均在运行时生成 |
| 部署 | GitHub Actions Pages 工作流 |

## 快速开始

需要 **Bun 1.4+**。

```bash
bun install
bun run dev      # http://localhost:5175
```

```bash
bun run build    # tsc --noEmit && vite build
bun run preview  # 在 http://localhost:5175 预览 dist/
```

无需配置文件或环境变量。

## 项目结构

```text
.github/workflows/pages.yml   # 构建、上传并把 dist/ 部署到 GitHub Pages
src/
├── main.ts            # Phaser 启动入口与 window.__NEON_GAME 测试句柄
├── scenes/
│   ├── BootScene.ts   # 程序化纹理与音频初始化
│   ├── MenuScene.ts   # 标题、最高分、开始、声音与语言开关
│   └── GameScene.ts   # 波次、首领、HUD、输入、暂停与结算
├── i18n.ts            # 强类型中英文字典与持久化
├── entities.ts        # 对象池化的子弹、敌机、道具与数值表
├── textures.ts        # Canvas 生成的霓虹美术
├── audio.ts           # 合成音效与循环 BGM
├── background.ts      # 视差星空、星云与云层
├── ui.ts              # 共用文字按钮与语言开关
└── style.css          # 竖屏座舱与扫描线外框
```

## 验证

以下数据均在提交的代码树上实测：

- `bun run build` 通过，零 TypeScript 错误：664 个模块，`dist/` 共 1.6 MB（Phaser 分包 1.48 MB，gzip 后 340 kB）。
- 生产构建通过 `vite preview` 启动，并在 Chromium 中以 432×768 渲染游玩。上方截图来自该构建：标题界面、波次战斗（345 分、×1.2 连击、两次击杀）以及首领冒烟测试中的无畏舰。
- 一次实际游玩到达第 2 波，20 次击杀、3,440 分，并验证了失败与重新部署流程。通过 `window.__NEON_GAME` 句柄的脚本冒烟测试确认了首领警告、生成、受伤阶段与胜利界面。
- 语言切换已在菜单、HUD、暂停、失败和胜利面板中验证：标签立即变化，`document.documentElement.lang` 在 `zh-CN` / `en` 之间切换，刷新后仍保留所选语言。
- `.github/workflows/pages.yml` 使用 Bun 构建，并通过 `actions/configure-pages`、`actions/upload-pages-artifact` 和 `actions/deploy-pages` 发布 `dist/`。
- 没有独立的单元测试套件；`bun run build`（类型检查加打包）是发布门禁。

## 许可证

[MIT](./LICENSE) © 2026 GoddoNebianU
