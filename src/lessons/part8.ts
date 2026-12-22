// 8부 레슨 7개: 문제 도박 대응 의무, 시간당 비용, 테이블 예의, 도박사의 파산, 네바다 라이선스, 세션 한도, 하우스가 이기는 이유.
// 출처는 src/story/part8.ts 머리말. 엣지는 이 게임의 엔진 계산값(실버 랜턴 3:2 0.43%, 6:5 2.03% 등).
import { Lesson, Question, Text, spread } from './types';

const T = (en: string, ko: string): Text => ({ en, ko });
const Q = (q: Text, choices: Text[], answer: number, why: Text): Question => ({ q, choices, answer, why });
const $ = (n: number) => '$' + (Math.abs(n - Math.round(n)) < 0.005 ? Math.round(n).toLocaleString('en-US') : n.toFixed(2));
const pick = <X,>(r: () => number, a: X[]) => a[Math.floor(r() * a.length)];
const same = (s: string) => T(s, s);
const pct0 = (x: number) => (x * 100 < 1 ? (x * 100).toFixed(1) : Math.round(x * 100).toString()) + '%';
function opts(right: string, wrong: string[]): Text[] { return [right, ...[...new Set(wrong.filter(w => w !== right))].sort(() => Math.random() - 0.5).slice(0, 3)].map(same); }

export const RG_PROGRAMS: Lesson = {
  id: 'rg_programs', module: 'house', title: T('What a Casino Must Do About Problem Gambling', '카지노가 문제 도박에 대해 해야 하는 일'),
  explain: [
    T('Nevada Regulation 5.170 requires every licensee to post or provide material on the nature and symptoms of problem gambling, with a toll-free helpline number, in gaming and cage areas and near cash machines in gaming areas. Employees who deal directly with patrons on the floor must be trained; they are not required to identify problem gamblers.', '네바다 규정 5.170은 모든 라이선시에게 문제 도박의 성격과 증상, 무료 상담 전화번호를 담은 자료를 게이밍 구역과 케이지, 게이밍 구역의 현금 인출기 근처에 두게 한다. 플로어에서 손님을 직접 대하는 직원은 교육을 받아야 하지만, 문제 도박자를 가려낼 의무는 없다.'),
    T('A licensee that issues credit, cashes checks or sends direct mail must also offer a self-limit program: a patron can bar themselves from credit, check cashing and mailings. The national helpline is 1-800-MY-RESET; 1-800-522-4700 also still works (call, text or chat, 24/7).', '크레딧을 주거나 수표를 바꿔 주거나 우편 마케팅을 하는 라이선시는 자기 제한 프로그램도 두어야 한다. 손님은 크레딧, 수표 교환, 우편물을 스스로 끊을 수 있다. 미국 전국 상담 전화는 1-800-MY-RESET, 1-800-522-4700도 계속 연결된다(전화·문자·채팅, 24시간). 한국은 1336.'),
  ],
  bank: [
    Q(T('Where must the problem-gambling material and helpline number be?', '문제 도박 자료와 상담 전화번호는 어디에 있어야 하나?'), [T('Gaming areas, cage areas, and near cash machines in gaming areas', '게이밍 구역, 케이지, 게이밍 구역의 현금 인출기 근처'), T('Only on the website and in the players club booklet', '웹사이트와 플레이어스 클럽 책자에만'), T('Only at the hotel front desk and in the rooms', '호텔 프런트와 객실에만'), T('Only in the restrooms', '화장실에만')], 0, T('Regulation 5.170(2).', '규정 5.170(2).')),
    Q(T('Which employees must be trained?', '누가 교육을 받아야 하나?'), [T('Employees who deal directly with patrons in gaming areas', '게이밍 구역에서 손님을 직접 대하는 직원'), T('Only cage cashiers who handle credit and checks', '크레딧과 수표를 다루는 케이지 직원만'), T('Only security', '보안 요원만'), T('Only managers and the security team', '관리자와 보안팀만')], 0, T('Dealers, floor staff, cage, slot attendants…', '딜러, 플로어 직원, 케이지, 슬롯 직원…')),
    Q(T('Must a dealer identify problem gamblers?', '딜러가 문제 도박자를 가려내야 하나?'), [T('No; training covers symptoms and where to find help', '아니다. 교육은 증상과 도움을 찾는 곳을 다룬다'), T('Yes, and report them', '그렇다, 신고해야 한다'), T('Only on weekends', '주말에만'), T('Yes, and refuse them service at the table', '그렇다, 그리고 테이블에서 거절한다')], 0, T('The rule says employees are not required to identify problem gamblers.', '규정은 직원이 문제 도박자를 가려낼 의무는 없다고 한다.')),
    Q(T('A self-limit program lets a patron bar themselves from…', '자기 제한 프로그램으로 손님이 끊을 수 있는 것은?'), [T('Credit, check cashing and direct mail', '크레딧, 수표 교환, 우편물'), T('Comps on food, but not on rooms', '식사 콤프만, 객실은 빼고'), T('Entering Nevada', '네바다 입국'), T('Comps on food only', '음식 콤프만')], 0, T('For licensees that offer those privileges.', '그런 혜택을 주는 라이선시에 해당한다.')),
    Q(T('Which casinos need the self-limit program?', '자기 제한 프로그램이 필요한 카지노는?'), [T('Those that issue credit, cash checks or send direct mail', '크레딧을 주거나 수표를 바꾸거나 우편 마케팅을 하는 곳'), T('Only casinos with more than 100 tables', '테이블 100개 넘는 곳만'), T('Only casinos with more than 100 table games', '테이블 게임이 100개 넘는 카지노만'), T('Only casinos that run a sportsbook or online games', '스포츠북이나 온라인 게임을 하는 곳만')], 0, T('Regulation 5.170(4).', '규정 5.170(4).')),
    Q(T('The National Problem Gambling Helpline number is…', '미국 전국 문제 도박 상담 전화번호는?'), [same('1-800-MY-RESET'), same('911'), same('1-800-777-7777'), same('411')], 0, T('Adopted in January 2026. The older 1-800-522-4700 still connects.', '2026년 1월에 정해졌다. 예전 번호 1-800-522-4700도 계속 연결된다.')),
    Q(T('If a licensee never sets up these programs, it is…', '라이선시가 이 프로그램을 만들지 않으면?'), [T('An unsuitable method of operation, grounds for discipline', '부적합한 운영 방식, 징계 사유'), T('Fine if profits are high', '이익이 크면 괜찮다'), T('A paperwork issue handled with a warning letter', '경고 편지로 끝나는 서류 문제'), T('Fine if the casino’s profits are high', '카지노 이익이 크면 괜찮다')], 0, T('Regulation 5.170(6).', '규정 5.170(6).')),
    Q(T('A customer asks the cage for the helpline. Best response?', '손님이 케이지에서 상담 전화를 묻는다. 가장 좋은 대응은?'), [T('Give the card with the number, kindly and without questions', '번호가 적힌 카드를 친절하게, 캐묻지 않고 건넨다'), T('Offer free play so they can leave on a good note', '기분 좋게 떠나도록 프리 플레이를 준다'), T('Call security', '보안을 부른다'), T('Ask how much they lost so you can help', '도우려고 얼마 잃었는지 묻는다')], 0, T('Dignity first.', '존중이 먼저.')),
    Q(T('Signs near the ATM matter because…', '현금 인출기 근처 안내가 중요한 이유는?'), [T('That is where people go to get more money than they planned', '계획보다 많은 돈을 꺼내러 가는 곳이기 때문'), T('ATM fees are high, so signs must warn about them', 'ATM 수수료가 높아서 경고해야 한다'), T('ATMs are illegal', '인출기가 불법이라서'), T('Nobody uses ATMs', '아무도 안 써서')], 0, T('The moment of chasing is the moment to see the number.', '추격하는 순간이 번호를 볼 순간이다.')),
    Q(T('Free lessons for first-timers are…', '처음 온 손님을 위한 무료 강습은?'), [T('Something real Strip resorts offer, too', '실제 스트립 리조트도 하는 일'), T('Illegal in Nevada', '네바다에서 불법'), T('Required by law', '법적 의무'), T('Not allowed: casinos may not teach the games', '금지: 카지노는 게임을 가르칠 수 없다')], 0, T('People who understand a game come back.', '게임을 이해한 사람은 다시 온다.')),
  ],
};

/** 시간당 비용 문제에 쓰는 게임: 판 수는 대략, 엣지는 엔진 계산값 */
const GAMES = [
  { n: T('3:2 blackjack (basic strategy)', '3:2 블랙잭(기본 전략)'), h: 80, e: 0.0043 },
  { n: T('6:5 blackjack', '6:5 블랙잭'), h: 80, e: 0.0203 },
  { n: T('double-zero roulette', '더블 제로 룰렛'), h: 40, e: 0.0526 },
  { n: T('triple-zero roulette', '트리플 제로 룰렛'), h: 40, e: 0.0769 },
  { n: T('baccarat, Banker', '바카라 뱅커'), h: 70, e: 0.0106 },
  { n: T('craps pass line, no odds', '오즈 없는 크랩스 패스 라인'), h: 30, e: 0.0141 },
  { n: T('a slot machine holding 10%', '홀드 10% 슬롯'), h: 600, e: 0.10 },
  { n: T('9/6 Jacks or Better, perfect play', '9/6 잭스 오어 베터 완벽 플레이'), h: 600, e: 0.0046 },
];
export const GAME_COST: Lesson = {
  id: 'game_cost', module: 'house', title: T('What a Game Costs per Hour', '게임의 시간당 비용'),
  explain: [
    T('Average cost per hour = bet × decisions per hour × house edge. A small edge on a fast game can cost more than a big edge on a slow one, and a machine at a dollar a spin can cost more than a ten-dollar table.', '시간당 평균 비용 = 베팅 × 시간당 판 수 × 하우스 엣지. 빠른 게임의 작은 엣지가 느린 게임의 큰 엣지보다 비쌀 수 있고, 한 번에 1달러짜리 기계가 10달러짜리 테이블보다 비쌀 수 있다.'),
    T('It is an average. Any single night can be much better or much worse; over many nights the average wins.', '평균일 뿐이다. 어느 하룻밤은 훨씬 좋거나 훨씬 나쁠 수 있다. 밤이 많아지면 평균이 이긴다.'),
  ],
  bank: [
    Q(T('Which usually costs more per hour: $10 at 3:2 blackjack or $1 a spin on a 10% slot?', '시간당 더 비싼 쪽은 보통? 3:2 블랙잭 $10, 아니면 홀드 10% 슬롯 한 번에 $1?'), [T('The slot: about $60 against about $3.40', '슬롯: 약 $60 대 약 $3.40'), T('Neither costs anything', '둘 다 비용 없다'), T('They cost the same', '같다'), T('The blackjack: about $60 against about $3.40', '블랙잭: 약 $60 대 약 $3.40')], 0, T('600 spins × $1 × 10% vs 80 × $10 × 0.43%.', '600번 × $1 × 10% 대 80 × $10 × 0.43%.')),
  ],
  generate: r => {
    const g = pick(r, GAMES); const bet = g.h >= 600 ? pick(r, [0.5, 1, 1.25, 2, 3, 5]) : pick(r, [5, 10, 15, 25, 50, 100]);
    const c = bet * g.h * g.e;
    return Q(T(`${g.n.en}: ${$(bet)} a bet, about ${g.h} decisions an hour, edge ${(g.e * 100).toFixed(2)}%. Average cost per hour?`, `${g.n.ko}: 한 번에 ${$(bet)}, 시간당 약 ${g.h}번, 엣지 ${(g.e * 100).toFixed(2)}%. 시간당 평균 비용은?`),
      [$(c), ...spread(c, [c * 10, c / 10, bet * g.e, c * 2, c / 2, c * 3]).map($)].map(same), 0, T(`${$(bet)} × ${g.h} × ${(g.e * 100).toFixed(2)}% = ${$(c)}.`, `${$(bet)} × ${g.h} × ${(g.e * 100).toFixed(2)}% = ${$(c)}.`));
  },
};

export const TABLE_MANNERS: Lesson = {
  id: 'table_manners', module: 'house', title: T('Table Manners for First-Timers', '처음 온 손님의 테이블 예의'),
  explain: [
    T('Lay cash on the felt to buy in; the dealer never takes anything from your hand. Once the game is in motion, hands off your bet. Signal hits and stands with your hand, because the cameras record every decision.', '바이인은 현금을 펠트에 놓는다. 딜러는 손에서 아무것도 받지 않는다. 게임이 시작되면 베팅에 손대지 않는다. 카메라가 모든 결정을 기록하니 히트·스탠드는 손짓으로 한다.'),
    T('Ask questions; dealers are paid to answer. Tipping is customary when you are treated well, never required. Read the sign before you sit: limits, payouts and rules are all there.', '물어보라. 딜러는 답하는 것도 일이다. 대접을 잘 받으면 팁을 주는 게 관례지만 의무는 아니다. 앉기 전에 표지판을 읽는다. 한도, 배당, 규칙이 다 거기 있다.'),
  ],
  bank: [
    Q(T('How do you buy in at a table?', '테이블에서 어떻게 바이인하나?'), [T('Lay the cash on the felt', '현금을 펠트에 놓는다'), T('Hand it to the dealer', '딜러에게 건넨다'), T('Throw it to the dealer', '딜러에게 던진다'), T('Ask the pit boss to carry it', '피트 보스에게 가져다 달라고 한다')], 0, T('Everything goes on the table, where cameras can see.', '모든 것은 카메라가 보는 테이블 위로.')),
    Q(T('At blackjack dealt face up, how do you ask for a hit?', '앞면으로 돌리는 블랙잭에서 히트는 어떻게?'), [T('Tap the felt behind your cards', '카드 뒤 펠트를 두드린다'), T('Say it only', '말로만 한다'), T('Touch the cards', '카드를 만진다'), T('Say “hit” out loud; that is all', '“히트”라고 말한다, 그게 전부')], 0, T('Hand signals are recorded by cameras.', '손짓은 카메라에 기록된다.')),
    Q(T('And to stand?', '스탠드는?'), [T('Wave your hand flat over your cards', '손바닥을 펴서 카드 위로 흔든다'), T('Tap twice', '두 번 두드린다'), T('Tap the felt twice behind the cards', '카드 뒤 펠트를 두 번 두드린다'), T('Push the cards away', '카드를 민다')], 0, T('A flat wave means stand.', '편 손 흔들기가 스탠드.')),
    Q(T('After the dice are out at craps, you may…', '크랩스에서 주사위가 나간 뒤에는?'), [T('Not touch your bet', '베팅을 건드리지 않는다'), T('Add chips to a winning bet', '이긴 베팅에 칩을 더한다'), T('Move your bet', '베팅을 옮긴다'), T('Pick up the dice', '주사위를 집는다')], 0, T('Hands off while the game is in motion.', '게임 중에는 손을 뗀다.')),
    Q(T('Tipping the dealer is…', '딜러 팁은?'), [T('Customary when treated well, never required', '대접이 좋으면 관례, 의무는 아니다'), T('Required by law', '법적 의무'), T('Forbidden', '금지'), T('Required at every table by house rules', '하우스 규칙상 모든 테이블에서 의무')], 0, T('Your call.', '당신 선택.')),
    Q(T('Before you sit at a table, read…', '테이블에 앉기 전에 읽을 것은?'), [T('The sign: limits, payouts, rules', '표지판: 한도, 배당, 규칙'), T('The last ten results', '최근 결과 10개'), T('The dealer’s name tag only', '딜러 이름표만'), T('Nothing', '없음')], 0, T('Lottie learned this one the hard way.', '로티는 이걸 비싸게 배웠다.')),
    Q(T('A dealer explains a rule you didn’t know. That is…', '딜러가 몰랐던 규칙을 설명해 준다. 그것은?'), [T('Part of the job; ask freely', '일의 일부. 마음껏 물어라'), T('A trick', '속임수'), T('A sign to leave', '떠나라는 신호'), T('Against the rules; dealers may not coach', '규칙 위반, 딜러는 코치할 수 없다')], 0, T('A good dealer wants you to understand the game.', '좋은 딜러는 손님이 게임을 이해하길 바란다.')),
    Q(T('You want to leave a blackjack table with your chips. You…', '블랙잭 테이블에서 칩을 들고 일어나려 한다.'), [T('Ask to color up, then take the chips to the cage', '큰 칩으로 바꿔 달라고 한 뒤 케이지로 가져간다'), T('Leave them on the table', '테이블에 두고 간다'), T('Hand them to the dealer', '딜러에게 준다'), T('Hand the chips to the dealer to cash them', '환전하라고 딜러에게 칩을 건넨다')], 0, T('Fewer, bigger chips are easier to carry and count.', '적고 큰 칩이 들고 세기 쉽다.')),
    Q(T('Your cell phone at a blackjack table should…', '블랙잭 테이블에서 휴대폰은?'), [T('Stay off the layout; no apps that track the game', '레이아웃에서 치운다. 게임을 추적하는 앱은 안 된다'), T('Count cards', '카드를 센다'), T('Record the cards', '카드를 녹화'), T('Lie face up on the felt where you can see it', '보이게 펠트 위에 앞면으로 둔다')], 0, T('Devices that track play are a felony in Nevada.', '플레이를 추적하는 기기는 네바다에서 중죄.')),
    Q(T('Basic strategy says hit 16 against a 10. A first-timer feels it is wrong. You tell them…', '기본 전략은 10을 상대로 16에 히트하라고 한다. 처음 온 손님이 틀린 것 같다고 느낀다.'), [T('It feels bad and it is still right; it loses less over time', '기분은 나쁘지만 그래도 맞다. 길게 보면 덜 잃는다'), T('Do what feels right', '느낌대로 하라'), T('Follow the feeling; the chart is only an average', '느낌대로, 표는 평균일 뿐이다'), T('Always stand on 16; the dealer may bust', '16은 언제나 스탠드, 딜러가 버스트할 수 있다')], 0, T('Both choices are bad; hitting is less bad.', '둘 다 나쁘지만 히트가 덜 나쁘다.')),
  ],
};

/** 짝수 배당 베팅 i단위로 시작해 n단위에 먼저 닿을 확률 (p: 한 판 이길 확률) */
export function reachProb(p: number, i: number, n: number): number {
  if (Math.abs(p - 0.5) < 1e-12) return i / n;
  const r = (1 - p) / p; return (1 - r ** i) / (1 - r ** n);
}
export const GAMBLERS_RUIN: Lesson = {
  id: 'gamblers_ruin', module: 'house', title: T('Bold Play and Small Bets', '대담한 베팅과 작은 베팅'),
  explain: [
    T('If your only goal is to turn a stake into a bigger one in a game with a house edge, the best chance comes from the fewest, biggest bets. Each extra bet is another chance for the edge to work. $300 to $600 on red in double-zero roulette: one bet, 47.4%. Ten-dollar bets: about 4%.', '하우스 엣지가 있는 게임에서 목표가 오직 돈을 불리는 것이라면, 가장 적고 큰 베팅이 가장 확률이 높다. 베팅 하나가 늘 때마다 엣지가 일할 기회가 하나 는다. 더블 제로 룰렛 레드로 $300를 $600로: 한 번에 47.4%, $10씩이면 약 4%.'),
    T('Small bets don’t improve your odds; they buy time. If you came for a long, fun night, buy time on purpose, with a budget. If you came to double your money, the casino is the wrong place to try.', '작은 베팅은 확률을 높여 주지 않는다. 시간을 산다. 길고 즐거운 밤을 원했다면 예산을 정하고 일부러 시간을 사라. 돈을 두 배로 만들려고 왔다면, 카지노는 시도하기에 맞지 않는 곳이다.'),
  ],
  bank: [
    Q(T('Small bets in a game with a house edge…', '하우스 엣지가 있는 게임의 작은 베팅은?'), [T('Buy time, not better odds', '더 나은 확률이 아니라 시간을 산다'), T('Guarantee a win', '승리를 보장한다'), T('Remove the edge', '엣지를 없앤다'), T('Double your chance to win', '이길 확률을 두 배로')], 0, T('The edge works on every bet.', '엣지는 모든 베팅에 작용한다.')),
  ],
  generate: r => {
    const g = pick(r, [{ n: T('red at double-zero roulette', '더블 제로 룰렛 레드'), p: 18 / 38 }, { n: T('the craps pass line', '크랩스 패스 라인'), p: 244 / 495 }, { n: T('red at single-zero roulette', '싱글 제로 룰렛 레드'), p: 18 / 37 }]);
    const stake = pick(r, [100, 200, 300, 500]); const unit = pick(r, [stake, stake / 2, 10, 20, 25].filter(u => stake % u === 0));
    const i = stake / unit; const pr = reachProb(g.p, i, 2 * i);
    const fmt = (x: number) => pct0(x);
    return Q(T(`You have ${$(stake)} and stop at ${$(stake * 2)} or $0, betting ${$(unit)} at a time on ${g.n.en}. Chance of reaching ${$(stake * 2)}?`, `${$(stake)}을 가지고 ${$(stake * 2)} 또는 $0에서 멈춘다. ${g.n.ko}에 한 번에 ${$(unit)}씩. ${$(stake * 2)}에 닿을 확률은?`),
      [fmt(pr), ...spread(pr, [pr / 2, pr / 4, pr * 0.7, Math.min(0.99, pr * 2), Math.min(0.5, pr + 0.2), 0.5, g.p], pr >= 0.01 ? 0.01 : 0.001).map(fmt)].map(same), 0,
      T(i === 1 ? 'One bet: exactly the chance of winning it.' : `${i} units to reach ${2 * i}: the edge gets ${i === 1 ? 1 : 'many'} chances. Fewer, bigger bets give a better chance.`, i === 1 ? '한 번이면 그 판을 이길 확률 그대로.' : `${i}단위로 ${2 * i}단위까지: 엣지가 여러 번 일한다. 적고 큰 베팅일수록 확률이 높다.`));
  },
};

export const NV_LICENSING: Lesson = {
  id: 'nv_licensing', module: 'house', title: T('Who May Own a Casino', '누가 카지노를 소유할 수 있나'),
  explain: [
    T('In Nevada, owning even a small share of a privately held casino requires a license. The Gaming Control Board investigates the applicant, who pays the cost, and recommends approval or denial. The Gaming Commission makes the final decision in a public meeting.', '네바다에서는 비상장 카지노의 작은 지분이라도 가지려면 라이선스가 필요하다. 게이밍 컨트롤 보드가 신청자를 조사하고(비용은 신청자가 낸다) 승인이나 거부를 권고한다. 최종 결정은 게이밍 커미션이 공개 회의에서 한다.'),
    T('If the Board recommends denial, the Commission can still grant the license, but only by a unanimous vote of the members present. The Commission must act within 120 days after the Board’s recommendation is presented.', '보드가 거부를 권고해도 커미션은 허가할 수 있지만 출석 위원 만장일치여야 한다. 커미션은 보드의 권고가 올라온 뒤 120일 안에 결정해야 한다.'),
  ],
  bank: [
    Q(T('Who investigates a license applicant?', '라이선스 신청자를 조사하는 곳은?'), [T('The Gaming Control Board', '게이밍 컨트롤 보드'), T('The casino itself', '카지노 자신'), T('The county sheriff only', '카운티 보안관만'), T('Nobody', '아무도')], 0, T('NRS 463.210.', 'NRS 463.210.')),
    Q(T('Who pays for the investigation?', '조사 비용은 누가 내나?'), [T('The applicant', '신청자'), T('The state', '주 정부'), T('The casino’s customers', '카지노 손님'), T('Nobody; it is free', '무료')], 0, T('A deposit comes before the investigation starts.', '조사 전에 예치금을 낸다.')),
    Q(T('Who makes the final decision on a license?', '라이선스의 최종 결정은 누가?'), [T('The Gaming Commission', '게이밍 커미션'), T('The Board alone', '보드 단독'), T('The governor', '주지사'), T('The applicant’s family', '신청자 가족')], 0, T('The Board recommends; the Commission decides.', '보드는 권고, 커미션은 결정.')),
    Q(T('The Board recommends denial. Can the Commission still approve?', '보드가 거부를 권고했다. 커미션이 그래도 승인할 수 있나?'), [T('Yes, but only unanimously among members present', '있다, 하지만 출석 위원 만장일치로만'), T('No, never', '절대 없다'), T('No, a denial ends it', '아니다, 거부 권고로 끝난다'), T('Yes, by a simple majority of the members', '그렇다, 위원 과반수로')], 0, T('NRS 463.220.', 'NRS 463.220.')),
    Q(T('How long does the Commission have after the Board’s recommendation?', '보드 권고 뒤 커미션의 결정 기한은?'), [T('120 days', '120일'), T('7 days', '7일'), T('5 years', '5년'), T('No limit', '제한 없음')], 0, T('Failing to act in time counts as approval.', '기한 안에 결정하지 않으면 승인으로 본다.')),
    Q(T('To own 5% of a privately held Nevada casino you need…', '비상장 네바다 카지노 지분 5%를 가지려면?'), [T('A gaming license', '게이밍 라이선스'), T('Nothing special', '특별한 것 없음'), T('A dealer card', '딜러 카드'), T('A players club card', '플레이어 클럽 카드')], 0, T('Owners of privately held casinos must be licensed.', '비상장 카지노 소유주는 라이선스가 필요하다.')),
    Q(T('A lender to a casino may be required to…', '카지노에 돈을 빌려주는 사람은?'), [T('Be found suitable, like an owner', '소유주처럼 적격 판정을 받아야 할 수 있다'), T('Do nothing', '아무것도 안 한다'), T('Nothing, since lenders don’t own anything', '아무것도, 대출자는 소유하지 않으니까'), T('Pay gaming tax', '게이밍 세금을 낸다')], 0, T('Mr. Lau knew this in Part 6.', '6부에서 라우 선생님은 이걸 알았다.')),
    Q(T('Increasing a licensed share from 5% to 20% generally needs…', '라이선스 지분을 5%에서 20%로 늘리려면?'), [T('New approval from the regulators', '규제 당국의 새 승인'), T('Only a handshake', '악수만'), T('Only a new contract between the owners', '소유주끼리의 새 계약만'), T('Nothing', '없음')], 0, T('Ownership changes in a licensee are regulated.', '라이선시의 지분 변동은 규제된다.')),
    Q(T('Where is a license decided?', '라이선스는 어디서 결정되나?'), [T('In a public Commission meeting', '커미션 공개 회의'), T('In secret', '비공개'), T('At the casino', '카지노에서'), T('In a closed session at the Board office', '보드 사무실의 비공개 회의')], 0, T('Lottie stood at the counsel table.', '로티는 신청인 자리에 섰다.')),
    Q(T('An old marker, repaid on time, in an applicant’s past is…', '신청자 과거의 기한 내 상환된 마커는?'), [T('Something the Board will find and weigh', '보드가 찾아내 따져 볼 것'), T('Irrelevant', '상관없다'), T('Automatic denial', '자동 거부'), T('Hidden by law once the marker is paid', '마커를 갚으면 법으로 가려진다')], 0, T('Disclosure beats discovery.', '들키기보다 밝히는 게 낫다.')),
  ],
};

export const SESSION_LIMITS: Lesson = {
  id: 'session_limits', module: 'house', title: T('A Plan for One Night', '하룻밤 계획'),
  explain: [
    T('Decide before you sit down: a budget you can afford to lose, a bet size, a time or hand limit. Bring cash; leave cards, credit and the ATM out of it. Write it down if you have to.', '앉기 전에 정한다: 잃어도 괜찮은 예산, 베팅 크기, 시간이나 판 수 한도. 현금을 가져오고 카드, 크레딧, 현금 인출기는 빼 둔다. 필요하면 적어 둔다.'),
    T('A “win goal” is not a strategy; the next hand doesn’t know you are ahead. Chasing losses is the most expensive habit in the building. When the plan says stop, stop. If stopping gets hard, help is free: 1-800-522-4700.', '“목표 수익”은 전략이 아니다. 다음 판은 당신이 앞서 있다는 걸 모른다. 잃은 돈을 쫓는 것은 건물 안에서 가장 비싼 습관이다. 계획이 멈추라고 하면 멈춘다. 멈추기 어려워지면 도움은 무료다: 1-800-522-4700, 한국 1336.'),
  ],
  bank: [
    Q(T('A night’s budget should be…', '하룻밤 예산은?'), [T('Money you can afford to lose', '잃어도 괜찮은 돈'), T('Rent money you hope to double', '두 배를 바라는 월세'), T('Whatever the ATM allows', '인출기가 허락하는 만큼'), T('Your credit limit', '카드 한도')], 0, T('Entertainment money.', '오락비.')),
    Q(T('You are down $300 of a $1,000 budget after 12 of 20 planned hands. You…', '1,000달러 예산 중 300을 잃었고, 계획한 20판 중 12판째다.'), [T('Keep the same bet and finish the plan', '같은 베팅으로 계획을 마친다'), T('Double the bet to get it back', '베팅을 두 배로 올려 되찾는다'), T('Take a marker', '마커를 받는다'), T('Switch to the tie', '타이로 바꾼다')], 0, T('The plan already priced this in.', '계획에 이미 들어 있는 일이다.')),
    Q(T('Credit or an ATM in your plan…', '계획 속 크레딧이나 인출기는?'), [T('Should not be there', '없어야 한다'), T('Is a good backup', '좋은 예비책'), T('Is required', '필수'), T('Lowers the edge', '엣지를 낮춘다')], 0, T('They remove the pause that cash gives you.', '현금이 주는 멈춤을 없앤다.')),
    Q(T('“The shoe is hot, one more shoe.” This is…', '“슈가 뜨거워요, 한 슈만 더.” 이것은?'), [T('The gambler’s fallacy in a nice suit', '멋진 정장을 입은 도박사의 오류'), T('A comp', '콤프'), T('Card counting', '카드 카운팅'), T('Good advice when the cards are running', '카드가 잘 들어올 때 좋은 조언')], 0, T('Past results don’t move future cards in baccarat.', '바카라에서 지난 결과는 다음 카드를 움직이지 않는다.')),
    Q(T('Chasing losses means…', '손실 추격이란?'), [T('Betting more to win back what you lost', '잃은 걸 되찾으려고 더 거는 것'), T('Following the dealer', '딜러를 따라가는 것'), T('Betting less', '덜 거는 것'), T('Following the hottest dealer in the pit', '피트에서 가장 뜨거운 딜러를 따라간다')], 0, T('It raises the bet exactly when your judgment is worst.', '판단력이 가장 나쁠 때 베팅을 올린다.')),
    Q(T('A time limit helps because…', '시간 한도가 도움이 되는 이유는?'), [T('Expected loss grows with every hour played', '예상 손실은 플레이 시간마다 커진다'), T('Casinos close at midnight', '카지노가 자정에 닫아서'), T('It doesn’t', '도움이 안 된다'), T('Dealers get tired and make more mistakes', '딜러가 지쳐서 실수가 늘어난다')], 0, T('Cost per hour × hours.', '시간당 비용 × 시간.')),
    Q(T('Winning early means…', '초반에 이기면?'), [T('Nothing about the next hand; stick to the plan', '다음 판에 대해선 아무 뜻 없음. 계획대로'), T('The shoe favors you, so play until it turns cold', '슈가 내 편이니 식을 때까지 친다'), T('The game is broken', '게임이 고장 났다'), T('You are hot, so raise your bets now', '운이 좋으니 지금 베팅을 올린다')], 0, T('Variance, not skill.', '실력이 아니라 분산.')),
    Q(T('If stopping becomes hard, you can…', '멈추기 어려워지면?'), [T('Call 1-800-MY-RESET, or sign a casino’s self-limit form', '1-800-MY-RESET에 전화하거나 카지노 자기 제한 서류에 서명한다'), T('Play faster', '더 빨리 친다'), T('Switch to a cheaper game until the urge passes', '충동이 지날 때까지 싼 게임으로 바꾼다'), T('Borrow from a friend until the luck turns', '운이 바뀔 때까지 친구에게 빌린다')], 0, T('Help is free and confidential.', '도움은 무료이고 비밀이 지켜진다.')),
    Q(T('Writing the plan on a napkin works because…', '계획을 냅킨에 적는 게 효과가 있는 이유는?'), [T('The decision was made before the emotions arrived', '감정이 오기 전에 결정을 해 두었으니까'), T('Napkins are lucky', '냅킨이 행운이라서'), T('Casinos require it', '카지노가 요구해서'), T('Casinos must honor a written napkin plan', '카지노는 냅킨에 쓴 계획을 존중해야 한다')], 0, T('Pre-commitment.', '사전 약속.')),
    Q(T('The best moment to leave is…', '떠나기 가장 좋은 때는?'), [T('When the plan says so, up or down', '앞서든 뒤처지든 계획이 말할 때'), T('Never', '절대'), T('Only when you are broke', '바닥났을 때만'), T('Only when you are ahead for the night', '그날 밤 앞서 있을 때만')], 0, T('Lottie, Jade Pavilion, hand twenty.', '로티, 제이드 파빌리온, 20판째.')),
  ],
};

/** 표준 정규 누적분포 (아브라모위츠·스티건 근사) */
export function normCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp(-z * z / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}
export const WHY_HOUSE_WINS: Lesson = {
  id: 'why_house_wins', module: 'house', title: T('Why the House Wins', '하우스가 이기는 이유'),
  explain: [
    T('On one bet, luck is huge and the edge is tiny. Over many bets the edge adds up in a straight line, while luck grows only with the square root of the number of bets. That is the law of large numbers, and it is the whole business.', '베팅 하나에서는 운이 크고 엣지는 작다. 베팅이 많아지면 엣지는 직선으로 쌓이지만, 운은 베팅 수의 제곱근만큼만 커진다. 그게 큰 수의 법칙이고, 그게 사업의 전부다.'),
    T('A player can win a night. A casino plays millions of bets, so its result is almost exactly the edge. That is why an honest house can show its prices and still make money.', '손님은 하룻밤을 이길 수 있다. 카지노는 수백만 번을 치니 결과가 거의 정확히 엣지가 된다. 그래서 정직한 하우스는 가격을 보여 주고도 돈을 번다.'),
  ],
  bank: [
    Q(T('Why can a casino show its prices and still make money?', '카지노가 가격을 보여 주고도 돈을 버는 이유는?'), [T('Over millions of bets the result is almost exactly the edge', '수백만 번이면 결과가 거의 정확히 엣지가 된다'), T('The cards are marked', '카드에 표시가 있다'), T('Prices are shown but the real odds are kept secret', '가격은 보여도 진짜 확률은 비밀이다'), T('Most customers never win a single bet', '대부분의 손님은 한 번도 못 이긴다')], 0, T('The law of large numbers.', '큰 수의 법칙.')),
  ],
  generate: r => {
    const g = pick(r, [{ n: T('red at double-zero roulette', '더블 제로 룰렛 레드'), e: 2 / 38 }, { n: T('the craps pass line', '크랩스 패스 라인'), e: 0.0141 }, { n: T('Player at baccarat', '바카라 플레이어'), e: 0.0124 }]);
    const n = pick(r, [10, 100, 1000, 10000, 100000]); const bet = pick(r, [10, 25]);
    if (r() < 0.5) {
      const loss = n * bet * g.e;
      return Q(T(`${n.toLocaleString('en-US')} bets of ${$(bet)} on ${g.n.en} (edge ${(g.e * 100).toFixed(2)}%). Expected loss?`, `${g.n.ko}에 ${$(bet)}씩 ${n.toLocaleString('en-US')}번 (엣지 ${(g.e * 100).toFixed(2)}%). 예상 손실은?`),
        [$(loss), ...spread(loss, [loss * 10, loss / 10, bet * g.e, n * bet, loss * 2]).map($)].map(same), 0, T('Bets × size × edge.', '횟수 × 금액 × 엣지.'));
    }
    const p = normCdf(-g.e * Math.sqrt(n)); // 짝수 배당, 판당 표준편차 약 1단위
    const band = (x: number) => (x > 0.4 ? T('About 45–50%', '약 45~50%') : x > 0.25 ? T('About 30–40%', '약 30~40%') : x > 0.1 ? T('About 10–25%', '약 10~25%') : x > 0.01 ? T('About 1–10%', '약 1~10%') : T('Practically zero', '사실상 0'));
    const all = [T('About 45–50%', '약 45~50%'), T('About 30–40%', '약 30~40%'), T('About 10–25%', '약 10~25%'), T('About 1–10%', '약 1~10%'), T('Practically zero', '사실상 0')];
    const right = band(p); const wrong = all.filter(a => a.en !== right.en);
    const choices = [right, ...wrong.sort(() => Math.random() - 0.5).slice(0, 3)];
    return Q(T(`After ${n.toLocaleString('en-US')} even-money bets on ${g.n.en}, what is the chance a player is ahead?`, `${g.n.ko}에 짝수 배당으로 ${n.toLocaleString('en-US')}번 건 뒤, 손님이 앞서 있을 확률은?`), choices, 0,
      T(`About ${pct0(p)}. Luck shrinks relative to the edge as bets pile up.`, `약 ${pct0(p)}. 베팅이 쌓일수록 운은 엣지에 비해 작아진다.`));
  },
};

export const PART8_LESSONS: Lesson[] = [RG_PROGRAMS, GAME_COST, TABLE_MANNERS, GAMBLERS_RUIN, NV_LICENSING, SESSION_LIMITS, WHY_HOUSE_WINS];
