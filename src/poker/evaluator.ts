import { type Card, RANK_CHARS } from './cards.ts';

/**
 * Hand categories, weakest to strongest. The order is the poker ranking:
 * a higher number always beats a lower one.
 */
export const Category = {
  HighCard: 0,
  OnePair: 1,
  TwoPair: 2,
  ThreeOfAKind: 3,
  Straight: 4,
  Flush: 5,
  FullHouse: 6,
  FourOfAKind: 7,
  StraightFlush: 8,
} as const;
export type Category = (typeof Category)[keyof typeof Category];

export const CATEGORY_NAMES = {
  en: ['High Card', 'One Pair', 'Two Pair', 'Three of a Kind', 'Straight', 'Flush', 'Full House', 'Four of a Kind', 'Straight Flush'],
} as const;

/**
 * A hand score is one integer: higher beats lower, equal is a split.
 *   bits 20..23  category
 *   bits 0..19   up to five ranks (4 bits each, most significant first)
 * Straights store only their top rank (a wheel A-2-3-4-5 stores 3, the five).
 */
export type Score = number;

const counts = new Int32Array(13);

/** Scores the best five-card hand from 5, 6 or 7 cards. */
export function evaluate(cards: ArrayLike<Card>): Score {
  const n = cards.length;
  if (n < 5 || n > 7) throw new RangeError(`need 5 to 7 cards, got ${n}`);
  counts.fill(0);
  let rankMask = 0;
  let m0 = 0, m1 = 0, m2 = 0, m3 = 0;
  let c0 = 0, c1 = 0, c2 = 0, c3 = 0;
  for (let i = 0; i < n; i++) {
    const c = cards[i]!;
    const r = c >> 2;
    const bit = 1 << r;
    counts[r]!++;
    rankMask |= bit;
    switch (c & 3) {
      case 0: m0 |= bit; c0++; break;
      case 1: m1 |= bit; c1++; break;
      case 2: m2 |= bit; c2++; break;
      default: m3 |= bit; c3++;
    }
  }

  // With at most 7 cards a flush cannot coexist with four of a kind or a full house,
  // so a flush (or straight flush) can be returned before checking pairs.
  const flushMask = c0 >= 5 ? m0 : c1 >= 5 ? m1 : c2 >= 5 ? m2 : c3 >= 5 ? m3 : 0;
  if (flushMask) {
    const sf = straightHigh(flushMask);
    if (sf >= 0) return (Category.StraightFlush << 20) | (sf << 16);
    return (Category.Flush << 20) | topRanks(flushMask, 5);
  }

  let quad = -1, trip1 = -1, trip2 = -1, pair1 = -1, pair2 = -1, pair3 = -1;
  for (let r = 12; r >= 0; r--) {
    const k = counts[r]!;
    if (k === 4) quad = r;
    else if (k === 3) { if (trip1 < 0) trip1 = r; else if (trip2 < 0) trip2 = r; }
    else if (k === 2) { if (pair1 < 0) pair1 = r; else if (pair2 < 0) pair2 = r; else if (pair3 < 0) pair3 = r; }
  }

  if (quad >= 0) {
    const kicker = highestExcept(rankMask, quad);
    return (Category.FourOfAKind << 20) | (quad << 16) | (kicker << 12);
  }
  if (trip1 >= 0 && (trip2 >= 0 || pair1 >= 0)) {
    const pair = Math.max(trip2, pair1);
    return (Category.FullHouse << 20) | (trip1 << 16) | (pair << 12);
  }
  const st = straightHigh(rankMask);
  if (st >= 0) return (Category.Straight << 20) | (st << 16);
  if (trip1 >= 0) {
    return (Category.ThreeOfAKind << 20) | (trip1 << 16) | topRanks(rankMask & ~(1 << trip1), 2, 12);
  }
  if (pair2 >= 0) {
    // A third pair's rank can be the kicker.
    const rest = rankMask & ~(1 << pair1) & ~(1 << pair2);
    const kicker = highestBit(rest);
    return (Category.TwoPair << 20) | (pair1 << 16) | (pair2 << 12) | (kicker << 8);
  }
  if (pair1 >= 0) {
    return (Category.OnePair << 20) | (pair1 << 16) | topRanks(rankMask & ~(1 << pair1), 3, 12);
  }
  return (Category.HighCard << 20) | topRanks(rankMask, 5);
}

/** Highest straight in a 13-bit rank mask (rank index of its top card), or -1. */
function straightHigh(mask: number): number {
  // Bit 0 stands for a low ace so A-2-3-4-5 is found; bits 1..13 are deuce..ace.
  const m = (mask << 1) | ((mask >> 12) & 1);
  for (let top = 13; top >= 4; top--) {
    if (((m >> (top - 4)) & 0x1f) === 0x1f) return top - 1;
  }
  return -1;
}

/** Packs the `count` highest ranks of `mask` into 4-bit slots starting at `shift` + 4. */
function topRanks(mask: number, count: number, shift = 16): number {
  let out = 0;
  let s = shift;
  for (let r = 12; r >= 0 && count > 0; r--) {
    if (mask & (1 << r)) {
      out |= r << s;
      s -= 4;
      count--;
    }
  }
  return out;
}

function highestBit(mask: number): number {
  return mask ? 31 - Math.clz32(mask) : 0;
}

function highestExcept(mask: number, rank: number): number {
  return highestBit(mask & ~(1 << rank));
}

export function categoryOf(score: Score): Category {
  return (score >>> 20) as Category;
}

/** Ranks stored in a score, most significant first (rank indices, 0 = deuce). */
export function scoreRanks(score: Score): number[] {
  const cat = categoryOf(score);
  const used = cat === Category.Straight || cat === Category.StraightFlush ? 1
    : cat === Category.FourOfAKind || cat === Category.FullHouse ? 2
    : cat === Category.TwoPair ? 3
    : cat === Category.ThreeOfAKind ? 3
    : cat === Category.OnePair ? 4
    : 5;
  const out: number[] = [];
  for (let i = 0; i < used; i++) out.push((score >> (16 - 4 * i)) & 0xf);
  return out;
}

const RANK_WORD = ['Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Jack', 'Queen', 'King', 'Ace'];
const RANK_PLURAL = ['Twos', 'Threes', 'Fours', 'Fives', 'Sixes', 'Sevens', 'Eights', 'Nines', 'Tens', 'Jacks', 'Queens', 'Kings', 'Aces'];

/** Plain words a beginner can read, such as "Full House, Kings over Sevens" or "Pair of Tens, King kicker". */
const KO: Record<string, string> = {
  '{r}-High': '{r} 하이', 'Pair of {r}, {k} kicker': '{r} 원페어, {k} 키커', 'Two Pair, {a} and {b}': '투페어, {a}와 {b}',
  'Three {r}': '{r} 트리플', 'Straight, {r}-High': '{r} 하이 스트레이트', 'Flush, {r}-High': '{r} 하이 플러시',
  'Full House, {a} over {b}': '풀하우스, {a} 오버 {b}', 'Four {r}': '{r} 포카드', 'Royal Flush': '로열 플러시', 'Straight Flush, {r}-High': '{r} 하이 스트레이트 플러시',
};
const KO_RANK = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export function describeScore(score: Score, lang: 'en' | 'ko' = 'en'): string {
  // 전작은 번역 카탈로그(T)를 썼다. 여기서는 영어·한국어 두 가지만 직접 둔다
  const T = (k: string, v: Record<string, string> = {}) => {
    if (lang === 'ko' && RANK_WORD.includes(k)) return KO_RANK[RANK_WORD.indexOf(k)]!;
    if (lang === 'ko' && RANK_PLURAL.includes(k)) return KO_RANK[RANK_PLURAL.indexOf(k)]!;
    const tpl = lang === 'ko' ? KO[k] ?? k : k;
    return tpl.replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
  };
  const cat = categoryOf(score);
  const r = scoreRanks(score);
  // In the player's language: rank words and patterns go through T() (English when no catalog is loaded).
  const w = (i: number) => T(RANK_WORD[r[i]!]!);
  const pl = (i: number) => T(RANK_PLURAL[r[i]!]!);
  switch (cat) {
    case Category.HighCard: return T('{r}-High', { r: w(0) });
    case Category.OnePair: return T('Pair of {r}, {k} kicker', { r: pl(0), k: w(1) });
    case Category.TwoPair: return T('Two Pair, {a} and {b}', { a: pl(0), b: pl(1) });
    case Category.ThreeOfAKind: return T('Three {r}', { r: pl(0) });
    case Category.Straight: return T('Straight, {r}-High', { r: w(0) });
    case Category.Flush: return T('Flush, {r}-High', { r: w(0) });
    case Category.FullHouse: return T('Full House, {a} over {b}', { a: pl(0), b: pl(1) });
    case Category.FourOfAKind: return T('Four {r}', { r: pl(0) });
    default: return r[0] === 12 ? T('Royal Flush') : T('Straight Flush, {r}-High', { r: w(0) });
  }
}

/** Compares two scores: positive if `a` wins, negative if `b` wins, 0 for a split. */
export function compareScores(a: Score, b: Score): number {
  return a - b;
}

/**
 * Best five cards that make the score, for highlighting on the table.
 * Tries every 5-card subset; cheap enough for one hand at a time.
 */
export function bestFive(cards: readonly Card[]): Card[] {
  const n = cards.length;
  if (n === 5) return [...cards];
  const target = evaluate(cards);
  const pick = [0, 1, 2, 3, 4];
  const sub = new Array<Card>(5);
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++)
      for (let c = b + 1; c < n; c++)
        for (let d = c + 1; d < n; d++)
          for (let e = d + 1; e < n; e++) {
            pick[0] = a; pick[1] = b; pick[2] = c; pick[3] = d; pick[4] = e;
            for (let i = 0; i < 5; i++) sub[i] = cards[pick[i]!]!;
            if (evaluate(sub) === target) return [...sub];
          }
  throw new Error('unreachable: no 5-card subset matches the score');
}
