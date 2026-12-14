# NEON WING · 街机突袭

[English](README.md) · [GitHub Pages 在线试玩](https://GoddoNebianU.github.io/plane-war/)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.4-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Phaser](https://img.shields.io/badge/Phaser-3.90-8E44AD)](https://phaser.io/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Howler](https://img.shields.io/badge/Howler-2.2-FF6F61)](https://howlerjs.com/)

一款竖版街机弹幕射击战役：拖动或用 WASD 飞行，自动开火穿过四大星区、24 个任务，靠升级抽卡强化并进化武器，最终击破五位首领。整个 480×854 座舱——霓虹战机、发光子弹、视差星空、音效与循环音乐——全部在运行时生成，因此没有任何图片或音频素材需要下载。界面默认英文，提供实时 EN / 中文 切换和完整中文翻译。

![NEON WING 中文标题界面](screenshots/menu-zh.png)

![带星星、解锁与武器选择的任务地图](screenshots/campaign.png)

![中期战斗：镜像弹墙与棱镜光束](screenshots/gameplay.png)

![武器进化三选一](screenshots/upgrade.png)

![带阶段血条的九头蛇首领](screenshots/boss.png)

## 功能

- **24 关战役** — 四大星区、每区 6 个任务。第 6、12、18、24 关为首领战。通关解锁下一关；每关保存最佳分数与 1–3 星评价（通关、分数目标、更高分数目标），共 72 星。
- **无尽突袭** — 通关第 24 关后解锁。波次无限升级，每 5 波出现一位轮换首领，独立保存最高分。
- **5 种武器、10 条进化** — 每把武器三阶，满阶后二选一进化，分支互斥。武器随战役进度解锁，出任务前可自由选择。
- **有意义的升级抽卡** — 击杀获得经验，达到阈值时暂停并给出三张卡：武器升阶、满阶时的两条进化分支，或模块（伤害、射速、移速、穿透、暴击、护盾、炸弹、生命、道具牵引、涌动）。满阶时拾取 `W` 道具也会直接打开进化选择。
- **13 种敌机** — 俯冲、编织、环绕、狙击、横移、投弹、召唤、分裂、冲刺、驻守等移动方式，各自拥有独立外形、配色、弹幕与开火节奏。
- **5 位首领** — 不同舰体、移动方式与攻击组合：瞄准扇、环形爆发、带缺口弹墙、螺旋、预警狙击、旋转激光十字、召唤僚机。
- **生存装备** — 3 条命、一次性护盾（`S`）、炸弹（`B`，初始 ×3，上限 ×5；清空敌弹并伤害全屏），受击后短暂无敌。
- **清晰反馈** — 最高 ×3.0 连击倍率、飘分/暴击文字、震屏、闪光、粒子爆炸、关卡/波次/首领横幅、经验条与分阶段首领血条。
- **双语界面** — 默认英文；菜单、任务地图、暂停与结算面板上的 **EN / 中文** 开关会立即重译所有标签，写入 `localStorage`，并更新 `document.documentElement.lang`。
- **程序化表现** — Canvas 绘制战机、首领、子弹、图标与道具；星云、三层星空与云层视差；引擎尾焰；扫描线；通过 Howler 播放合成 WAV 音效与循环 BGM。
- **桌面与触屏** — 鼠标/触摸拖动或键盘飞行；屏幕上的 BOMB、PAUSE、SOUND 控件；已在 390×844 与 1280×720 下验证。

## 武器

| 初始武器 | 玩法 | 进化 A | 进化 B |
| --- | --- | --- | --- |
| 脉冲炮 PULSE CANNON | 快速直线弹，逐阶增加平行弹道 | 双子长枪 TWIN LANCE — 双联穿透长枪 | 旋风 CYCLONE — 极速双斜线弹流 |
| 散射炮 SCATTER GUN | 近距离宽扇形弹幕 | 新星散射 NOVA SCATTER — 七发弹墙 | 飞针 FLECHETTE — 远程穿透飞针 |
| 追踪荚舱 HOMING POD | 追踪导弹，小范围爆炸 | 蜂群 SWARM — 每轮四枚导弹 | 攻城鱼雷 SIEGE TORPEDO — 巨型大范围鱼雷 |
| 长枪光束 LANCE BEAM | 慢速高伤穿透光束 | 棱镜光束 PRISM BEAM — 每轮三道 | 电磁轨道炮 RAIL DRIVER — 全穿透重炮 |
| 轨道无人机 ORBITAL DRONES | 环绕僚机自动开火 | 环卫 RING GUARD — 四架更快无人机 | 堡垒 BASTION — 僚机可击落敌弹 |

解锁关卡：脉冲 1、散射 2、追踪 5、光束 9、无人机 14。

## 敌机

| 敌机 | 移动 | 攻击 |
| --- | --- | --- |
| 俯冲者 DIVER | 直线俯冲 | 仅碰撞 |
| 摆动者 SWAYER | 正弦摆动 | 瞄准光球 |
| 炮艇 GUNNER | 进入后驻守、摆动 | 瞄准三连扇 |
| 神风 KAMIKAZE | 锁定后加速 | 仅碰撞 |
| 编织者 WEAVER | 双重正弦 | 双发青色飞镖 |
| 狙击手 SNIPER | 高处驻守、预警线 | 高速飞针 |
| 环行者 CIRCLER | 大范围圆周移动 | 慢速环形弹 |
| 轰炸机 BOMBER | 漂移后驻守 | 炸弹落地后炸成环形 |
| 炮台 TURRET | 缓慢下降后驻守 | 持续螺旋弹 |
| 分裂者 SPLITTER | 俯冲 | 死亡时分裂为两架俯冲者 |
| 镜像者 MIRROR | 快速左右横移 | 带缺口弹墙 |
| 母巢舰 BROOD SHIP | 缓慢漂移 | 召唤俯冲者 |
| 长矛手 LANCER | 预警后横向冲刺 | 水平冲锋 |

## 首领

| 首领 | 移动 | 标志性攻击 |
| --- | --- | --- |
| 无畏舰 DREADNOUGHT | 摆动 | 双炮瞄准扇；环形爆发 |
| 九头蛇 HYDRA | 横移 | 三炮瞄准扇；缺口弹墙；螺旋；召唤 |
| 守望者 WARDEN | 8 字移动 | 环形弹；预警狙击；螺旋；激光十字 |
| 枢纽 NEXUS | 瞬移 | 七发瞄准扇；环形；旋转激光；缺口弹墙；召唤 |
| 霸主 OVERLORD | 摆动（无尽） | 密集扇、弹墙、螺旋、激光十字、召唤 |

首领血条在 66% 与 33% 处分段；攻击按阶段解锁并随血量加速。

## 平衡与存档

通关得 1 星，达到每关的分数阈值再得第 2、3 星。结算前会先加入通关奖励，击破首领另有高额奖励。分数按关保存，任务地图显示每关星星与最佳分数。进度保存在 `localStorage` 的 `neonwing.progress`：

```json
{
  "version": 1,
  "unlocked": 13,
  "levels": { "12": { "stars": 3, "best": 38600 } },
  "endlessBest": 28450,
  "weapon": "homing"
}
```

语言（`neonwing.lang`）与静音（`neonwing.muted`）分开保存。

## 操作

| 动作 | 输入 |
| --- | --- |
| 移动 | 鼠标 / 触摸拖动，或 `W` `A` `S` `D` / 方向键 |
| 射击 | 自动，始终开启 |
| 炸弹 | `X` 或屏幕上的 **BOMB** 按钮 |
| 暂停 | `P` 或 `Esc` |
| 升级选择 | 点击卡片，或按 `1` / `2` / `3` |
| 重试 / 下一关 | 结算面板按钮，或 `R` / `Enter` / `Space` |
| 从结算返回任务选择 | `Esc` 或 **任务选择** 按钮 |
| 静音 | `M` 或 SOUND 标签 |
| 语言 | 菜单、任务地图、暂停与结算面板上的 **EN / 中文** |

## 升级模块

能量核心（伤害 +15%）、快速装填（射速 +12%）、推进器（移速 +10%）、穿甲弹（穿透 +1）、暴击阵列（12% 概率双倍伤害）、神盾力场（获得护盾）、炸弹舱（炸弹 +1）、船体修补（生命 +1）、牵引光束（道具自动飞向玩家）、涌动（伤害与射速 +8%）。每个模块都有堆叠上限，满层后不再出现。

## 技术栈

| 层 | 选择 |
| --- | --- |
| 运行时 / 包管理 | [Bun](https://bun.sh) 1.4 |
| 构建 | [Vite](https://vite.dev) 6（ES2022 输出、相对 `base: './'`、Phaser/音频/动效分包） |
| 语言 | TypeScript 严格模式（`tsc --noEmit` 门禁） |
| 游戏引擎 | [Phaser](https://phaser.io) 3.90，Arcade 物理，对象池 |
| 音频 | [Howler](https://howlerjs.com) 2.2，播放浏览器内合成的 WAV |
| 动效 | [GSAP](https://gsap.com)，用于菜单、横幅与面板动画 |
| 背景 | [simplex-noise](https://github.com/jwagner/simplex-noise.js) 4，驱动漂移与编队抖动 |
| 工具 | lodash-es 4（`clamp`、`random`、`shuffle`） |
| 内容 | `src/content/` 类型化数据模块，由 `bun test` 校验 |
| 国际化 | `src/i18n.ts` 中的类型化中英词典 |
| 美术 / 音频素材 | 无——所有纹理与声音运行时生成 |
| 部署 | GitHub Actions Pages 工作流（测试 + 构建门禁） |

## 快速开始

需要 **Bun 1.4+**。

```bash
bun install
bun run dev      # http://localhost:5175
```

```bash
bun test         # 内容与存档规则校验
bun run build    # tsc --noEmit && vite build
bun run preview  # 在 http://localhost:5175 预览 dist/
```

无需配置文件或环境变量。

## 项目结构

```text
.github/workflows/pages.yml    # 测试、构建、上传并部署 dist/ 到 GitHub Pages
src/
├── content/
│   ├── enemies.ts    # 13 种敌机：属性、移动、攻击、掉落
│   ├── bosses.ts     # 5 位首领与分阶段攻击组
│   ├── weapons.ts    # 5 种武器、各三阶、10 条进化分支
│   ├── upgrades.ts   # 10 个升级模块与堆叠上限
│   └── levels.ts     # 24 个任务、编队与星级阈值
├── scenes/
│   ├── BootScene.ts       # 程序化纹理与音频初始化
│   ├── MenuScene.ts       # 标题、最高分、开始、声音与语言
│   ├── LevelSelectScene.ts# 任务地图、星星、解锁、武器选择
│   └── GameScene.ts       # 波次、升级抽卡、武器、首领、HUD、暂停、结算
├── progress.ts       # 版本化 localStorage 进度、解锁、星星、最佳分
├── i18n.ts           # 类型化中英词典与持久化
├── entities.ts       # 对象池化的子弹、敌机与道具
├── textures.ts       # Canvas 生成所有霓虹舰船与子弹
├── audio.ts          # 合成音效与循环 BGM
├── background.ts     # 视差星空、星云与云层
├── ui.ts             # 共享文本、按钮与语言开关
└── style.css         # 竖版座舱与扫描线外框
tests/
├── content.test.ts   # 数量、引用、唯一性与翻译校验
└── progress.test.ts  # 解锁、星级、最佳分与存档清洗规则
```

## 验证

基于提交树实测：

- `bun test` — 22 个测试、1,960 条断言全部通过。覆盖关卡/敌机/首领/武器/模块引用与数量、唯一外形与行为签名、每把武器两条进化、星级阈值递增、首领关卡间隔、全部翻译键、进度解锁与损坏存档清洗。
- `bun run build` — TypeScript 零错误，671 个模块转换；应用分包 151 kB + 71 kB + 37 kB，Phaser 分包 1.48 MB（gzip 340 kB），CSS 0.9 kB。
- 在 Chromium 的 390×844 与 1280×720 下实际游玩：菜单 → 任务地图 → 任务 → 战斗、暂停/语言、升级抽卡、首领阶段、通关、失败、无尽波次与无尽首领。生产构建另经 `vite preview` 冒烟测试（菜单 → 任务选择 → 任务、暂停/继续），无控制台错误。
- 截图来源：390×844 竖屏的菜单、任务地图、战斗、升级与首领；下方的 1280×720 桌面截图。全部来自本构建。
- 自动化浏览器检查覆盖全部 13 种敌机行为与 5 位首领（含第三阶段激光），无页面错误；通关会解锁下一关；无尽失败会保存最高分。

![1280×720 桌面布局](screenshots/desktop.png)

## 许可证

[MIT](./LICENSE) © 2026 GoddoNebianU
