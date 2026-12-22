// 6부 레슨 8개: 장부, 홀드와 엣지, 6 대 5, 감시 기준, 패스트 포스트와 분산, 현금 거래 보고, 규제 당국, 가격표 카지노.
// 숫자: 네바다 세율(NRS 463.370), CTR(31 CFR 1021.311·313), 감시 표준(Regulation 5), 엣지는 엔진 계산값.
import { nvGamingTax } from '../mgmt/sim';
import { Lesson, Question, Text, spread } from './types';

const T = (en: string, ko: string): Text => ({ en, ko });
const Q = (q: Text, choices: Text[], answer: number, why: Text): Question => ({ q, choices, answer, why });
const $ = (n: number) => '$' + (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const pick = <X,>(r: () => number, a: X[]) => a[Math.floor(r() * a.length)];
const same = (s: string) => T(s, s);
function money4(right: number, wrong0: number[]): Text[] {
  const wrong = spread(right, wrong0, 0.01);
  const u = [...new Set(wrong.map(w => Math.round(w * 100) / 100).filter(w => Math.abs(w - right) > 0.5 && w >= 0))].slice(0, 3);
  return [right, ...u].map(v => same($(Math.round(v * 100) / 100)));
}
const pct = (x: number) => (x * 100).toFixed(1) + '%';

export const LEDGER: Lesson = {
  id: 'ledger_basics', module: 'house', title: T('Reading a Casino’s Books', '카지노 장부 읽기'),
  explain: [
    T('Drop is the cash exchanged for chips at the tables or put into machines. Win, also called gross gaming revenue, is what the house keeps after paying winners. Hold percentage is win divided by drop. None of these is profit.', '드롭은 테이블에서 칩으로 바꾸거나 기계에 넣은 현금이다. 윈(총 게이밍 수입)은 당첨금을 주고 하우스가 가진 돈이다. 홀드 비율은 윈 ÷ 드롭이다. 어느 것도 이익이 아니다.'),
    T('From win, a Nevada casino pays gaming tax every month on a graduated scale: 3.5% of the first $50,000, 4.5% of the next $84,000, and 6.75% of everything above $134,000. Then payroll, comps, promotions, power, insurance, and the loan.', '윈에서 네바다 카지노는 매달 누진 게이밍 세금을 낸다: 첫 $50,000의 3.5%, 다음 $84,000의 4.5%, $134,000 초과분의 6.75%. 그다음 급여, 콤프, 프로모션, 전기, 보험, 그리고 대출.'),
  ],
  bank: [
    Q(T('Drop is…', '드롭이란?'), [T('Cash exchanged for chips or put into machines', '칩으로 바꾸거나 기계에 넣은 현금'), T('The casino’s profit', '카지노의 이익'), T('Total of all bets', '모든 베팅의 합'), T('The total of every bet placed, counted chip by chip', '칩마다 센 모든 베팅의 합')], 0, T('Drop is the cash that goes into the box: bills changed for chips at the tables, or fed into the machines. It is not what the casino keeps; that is win.', '드롭은 통 속으로 들어간 현금이다: 테이블에서 칩으로 바꾼 지폐, 기계에 넣은 돈. 카지노가 가진 돈이 아니다. 그건 윈이다.')),
    Q(T('Win (gross gaming revenue) is…', '윈(총 게이밍 수입)이란?'), [T('What the house keeps after paying winners', '당첨금을 주고 하우스에 남은 돈'), T('The jackpot total', '잭팟 합계'), T('All cash in the cage', '케이지의 모든 현금'), T('Profit after payroll and gaming tax', '급여와 게이밍 세금을 뺀 이익')], 0, T('Tax, payroll and everything else come out of win.', '세금, 급여 등 모든 것이 윈에서 나간다.')),
    Q(T('A month’s win is $40,000. Nevada gaming tax?', '한 달 윈 $40,000. 네바다 게이밍 세금은?'), money4(1400, [1800, 2700, 4000]), 0, T('3.5% of $40,000.', '$40,000의 3.5%.')),
    Q(T('Covenant 1.25, monthly loan payment $78,000. Cash flow needed?', '약정 1.25배, 월 대출 상환 $78,000. 필요한 현금 흐름은?'), money4(97500, [78000, 62400, 125000]), 0, T('78,000 × 1.25.', '78,000 × 1.25.')),
    Q(T('Cash flow $70,000, loan payment $78,000. The ratio is about…', '현금 흐름 $70,000, 대출 상환 $78,000. 비율은 대략?'), [same('0.90'), same('1.11'), same('1.25'), same('0.78')], 0, T('70 ÷ 78.', '70 ÷ 78.')),
    Q(T('Which is not an expense paid out of win?', '윈에서 나가는 비용이 아닌 것은?'), [T('Players’ chips still on the table', '아직 테이블에 있는 손님의 칩'), T('Gaming tax', '게이밍 세금'), T('Payroll', '급여'), T('Promotional free play given to players', '손님에게 준 프로모션 프리 플레이')], 0, T('Chips in play belong to the players.', '게임 중인 칩은 손님 것이다.')),
    Q(T('Why can a casino with $2.1 million of quarterly win still lose money?', '분기 윈이 210만 달러인 카지노가 왜 적자일 수 있나?'), [T('Tax, payroll, comps, promotions, power and debt come out of win', '세금, 급여, 콤프, 프로모션, 전기, 부채가 윈에서 나간다'), T('Win is calculated wrongly', '윈 계산이 틀려서'), T('Win is counted before chips are returned to the cage', '칩이 케이지로 돌아오기 전에 윈을 세니까'), T('Players cash out more chips than they bought', '손님이 산 것보다 많은 칩을 환전한다')], 0, T('Win is revenue, not profit.', '윈은 매출이지 이익이 아니다.')),
  ],
  generate: r => {
    if (r() < 0.6) {
      const win = pick(r, [60000, 90000, 120000, 150000, 200000, 300000, 500000, 700000]);
      const tax = Math.round(nvGamingTax(win));
      return Q(T(`A month’s gaming win is ${$(win)}. Nevada gaming tax?`, `한 달 게이밍 윈 ${$(win)}. 네바다 게이밍 세금은?`), money4(tax, [win * 0.0675, win * 0.035, win * 0.045, tax + 3000]), 0,
        T('3.5% of the first $50,000, 4.5% of the next $84,000, 6.75% above $134,000.', '첫 $50,000의 3.5%, 다음 $84,000의 4.5%, $134,000 초과분의 6.75%.'));
    }
    const drop = pick(r, [80000, 120000, 200000, 250000, 400000]); const h = pick(r, [0.11, 0.125, 0.14, 0.15, 0.18]); const win = Math.round(drop * h);
    return Q(T(`Table drop ${$(drop)}, table win ${$(win)}. Hold?`, `테이블 드롭 ${$(drop)}, 테이블 윈 ${$(win)}. 홀드는?`), [same(pct(h)), same(pct(h / 2)), same(pct(h * 1.5)), same(pct(1 - h))], 0, T('Win ÷ drop.', '윈 ÷ 드롭.'));
  },
};

export const HOLD_EDGE: Lesson = {
  id: 'hold_vs_edge', module: 'house', title: T('Edge, Theo and Hold', '엣지, 이론 손실, 홀드'),
  explain: [
    T('The house edge is a share of every bet. Theo, the theoretical loss, is average bet × decisions per hour × hours × edge. Hold is a share of the cash dropped. Because the same chips are bet again and again, a 0.5% blackjack game can hold 12–15% of its drop.', '하우스 엣지는 모든 베팅에 대한 몫이다. 이론 손실(theo)은 평균 베팅 × 시간당 결정 수 × 시간 × 엣지. 홀드는 넣은 현금에 대한 몫이다. 같은 칩이 거듭 걸리니 0.5%짜리 블랙잭도 드롭의 12~15%를 홀드할 수 있다.'),
    T('Comps should follow theo: a share of what a guest was expected to lose, so they reward play, not bad luck. One table for one week is noise; a low hold is usually lucky players, not a crooked dealer.', '콤프는 이론 손실을 따라야 한다. 손님이 잃을 것으로 예상된 돈의 일부를 주니, 불운이 아니라 플레이에 보상한다. 테이블 하나의 한 주는 소음이다. 홀드가 낮으면 대개 운 좋은 손님이지 딜러 비리가 아니다.'),
  ],
  bank: [
    Q(T('A guest buys in for $100 and bets $10 a hand for 200 hands. Total handle?', '손님이 $100를 바꿔 판당 $10로 200판. 총 핸들은?'), money4(2000, [100, 1000, 200]), 0, T('Handle counts every bet.', '핸들은 모든 베팅을 센다.')),
    Q(T('Why does hold exceed the edge?', '홀드가 엣지보다 큰 이유는?'), [T('Chips are bet many times; hold divides by the cash dropped once', '칩은 여러 번 걸리고, 홀드는 한 번 들어온 현금으로 나눈다'), T('Players make mistakes that double the house edge', '손님 실수가 하우스 엣지를 두 배로 만든다'), T('Hold also includes the tips that dealers put in the box', '홀드에는 딜러가 박스에 넣은 팁도 들어간다'), T('The posted edge is calculated wrongly on purpose', '공지된 엣지가 일부러 틀리게 계산된다')], 0, T('Different denominators.', '분모가 다르다.')),
    Q(T('Comps on actual losses reward…', '실제 손실 기준 콤프가 보상하는 것은?'), [T('Bad luck', '불운'), T('Long play', '긴 플레이'), T('Big bets only', '큰 베팅만'), T('Skill', '실력')], 0, T('Theo-based comps reward play.', '이론 손실 기준 콤프가 플레이에 보상한다.')),
    Q(T('Table five lost three nights in a row. First step?', '5번 테이블이 사흘 연속 졌다. 첫 단계는?'), [T('Review the footage; most streaks are variance', '영상을 검토한다. 대부분 연패는 분산이다'), T('Fire the dealer', '딜러를 자른다'), T('Switch to 6:5', '6:5로 바꾼다'), T('Switch the table to 6:5 until it recovers', '회복될 때까지 6:5로 바꾼다')], 0, T('Evidence first.', '증거가 먼저.')),
  ],
  generate: r => {
    const k = pick(r, ['theo', 'theo', 'comp', 'hold'] as const);
    const bet = pick(r, [5, 10, 15, 25, 50]); const hours = pick(r, [1, 2, 3, 4]);
    const g = pick(r, [{ n: T('3:2 blackjack', '3:2 블랙잭'), e: 0.0043, h: 80 }, { n: T('6:5 blackjack', '6:5 블랙잭'), e: 0.0203, h: 80 }, { n: T('double-zero roulette', '더블 제로 룰렛'), e: 0.0526, h: 40 }, { n: T('craps pass line, no odds', '오즈 없는 패스 라인'), e: 0.0141, h: 30 }]);
    const theo = Math.round(bet * g.h * hours * g.e * 100) / 100;
    if (k === 'theo') return Q(T(`${g.n.en}, ${$(bet)} a decision, ${g.h} decisions an hour, ${hours} h. Theo?`, `${g.n.ko}, 결정당 ${$(bet)}, 시간당 ${g.h}번, ${hours}시간. 이론 손실은?`),
      money4(theo, [theo * 2, theo / 2, bet * hours, theo * 10]), 0, T(`${bet} × ${g.h} × ${hours} × ${pct(g.e)}.`, `${bet} × ${g.h} × ${hours} × ${pct(g.e)}.`));
    if (k === 'comp') { const c = Math.round(theo * 0.3 * 100) / 100; return Q(T(`Theo ${$(theo)}. The club returns 30% of theo. Comp value?`, `이론 손실 ${$(theo)}. 클럽은 이론 손실의 30%를 돌려준다. 콤프는?`), money4(c, [theo, theo * 0.1, c * 2]), 0, T('30% of theo.', '이론 손실의 30%.')); }
    const drop = pick(r, [1000, 2000, 5000]); const win = Math.round(drop * pick(r, [0.12, 0.14, 0.16]));
    return Q(T(`A blackjack table: drop ${$(drop)}, win ${$(win)}. Hold?`, `블랙잭 테이블: 드롭 ${$(drop)}, 윈 ${$(win)}. 홀드는?`), [same(pct(win / drop)), same('0.4%'), same(pct(win / drop / 2)), same(pct(1 - win / drop))], 0, T('Win ÷ drop, not the edge.', '엣지가 아니라 윈 ÷ 드롭.'));
  },
};

export const SIX_FIVE_HOUSE: Lesson = {
  id: 'six_to_five_house', module: 'house', title: T('Six to Five, from the House Side', '하우스 쪽에서 본 6 대 5'),
  explain: [
    T('Paying 6 to 5 on blackjack moves the edge from about 0.4% to about 2%: roughly five times the price of each hand. Players on a budget lose it faster and leave sooner, so win per visit rises, but not five times.', '블랙잭을 6 대 5로 주면 엣지가 약 0.4%에서 약 2%가 된다. 판당 가격이 대략 다섯 배다. 예산이 정해진 손님은 더 빨리 잃고 더 빨리 떠나니 방문당 윈은 늘지만 다섯 배는 아니다.'),
    T('Regulars read the felt. In Priya’s model, losing them costs more over a year than the higher edge earns. The arithmetic is exact; how people react is an estimate, and a good manager says which is which.', '단골은 펠트를 읽는다. 프리야의 모델에서는 1년이 지나면 그들을 잃는 비용이 높아진 엣지로 버는 돈보다 크다. 계산은 정확하고, 사람들의 반응은 추정이다. 좋은 경영자는 무엇이 어느 쪽인지 말한다.'),
  ],
  bank: [
    Q(T('3:2 to 6:5 multiplies the blackjack edge by about…', '3:2에서 6:5로 바꾸면 블랙잭 엣지는 대략 몇 배?'), [T('5 times', '5배'), T('1.2 times', '1.2배'), T('2 times', '2배'), T('No change', '그대로')], 0, T('0.43% → 2.03% with these rules.', '이 규칙에서 0.43% → 2.03%.')),
    Q(T('A $10 blackjack: on a natural, 3:2 pays…', '$10 블랙잭: 내추럴이면 3:2는 얼마?'), [same('$15'), same('$12'), same('$10'), same('$20')], 0, T('6:5 would pay $12.', '6:5면 $12.')),
    Q(T('Why doesn’t win per visit rise five times?', '방문당 윈이 다섯 배로 늘지 않는 이유는?'), [T('Players spend their budget and leave sooner', '손님이 예산을 다 쓰고 더 일찍 떠난다'), T('Dealers slow down', '딜러가 느려진다'), T('Regulars switch to the slots', '단골이 슬롯으로 옮긴다'), T('The gaming tax rises with every extra dollar', '1달러 더 벌 때마다 세금이 오른다')], 0, T('A fixed budget caps the loss per visit.', '정해진 예산이 방문당 손실을 묶는다.')),
    Q(T('In a model, which part is exact?', '모델에서 정확한 부분은?'), [T('The house edge of each rule', '규칙별 하우스 엣지'), T('How many regulars leave', '떠나는 단골 수'), T('Word of mouth', '입소문'), T('Next month’s weather', '다음 달 날씨')], 0, T('Behavior is an estimate.', '행동은 추정이다.')),
    Q(T('Short term, 6:5 usually…', '단기적으로 6:5는 보통?'), [T('Raises table win', '테이블 윈을 올린다'), T('Lowers table win', '테이블 윈을 낮춘다'), T('Has no effect', '효과 없다'), T('Is illegal', '불법이다')], 0, T('That is why so many casinos switched.', '그래서 많은 카지노가 바꿨다.')),
    Q(T('The long-run risk of 6:5 for a locals casino?', '동네 손님 카지노에서 6:5의 장기 위험은?'), [T('Regulars leave and take their slot play with them', '단골이 떠나고 그들의 슬롯 플레이도 함께 사라진다'), T('Fines', '벌금'), T('Card counters', '카드 카운터'), T('A fine from the Board for changing the payout', '배당을 바꾼 데 대한 보드 벌금')], 0, T('Regulars choose the whole house.', '단골은 하우스 전체를 고른다.')),
    Q(T('Is 6:5 legal in Nevada?', '6:5는 네바다에서 합법인가?'), [T('Yes, if the table shows it', '그렇다, 테이블에 표시하면'), T('Only downtown', '다운타운에서만'), T('Only on the Strip', '스트립에서만'), T('No, not since the 2014 rule change', '아니다, 2014년 규정 이후로 불법')], 0, T('It is printed on the felt; it is a price, not a crime.', '펠트에 인쇄되어 있다. 범죄가 아니라 가격이다.')),
    Q(T('A $25 blackjack natural at 6:5 pays…', '$25 블랙잭 내추럴을 6:5로 주면?'), [same('$30'), same('$37.50'), same('$25'), same('$35')], 0, T('25 × 1.2.', '25 × 1.2.')),
    Q(T('Priya’s warning about her model:', '프리야가 자기 모델에 대해 한 경고는?'), [T('“It is a model, not a prophecy”', '“모델이지 예언이 아니다”'), T('“It is always right”', '“언제나 맞다”'), T('“Trust the year-one numbers exactly”', '“1년 차 숫자를 그대로 믿어라”'), T('“Only use it for slots”', '“슬롯에만 써”')], 0, T('Say what is measured and what is guessed.', '잰 것과 추정한 것을 구분해 말하자.')),
    Q(T('Lottie’s alternative to 6:5 was…', '로티가 6:5 대신 내놓은 것은?'), [T('Keep 3:2, raise craps odds, print the price of every game', '3:2 유지, 크랩스 오즈 인상, 모든 게임에 가격 표시'), T('Raise minimums', '최소 베팅 인상'), T('Raise the table minimums to $15 and keep 3:2', '최소를 $15로 올리고 3:2 유지'), T('Sell to Meridian', '메리디언에 매각')], 0, T('Price tags.', '가격표.')),
  ],
};

export const SURVEILLANCE: Lesson = {
  id: 'surveillance_rules', module: 'house', title: T('The Eye in the Sky', '하늘의 눈'),
  explain: [
    T('Nevada’s surveillance standards sort casinos by size: fewer than ten table games is category B, which needs no full surveillance room but must cover and record every table clearly enough to identify players and dealers and see the bank, the bets, the cards and the outcome.', '네바다 감시 표준은 카지노를 크기로 나눈다. 테이블 게임 10개 미만은 B 등급이다. 정식 감시실은 필요 없지만, 모든 테이블을 손님과 딜러를 알아볼 수 있을 만큼, 그리고 뱅크·베팅·카드·결과가 보일 만큼 선명하게 찍고 녹화해야 한다.'),
    T('When equipment fails and the casino falls out of compliance: tell on-duty Enforcement Division agents immediately, make a reasonable effort to repair within 72 hours, and put alternative coverage on a game whose dedicated camera is down, such as extra supervisors. Log every malfunction and repair.', '장비가 고장 나 기준을 못 지키게 되면: 근무 중인 집행국 요원에게 즉시 알리고, 72시간 안에 고치려고 합리적으로 노력하고, 전용 카메라가 꺼진 게임에는 감독관 추가 같은 대체 감시를 둔다. 모든 고장과 수리를 기록한다.'),
  ],
  bank: [
    Q(T('A casino with eight table games is…', '테이블 게임 8개인 카지노는?'), [T('Category B', 'B 등급'), T('Category A', 'A 등급'), T('Category C', 'C 등급'), T('Exempt', '면제')], 0, T('A is 10 or more tables; C is slots only.', 'A는 테이블 10개 이상, C는 슬롯만.')),
    Q(T('A dedicated table camera fails. Who must be told, and when?', '테이블 전용 카메라가 고장. 누구에게, 언제 알리나?'), [T('Enforcement Division agents on duty, immediately', '근무 중인 집행국 요원, 즉시'), T('Nobody, if it is fixed within a week', '1주 안에 고치면 아무도'), T('The insurance company, monthly', '보험사, 매달'), T('The surveillance manager, in the weekly report', '감시실장에게, 주간 보고서로')], 0, T('Immediately.', '즉시.')),
    Q(T('Repair effort is expected within…', '수리 노력은 언제까지?'), [T('72 hours', '72시간'), T('30 days', '30일'), T('One quarter', '한 분기'), T('No limit', '기한 없음')], 0, T('A reasonable effort within 72 hours, with updates until fixed.', '72시간 안에 합리적인 노력, 고칠 때까지 진행 상황 보고.')),
    Q(T('While the camera is down, the table…', '카메라가 꺼진 동안 그 테이블은?'), [T('Needs alternative coverage, such as a supervisor standing there', '감독관을 세우는 등 대체 감시가 필요하다'), T('Can stay open if players sign a waiver at the table', '손님이 테이블에서 동의서에 서명하면 열어도 된다'), T('May run as normal if the dealer is a supervisor', '딜러가 감독자면 평소처럼 돌려도 된다'), T('Must be removed from the floor until it is fixed', '고칠 때까지 플로어에서 치워야 한다')], 0, T('Coverage first.', '감시가 먼저.')),
    Q(T('Table coverage must be clear enough to…', '테이블 감시는 무엇이 보일 만큼 선명해야 하나?'), [T('Identify players and dealers and see bets, cards and outcome', '손님과 딜러를 알아보고 베팅·카드·결과를 본다'), T('Show the whole room and the cage in a single view', '방 전체와 케이지를 한 화면에'), T('Count the carpet pattern', '카펫 무늬를 센다'), T('Show the whole room in one wide picture', '방 전체를 넓은 화면 하나로 보이게')], 0, T('The bank, the wager configuration, card values, suits and the outcome.', '뱅크, 베팅 배치, 카드 숫자와 무늬, 결과.')),
    Q(T('Who else does a surveillance camera protect?', '감시 카메라가 또 누구를 지키나?'), [T('The customer who says he was shorted', '덜 받았다고 말하는 손님'), T('Nobody else', '아무도'), T('Only the dealers, against false complaints', '거짓 항의로부터 딜러만'), T('Only the owner', '주인만')], 0, T('Both sides of the table.', '테이블 양쪽 모두.')),
    Q(T('Nina closed table three on slow nights instead of reporting the camera. That was…', '니나는 카메라를 보고하는 대신 한가한 밤에 3번 테이블을 닫았다. 그건?'), [T('Not enough: the malfunction still had to be reported and covered', '부족했다: 고장은 여전히 보고하고 감시해야 했다'), T('Required by the rules for any broken camera', '고장 난 카메라엔 규정상 의무'), T('Exactly right: a closed table needs no report', '딱 맞다: 닫은 테이블은 보고할 필요가 없다'), T('Better than reporting, since nobody played on the table', '보고보다 낫다, 아무도 그 테이블에서 안 쳤으니')], 0, T('The table still opened on busy nights.', '바쁜 밤엔 여전히 테이블을 열었다.')),
    Q(T('Every malfunction and repair goes in…', '모든 고장과 수리는 어디에?'), [T('A log kept for at least a year', '최소 1년 보관하는 기록'), T('Nowhere', '어디에도'), T('The players club', '플레이어스 클럽'), T('The repair company’s invoice, nothing else', '수리 업체 청구서, 그게 전부')], 0, T('The log is what proves the effort.', '기록이 노력을 증명한다.')),
    Q(T('Lottie’s fix for the drawer problem:', '서랍 문제에 대한 로티의 해결책은?'), [T('Repair first, budget after; she signs the log every Monday', '먼저 고치고 예산은 나중에. 매주 월요일 기록에 서명'), T('Ask the bank for a loan before touching the cameras', '카메라 손대기 전에 은행 대출부터'), T('Budget first, then repair when money allows', '예산이 먼저, 돈이 되면 수리'), T('Fewer cameras', '카메라를 줄인다')], 0, T('Make the right action the easy one.', '옳은 행동을 쉬운 행동으로.')),
    Q(T('Recordings of table games must be kept…', '테이블 게임 녹화는 얼마나 보관하나?'), [T('For the set minimum period, longer for detentions', '정해진 최소 기간, 구금 영상은 더 길게'), T('Forever', '영원히'), T('For one week, unless a guest complains', '손님 항의가 없으면 일주일'), T('Not at all', '보관 안 한다')], 0, T('Seven days now, fifteen from April 2027; detentions and questioning 30 days.', '지금은 7일, 2027년 4월부터 15일. 구금·조사 영상은 30일.')),
  ],
};

export const PAST_POST: Lesson = {
  id: 'past_post', module: 'house', title: T('Past Posting and Variance', '패스트 포스트와 분산'),
  explain: [
    T('A past post is a bet placed or increased after the result is known. Teams use a distraction, like a spilled drink, while a partner moves a chip. It is cheating and a crime in Nevada: the bet does not play, staff keep everyone calm, and the casino calls the Gaming Control Board’s Enforcement Division.', '패스트 포스트는 결과가 나온 뒤에 놓거나 늘린 베팅이다. 일당은 쏟은 술 같은 소동으로 시선을 끌고, 동료가 칩을 옮긴다. 네바다에서 속임수이자 범죄다. 그 베팅은 무효, 직원은 모두를 진정시키고, 카지노는 게이밍 컨트롤 보드 집행국을 부른다.'),
    T('Not every loss is a crime. A table with a small edge loses nights and weeks regularly. Check the footage, the payouts and the shuffle before suspecting anyone.', '모든 손실이 범죄는 아니다. 엣지가 작은 테이블은 며칠, 몇 주씩 지는 일이 흔하다. 누군가를 의심하기 전에 영상, 지급, 셔플을 확인한다.'),
  ],
  bank: [
    Q(T('A spilled drink at the rail just as the ball drops is often…', '공이 떨어질 때 난간에서 술을 쏟는 건 흔히?'), [T('A distraction for a partner’s move', '동료의 수법을 위한 시선 끌기'), T('An accident, always', '언제나 사고'), T('An accident, nothing more, almost always', '거의 언제나 그냥 사고'), T('A superstition', '미신')], 0, T('Watch the hands, not the spill.', '쏟는 쪽이 아니라 손을 보자.')),
    Q(T('Who arrests a past poster in Nevada?', '네바다에서 패스트 포스터를 체포하는 건?'), [T('Gaming Control Board Enforcement agents or police', '게이밍 컨트롤 보드 집행국 요원이나 경찰'), T('Casino security, who can press charges', '고소할 수 있는 카지노 보안'), T('The cocktail server', '칵테일 서버'), T('The dealer, with the floor’s permission', '플로어의 허락을 받은 딜러')], 0, T('Staff detain only by procedure and call the agents.', '직원은 절차대로만 붙잡아 두고 요원을 부른다.')),
  ],
  generate: r => {
    if (r() < 0.25) {
      const nights = pick(r, [2, 3, 4]); const lost = pick(r, [6000, 9000, 11000, 15000]);
      return Q(T(`Table ${pick(r, [2, 4, 5])} lost ${nights} nights in a row, ${$(lost)}. Footage: every payout correct, shuffles normal, two lucky big bettors. Verdict?`, `${pick(r, [2, 4, 5])}번 테이블이 ${nights}일 연속 ${$(lost)}를 잃었다. 영상: 지급 전부 정확, 셔플 정상, 운 좋은 큰손 둘. 판단은?`),
        [T('Variance. The dealer dealt a clean game.', '분산. 딜러는 깨끗하게 딜했다.'), T('Dealer collusion: fire him', '딜러 공모: 해고'), T('Switch the table to 6:5', '그 테이블을 6:5로'), T('Ban the players', '손님 출입 금지')], 0, T('Short runs swing; evidence found nothing.', '짧은 구간은 출렁인다. 증거가 아무것도 찾지 못했다.'));
    }
    const nmb = pick(r, [2, 3, 4, 5]); const drop = nmb + pick(r, [3, 4, 5, 6]);
    const before = r() < 0.45; const sec = (s: number) => `21:14:${String(s).padStart(2, '0')}`;
    const chip = before ? nmb - pick(r, [1, 2]) : drop + pick(r, [0, 1, 2]);
    const game = pick(r, [T('Roulette', '룰렛'), T('Roulette', '룰렛'), T('Blackjack (chip added to a bet after the cards)', '블랙잭 (카드 뒤 베팅에 칩 추가)')]);
    const isRoul = game.en === 'Roulette';
    const q = isRoul
      ? T(`${game.en}. “No more bets” ${sec(nmb)}. Ball in pocket ${sec(drop)}. Chip placed on the winning number ${sec(chip)}.`, `${game.ko}. “노 모어 베팅” ${sec(nmb)}. 공이 칸에 들어감 ${sec(drop)}. 당첨 번호에 칩 놓임 ${sec(chip)}.`)
      : T(`${game.en}. Player’s first two cards dealt ${sec(nmb)}. Extra chip added to his bet ${sec(chip)}.`, `${game.ko}. 손님의 첫 두 장 딜 ${sec(nmb)}. 베팅에 칩 추가 ${sec(chip)}.`);
    const legit = isRoul ? before : chip < nmb;
    return Q(q, [legit ? T('The bet plays.', '유효한 베팅이다.') : T('Past post: the chip does not play; call the floor and surveillance.', '패스트 포스트: 칩은 무효, 플로어와 감시실에 연락.'),
      legit ? T('Past post: the chip does not play.', '패스트 포스트: 칩은 무효.') : T('The bet plays.', '유효한 베팅이다.'), T('Pay it, then review later', '일단 지급하고 나중에 검토')], 0,
      legit ? T('It was placed before betting closed.', '베팅이 닫히기 전에 놓였다.') : T('Placed after the result was known.', '결과가 나온 뒤에 놓였다.'));
  },
};

export const CASH_REPORTING: Lesson = {
  id: 'cash_reporting', module: 'house', title: T('Currency Transaction Reports', '현금 거래 보고'),
  explain: [
    T('A casino must file a Currency Transaction Report (CTR) when one customer’s cash in, or cash out, is more than $10,000 in one gaming day. Smaller transactions by the same person are added together across windows, tables and shifts. Cash in and cash out are added separately; they are never netted. The report is due within 15 days.', '한 손님의 현금 입금이나 현금 출금이 한 게이밍 데이에 1만 달러를 넘으면 카지노는 현금 거래 보고서(CTR)를 내야 한다. 같은 사람의 작은 거래는 창구·테이블·근무조를 넘어 합산한다. 들어온 현금과 나간 현금은 따로 합산하고, 서로 빼지 않는다. 15일 안에 제출.'),
    T('Exactly $10,000 is not “more than $10,000”. Chips bought with a check or a marker are not currency. Splitting cash to stay under the line is “structuring”, a federal crime of its own.', '딱 1만 달러는 “1만 달러 초과”가 아니다. 수표나 마커로 산 칩은 현금이 아니다. 기준을 피하려고 현금을 쪼개는 것은 “구조화”라는 별도의 연방 범죄다.'),
  ],
  bank: [
    Q(T('Is exactly $10,000 in cash reportable on a CTR?', '딱 $10,000 현금은 CTR 대상인가?'), [T('No: it must be more than $10,000', '아니다: 1만 달러 초과여야 한다'), T('Only at tables', '테이블에서만'), T('Only on weekends', '주말에만'), T('Yes, $10,000 or more is reported', '그렇다, $10,000 이상은 보고한다')], 0, T('$10,000.01 would be.', '$10,000.01이면 대상이다.')),
    Q(T('Within how many days is a CTR due?', 'CTR은 며칠 안에 내야 하나?'), [same('15'), same('1'), same('30'), same('90')], 0, T('15 days.', '15일.')),
    Q(T('A customer asks to cash out $9,000 now and $9,000 later “so there’s no paperwork”. That is…', '손님이 “서류 없게” 지금 $9,000, 나중에 $9,000을 바꿔 달라고 한다. 그건?'), [T('Structuring: a crime; the casino aggregates anyway and reports suspicion', '구조화: 범죄. 카지노는 어차피 합산하고 의심 거래를 보고한다'), T('A privacy request the cage must honor without question', '케이지가 묻지 않고 들어줘야 하는 사생활 요청'), T('Fine if he shows ID and asks the cage politely', '신분증을 보이고 정중히 요청하면 괜찮다'), T('Fine, because each cash-out is under $10,000', '괜찮다, 각각 $10,000 미만이니까')], 0, T('Suspicious activity reports exist for this.', '이럴 때를 위한 의심 거래 보고가 있다.')),
  ],
  generate: r => {
    const name = pick(r, ['Mr. Hollis', 'Ms. Vega', 'Mr. Tran', 'Mrs. Albright', 'Mr. Okafor', 'Ms. Lindqvist']);
    const n = pick(r, [2, 2, 3]); const kinds: { t: 'in' | 'out'; a: number; where: Text }[] = [];
    const places = [T('window 1', '1번 창구'), T('window 2', '2번 창구'), T('table 4 buy-in', '4번 테이블 바이인'), T('ticket redemption kiosk', '티켓 키오스크')];
    for (let i = 0; i < n; i++) {
      const t = r() < 0.5 ? 'in' : 'out'; const a = pick(r, [2500, 3000, 4000, 4800, 5000, 5200, 5500, 6200, 7000, 9900]);
      const w = t === 'in' ? pick(r, [places[0], places[2]]) : pick(r, [places[0], places[1], places[3]]);
      kinds.push({ t, a, where: w });
    }
    if (r() < 0.15) kinds[0] = { t: kinds[0].t, a: 10000, where: kinds[0].where };
    const cin = kinds.filter(k => k.t === 'in').reduce((s, k) => s + k.a, 0); const cout = kinds.filter(k => k.t === 'out').reduce((s, k) => s + k.a, 0);
    const due = cin > 10000 || cout > 10000;
    const list = (ko: boolean) => kinds.map(k => `${k.t === 'in' ? (ko ? '현금 입금' : 'cash in') : (ko ? '현금 출금' : 'cash out')} ${$(k.a)} (${ko ? k.where.ko : k.where.en})`).join(', ');
    return Q(T(`${name}, one gaming day: ${list(false)}. CTR due?`, `${name}, 한 게이밍 데이: ${list(true)}. CTR 대상인가?`),
      [T(due ? 'Yes' : 'No', due ? '그렇다' : '아니다'), T(due ? 'No' : 'Yes', due ? '아니다' : '그렇다')], 0,
      T(`Cash in totals ${$(cin)}, cash out ${$(cout)}, added separately; the line is more than $10,000.`, `입금 합계 ${$(cin)}, 출금 합계 ${$(cout)}, 따로 합산. 기준은 1만 달러 초과.`));
  },
};

export const REGULATORS: Lesson = {
  id: 'regulators', module: 'house', title: T('The Board and the Commission', '보드와 커미션'),
  explain: [
    T('Nevada splits the job: the Gaming Control Board investigates, audits and enforces; the Gaming Commission decides licenses and discipline. When the Board files a complaint, most cases end in a stipulation for settlement, usually a fine plus required fixes, which the Commission accepts or rejects in a public meeting.', '네바다는 일을 나눈다. 게이밍 컨트롤 보드는 조사·감사·집행을 하고, 게이밍 커미션은 라이선스와 징계를 결정한다. 보드가 소장을 내면 대부분은 합의서(보통 벌금과 시정 조치)로 끝나고, 커미션이 공개 회의에서 승인하거나 거부한다.'),
    T('Money is licensed too. Owners of a privately held casino need a license; lenders and other sources of money may be required to be found suitable. Taking over a casino through a loan needs Commission approval.', '돈에도 라이선스가 필요하다. 비상장 카지노의 소유주는 라이선스가 있어야 하고, 대출자와 다른 자금원도 적격 판정을 요구받을 수 있다. 대출을 통해 카지노를 넘겨받는 것도 커미션 승인이 필요하다.'),
  ],
  bank: [
    Q(T('Who files a disciplinary complaint?', '징계 소장을 내는 곳은?'), [T('The Gaming Control Board', '게이밍 컨트롤 보드'), T('The casino’s own compliance officer', '카지노 자체 준법 책임자'), T('The casino', '카지노'), T('The Gaming Commission itself', '게이밍 커미션 자체')], 0, T('The Board investigates; the Commission decides.', '보드가 조사하고, 커미션이 결정한다.')),
    Q(T('A stipulation for settlement is…', '합의서(stipulation)란?'), [T('An agreed resolution the Commission can accept or reject', '커미션이 승인하거나 거부할 수 있는 합의된 해결안'), T('A fine the Board sets on its own, without a hearing', '청문회 없이 보드가 정하는 벌금'), T('A private deal that skips the Commission', '커미션을 거치지 않는 사적 합의'), T('A players club rule', '플레이어스 클럽 규칙')], 0, T('If rejected, the case goes to a full hearing.', '거부되면 정식 청문으로 간다.')),
    Q(T('Where does the Commission decide?', '커미션은 어디서 결정하나?'), [T('In a public meeting', '공개 회의에서'), T('In secret', '비공개로'), T('In a closed session, results mailed later', '비공개 회의, 결과는 나중에 우편으로'), T('At the casino', '카지노에서')], 0, T('Agendas and dispositions are published.', '안건과 결과가 공개된다.')),
    Q(T('To own 5% of the Silver Lantern, Lottie needs…', '실버 랜턴 지분 5%를 가지려면 로티에게 필요한 것은?'), [T('A gaming license after a background investigation', '신원 조사를 거친 게이밍 라이선스'), T('Only her father’s signature as a family owner', '가족 소유주인 아버지의 서명만'), T('A players card', '플레이어스 카드'), T('Her father’s permission', '아버지의 허락')], 0, T('Applicants pay for their own investigation.', '신청자가 조사 비용을 낸다.')),
    Q(T('Why won’t Mr. Lau simply lend the Lantern money?', '라우 선생님은 왜 그냥 돈을 빌려주지 않나?'), [T('A lender may have to be found suitable by the Commission', '대출자도 커미션의 적격 판정을 요구받을 수 있다'), T('It is illegal for foreigners to visit', '외국인 방문이 불법이라'), T('Foreign citizens may not invest in Nevada casinos', '외국인은 네바다 카지노에 투자할 수 없다'), T('Banks forbid it', '은행이 금지해서')], 0, T('Money that runs a casino gets checked.', '카지노를 움직이는 돈은 검증받는다.')),
    Q(T('Meridian bought the note. To take the Lantern if the covenant fails, it needs…', '메리디언이 대출 채권을 샀다. 약정이 깨졌을 때 랜턴을 가져가려면?'), [T('Commission approval', '커미션 승인'), T('Nothing', '아무것도'), T('Lottie’s signature', '로티의 서명'), T('A players club card', '플레이어스 카드')], 0, T('Foreclosing on gaming interests needs approval.', '게이밍 지분 압류는 승인이 필요하다.')),
    Q(T('What helped the Lantern most at the hearing?', '청문회에서 랜턴에 가장 도움이 된 것은?'), [T('The self-report and a corrective plan already working', '자진 신고와 이미 돌아가는 시정 계획'), T('Family money paid in before the hearing', '청문회 전에 넣은 가족의 돈'), T('Blaming Carmen', '카르멘 탓하기'), T('A long speech from the owner about the family’s history', '가족 역사에 대한 소유주의 긴 연설')], 0, T('Regulators reward cooperation.', '규제 당국은 협조를 참작한다.')),
    Q(T('Nevada’s gaming tax is paid on…', '네바다 게이밍 세금은 무엇에 매기나?'), [T('Gross gaming revenue (win), monthly', '총 게이밍 수입(윈), 매달'), T('Visitors', '방문객 수'), T('Profit', '이익'), T('Drop, the cash put on the tables, weekly', '드롭, 테이블에 들어온 현금, 매주')], 0, T('Graduated: 3.5%, 4.5%, 6.75%.', '누진: 3.5%, 4.5%, 6.75%.')),
    Q(T('Who checks the cage’s multiple transaction logs?', '케이지의 다중 거래 기록을 점검하는 건?'), [T('Board agents', '보드 요원'), T('The cocktail servers', '칵테일 서버'), T('The players club', '플레이어스 클럽'), T('Nobody', '아무도')], 0, T('Helen Park’s visit.', '헬렌 박의 방문.')),
    Q(T('If the Commission rejects a stipulation…', '커미션이 합의서를 거부하면?'), [T('The case goes to a full hearing', '정식 청문으로 간다'), T('The casino closes that day', '그날 카지노가 문을 닫는다'), T('The fine doubles automatically', '벌금이 자동으로 두 배'), T('Nothing happens', '아무 일도 없다')], 0, T('The stipulation is withdrawn.', '합의서는 철회된다.')),
  ],
};

export const PRICE_TAG: Lesson = {
  id: 'price_tag_casino', module: 'house', title: T('The Price Tag Casino', '가격표 카지노'),
  explain: [
    T('Lottie’s idea: post what each game costs. The percentage, and what it means in dollars per hour at the minimum bet: bet × decisions per hour × edge. Cheap games bring people in; the fun, pricey ones still pay the light bill; and nobody leaves feeling cheated.', '로티의 생각: 게임마다 값을 붙인다. 퍼센트, 그리고 최소 베팅으로 시간당 몇 달러인지: 베팅 × 시간당 결정 수 × 엣지. 싼 게임이 사람을 데려오고, 재미있고 비싼 게임이 여전히 전기세를 내고, 아무도 속았다는 기분으로 떠나지 않는다.'),
  ],
  bank: [
    Q(T('Three things on every Lantern plate:', '랜턴 명판마다 적힌 세 가지는?'), [T('What it pays, the edge, the cost per hour at the minimum', '배당, 엣지, 최소 베팅 시 시간당 비용'), T('The dealer’s name, the time, the weather', '딜러 이름, 시간, 날씨'), T('The minimum, the maximum and the dealer on duty', '최소, 최대, 근무 중인 딜러'), T('The jackpot, the logo and the dealer’s name', '잭팟, 로고, 딜러 이름')], 0, T('Price in percent and in dollars.', '퍼센트와 달러로 된 가격.')),
  ],
  generate: r => {
    const g = pick(r, [{ n: T('3:2 blackjack', '3:2 블랙잭'), e: 0.0043, h: 80 }, { n: T('craps with full 10x odds (per pass-line unit)', '10배 오즈 크랩스 (패스 라인 단위당)'), e: 0.0141, h: 30 }, { n: T('double-zero roulette', '더블 제로 룰렛'), e: 0.0526, h: 40 }, { n: T('9/6 Jacks or Better, $1.25 a hand', '9/6 잭스 오어 베터, 판당 $1.25'), e: 0.0046, h: 600 }, { n: T('live keno, $5 a game', '라이브 키노, 게임당 $5'), e: 0.27, h: 8 }]);
    const bet = g.n.en.includes('Jacks') ? 1.25 : g.n.en.includes('keno') ? 5 : pick(r, [5, 10, 25]);
    const c = Math.round(bet * g.h * g.e * 100) / 100;
    return Q(T(`Price plate for ${g.n.en}: ${$(bet)} a decision, about ${g.h} decisions an hour, edge ${pct(g.e)}. Cost per hour?`, `${g.n.ko} 가격 명판: 결정당 ${$(bet)}, 시간당 약 ${g.h}번, 엣지 ${pct(g.e)}. 시간당 비용은?`),
      money4(c, [c * 2, c / 2, bet * g.e, bet * g.h * 0.01]), 0, T(`${bet} × ${g.h} × ${pct(g.e)}.`, `${bet} × ${g.h} × ${pct(g.e)}.`));
  },
};

export const PART6_LESSONS: Lesson[] = [LEDGER, HOLD_EDGE, SIX_FIVE_HOUSE, SURVEILLANCE, PAST_POST, CASH_REPORTING, REGULATORS, PRICE_TAG];
