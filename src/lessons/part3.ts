// 3부 레슨 10개: 빅 톱의 가격, 슬롯 RNG·보유율, 비디오 포커 배당표·듀스, 빙고, 키노·시간당 비용, 슬롯 토너먼트, 전자 테이블.
import { kenoEdge, LIVE_KENO, VIDEO_KENO } from '../games/keno';
import { Lesson, Question, Text, spread } from './types';

const T = (en: string, ko: string): Text => ({ en, ko });
const Q = (q: Text, choices: Text[], answer: number, why: Text): Question => ({ q, choices, answer, why });
const $ = (n: number) => '$' + (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toFixed(2));
const pct = (x: number) => (x * 100).toFixed(2) + '%';
const pick = <X,>(r: () => number, a: X[]) => a[Math.floor(r() * a.length)];
function money4(right: number, wrong0: number[]): Text[] {
  const wrong = spread(right, wrong0, 0.01);
  const u = [...new Set(wrong.map(w => Math.round(w * 100) / 100).filter(w => Math.abs(w - right) > 0.004 && w > 0))].slice(0, 3);
  return [right, ...u].map(v => T($(v), $(v)));
}

export const BIGTOP_VALUE: Lesson = {
  id: 'bigtop_value', module: 'strip', title: T('Cheap Strip, Expensive Rules', '싼 스트립, 비싼 규칙'),
  explain: [
    T('Low minimums and free entertainment are paid for somewhere: usually in the rules. 6:5 blackjack, triple-zero roulette and the Big Six all carry much larger edges than the games downtown.', '낮은 최소 베팅과 공짜 볼거리의 값은 어딘가에서 치른다. 대개 규칙에서. 6:5 블랙잭, 트리플 제로 룰렛, 빅 식스는 다운타운 게임보다 엣지가 훨씬 크다.'),
    T('Read every sign. Compare like with like: the edge on the bet you actually make, times how much and how fast you bet.', '표지판을 전부 읽자. 같은 것끼리 비교하자. 실제로 거는 베팅의 엣지 × 금액 × 속도.'),
  ],
  bank: [
    Q(T('Best bet among these at the Big Top?', '빅 톱의 이 중 가장 좋은 베팅은?'), [T('Craps pass line (1.41%)', '크랩스 패스 라인 (1.41%)'), T('6:5 blackjack (about 2%)', '6:5 블랙잭 (약 2%)'), T('Triple-zero roulette (7.69%)', '트리플 제로 룰렛 (7.69%)'), T('Big Six $1 (11.1%)', '빅 식스 $1 (11.1%)')], 0, T('The pass line is the lowest edge on the floor.', '패스 라인이 플로어에서 엣지가 가장 낮다.')),
    Q(T('Blackjack pays 6 to 5 instead of 3 to 2. On a $15 blackjack you get…', '블랙잭이 3:2 대신 6:5다. $15 블랙잭이면 받는 돈은?'), [T('$18 instead of $22.50', '$22.50 대신 $18'), T('$15 instead of $20', '$20 대신 $15'), T('The same', '똑같다'), T('$30 instead of $22.50', '$22.50 대신 $30')], 0, T('15 × 6/5 = 18; 15 × 3/2 = 22.50.', '15 × 6/5 = 18, 15 × 3/2 = 22.50.')),
    Q(T('About how much does 6:5 with H17 add to the edge compared with a good 3:2 game?', '6:5·H17은 좋은 3:2 게임보다 엣지를 얼마나 올리나?'), [T('About 1.5 percentage points', '약 1.5%포인트'), T('About 0.01 points', '약 0.01%포인트'), T('About 10 points', '약 10%포인트'), T('About 5 percentage points', '약 5%p')], 0, T('Roughly 0.4–0.6% becomes about 2%.', '약 0.4~0.6%가 약 2%가 된다.')),
    Q(T('A party pit has dancers and music. The rules are usually…', '파티 피트엔 댄서와 음악이 있다. 규칙은 보통?'), [T('Worse than the regular pit', '일반 피트보다 나쁘다'), T('Better', '더 좋다'), T('Set by each dealer', '딜러마다 정한다'), T('The same, the music is free', '같다, 음악은 공짜')], 0, T('Entertainment is part of the price.', '볼거리가 가격에 들어 있다.')),
    Q(T('Two blackjack tables, both $15. One pays 3:2, one pays 6:5. Which costs more per hour?', '둘 다 $15 블랙잭. 하나는 3:2, 하나는 6:5. 시간당 더 비싼 쪽은?'), [T('6:5', '6:5'), T('3:2', '3:2'), T('Same', '같다'), T('Depends on the dealer', '딜러에 따라 다르다')], 0, T('Same bet, same speed, higher edge.', '같은 베팅, 같은 속도, 더 높은 엣지.')),
    Q(T('A $5 minimum on a triple-zero wheel versus $15 on a 3:2 blackjack table, betting the minimum. Roughly which loses more per hour (40 spins vs 70 hands)?', '트리플 제로 $5 최소 대 3:2 블랙잭 $15 최소, 최소로 건다. 시간당 더 잃는 쪽은 대략(40스핀 대 70판)?'), [T('Roulette: about $15 vs $6', '룰렛: 약 $15 대 $6'), T('Blackjack: about $30 vs $5', '블랙잭: 약 $30 대 $5'), T('They are equal', '같다'), T('Neither loses', '둘 다 안 잃는다')], 0, T('5 × 40 × 7.69% ≈ $15; 15 × 70 × 0.5% ≈ $5–6.', '5 × 40 × 7.69% ≈ $15, 15 × 70 × 0.5% ≈ $5~6.')),
    Q(T('The cheapest-looking sign is…', '가장 싸 보이는 표지판은?'), [T('Not always the cheapest game', '늘 가장 싼 게임은 아니다'), T('Always a trap', '언제나 함정'), T('Always the best deal in the room', '언제나 그 방에서 가장 좋은 조건'), T('Only for locals', '현지인 전용이다')], 0, T('Minimum bet and price per hour are different things.', '최소 베팅과 시간당 가격은 다르다.')),
    Q(T('Big Six $1 slot edge?', '빅 식스 $1 칸 엣지는?'), [T('11.1%', '11.1%'), T('1.4%', '1.4%'), T('5.3%', '5.3%'), T('25%', '25%')], 0, T('24 of 54 slots pay 1 to 1.', '54칸 중 24칸이 1 대 1.')),
    Q(T('Teddy is happy because…', '테디가 행복한 이유는?'), [T('Happy players tip well', '기분 좋은 손님은 팁을 잘 준다'), T('He sets the rules', '규칙을 정해서'), T('He wins the bets', '베팅을 이겨서'), T('He owns the casino', '카지노 주인이라서')], 0, T('Dealers pool tokes; a cheerful pit tips more.', '딜러는 토크를 모은다. 즐거운 피트가 팁을 더 준다.')),
    Q(T('Best habit in a new casino?', '새 카지노에서 가장 좋은 습관은?'), [T('Walk the floor and read the signs before sitting', '앉기 전에 한 바퀴 돌며 표지판을 읽는다'), T('Sit at the first open seat', '처음 보이는 빈자리에 앉는다'), T('Follow the loudest table', '가장 시끄러운 테이블로 간다'), T('Sit at the table with the most chips on it', '칩이 가장 많이 쌓인 테이블에 앉는다')], 0, T('Rules differ table by table, even in one building.', '같은 건물 안에서도 테이블마다 규칙이 다르다.')),
  ],
};

export const SLOTS_RNG: Lesson = {
  id: 'slots_rng', module: 'machines', title: T('How a Slot Machine Decides', '슬롯이 결과를 정하는 법'),
  explain: [
    T('A random number generator runs constantly. Pressing spin takes the current number; the reels only show the result. No machine is ever “due” or “hot.”', '난수 발생기는 쉬지 않고 돈다. 스핀을 누르면 그 순간의 숫자를 쓴다. 릴은 결과를 보여 줄 뿐이다. 기계가 “터질 때”나 “뜨거울 때”는 없다.'),
    T('Nevada requires approved software; changing a machine’s program needs regulator involvement. Near misses and wins smaller than the bet (“losses disguised as wins”) are designed to feel exciting.', '네바다는 승인된 소프트웨어만 쓰게 하고, 프로그램을 바꾸려면 규제 당국이 관여해야 한다. 아슬아슬한 빗나감과 베팅보다 작은 당첨(“승리로 위장한 손실”)은 흥분되게 만들어져 있다.'),
  ],
  bank: [
    Q(T('When is a spin’s result decided?', '스핀 결과는 언제 정해지나?'), [T('When you press spin', '스핀을 누를 때'), T('When the reels stop', '릴이 멈출 때'), T('When the last player left', '앞 사람이 떠났을 때'), T('At midnight', '자정에')], 0, T('The RNG value at that moment decides it.', '그 순간 난수 값이 정한다.')),
    Q(T('A machine hasn’t paid in an hour. It is…', '한 시간째 안 터진 기계는?'), [T('Exactly as likely to pay as before', '전과 똑같이 터진다'), T('Set to pay at the top of the hour', '정시에 터지도록 맞춰져 있다'), T('Broken', '고장 났다'), T('Due to pay, the longer it waits', '오래 쉬었으니 곧 터질 차례')], 0, T('Spins are independent.', '스핀은 서로 독립이다.')),
    Q(T('Win 1.60 on a 2.50 bet with celebration music is…', '2.50 베팅에 축하 음악과 함께 1.60 당첨은?'), [T('A loss of 0.90', '0.90 손실'), T('A win of 1.60', '1.60 승리'), T('A push', '무승부'), T('A jackpot', '잭팟')], 0, T('A loss disguised as a win.', '승리로 위장한 손실이다.')),
    Q(T('Can a casino change one machine’s payout whenever it likes in Nevada?', '네바다에서 카지노가 기계 지급률을 마음대로 바꿀 수 있나?'), [T('No; software changes follow regulated procedures', '아니다. 정해진 규제 절차를 따른다'), T('Yes, with a remote button', '된다. 원격 버튼으로'), T('Only on weekends', '주말에만'), T('Yes, from a remote panel whenever it likes', '그렇다, 원격 패널로 아무 때나')], 0, T('Machines use approved programs; changes are controlled.', '기계는 승인된 프로그램을 쓰고, 변경은 통제된다.')),
    Q(T('A near miss (two jackpot symbols and a third just above the line) means…', '니어 미스(잭팟 기호 둘에 셋째가 줄 바로 위)는?'), [T('Nothing; it is a loss', '아무 의미 없다. 진 것이다'), T('You were close to winning', '거의 이길 뻔했다'), T('The next spin will win', '다음 스핀에 이긴다'), T('The machine is warming up', '기계가 달아오른다')], 0, T('The result was a loss; the display is just display.', '결과는 패배다. 화면은 화면일 뿐.')),
    Q(T('Stopping the reels early with a second button press…', '버튼을 다시 눌러 릴을 빨리 멈추면?'), [T('Does not change the result', '결과는 바뀌지 않는다'), T('Lets you aim', '조준할 수 있다'), T('Doubles the win', '당첨이 두 배'), T('Lets a quick player aim for the symbol', '빠른 손님은 기호를 노릴 수 있다')], 0, T('The outcome was already chosen.', '결과는 이미 정해졌다.')),
    Q(T('Who seals and inspects slot software in Nevada?', '네바다에서 슬롯 소프트웨어를 봉인·검사하는 곳은?'), [T('Gaming regulators', '게이밍 규제 당국'), T('The slot host', '슬롯 호스트'), T('The players club', '플레이어스 클럽'), T('Nobody', '아무도 없다')], 0, T('The Gaming Control Board approves and audits.', '게이밍 컨트롤 보드가 승인하고 감사한다.')),
    Q(T('Two machines look identical. Their payback is…', '두 기계가 똑같아 보인다. 환수율은?'), [T('Not necessarily the same', '꼭 같지는 않다'), T('Always the same', '항상 같다'), T('Printed on the screen', '화면에 적혀 있다'), T('Higher on the left one', '왼쪽이 더 높다')], 0, T('The same game can be set at different paybacks.', '같은 게임도 환수율 설정이 다를 수 있다.')),
    Q(T('A player says “I’ll switch machines, this one is cold.” Effect on the odds?', '“이 기계는 차가우니 바꾸겠다.” 확률에 미치는 영향은?'), [T('None, unless the paytable differs', '없다. 배당표가 다르지 않다면'), T('Resets the jackpot', '잭팟이 초기화된다'), T('Worse odds', '나빠진다'), T('Better odds on a machine that is warm', '따뜻한 기계에서 더 좋은 확률')], 0, T('Only different math changes the odds.', '수학이 다를 때만 확률이 바뀐다.')),
    Q(T('The bright lights and sounds when you win are there to…', '당첨 때의 화려한 불빛과 소리는?'), [T('Make winning feel bigger and keep you playing', '이긴 느낌을 키우고 계속 치게 한다'), T('Warn security', '보안팀에 알린다'), T('Count your coins', '동전을 센다'), T('Let the floor know a jackpot is paying', '잭팟이 터졌다고 플로어에 알리려고')], 0, T('They are part of the design.', '설계의 일부다.')),
  ],
};

export const SLOTS_HOLD: Lesson = {
  id: 'slots_hold', module: 'machines', title: T('Hold and Pennies', '보유율과 페니'),
  explain: [
    T('“Hold” is the share of money played that a casino keeps. In Nevada in 2025, 1-cent machines held 9.09% statewide, quarters about 7.6%: lower denominations are usually tighter.', '“보유율”은 건 돈 중 카지노가 가져가는 비율이다. 2025년 네바다 주 전체에서 1센트 기계는 9.09%, 25센트는 약 7.6%를 가져갔다. 단위가 낮을수록 대개 더 빡빡하다.'),
    T('Cost per hour = bet per spin × spins per hour × hold. A “penny” machine at $2.50 a spin and 600 spins an hour runs $1,500 an hour through the machine.', '시간당 비용 = 스핀당 베팅 × 시간당 스핀 × 보유율. 한 번에 $2.50, 시간당 600번이면 “페니” 기계로 시간당 $1,500이 지나간다.'),
    T('2025 slot hold by area: Downtown Las Vegas 8.30%, Laughlin 8.22%, Strip 7.90%, Boulder Strip 6.43%. Players clubs return only a fraction of a percent.', '2025년 지역별 슬롯 보유율: 다운타운 8.30%, 래플린 8.22%, 스트립 7.90%, 볼더 스트립 6.43%. 플레이어스 클럽이 돌려주는 건 1%도 안 된다.'),
  ],
  bank: [
    Q(T('A $1 machine hits for $2,400 in 2026. What happens?', '2026년에 $1 기계에서 $2,400이 터졌다. 어떻게 되나?'), [T('A hand pay: ID, Social Security number and a W-2G', '핸드페이: 신분증, 사회보장번호, W-2G'), T('It goes to credits like any other win', '다른 당첨처럼 크레딧으로 들어간다'), T('The casino withholds 24% for taxes automatically', '카지노가 세금 24%를 자동으로 뗀다'), T('Nothing until you cash the ticket at the cage', '케이지에서 티켓을 바꿀 때까지 아무 일도')], 0, T('From 2026 the W-2G threshold for slots and video poker is $2,000 (it was $1,200). With your SSN nothing is withheld; the win is still taxable income, and from 2026 only 90% of gambling losses can be deducted against it.', '2026년부터 슬롯·비디오 포커의 W-2G 기준은 $2,000이다(전엔 $1,200). 사회보장번호를 주면 원천징수는 없지만 당첨은 여전히 과세 소득이고, 2026년부터 도박 손실은 90%만 공제된다.')),
    Q(T('Which denomination held the most in Nevada in 2025?', '2025년 네바다에서 보유율이 가장 높은 단위는?'), [T('1 cent', '1센트'), T('25 cents', '25센트'), T('$1', '$1'), T('$5', '$5')], 0, T('Pennies: 9.09% statewide.', '페니: 주 전체 9.09%.')),
    Q(T('Which area had the loosest slots near Las Vegas in 2025?', '2025년 라스베이거스 근처에서 가장 후한 지역은?'), [T('Boulder Strip', '볼더 스트립'), T('Downtown', '다운타운'), T('The Strip', '스트립'), T('Laughlin, on the river', '강가의 래플린')], 0, T('Boulder Strip held 6.43%.', '볼더 스트립 6.43%.')),
    Q(T('Laughlin’s 2025 slot hold compared with the Strip’s?', '2025년 래플린 슬롯 보유율은 스트립과 비교해?'), [T('Higher (tighter)', '더 높다 (더 빡빡)'), T('Much lower', '훨씬 낮다'), T('Exactly equal', '정확히 같다'), T('Zero', '0')], 0, T('8.22% vs 7.90%.', '8.22% 대 7.90%.')),
    Q(T('“Hold” means…', '“보유율”이란?'), [T('The share of money played the casino keeps', '건 돈 중 카지노가 가져가는 비율'), T('How long you can sit', '앉아 있을 수 있는 시간'), T('The jackpot size', '잭팟 크기'), T('How long the machine holds a jackpot', '기계가 잭팟을 쥐고 있는 시간')], 0, T('Hold is win ÷ handle.', '보유율 = 카지노 수익 ÷ 건 돈.')),
    Q(T('Players club cash back is usually…', '플레이어스 클럽이 돌려주는 돈은 대개?'), [T('Well under 1% of play', '플레이의 1%에 한참 못 미친다'), T('About 10%', '약 10%'), T('More than the hold', '보유율보다 크다'), T('Zero', '0')], 0, T('Use the card, but don’t play more for points.', '카드는 쓰되 포인트 때문에 더 치지 말자.')),
    Q(T('Playing the maximum lines on a penny machine…', '페니 기계에서 라인을 최대로 걸면?'), [T('Raises your bet per spin', '스핀당 베팅이 커진다'), T('Lowers the hold to zero', '보유율이 0이 된다'), T('Makes it a quarter machine', '쿼터 기계가 된다'), T('Changes nothing', '아무것도 안 바뀐다')], 0, T('Lines × credits × denomination = bet.', '라인 × 크레딧 × 단위 = 베팅.')),
  ],
  generate: r => {
    const bet = pick(r, [0.5, 1, 1.5, 2.5, 3]); const spins = pick(r, [400, 500, 600]); const hold = pick(r, [0.08, 0.09, 0.1]);
    const right = bet * spins * hold;
    return Q(T(`$${bet.toFixed(2)} a spin, ${spins} spins an hour, ${Math.round(hold * 100)}% hold. Expected cost per hour?`, `스핀당 $${bet.toFixed(2)}, 시간당 ${spins}번, 보유율 ${Math.round(hold * 100)}%. 시간당 예상 비용은?`),
      money4(right, [right / 10, right * 2, bet * spins, bet * hold * 60]), 0, T(`${$(bet)} × ${spins} × ${Math.round(hold * 100)}% = ${$(right)}.`, `${$(bet)} × ${spins} × ${Math.round(hold * 100)}% = ${$(right)}.`));
  },
};

const JOB_RTP: [string, number][] = [['9/6', 99.54], ['9/5', 98.45], ['8/6', 98.39], ['8/5', 97.30]];
export const VP_PAYTABLES: Lesson = {
  id: 'vp_paytables', module: 'machines', title: T('Read the Glass', '유리판을 읽어라'),
  explain: [
    T('Jacks or Better is named by the full house and flush pays per coin: 9/6 returns 99.54% with perfect play, 9/5 98.45%, 8/6 98.39%, 8/5 97.30%.', '잭스 오어 베터는 풀하우스와 플러시 배당(코인당)으로 부른다. 완벽한 플레이로 9/6은 99.54%, 9/5는 98.45%, 8/6은 98.39%, 8/5는 97.30%.'),
    T('Always play five coins: the royal flush pays 4,000 only at max coins. The same cabinet can hold very different pay tables.', '항상 코인 5개를 걸자. 로열 플러시는 최대 베팅일 때만 4,000을 준다. 같은 기계 안에 전혀 다른 배당표가 들어 있을 수 있다.'),
  ],
  bank: [
    Q(T('Best Jacks or Better pay table among these?', '이 중 가장 좋은 잭스 오어 베터 배당표는?'), [T('9/6', '9/6'), T('8/5', '8/5'), T('9/5', '9/5'), T('8/6', '8/6')], 0, T('9/6 returns 99.54%.', '9/6은 99.54%.')),
    Q(T('Why play 5 coins?', '왜 코인 5개를 거나?'), [T('The royal flush bonus only pays at max coins', '로열 보너스는 최대 베팅에만 붙는다'), T('It changes the cards', '카드가 바뀐다'), T('The house edge disappears', '하우스 엣지가 사라진다'), T('The house edge drops on every hand', '매 판 하우스 엣지가 줄어든다')], 0, T('4,000 at 5 coins vs 250 per coin with fewer.', '5코인이면 4,000, 적으면 코인당 250.')),
    Q(T('Two machines, same game: one 9/6, one 8/5. Over 10,000 $1.25 hands, about how much more does 8/5 cost?', '같은 게임, 9/6과 8/5. $1.25 손 10,000번이면 8/5가 약 얼마 더 비싼가?'), [T('About $280', '약 $280'), T('About $3', '약 $3'), T('About $2,800', '약 $2,800'), T('Nothing', '같다')], 0, T('2.24 points × $12,500 ≈ $280.', '2.24%포인트 × $12,500 ≈ $280.')),
    Q(T('Where do you find the pay table?', '배당표는 어디서 보나?'), [T('On the machine’s glass or screen', '기계 유리판이나 화면'), T('Ask the cage', '케이지에 묻는다'), T('It is secret', '비밀이다'), T('Only from an attendant if you ask', '물어보면 직원만 알려 준다')], 0, T('It is always displayed; you just have to read it.', '항상 표시돼 있다. 읽기만 하면 된다.')),
  ],
  generate: r => {
    const opts = [...JOB_RTP].sort(() => r() - 0.5).slice(0, 3);
    const best = opts.reduce((a, b) => (b[1] > a[1] ? b : a));
    const choices = [best, ...opts.filter(o => o !== best)];
    return Q(T(`Three Jacks or Better machines: ${opts.map(o => o[0]).join(', ')} (full house / flush). Which pays back the most?`, `잭스 오어 베터 기계 셋: ${opts.map(o => o[0]).join(', ')} (풀하우스/플러시). 가장 많이 돌려주는 건?`),
      choices.map(c => T(c[0], c[0])), 0, T(`${best[0]} returns ${best[1]}% with perfect play.`, `${best[0]}가 완벽한 플레이로 ${best[1]}%.`));
  },
};

export const VP_DEUCES: Lesson = {
  id: 'vp_deuces', module: 'machines', title: T('Deuces Wild', '듀스 와일드'),
  explain: [
    T('All four 2s are wild. Three of a kind is the lowest paying hand. Full pay (25-15-9-5-3-2-2-1) returns 100.76% with perfect strategy; Illinois Deuces (four of a kind 4, full house 4, flush 3) 98.91%.', '2 네 장이 모두 와일드다. 돈을 주는 가장 낮은 패는 트리플. 풀페이(25-15-9-5-3-2-2-1)는 완벽한 전략으로 100.76%, 일리노이 듀스(포카드 4, 풀하우스 4, 플러시 3)는 98.91%.'),
    T('Rules of thumb: never discard a deuce; with no deuces and two pair, keep one pair; a pair is not a paying hand. Over 100% is a long-run average: a single evening swings much more.', '요령: 2는 절대 버리지 않는다. 2 없이 투 페어면 페어 하나만 잡는다. 원 페어는 돈을 주는 패가 아니다. 100% 초과는 장기 평균이다. 하룻저녁의 출렁임은 훨씬 크다.'),
  ],
  bank: [
    Q(T('Lowest paying hand in Deuces Wild?', '듀스 와일드에서 돈을 주는 가장 낮은 패는?'), [T('Three of a kind', '트리플'), T('Jacks or better', '잭스 오어 베터'), T('Two pair', '투 페어'), T('Any pair', '아무 원 페어')], 0, T('Wild cards make trips common, so pairs pay nothing.', '와일드 덕에 트리플이 흔해서 페어는 안 준다.')),
    Q(T('2♠ K♥ Q♥ 7♣ 4♦. Best hold?', '2♠ K♥ Q♥ 7♣ 4♦. 최선의 홀드는?'), [T('2♠ K♥ Q♥', '2♠ K♥ Q♥'), T('K♥ Q♥', 'K♥ Q♥'), T('2♠ only', '2♠만'), T('Discard everything', '전부 버린다')], 0, T('Three to a royal with the deuce: EV 1.14 vs 1.04 for the deuce alone.', '2를 포함한 로열 세 장: 기대값 1.14, 2만 잡으면 1.04.')),
    Q(T('9♠ 9♦ 5♣ 5♥ K♠, no deuces. Best hold?', '9♠ 9♦ 5♣ 5♥ K♠, 2 없음. 최선의 홀드는?'), [T('One pair only', '페어 하나만'), T('Both pairs', '두 페어 다'), T('K♠ only', 'K♠만'), T('Nothing', '아무것도')], 0, T('Two pair pays nothing; one pair has more chances to improve.', '투 페어는 안 준다. 페어 하나가 좋아질 기회가 더 많다.')),
    Q(T('Full pay Deuces Wild returns…', '풀페이 듀스 와일드 환수율은?'), [T('100.76% with perfect play', '완벽한 플레이로 100.76%'), T('99.54%', '99.54%'), T('Always more than 100% for anyone', '누구에게나 항상 100% 초과'), T('About 90%', '약 90%')], 0, T('Mistakes quickly push it below 100%.', '실수하면 금방 100% 아래로 내려간다.')),
    Q(T('Four of a kind pays 4 instead of 5. The return falls to about…', '포카드가 5 대신 4를 준다. 환수율은 약?'), [T('Below 99%', '99% 아래'), T('101%', '101%'), T('100.7%', '100.7%'), T('It doesn’t change', '안 바뀐다')], 0, T('Illinois Deuces: 98.91%.', '일리노이 듀스: 98.91%.')),
    Q(T('Two kings and a deuce. Hold…', '킹 두 장과 2. 홀드는?'), [T('All three: it is already trips', '셋 다. 이미 트리플'), T('Just the kings', '킹만'), T('The deuce and one king', '2와 킹 하나'), T('Just the deuce, and draw four', '2만 남기고 넷을 바꾼다')], 0, T('Never break a paying hand.', '돈 주는 패는 깨지 않는다.')),
    Q(T('A player with a 100.76% machine and a $200 budget…', '100.76% 기계와 $200 예산을 가진 손님은?'), [T('Can still lose the $200 tonight', '오늘 밤 $200을 다 잃을 수 있다'), T('Should bet max to lock in the edge', '엣지를 잡으려 최대로 건다'), T('Should raise the budget', '예산을 늘려야 한다'), T('Is guaranteed to win if she plays perfectly', '완벽하게 치면 반드시 딴다')], 0, T('The edge is tiny; variance is large.', '엣지는 작고, 출렁임은 크다.')),
    Q(T('Why do casinos keep full-pay Deuces at all?', '카지노가 풀페이 듀스를 두는 이유는?'), [T('Most players make mistakes, and regulars spend elsewhere', '대부분 실수하고, 단골이 다른 데서 돈을 쓴다'), T('The law requires it', '법이 요구한다'), T('The machines are old and too costly to replace', '기계가 오래돼 바꾸기엔 비싸서'), T('Nevada law requires one full-pay machine', '네바다 법이 풀페이 기계 하나를 요구한다')], 0, T('Mistakes and loyalty pay for it.', '실수와 충성도가 그 값을 치른다.')),
    Q(T('How many wild cards in Deuces Wild?', '듀스 와일드의 와일드 카드는 몇 장?'), [T('Four', '네 장'), T('Two', '두 장'), T('One joker', '조커 한 장'), T('Eight', '여덟 장')], 0, T('The four 2s.', '2 네 장.')),
    Q(T('Four deuces pays…', '2 네 장은?'), [T('200 per coin', '코인당 200'), T('25 per coin', '코인당 25'), T('800 per coin', '코인당 800'), T('5 per coin', '코인당 5')], 0, T('1,000 coins at max bet.', '최대 베팅이면 1,000코인.')),
  ],
};

export const BINGO_BASICS: Lesson = {
  id: 'bingo_basics', module: 'bingo', title: T('Bingo Hall', '빙고 홀'),
  explain: [
    T('75-ball bingo: B 1–15, I 16–30, N 31–45 (free center), G 46–60, O 61–75. Locals casinos run sessions on a schedule (often odd hours); a pack covers every game in the session.', '75볼 빙고: B 1~15, I 16~30, N 31~45(가운데 프리), G 46~60, O 61~75. 현지인 카지노는 정해진 시간(대개 홀수 시)에 세션을 하고, 팩 하나로 그 세션의 모든 게임을 한다.'),
    T('Play on paper with a dauber or on an electronic handheld that marks for you. Prizes are usually posted and fixed, so your chance per card shrinks as the room fills; ties split the prize.', '종이와 도버로 하거나, 자동으로 표시하는 전자 핸드헬드를 쓴다. 상금은 대개 공지된 고정 금액이라 방이 찰수록 카드 한 장의 확률이 줄고, 동시에 완성하면 상금을 나눈다.'),
  ],
  bank: [
    Q(T('Which letter covers 46–60?', '46~60은 어느 글자?'), [T('G', 'G'), T('N', 'N'), T('O', 'O'), T('I', 'I')], 0, T('B 1–15, I 16–30, N 31–45, G 46–60, O 61–75.', 'B 1~15, I 16~30, N 31~45, G 46~60, O 61~75.')),
    Q(T('The center square is…', '가운데 칸은?'), [T('Free', '프리'), T('Always 38', '항상 38'), T('Bonus', '보너스'), T('Wild for coverall only', '커버올 때만 와일드')], 0, T('Already marked for everyone.', '모두에게 이미 표시된 칸.')),
    Q(T('You buy a bingo pack for…', '빙고 팩은 무엇을 위해 사나?'), [T('The whole session', '세션 전체'), T('One game', '한 게임'), T('Each game, paid card by card', '게임마다, 카드 한 장씩'), T('A whole day', '하루 종일')], 0, T('Sessions run about an hour with several games.', '세션은 약 한 시간, 여러 게임.')),
    Q(T('Two players bingo on the same call for a $40 game. Each gets…', '$40 게임에서 두 사람이 같은 호출에 빙고. 각자 받는 돈은?'), [T('$20', '$20'), T('$40', '$40'), T('$10', '$10'), T('Nothing', '없다')], 0, T('Ties split the prize.', '동시면 나눈다.')),
    Q(T('Same posted prizes, 40 players or 200. Your chance with one card is better…', '같은 상금, 40명 또는 200명. 카드 한 장의 확률이 더 좋은 쪽은?'), [T('With 40 players', '40명일 때'), T('With 200 players', '200명일 때'), T('The same', '같다'), T('It depends on the caller', '콜러에 따라')], 0, T('Fewer cards competing.', '경쟁하는 카드가 적다.')),
    Q(T('An electronic handheld…', '전자 핸드헬드는?'), [T('Marks numbers for you', '숫자를 자동으로 표시한다'), T('Calls the numbers', '숫자를 부른다'), T('Changes the odds per card', '카드당 확률을 바꾼다'), T('Is free', '공짜다')], 0, T('Convenience, not better odds per card.', '편리함이지, 카드당 확률이 좋아지는 건 아니다.')),
    Q(T('A coverall means…', '커버올이란?'), [T('Every square marked', '모든 칸 표시'), T('Four corners', '네 귀퉁이'), T('One line', '한 줄'), T('Any five in a row', '아무 다섯 칸 한 줄')], 0, T('Often with a bigger prize if done within a set number of calls.', '정해진 호출 안에 하면 상금이 커지는 경우가 많다.')),
    Q(T('Why do locals casinos keep bingo halls?', '현지인 카지노가 빙고 홀을 두는 이유는?'), [T('They bring regulars who eat, play and return', '먹고 치고 다시 오는 단골을 부른다'), T('Bingo is their biggest profit', '빙고가 최대 수익원이라서'), T('The law requires it', '법이 요구해서'), T('Bingo is the casino’s biggest profit', '빙고가 카지노의 가장 큰 수익원이다')], 0, T('Bingo itself earns little per square foot.', '빙고 자체는 면적당 수익이 작다.')),
    Q(T('A late number you didn’t daub…', '표시 못 한 숫자가 있었다면?'), [T('Can cost you a bingo', '빙고를 놓칠 수 있다'), T('Is marked by the caller', '콜러가 대신 표시한다'), T('Doesn’t matter', '상관없다'), T('Is re-called', '다시 불러 준다')], 0, T('On paper, it’s your job to keep up.', '종이로 할 땐 따라가는 게 본인 몫이다.')),
    Q(T('When you have bingo you must…', '빙고가 되면?'), [T('Call out “Bingo!” before the next number', '다음 숫자 전에 “빙고!”를 외친다'), T('Wait until the end', '끝날 때까지 기다린다'), T('Wait until the caller finishes the game', '진행자가 게임을 끝낼 때까지 기다린다'), T('Raise your card silently', '말없이 카드를 든다')], 0, T('Miss the next call and you may lose the claim.', '다음 호출을 넘기면 인정받지 못할 수 있다.')),
  ],
};

export const KENO_BASICS: Lesson = {
  id: 'keno_basics', module: 'keno', title: T('Keno', '키노'),
  explain: [
    T('80 numbers, 20 drawn. Pick 1 to 10 “spots” on a ticket. Pays are “for 1”: the amount includes your bet.', '숫자 80개 중 20개를 뽑는다. 티켓에 1~10개의 “스팟”을 고른다. 배당은 “for 1”, 즉 베팅이 포함된 금액이다.'),
    T(`Live keno usually carries a 25–30% edge (this game’s lounge: ${pct(kenoEdge(LIVE_KENO, 1))} on 1 spot, ${pct(kenoEdge(LIVE_KENO, 8))} on 8). Video keno is better, about 6–13% here, but much faster. Past results predict nothing.`, `라이브 키노 엣지는 보통 25~30%다(이 게임 라운지: 1스팟 ${pct(kenoEdge(LIVE_KENO, 1))}, 8스팟 ${pct(kenoEdge(LIVE_KENO, 8))}). 비디오 키노는 더 좋아서 여기선 약 6~13%지만 훨씬 빠르다. 지난 결과는 아무것도 예측하지 못한다.`),
  ],
  bank: [
    Q(T('How many numbers are drawn in keno?', '키노에서 뽑는 숫자는 몇 개?'), [T('20 of 80', '80개 중 20개'), T('10 of 80', '80개 중 10개'), T('6 of 49', '49개 중 6개'), T('5 of 75', '75개 중 5개')], 0, T('Twenty balls each game.', '게임마다 공 20개.')),
    Q(T('1 spot pays 3 for 1. You win $1 bet. You receive…', '1스팟 3 for 1. $1을 걸어 맞혔다. 받는 돈은?'), [T('$3 total, $2 profit', '총 $3, 이익 $2'), T('$1 back, plus a free game', '$1 돌려받고 무료 게임 한 판'), T('$3 profit', '이익 $3'), T('$4 total, $3 profit', '총 $4, 이익 $3')], 0, T('“For 1” includes the bet.', '“for 1”은 베팅을 포함한다.')),
    Q(T('Chance of catching a 1-spot?', '1스팟을 맞힐 확률은?'), [T('1 in 4', '4분의 1'), T('1 in 80', '80분의 1'), T('1 in 20', '20분의 1'), T('1 in 2', '2분의 1')], 0, T('20 of 80 numbers are drawn.', '80개 중 20개가 나온다.')),
    Q(T('Typical live keno house edge?', '라이브 키노 하우스 엣지는 대개?'), [T('25–30%', '25~30%'), T('About 5%, like roulette', '룰렛처럼 약 5%'), T('5%', '5%'), T('50%', '50%')], 0, T('The highest in the casino.', '카지노에서 가장 높다.')),
    Q(T('A number hasn’t come up in 40 games. It is…', '40게임째 안 나온 숫자는?'), [T('Just as likely as any other', '다른 숫자와 똑같다'), T('Removed from the draw', '추첨에서 빠졌다'), T('Cold, avoid it', '차가우니 피해라'), T('Due, after that long a gap', '그렇게 오래 쉬었으니 나올 차례')], 0, T('Every draw is independent.', '매 추첨은 독립이다.')),
    Q(T('Video keno compared with live keno usually has…', '비디오 키노는 라이브 키노보다 대개?'), [T('Better pay tables but far more games per hour', '배당은 좋지만 시간당 게임이 훨씬 많다'), T('Smaller jackpots', '더 작은 잭팟'), T('The same of everything', '전부 같다'), T('Worse pay tables but fewer games per hour', '배당표는 더 나쁘지만 시간당 게임이 적다')], 0, T('Speed can eat the better table.', '속도가 좋은 배당을 갉아먹을 수 있다.')),
  ],
  generate: r => {
    const s = pick(r, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); const live = r() < 0.5;
    const e = kenoEdge(live ? LIVE_KENO : VIDEO_KENO, s);
    // 진짜 키노 엣지 범위를 고르게 섞는다: 오답이 정답을 둘러싸지 않게
    const pool = live ? [0.02, 0.05, 0.08, 0.12, 0.45, 0.6] : [0.02, 0.04, 0.2, 0.25, 0.29, 0.4];
    const wrong = pool.filter(w => Math.abs(w - e) > 0.02).sort(() => r() - 0.5).slice(0, 3);
    return Q(T(`House edge on a ${s}-spot ${live ? 'live keno' : 'video keno'} ticket in this game?`, `이 게임의 ${live ? '라이브' : '비디오'} 키노 ${s}스팟 하우스 엣지는?`),
      [T(pct(e), pct(e)), ...wrong.map(w => T(pct(w), pct(w)))], 0, T(`${pct(e)}. Live keno runs 25–30%, video keno about 6–13% here.`, `${pct(e)}. 라이브는 25~30%, 여기 비디오는 약 6~13%.`));
  },
};

export const KENO_COST: Lesson = {
  id: 'keno_cost', module: 'keno', title: T('Cost per Hour', '시간당 비용'),
  explain: [
    T('Cost per hour = bet × decisions per hour × house edge. A bad game played slowly can be cheaper than a better game played fast.', '시간당 비용 = 베팅 × 시간당 결정 수 × 하우스 엣지. 나쁜 게임을 천천히 하는 게 좋은 게임을 빨리 하는 것보다 쌀 수 있다.'),
    T('Rough speeds: live keno about 10 games an hour, video keno hundreds, blackjack 60–80 hands, craps about 100 rolls, roulette about 40 spins, slots 500–600 spins.', '대략의 속도: 라이브 키노 시간당 약 10게임, 비디오 키노 수백 게임, 블랙잭 60~80판, 크랩스 약 100롤, 룰렛 약 40스핀, 슬롯 500~600스핀.'),
  ],
  bank: [
    Q(T('Live keno $1, 10 games an hour, 29% edge. Cost per hour?', '라이브 키노 $1, 시간당 10게임, 엣지 29%. 시간당 비용은?'), [T('$2.90', '$2.90'), T('$29', '$29'), T('$0.29', '$0.29'), T('$10', '$10')], 0, T('1 × 10 × 29%.', '1 × 10 × 29%.')),
    Q(T('Which usually costs more per hour?', '시간당 대개 더 비싼 것은?'), [T('Video keno at $1 a game', '게임당 $1 비디오 키노'), T('Live keno at $1 a game', '게임당 $1 라이브 키노'), T('They are equal', '같다'), T('Neither costs anything', '둘 다 공짜')], 0, T('Hundreds of games an hour outweigh the better table.', '시간당 수백 게임이 더 나은 배당을 압도한다.')),
  ],
  generate: r => {
    const g = pick(r, [
      { n: T('live keno', '라이브 키노'), bet: 1, per: 10, e: 0.29 }, { n: T('video keno', '비디오 키노'), bet: 0.25, per: 400, e: 0.08 },
      { n: T('6:5 blackjack', '6:5 블랙잭'), bet: 15, per: 70, e: 0.02 }, { n: T('double-zero roulette', '더블 제로 룰렛'), bet: 10, per: 40, e: 0.0526 },
      { n: T('penny video slot', '페니 비디오 슬롯'), bet: 2.5, per: 600, e: 0.09 }, { n: T('craps pass line', '크랩스 패스 라인'), bet: 10, per: 30, e: 0.0141 },
    ]);
    const right = g.bet * g.per * g.e;
    return Q(T(`${g.n.en}: ${$(g.bet)} a decision, ${g.per} decisions an hour, ${pct(g.e)} edge. Cost per hour?`, `${g.n.ko}: 결정당 ${$(g.bet)}, 시간당 ${g.per}번, 엣지 ${pct(g.e)}. 시간당 비용은?`),
      money4(right, [right * 10, right / 10, g.bet * g.per, right * 2]), 0, T(`${$(g.bet)} × ${g.per} × ${pct(g.e)} = ${$(right)}.`, `${$(g.bet)} × ${g.per} × ${pct(g.e)} = ${$(right)}.`));
  },
};

export const SLOT_TOURNAMENT: Lesson = {
  id: 'slot_tournament', module: 'machines', title: T('Slot Tournaments', '슬롯 토너먼트'),
  explain: [
    T('A slot tournament charges an entry fee and gives everyone the same time and tournament credits. Highest score wins prizes; you can’t lose more than the entry.', '슬롯 토너먼트는 참가비를 받고, 모두에게 같은 시간과 토너먼트 크레딧을 준다. 최고 점수가 상금을 받고, 참가비보다 더 잃을 수는 없다.'),
    T('The house’s take = total entries − total prizes. Compare the prize pool to the entries before you play; some events even add money, most keep a share.', '하우스 몫 = 참가비 총액 − 상금 총액. 치기 전에 상금 총액과 참가비 총액을 비교하자. 돈을 보태는 대회도 있지만, 대부분은 일부를 가져간다.'),
  ],
  bank: [
    Q(T('200 players × $20 entry, $2,500 in prizes. The house keeps…', '참가 200명 × $20, 상금 $2,500. 하우스 몫은?'), [T('$1,500', '$1,500'), T('$2,500', '$2,500'), T('$4,000', '$4,000'), T('Nothing', '없다')], 0, T('4,000 − 2,500.', '4,000 − 2,500.')),
    Q(T('Same event: what share of entries comes back as prizes?', '같은 대회: 참가비 중 상금으로 돌아오는 비율은?'), [T('62.5%', '62.5%'), T('90%', '90%'), T('37.5%', '37.5%'), T('100%', '100%')], 0, T('2,500 ÷ 4,000.', '2,500 ÷ 4,000.')),
    Q(T('The most you can lose in a slot tournament is…', '슬롯 토너먼트에서 잃을 수 있는 최대는?'), [T('The entry fee (unless you re-buy)', '참가비 (재구매를 안 한다면)'), T('Unlimited', '무제한'), T('Double the entry', '참가비의 두 배'), T('Whatever you lose on the tournament machine', '토너먼트 기계에서 잃은 만큼')], 0, T('Re-buys add cost; decide beforehand.', '재구매하면 비용이 는다. 미리 정하자.')),
  ],
  generate: r => {
    const n = pick(r, [50, 100, 150, 200]); const fee = pick(r, [10, 20, 25, 50]); const back = pick(r, [0.5, 0.6, 0.75, 0.9]);
    const prizes = n * fee * back; const keep = n * fee - prizes;
    return Q(T(`${n} players at ${$(fee)} each, ${$(prizes)} in prizes. How much does the house keep?`, `${n}명 × ${$(fee)}, 상금 ${$(prizes)}. 하우스 몫은?`), money4(keep, [prizes, n * fee, keep / 2, fee]), 0,
      T(`${$(n * fee)} in, ${$(prizes)} out: ${$(keep)}.`, `${$(n * fee)} 들어오고 ${$(prizes)} 나가서 ${$(keep)}.`));
  },
};

export const ETG_BASICS: Lesson = {
  id: 'etg_basics', module: 'strip', title: T('Electronic Tables', '전자 테이블'),
  explain: [
    T('Stadium and electronic table games use terminals instead of chips, sometimes with a live dealer and sometimes a computer one. Minimums are lower and the pace is faster.', '스타디움·전자 테이블 게임은 칩 대신 단말기를 쓴다. 진짜 딜러가 있을 때도, 컴퓨터 딜러일 때도 있다. 최소 베팅은 낮고 진행은 빠르다.'),
    T('The rules and edge are usually the same as the live game; the cost per hour depends on your bet and the speed. Touch screens make it easy to bet more than you meant.', '규칙과 엣지는 대개 라이브 게임과 같다. 시간당 비용은 베팅과 속도에 달렸다. 터치스크린은 생각보다 많이 걸기 쉽게 만든다.'),
  ],
  bank: [
    Q(T('Stadium roulette with 0 and 00 has an edge of…', '0과 00이 있는 스타디움 룰렛 엣지는?'), [T('5.26%, the same as the table', '5.26%, 테이블과 같다'), T('0%', '0%'), T('2.7%, because the machine uses one zero', '기계는 제로 하나라 2.7%'), T('Half the table’s, since there is no dealer', '딜러가 없으니 테이블의 절반')], 0, T('Same wheel, same payouts.', '같은 휠, 같은 배당.')),
    Q(T('Why can a $3 electronic game cost more than you expect?', '$3 전자 게임이 생각보다 비쌀 수 있는 이유는?'), [T('It is fast and easy to add bets', '빠르고 베팅을 더하기 쉽다'), T('Higher edge', '엣지가 더 높다'), T('Hidden fees', '숨은 수수료'), T('The machine adds a hidden service fee', '기계가 숨은 수수료를 붙인다')], 0, T('Speed and extra touches add up.', '속도와 추가 터치가 쌓인다.')),
  ],
  generate: r => {
    const bet = pick(r, [3, 5, 10]); const spins = pick(r, [50, 60, 80]); const right = bet * spins * 0.0526;
    return Q(T(`Stadium double-zero roulette, ${$(bet)} a spin, ${spins} spins an hour. Cost per hour?`, `스타디움 더블 제로 룰렛, 스핀당 ${$(bet)}, 시간당 ${spins}스핀. 시간당 비용은?`),
      money4(right, [right * 2, right / 2, bet * spins, bet * 0.0526 * 40]), 0, T(`${$(bet)} × ${spins} × 5.26% = ${$(right)}.`, `${$(bet)} × ${spins} × 5.26% = ${$(right)}.`));
  },
};

export const PART3_LESSONS = [BIGTOP_VALUE, SLOTS_RNG, SLOTS_HOLD, VP_PAYTABLES, VP_DEUCES, BINGO_BASICS, KENO_BASICS, KENO_COST, SLOT_TOURNAMENT, ETG_BASICS];
