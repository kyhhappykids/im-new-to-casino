// 효과음. 전작의 CC0 효과음을 그대로 쓴다 (assets/sfx/_docs/SFX_SOURCES.csv).
import { AUDIO } from '../platform/target';

const VARIANTS: Record<string, number> = {
  card_deal: 5, card_flip: 4, card_shuffle: 2, chip_bet: 4, chip_pot: 3, chip_riffle: 2, ui_click: 2, bill_count: 2, cash_register: 0,
  // tools/gen_sfx.py로 합성한 것 (변형 없이 한 파일)
  bingo_ball: 0, slot_spin: 0, slot_win: 0, crowd_cheer: 0, water: 0, car_pass: 0, door_open: 0, lightbulb: 0, paper_rustle: 0, phone_buzz: 0, text_ping: 0, dice_rattle: 0,
};
const cache = new Map<string, HTMLAudioElement>();
let muted = false;
export function setMuted(m: boolean) { muted = m; }

export function sfx(name: keyof typeof VARIANTS, volume = 0.7) {
  if (muted || typeof Audio === 'undefined') return;
  const n = VARIANTS[name];
  // 0 = 변형 없이 파일 하나
  const file = n ? `assets/sfx/${name}_${1 + Math.floor(Math.random() * n)}.${AUDIO}` : `assets/sfx/${name}.${AUDIO}`;
  let base = cache.get(file);
  if (!base) { base = new Audio(file); base.preload = 'auto'; cache.set(file, base); }
  const a = base.cloneNode() as HTMLAudioElement;
  a.volume = volume;
  a.play().catch(() => { /* 첫 클릭 전에는 브라우저가 막는다 */ });
}
