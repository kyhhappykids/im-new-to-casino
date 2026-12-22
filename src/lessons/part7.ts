// 7부 레슨 8개: 콤프와 띠오, 호스트, 레이팅 슬립, 카지노 크레딧, 토너먼트 기초, 하이로 카운트, 퇴출과 법, 마지막 판.
// 출처는 src/story/part7.ts 머리말. 엣지 레이팅은 아우렐리안(가상)의 사내 기준으로 둔다.
import { Card, makeCard } from '../core/cards';
import { finishAbove, hiLo } from '../games/tournament';
import { Lesson, Question, Text, spread } from './types';

const T = (en: string, ko: string): Text => ({ en, ko });
const Q = (q: Text, choices: Text[], answer: number, why: Text): Question => ({ q, choices, answer, why });
const $ = (n: number) => '$' + Math.round(n).toLocaleString('en-US');
const pick = <X,>(r: () => number, a: X[]) => a[Math.floor(r() * a.length)];
const same = (s: string) => T(s, s);
function money4(right: number, wrong0: number[]): Text[] {
  const wrong = spread(right, wrong0, 1);
  const u = [...new Set(wrong.map(w => Math.round(w)).filter(w => Math.abs(w - right) >= 1 && w >= 0))].slice(0, 3);
  return [right, ...u].map(v => same($(v)));
}
function num4(right: number, wrong0: number[], fmt = (x: number) => (x > 0 ? '+' : '') + x) {
  const wrong = spread(right, wrong0, 0.5, true);
  const u = [...new Set(wrong.filter(w => w !== right))].slice(0, 3);
  return [right, ...u].map(v => same(fmt(v)));
}

/** 아우렐리안의 레이팅 기준: 게임, 시간당 판 수, 레이팅 엣지 */
export const RATED = [
  { n: T('blackjack', '블랙잭'), h: 60, e: 0.02 },
  { n: T('baccarat', '바카라'), h: 70, e: 0.012 },
  { n: T('double-zero roulette', '더블 제로 룰렛'), h: 35, e: 0.0526 },
  { n: T('craps', '크랩스'), h: 30, e: 0.014 },
];

export const COMPS_THEO: Lesson = {
  id: 'comps_theo', module: 'vip', title: T('Comps and Theo', '콤프와 띠오'),
  explain: [
    T('Casinos reward players by their theoretical loss, or theo: average bet × decisions per hour × hours × house edge. It is what the house expects you to lose, whatever actually happens tonight.', '카지노는 이론 손실, 즉 띠오로 손님에게 보상한다: 평균 베팅 × 시간당 판 수 × 시간 × 하우스 엣지. 오늘 밤 실제로 어떻게 되든, 하우스가 손님이 잃으리라 기대하는 돈이다.'),
    T('A host may give back a share of theo as comps: rooms, meals, shows, free play. Many casinos rate blackjack at a higher edge than perfect play, because most players make mistakes. Comps never cost more than the play is worth to the house.', '호스트는 띠오의 일부를 콤프로 돌려줄 수 있다: 방, 식사, 공연, 프리 플레이. 많은 카지노는 블랙잭을 완벽한 플레이보다 높은 엣지로 잡는다. 손님 대부분이 실수를 하기 때문이다. 콤프는 하우스가 그 플레이로 얻는 것보다 비싸지 않다.'),
  ],
  bank: [
    Q(T('Comps are usually based on…', '콤프는 보통 무엇을 기준으로 하나?'), [T('Theoretical loss', '이론 손실'), T('How much you actually lost', '실제로 잃은 돈'), T('Your credit score', '신용 점수'), T('How friendly you are', '얼마나 친절한지')], 0, T('Theo follows how you play, not your luck.', '띠오는 운이 아니라 플레이 방식을 따른다.')),
    Q(T('Two players bet the same for the same hours. One loses $5,000, one wins $5,000. Their theo-based comps are…', '두 손님이 같은 시간 같은 금액을 걸었다. 한 명은 $5,000을 잃고 한 명은 $5,000을 땄다. 띠오 기준 콤프는?'), [T('The same', '같다'), T('Bigger for the loser', '잃은 사람이 더 크다'), T('Bigger for the winner', '딴 사람이 더 크다'), T('Zero for the winner', '딴 사람은 없다')], 0, T('Same action, same theo.', '같은 베팅이면 같은 띠오.')),
    Q(T('Why do many casinos rate blackjack at about 2% instead of 0.5%?', '많은 카지노가 블랙잭을 0.5%가 아니라 2%쯤으로 잡는 이유는?'), [T('Most players make strategy mistakes', '손님 대부분이 전략 실수를 한다'), T('To pay bigger comps to every player', '모든 손님에게 콤프를 더 주려고'), T('Dealers make mistakes', '딜러가 실수한다'), T('The law requires it', '법이 요구한다')], 0, T('The rating guesses the average player.', '레이팅은 보통 손님을 가정한다.')),
    Q(T('Playing perfect basic strategy usually means…', '완벽한 기본 전략으로 치면 보통?'), [T('You are worth less to the house than your rating says', '레이팅보다 하우스에 덜 남는다'), T('You get backed off', '퇴출된다'), T('Your theo doubles, so the host calls you', '띠오가 두 배라 호스트가 연락한다'), T('You earn bigger comps than average players', '평균 손님보다 콤프를 더 받는다')], 0, T('Lower real edge, same rating.', '실제 엣지는 낮고 레이팅은 같다.')),
  ],
  generate: r => {
    const g = pick(r, RATED); const bet = pick(r, [25, 50, 100, 250, 500, 1000]); const hrs = pick(r, [1, 2, 3, 4, 5]);
    const theo = bet * g.h * hrs * g.e;
    if (r() < 0.6) {
      return Q(T(`${$(bet)} average bet at ${g.n.en}, ${hrs} hour(s). Rated ${g.h} decisions an hour at ${(g.e * 100).toFixed(2)}%. Theo?`, `${g.n.ko}에서 평균 ${$(bet)}, ${hrs}시간. 시간당 ${g.h}판, 레이팅 엣지 ${(g.e * 100).toFixed(2)}%. 띠오는?`),
        money4(theo, [theo * 2, theo / 2, bet * hrs * g.e * 10, theo * 1.5]), 0, T(`${bet} × ${g.h} × ${hrs} × ${g.e} = ${$(theo)}.`, `${bet} × ${g.h} × ${hrs} × ${g.e} = ${$(theo)}.`));
    }
    const rate = pick(r, [0.2, 0.25, 0.3, 0.4]); const comp = theo * rate;
    return Q(T(`A player’s theo is ${$(theo)}. The casino reinvests ${rate * 100}% of theo as comps. Comp value?`, `손님의 띠오는 ${$(theo)}. 카지노는 띠오의 ${rate * 100}%를 콤프로 돌려준다. 콤프는?`),
      money4(comp, [theo, theo * (1 - rate), comp * 2, comp / 2]), 0, T('Theo × reinvestment rate.', '띠오 × 환원율.'));
  },
};

export const HOST_PAY: Lesson = {
  id: 'host_pay', module: 'vip', title: T('How Hosts Work', '호스트는 어떻게 일하나'),
  explain: [
    T('A casino host builds relationships with players and can issue comps within limits set by the player’s theo. Most hosts are salaried employees; many get bonuses tied to the play of their “book” of players. Some independent hosts are paid a share of their players’ losses or theo.', '카지노 호스트는 손님과 관계를 쌓고, 손님의 띠오가 정한 범위 안에서 콤프를 줄 수 있다. 호스트 대부분은 월급제 직원이고, 많은 경우 자기 “장부”의 손님들 플레이에 따른 보너스를 받는다. 독립 호스트 중에는 손님 손실이나 띠오의 일정 비율을 받는 사람도 있다.'),
    T('A comp’s retail price is not its cost. An empty Tuesday room costs the casino housekeeping; a show seat that would not sell costs nothing. The host is friendly because the host works for the house.', '콤프의 정가는 원가가 아니다. 비어 있는 화요일 방은 청소비만 든다. 안 팔릴 공연 좌석은 공짜다. 호스트가 친절한 건 하우스를 위해 일하기 때문이다.'),
  ],
  bank: [
    Q(T('Most casino hosts are…', '카지노 호스트 대부분은?'), [T('Salaried employees, often with bonuses', '월급제 직원, 보너스가 붙기도 한다'), T('Paid only in tips from their players', '자기 손님 팁으로만 받는다'), T('Volunteers', '자원봉사자'), T('Government employees', '공무원')], 0, T('Independent hosts exist but are fewer.', '독립 호스트도 있지만 적다.')),
    Q(T('A host paid on actual losses earns more when…', '실제 손실로 보수를 받는 호스트가 더 버는 때는?'), [T('Players lose', '손님이 질 때'), T('Players win', '손님이 이길 때'), T('Players leave early', '손님이 일찍 떠날 때'), T('Never', '그런 일 없다')], 0, T('That is the conflict built into loss-based pay.', '손실 기준 보수에 담긴 이해 충돌이다.')),
    Q(T('A host paid on theo cares most about…', '띠오로 보수를 받는 호스트가 가장 신경 쓰는 것은?'), [T('How much and how long you play', '얼마나 많이, 오래 치는지'), T('Your favorite food', '좋아하는 음식'), T('Whether you win tonight and come back happy', '오늘 이겨서 기분 좋게 다시 오는지'), T('Your tips to dealers', '딜러 팁')], 0, T('Theo = bet × speed × time × edge.', '띠오 = 베팅 × 속도 × 시간 × 엣지.')),
    Q(T('A $900 suite on an empty Tuesday costs the casino about…', '빈방 많은 화요일의 $900 스위트, 카지노 실제 비용은 대략?'), [T('Housekeeping and laundry, a small fraction of $900', '청소와 세탁, $900의 작은 일부'), T('$900', '$900'), T('The full $900, which is why it is generous', '$900 전부, 그래서 후한 것이다'), T('Nothing at all, ever', '언제나 0')], 0, T('Retail price is not cost.', '정가는 원가가 아니다.')),
    Q(T('A host’s “book” is…', '호스트의 “장부”란?'), [T('The players the host is responsible for', '호스트가 담당하는 손님들'), T('A rule book', '규칙집'), T('The comp budget the host can spend', '호스트가 쓸 수 있는 콤프 예산'), T('A reservation system', '예약 시스템')], 0, T('Bonuses are often tied to the book’s play.', '보너스는 흔히 장부의 플레이에 따른다.')),
    Q(T('Comps are limited by…', '콤프의 한도를 정하는 것은?'), [T('The player’s theo and the reinvestment rate', '손님의 띠오와 환원율'), T('Nothing', '제한 없음'), T('The host’s mood and the hotel’s occupancy', '호스트 기분과 호텔 객실 점유율'), T('Gaming tax', '게이밍 세금')], 0, T('The house gives back part of what it expects to win.', '하우스는 벌 것으로 기대하는 돈의 일부를 돌려준다.')),
    Q(T('A host offers front-row seats if you play two more hours. The honest question is…', '두 시간 더 치면 맨 앞줄 좌석을 주겠다고 한다. 정직한 질문은?'), [T('Is the show worth two more hours of expected loss to me?', '그 공연이 두 시간치 예상 손실만큼 내게 가치가 있나?'), T('Can I get three seats?', '세 자리 받을 수 있나?'), T('Is the host my friend?', '호스트는 내 친구인가?'), T('Is the host offering this because I am winning?', '내가 이기고 있어서 주는 건가?')], 0, T('Comps are paid for with theo.', '콤프는 띠오로 사는 것이다.')),
    Q(T('Comps on “actual loss” mainly reward…', '“실제 손실” 기준 콤프가 주로 보상하는 것은?'), [T('Bad luck', '불운'), T('Skill', '실력'), T('Short sessions', '짧은 세션'), T('Small bets', '작은 베팅')], 0, T('Theo-based comps reward play instead.', '띠오 기준 콤프는 플레이에 보상한다.')),
    Q(T('Who does a casino host work for?', '카지노 호스트는 누구를 위해 일하나?'), [T('The casino', '카지노'), T('The player', '손님'), T('The state', '주 정부'), T('The dealers', '딜러들')], 0, T('Friendly, helpful, and on the house’s side.', '친절하고 도움이 되지만 하우스 편이다.')),
    Q(T('Free play is usually…', '프리 플레이는 보통?'), [T('Credits you must bet; winnings are yours', '반드시 걸어야 하는 크레딧, 딴 돈은 손님 것'), T('A loan', '대출'), T('Refundable', '환불 가능'), T('Cash you can take to the cage right away', '바로 케이지로 가져갈 수 있는 현금')], 0, T('You cannot cash the credits themselves.', '크레딧 자체는 현금으로 바꿀 수 없다.')),
  ],
};

export const RATING_SLIP: Lesson = {
  id: 'rating_slip', module: 'vip', title: T('The Rating Slip', '레이팅 슬립'),
  explain: [
    T('When you hand over a players card at a table, the floor supervisor opens a rating: buy-in, game, average bet and time. The average bet is an estimate made by eye through the session, and time is clocked in and out.', '테이블에서 플레이어 카드를 내면 플로어 감독이 레이팅을 연다: 바이인, 게임, 평균 베팅, 시간. 평균 베팅은 세션 내내 눈으로 보고 잡는 추정이고, 시간은 시작과 끝을 찍는다.'),
    T('The rating becomes your theo. A buy-in is not a bet: a player who buys in for $5,000 and bets $25 is rated at $25.', '레이팅이 띠오가 된다. 바이인은 베팅이 아니다. $5,000을 바꾸고 $25씩 거는 손님은 $25로 잡힌다.'),
  ],
  bank: [
    Q(T('Buy-in $5,000, bets $25 a hand all night. Average bet on the slip?', '바이인 $5,000, 밤새 판당 $25. 슬립의 평균 베팅은?'), [same('$25'), same('$5,000'), same('$2,500'), same('$500')], 0, T('Buy-in is cash, not action.', '바이인은 현금이지 베팅이 아니다.')),
    Q(T('A rating needs…', '레이팅에 필요한 것은?'), [T('A players card handed to the floor', '플로어에 낸 플레이어 카드'), T('A credit line', '크레딧 라인'), T('A buy-in of at least $500', '최소 $500 바이인'), T('A host who opens the rating for you', '등급을 열어 주는 호스트')], 0, T('Anyone can be rated.', '누구나 레이팅을 받을 수 있다.')),
  ],
  generate: r => {
    const base = pick(r, [25, 50, 100, 200, 500]);
    let obs: number[] = [];
    do { obs = Array.from({ length: 4 }, () => base * pick(r, [1, 1, 2, 2, 3, 4])); } while (obs.reduce((a, b) => a + b, 0) % 4 !== 0);
    const avg = obs.reduce((a, b) => a + b, 0) / obs.length;
    const g = pick(r, RATED.slice(0, 2));
    const startH = pick(r, [8, 9, 10, 11]); const startM = pick(r, [0, 15, 30, 45]); const mins = pick(r, [60, 90, 120, 150, 180]);
    const endT = startH * 60 + startM + mins; const fmt = (m: number) => `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')}`;
    if (r() < 0.5) {
      return Q(T(`The supervisor saw ${obs.map(o => $(o)).join(', ')} at four check-ins. Average bet?`, `감독이 네 번 볼 때마다 ${obs.map(o => $(o)).join(', ')}. 평균 베팅은?`), money4(avg, [Math.max(...obs), Math.min(...obs), avg * 2, obs[0]]), 0, T('Add the checks and divide by four.', '모두 더해 4로 나눈다.'));
    }
    const theo = avg * g.h * (mins / 60) * g.e;
    return Q(T(`${g.n.en}: average ${$(avg)}, clock in ${fmt(startH * 60 + startM)}, out ${fmt(endT)}. Rated ${g.h} hands an hour at ${(g.e * 100).toFixed(1)}%. Theo?`, `${g.n.ko}: 평균 ${$(avg)}, 시작 ${fmt(startH * 60 + startM)}, 끝 ${fmt(endT)}. 시간당 ${g.h}판, ${(g.e * 100).toFixed(1)}%. 띠오는?`),
      money4(theo, [theo * 2, theo / 2, avg * g.h * g.e, theo * 1.5]), 0, T(`${mins / 60} hours × ${g.h} × ${$(avg)} × ${g.e}.`, `${mins / 60}시간 × ${g.h} × ${$(avg)} × ${g.e}.`));
  },
};

export const CASINO_CREDIT: Lesson = {
  id: 'casino_credit', module: 'vip', title: T('Casino Credit and Markers', '카지노 크레딧과 마커'),
  explain: [
    T('A credit line starts with an application and your bank account details. The casino checks Central Credit, the gaming industry’s credit bureau. At the table you sign markers, and chips arrive.', '크레딧 라인은 신청서와 은행 계좌 정보로 시작한다. 카지노는 게이밍 업계 신용 조회 기관인 센트럴 크레딧을 조회한다. 테이블에서 마커에 서명하면 칩이 온다.'),
    T('A marker is a counter check drawn on your bank. It is usually due in about 30 days, and the casino may deposit it. In Nevada an unpaid marker can be prosecuted under the bad-check law; at $1,200 or more it is a felony, and bankruptcy does not end the criminal case.', '마커는 은행 계좌에서 나가는 카운터 수표다. 보통 30일쯤 안에 갚아야 하고, 카지노는 그걸 입금할 수 있다. 네바다에서 갚지 않은 마커는 부도 수표법으로 기소될 수 있고, $1,200 이상이면 중죄다. 파산해도 형사 사건은 끝나지 않는다.'),
  ],
  bank: [
    Q(T('A casino marker is legally treated most like…', '카지노 마커는 법적으로 무엇과 가장 비슷한가?'), [T('A check', '수표'), T('A gift', '선물'), T('A comp', '콤프'), T('A coupon', '쿠폰')], 0, T('It is drawn on your bank account.', '은행 계좌에서 나간다.')),
    Q(T('Central Credit is…', '센트럴 크레딧이란?'), [T('A credit bureau for the gaming industry', '게이밍 업계 신용 조회 기관'), T('A bank', '은행'), T('A regulator', '규제 당국'), T('The Board’s office that approves credit lines', '크레딧 라인을 승인하는 보드 부서')], 0, T('It shows casino credit history across properties.', '여러 카지노의 크레딧 기록을 보여 준다.')),
    Q(T('Markers are usually due in about…', '마커는 보통 얼마 안에 갚나?'), [T('30 days', '30일'), T('One year', '1년'), T('Never, if you lose', '지면 안 갚는다'), T('24 hours, always', '언제나 24시간')], 0, T('Terms vary; read the agreement.', '조건은 다르다. 계약서를 읽는다.')),
    Q(T('In Nevada, an unpaid marker of $1,200 or more can be…', '네바다에서 $1,200 이상의 마커를 안 갚으면?'), [T('A felony', '중죄'), T('Forgiven automatically', '자동으로 탕감'), T('A parking ticket', '주차 위반'), T('Nothing, it is gambling debt', '아무 일 없다, 도박 빚이니까')], 0, T('Prosecuted under the bad-check law (NRS 205.130).', '부도 수표법(NRS 205.130)으로 기소된다.')),
    Q(T('Filing for bankruptcy over an unpaid Nevada marker…', '네바다 마커를 못 갚아 파산하면?'), [T('Does not end the criminal case', '형사 사건은 끝나지 않는다'), T('Erases everything', '전부 사라진다'), T('Doubles the debt', '빚이 두 배'), T('Erases the debt and the criminal case', '빚과 형사 사건을 모두 없앤다')], 0, T('The criminal case is separate.', '형사 사건은 별개다.')),
    Q(T('Interest on a marker repaid on time is usually…', '기한 안에 갚은 마커의 이자는 보통?'), [T('Zero', '0'), T('20%', '20%'), T('Prime plus 5%', '기준금리 + 5%'), T('Daily', '매일 붙는다')], 0, T('Interest-free, which is why it feels harmless.', '이자가 없어서 해롭지 않게 느껴진다.')),
    Q(T('“You don’t have to draw on it, it’s only for the door.” What is the risk?', '“쓸 필요 없어요, 문 열기용이에요.” 위험은?'), [T('A signed line makes the next marker one signature away', '서명한 라인은 다음 마커를 서명 한 번 거리로 만든다'), T('Higher comps', '콤프가 오른다'), T('No risk at all, unless you sign a marker', '마커에 서명하지 않으면 위험이 전혀 없다'), T('The line expires unless you draw on it this trip', '이번 여행에 안 쓰면 라인이 사라진다')], 0, T('Credit removes the pause that cash gives you.', '크레딧은 현금이 주는 멈춤을 없앤다.')),
    Q(T('If you win while playing on markers, you should…', '마커로 치다가 이겼다면?'), [T('Redeem the markers at the cage before you leave', '떠나기 전에 케이지에서 마커를 갚는다'), T('Keep the chips and the markers', '칩도 마커도 그대로 둔다'), T('Ask for more credit', '크레딧을 더 받는다'), T('Keep the chips; markers are paid later by mail', '칩은 갖고, 마커는 나중에 우편으로 갚는다')], 0, T('Walking with markers and chips can cost you your line.', '마커를 둔 채 칩을 들고 나가면 라인을 잃을 수 있다.')),
    Q(T('A casino may extend credit only after…', '카지노가 크레딧을 줄 수 있는 때는?'), [T('An application and a credit check', '신청서와 신용 조회 후'), T('A smile', '미소'), T('A big tip', '큰 팁'), T('A big enough buy-in in cash first', '먼저 충분히 큰 현금 바이인')], 0, T('Credit is a regulated process.', '크레딧은 규제된 절차다.')),
    Q(T('The safest bankroll for a night out is…', '하룻밤 쓸 돈으로 가장 안전한 것은?'), [T('Cash you decided on before you arrived', '오기 전에 정한 현금'), T('A cash advance on a card', '카드 현금 서비스'), T('A cash advance', '현금 서비스'), T('A small credit line, kept for emergencies', '비상용으로 둔 작은 크레딧 라인')], 0, T('Bring what you mean to spend.', '쓸 만큼만 가져온다.')),
  ],
};

export const TOURNEY_BASICS: Lesson = {
  id: 'tourney_basics', module: 'vip', title: T('Blackjack Tournaments', '블랙잭 토너먼트'),
  explain: [
    T('In a blackjack tournament everyone pays an entry and starts with the same tournament chips, which have no cash value. A round lasts a fixed number of hands, often 15 to 30, with a minimum and maximum bet. The players with the most chips at the end advance; the others are out.', '블랙잭 토너먼트에서는 모두 참가비를 내고 같은 양의 토너먼트 칩으로 시작한다. 칩은 현금 가치가 없다. 라운드는 정해진 판 수(보통 15~30판)로, 최소·최대 베팅이 있다. 끝날 때 칩이 가장 많은 사람이 올라가고 나머지는 떨어진다.'),
    T('You are playing the other players, not the house. Betting order rotates with a puck, and betting last is an advantage because you see the others’ bets first. The first blackjack tournaments were run at the Sahara in Las Vegas in 1978.', '상대는 하우스가 아니라 다른 선수들이다. 베팅 순서는 퍽으로 돌고, 다른 사람의 베팅을 먼저 볼 수 있으니 마지막에 거는 게 유리하다. 첫 블랙잭 토너먼트는 1978년 라스베이거스 사하라에서 열렸다.'),
  ],
  bank: [
    Q(T('Tournament chips are worth…', '토너먼트 칩의 가치는?'), [T('Nothing outside the tournament', '토너먼트 밖에서는 없다'), T('$1 each', '하나에 $1'), T('Their face value at the cage', '케이지에서 액면가'), T('Half of face value', '액면가의 절반')], 0, T('Only rank turns into prize money.', '순위만 상금이 된다.')),
    Q(T('In a tournament you are really playing against…', '토너먼트에서 진짜 상대는?'), [T('The other players at your table', '같은 테이블의 다른 선수'), T('The pit boss', '피트 보스'), T('The dealer, as in normal blackjack', '보통 블랙잭처럼 딜러'), T('The house edge only', '하우스 엣지만')], 0, T('You only need more chips than them.', '그들보다 칩만 많으면 된다.')),
    Q(T('The betting puck…', '베팅 퍽은?'), [T('Marks who bets first, and moves each hand', '누가 먼저 거는지 표시하고, 판마다 옮겨 간다'), T('Marks the chip leader at the table', '테이블의 칩 선두를 표시한다'), T('Marks the dealer', '딜러 표시'), T('Shows the leader', '선두 표시')], 0, T('It rotates around the table.', '테이블을 돈다.')),
    Q(T('Why is betting last an advantage?', '마지막에 거는 게 유리한 이유는?'), [T('You see everyone else’s bets before you choose', '내 베팅 전에 다른 사람 베팅을 다 본다'), T('The last bet is paid at a higher tournament rate', '마지막 베팅은 더 높은 배당을 받는다'), T('The dealer pays more', '딜러가 더 준다'), T('The dealer has to hit for you first', '딜러가 먼저 히트해야 한다')], 0, T('Information wins tournaments.', '정보가 토너먼트를 이긴다.')),
    Q(T('Does basic strategy still matter in a tournament?', '토너먼트에서도 기본 전략이 중요한가?'), [T('Yes; bad plays lose chips', '그렇다. 잘못 치면 칩을 잃는다'), T('No, only bets matter', '아니다, 베팅만 중요'), T('Only on the last hand', '마지막 판에만'), T('Only for the dealer', '딜러에게만')], 0, T('Late hands may call for exceptions, but not early ones.', '마지막 판들엔 예외가 있지만 초반엔 아니다.')),
    Q(T('Early in a round, a good plan is…', '라운드 초반의 좋은 계획은?'), [T('Moderate bets and solid play', '적당한 베팅과 정석 플레이'), T('Max bet every hand', '매판 최대 베팅'), T('Skip hands', '판 건너뛰기'), T('Copy the leader exactly', '선두를 똑같이 따라 하기')], 0, T('Stay alive and close; the end decides.', '살아남아 가까이 있는다. 끝이 결정한다.')),
    Q(T('Two brothers keep betting the max to beat each other. Most likely result?', '형제가 서로 이기려고 계속 최대로 건다. 가장 그럴듯한 결과는?'), [T('One or both bust out', '한 명이나 둘 다 칩을 잃는다'), T('Both advance', '둘 다 올라간다'), T('The dealer quits', '딜러가 그만둔다'), T('A tie is declared', '무승부 선언')], 0, T('Big bets mean big swings.', '큰 베팅은 큰 흔들림이다.')),
    Q(T('After the last hand, who advances?', '마지막 판 뒤 누가 올라가나?'), [T('The players with the most chips', '칩이 가장 많은 선수'), T('Whoever won the last hand', '마지막 판을 이긴 사람'), T('The biggest bettor', '가장 크게 건 사람'), T('A random draw', '추첨')], 0, T('Rank, by chips.', '칩 순위.')),
    Q(T('A tournament entry is $500 and you finish out of the money. You lost…', '참가비 $500, 상금권 밖으로 끝났다. 잃은 돈은?'), [T('$500', '$500'), T('All the tournament chips’ face value', '토너먼트 칩 액면가 전부'), T('Nothing', '없다'), T('$1,000', '$1,000')], 0, T('Your cost is the entry, no more.', '비용은 참가비뿐이다.')),
    Q(T('Phones on the table during a tournament…', '토너먼트 중 테이블 위의 휴대폰은?'), [T('Are not allowed; devices that help play are illegal in Nevada', '안 된다. 플레이를 돕는 기기는 네바다에서 불법'), T('Are required', '의무다'), T('Are fine, as long as they stay face down', '엎어 두기만 하면 괜찮다'), T('Are allowed for the chip count but not for strategy', '칩 계산엔 되지만 전략엔 안 된다')], 0, T('NRS 465.075.', 'NRS 465.075.')),
  ],
};

const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
function randCards(r: () => number, n: number): Card[] {
  return Array.from({ length: n }, () => makeCard(pick(r, RANKS), Math.floor(r() * 4)));
}
const cardName = (c: Card) => { const v = (c % 13) + 2; return v === 14 ? 'A' : v === 13 ? 'K' : v === 12 ? 'Q' : v === 11 ? 'J' : String(v); };

export const HILO_COUNT: Lesson = {
  id: 'hilo_count', module: 'vip', title: T('The Hi-Lo Count', '하이로 카운트'),
  explain: [
    T('Hi-Lo gives each card a value: 2 through 6 count +1, 7 through 9 count 0, tens and aces count −1. Keep one running total from the shuffle. A full shoe adds up to zero.', '하이로는 카드마다 값을 준다: 2~6은 +1, 7~9는 0, 10과 에이스는 −1. 셔플부터 합계 하나만 유지한다. 슈 전체를 더하면 0이다.'),
    T('True count = running count ÷ decks left. Each point of true count is worth roughly half a percent to the player, who starts about half a percent behind. Counting in your head is legal; casinos may still refuse your action.', '트루 카운트 = 러닝 카운트 ÷ 남은 덱 수. 트루 카운트 1점이 플레이어에게 대략 0.5퍼센트이고, 플레이어는 0.5퍼센트쯤 뒤에서 시작한다. 머릿속 카운팅은 합법이지만 카지노는 그래도 베팅을 거절할 수 있다.'),
  ],
  bank: [
    Q(T('In Hi-Lo, a 7 counts…', '하이로에서 7은?'), [same('0'), same('+1'), same('−1'), same('+2')], 0, T('7, 8, 9 are neutral.', '7, 8, 9는 0.')),
    Q(T('A positive count means the shoe has extra…', '카운트가 플러스면 슈에 무엇이 많이 남았나?'), [T('Tens and aces', '10과 에이스'), T('Small cards', '작은 카드'), T('Sevens', '7'), T('Jokers', '조커')], 0, T('Small cards have already come out.', '작은 카드가 이미 나왔다.')),
  ],
  generate: r => {
    const k = r();
    if (k < 0.55) {
      const start = pick(r, [0, 0, 1, 2, 3, -1, -2, 4]);
      const cs = randCards(r, 6 + Math.floor(r() * 5));
      const rc = cs.reduce((s, c) => s + hiLo(c), start);
      return Q(T(`Running count ${start >= 0 ? '+' : ''}${start}. Then: ${cs.map(cardName).join(' ')}. New running count?`, `러닝 카운트 ${start >= 0 ? '+' : ''}${start}. 그다음: ${cs.map(cardName).join(' ')}. 새 러닝 카운트는?`),
        num4(rc, [rc + 1, rc - 1, rc + 2, rc - 2]), 0, T('2–6 +1, 7–9 0, T–A −1.', '2~6 +1, 7~9 0, 10~A −1.'));
    }
    if (k < 0.85) {
      const d = pick(r, [1, 1.5, 2, 2.5, 3, 4, 5]); const tc = pick(r, [-2, -1, 1, 2, 3, 4]); const rc = tc * d;
      if (!Number.isInteger(rc)) return HILO_COUNT.generate!(r);
      return Q(T(`Running count ${rc >= 0 ? '+' : ''}${rc}, ${d} decks left. True count?`, `러닝 카운트 ${rc >= 0 ? '+' : ''}${rc}, 덱 ${d}개 남음. 트루 카운트는?`),
        num4(tc, [rc, tc + 1, tc - 1, -tc]), 0, T('Running ÷ decks left.', '러닝 ÷ 남은 덱.'));
    }
    const tc = pick(r, [0, 1, 2, 3, 4, 5]); const edge = -0.5 + 0.5 * tc;
    const f = (x: number) => (x > 0 ? '+' : '') + x.toFixed(1) + '%';
    return Q(T(`Basic strategy starts at about −0.5%. At a true count of +${tc}, the player’s edge is roughly…`, `기본 전략은 약 −0.5%에서 시작한다. 트루 카운트 +${tc}이면 플레이어 엣지는 대략?`),
      num4(edge, [edge + 0.5, edge - 0.5, tc * 1, tc * 0.25], f), 0, T('About +0.5% per point.', '1점당 약 +0.5%.'));
  },
};

export const BACKOFF_RULES: Lesson = {
  id: 'backoff_rules', module: 'vip', title: T('Counting, Back-offs and the Law', '카운팅, 퇴출, 그리고 법'),
  explain: [
    T('Counting cards in your head is not cheating anywhere. But in Nevada a casino may refuse to deal you blackjack, or bar you from the property: its Supreme Court has held that businesses may exclude patrons unless an anti-discrimination law forbids it. A “back-off” is a polite request to stop playing blackjack; a trespass warning bans you, and coming back after one is a crime.', '머릿속 카드 카운팅은 어디서도 속임수가 아니다. 하지만 네바다 카지노는 블랙잭을 거절하거나 출입을 막을 수 있다. 네바다 대법원은 차별 금지법이 막지 않는 한 사업장이 손님을 거절할 수 있다고 판단했다. “퇴출(백오프)”은 블랙잭을 그만 해 달라는 정중한 요청이고, 무단침입 경고는 출입 금지다. 경고 뒤에 다시 오면 범죄다.'),
    T('New Jersey is different: in Uston v. Resorts International (1982) its Supreme Court ruled that Atlantic City casinos could not bar players for counting, so they use countermeasures such as shuffling early. Everywhere in Nevada, using a device or app to track cards or analyze play is a felony (NRS 465.075).', '뉴저지는 다르다. 어스턴 대 리조츠 인터내셔널(1982)에서 뉴저지 대법원은 애틀랜틱시티 카지노가 카운팅을 이유로 손님을 내쫓을 수 없다고 판결했다. 그래서 일찍 섞기 같은 대응책을 쓴다. 네바다 어디서든 카드를 추적하거나 플레이를 분석하는 기기·앱을 쓰는 것은 중죄다(NRS 465.075).'),
  ],
  bank: [
    Q(T('Counting cards in your head in Nevada is…', '네바다에서 머릿속 카드 카운팅은?'), [T('Legal, but the casino may refuse your play', '합법, 하지만 카지노가 거절할 수 있다'), T('A misdemeanor', '경범죄'), T('Illegal only when you bet the maximum on the count', '카운트로 최대 베팅을 할 때만 불법'), T('A felony, like using a device', '장치 사용처럼 중범죄')], 0, T('No device, no crime.', '기기가 없으면 범죄가 아니다.')),
    Q(T('A counting app on a phone at a Nevada table is…', '네바다 테이블에서 휴대폰 카운팅 앱은?'), [T('A felony', '중죄'), T('Fine if it’s yours', '내 폰이면 괜찮다'), T('Legal on the last hand', '마지막 판엔 합법'), T('Allowed in tournaments', '토너먼트에선 허용')], 0, T('NRS 465.075, category B felony.', 'NRS 465.075, B급 중죄.')),
    Q(T('A “back-off” is…', '“퇴출(백오프)”이란?'), [T('A request to stop playing blackjack', '블랙잭을 그만 해 달라는 요청'), T('A comp', '콤프'), T('A fine', '벌금'), T('An arrest for advantage play', '어드밴티지 플레이로 체포')], 0, T('Usually polite, with other games still allowed.', '대개 정중하고, 다른 게임은 해도 된다.')),
    Q(T('After a trespass warning, returning to that casino is…', '무단침입 경고 뒤 그 카지노에 다시 가면?'), [T('A crime', '범죄'), T('Fine if you don’t play', '안 치면 괜찮다'), T('Fine after a week', '일주일 뒤면 괜찮다'), T('Encouraged', '환영받는다')], 0, T('The warning bars you from the property.', '경고는 출입 자체를 막는다.')),
    Q(T('Can an Atlantic City casino bar you just for counting?', '애틀랜틱시티 카지노가 카운팅만으로 손님을 내쫓을 수 있나?'), [T('No, since Uston v. Resorts (1982)', '아니다, 1982년 어스턴 판결 이후'), T('Yes, like Nevada', '그렇다, 네바다처럼'), T('Yes, after a warning from the state commission', '주 위원회의 경고 뒤라면 그렇다'), T('Yes, exactly as in Nevada', '그렇다, 네바다와 똑같이')], 0, T('They use countermeasures instead.', '대신 대응책을 쓴다.')),
    Q(T('A New Jersey countermeasure against counters is…', '뉴저지 카지노의 카운터 대응책은?'), [T('Shuffling early', '일찍 섞기'), T('Arresting them', '체포'), T('Banning them', '출입 금지'), T('Hiding the cards', '카드 숨기기')], 0, T('Less penetration, less advantage.', '덜 돌리면 이점이 줄어든다.')),
    Q(T('What gives a counter away most often?', '카운터가 들키는 가장 흔한 이유는?'), [T('A big bet spread', '큰 베팅 폭'), T('Wearing a cap', '모자'), T('Drinking coffee', '커피'), T('Tipping', '팁')], 0, T('Small when the count is bad, big when it is good.', '나쁠 땐 작게, 좋을 땐 크게.')),
    Q(T('Why can a Nevada casino refuse a skilled player?', '네바다 카지노가 실력 있는 손님을 거절할 수 있는 이유는?'), [T('Businesses may exclude patrons unless an anti-discrimination law forbids it', '차별 금지법이 막지 않는 한 손님을 거절할 수 있다'), T('A Board rule bans winning players from the pit', '보드 규정이 이기는 손님을 피트에서 금한다'), T('Nevada law treats skilled play as a form of cheating', '네바다 법은 숙련 플레이를 사기의 한 형태로 본다'), T('The state requires it to protect the edge', '엣지를 지키려고 주가 요구한다')], 0, T('Nevada Supreme Court.', '네바다 대법원.')),
    Q(T('Signalling a partner the count at a table is…', '테이블에서 동료에게 카운트를 신호하는 것은?'), [T('Not a crime by itself, but it gets teams backed off', '그 자체로 범죄는 아니지만 팀은 퇴출된다'), T('Required in teams', '팀이면 의무'), T('Encouraged', '환영받는다'), T('Always a felony under Nevada cheating law', '네바다 사기 법상 언제나 중범죄')], 0, T('No device is involved; the casino can still refuse play.', '기기는 없지만 카지노는 거절할 수 있다.')),
    Q(T('Card counting gives a strong counter roughly…', '잘하는 카운터의 이점은 대략?'), [T('About 1% over a session', '세션 전체로 1%쯤'), T('50%', '50%'), T('A guaranteed win every night', '매일 밤 확실한 승리'), T('Nothing', '없다')], 0, T('Small edge, big swings.', '작은 이점, 큰 흔들림.')),
  ],
};

export const TOURNEY_ENDGAME: Lesson = {
  id: 'tourney_endgame', module: 'vip', title: T('The Last Hand', '마지막 판'),
  explain: [
    T('On a tournament’s last hand only rank matters. Players at one table face the same dealer, so they usually win or lose together. If you lead, bet so that your win stays ahead of the chaser’s win and your loss stays ahead of the chaser’s loss. If you trail, you need a bigger bet than the leader, or a result different from theirs.', '토너먼트 마지막 판에서는 순위만 중요하다. 한 테이블의 선수들은 같은 딜러를 상대하니 대개 같이 이기거나 같이 진다. 앞서 있다면, 내가 이겼을 때는 쫓는 사람이 이긴 것보다, 내가 졌을 때는 쫓는 사람이 진 것보다 앞서도록 건다. 뒤처져 있다면 선두보다 큰 베팅이나 선두와 다른 결과가 필요하다.'),
  ],
  bank: [
    Q(T('On the last hand, your chips after the hand matter only…', '마지막 판 뒤의 칩은 무엇으로만 중요한가?'), [T('As a rank', '순위로'), T('As cash', '현금으로'), T('For comps', '콤프로'), T('For the next tournament', '다음 대회용')], 0, T('Tournament chips are not money.', '토너먼트 칩은 돈이 아니다.')),
  ],
  generate: r => {
    // 나와 상대 한 명, 상대가 먼저 걸었다. 내 베팅 후보 셋 중 가장 많은 경우에 앞서는 것을 고른다.
    for (let tries = 0; tries < 40; tries++) {
      const step = 25; const c = (x: number) => x.toLocaleString('en-US'); const me = pick(r, [900, 1000, 1150, 1300, 1450, 1600, 1800]); const rv = me + pick(r, [-450, -300, -200, -100, 100, 200, 300]);
      const rivalBet = pick(r, [25, 100, 200, 300, 500]); if (rivalBet > rv) continue;
      const cover = me >= rv ? Math.max(step, Math.ceil((rv + rivalBet - me + 1) / step) * step) : Math.ceil((rv + rivalBet - me + 1) / step) * step;
      const cands = [...new Set([step, cover, me])].filter(b => b >= step && b <= me);
      if (cands.length < 3) continue;
      const scores = cands.map(b => finishAbove(me, b, rv, rivalBet).p);
      const best = Math.max(...scores); if (scores.filter(s => s === best).length > 1) continue;
      const ans = scores.indexOf(best);
      const name = (b: number) => (b === step ? T(`The minimum, ${c(b)}`, `최소 ${c(b)}`) : b === me ? T(`Everything, ${c(b)}`, `전부 ${c(b)}`) : same(c(b)));
      return Q(T(`Last hand. You have ${c(me)}; the only player who matters has ${c(rv)} and bet ${c(rivalBet)} before you. You need to finish above them. Best bet?`, `마지막 판. 나는 ${c(me)}, 신경 쓸 상대는 ${c(rv)}. 그 사람이 나보다 먼저 ${c(rivalBet)} 걸었다. 그 사람보다 위에서 끝나야 한다. 가장 좋은 베팅은?`),
        cands.map(name), ans,
        T(`Check the four results: both win, both lose, and the two splits. ${c(cands[ans])} keeps you ahead in the most likely ones.`, `네 가지 결과를 본다: 둘 다 이김, 둘 다 짐, 엇갈린 두 경우. ${c(cands[ans])} 베팅이 가장 흔한 경우들에서 앞서게 해 준다.`));
    }
    return Q(T('Leading on the last hand, betting after the chaser who bet 500, you have 1,450 against 1,300. Best?', '마지막 판, 선두 1,450, 쫓는 사람 1,300이 먼저 500. 가장 좋은 베팅은?'), [same('400'), same('25'), same('1,450')], 0, T('400 stays ahead if you both win or both lose.', '400이면 둘 다 이기거나 둘 다 져도 앞선다.'));
  },
};

export const PART7_LESSONS: Lesson[] = [COMPS_THEO, HOST_PAY, RATING_SLIP, CASINO_CREDIT, TOURNEY_BASICS, HILO_COUNT, BACKOFF_RULES, TOURNEY_ENDGAME];
