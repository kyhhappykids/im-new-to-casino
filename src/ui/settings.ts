// 설정: 효과음 크기, 자동 넘김 속도, 글자 크기, 움직임 줄이기. 브라우저 저장소 한 칸
import { storage } from '../platform/storage';
import { setMuted, setVolume, sfx } from './sound';
import { el } from './dom';
import { lang } from './i18n';

export interface Settings { volume: number; autoSpeed: number; textScale: number; calm: boolean; }
const DEF: Settings = { volume: 0.8, autoSpeed: 1, textScale: 1, calm: false };
const KEY = 'settings';
export function loadSettings(): Settings {
  try { return { ...DEF, ...(JSON.parse(storage.getItem(KEY) ?? '{}') as Partial<Settings>) }; } catch { return { ...DEF }; }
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
function save() { try { storage.setItem(KEY, JSON.stringify(cur)); } catch { /* 저장소가 없으면 이번 실행만 */ } applySettings(); }

/** 저장 칸 세 개: 이야기·표시·자유 모드·랜턴 계획을 통째로 (본 엔딩과 설정은 모든 칸이 함께 쓴다) */
const SLOT_KEYS = ['story', 'flags', 'free', 'lantern_plan', 'tourney_near', 'reading'];
interface Slot { at: number; data: Record<string, string | null> }
function readSlot(n: number): Slot | null { try { return JSON.parse(storage.getItem('slot' + n) ?? 'null') as Slot | null; } catch { return null; } }
function saveSlot(n: number) { const data: Record<string, string | null> = {}; for (const k of SLOT_KEYS) data[k] = storage.getItem(k); try { storage.setItem('slot' + n, JSON.stringify({ at: Date.now(), data })); } catch { /* 저장소 가득 */ } }
function loadSlot(n: number) { const sl = readSlot(n); if (!sl) return; for (const k of SLOT_KEYS) { const v = sl.data[k]; if (v === null || v === undefined) storage.removeItem(k); else storage.setItem(k, v); } location.reload(); }
function slotSummary(sl: Slot | null, L: (en: string, ko: string) => string): string {
  if (!sl) return L('empty', '비어 있음');
  let done = 0; try { done = (JSON.parse(sl.data.story ?? '{}').done ?? []).length; } catch { /* */ }
  return `${new Date(sl.at).toLocaleString()} · ${L(`${done} chapters`, `${done}장`)}`;
}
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
    box.append(el('h4', '', L('Save slots', '저장 칸')), el('p', 'freenote', L('Keep a copy of your story, choices and free mode, and come back to it later. Endings you have seen and settings are shared by every slot.', '이야기, 선택, 자유 모드의 사본을 남겨 두고 나중에 돌아온다. 본 엔딩과 설정은 모든 칸이 함께 쓴다.')));
    for (const n of [1, 2, 3]) {
      const sl = readSlot(n); const r = el('div', 'row setrow'); r.append(el('b', '', `${L('Slot', '칸')} ${n}: ${slotSummary(sl, L)}`));
      const sv = el('button', 'btn small', L('Save here', '여기에 저장')); sv.onclick = () => { if (sl && !confirm(L('Overwrite this slot?', '이 칸을 덮어쓸까요?'))) return; saveSlot(n); sfx('ui_click'); draw(); };
      const ld = el('button', 'btn small gold', L('Load', '불러오기')) as HTMLButtonElement; ld.disabled = !sl; ld.onclick = () => { if (confirm(L('Load this slot? Your current progress is replaced unless you saved it.', '이 칸을 불러올까요? 저장하지 않은 지금 진행은 바뀐다.'))) loadSlot(n); };
      r.append(sv, ld); box.append(r);
    }
  };
  draw();
  const b = el('button', 'btn gold', L('Back', '뒤로')); b.onclick = back; s.append(b);
}
