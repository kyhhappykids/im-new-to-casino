// 블랙잭 레슨 4개 (1부). 전략 문제는 엔진이 만든다: 실버 랜턴 규칙(6덱 S17 DAS 3:2)의 기본 전략과 기대값.
import { Card, makeCard } from '../core/cards';
import { Action, actionEvs, buildStrategy, DecisionContext, handTotal, LANTERN_RULES, StrategyTables } from '../games/blackjack';
import { basicStrategyDecider } from '../games/blackjackDecider';
import { Lesson, Question, Text } from './types';

const T = (en: string, ko: string): Text => ({ en, ko });
const Q = (q: Text, choices: Text[], answer: number, why: Text): Question => ({ q, choices, answer, why });

let S: StrategyTables | null = null;
let pick: ((c: DecisionContext) => Action) | null = null;
function engine() { if (!S) { S = buildStrategy(LANTERN_RULES); pick = basicStrategyDecider(LANTERN_RULES); } return { S: S!, pick: pick! }; }

const ACT: Record<Action, Text> = {
  hit: T('Hit', '히트'), stand: T('Stand', '스탠드'), double: T('Double', '더블'), split: T('Split', '스플릿'), surrender: T('Surrender', '서렌더'),
};
const RANK_EN = ['', '', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const UP = (v: number) => (v === 11 ? 'A' : String(v));
const suit = (r: () => number) => Math.floor(r() * 4);
const card = (rank: number, r: () => number): Card => makeCard(rank, suit(r));
const tenRank = (r: () => number) => 10 + Math.floor(r() * 4); // 10, J, Q, K

/** 두 장짜리 손과 업카드로 문제 하나를 만든다 */
function strategyQuestion(cards: Card[], upV: number, r: () => number): Question {
  const { S, pick } = engine();
  const up = upV === 11 ? card(14, r) : upV === 10 ? card(tenRank(r), r) : card(upV, r);
  const isPair = handTotal([cards[0]]).total === handTotal([cards[1]]).total;
  const ctx: DecisionContext = { cards, up, canDouble: true, canSplit: isPair, canSurrender: false };
  const best = pick(ctx);
  const acts: Action[] = isPair ? ['hit', 'stand', 'double', 'split'] : ['hit', 'stand', 'double'];
  const ev = actionEvs(S, ctx);
  const { total, soft } = handTotal(cards);
  const handEn = cards.map(c => RANK_EN[(c % 13) + 2]).join('-');
  const label = isPair ? T(`a pair (${handEn})`, `페어 (${handEn})`) : soft ? T(`soft ${total} (${handEn})`, `소프트 ${total} (${handEn})`) : T(`hard ${total} (${handEn})`, `하드 ${total} (${handEn})`);
  const evLine = (lang: 'en' | 'ko') => acts.filter(a => ev[a] !== undefined)
    .sort((a, b) => (ev[b] ?? 0) - (ev[a] ?? 0))
    .map(a => `${ACT[a][lang]} ${(ev[a]! >= 0 ? '+' : '')}${(ev[a]! * 100).toFixed(1)}¢`).join(', ');
  return {
    q: T(`You have ${label.en}. The dealer shows ${UP(upV)}. Your play?`, `당신은 ${label.ko}. 딜러 업카드 ${UP(upV)}. 어떻게 하나?`),
    choices: acts.map(a => ACT[a]),
    answer: acts.indexOf(best),
    why: T(`Basic strategy: ${ACT[best].en}. Expected result per $1 bet: ${evLine('en')}.`, `기본 전략: ${ACT[best].ko}. $1당 기대 결과: ${evLine('ko')}.`),
  };
}

function hardHand(r: () => number, lo = 8, hi = 17): Card[] {
  for (;;) {
    const a = 2 + Math.floor(r() * 9), b = 2 + Math.floor(r() * 9); // 2..10 (10 = ten card)
    if (a === b) continue;
    const t = a + b; if (t < lo || t > hi) continue;
    return [a === 10 ? card(tenRank(r), r) : card(a, r), b === 10 ? card(tenRank(r), r) : card(b, r)];
  }
}
const upcard = (r: () => number) => 2 + Math.floor(r() * 10); // 2..11

export const BJ_RULES: Lesson = {
  id: 'bj_rules', module: 'blackjack',
  title: T('Blackjack Rules', '블랙잭 규칙'),
  explain: [
    T('Beat the dealer’s total without going over 21. Cards 2–10 count face value, J/Q/K count 10, an ace counts 1 or 11. An ace and a ten-value card as your first two cards is a blackjack.',
      '21을 넘지 않고 딜러보다 높은 합을 만든다. 2~10은 숫자대로, J·Q·K는 10, 에이스는 1 또는 11. 처음 두 장이 에이스와 10점 카드면 블랙잭이다.'),
    T('You act first: hit, stand, double (one more card for a second equal bet) or split a pair. If you go over 21 you lose at once, even if the dealer busts later. That is the house edge.',
      '플레이어가 먼저 한다: 히트, 스탠드, 더블(같은 금액을 더 걸고 한 장만 더), 페어 스플릿. 21을 넘으면 그 자리에서 진다. 딜러가 나중에 버스트해도. 그게 하우스 엣지다.'),
    T('The dealer has no choices: hit 16 or less, stand on 17 or more (here, every 17). With an ace showing the dealer offers insurance; basic strategy never takes it.',
      '딜러는 선택권이 없다: 16 이하 히트, 17 이상 스탠드(여기서는 모든 17). 업카드가 에이스면 인슈어런스를 묻는데, 기본 전략은 절대 받지 않는다.'),
    T('Signal your choice with your hand: tap the felt to hit, wave a flat hand over your cards to stand. Don’t touch the cards in a shoe game.',
      '선택은 손 신호로 한다: 히트는 펠트를 톡톡, 스탠드는 카드 위로 손바닥을 흔든다. 슈 게임에서는 카드를 만지지 않는다.'),
  ],
  bank: [
    Q(T('What is the goal of blackjack?', '블랙잭의 목표는?'), [T('Beat the dealer without going over 21', '21을 넘지 않고 딜러를 이긴다'), T('Get exactly 21', '정확히 21을 만든다'), T('Get more cards than the dealer', '딜러보다 카드를 많이 받는다'), T('Make a pair', '페어를 만든다')], 0, T('Twenty-one is the bust line; beating the dealer is the goal.', '21은 버스트 선이고, 목표는 딜러를 이기는 것이다.')),
    Q(T('A-K as your first two cards is…', '처음 두 장이 A-K면?'), [T('Blackjack', '블랙잭'), T('11', '11'), T('Soft 21 that pays even money', '1 대 1로 받는 소프트 21'), T('A bust', '버스트')], 0, T('An ace plus any ten-value card is a natural blackjack.', '에이스와 10점 카드는 내추럴 블랙잭이다.')),
    Q(T('You bust, then the dealer busts. Result?', '당신이 버스트하고, 딜러도 버스트했다. 결과는?'), [T('You lose', '당신이 진다'), T('Push', '푸시'), T('You win', '당신이 이긴다'), T('Replay the hand', '다시 친다')], 0, T('The player busts first and loses immediately.', '플레이어가 먼저 버스트하면 그 자리에서 진다.')),
    Q(T('The dealer has 16. What must she do?', '딜러가 16이다. 반드시 해야 하는 것은?'), [T('Hit', '히트'), T('Stand', '스탠드'), T('Whatever she likes', '마음대로'), T('Ask the players', '손님에게 묻는다')], 0, T('Dealers follow fixed rules: hit 16 or less.', '딜러는 정해진 규칙대로: 16 이하는 히트.')),
    Q(T('How do you signal “hit” in a shoe game?', '슈 게임에서 “히트” 신호는?'), [T('Tap the felt', '펠트를 톡톡'), T('Wave over the cards', '카드 위로 손을 흔든다'), T('Pick up your cards', '카드를 집는다'), T('Say nothing', '아무것도 안 한다')], 0, T('Hand signals are required so the cameras can see your choice.', '카메라가 선택을 볼 수 있도록 손 신호가 필요하다.')),
    Q(T('How do you signal “stand”?', '“스탠드” 신호는?'), [T('Wave a flat hand over your cards', '카드 위로 손바닥을 흔든다'), T('Tap the felt', '펠트를 톡톡'), T('Slide chips forward', '칩을 앞으로 민다'), T('Push your chips toward the dealer', '칩을 딜러 쪽으로 민다')], 0, T('A horizontal wave means “no more cards.”', '수평으로 흔들면 “더 안 받겠다”는 뜻이다.')),
    Q(T('At this table, a $10 blackjack pays…', '이 테이블에서 $10 블랙잭은 얼마를 받나?'), [T('$15', '$15'), T('$12', '$12'), T('$10', '$10'), T('$20', '$20')], 0, T('3 to 2: $10 × 1.5 = $15.', '3 대 2: $10 × 1.5 = $15.')),
    Q(T('You and the dealer both have 19. Result?', '당신과 딜러 모두 19. 결과는?'), [T('Push; your bet is returned', '푸시. 베팅을 돌려받는다'), T('You win', '당신이 이긴다'), T('You lose', '당신이 진다'), T('The dealer wins all ties', '비기면 딜러가 이긴다')], 0, T('Equal totals push.', '합이 같으면 푸시다.')),
    Q(T('Should you take insurance with basic strategy?', '기본 전략에서 인슈어런스를 받아야 하나?'), [T('Never', '절대 안 받는다'), T('Always', '항상 받는다'), T('Only with 20', '20일 때만'), T('Only with blackjack', '블랙잭일 때만')], 0, T('Insurance loses about 7.7% of what you put on it.', '인슈어런스는 건 돈의 약 7.7%를 잃는 베팅이다.')),
    Q(T('A-6 is…', 'A-6은?'), [T('Soft 17', '소프트 17'), T('Hard 17', '하드 17'), T('7 only', '7뿐'), T('Blackjack', '블랙잭')], 0, T('The ace counts 11 without busting, so it is soft: it can become 7 if needed.', '에이스를 11로 세도 버스트하지 않으니 소프트다. 필요하면 7이 될 수 있다.')),
    Q(T('Can you touch the cards in a face-up shoe game?', '카드를 앞면으로 나누는 슈 게임에서 카드를 만져도 되나?'), [T('No', '안 된다'), T('Yes', '된다'), T('Only to look', '보기만 한다면'), T('Only after winning', '이긴 뒤에만')], 0, T('In shoe games cards stay on the felt; use hand signals.', '슈 게임에서 카드는 펠트 위에 둔다. 손 신호를 쓴다.')),
  ],
};

export const BJ_HARD: Lesson = {
  id: 'bj_hard', module: 'blackjack',
  title: T('Basic Strategy: Hard Hands', '기본 전략: 하드 핸드'),
  explain: [
    T('Hard 17 or more: always stand. Hard 8 or less: always hit.', '하드 17 이상: 항상 스탠드. 하드 8 이하: 항상 히트.'),
    T('12 to 16: stand against a dealer 2–6 (except 12 against 2 or 3: hit), hit against 7 or higher.', '12~16: 딜러 2~6 상대로는 스탠드(12는 2·3 상대로 히트), 7 이상 상대로는 히트.'),
    T('9: double against 3–6. 10: double against 2–9. 11: double against 2–10; against an ace, hit (at this S17 table).', '9: 3~6 상대로 더블. 10: 2~9 상대로 더블. 11: 2~10 상대로 더블, 에이스 상대로는 히트(이 S17 테이블에서).'),
  ],
  bank: [
    Q(T('Why stand on 13 against a dealer 6?', '딜러 6 상대로 13에서 스탠드하는 이유는?'), [T('The dealer busts often with a 6 showing', '딜러가 6을 보이면 자주 버스트해서'), T('13 is a strong hand', '13은 강한 패라서'), T('It is the rule', '규칙이라서'), T('A 6 makes the dealer stand right away', '6이면 딜러가 바로 멈춘다')], 0, T('Let the weak dealer card do the work.', '약한 딜러 카드가 일하게 둔다.')),
  ],
  generate: r => strategyQuestion(hardHand(r, 8, 17), upcard(r), r),
};

export const BJ_SOFT: Lesson = {
  id: 'bj_soft', module: 'blackjack',
  title: T('Basic Strategy: Soft Hands', '기본 전략: 소프트 핸드'),
  explain: [
    T('A soft hand has an ace counted as 11. One more card can’t bust it, so you can be braver.', '소프트 핸드는 에이스를 11로 센 패다. 한 장 더 받아도 버스트하지 않으니 더 과감해도 된다.'),
    T('Soft 13–17 (A-2 to A-6): never stand. Double against the weak dealer cards (A-2/A-3 vs 5–6, A-4/A-5 vs 4–6, A-6 vs 3–6), otherwise hit.', '소프트 13~17(A-2~A-6): 절대 스탠드하지 않는다. 약한 딜러 카드 상대로 더블(A-2·A-3은 5~6, A-4·A-5는 4~6, A-6은 3~6), 아니면 히트.'),
    T('Soft 18 (A-7): stand vs 2, 7, 8; double vs 3–6; hit vs 9, 10, A. Soft 19 and 20: stand.', '소프트 18(A-7): 2·7·8 상대로 스탠드, 3~6 상대로 더블, 9·10·A 상대로 히트. 소프트 19·20: 스탠드.'),
  ],
  bank: [
    Q(T('Can a soft 16 bust if you take one card?', '소프트 16이 한 장 받아서 버스트할 수 있나?'), [T('No', '없다'), T('Yes', '있다'), T('Only with a ten', '10이 오면'), T('Only with an ace', '에이스가 오면')], 0, T('The ace drops to 1 if needed, so one card can’t bust it.', '필요하면 에이스가 1이 되므로 한 장으로는 버스트하지 않는다.')),
  ],
  generate: r => {
    const other = 2 + Math.floor(r() * 8); // A-2 .. A-9
    return strategyQuestion([card(14, r), card(other, r)], upcard(r), r);
  },
};

export const BJ_SPLIT_DOUBLE: Lesson = {
  id: 'bj_split_double', module: 'blackjack',
  title: T('Splits and Doubles', '스플릿과 더블'),
  explain: [
    T('Always split aces and 8s. Never split 10s or 5s (play 5-5 as a hard 10).', '에이스와 8은 항상 스플릿. 10과 5는 절대 나누지 않는다(5-5는 하드 10처럼).'),
    T('2-2, 3-3 and 7-7: split against 2–7. 6-6: split against 2–6. 4-4: split only against 5–6. 9-9: split against 2–9 except 7; stand against 7, 10, A.', '2-2·3-3·7-7: 2~7 상대로 스플릿. 6-6: 2~6 상대로 스플릿. 4-4: 5~6 상대로만 스플릿. 9-9: 7을 뺀 2~9 상대로 스플릿, 7·10·A 상대로는 스탠드.'),
    T('Here you may double after splitting and split up to four hands. Split aces get one card each, and A-10 after a split is 21, not blackjack.', '여기서는 스플릿 뒤 더블이 되고 네 손까지 나눌 수 있다. 나눈 에이스는 한 장씩만 받고, 스플릿 뒤의 A-10은 블랙잭이 아니라 21이다.'),
  ],
  bank: [
    Q(T('Why split 8-8 even against a 10?', '10 상대로도 8-8을 나누는 이유는?'), [T('16 is the worst hand; two hands from 8 lose less', '16은 최악의 패이고, 8로 시작하는 두 손이 덜 잃는다'), T('It wins most of the time', '대부분 이긴다'), T('Splitting gets more money out when the dealer has a 10', '딜러가 10일 때 돈을 더 걸 수 있어서'), T('Two 8s win more often than they lose', '8 두 장은 지는 것보다 이기는 게 많다')], 0, T('Splitting 8s turns one bad hand into two mediocre ones, which loses less on average.', '8을 나누면 나쁜 패 하나가 그저 그런 패 둘이 되고, 평균적으로 덜 잃는다.')),
    Q(T('You split aces and get a ten on one. That hand is…', '에이스를 나눴더니 한쪽에 10이 왔다. 그 손은?'), [T('21, paid even money', '21, 1 대 1 지급'), T('Blackjack, paid 3 to 2', '블랙잭, 3 대 2 지급'), T('A bust', '버스트'), T('A push', '푸시')], 0, T('After a split, A-10 is just 21.', '스플릿 뒤의 A-10은 그냥 21이다.')),
  ],
  generate: r => {
    if (r() < 0.6) { // 페어
      const rank = 2 + Math.floor(r() * 13); // 2..A
      const a = rank >= 10 && rank <= 13 ? tenRank(r) : rank;
      const b = rank >= 10 && rank <= 13 ? tenRank(r) : rank;
      return strategyQuestion([card(a, r), card(b, r)], upcard(r), r);
    }
    return strategyQuestion(hardHand(r, 9, 11), upcard(r), r); // 더블 자리
  },
};

export const BJ_LESSONS = [BJ_RULES, BJ_HARD, BJ_SOFT, BJ_SPLIT_DOUBLE];
