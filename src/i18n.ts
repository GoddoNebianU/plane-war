export type Lang = 'en' | 'zh';

interface Entry {
  en: string;
  zh: string;
}

const STRINGS = {
  'menu.sector': { en: 'SECTOR 07  //  ARCADE STRIKE', zh: '星区 07  //  街机突袭' },
  'menu.subtitle': { en: 'VERTICAL ASSAULT', zh: '垂直突袭' },
  'menu.launch': { en: 'LAUNCH MISSION', zh: '开始任务' },
  'menu.move': { en: 'DRAG  /  WASD  —  MOVE', zh: '拖动  /  WASD  —  移动' },
  'menu.autofire': { en: 'AUTO-FIRE  —  ALWAYS ON', zh: '自动射击  —  始终开启' },
  'menu.bombPause': { en: 'X  —  BOMB      P  —  PAUSE', zh: 'X  —  炸弹      P  —  暂停' },
  'menu.highScore': { en: 'HIGH SCORE  {score}', zh: '最高分  {score}' },
  'menu.topRecord': { en: 'TOP PILOT RECORD', zh: '王牌飞行员纪录' },
  'menu.soundOn': { en: 'SOUND  ON', zh: '声音  开' },
  'menu.soundOff': { en: 'SOUND  OFF', zh: '声音  关' },
  'menu.procedural': {
    en: 'PROCEDURAL AUDIO  ·  NO EXTERNAL ASSETS',
    zh: '程序化音频  ·  无外部素材'
  },

  'hud.score': { en: 'SCORE', zh: '得分' },
  'hud.high': { en: 'HI {score}', zh: '最高 {score}' },
  'hud.wave': { en: 'WAVE {n} / {max}', zh: '波次 {n} / {max}' },
  'hud.nextWave': { en: 'NEXT: WAVE {n} / {max}', zh: '下一波：{n} / {max}' },
  'hud.boss': { en: 'BOSS', zh: '首领' },
  'hud.bossInbound': { en: 'DREADNOUGHT INBOUND', zh: '无畏舰来袭' },
  'hud.sectorCleared': { en: 'SECTOR CLEARED', zh: '星区已清空' },
  'hud.weapon': { en: 'WPN LV {n}', zh: '武器 Lv {n}' },
  'hud.shieldOnline': { en: 'SHIELD ONLINE', zh: '护盾在线' },
  'hud.chain': { en: 'CHAIN ×{mult}  ·  {kills} KILLS', zh: '连击 ×{mult}  ·  {kills} 击杀' },
  'hud.pause': { en: 'II  PAUSE', zh: 'II  暂停' },
  'hud.soundOn': { en: 'SND ON', zh: '声音 开' },
  'hud.soundOff': { en: 'SND OFF', zh: '声音 关' },
  'hud.bomb': { en: 'BOMB', zh: '炸弹' },
  'hud.hint': { en: 'DRAG / WASD MOVE  ·  X BOMB', zh: '拖动 / WASD 移动  ·  X 炸弹' },

  'banner.ready': { en: 'GET READY', zh: '准备' },
  'banner.wave': { en: 'WAVE {n}', zh: '第 {n} 波' },
  'banner.waveCleared': { en: 'WAVE CLEARED', zh: '波次清空' },
  'banner.finalSquad': { en: 'FINAL SQUAD DOWN', zh: '最后编队已击溃' },
  'banner.phase': { en: 'PHASE {n}', zh: '第 {n} 阶段' },
  'warning.title': { en: 'WARNING', zh: '警告' },
  'warning.sub': { en: 'DREADNOUGHT APPROACHING', zh: '无畏舰接近中' },
  'boss.name': { en: 'DREADNOUGHT', zh: '无畏舰' },

  'float.weaponUp': { en: 'WEAPON UP', zh: '武器升级' },
  'float.shield': { en: 'SHIELD', zh: '护盾' },
  'float.shieldDown': { en: 'SHIELD DOWN', zh: '护盾破碎' },
  'float.bombUp': { en: 'BOMB +1', zh: '炸弹 +1' },
  'float.hit': { en: 'HIT!', zh: '中弹!' },
  'float.bomb': { en: 'BOMB!', zh: '炸弹!' },

  'pause.title': { en: 'PAUSED', zh: '已暂停' },
  'pause.score': { en: 'SCORE  {score}', zh: '得分  {score}' },
  'pause.resume': { en: 'RESUME', zh: '继续' },
  'pause.abandon': { en: 'ABANDON MISSION', zh: '放弃任务' },
  'pause.hint': { en: 'P / ESC  —  RESUME', zh: 'P / ESC  —  继续' },

  'end.failedEyebrow': { en: 'MISSION REPORT  //  FAILED', zh: '任务报告  //  失败' },
  'end.clearedEyebrow': { en: 'SECTOR 07  //  CLEARED', zh: '星区 07  //  已清除' },
  'end.victory': { en: 'VICTORY', zh: '胜利' },
  'end.gameover': { en: 'GAME OVER', zh: '任务失败' },
  'end.stats': {
    en: 'WAVE {wave}  ·  {kills} KILLS  ·  {weapon} WEAPON',
    zh: '第 {wave} 波  ·  {kills} 击杀  ·  武器 {weapon}'
  },
  'end.finalScore': { en: 'FINAL SCORE', zh: '最终得分' },
  'end.highScore': { en: 'HIGH SCORE  {score}', zh: '最高分  {score}' },
  'end.newRecord': { en: '★  NEW RECORD  ★', zh: '★  新纪录  ★' },
  'end.flyAgain': { en: 'FLY AGAIN', zh: '再次出击' },
  'end.redeploy': { en: 'REDEPLOY', zh: '重新部署' },
  'end.menu': { en: 'MAIN MENU', zh: '主菜单' },
  'end.hint': { en: 'R / ENTER  —  REDEPLOY', zh: 'R / ENTER  —  重新部署' }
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
