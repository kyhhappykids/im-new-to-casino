// 자유 모드: 라스베이거스 카지노 11곳, 방마다 최소 베팅과 입장 문턱. 지갑은 따로 저장한다.
// 니나의 40배 규칙을 켜면 "테이블 최소 × 40" (기계는 최대 베팅 한 판 × 40)이 있어야 앉는다. 끄면 한 판 베팅만 있으면 된다.
import { LANTERN_RULES, SIX_FIVE_RULES } from '../games/blackjack';
import { storage } from '../platform/storage';
import { baccaratScreen } from './baccarat';
import { blackjackScreen, BjVenue, SILVER_LANTERN_BJ } from './blackjack';
import { crapsScreen, CrapsVenue, SILVER_LANTERN_CRAPS, GOLDEN_SPUR_CRAPS } from './craps';
import { el } from './dom';
import { lang, money } from './i18n';
import { AURELIAN_VP, BIG_TOP_DW, classicSlotScreen, DESERT_STAR_DW, DESERT_STAR_JOB, lanternSlotScreen, SILVER_LANTERN_VP, videoPokerScreen } from './machines';
import { bigSixScreen, bingoScreen, BURRO_LIVE_KENO, BURRO_VIDEO_KENO, kenoScreen, slotTournamentScreen } from './part3games';
import { RULES_345 } from '../games/craps';
import { pokerScreen } from './poker';
import { tourneyScreen } from './tourney';
import { QUALIFIER } from '../games/tournament';
import { PARADISE_FREEBET, PARADISE_POOL_BJ, PARADISE_S21, paiGowScreen, threeCardScreen, uthScreen } from './part4games';
import { dragonTigerScreen, LUMEN_EZ, LUMEN_MINI, LUMEN_SALON, lumenBaccaratScreen, paiGowTilesScreen, sicBoScreen } from './part5games';
import { BIG_TOP_STADIUM, rouletteScreen, RouletteVenue, SILVER_LANTERN_ROULETTE } from './roulette';
import { sfx } from './sound';
import { button, L, liveRail, sessionSink, tr } from './tablekit';
import { loadProgress } from './progress';
import type { BacVenue } from './part5games';
import { mgmtScreen, MgmtState } from './mgmt';
import { LOTTIE_PLAN } from '../mgmt/sim';
import { CHAPTERS } from '../story';

type Launch = (stage: HTMLElement, wallet: { cash: number }, back: () => void) => void;
interface Room {
  name: L; min: number; /** 한 판에 거는 가장 작은 금액 */ unit: number;
  /** 40배 규칙에 쓰는 금액: 테이블은 최소 베팅, 기계는 최대 베팅 한 판 */ ruleUnit: number;
  edge: number; rules: L; launch: Launch;
  /** 포커룸처럼 하우스 엣지 대신 레이크를 받는 방 */
  rake?: boolean;
  /** 엣지가 고정이 아닌 방: 빙고(손님 수에 달림), 풀페이 듀스(완벽 플레이면 손님 쪽 +0.76%, 실수하면 하우스 쪽) */
  variable?: boolean;
  /** 하이리밋 방: 플레이어스 카드 등급이 있어야 들어간다 (0 블루, 1 실버, 2 골드, 3 플래티넘) */
  tier?: number;
  /** 스토리에서 이 부에 닿아야 열리는 방 */
  part?: number;
}
/** part: 스토리에서 그 부에 닿아야 지도에 열린다 */
interface Casino { id: string; part: number; name: L; area: L; blurb: L; rooms: Room[]; }

export const AUR_BJ: BjVenue = { svg: 'blackjack_aurelian', header: 'THE AURELIAN · BLACKJACK $25–$5,000 · 6D H17 DAS 3:2', rules: { ...LANTERN_RULES, hitSoft17: true }, min: 25, max: 5000, edge: 0.0062, ratedEdge: 0.02, compRate: 0.3, buyins: [500, 1000, 2000], house: { en: 'The Aurelian', ko: '아우렐리안' } };
const AUR_PARTY: BjVenue = { svg: 'blackjack_aurelian_party', header: 'THE AURELIAN · PARTY PIT $15–$1,000 · 6D H17 6:5', rules: SIX_FIVE_RULES, min: 15, max: 1000, edge: 0.0203, ratedEdge: 0.025, compRate: 0.3, buyins: [300, 600, 1000], house: { en: 'The Aurelian', ko: '아우렐리안' } };
const COPPER_BJ: BjVenue = { svg: 'blackjack_fremont_shop', header: 'COPPER CORNER · BLACKJACK $1–$25 · 6D H17 6:5', rules: SIX_FIVE_RULES, min: 1, max: 25, edge: 0.0203, ratedEdge: 0.025, compRate: 0.25, buyins: [40, 100, 200], house: { en: 'Copper Corner', ko: '코퍼 코너' } };
const AUR_ROULETTE: RouletteVenue = { svg: 'roulette_triple_aurelian', wheel: 'triple', header: 'THE AURELIAN · ROULETTE 0/00/000 · $15 MIN', min: 15, maxStraight: 200, maxOutside: 5000, ratedEdge: 0.0769, compRate: 0.3, buyins: [600, 1000, 2000] };
const GILDED_ROULETTE: RouletteVenue = { svg: 'roulette_single_gilded', wheel: 'single', header: 'THE AURELIAN GILDED ROOM · SINGLE ZERO · $100 MIN', min: 100, maxStraight: 1000, maxOutside: 20000, ratedEdge: 0.027, compRate: 0.35, buyins: [4000, 6000, 10000] };

const T = (en: string, ko: string): L => ({ en, ko });
// 3부 카지노 (가상): 빅 톱(스트립 북쪽), 데저트 스타·러키 버로(현지인), 리버벤드(래플린)
const BT_BJ: BjVenue = { ...AUR_PARTY, header: 'THE BIG TOP · PARTY PIT $15–$500 · 6D H17 6:5', max: 500, house: { en: 'The Big Top', ko: '빅 톱' } };
const BT_ROULETTE: RouletteVenue = { ...AUR_ROULETTE, header: 'THE BIG TOP · ROULETTE 0/00/000 · $10 MIN', min: 10, buyins: [400, 600, 1000] };
const BT_CRAPS: CrapsVenue = { ...SILVER_LANTERN_CRAPS, header: 'THE BIG TOP · CRAPS $10 · 2x ODDS', min: 10, rules: { ...RULES_345, breakage: 1, maxOdds: { 4: 2, 5: 2, 6: 2, 8: 2, 9: 2, 10: 2 } }, buyins: [400, 600, 1000], oddsText: { en: 'Max 2x odds on every point.', ko: '모든 포인트 2배 오즈까지.' } };
const DS_BJ: BjVenue = { ...SILVER_LANTERN_BJ, header: 'DESERT STAR · BLACKJACK $5–$300 · 6D S17 DAS 3:2', max: 300, house: { en: 'Desert Star', ko: '데저트 스타' } };
const BURRO_CRAPS: CrapsVenue = { ...SILVER_LANTERN_CRAPS, header: 'LUCKY BURRO · CRAPS $3 · 3-4-5x ODDS', min: 3, buyins: [120, 200, 300] };
const RB_BJ: BjVenue = { ...SILVER_LANTERN_BJ, header: 'RIVERBEND · BLACKJACK $5–$500 · 6D H17 DAS 3:2', rules: { ...LANTERN_RULES, hitSoft17: true }, edge: 0.0062, house: { en: 'Riverbend', ko: '리버벤드' } };
const RB_ROULETTE: RouletteVenue = { ...SILVER_LANTERN_ROULETTE, header: 'RIVERBEND · ROULETTE 0/00 · $5 MIN' };

export const CASINOS: Casino[] = [
  { id: 'silver_lantern', part: 1, name: T('Silver Lantern', '실버 랜턴'), area: T('Downtown · Fremont Street', '다운타운 · 프리몬트 거리'),
    blurb: T('Nina’s place. Low minimums, honest rules.', '니나의 카지노. 낮은 최소 베팅, 정직한 규칙.'),
    rooms: [
      { name: T('Blackjack', '블랙잭'), min: 5, unit: 5, ruleUnit: 5, edge: 0.0043, rules: T('3:2 · S17 · 6 decks', '3:2 · S17 · 6덱'), launch: (s, w, b) => void blackjackScreen(s, w, b, SILVER_LANTERN_BJ) },
      { name: T('Roulette 0/00', '룰렛 0/00'), min: 5, unit: 5, ruleUnit: 5, edge: 0.0526, rules: T('Double zero', '더블 제로'), launch: (s, w, b) => void rouletteScreen(s, w, b, SILVER_LANTERN_ROULETTE) },
      { name: T('Craps', '크랩스'), min: 5, unit: 5, ruleUnit: 5, edge: 0.0141, rules: T('3-4-5x odds', '3-4-5배 오즈'), launch: (s, w, b) => void crapsScreen(s, w, b, SILVER_LANTERN_CRAPS) },
      { name: T('Bar video poker', '바 비디오 포커'), min: 1.25, unit: 1.25, ruleUnit: 1.25, edge: 0.0046, rules: T('Jacks or Better 9/6 · 25¢', '잭스 오어 베터 9/6 · 25센트'), launch: (s, w, b) => void videoPokerScreen(s, w, b, SILVER_LANTERN_VP) },
      { name: T('Classic Bars slot', '클래식 바 슬롯'), min: 1, unit: 1, ruleUnit: 3, edge: 0.0756, rules: T('$1 · 3 reels', '$1 · 3릴'), launch: (s, w, b) => void classicSlotScreen(s, w, b) },
      { name: T('Lucky Lantern slot', '럭키 랜턴 슬롯'), min: 0.2, unit: 0.2, ruleUnit: 1, edge: 0.1086, rules: T('1¢ · 20 lines', '1센트 · 20라인'), launch: (s, w, b) => void lanternSlotScreen(s, w, b) },
    ] },
  { id: 'golden_spur', part: 1, name: T('Golden Spur', '골든 스퍼'), area: T('Downtown · Fremont Street', '다운타운 · 프리몬트 거리'),
    blurb: T('Dusty McCann’s old-school pit. Famous for 10x odds.', '더스티 맥캔의 옛날식 피트. 10배 오즈로 유명.'),
    rooms: [
      { name: T('Craps', '크랩스'), min: 5, unit: 5, ruleUnit: 5, edge: 0.0141, rules: T('10x odds', '10배 오즈'), launch: (s, w, b) => void crapsScreen(s, w, b, GOLDEN_SPUR_CRAPS) },
    ] },
  { id: 'copper_corner', part: 1, name: T('Copper Corner', '코퍼 코너'), area: T('Downtown · Fremont Street', '다운타운 · 프리몬트 거리'),
    blurb: T('A tiny corner casino with $1 blackjack. Read the sign.', '1달러 블랙잭이 있는 모퉁이 소형 카지노. 표지판을 읽자.'),
    rooms: [
      { name: T('$1 Blackjack', '1달러 블랙잭'), min: 1, unit: 1, ruleUnit: 1, edge: 0.0203, rules: T('6:5 · H17', '6:5 · H17'), launch: (s, w, b) => void blackjackScreen(s, w, b, COPPER_BJ) },
    ] },
  { id: 'aurelian', part: 1, name: T('The Aurelian', '디 아우렐리안'), area: T('The Strip', '스트립'),
    blurb: T('Where Lottie lost seventy-five grand. High ceilings, high minimums.', '로티가 7만 5천 달러를 잃은 곳. 높은 천장, 높은 최소 베팅.'),
    rooms: [
      { name: T('Party pit blackjack', '파티 피트 블랙잭'), min: 15, unit: 15, ruleUnit: 15, edge: 0.0203, rules: T('6:5 · H17', '6:5 · H17'), launch: (s, w, b) => void blackjackScreen(s, w, b, AUR_PARTY) },
      { name: T('Blackjack', '블랙잭'), min: 25, unit: 25, ruleUnit: 25, edge: 0.0062, rules: T('3:2 · H17 · 6 decks', '3:2 · H17 · 6덱'), launch: (s, w, b) => void blackjackScreen(s, w, b, AUR_BJ) },
      { name: T('Roulette 0/00/000', '룰렛 0/00/000'), min: 15, unit: 15, ruleUnit: 15, edge: 0.0769, rules: T('Triple zero', '트리플 제로'), launch: (s, w, b) => void rouletteScreen(s, w, b, AUR_ROULETTE) },
      { name: T('Mini baccarat', '미니 바카라'), min: 25, unit: 25, ruleUnit: 25, edge: 0.0106, rules: T('8 decks · 5% commission', '8덱 · 5% 커미션'), launch: (s, w, b) => void baccaratScreen(s, w, b) },
      { name: T('Video poker', '비디오 포커'), min: 5, unit: 5, ruleUnit: 5, edge: 0.027, rules: T('Jacks or Better 8/5 · $1', '잭스 오어 베터 8/5 · $1'), launch: (s, w, b) => void videoPokerScreen(s, w, b, AURELIAN_VP) },
      { name: T('Poker room: $1/$2 No-Limit', '포커룸: $1/$2 노리밋'), min: 100, unit: 100, ruleUnit: 2.5, edge: 0, rake: true, rules: T('Rake 10% up to $5 · buy-in $100–$300', '레이크 10% 최대 $5 · 바이인 $100~$300'), launch: (s, w, b) => void pokerScreen(s, w, b) },
      { name: T('Saturday Open: blackjack tournament', '토요일 오픈: 블랙잭 토너먼트'), min: 50, unit: 50, ruleUnit: 1.25, edge: 0, rake: true, part: 7, rules: T('$50 entry · 6 seats · 15 hands · 1st $160, 2nd $80 ($10 a seat is the house fee)', '참가비 $50 · 6석 · 15판 · 1등 $160, 2등 $80 (좌석당 $10은 하우스 수수료)'), launch: (s, w, b) => saturdayOpen(s, w, b) },
      { name: T('Gilded Room: blackjack', '길디드 룸: 블랙잭'), min: 100, unit: 100, ruleUnit: 100, edge: 0.0062, part: 7, tier: 2, rules: T('$100–$10,000 · 3:2 · H17 · 6 decks · a host walks by', '$100~$10,000 · 3:2 · H17 · 6덱 · 호스트가 지나간다'), launch: (s, w, b) => void blackjackScreen(s, w, b, { ...AUR_BJ, header: 'THE AURELIAN · GILDED ROOM · BLACKJACK $100–$10,000 · 6D H17 DAS 3:2', min: 100, max: 10000, buyins: [4000, 6000, 10000] }) },
      { name: T('Jade Pavilion: baccarat', '제이드 파빌리온: 바카라'), min: 100, unit: 100, ruleUnit: 100, edge: 0.0106, part: 8, tier: 2, rules: T('$100–$25,000 · Banker 5% · the chair where it began', '$100~$25,000 · 뱅커 5% · 모든 게 시작된 의자'), launch: (s, w, b) => void lumenBaccaratScreen(s, w, b, JADE_FREE) },
      { name: T('Gilded Room: roulette', '길디드 룸: 룰렛'), min: 100, unit: 100, ruleUnit: 100, edge: 0.027, rules: T('Single zero · high limit', '싱글 제로 · 하이리밋'), tier: 2, launch: (s, w, b) => void rouletteScreen(s, w, b, GILDED_ROULETTE) },
    ] },
  { id: 'big_top', part: 3, name: T('The Big Top', '빅 톱'), area: T('North Strip', '스트립 북쪽'),
    blurb: T('Circus tent, party pit, cheap seats, expensive rules.', '서커스 천막, 파티 피트, 싼 자리, 비싼 규칙.'),
    rooms: [
      { name: T('Party pit blackjack', '파티 피트 블랙잭'), min: 15, unit: 15, ruleUnit: 15, edge: 0.0203, rules: T('6:5 · H17', '6:5 · H17'), launch: (s, w, b) => void blackjackScreen(s, w, b, BT_BJ) },
      { name: T('Roulette 0/00/000', '룰렛 0/00/000'), min: 10, unit: 10, ruleUnit: 10, edge: 0.0769, rules: T('Triple zero', '트리플 제로'), launch: (s, w, b) => void rouletteScreen(s, w, b, BT_ROULETTE) },
      { name: T('Craps', '크랩스'), min: 10, unit: 10, ruleUnit: 10, edge: 0.0141, rules: T('2x odds', '2배 오즈'), launch: (s, w, b) => void crapsScreen(s, w, b, BT_CRAPS) },
      { name: T('Big Six wheel', '빅 식스'), min: 1, unit: 1, ruleUnit: 1, edge: 0.111, rules: T('$1 slot: 11.1% and up', '$1 칸 11.1%부터'), launch: (s, w, b) => void bigSixScreen(s, w, b) },
      { name: T('Stadium roulette', '스타디움 룰렛'), min: 3, unit: 3, ruleUnit: 3, edge: 0.0526, rules: T('0/00 · $3 · ~60 spins/hr', '0/00 · $3 · 시간당 ~60스핀'), launch: (s, w, b) => void rouletteScreen(s, w, b, BIG_TOP_STADIUM) },
      { name: T('Deuces Wild $1', '듀스 와일드 $1'), min: 5, unit: 5, ruleUnit: 5, edge: 0.0109, rules: T('25-15-9-4-4-3 · 98.91%', '25-15-9-4-4-3 · 98.91%'), launch: (s, w, b) => void videoPokerScreen(s, w, b, BIG_TOP_DW) },
    ] },
  { id: 'desert_star', part: 3, name: T('Desert Star', '데저트 스타'), area: T('West side · locals', '서쪽 · 현지인 카지노'),
    blurb: T('Pickup trucks, good coffee, the best video poker in town.', '픽업트럭, 좋은 커피, 동네 최고의 비디오 포커.'),
    rooms: [
      { name: T('Blackjack', '블랙잭'), min: 5, unit: 5, ruleUnit: 5, edge: 0.0043, rules: T('3:2 · S17 · 6 decks', '3:2 · S17 · 6덱'), launch: (s, w, b) => void blackjackScreen(s, w, b, DS_BJ) },
      { name: T('Bar video poker', '바 비디오 포커'), min: 1.25, unit: 1.25, ruleUnit: 1.25, edge: 0.0046, rules: T('Jacks or Better 9/6 · 25¢', '잭스 오어 베터 9/6 · 25센트'), launch: (s, w, b) => void videoPokerScreen(s, w, b, DESERT_STAR_JOB) },
      { name: T('Full-pay Deuces Wild', '풀페이 듀스 와일드'), min: 1.25, unit: 1.25, ruleUnit: 1.25, edge: -0.0076, variable: true, rules: T('25-15-9-5-3 · 100.76% with perfect play', '25-15-9-5-3 · 완벽 플레이 100.76%'), launch: (s, w, b) => void videoPokerScreen(s, w, b, DESERT_STAR_DW) },
      { name: T('Video keno', '비디오 키노'), min: 0.25, unit: 0.25, ruleUnit: 1, edge: 0.08, rules: T('About 6–13% · fast', '약 6~13% · 빠름'), launch: (s, w, b) => void kenoScreen(s, w, b, BURRO_VIDEO_KENO) },
    ] },
  { id: 'lucky_burro', part: 3, name: T('Lucky Burro', '러키 버로'), area: T('Boulder Highway · locals', '볼더 하이웨이 · 현지인 카지노'),
    blurb: T('Bingo on the odd hours, live keno, $3 craps.', '홀수 시 빙고, 라이브 키노, $3 크랩스.'),
    rooms: [
      { name: T('Bingo hall', '빙고 홀'), min: 12, unit: 12, ruleUnit: 3, edge: 0, variable: true, rules: T('$12 pack · posted prizes · depends on the crowd', '$12 팩 · 고정 상금 · 손님 수에 달림'), launch: (s, w, b) => void bingoScreen(s, w, b, hallCrowd()) },
      { name: T('Live keno', '라이브 키노'), min: 1, unit: 1, ruleUnit: 1, edge: 0.29, rules: T('25–30% · about 10 games/hr', '25~30% · 시간당 약 10게임'), launch: (s, w, b) => void kenoScreen(s, w, b, BURRO_LIVE_KENO) },
      { name: T('$3 Craps', '$3 크랩스'), min: 3, unit: 3, ruleUnit: 3, edge: 0.0141, rules: T('3-4-5x odds', '3-4-5배 오즈'), launch: (s, w, b) => void crapsScreen(s, w, b, BURRO_CRAPS) },
    ] },
  { id: 'riverbend', part: 3, name: T('Riverbend', '리버벤드'), area: T('Laughlin · 90 miles south', '래플린 · 남쪽 90마일'),
    blurb: T('Water taxis, $5 tables, a slot tournament most afternoons.', '수상 택시, $5 테이블, 오후마다 슬롯 토너먼트.'),
    rooms: [
      { name: T('Blackjack', '블랙잭'), min: 5, unit: 5, ruleUnit: 5, edge: 0.0062, rules: T('3:2 · H17 · 6 decks', '3:2 · H17 · 6덱'), launch: (s, w, b) => void blackjackScreen(s, w, b, RB_BJ) },
      { name: T('Roulette 0/00', '룰렛 0/00'), min: 5, unit: 5, ruleUnit: 5, edge: 0.0526, rules: T('Double zero', '더블 제로'), launch: (s, w, b) => void rouletteScreen(s, w, b, RB_ROULETTE) },
      { name: T('Slot tournament', '슬롯 토너먼트'), min: 20, unit: 20, ruleUnit: 5, edge: 0.375, rules: T('$20 entry · $2,500 prizes for 200 players', '참가비 $20 · 200명에 상금 $2,500'), launch: (s, w, b) => void slotTournamentScreen(s, w, () => b()) },
      { name: T('Lucky Lantern slot', '럭키 랜턴 슬롯'), min: 0.2, unit: 0.2, ruleUnit: 1, edge: 0.1086, rules: T('1¢ · 20 lines', '1센트 · 20라인'), launch: (s, w, b) => void lanternSlotScreen(s, w, b) },
    ] },
  { id: 'paradise', part: 4, name: T('Paradise', '파라다이스'), area: T('Mid-Strip · party resort', '스트립 중앙 · 파티 리조트'),
    blurb: T('A dayclub pool, a pit of blackjack cousins and poker table games.', '데이클럽 풀장, 블랙잭 사촌들과 포커 테이블 게임의 피트.'),
    rooms: [
      { name: T('Poolside blackjack', '풀사이드 블랙잭'), min: 25, unit: 25, ruleUnit: 25, edge: 0.0199, rules: T('6:5 · H17 · continuous shuffler', '6:5 · H17 · 연속 셔플'), launch: (s, w, b) => void blackjackScreen(s, w, b, PARADISE_POOL_BJ) },
      { name: T('Spanish 21', '스패니시 21'), min: 15, unit: 15, ruleUnit: 15, edge: 0.0091, rules: T('No tens · 21 always wins · bonuses', '10 없음 · 21 항상 승리 · 보너스'), launch: (s, w, b) => void blackjackScreen(s, w, b, PARADISE_S21) },
      { name: T('Free Bet blackjack', '프리 벳 블랙잭'), min: 15, unit: 15, ruleUnit: 15, edge: 0.0112, rules: T('Free doubles and splits · dealer 22 pushes', '공짜 더블·스플릿 · 딜러 22 푸시'), launch: (s, w, b) => void blackjackScreen(s, w, b, PARADISE_FREEBET) },
      { name: T('Three Card Poker', '쓰리 카드 포커'), min: 10, unit: 20, ruleUnit: 10, edge: 0.0337, rules: T('Q-6-4 · Pair Plus 1-3-6-30-40', 'Q-6-4 · 페어 플러스 1-3-6-30-40'), launch: (s, w, b) => void threeCardScreen(s, w, b) },
      { name: T('Ultimate Texas Hold’em', '얼티밋 텍사스 홀덤'), min: 10, unit: 20, ruleUnit: 10, edge: 0.0219, rules: T('2.19% of the Ante with perfect play', '완벽한 전략에서 앤티의 2.19%'), launch: (s, w, b) => void uthScreen(s, w, b) },
      { name: T('Pai Gow Poker', '파이고우 포커'), min: 25, unit: 25, ruleUnit: 25, edge: 0.0273, rules: T('5% commission · about 41% pushes', '수수료 5% · 푸시 약 41%'), launch: (s, w, b) => void paiGowScreen(s, w, b) },
    ] },
  { id: 'belle_riviera', part: 4, name: T('Belle Riviera', '벨 리비에라'), area: T('The Strip · since 1959', '스트립 · 1959년부터'),
    blurb: T('Palm-lined drive, blue tiles, thirty poker tables.', '야자수 진입로, 파란 타일, 포커 테이블 서른 개.'),
    rooms: [
      { name: T('Poker room: $1/$2 No-Limit', '포커룸: $1/$2 노리밋'), min: 100, unit: 100, ruleUnit: 2.5, edge: 0, rake: true, rules: T('Rake 10% up to $5 · no flop, no drop', '레이크 10% 최대 $5 · 플랍 없으면 안 뗌'), launch: (s, w, b) => void pokerScreen(s, w, b, { logo: 'BELLE RIVIERA', header: 'BELLE RIVIERA POKER ROOM · $1/$2 NO-LIMIT HOLD’EM · RAKE 10% TO $5' }) },
      { name: T('Blackjack', '블랙잭'), min: 15, unit: 15, ruleUnit: 15, edge: 0.0043, rules: T('3:2 · S17 · 6 decks', '3:2 · S17 · 6덱'), launch: (s, w, b) => void blackjackScreen(s, w, b, BR_BJ) },
    ] },
  { id: 'palazzo_lumen', part: 5, name: T('Palazzo Lumen', '팔라초 루멘'), area: T('The Strip · Asian games', '스트립 · 아시안 게임'),
    blurb: T('White stone, gold glass, the quietest floor on the Strip. Baccarat salon, tiles and dice.', '흰 돌과 금빛 유리, 스트립에서 가장 조용한 플로어. 바카라 살롱, 타일, 주사위.'),
    rooms: [
      { name: T('Mini baccarat', '미니 바카라'), min: 25, unit: 25, ruleUnit: 25, edge: 0.0106, rules: T('8 decks · 5% commission · roads', '8덱 · 5% 커미션 · 로드'), launch: (s, w, b) => void lumenBaccaratScreen(s, w, b, LUMEN_MINI) },
      { name: T('EZ Baccarat', 'EZ 바카라'), min: 25, unit: 25, ruleUnit: 25, edge: 0.0102, rules: T('No commission · Dragon 7 · Panda 8', '수수료 없음 · 드래곤 7 · 판다 8'), launch: (s, w, b) => void lumenBaccaratScreen(s, w, b, LUMEN_EZ) },
      { name: T('Dragon Tiger', '드래곤 타이거'), min: 10, unit: 10, ruleUnit: 10, edge: 0.0373, rules: T('Tie takes half · Tie 11:1', '비기면 절반 · 타이 11:1'), launch: (s, w, b) => void dragonTigerScreen(s, w, b) },
      { name: T('Sic Bo', '시크보'), min: 10, unit: 10, ruleUnit: 10, edge: 0.0278, rules: T('Small/Big 2.78% · triples 180:1', '스몰·빅 2.78% · 트리플 180:1'), launch: (s, w, b) => void sicBoScreen(s, w, b) },
      { name: T('Pai gow tiles', '파이고우 타일'), min: 25, unit: 25, ruleUnit: 25, edge: 0.025, rules: T('32 tiles · bank every other hand', '타일 32개 · 두 판에 한 번 뱅커'), launch: (s, w, b) => void paiGowTilesScreen(s, w, b) },
      { name: T('Lumen Salon: baccarat', '루멘 살롱: 바카라'), min: 100, unit: 100, ruleUnit: 100, edge: 0.0106, rules: T('High limit · squeeze', '하이리밋 · 스퀴즈'), tier: 2, launch: (s, w, b) => void lumenBaccaratScreen(s, w, b, LUMEN_SALON) },
    ] },
];
const JADE_FREE: BacVenue = {
  header: 'THE AURELIAN · JADE PAVILION · BACCARAT $100–$25,000 · 8 DECKS · 5% COMMISSION', title: 'JADE PAVILION', cls: 'bac salon',
  sign: ['JADE PAVILION BACCARAT', '$100 – $25,000', 'BANKER PAYS 1 TO 1 LESS 5% COMMISSION', 'PLAYER PAYS 1 TO 1', 'TIE PAYS 8 TO 1'],
  min: 100, max: 25000, tieMin: 25, buyins: [4000, 6000, 10000], ez: false, squeeze: false, perHour: 60, ratedEdge: 0.012,
};
const BR_BJ: BjVenue = { ...SILVER_LANTERN_BJ, header: 'BELLE RIVIERA · BLACKJACK $15–$2,000 · 6D S17 DAS 3:2', min: 15, max: 2000, buyins: [600, 800, 1000], house: { en: 'Belle Riviera', ko: '벨 리비에라' } };

const UI = {
  title: T('Vegas free mode', '베이거스 자유 모드'), wallet: T('Your wallet', '지갑'), rule: T('Nina’s 40x rule', '니나의 40배 규칙'),
  on: T('on', '켬'), off: T('off', '끔'), needs: T('Needs {n}', '{n} 필요'), min: T('min {m}', '최소 {m}'), edge: T('edge {e}%', '엣지 {e}%'),
  start: T('Every trip starts with $300 of play money. Story missions add more.', '모든 여행은 가상의 돈 $300으로 시작한다. 스토리 미션이 더 보태 준다.'), startNote: T('Go broke and the trip is over: start a new one, but your Players Card tier drops.', '다 잃으면 여행은 끝. 새 여행을 시작할 수 있지만 플레이어스 카드 등급이 내려간다.'),
  reset: T('New trip', '새 여행'), roomsCount: T('{n} · from {m}', '방 {n}개 · {m}부터'), back: T('Back', '뒤로'), broke: T('Your wallet is empty. That is the trip. Story missions add trip money; play earns comps.', '지갑이 비었습니다. 여행은 여기까지. 스토리 미션은 여행 자금을, 플레이는 콤프를 쌓는다.'),
  card: T('Players Card · {t}', '플레이어스 카드 · {t}'),
  cardLine: T('Rated play {theo} · comps to spend {c} · {h} h at the tables · {n} sessions · overall {net}', '레이팅된 플레이 {theo} · 쓸 수 있는 콤프 {c} · 테이블 {h}시간 · 세션 {n} · 전체 결과 {net}'),
  pc: T('Postcards', '엽서'),
  pcHelp: T('Postcards: sit down here once, spend 30 minutes here, and leave a session ahead. All three pay a small prize.', '엽서: 여기서 한 번 앉기, 여기서 30분, 이긴 채로 일어나기. 셋 다 모으면 작은 상금.'),
  pcList: T('Postcards: {a} sit down · {b} 30 minutes here · {c} leave ahead — all three: {m}', '엽서: {a} 앉기 · {b} 여기서 30분 · {c} 이기고 일어나기 — 셋 다: {m}'),
  prize: T('All three postcards from {c}: the host sends {m} in free play.', '{c}의 엽서 세 장 완성: 호스트가 프리 플레이 {m}를 보냈다.'),
  nextTier: T('{t} in {m} theo and {h} h: {p} (machine play counts 40%)', '{t}까지 띠오 {m}, {h}시간: {p} (기계 플레이는 40%만)'), topTier: T('Top tier. The host knows your name.', '최고 등급. 호스트가 이름을 안다.'),
  redeem: T('Redeem {m} comps as free play (must be bet once: you keep about 90%)', '콤프 {m}를 프리 플레이로 (한 번은 걸어야 한다: 약 90%가 남는다)'), needsTier: T('{t} card', '{t} 카드 필요'),
  brokeComps: T('Your wallet is empty, but your card has comps. The Players Club desk can turn them into free play.', '지갑은 비었지만 카드에 콤프가 있다. 플레이어스 클럽 데스크에서 프리 플레이로 바꿀 수 있다.'),
  storyLock: T('Opens when the story reaches Part {p}.', '스토리 {p}부에 닿으면 열린다.'),
  pending: T('Plus {m} saved from story missions', '스토리 미션으로 모은 {m}도 함께'),
  ruleNote: T('Nina’s 40x rule: sit only with 40 times the minimum bet (machines: 40 max bets). Missions add trip money; the Players Card remembers every session.', '니나의 40배 규칙: 최소 베팅의 40배가 있어야 앉는다 (기계는 최대 베팅 40번). 미션은 여행 자금을 더하고, 플레이어스 카드는 모든 세션을 기억한다.'),
  go: T('Fly to Vegas with {m}', '{m} 들고 베이거스로'), club: T('Players Club desk', '플레이어스 클럽 데스크'),
  clubNote: T('Comp balance {c}. Comps buy food, shows and rooms, or turn into free play. They never cover a loss: the pit gives back about a third of what it expects you to lose.', '콤프 잔액 {c}. 콤프로 식사·공연·방을 사거나 프리 플레이로 바꾼다. 콤프는 손실을 메우지 못한다: 피트는 예상 손실의 약 3분의 1만 돌려준다.'),
  newTripNote: T('A new trip starts with {m} plus any mission money. Your card keeps its history, but the tier drops to {t} and unused comps expire.', '새 여행은 {m}과 미션 자금으로 시작한다. 카드 기록은 남지만 등급은 {t}(으)로 내려가고, 안 쓴 콤프는 사라진다.'),
  newTripYes: T('Start a new trip', '새 여행 시작'),
};
const r2 = (n: number) => Math.round(n * 100) / 100;
const f = (x: L, v: Record<string, string | number>) => tr(x).replace(/\{(\w+)\}/g, (_, k) => String(v[k]));

/** 지갑 + 플레이어스 카드. 카드(띠오·콤프·시간)는 "처음부터"를 눌러도 남는다: 카지노는 손님을 잊지 않는다 */
interface FreeSave {
  cash: number; rule40: boolean; started: boolean;
  /** 자유 모드를 시작하기 전에 미션으로 모은 돈 */
  pending?: number;
  card?: Card;
  /** 여행 리허설: 시작 때 지갑, 쌓인 시간·건 돈·기대 손실·결과·들른 카지노 */
  rehearsal?: { brief: number; cash0: number; minutes: number; handle: number; expected: number; result: number; casinos: string[]; games: Record<string, number>; outside?: number };
}
/** theo·minutes: 평생 기록. qTheo·qMin: 등급 자격 (새 여행을 시작하면 한 등급 아래로 내려간다). stamps: 콤프로 산 것 */
interface Card { theo: number; comps: number; minutes: number; sessions: number; net: number; best: number; qTheo: number; qMin: number; stamps: string[]; visits?: Record<string, { s: number; m: number; up: number; prize?: boolean }>;
  /** 실버 랜턴 "한 분기 더"의 최고 비율 */ bestRatio?: number;
  /** 여행 리허설 기록: 브리프 번호, 통과, 시간당 가격 */ trips?: { b: number; ok: boolean; ph: number }[]; }
const NEW_CARD = (): Card => ({ theo: 0, comps: 0, minutes: 0, sessions: 0, net: 0, best: 0, qTheo: 0, qMin: 0, stamps: [] });
function load(): FreeSave { try { const s = JSON.parse(storage.getItem('free') ?? ''); if (typeof s.cash === 'number') { s.card = { ...NEW_CARD(), ...(s.card ?? {}) }; s.rule40 = true; return s; } } catch { /* first time */ } return { cash: 0, rule40: true, started: false, card: NEW_CARD() }; }
function save(s: FreeSave) { storage.setItem('free', JSON.stringify(s)); }
/** 미션 보상: 자유 모드 지갑에 더한다 (아직 시작 전이면 출발 자금에 얹는다) */
/** 트루 엔딩에 보이는 자유 모드 기록 (한 번도 안 했으면 null) */
export function freeRecord(): { tier: string; hours: string; net: string } | null {
  const s = load(); const c = s.card!; if (!c.sessions) return null;
  return { tier: tr(TIERS[tierOf(c)].name), hours: (c.minutes / 60).toFixed(1), net: (c.net >= 0 ? '+' : '−') + money(r2(Math.abs(c.net))) };
}
/** 미션으로 모은 여행 자금 (시작 전이면 출발 자금, 시작 후면 지갑에 들어간 합) */
export function freeSavings() { const s = load(); return (s.pending ?? 0) + (s.started ? s.cash : 0); }
export function addFreeCash(n: number) { const s = load(); if (s.started) s.cash += n; else s.pending = (s.pending ?? 0) + n; save(s); }
/** 플레이어스 카드 등급: 띠오와 시간 둘 다 (실제 클럽도 포인트와 플레이 시간으로 등급을 매긴다). 높을수록 콤프를 더 돌려준다 */
export const TIERS = [
  { theo: 0, min: 0, comp: 1, name: T('Blue', '블루'), perk: T('base comps', '기본 콤프') },
  { theo: 25, min: 60, comp: 1.1, name: T('Silver', '실버'), perk: T('comps +10%', '콤프 +10%') },
  { theo: 150, min: 240, comp: 1.2, name: T('Gold', '골드'), perk: T('high-limit rooms, comps +20%', '하이리밋 방, 콤프 +20%') },
  { theo: 600, min: 720, comp: 1.3, name: T('Platinum', '플래티넘'), perk: T('comps +30%, a host who knows your name', '콤프 +30%, 이름을 아는 호스트') },
];
/** 스토리 7장(콤프)을 마치면 니나가 보증해 실버부터 시작한다 */
export function tierOf(c: { qTheo: number; qMin: number }) { let t = 0; TIERS.forEach((x, i) => { if (c.qTheo >= x.theo && c.qMin >= x.min) t = i; }); if (t < 1 && (loadProgress().missions ?? []).includes('p1c7')) t = 1; return t; }
/** 콤프로 살 수 있는 것: 진짜 카지노처럼 현금이 아니라 식사·공연·방 */
const SHOP: { id: string; cost: number; name: L; line: L }[] = [
  { id: 'buffet', cost: 15, name: T('Buffet', '뷔페'), line: T('Lottie eats crab legs and does the math: that plate cost about fifty dollars of theo.', '로티는 크랩 다리를 먹으며 계산한다: 이 접시는 띠오 약 50달러짜리다.') },
  { id: 'show', cost: 60, name: T('Two show tickets', '공연 표 두 장'), line: T('Front row. Nina pretends she isn’t enjoying it.', '맨 앞줄. 니나는 즐겁지 않은 척한다.') },
  { id: 'suite', cost: 150, name: T('A night in a suite', '스위트 하룻밤'), line: T('The view is the same one Victor offered. This time she earned it, and owes nobody.', '빅터가 내밀던 바로 그 전망. 이번엔 스스로 벌었고, 아무에게도 빚지지 않았다.') },
];
/** 스토리에서 닿은 부: 끝낸 장의 다음 장이 속한 부 */
export function storyPart(): number {
  const done = loadProgress().done; let part = 1;
  CHAPTERS.forEach((ch, i) => { if (i === 0 || done.includes(CHAPTERS[i - 1].id)) part = Math.max(part, ch.part); });
  return part;
}
/** 콤프를 프리 플레이로: 동네 카지노처럼 콤프 달러를 크레딧으로. 레이팅이 정직하니(콤프 < 기대 손실) 돈 복사는 안 된다 */
const REDEEM_MIN = 5;
/** 프리 플레이는 현금이 아니다: 한 번은 걸어야 하고, 좋은 기계에서도 그동안 약 10%를 내준다 */
const FREEPLAY_KEEP = 0.9;
/** 카지노마다 엽서 세 장: 한 번 앉기, 그곳에서 30분, 이겨서 일어나기. 셋 다 모으면 작은 상금 */
const POSTCARD_PRIZE = 50;
let prizeMsg = '';
function postcards(v?: { s: number; m: number; up: number }) { return v ? (v.s > 0 ? 1 : 0) + (v.m >= 30 ? 1 : 0) + (v.up > 0 ? 1 : 0) : 0; }
/** 여행 출발 자금 */
const TRIP_MONEY = 300;

/** 입장 문턱: 40배 규칙이 켜져 있으면 ruleUnit × 40, 꺼져 있으면 한 판 */
export function threshold(r: { unit: number; ruleUnit: number }, rule40: boolean) { return rule40 ? r.ruleUnit * 40 : r.unit; }

/** 6부 운영을 끝냈으면, 자유 모드의 실버 랜턴은 플레이어가 세운 계획대로: 오즈 한도, 비디오 포커 배당표, 모든 방의 가격 명판 */
function lanternRooms(base: Room[]): Room[] {
  if (!(loadProgress().missions ?? []).includes('p6c9')) return base;
  let plan: { crapsOdds?: string; vp?: string; priceTags?: boolean } | null = null;
  try { plan = JSON.parse(storage.getItem('lantern_plan') ?? 'null'); } catch { plan = null; }
  if (!plan) return base;
  base = [...base, { name: T('Manager’s office: run another quarter', '사무실: 한 분기 더 운영'), min: 0, unit: 0, ruleUnit: 0, edge: 0, variable: true, rules: T('Your plan, thirteen new weeks, new offers', '내 계획, 새 13주, 새 제안'), launch: (s2, _w, b) => lanternQuarter(s2, b) }];
  const plate = (r: Room): Room => (plan!.priceTags ? { ...r, rules: { en: `${r.rules.en} · price plate: ${(r.edge * 100).toFixed(2)}%`, ko: `${r.rules.ko} · 가격 명판: ${(r.edge * 100).toFixed(2)}%` } } : r);
  return base.map(r => {
    if (r.name.en === 'Craps' && plan!.crapsOdds === '10x') return plate({ ...r, edge: 0.0141, rules: T('10x odds · your plan', '10배 오즈 · 내 계획'), launch: (s2, w, b) => void crapsScreen(s2, w, b, { ...GOLDEN_SPUR_CRAPS, svg: SILVER_LANTERN_CRAPS.svg, header: 'SILVER LANTERN · CRAPS $5 · 10x ODDS (LOTTIE’S PLAN)', min: 5 }) });
    if (r.name.en === 'Bar video poker' && plan!.vp === '8/5') return plate({ ...r, edge: 0.027, rules: T('Jacks or Better 8/5 · 25¢ · your plan', '잭스 오어 베터 8/5 · 25센트 · 내 계획'), launch: (s2, w, b) => void videoPokerScreen(s2, w, b, { ...SILVER_LANTERN_VP, paytable: AURELIAN_VP.paytable, edge: 0.027, header: 'SILVER LANTERN BAR · JACKS OR BETTER 8/5 · 25¢' }) });
    return plate(r);
  });
}
/** 여행 리허설: 돌아가며 나오는 브리프. 예산을 따로 떼어 두고, 그 돈을 다 잃으면 실패. 통과하면 콤프와 기록 */
interface Brief { name: L; text: L; budget: number; hours: number; price: number; casinos?: string[]; minTable?: number; game?: { name: string; hours: number; label: L }; reward: 'buffet' | 'show' | 'suite' }
const BRIEFS: Brief[] = [
  { name: T('Downtown weekend', '다운타운 주말'), text: T('Fremont Street only. $300 set aside, two hours, an average price under 1.5%.', '프리몬트 스트리트만. 따로 뗀 $300, 두 시간, 평균 가격 1.5% 미만.'), budget: 300, hours: 2, price: 0.015, casinos: ['silver_lantern', 'golden_spur', 'copper_corner'], reward: 'buffet' },
  { name: T('A night on the Strip', '스트립의 밤'), text: T('Strip casinos only, tables only, $15 minimum or more (machines and the poker room do not count). $600 set aside, two hours, an average price under 2%.', '스트립 카지노만, 테이블만, 최소 $15 이상 (기계와 포커룸은 안 셈). 따로 뗀 $600, 두 시간, 평균 가격 2% 미만.'), budget: 600, hours: 2, price: 0.02, casinos: ['aurelian', 'paradise', 'belle_riviera', 'palazzo_lumen', 'big_top'], minTable: 15, reward: 'show' },
  { name: T('The dice trip', '주사위 여행'), text: T('Any two casinos, at least an hour of craps, $400 set aside, two and a half hours in all, average price under 1%.', '아무 카지노 두 곳, 크랩스 최소 한 시간, 따로 뗀 $400, 모두 두 시간 반, 평균 가격 1% 미만.'), budget: 400, hours: 2.5, price: 0.01, game: { name: 'raps', hours: 1, label: T('craps', '크랩스') }, reward: 'suite' },
  { name: T('Locals’ day', '현지인의 하루'), text: T('Desert Star, Lucky Burro and Riverbend only. $200 set aside, two and a half hours, average price under 3%. Bingo and keno count toward the time, but keno’s 25–30% will sink the average.', '데저트 스타, 러키 버로, 리버벤드만. 따로 뗀 $200, 두 시간 반, 평균 가격 3% 미만. 빙고와 키노도 시간에는 들어가지만, 키노의 25~30%는 평균을 무너뜨린다.'), budget: 200, hours: 2.5, price: 0.03, casinos: ['desert_star', 'lucky_burro', 'riverbend'], reward: 'buffet' },
];
/** 브리프 밖: 다른 카지노, 최소 베팅이 낮은 방, (테이블만인 브리프의) 기계 */
function outsideBrief(B: Brief, casino: string, r: Room): boolean {
  if (B.casinos && !B.casinos.includes(casino)) return true;
  if (B.minTable && (r.min < B.minTable || /slot|poker|keno|bingo|video/i.test(r.name.en))) return true;
  return false;
}
function rehearsalPanel(stage: HTMLElement, st: FreeSave, redraw: () => void): HTMLElement {
  const box = el('div', 'rehearsal');
  const R = st.rehearsal; const card = st.card!;
  const trips = card.trips ?? []; const bestPh = trips.filter(t => t.ok).reduce((a, t) => Math.min(a, t.ph), Infinity);
  if (!R) {
    const bi = trips.filter(t => t.ok).length % BRIEFS.length; const B = BRIEFS[bi]; // 통과해야 다음 브리프로: 실패한 여행은 다시 해 볼 수 있다
    box.append(el('b', '', f(T('Trip rehearsal: {n}', '여행 리허설: {n}'), { n: tr(B.name) })), el('span', '', tr(B.text) + ' ' + f(T('Pass: {c} on the house.', '통과: {c} 무료.'), { c: tr(SHOP.find(x => x.id === B.reward)!.name) }) + (bestPh < Infinity ? ' ' + f(T('Your cheapest passed trip: {p}/hour.', '가장 싸게 통과한 여행: 시간당 {p}.'), { p: money(r2(bestPh)) }) : '')));
    const b = el('button', 'btn small gold', tr(T('Start', '시작'))); b.disabled = st.cash < B.budget; b.title = b.disabled ? f(T('Needs {m} in the wallet', '지갑에 {m} 필요'), { m: money(B.budget) }) : '';
    b.onclick = () => { st.rehearsal = { brief: bi, cash0: st.cash, minutes: 0, handle: 0, expected: 0, result: 0, casinos: [], games: {} }; save(st); redraw(); }; box.append(b);
    return box;
  }
  const B = BRIEFS[R.brief] ?? BRIEFS[0];
  const price = R.handle ? R.expected / R.handle : 0;
  const gameH = B.game ? Object.entries(R.games).filter(([k]) => k.includes(B.game!.name)).reduce((a, [, m]) => a + m, 0) / 60 : 0;
  const broke = st.cash - Math.max(0, R.cash0 - B.budget) < 1; // 따로 뗀 예산을 다 썼다
  const ok = { c: B.casinos ? R.casinos.length >= 1 : R.casinos.length >= 2, h: R.minutes / 60 >= B.hours, p: R.handle > 0 && price < B.price, g: !B.game || gameH >= B.game.hours, m: !broke };
  const mark = (x: boolean) => (x ? '✓' : '○');
  box.append(el('b', '', f(T('Rehearsal: {n}', '리허설: {n}'), { n: tr(B.name) })),
    el('span', '', [f(T('{a} hours {h}/{H}', '{a} 시간 {h}/{H}'), { a: mark(ok.h), h: (R.minutes / 60).toFixed(1), H: B.hours }), f(T('{a} price {p}% (under {P}%)', '{a} 가격 {p}% ({P}% 미만)'), { a: mark(ok.p), p: (price * 100).toFixed(2), P: (B.price * 100).toFixed(1) }),
      B.game ? f(T('{a} {g} {x}/{X} h', '{a} {g} {x}/{X}시간'), { a: mark(ok.g), g: tr(B.game.label), x: gameH.toFixed(1), X: B.game.hours }) : '', f(T('{a} casinos {c}', '{a} 카지노 {c}'), { a: mark(ok.c), c: R.casinos.length }),
      f(T('{a} budget left {b}', '{a} 남은 예산 {b}'), { a: mark(ok.m), b: money(r2(Math.max(0, st.cash - (R.cash0 - B.budget)))) }), R.outside ? f(T('({m} min outside the brief did not count)', '(브리프 밖 {m}분은 안 셈)'), { m: Math.round(R.outside) }) : ''].filter(Boolean).join(' · ')));
  if (broke) box.append(el('div', 'freenote broke', tr(T('The money you set aside is gone. The napkin says the trip is over: end it here. The rest of your wallet stays in the safe.', '따로 뗀 돈이 다 떨어졌다. 냅킨은 여행이 끝났다고 한다: 여기서 끝내자. 나머지 지갑은 금고에 있다.'))));
  const end = el('button', 'btn small gold', tr(T('End the trip', '여행 끝내기')));
  end.onclick = () => {
    const pass = ok.c && ok.h && ok.p && ok.g && ok.m;
    const m = el('div', 'modal'); const p = el('div', 'panel receipt');
    const L2 = (a: L, v: string) => { const d = el('div', 'rline'); d.append(el('span', '', tr(a)), el('b', '', v)); p.append(d); };
    const ph = R.minutes ? R.expected / (R.minutes / 60) : 0;
    p.append(el('h3', '', f(T('Trip receipt · {n}', '여행 영수증 · {n}'), { n: tr(B.name) })));
    L2(T('Casinos', '카지노'), String(R.casinos.length)); L2(T('Hours played', '플레이 시간'), (R.minutes / 60).toFixed(1));
    L2(T('Money bet', '건 돈'), money(r2(R.handle))); L2(T('Expected loss (the price)', '기대 손실 (가격)'), '−' + money(r2(R.expected)));
    L2(T('Average price', '평균 가격'), (price * 100).toFixed(2) + '%'); L2(T('Price per hour', '시간당 가격'), money(r2(ph)));
    L2(T('What actually happened', '실제 결과'), (R.result >= 0 ? '+' : '−') + money(r2(Math.abs(R.result))));
    L2(T('Luck', '운'), (R.result + R.expected >= 0 ? '+' : '−') + money(r2(Math.abs(R.result + R.expected))));
    p.append(el('p', pass ? 'reward' : 'freenote', pass ? f(T('Rehearsal passed: {c} on the house. You know what this trip costs before you take it.', '리허설 통과: {c} 무료. 떠나기 전에 이 여행의 가격을 안다.'), { c: tr(SHOP.find(x => x.id === B.reward)!.name) }) : tr(broke ? T('The budget you set aside ran out. In real life that is the moment to go to dinner.', '따로 뗀 예산이 다 떨어졌다. 실제라면 저녁 먹으러 갈 때다.') : T('Not quite the trip in the brief. The receipt shows where the money went.', '브리프의 여행은 아니었다. 영수증이 돈이 어디로 갔는지 보여 준다.'))));
    if (pass) { card.stamps.push(B.reward); if (!card.stamps.includes('rehearsal')) card.stamps.push('rehearsal'); }
    (card.trips ??= []).push({ b: R.brief, ok: pass, ph: r2(ph) });
    st.rehearsal = undefined; save(st);
    p.append(button(tr(T('Close', '닫기')), 'gold', () => { m.remove(); redraw(); })); m.append(p); stage.querySelector('.screen')?.append(m);
  };
  box.append(end);
  return box;
}
/** 실버 랜턴 한 분기 더: 내 계획에서 출발, 새 제안 두 개(무작위), 결과는 카드에 최고 비율로 남는다 */
function lanternQuarter(stage: HTMLElement, back: () => void) {
  let plan: Partial<MgmtState> | null = null;
  try { plan = JSON.parse(storage.getItem('lantern_plan') ?? 'null'); } catch { plan = null; }
  const start: MgmtState = { ...LOTTIE_PLAN, oneOff: 0, renovation: false, ...(plan ?? {}) } as MgmtState;
  const OFFERS = [
    { title: T('A slot vendor', '슬롯 업체'), text: T('“Twenty new penny machines on lease, ten percent hold. The players love the lights.”', '“새 페니 기계 스무 대 리스, 보유율 10퍼센트. 손님들이 불빛을 좋아해요.”'), options: [{ label: T('No thanks', '사양'), change: {} }, { label: T('Take them, and post the hold', '받고 보유율을 붙인다'), change: { slotHold: 0.1 as MgmtState['slotHold'] } }] },
    { title: T('Mrs. Albright’s bridge club', '앨브라이트 부인의 브리지 클럽'), text: T('“Forty of us, Tuesday mornings. Could the lesson be about video poker this time?”', '“우리 마흔 명, 화요일 아침. 이번 레슨은 비디오 포커로 해 줄래요?”'), options: [{ label: T('Yes: keep the free lessons', '좋아요: 무료 레슨 유지'), change: { promo: 'lessons' as MgmtState['promo'] } }, { label: T('Sell them free play instead', '대신 프리 플레이를 판다'), change: { promo: 'freeplay' as MgmtState['promo'] } }] },
    { title: T('A billboard on I-15', 'I-15 고속도로 광고판'), text: T('“Fifteen thousand a month. Ten thousand cars a day see it.”', '“월 1만 5천. 하루 차 1만 대가 봐요.”'), options: [{ label: T('Keep the budget', '예산 유지'), change: {} }, { label: T('Buy it', '산다'), change: { marketing: (start.marketing ?? 20000) + 15000 } }] },
    { title: T('The night supervisor', '야간 감독자'), text: T('“Nights are quiet now. You could cut my shift and save six and a half a month.”', '“요즘 밤은 조용해요. 제 근무를 줄이면 한 달에 6,500 아껴요.”'), options: [{ label: T('Keep the shift', '근무 유지'), change: {} }, { label: T('Cut it', '줄인다'), change: { nightSupervisor: false } }] },
  ];
  const pick = OFFERS.sort(() => Math.random() - 0.5).slice(0, 2);
  mgmtScreen(stage, {
    title: T('One More Quarter', '한 분기 더'), brief: T('The Silver Lantern on your own plan, thirteen new weeks. Two offers will come in. No mission, no story: just the ledger.', '내 계획으로 실버 랜턴 새 13주. 제안 두 개가 들어온다. 미션도 이야기도 없이, 장부만.'),
    weeks: 13, start, withFine: false, paidUp: true, locked: ['priceTags'], target: 1.25, hideExpected: true,
    events: pick.map((e, k) => ({ week: 4 + k * 5, ...e })),
    status: () => tr(T('Sandbox: aim for 1.25 or better with no compliance findings.', '연습: 비율 1.25 이상, 준법 지적 없음.')),
    onRun: q => {
      const st = load(); const c = st.card!; const best = c.bestRatio ?? 0;
      if (q.dscr > best) { c.bestRatio = Math.round(q.dscr * 100) / 100; save(st); }
      const m = el('div', 'modal'); const p = el('div', 'panel');
      p.append(el('h3', '', f(T('Ratio {d}', '비율 {d}'), { d: q.dscr.toFixed(2) })), el('p', '', tr(q.findings.length ? T('A compliance finding. Nina would like a word.', '준법 지적. 니나가 할 말이 있다.') : q.dscr >= 1.25 ? T('Green ledger. Your best quarter is on your Players Card.', '초록 장부. 최고 분기는 플레이어스 카드에 남는다.') : T('Under the covenant. Try a different plan.', '약정 아래. 다른 계획을 해 보자.'))));
      p.append(button(tr(T('Back to the floor', '플로어로')), 'gold', () => { m.remove(); back(); })); m.append(p); stage.querySelector('.screen')?.append(m);
    },
    onExit: back,
  });
}
let atTable: ((close: boolean) => void) | null = null;
if (typeof window !== 'undefined') { window.addEventListener('pagehide', () => atTable?.(true)); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') atTable?.(false); }); } // 숨김(알트탭·잠금)은 지갑만 저장, 세션은 닫을 때만 기록
export function freeMode(stage: HTMLElement, onBack: () => void, casinoId?: string) {
  const st = load();
  if (!st.started) { startScreen(stage, st, onBack); return; }
  stage.innerHTML = '';
  const s = el('div', 'screen menuscreen free'); stage.append(s);
  const head = el('div', 'freehead');
  head.append(el('h2', '', tr(UI.title)));
  const w = el('div', 'freewallet'); w.append(el('span', '', tr(UI.wallet)), el('b', '', money(Math.round(st.cash * 100) / 100))); head.append(w);
  s.append(head);
  s.append(el('div', 'freenote', tr(UI.ruleNote)));
  const card = st.card!; const tier = tierOf(card); const nextT = TIERS[tier + 1];
  const pc = el('div', 'playercard tier' + tier);
  pc.append(el('b', '', f(UI.card, { t: tr(TIERS[tier].name) })),
    el('span', '', f(UI.cardLine, { theo: money(r2(card.theo)), c: money(r2(card.comps)), h: (card.minutes / 60).toFixed(1), n: card.sessions, net: (card.net >= 0 ? '+' : '−') + money(r2(Math.abs(card.net))) })),
    el('span', 'next', nextT ? f(UI.nextTier, { t: tr(nextT.name), m: money(r2(Math.max(0, nextT.theo - card.qTheo))), h: Math.max(0, (nextT.min - card.qMin) / 60).toFixed(1), p: tr(nextT.perk) }) : tr(UI.topTier)));
  const club = el('button', 'btn small gold', tr(UI.club)); club.onclick = () => clubDesk(stage, st, () => freeMode(stage, onBack, casinoId)); pc.append(club);
  { const br = card.bestRatio;
    const names = card.stamps.map(id => id === 'rehearsal' ? tr(T('Trip rehearsal passed', '여행 리허설 통과')) : tr(SHOP.find(x => x.id === id)?.name ?? T(id, id)));
    if (br) names.push(f(T('Best Lantern quarter {d}', '실버 랜턴 최고 분기 {d}'), { d: br.toFixed(2) }));
    if (names.length) pc.append(el('span', 'stamps', names.join(' · '))); }
  s.append(pc);
  s.append(rehearsalPanel(stage, st, () => freeMode(stage, onBack, casinoId)));
  if (st.cash < 0.2) s.append(el('div', 'freenote broke', tr(card.comps >= REDEEM_MIN ? UI.brokeComps : UI.broke)));
  const grid = el('div', 'casinogrid'); s.append(grid);
  const openCasino = CASINOS.find(c => c.id === casinoId);
  if (!openCasino) {
    // 1단계: 카지노 8곳 타일. 각 타일에 가장 싼 방 문턱을 보여 준다
    const part = storyPart();
    for (const c of CASINOS) {
      const tile = el('button', 'casino tile') as HTMLButtonElement;
      if (c.part > part) {
        tile.classList.add('locked', 'story');
        tile.append(el('div', 'area', tr(c.area)), el('h3', '', '?  ?  ?'), el('div', 'blurb', f(UI.storyLock, { p: c.part })));
        tile.disabled = true; grid.append(tile); continue;
      }
      const cheapest = Math.min(...c.rooms.map(r => threshold(r, st.rule40)));
      const pcN = postcards(st.card!.visits?.[c.id]);
      tile.append(el('div', 'area', tr(c.area)), el('h3', '', tr(c.name)), el('div', 'blurb', tr(c.blurb)),
        el('div', 'rooms', f(UI.roomsCount, { n: lang === 'ko' ? c.rooms.length : c.rooms.length === 1 ? '1 room' : `${c.rooms.length} rooms`, m: money(cheapest) })),
        el('div', 'postcards', `${tr(UI.pc)} ${'✉'.repeat(pcN)}${'·'.repeat(3 - pcN)}${pcN === 3 ? ' ✓' : ''}`));
      tile.title = tr(UI.pcHelp);
      if (st.cash < cheapest) tile.classList.add('locked');
      { const RBt = st.rehearsal ? BRIEFS[st.rehearsal.brief] ?? BRIEFS[0] : null; if (RBt?.casinos && !RBt.casinos.includes(c.id)) tile.append(el('div', 'outside', tr(T('Outside the rehearsal brief', '리허설 브리프 밖')))); }
      tile.onclick = () => { sfx('ui_click'); freeMode(stage, onBack, c.id); };
      grid.append(tile);
    }
  } else {
    grid.classList.add('open');
    const card = el('div', 'casino');
    const vv = st.card!.visits?.[openCasino.id];
    card.append(el('div', 'area', tr(openCasino.area)), el('h3', '', tr(openCasino.name)), el('div', 'blurb', tr(openCasino.blurb)),
      el('div', 'postcards wide', f(UI.pcList, { a: vv?.s ? '✉' : '·', b: (vv?.m ?? 0) >= 30 ? '✉' : '·', c: vv?.up ? '✉' : '·', m: money(POSTCARD_PRIZE) })));
    const rooms = el('div', 'roomgrid'); card.append(rooms);
    for (const r of openCasino.id === 'silver_lantern' ? lanternRooms(openCasino.rooms) : openCasino.rooms) {
      const need = threshold(r, st.rule40);
      const tierOk = (r.tier ?? 0) <= tier; const partOk = (r.part ?? 0) <= storyPart();
      const RBr = st.rehearsal ? BRIEFS[st.rehearsal.brief] ?? BRIEFS[0] : null;
      const avail = st.rehearsal && RBr ? st.cash - Math.max(0, st.rehearsal.cash0 - RBr.budget) : st.cash;
      const ok = avail >= need && tierOk && partOk;
      const b = el('button', 'room' + (ok ? '' : ' locked')) as HTMLButtonElement;
      b.append(el('span', 'rn', tr(r.name)), el('span', 'rr', r.rake || r.variable ? `${tr(r.rules)} · ${f(UI.min, { m: money(r.min) })}` : `${tr(r.rules)} · ${f(UI.min, { m: money(r.min) })} · ${f(UI.edge, { e: (r.edge * 100).toFixed(2) })}`));
      if (!partOk) b.append(el('span', 'need', f(UI.storyLock, { p: r.part! })));
      else if (!tierOk) b.append(el('span', 'need', f(UI.needsTier, { t: tr(TIERS[r.tier!].name) })));
      else if (!ok) b.append(el('span', 'need', f(UI.needs, { n: money(need) })));
      if (RBr && (outsideBrief(RBr, openCasino.id, r) || r.rake)) b.append(el('span', 'need', tr(T('outside the brief: will not count', '브리프 밖: 세지 않음'))));
      b.disabled = !ok;
      b.onclick = () => {
        sfx('ui_click');
        // 리허설 중에는 따로 뗀 예산만 들고 앉는다: 나머지는 금고에 (예산이 다 떨어지면 그 자리에서 끝)
        const RB = st.rehearsal ? BRIEFS[st.rehearsal.brief] ?? BRIEFS[0] : null;
        const aside = st.rehearsal && RB ? Math.min(st.cash, Math.max(0, st.rehearsal.cash0 - RB.budget)) : 0;
        const wallet = { cash: st.cash - aside };
        // 테이블에서 앱을 닫으면: 지갑 + 레일의 칩을 저장한다 (판에 걸려 있던 칩은 잃은 것으로). 닫았다 열어서 손실을 지울 수 없다
        liveRail.get = null; const t0 = Date.now(), cash0 = st.cash;
        atTable = close => {
          const now = Math.round((wallet.cash + aside + (liveRail.get?.() ?? 0)) * 100) / 100;
          // 숨겨졌을 뿐이면(알트탭·화면 잠금) 지갑만 저장한다: 테이블은 그대로, 세션은 아직 열려 있다
          if (!close) { st.cash = now; save(st); return; }
          // 앱을 닫으면 세션을 카드에 남긴다: 결과만 (시간은 레이팅 슬립이 없으니 0, 띠오·콤프도 0). 빈 창으로 시간을 채울 수 없게
          if (sessionSink.fn && Date.now() - t0 > 60000) { sessionSink.fn({ theo: 0, comp: 0, minutes: 0, result: now - cash0, handle: 0 }); }
          sessionSink.fn = null; st.cash = now; save(st); atTable = null;
        };
        sessionSink.fn = log => { const c = st.card!;
          if (st.rehearsal) { const R = st.rehearsal; const B = BRIEFS[R.brief] ?? BRIEFS[0]; R.games ??= {};
            // 브리프 밖(다른 카지노, 낮은 최소 베팅)은 시간·가격에 세지 않는다. 돈은 그대로 지갑에서 나간다
            if (outsideBrief(B, openCasino.id, r) || r.rake) R.outside = (R.outside ?? 0) + log.minutes; // 포커룸은 레이크만 기록되니 가격에서 뺀다
            else { R.minutes += log.minutes; R.handle += log.handle; R.expected += log.expected ?? log.theo; R.result += log.result; R.games[r.name.en.toLowerCase()] = (R.games[r.name.en.toLowerCase()] ?? 0) + log.minutes; if (log.minutes >= 5 && !R.casinos.includes(openCasino.id)) R.casinos.push(openCasino.id); } } if (log.minutes < 5) { c.comps += Math.max(0, log.comp); c.net += log.result; return; } // 5분도 안 앉은 건 세션·엽서로 세지 않는다
          const v = ((c.visits ??= {})[openCasino.id] ??= { s: 0, m: 0, up: 0 }); v.s++; v.m += log.minutes; if (log.result > 0) v.up++;
          if (!v.prize && postcards(v) === 3) { v.prize = true; prizeMsg = f(UI.prize, { c: tr(openCasino.name), m: money(POSTCARD_PRIZE) }); } const th = Math.max(0, log.theo); c.theo += th; c.qTheo += log.machine ? th * 0.4 : th; /* 기계 띠오는 등급 자격에 40%만: 빠른 스핀으로 등급을 사지 못하게 */ c.comps += Math.max(0, log.comp) * TIERS[tierOf(c)].comp; c.minutes += log.minutes; c.qMin += log.minutes; c.sessions++; c.net += log.result; c.best = Math.max(c.best, log.result); };
        r.launch(stage, wallet, () => { sessionSink.fn = null; atTable = null; liveRail.get = null; st.cash = Math.round((wallet.cash + aside + (prizeMsg ? POSTCARD_PRIZE : 0)) * 100) / 100; if (prizeMsg && st.rehearsal) st.rehearsal.cash0 += POSTCARD_PRIZE; /* 엽서 상금은 금고로: 여행 예산은 그대로 */ save(st); const pm = prizeMsg; prizeMsg = ''; freeMode(stage, onBack, openCasino.id); if (pm) { const n = el('div', 'reward prize', pm); stage.querySelector('.screen')?.prepend(n); sfx('mission_pass'); } });
      };
      rooms.append(b);
    }
    grid.append(card);
  }
  const row = el('div', 'row');
  const reset = el('button', 'btn small', tr(UI.reset)); reset.onclick = () => newTripConfirm(stage, st, () => freeMode(stage, onBack), () => freeMode(stage, onBack, casinoId));
  const back = el('button', 'btn', tr(UI.back)); back.onclick = () => (openCasino ? freeMode(stage, onBack) : onBack());
  row.append(reset, back); s.append(row);
  void lang;
}

function startScreen(stage: HTMLElement, st: FreeSave, onBack: () => void) {
  stage.innerHTML = '';
  const s = el('div', 'screen menuscreen'); stage.append(s);
  s.append(el('h2', '', tr(UI.title)), el('p', 'freenote', tr(UI.start)), el('p', 'freenote', tr(UI.startNote)));
  if (st.pending) s.append(el('div', 'reward', f(UI.pending, { m: money(st.pending) })));
  const row = el('div', 'row');
  const total = TRIP_MONEY + (st.pending ?? 0);
  const b = el('button', 'btn gold big', f(UI.go, { m: money(total) }));
  b.onclick = () => { st.cash = total; st.pending = 0; st.started = true; save(st); sfx('bill_count'); freeMode(stage, onBack); };
  row.append(b);
  s.append(row);
  const back = el('button', 'btn', tr(UI.back)); back.onclick = onBack; s.append(back);
}

/** 새 여행: 지갑을 비우고 $300(+미션 자금)으로 다시. 카드 등급은 한 단계 내려가고, 쌓인 콤프는 사라진다 */
function newTripConfirm(stage: HTMLElement, st: FreeSave, onNew: () => void, onCancel: () => void) {
  const card = st.card!; const tier = tierOf(card);
  const m = el('div', 'modal'); const p = el('div', 'panel');
  p.append(el('h3', '', tr(UI.reset)), el('p', '', f(UI.newTripNote, { m: money(TRIP_MONEY), t: tr(TIERS[Math.max(0, tier - 1)].name) })));
  const row = el('div', 'row');
  const yes = el('button', 'btn red', tr(UI.newTripYes)); yes.onclick = () => {
    const down = TIERS[Math.max(0, tier - 1)];
    card.qTheo = Math.min(card.qTheo, down.theo); card.qMin = Math.min(card.qMin, down.min); card.comps = 0;
    save({ cash: 0, rule40: true, started: false, card, pending: st.pending }); m.remove(); onNew();
  };
  const no = el('button', 'btn gold', tr(UI.back)); no.onclick = () => { m.remove(); onCancel(); };
  row.append(no, yes); p.append(row); m.append(p); stage.querySelector('.screen')?.append(m);
}
/** 플레이어스 클럽 데스크: 콤프로 식사·공연·방, 또는 프리 플레이 */
function clubDesk(stage: HTMLElement, st: FreeSave, back: () => void) {
  const card = st.card!;
  const m = el('div', 'modal'); const p = el('div', 'panel club');
  p.append(el('h3', '', tr(UI.club)), el('p', '', f(UI.clubNote, { c: money(r2(card.comps)) })));
  const say = el('p', 'reward'); say.style.minHeight = '1.4em';
  const list = el('div', 'row wrap');
  for (const it of SHOP) {
    const b = el('button', 'btn' + (card.comps >= it.cost ? ' gold' : ''), `${tr(it.name)} · ${money(it.cost)}`) as HTMLButtonElement;
    b.disabled = card.comps < it.cost;
    b.onclick = () => { card.comps -= it.cost; card.stamps.push(it.id); save(st); sfx('coin_shower'); m.remove(); clubDesk(stage, st, back); const nm = stage.querySelector('.panel.club .reward'); if (nm) nm.textContent = tr(it.line); };
    list.append(b);
  }
  const fp = el('button', 'btn', f(UI.redeem, { m: money(Math.floor(card.comps)) })) as HTMLButtonElement;
  fp.disabled = card.comps < REDEEM_MIN || !!st.rehearsal; if (st.rehearsal) fp.title = tr(T('Not during a trip rehearsal: the budget is the budget.', '여행 리허설 중엔 안 된다: 예산은 예산이다.'));
  fp.onclick = () => { const n = Math.floor(card.comps); card.comps -= n; st.cash += Math.round(n * FREEPLAY_KEEP * 100) / 100; save(st); sfx('coin_shower'); m.remove(); back(); };
  list.append(fp);
  const close = el('button', 'btn', tr(UI.back)); close.onclick = () => { m.remove(); back(); };
  p.append(list, say, close); m.append(p); stage.querySelector('.screen')?.append(m);
}

/** 빙고 홀의 손님 수: 그 시간대(실제 시각 기준 1시간)에는 고정. 다시 들어간다고 바뀌지 않는다. 적은 세션이 상금 몫이 크다는 건 진짜 빙고꾼의 지식 */
function hallCrowd() { const h = Math.floor(Date.now() / 3600000); const x = Math.sin(h * 12.9898) * 43758.5453; return 60 + Math.floor((x - Math.floor(x)) * 140); }
/** 토요일 오픈: 자유 모드의 블랙잭 토너먼트. 참가비는 지갑에서, 상금은 지갑으로. 레이팅 없음 */
const RIVAL_NAMES = ['Dr. Haas', 'Kyle', 'Kevin', 'June', 'Tyler', 'Rosa', 'Marty', 'Bea', 'Gus', 'Ines', 'Walt', 'Pearl'];
function saturdayOpen(stage: HTMLElement, wallet: { cash: number }, back: () => void) {
  if (wallet.cash < 50) { back(); return; }
  wallet.cash -= 50;
  const styles = ['careful', 'steady', 'steady', 'bold', 'bold'] as const;
  const names = [...RIVAL_NAMES].sort(() => Math.random() - 0.5).slice(0, 5);
  tourneyScreen(stage, {
    rules: QUALIFIER, title: tr(T('The Aurelian · Saturday Open', '아우렐리안 · 토요일 오픈')),
    sign: ['SATURDAY OPEN · $50 ENTRY', 'START 1,000 · BET 25–500 · 15 HANDS', '1ST $160 · 2ND $80 · HOUSE FEE $10 A SEAT', 'ALL-IN ALLOWED ON THE LAST HAND · TIES: HIGH CARD AT SEATING'],
    rivals: names.map((n, i) => ({ name: n, style: styles[i] })), humanSeat: Math.floor(Math.random() * 6),
    goal: T('Finish first or second to cash.', '1등이나 2등이면 상금.'),
    onLeave: back,
    onEnd: rank => { const prize = rank === 1 ? 160 : rank === 2 ? 80 : 0; wallet.cash += prize; if (prize) sfx('coin_shower'); back(); },
  });
}
