// 효과음. 전작의 CC0 효과음을 그대로 쓴다 (assets/sfx/_docs/SFX_SOURCES.csv).
import { AUDIO } from '../platform/target';

const VARIANTS: Record<string, number> = {
  card_deal: 5, card_flip: 4, card_shuffle: 2, chip_bet: 4, chip_pot: 3, chip_riffle: 2, ui_click: 2, bill_count: 2,
};
const cache = new Map<string, HTMLAudioElement>();
let muted = false;
export function setMuted(m: boolean) { muted = m; }

export function sfx(name: keyof typeof VARIANTS, volume = 0.7) {
  if (muted || typeof Audio === 'undefined') return;
  const n = VARIANTS[name];
  const file = `assets/sfx/${name}_${1 + Math.floor(Math.random() * n)}.${AUDIO}`;
  let base = cache.get(file);
  if (!base) { base = new Audio(file); base.preload = 'auto'; cache.set(file, base); }
  const a = base.cloneNode() as HTMLAudioElement;
  a.volume = volume;
  a.play().catch(() => { /* 첫 클릭 전에는 브라우저가 막는다 */ });
}
