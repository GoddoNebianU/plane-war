export type Lang = 'en' | 'zh';

interface Entry {
  en: string;
  zh: string;
}

const STRINGS = {
  'menu.sector': { en: '24 MISSIONS  //  ARCADE STRIKE', zh: '24 个任务  //  街机突袭' },
  'menu.subtitle': { en: 'VERTICAL ASSAULT', zh: '垂直突袭' },
  'menu.launch': { en: 'START CAMPAIGN', zh: '开始战役' },
  'menu.move': { en: 'DRAG  /  WASD  —  MOVE', zh: '拖动  /  WASD  —  移动' },
  'menu.autofire': { en: 'AUTO-FIRE  —  ALWAYS ON', zh: '自动射击  —  始终开启' },
  'menu.bombPause': { en: 'X  —  BOMB      P  —  PAUSE', zh: 'X  —  炸弹      P  —  暂停' },
  'menu.highScore': { en: 'HIGH SCORE  {score}', zh: '最高分  {score}' },
  'menu.topRecord': { en: 'TOP PILOT RECORD', zh: '王牌飞行员纪录' },
  'menu.soundOn': { en: 'SOUND  ON', zh: '声音  开' },
  'menu.soundOff': { en: 'SOUND  OFF', zh: '声音  关' },
  'menu.campaign': { en: '24 LEVELS  ·  5 WEAPONS  ·  13 HOSTILES  ·  5 BOSSES', zh: '24 关  ·  5 种武器  ·  13 种敌机  ·  5 个首领' },
  'menu.procedural': {
    en: 'PROCEDURAL AUDIO  ·  NO EXTERNAL ASSETS',
    zh: '程序化音频  ·  无外部素材'
  },

  'select.title': { en: 'CAMPAIGN', zh: '战役' },
  'select.subtitle': { en: 'SELECT MISSION', zh: '选择任务' },
  'select.back': { en: '‹  MENU', zh: '‹  主菜单' },
  'select.stars': { en: '{stars} / {max} STARS', zh: '{stars} / {max} 星星' },
  'select.best': { en: 'BEST', zh: '最佳' },
  'select.boss': { en: 'BOSS', zh: '首领' },
  'select.lockedAt': { en: 'CLEAR {n}', zh: '通关 {n}' },
  'select.lockLevel': { en: 'LV {n}', zh: 'Lv {n}' },
  'select.weapon': { en: 'STARTING WEAPON', zh: '初始武器' },
  'select.weaponLocked': { en: 'UNLOCKS AT LEVEL {n}', zh: '第 {n} 关解锁' },
  'select.endless': { en: 'ENDLESS ASSAULT', zh: '无尽突袭' },
  'select.endlessLocked': { en: 'CLEAR LEVEL {n} TO UNLOCK', zh: '通关第 {n} 关解锁' },
  'select.endlessBest': { en: 'ENDLESS BEST  {score}', zh: '无尽最佳  {score}' },
  'select.levelName': { en: 'LEVEL {n}', zh: '第 {n} 关' },

  'sector.1': { en: 'OUTER RIM', zh: '外环' },
  'sector.2': { en: 'DEBRIS BELT', zh: '残骸带' },
  'sector.3': { en: 'ION RIFT', zh: '离子裂谷' },
  'sector.4': { en: 'NEXUS CORE', zh: '枢纽核心' },

  'level.1.name': { en: 'FIRST CONTACT', zh: '首次接触' },
  'level.2.name': { en: 'WING PAIR', zh: '双翼编队' },
  'level.3.name': { en: 'IRON RAIN', zh: '铁雨' },
  'level.4.name': { en: 'BLADE RUN', zh: '刀刃突袭' },
  'level.5.name': { en: 'WEAVE PATTERN', zh: '编织航线' },
  'level.6.name': { en: 'DREADNOUGHT', zh: '无畏舰' },
  'level.7.name': { en: 'DEAD EYE', zh: '死眼' },
  'level.8.name': { en: 'ORBITAL TIDE', zh: '环流' },
  'level.9.name': { en: 'CARPET STRIKE', zh: '地毯轰炸' },
  'level.10.name': { en: 'GUN LINE', zh: '炮线' },
  'level.11.name': { en: 'FISSION', zh: '裂变' },
  'level.12.name': { en: 'HYDRA', zh: '九头蛇' },
  'level.13.name': { en: 'MIRROR FIELD', zh: '镜面场' },
  'level.14.name': { en: 'HIVE MIND', zh: '虫巢意识' },
  'level.15.name': { en: 'LANCE CHARGE', zh: '长矛冲锋' },
  'level.16.name': { en: 'CROSSFIRE', zh: '交叉火力' },
  'level.17.name': { en: 'STORM FRONT', zh: '风暴前线' },
  'level.18.name': { en: 'WARDEN', zh: '守望者' },
  'level.19.name': { en: 'DEEP CORE', zh: '深层核心' },
  'level.20.name': { en: 'SINGULARITY', zh: '奇点' },
  'level.21.name': { en: 'NIGHT TIDE', zh: '夜潮' },
  'level.22.name': { en: 'BROKEN SKY', zh: '破碎天空' },
  'level.23.name': { en: 'FINAL SCREEN', zh: '最终屏障' },
  'level.24.name': { en: 'NEXUS', zh: '枢纽' },

  'enemy.diver': { en: 'DIVER', zh: '俯冲者' },
  'enemy.swayer': { en: 'SWAYER', zh: '摆动者' },
  'enemy.gunner': { en: 'GUNNER', zh: '炮艇' },
  'enemy.kamikaze': { en: 'KAMIKAZE', zh: '神风' },
  'enemy.weaver': { en: 'WEAVER', zh: '编织者' },
  'enemy.sniper': { en: 'SNIPER', zh: '狙击手' },
  'enemy.circler': { en: 'CIRCLER', zh: '环行者' },
  'enemy.bomber': { en: 'BOMBER', zh: '轰炸机' },
  'enemy.turret': { en: 'TURRET', zh: '炮台' },
  'enemy.splitter': { en: 'SPLITTER', zh: '分裂者' },
  'enemy.mirror': { en: 'MIRROR', zh: '镜像者' },
  'enemy.brood': { en: 'BROOD SHIP', zh: '母巢舰' },
  'enemy.lancer': { en: 'LANCER', zh: '长矛手' },

  'boss.dreadnought': { en: 'DREADNOUGHT', zh: '无畏舰' },
  'boss.hydra': { en: 'HYDRA', zh: '九头蛇' },
  'boss.warden': { en: 'WARDEN', zh: '守望者' },
  'boss.nexus': { en: 'NEXUS', zh: '枢纽' },
  'boss.overlord': { en: 'OVERLORD', zh: '霸主' },

  'weapon.pulse': { en: 'PULSE CANNON', zh: '脉冲炮' },
  'weapon.pulse.short': { en: 'PULSE', zh: '脉冲' },
  'weapon.pulse.desc': { en: 'Rapid straight bolts', zh: '快速直线弹链' },
  'weapon.spread': { en: 'SCATTER GUN', zh: '散射炮' },
  'weapon.spread.short': { en: 'SCATTER', zh: '散射' },
  'weapon.spread.desc': { en: 'Wide fan of close-range pellets', zh: '近距离扇形弹幕' },
  'weapon.homing': { en: 'HOMING POD', zh: '追踪荚舱' },
  'weapon.homing.short': { en: 'HOMING', zh: '追踪' },
  'weapon.homing.desc': { en: 'Seeking missiles with small splash', zh: '追踪导弹，小范围爆炸' },
  'weapon.beam': { en: 'LANCE BEAM', zh: '长枪光束' },
  'weapon.beam.short': { en: 'BEAM', zh: '光束' },
  'weapon.beam.desc': { en: 'Piercing lances, slow but heavy', zh: '穿透光束，慢速高伤' },
  'weapon.orbit': { en: 'ORBITAL DRONES', zh: '轨道无人机' },
  'weapon.orbit.short': { en: 'DRONES', zh: '无人机' },
  'weapon.orbit.desc': { en: 'Orbiting wingmen fire for you', zh: '环绕僚机自动开火' },

  'evo.pulse_lance': { en: 'TWIN LANCE', zh: '双子长枪' },
  'evo.pulse_lance.desc': { en: 'Two piercing lances per volley', zh: '每轮双联穿透长枪' },
  'evo.pulse_cyclone': { en: 'CYCLONE', zh: '旋风' },
  'evo.pulse_cyclone.desc': { en: 'Very fast twin diagonal stream', zh: '极速双斜线弹流' },
  'evo.spread_nova': { en: 'NOVA SCATTER', zh: '新星散射' },
  'evo.spread_nova.desc': { en: 'Seven-pellet wall of fire', zh: '七发扇形弹幕' },
  'evo.spread_flechette': { en: 'FLECHETTE', zh: '飞针' },
  'evo.spread_flechette.desc': { en: 'Long-range piercing needles', zh: '远程穿透飞针' },
  'evo.homing_swarm': { en: 'SWARM', zh: '蜂群' },
  'evo.homing_swarm.desc': { en: 'Four missiles per volley', zh: '每轮四枚追踪弹' },
  'evo.homing_siege': { en: 'SIEGE TORPEDO', zh: '攻城鱼雷' },
  'evo.homing_siege.desc': { en: 'Huge torpedo with a wide blast', zh: '巨型鱼雷，大范围爆炸' },
  'evo.beam_prism': { en: 'PRISM BEAM', zh: '棱镜光束' },
  'evo.beam_prism.desc': { en: 'Three beams per volley', zh: '每轮三道穿透光束' },
  'evo.beam_rail': { en: 'RAIL DRIVER', zh: '电磁轨道炮' },
  'evo.beam_rail.desc': { en: 'One massive full-pierce round', zh: '一发全穿透重炮' },
  'evo.orbit_ring': { en: 'RING GUARD', zh: '环卫' },
  'evo.orbit_ring.desc': { en: 'Four drones with faster fire', zh: '四架无人机，更快射速' },
  'evo.orbit_bastion': { en: 'BASTION', zh: '堡垒' },
  'evo.orbit_bastion.desc': { en: 'Drones also shoot down bullets', zh: '僚机可击落敌弹' },

  'upgrade.title': { en: 'UPGRADE', zh: '升级' },
  'upgrade.sub': { en: 'CHOOSE ONE', zh: '选择一项' },
  'upgrade.waveTag': { en: 'WEAPON', zh: '武器' },
  'upgrade.evoTag': { en: 'EVOLUTION', zh: '进化' },
  'upgrade.modTag': { en: 'MODULE', zh: '模块' },
  'upgrade.weaponUp': { en: '{name} MK {n}', zh: '{name} MK {n}' },
  'upgrade.weaponUpDesc': { en: 'More damage, faster fire, extra shots', zh: '更高伤害、更快射速、更多弹道' },
  'upgrade.power': { en: 'POWER CORE', zh: '能量核心' },
  'upgrade.power.desc': { en: '+15% bullet damage', zh: '子弹伤害 +15%' },
  'upgrade.rapid': { en: 'RAPID LOADER', zh: '快速装填' },
  'upgrade.rapid.desc': { en: '+12% fire rate', zh: '射速 +12%' },
  'upgrade.thruster': { en: 'THRUSTERS', zh: '推进器' },
  'upgrade.thruster.desc': { en: '+10% move speed', zh: '移动速度 +10%' },
  'upgrade.pierce': { en: 'PIERCING ROUNDS', zh: '穿甲弹' },
  'upgrade.pierce.desc': { en: '+1 pierce on all shots', zh: '所有子弹穿透 +1' },
  'upgrade.crit': { en: 'CRIT ARRAY', zh: '暴击阵列' },
  'upgrade.crit.desc': { en: '+12% chance of double damage', zh: '12% 概率造成双倍伤害' },
  'upgrade.aegis': { en: 'AEGIS FIELD', zh: '神盾力场' },
  'upgrade.aegis.desc': { en: 'Gain a shield now', zh: '立即获得护盾' },
  'upgrade.stockpile': { en: 'BOMB BAY', zh: '炸弹舱' },
  'upgrade.stockpile.desc': { en: '+1 bomb', zh: '炸弹 +1' },
  'upgrade.life': { en: 'HULL PATCH', zh: '船体修补' },
  'upgrade.life.desc': { en: '+1 life', zh: '生命 +1' },
  'upgrade.magnet': { en: 'TRACTOR BEAM', zh: '牵引光束' },
  'upgrade.magnet.desc': { en: 'Pickups fly to you', zh: '道具自动飞向你' },
  'upgrade.surge': { en: 'SURGE', zh: '涌动' },
  'upgrade.surge.desc': { en: '+8% damage and fire rate', zh: '伤害与射速 +8%' },

  'hud.score': { en: 'SCORE', zh: '得分' },
  'hud.high': { en: 'HI {score}', zh: '最佳 {score}' },
  'hud.level': { en: 'LEVEL {n} / {max}', zh: '第 {n} / {max} 关' },
  'hud.endless': { en: 'ENDLESS  ·  WAVE {n}', zh: '无尽  ·  第 {n} 波' },
  'hud.wave': { en: 'WAVE {n} / {max}', zh: '波次 {n} / {max}' },
  'hud.boss': { en: 'BOSS', zh: '首领' },
  'hud.bossInbound': { en: 'BOSS INBOUND', zh: '首领来袭' },
  'hud.sectorCleared': { en: 'LEVEL CLEAR', zh: '关卡完成' },
  'hud.weapon': { en: 'WPN LV {n}', zh: '武器 Lv {n}' },
  'hud.weaponLabel': { en: '{name}  LV {n}', zh: '{name}  Lv {n}' },
  'hud.shieldOnline': { en: 'SHIELD ONLINE', zh: '护盾在线' },
  'hud.chain': { en: 'CHAIN ×{mult}  ·  {kills} KILLS', zh: '连击 ×{mult}  ·  {kills} 击杀' },
  'hud.pause': { en: 'II  PAUSE', zh: 'II  暂停' },
  'hud.soundOn': { en: 'SND ON', zh: '声音 开' },
  'hud.soundOff': { en: 'SND OFF', zh: '声音 关' },
  'hud.bomb': { en: 'BOMB', zh: '炸弹' },
  'hud.hint': { en: 'DRAG / WASD MOVE  ·  X BOMB', zh: '拖动 / WASD 移动  ·  X 炸弹' },

  'banner.ready': { en: 'GET READY', zh: '准备' },
  'banner.level': { en: 'LEVEL {n}  —  {name}', zh: '第 {n} 关  —  {name}' },
  'banner.wave': { en: 'WAVE {n} / {max}', zh: '第 {n} / {max} 波' },
  'banner.waveCleared': { en: 'WAVE CLEARED', zh: '波次清空' },
  'banner.levelCleared': { en: 'LEVEL CLEAR', zh: '关卡完成' },
  'banner.bossInbound': { en: 'BOSS INBOUND', zh: '首领来袭' },
  'banner.bossDown': { en: 'BOSS DESTROYED', zh: '首领击破' },
  'banner.endless': { en: 'ENDLESS ASSAULT', zh: '无尽突袭' },
  'banner.endlessWave': { en: 'WAVE {n}', zh: '第 {n} 波' },
  'banner.phase': { en: 'PHASE {n}', zh: '第 {n} 阶段' },
  'banner.evolved': { en: '{name} ONLINE', zh: '{name} 上线' },
  'warning.title': { en: 'WARNING', zh: '警告' },
  'warning.sub': { en: 'HOSTILE CAPITAL SHIP APPROACHING', zh: '敌方主力舰接近中' },

  'float.weaponUp': { en: 'WEAPON +1', zh: '武器 +1' },
  'float.shield': { en: 'SHIELD', zh: '护盾' },
  'float.shieldDown': { en: 'SHIELD DOWN', zh: '护盾破碎' },
  'float.bombUp': { en: 'BOMB +1', zh: '炸弹 +1' },
  'float.hit': { en: 'HIT!', zh: '中弹!' },
  'float.bomb': { en: 'BOMB!', zh: '炸弹!' },
  'float.xp': { en: 'UPGRADE READY', zh: '升级就绪' },
  'float.crit': { en: 'CRIT', zh: '暴击' },

  'pause.title': { en: 'PAUSED', zh: '已暂停' },
  'pause.score': { en: 'SCORE  {score}', zh: '得分  {score}' },
  'pause.resume': { en: 'RESUME', zh: '继续' },
  'pause.abandon': { en: 'MISSION SELECT', zh: '任务选择' },
  'pause.hint': { en: 'P / ESC  —  RESUME', zh: 'P / ESC  —  继续' },

  'end.levelClear': { en: 'MISSION COMPLETE', zh: '任务完成' },
  'end.levelFailed': { en: 'MISSION FAILED', zh: '任务失败' },
  'end.endlessOver': { en: 'RUN TERMINATED', zh: '突袭终止' },
  'end.clearedEyebrow': { en: 'COMBAT REPORT  //  CLEARED', zh: '战斗报告  //  完成' },
  'end.failedEyebrow': { en: 'COMBAT REPORT  //  FAILED', zh: '战斗报告  //  失败' },
  'end.endlessEyebrow': { en: 'ENDLESS  //  RUN OVER', zh: '无尽  //  结束' },
  'end.levelStats': { en: 'LEVEL {n}  ·  WAVE {wave}/{waves}  ·  {kills} KILLS', zh: '第 {n} 关  ·  波次 {wave}/{waves}  ·  {kills} 击杀' },
  'end.endlessStats': { en: 'WAVE {wave}  ·  {kills} KILLS', zh: '第 {wave} 波  ·  {kills} 击杀' },
  'end.finalScore': { en: 'FINAL SCORE', zh: '最终得分' },
  'end.bestScore': { en: 'BEST  {score}', zh: '最佳  {score}' },
  'end.newRecord': { en: '★  NEW RECORD  ★', zh: '★  新纪录  ★' },
  'end.starsEarned': { en: 'STARS', zh: '星星' },
  'end.nextLevel': { en: 'NEXT MISSION', zh: '下一任务' },
  'end.retry': { en: 'RETRY MISSION', zh: '重试任务' },
  'end.retryEndless': { en: 'FLY AGAIN', zh: '再次出击' },
  'end.menu': { en: 'MISSION SELECT', zh: '任务选择' },
  'end.campaignDone': { en: 'CAMPAIGN COMPLETE', zh: '战役完成' },
  'end.hint': { en: 'R / ENTER  —  RETRY', zh: 'R / ENTER  —  重试' }
} satisfies Record<string, Entry>;

export type TKey = keyof typeof STRINGS;

const STORAGE_KEY = 'neonwing.lang';
const listeners = new Set<() => void>();

function readLang(): Lang {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'zh' ? 'zh' : 'en';
  } catch {
    return 'en';
  }
}

let lang: Lang = readLang();

function applyDocumentLang(): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  }
}

applyDocumentLang();

export function getLang(): Lang {
  return lang;
}

export function setLang(next: Lang): void {
  if (next !== 'en' && next !== 'zh') return;
  lang = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* storage unavailable */
  }
  applyDocumentLang();
  for (const listener of listeners) listener();
}

export function onLangChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function t(key: TKey, vars?: Record<string, string | number>): string {
  const template = STRINGS[key][lang];
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match
  );
}

export function hasTranslation(key: string): key is TKey {
  return Object.prototype.hasOwnProperty.call(STRINGS, key);
}

export function translationLangs(key: TKey): [string, string] {
  return [STRINGS[key].en, STRINGS[key].zh];
}
