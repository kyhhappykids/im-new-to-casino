import { Card, rankOf, suitOf } from '../core/cards';

/**
 * 파이고우 포커. 52장 + 조커(53번째 카드, 번호 52). 일곱 장을 다섯 장(뒤)과 두 장(앞)으로 나눈다. 뒤가 앞보다 높아야 한다.
 * 조커: 에이스로 쓰거나, 스트레이트·플러시·스트레이트 플러시를 채울 때만 다른 카드가 된다. 에이스 다섯 장(파이브 에이스)이 가장 높다.
 * A-2-3-4-5 스트레이트는 두 번째로 높은 스트레이트로 친다 (네바다의 흔한 규칙).
 * 두 손 다 이기면 1배에서 5% 수수료를 뗀다. 둘 다 지면 진다. 하나씩이면 푸시. 같은 손(카피)은 뱅커가 이긴다.
 */
export const JOKER = 52;
export const isJoker = (c: Card) => c === JOKER;
export const pgRank = (c: Card) => (isJoker(c) ? 14 : rankOf(c));

/** 다섯 장 점수 (조커 없는 손). 큰 값이 강하다. 범주 0 하이 … 8 스트레이트 플러시, 9 파이브 에이스 */
function score5plain(cards: Card[]): number {
  const r = cards.map(rankOf).sort((a, b) => b - a);
  const flush = cards.every(c => suitOf(c) === suitOf(cards[0]));
  const uniq = [...new Set(r)];
  let straight = 0; // 순위 값 ×2: A 하이 28, 휠 27(두 번째), K 하이 26 …
  if (uniq.length === 5) {
    if (r[0] - r[4] === 4) straight = r[0] * 2;
    else if (r[0] === 14 && r[1] === 5 && r[4] === 2) straight = 27;
  }
  const cnt = new Map<number, number>(); for (const x of r) cnt.set(x, (cnt.get(x) ?? 0) + 1);
  const groups = [...cnt.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const shape = groups.map(g => g[1]).join('');
  const ranks = groups.map(g => g[0] * 2);
  let cat: number;
  if (straight && flush) cat = 8;
  else if (shape === '41') cat = 7;
  else if (shape === '32') cat = 6;
  else if (flush) cat = 5;
  else if (straight) cat = 4;
  else if (shape === '311') cat = 3;
  else if (shape === '221') cat = 2;
  else if (shape === '2111') cat = 1;
  else cat = 0;
  const key = cat === 8 || cat === 4 ? [straight] : ranks;
  return enc(cat, key);
}
const enc = (cat: number, key: number[]) => { let v = cat; for (let i = 0; i < 5; i++) v = v * 32 + (key[i] ?? 0); return v; };
export const catOf = (score: number) => Math.floor(score / 32 ** 5);

/** 다섯 장 점수 (조커 포함 가능) */
export function score5(cards: Card[]): number {
  const j = cards.indexOf(JOKER);
  if (j < 0) return score5plain(cards);
  const rest = cards.filter(c => c !== JOKER);
  if (rest.filter(c => rankOf(c) === 14).length === 4) return enc(9, [28]); // 파이브 에이스
  let best = -1;
  for (let c = 0; c < 52; c++) {
    if (rest.includes(c)) continue;
    const s = score5plain([...rest, c]);
    const cat = catOf(s);
    // 에이스로 쓰거나, 스트레이트·플러시·스트레이트 플러시를 채울 때만
    if (rankOf(c) === 14 || cat === 4 || cat === 5 || cat === 8) best = Math.max(best, s);
  }
  return best;
}
/** 두 장 점수: 페어(범주 1) 또는 하이 카드. 조커는 에이스 */
export function score2(cards: Card[]): number {
  const r = cards.map(pgRank).sort((a, b) => b - a);
  return r[0] === r[1] ? enc(1, [r[0] * 2]) : enc(0, [r[0] * 2, r[1] * 2]);
}

export interface Setting { back: Card[]; front: Card[]; }
/** 뒤 손이 앞 손보다 높은가 (같은 페어면 뒤의 키커가 있으니 뒤가 높다) */
export function valid(s: Setting): boolean {
  const b = score5(s.back), f = score2(s.front);
  const bc = catOf(b), fc = catOf(f);
  if (bc !== fc) return bc > fc;
  // 같은 범주(하이 또는 페어): 첫 두 순위를 비교
  const bk = digits(b), fk = digits(f);
  for (let i = 0; i < 2; i++) { if (bk[i] !== fk[i]) return bk[i] > fk[i]; }
  return true;
}
const digits = (v: number) => { const d: number[] = []; for (let i = 0; i < 5; i++) { d.unshift(v % 32); v = Math.floor(v / 32); } return d; };

export function allSettings(seven: Card[]): Setting[] {
  const out: Setting[] = [];
  for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) {
    const front = [seven[i], seven[j]]; const back = seven.filter((_, k) => k !== i && k !== j);
    out.push({ back, front });
  }
  return out;
}

/**
 * 하우스 웨이 (네바다 카지노들의 공통 골격을 줄인 것):
 *  페어 없음: 가장 높은 카드는 뒤, 그다음 두 장은 앞.
 *  원 페어: 페어는 뒤, 남은 것 중 높은 두 장은 앞.
 *  투 페어: 나눈다(높은 페어 뒤, 낮은 페어 앞). 단, 두 페어가 모두 6 이하이고 에이스가 남으면 함께 두고 에이스를 앞에.
 *  쓰리 페어: 가장 높은 페어를 앞에.
 *  트리플: 뒤에 두고 높은 두 장을 앞에. 에이스 트리플은 에이스 페어를 뒤, 에이스 하나를 앞에.
 *  풀하우스: 나눠서 트리플은 뒤, 페어는 앞. 단, 페어가 2이고 에이스·킹이 남으면 풀하우스를 그대로 두고 A-K를 앞에.
 *  포카드: 6 이하는 그대로 두고, 7 이상은 페어가 따로 있으면 그 페어를 앞에, 없으면 J 이상은 나누고 7~10은 에이스가 남을 때만 그대로.
 *  스트레이트·플러시·스트레이트 플러시: 앞 손이 가장 좋아지도록 뒤에 둔다. 단, 같은 일곱 장으로 위 규칙의 설정이 앞 손을 더 좋게 만들면서
 *  뒤가 투 페어 이상이면 그쪽을 쓴다.
 * 조커는 일단 에이스로 보고 페어 규칙을 적용하고, 스트레이트·플러시를 채울 수 있으면 그것도 따진다.
 */
export function houseWay(seven: Card[]): Setting {
  const settings = allSettings(seven).filter(valid);
  const byFront = (list: Setting[]) => list.sort((a, b) => score2(b.front) - score2(a.front) || score5(b.back) - score5(a.back))[0];
  const ranks = seven.map(pgRank);
  const cnt = new Map<number, number>(); for (const r of ranks) cnt.set(r, (cnt.get(r) ?? 0) + 1);
  const pairs = [...cnt.entries()].filter(([, n]) => n === 2).map(([r]) => r).sort((a, b) => b - a);
  const trips = [...cnt.entries()].filter(([, n]) => n === 3).map(([r]) => r).sort((a, b) => b - a);
  const quads = [...cnt.entries()].filter(([, n]) => n >= 4).map(([r]) => r).sort((a, b) => b - a);
  const frontRanks = (s: Setting) => s.front.map(pgRank).sort((a, b) => b - a).join(',');
  const pick = (pred: (s: Setting) => boolean) => { const m = settings.filter(pred); return m.length ? byFront(m) : null; };
  const frontIs = (...rs: number[]) => (s: Setting) => frontRanks(s) === rs.sort((a, b) => b - a).join(',');
  const singles = [...cnt.entries()].filter(([, n]) => n === 1).map(([r]) => r).sort((a, b) => b - a);

  // 스트레이트·플러시 후보: 뒤가 범주 4 이상이면서 앞이 가장 좋은 것
  const sf = settings.filter(s => { const c = catOf(score5(s.back)); return c === 4 || c === 5 || c === 8; });
  const sfBest = sf.length ? byFront(sf) : null;

  let rule: Setting | null = null;
  if (quads.length) {
    const q = quads[0];
    if (q <= 6) rule = pick(s => s.back.filter(c => pgRank(c) === q).length >= 4);
    else if (pairs.length) rule = pick(s => s.front.every(c => pgRank(c) === pairs[0]));
    else if (q >= 11) rule = pick(s => s.front.every(c => pgRank(c) === q));
    else rule = singles.includes(14) ? pick(s => s.back.filter(c => pgRank(c) === q).length >= 4 && s.front.some(c => pgRank(c) === 14)) : pick(s => s.front.every(c => pgRank(c) === q));
  } else if (trips.length && (pairs.length || trips.length === 2)) {
    // 풀하우스(또는 트리플 두 개): 트리플은 뒤, 페어는 앞
    const p = pairs.length ? pairs[0] : trips[1];
    if (pairs.length && p === 2 && singles.includes(14) && singles.includes(13)) rule = pick(frontIs(14, 13));
    else rule = pick(s => s.front.every(c => pgRank(c) === p));
  } else if (trips.length) {
    const t = trips[0];
    rule = t === 14 ? pick(s => s.front.some(c => pgRank(c) === 14) && s.back.filter(c => pgRank(c) === 14).length === 2) : pick(s => s.back.filter(c => pgRank(c) === t).length === 3);
  } else if (pairs.length >= 3) {
    rule = pick(s => s.front.every(c => pgRank(c) === pairs[0]));
  } else if (pairs.length === 2) {
    const [hi, lo] = pairs;
    if (hi <= 6 && singles.includes(14)) rule = pick(s => s.front.some(c => pgRank(c) === 14) && s.back.filter(c => pgRank(c) === hi || pgRank(c) === lo).length === 4);
    else rule = pick(s => s.front.every(c => pgRank(c) === lo));
  } else if (pairs.length === 1) {
    rule = pick(s => s.back.filter(c => pgRank(c) === pairs[0]).length === 2);
  } else {
    rule = pick(s => s.back.some(c => pgRank(c) === Math.max(...ranks)));
  }
  if (sfBest && (!rule || catOf(score5(rule.back)) < 2 || score2(sfBest.front) >= score2(rule.front))) return sfBest;
  return rule ?? byFront(settings);
}

/** 정산 (플레이어 대 뱅커). 카피는 뱅커. 이기면 1배에서 수수료 5% */
export function settlePg(player: Setting, banker: Setting, bet: number, commission = 0.05): { back: number; front: number; net: number; result: 'win' | 'lose' | 'push' } {
  const back = Math.sign(score5(player.back) - score5(banker.back)) || -1;
  const front = Math.sign(score2(player.front) - score2(banker.front)) || -1;
  if (back > 0 && front > 0) return { back, front, net: bet * (1 - commission), result: 'win' };
  if (back < 0 && front < 0) return { back, front, net: -bet, result: 'lose' };
  return { back, front, net: 0, result: 'push' };
}

export function newDeck53(): Card[] { const d: Card[] = []; for (let c = 0; c <= 52; c++) d.push(c); return d; }
