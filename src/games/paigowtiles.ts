// 파이고우 타일: 중국 도미노 32개, 한 사람에 넷, 두 장씩 높은 손과 낮은 손.
// 순위(캘리포니아·네바다·펜실베이니아 규칙서 공통):
//   페어: 지존(1-2 + 2-4) > 틴 6-6 > 데이 1-1 > 윤 4-4 > 고 1-3 > 무이 5-5 > 총 3-3 > 본 2-2 > 푸 5-6 > 핑 4-6 > 팃 1-6 > 룩 1-5
//         > 잡9(3-6+4-5) > 잡8(3-5+2-6) > 잡7(3-4+2-5) > 잡5(2-3+1-4)
//   왕(틴·데이 + 9점 타일) > 공(틴·데이 + 8점 타일) > 점수 9..0 (끝자리, 지존 타일은 3이나 6 중 유리한 쪽)
//   점수가 같으면 가장 높은 단일 타일로. 그것도 같으면(카피) 뱅커 승. 0 대 0은 언제나 뱅커 승.
//   단일 타일 순위: 틴, 데이, 윤, 고, 무이, 총, 본, 푸, 핑, 팃, 룩, 9점 둘, 8점 둘, 7점 둘, 2-4, 5점 둘, 1-2.
export interface Tile { id: number; a: number; b: number; }
export const TILE_DEFS: [number, number, number][] = [
  // [a, b, 개수]
  [6, 6, 2], [1, 1, 2], [4, 4, 2], [1, 3, 2], [5, 5, 2], [3, 3, 2], [2, 2, 2], [5, 6, 2], [4, 6, 2], [1, 6, 2], [1, 5, 2],
  [3, 6, 1], [4, 5, 1], [3, 5, 1], [2, 6, 1], [3, 4, 1], [2, 5, 1], [2, 3, 1], [1, 4, 1], [2, 4, 1], [1, 2, 1],
];
export function newTileSet(): Tile[] {
  const out: Tile[] = []; let id = 0;
  for (const [a, b, n] of TILE_DEFS) for (let i = 0; i < n; i++) out.push({ id: id++, a, b });
  return out;
}
const key = (t: Tile) => `${Math.min(t.a, t.b)}-${Math.max(t.a, t.b)}`;
const SINGLE: Record<string, number> = {
  '6-6': 0, '1-1': 1, '4-4': 2, '1-3': 3, '5-5': 4, '3-3': 5, '2-2': 6, '5-6': 7, '4-6': 8, '1-6': 9, '1-5': 10,
  '3-6': 11, '4-5': 11, '3-5': 12, '2-6': 12, '3-4': 13, '2-5': 13, '2-4': 14, '2-3': 15, '1-4': 15, '1-2': 16,
};
export const NAMES: Record<string, [string, string]> = {
  '6-6': ['Teen', '틴'], '1-1': ['Day', '데이'], '4-4': ['Yun', '윤'], '1-3': ['Gor', '고'], '5-5': ['Mooy', '무이'], '3-3': ['Chong', '총'], '2-2': ['Bon', '본'],
  '5-6': ['Foo', '푸'], '4-6': ['Ping', '핑'], '1-6': ['Tit', '팃'], '1-5': ['Look', '룩'], '3-6': ['Chop Gow', '잡구'], '4-5': ['Chop Gow', '잡구'],
  '3-5': ['Chop Bot', '잡팔'], '2-6': ['Chop Bot', '잡팔'], '3-4': ['Chop Chit', '잡칠'], '2-5': ['Chop Chit', '잡칠'], '2-3': ['Chop Ng', '잡오'], '1-4': ['Chop Ng', '잡오'],
  '2-4': ['Gee Joon', '지존'], '1-2': ['Gee Joon', '지존'],
};
export const tileRank = (t: Tile) => SINGLE[key(t)];
export const tileName = (t: Tile, ko: boolean) => NAMES[key(t)][ko ? 1 : 0];
const pips = (t: Tile) => t.a + t.b;
const isGeeJoon = (t: Tile) => key(t) === '1-2' || key(t) === '2-4';
const PAIR_ORDER = ['6-6', '1-1', '4-4', '1-3', '5-5', '3-3', '2-2', '5-6', '4-6', '1-6', '1-5'];
const MIXED: [string, string][] = [['3-6', '4-5'], ['3-5', '2-6'], ['3-4', '2-5'], ['2-3', '1-4']];

/** 두 장 손의 등급. 클수록 높다. kind: pair | wong | gong | points */
export interface HandValue { score: number; kind: 'pair' | 'wong' | 'gong' | 'points'; points: number; high: number; label: [string, string]; }
export function value2(x: Tile, y: Tile): HandValue {
  const kx = key(x), ky = key(y);
  const high = Math.min(tileRank(x), tileRank(y));
  if (isGeeJoon(x) && isGeeJoon(y)) return { score: 1000, kind: 'pair', points: 0, high, label: ['Gee Joon (Supreme Pair)', '지존 페어'] };
  if (kx === ky) { const i = PAIR_ORDER.indexOf(kx); if (i >= 0) return { score: 999 - i, kind: 'pair', points: 0, high, label: [`Pair of ${NAMES[kx][0]}`, `${NAMES[kx][1]} 페어`] }; }
  for (let i = 0; i < MIXED.length; i++) { const [p, q] = MIXED[i]; if ((kx === p && ky === q) || (kx === q && ky === p)) return { score: 988 - i, kind: 'pair', points: 0, high, label: [`Mixed pair (${NAMES[p][0]})`, `${NAMES[p][1]} 페어`] }; }
  const ts = [x, y];
  const big = ts.find(t => key(t) === '6-6' || key(t) === '1-1');
  if (big) {
    const other = ts.find(t => t !== big)!; const ok = key(other); const teen = key(big) === '6-6';
    if (pips(other) === 9 && ok !== '6-6' && ok !== '1-1') return { score: teen ? 960 : 959, kind: 'wong', points: 11, high, label: [teen ? 'Teen Wong' : 'Day Wong', teen ? '틴 왕' : '데이 왕'] };
    if (pips(other) === 8 && ok !== '6-6' && ok !== '1-1') return { score: teen ? 950 : 949, kind: 'gong', points: 10, high, label: [teen ? 'Teen Gong' : 'Day Gong', teen ? '틴 공' : '데이 공'] };
  }
  const opts = (t: Tile) => (isGeeJoon(t) ? [3, 6] : [pips(t)]);
  let pts = 0; for (const a of opts(x)) for (const b of opts(y)) pts = Math.max(pts, (a + b) % 10);
  return { score: pts * 20 + (20 - high), kind: 'points', points: pts, high, label: [`${pts}`, `${pts}점`] };
}
/** 손님 손 대 뱅커 손: 1이면 손님 승, -1이면 뱅커 승 (카피와 0 대 0은 뱅커) */
export function compare2(p: HandValue, b: HandValue): 1 | -1 {
  if (p.kind === 'points' && b.kind === 'points' && p.points === 0 && b.points === 0) return -1;
  return p.score > b.score ? 1 : -1;
}
export interface TileSetting { high: [Tile, Tile]; low: [Tile, Tile]; }
/** 네 장을 두 손으로 나누는 세 가지 방법 (높은 손이 낮은 손보다 낮지 않게 정렬) */
export function settings(t: Tile[]): TileSetting[] {
  const pairs: [number, number][][] = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
  return pairs.map(([[a, b], [c, d]]) => {
    const h1: [Tile, Tile] = [t[a], t[b]], h2: [Tile, Tile] = [t[c], t[d]];
    return value2(...h1).score >= value2(...h2).score ? { high: h1, low: h2 } : { high: h2, low: h1 };
  });
}
/** 손님이 정한 높은 손이 실제로 낮은 손보다 낮으면 파울 */
export const tileFoul = (high: [Tile, Tile], low: [Tile, Tile]) => value2(...high).score < value2(...low).score;

// 두 장 손 강도표: 무작위 두 장 손(496가지)을 이길 확률. 하우스 웨이가 쓴다.
let STRENGTH: Map<number, number> | null = null;
function strength(v: HandValue): number {
  if (!STRENGTH) {
    const all = newTileSet(); const vals: HandValue[] = [];
    for (let i = 0; i < 32; i++) for (let j = i + 1; j < 32; j++) vals.push(value2(all[i], all[j]));
    STRENGTH = new Map();
    for (const v1 of vals) if (!STRENGTH.has(v1.score * 10 + (v1.kind === 'points' && v1.points === 0 ? 1 : 0))) {
      let w = 0; for (const v2 of vals) if (compare2(v1, v2) > 0) w++;
      STRENGTH.set(v1.score * 10 + (v1.kind === 'points' && v1.points === 0 ? 1 : 0), w / vals.length);
    }
  }
  return STRENGTH.get(v.score * 10 + (v.kind === 'points' && v.points === 0 ? 1 : 0))!;
}
/**
 * 팔라초 루멘 하우스 웨이 (단순화): 페어는 지킨다. 아니면 두 손이 무작위 손을 이길 확률의 합이 가장 큰 쪽.
 * (이기려면 두 손 다 이겨야 하고 지려면 두 손 다 져야 하므로, 판당 기대값은 대략 두 확률의 합 - 1)
 */
export function tileHouseWay(t: Tile[]): TileSetting {
  const opts = settings(t);
  const pair = opts.find(s => value2(...s.high).kind === 'pair' && value2(...s.high).score >= 985);
  const score = (s: TileSetting) => strength(value2(...s.high)) + strength(value2(...s.low));
  // 낮은 손으로 깨도 두 손이 더 강하면 페어를 깬다 (실제 하우스 웨이도 지존·잡 페어 일부를 깬다)
  let best = opts[0]; for (const s of opts) if (score(s) > score(best)) best = s;
  if (pair && score(best) - score(pair) < 0.08) return pair;
  return best;
}
export interface TileResult { high: 1 | -1; low: 1 | -1; result: 'win' | 'lose' | 'push'; net: number; }
/**
 * 정산. 손님이 하우스 상대: 둘 다 이기면 +베팅의 95%, 둘 다 지면 -베팅, 하나씩이면 푸시.
 * 손님이 뱅커를 잡으면(asBanker) 카피를 손님이 가져가고, 이긴 돈에 5% 수수료.
 */
export function settleTiles(me: TileSetting, them: TileSetting, bet: number, asBanker = false): TileResult {
  const a = (x: TileSetting) => value2(...x.high), b = (x: TileSetting) => value2(...x.low);
  let high: 1 | -1, low: 1 | -1;
  if (!asBanker) { high = compare2(a(me), a(them)); low = compare2(b(me), b(them)); }
  else { high = compare2(a(them), a(me)) > 0 ? -1 : 1; low = compare2(b(them), b(me)) > 0 ? -1 : 1; }
  const result = high > 0 && low > 0 ? 'win' : high < 0 && low < 0 ? 'lose' : 'push';
  const net = result === 'win' ? Math.round(bet * 0.95 * 100) / 100 : result === 'lose' ? -bet : 0;
  return { high, low, result, net };
}
