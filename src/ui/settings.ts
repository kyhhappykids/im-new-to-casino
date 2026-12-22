// 설정: 효과음 크기, 자동 넘김 속도, 글자 크기, 움직임 줄이기. 브라우저 저장소 한 칸
import { setMuted, setVolume, sfx } from './sound';
import { el } from './dom';
import { lang } from './i18n';

export interface Settings { volume: number; autoSpeed: number; textScale: number; calm: boolean; }
const DEF: Settings = { volume: 0.8, autoSpeed: 1, textScale: 1, calm: false };
const KEY = 'settings';
export function loadSettings(): Settings {
  try { return { ...DEF, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>) }; } catch { return { ...DEF }; }
}
let cur = loadSettings();
export const settings = () => cur;
export function applySettings() {
  setVolume(cur.volume); setMuted(cur.volume <= 0);
  if (typeof document !== 'undefined') {
    document.documentElement.style.setProperty('--text-scale', String(cur.textScale));
    document.documentElement.classList.toggle('calm', cur.calm);
  }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch { /* 저장소가 없으면 이번 실행만 */ } applySettings(); }

export function settingsScreen(stage: HTMLElement, back: () => void) {
  const L = (en: string, ko: string) => (lang === 'ko' ? ko : en);
  stage.innerHTML = '';
  const s = el('div', 'screen menuscreen settings'); stage.append(s);
  s.append(el('h2', '', L('Settings', '설정')));
  const box = el('div', 'panel wide'); s.append(box);
  const row = (label: string, opts: [string, number | boolean][], get: () => number | boolean, set: (v: never) => void) => {
    const r = el('div', 'row setrow'); r.append(el('b', '', label));
    for (const [name, v] of opts) {
      const b = el('button', 'btn small' + (get() === v ? ' gold' : ''), name);
      b.onclick = () => { (set as (x: number | boolean) => void)(v); save(); sfx('ui_click'); draw(); };
      r.append(b);
    }
    return r;
  };
  const draw = () => {
    box.innerHTML = '';
    box.append(
      row(L('Sound effects', '효과음'), [[L('Off', '끔'), 0], ['25%', 0.25], ['50%', 0.5], ['80%', 0.8], ['100%', 1]], () => cur.volume, (v: number) => (cur.volume = v)),
      row(L('Auto-advance speed', '자동 넘김 속도'), [[L('Slow', '느림'), 1.5], [L('Normal', '보통'), 1], [L('Fast', '빠름'), 0.6]], () => cur.autoSpeed, (v: number) => (cur.autoSpeed = v)),
      row(L('Text size', '글자 크기'), [[L('Normal', '보통'), 1], [L('Large', '크게'), 1.15], [L('Largest', '가장 크게'), 1.3]], () => cur.textScale, (v: number) => (cur.textScale = v)),
      row(L('Motion', '움직임'), [[L('Full', '전부'), false], [L('Reduced', '줄이기'), true]], () => cur.calm, (v: boolean) => (cur.calm = v)),
    );
    box.append(el('p', 'freenote', L('Music is not in this build yet. Progress saves automatically after every line and every hand.', '이번 빌드에는 아직 음악이 없다. 진행은 대사와 판마다 저절로 저장된다.')));
  };
  draw();
  const b = el('button', 'btn gold', L('Back', '뒤로')); b.onclick = back; s.append(b);
}
