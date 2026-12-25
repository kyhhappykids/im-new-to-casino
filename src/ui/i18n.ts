// 화면 문구. 원문은 영어, 한국어를 같이 둔다. 다른 언어는 전작처럼 카탈로그를 더해 늘린다.
import { storage } from '../platform/storage';
export type Lang = 'en' | 'ko';

const EN = {
  title: "I'm New to the Casino!",
  subtitle: 'Haha… There Goes My Trust Fund',
  prototype: 'Prototype · Silver Lantern blackjack table',
  play: 'Sit down at blackjack',
  prologue: 'Read the prologue',
  noMoney: 'No real money. Nothing to buy. Chips have no cash value.',
  lang: '한국어',
  // buy-in
  buyinTitle: 'Buy in',
  buyinBody: 'Lay your cash flat on the felt. The dealer can’t take money from your hand.',
  buyinRule: 'Nina’s 40x rule: sit only with 40 times the table minimum. Here: {min} × 40 = {need}.',
  buyinWallet: 'Cash in your wallet: {wallet}',
  buyinBtn: 'Lay down {amt}',
  dealerChange: '“Changing {amt}!”',
  pitOk: '“Go ahead.”',
  // table
  rail: 'Chips on the rail',
  wallet: 'Wallet',
  shoe: 'Shoe',
  cardsLeft: '{n} cards to the cut card',
  yourBet: 'Bet',
  placeBet: 'Tap your chips to bet. {min}–{max}.',
  deal: 'Deal',
  clear: 'Clear',
  rebet: 'Same bet',
  leave: 'Color up & leave',
  hit: 'Hit',
  stand: 'Stand',
  double: 'Double',
  split: 'Split',
  surrender: 'Surrender',
  sigHit: 'tap the felt',
  sigStand: 'wave over your cards',
  sigDouble: 'add a bet, one finger',
  sigSplit: 'add a bet, two fingers',
  insuranceQ: 'Dealer shows an ace. Insurance? It costs {amt} and pays 2 to 1 if the dealer has blackjack.',
  evenMoneyQ: 'You have blackjack and the dealer shows an ace. Even money? (That is insurance by another name.)',
  yes: 'Yes',
  no: 'No thanks',
  peekNo: 'The dealer peeks… no blackjack. Play on.',
  dealerBj: 'Dealer blackjack.',
  shuffle: 'Cut card. The dealer shuffles six decks…',
  // results
  rBlackjack: 'Blackjack! Paid 3 to 2: +{amt}',
  rWin: 'Win +{amt}',
  rPush: 'Push. Your bet stays.',
  rLose: 'Lose −{amt}',
  rBust: 'Bust −{amt}',
  rInsWin: 'Insurance pays +{amt}',
  rInsLose: 'Insurance lost −{amt}',
  soft: 'soft {n}',
  bust: 'BUST',
  bj: 'BLACKJACK',
  // coach
  coach: 'Nina’s coaching',
  coachOn: 'Coach: on',
  coachOff: 'Coach: off',
  coachBest: 'Basic strategy says: {a}',
  coachEv: 'Expected result per $1 bet',
  coachInsurance: 'Never take insurance. A ten turns up 4 times in 13, so the bet loses about 7.7% of what you put on it.',
  coachBet: 'Bet the same every hand while you learn. Changing bets does not change the house edge.',
  mistake: 'Book play: {best}, not {you}, on {hand} against a {up}. Your choice costs about {amt} on average.',
  good: 'That’s the right play.',
  // receipt
  receipt: 'Reality receipt',
  rounds: 'Rounds played',
  timeAt: 'Time at the table (about 60 rounds an hour)',
  handle: 'Total bet',
  avgBet: 'Average bet',
  result: 'Your actual result',
  expected: 'What the math expected you to lose',
  expectedNote: '{edge}% house edge with perfect basic strategy, plus {miss} from {n} off-strategy plays',
  theo: 'How the pit rated you (theo)',
  theoNote: '{house} rated your play at {pct}%: the game’s edge plus your mistakes (at least 1%, at most {max}%)',
  comp: 'Comps earned',
  compNote: 'about 30% of theo, as food and drink credit',
  luck: 'Luck',
  luckNote: 'the gap between your result and the math. It evens out; the edge does not.',
  cashOut: 'Take your chips to the cage',
  again: 'Back to the table',
  toTitle: 'Title',
  minutes: '{n} min',
};
export type Key = keyof typeof EN;

const KO: Record<Key, string> = {
  title: '카지노 처음인데요!',
  subtitle: '하하… 신탁 기금이 날아갔네',
  prototype: '시제품 · 실버 랜턴 블랙잭 테이블',
  play: '블랙잭 테이블에 앉기',
  prologue: '프롤로그 읽기',
  noMoney: '진짜 돈은 없습니다. 살 것도 없습니다. 칩은 현금 가치가 없습니다.',
  lang: 'English',
  buyinTitle: '바이인',
  buyinBody: '현금은 펠트 위에 펴서 내려놓으세요. 딜러는 손님 손에서 돈을 받지 못합니다.',
  buyinRule: '니나의 40배 규칙: 테이블 최소 베팅의 40배를 갖고 앉는다. 여기서는 {min} × 40 = {need}.',
  buyinWallet: '지갑의 현금: {wallet}',
  buyinBtn: '{amt} 내려놓기',
  dealerChange: '“체인지 {amt}!”',
  pitOk: '“진행하세요.”',
  rail: '레일 위 칩',
  wallet: '지갑',
  shoe: '슈',
  cardsLeft: '컷 카드까지 {n}장',
  yourBet: '베팅',
  placeBet: '칩을 눌러 베팅하세요. {min}~{max}.',
  deal: '딜',
  clear: '지우기',
  rebet: '같은 베팅',
  leave: '칩 바꾸고 일어서기',
  hit: '히트',
  stand: '스탠드',
  double: '더블',
  split: '스플릿',
  surrender: '서렌더',
  sigHit: '펠트를 톡톡',
  sigStand: '카드 위로 손 흔들기',
  sigDouble: '칩 추가, 손가락 하나',
  sigSplit: '칩 추가, 손가락 둘',
  insuranceQ: '딜러 업카드가 에이스입니다. 인슈어런스? {amt}를 걸고, 딜러가 블랙잭이면 2배를 받습니다.',
  evenMoneyQ: '블랙잭인데 딜러가 에이스를 보이고 있습니다. 이븐 머니? (이름만 다른 인슈어런스입니다.)',
  yes: '건다',
  no: '안 건다',
  peekNo: '딜러가 홀 카드를 확인… 블랙잭 아님. 계속합니다.',
  dealerBj: '딜러 블랙잭.',
  shuffle: '컷 카드가 나왔습니다. 딜러가 여섯 덱을 섞습니다…',
  rBlackjack: '블랙잭! 3 대 2 지급: +{amt}',
  rWin: '승리 +{amt}',
  rPush: '푸시. 베팅은 그대로.',
  rLose: '패배 −{amt}',
  rBust: '버스트 −{amt}',
  rInsWin: '인슈어런스 지급 +{amt}',
  rInsLose: '인슈어런스 잃음 −{amt}',
  soft: '소프트 {n}',
  bust: '버스트',
  bj: '블랙잭',
  coach: '니나의 코칭',
  coachOn: '코치: 켬',
  coachOff: '코치: 끔',
  coachBest: '기본 전략: {a}',
  coachEv: '$1 베팅당 기대 결과',
  coachInsurance: '인슈어런스는 걸지 않는다. 10은 13번에 4번 나오므로, 건 돈의 약 7.7%를 잃는 베팅이다.',
  coachBet: '배우는 동안은 매번 같은 금액을 건다. 베팅 크기를 바꿔도 하우스 엣지는 그대로다.',
  mistake: '정석: 딜러 {up} 상대 {hand}에서는 {you}가 아니라 {best}. 평균 {amt} 손해 보는 선택이었다.',
  good: '맞는 선택이다.',
  receipt: '현실 영수증',
  rounds: '친 판 수',
  timeAt: '테이블에 앉은 시간 (시간당 약 60판)',
  handle: '총 베팅액',
  avgBet: '평균 베팅',
  result: '실제 결과',
  expected: '수학이 예상한 손실',
  expectedNote: '완벽한 기본 전략의 하우스 엣지 {edge}%, 더하기 전략에서 벗어난 {n}번의 선택 {miss}',
  theo: '피트가 매긴 당신의 등급 (theo)',
  theoNote: '{house}는 내 플레이를 {pct}%로 계산: 게임 엣지 + 내 실수 (최소 1%, 최대 {max}%)',
  comp: '받은 콤프',
  compNote: 'theo의 약 30%, 식음료 크레딧으로',
  luck: '운',
  luckNote: '실제 결과와 수학의 차이. 운은 고르게 퍼지고, 엣지는 남는다.',
  cashOut: '칩을 케이지로 가져가기',
  again: '테이블로 돌아가기',
  toTitle: '타이틀',
  minutes: '{n}분',
};

function pick(): Lang {
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'ko') return q;
    const s = storage.getItem('lang');
    if (s === 'en' || s === 'ko') return s;
  } catch { /* storage can be off */ }
  return typeof navigator !== 'undefined' && navigator.language?.startsWith('ko') ? 'ko' : 'en';
}

export let lang: Lang = pick();
export function setLang(l: Lang) {
  lang = l;
  try { storage.setItem('lang', l); } catch { /* ignore */ }
  document.documentElement.lang = l;
}

export function t(k: Key, vars: Record<string, string | number> = {}): string {
  const s = (lang === 'ko' ? KO : EN)[k] ?? EN[k];
  return s.replace(/\{(\w+)\}/g, (_, v) => String(vars[v] ?? `{${v}}`));
}

/** $1,234 / $7.50 */
export function money(n: number): string {
  const neg = n < 0; const a = Math.abs(n);
  const s = Number.isInteger(a) ? a.toLocaleString('en-US') : a.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (neg ? '−$' : '$') + s;
}
