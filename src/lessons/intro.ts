// 카지노 입문 레슨 8개 (1부). 문제마다 근거가 되는 사실은 기획서 「리얼리티 레퍼런스」와 맞춘다.
import { Lesson, Question, Text } from './types';

const T = (en: string, ko: string): Text => ({ en, ko });
const Q = (q: Text, choices: Text[], answer: number, why: Text): Question => ({ q, choices, answer, why });

/** 문제 도박 상담 전화. 번호는 바뀐 적이 있으니 출시 전에 다시 확인한다 (2026-12 확인: NCPG 1-800-MY-RESET, 1-800-522-4700 유지).
 *  한국어판은 한국도박문제예방치유원 1336. */
export const HELPLINE = {
  en: 'US National Problem Gambling Helpline: 1-800-MY-RESET or 1-800-522-4700 (free, 24/7).',
  ko: '한국도박문제예방치유원 1336 (24시간, 무료). 미국: 1-800-MY-RESET 또는 1-800-522-4700.',
};

export const INTRO_ID: Lesson = {
  id: 'intro_id', module: 'intro',
  title: T('21 and Your ID', '21세와 신분증'),
  explain: [
    T('In Nevada you must be 21 to gamble, and to hang around the tables and machines. You can walk through a casino younger, but not stop and play.',
      '네바다에서는 21세가 되어야 도박을 할 수 있고, 테이블과 기계 앞에 머물 수도 있다. 그보다 어리면 카지노를 지나갈 수는 있어도 멈춰서 할 수는 없다.'),
    T('Bring a valid government photo ID: a driver’s license, state ID or passport. Dealers and security can ask anyone who looks young, and many casinos ask everyone who looks under 30.',
      '유효한 정부 발급 사진 신분증을 가져간다: 운전면허증, 주 신분증, 여권. 딜러와 경비는 어려 보이는 누구에게나 요구할 수 있고, 30세 미만으로 보이면 모두 확인하는 카지노도 많다.'),
    T('An underage player who hits a jackpot does not get paid. Large jackpots also need ID and tax paperwork, so the casino checks your age before it pays.',
      '미성년자가 잭팟을 맞히면 지급받지 못한다. 큰 잭팟은 신분증과 세금 서류가 필요해서, 카지노는 지급 전에 나이를 확인한다.'),
  ],
  bank: [
    Q(T('How old must you be to gamble in a Nevada casino?', '네바다 카지노에서 도박하려면 몇 살이어야 하나?'), [T('18', '18세'), T('19', '19세'), T('21', '21세'), T('25', '25세')], 2,
      T('Nevada’s gambling age is 21 for every game, slots included.', '네바다의 도박 연령은 슬롯을 포함해 모든 게임에서 21세다.')),
    Q(T('Which of these works as ID at the table?', '테이블에서 신분증으로 통하는 것은?'), [T('A college student card', '대학 학생증'), T('A valid passport', '유효한 여권'), T('A photo of your license on your phone', '휴대폰 속 면허증 사진'), T('A credit card with your name', '이름이 적힌 신용카드')], 1,
      T('Casinos want a valid government-issued photo ID. Photos of IDs and student cards are not enough.', '카지노는 유효한 정부 발급 사진 신분증을 요구한다. 신분증 사진이나 학생증으로는 안 된다.')),
    Q(T('You are 20 and a slot machine hits a $3,000 jackpot. What happens?', '스무 살인데 슬롯에서 $3,000 잭팟이 나왔다. 어떻게 되나?'), [T('You get paid, minus tax', '세금을 떼고 받는다'), T('You get half', '절반을 받는다'), T('You are not paid', '지급받지 못한다'), T('Your friend can collect it for you', '친구가 대신 받으면 된다')], 2,
      T('A minor cannot collect gambling winnings, and having a friend claim it is not allowed either.', '미성년자는 도박 상금을 받을 수 없고, 친구가 대신 받는 것도 허용되지 않는다.')),
    Q(T('A dealer asks for your ID. You are clearly over 21. What do you do?', '딜러가 신분증을 요구한다. 당신은 확실히 21세가 넘었다. 어떻게 하나?'), [T('Show it; it is routine', '보여 준다. 늘 하는 일이다'), T('Refuse; it is rude', '거절한다. 무례하니까'), T('Ask for the manager', '매니저를 부른다'), T('Leave the casino', '카지노를 떠난다')], 0,
      T('Checking ID is routine and protects the casino’s license. Showing it takes ten seconds.', '신분증 확인은 일상적인 절차이고 카지노의 면허를 지킨다. 보여 주는 데 10초면 된다.')),
    Q(T('Can a 19-year-old walk through the casino to reach a restaurant?', '19세가 식당에 가려고 카지노를 지나갈 수 있나?'), [T('Yes, but not stop to watch or play', '된다. 하지만 멈춰서 구경하거나 하면 안 된다'), T('No, never', '절대 안 된다'), T('Only with a parent', '부모와 함께일 때만'), T('Only if a 21-year-old walks with them the whole way', '21세 이상이 끝까지 같이 걸을 때만')], 0,
      T('Minors may pass through but may not loiter at games or play.', '미성년자는 지나갈 수는 있지만 게임 앞에 머물거나 할 수는 없다.')),
    Q(T('Your 20-year-old friend wants to sit next to you at blackjack and just watch. Allowed?', '스무 살 친구가 블랙잭 옆자리에 앉아 구경만 하겠다고 한다. 되나?'), [T('Yes, if they don’t bet', '베팅만 안 하면 된다'), T('No, minors can’t sit at the tables', '안 된다. 미성년자는 테이블에 앉을 수 없다'), T('Yes, with a players card', '플레이어스 카드가 있으면 된다'), T('Yes, as long as they never touch the chips', '칩만 만지지 않으면 된다')], 1,
      T('Minors are not allowed to sit at or hang around gaming tables, even without betting.', '미성년자는 베팅하지 않더라도 게임 테이블에 앉거나 머물 수 없다.')),
    Q(T('Your license expired last month. Will a casino accept it?', '면허증이 지난달 만료됐다. 카지노에서 받아 줄까?'), [T('Usually not', '보통은 안 받는다'), T('Always', '언제나 받는다'), T('Only for slots', '슬롯에서만 받는다'), T('Only after midnight', '자정 이후에만 받는다')], 0,
      T('Casinos generally want an unexpired ID. Bring your passport as a backup when traveling.', '카지노는 보통 만료되지 않은 신분증을 원한다. 여행할 때는 여권을 예비로 챙기자.')),
    Q(T('Why do big slot jackpots require ID even for older players?', '나이가 많아도 큰 슬롯 잭팟에 신분증이 필요한 이유는?'), [T('For tax paperwork', '세금 서류 때문에'), T('To check you are not a dealer', '딜러가 아닌지 확인하려고'), T('To give you a players card', '플레이어스 카드를 주려고'), T('There is no reason', '이유는 없다')], 0,
      T('Large jackpots are reported for tax purposes, so the casino records who was paid.', '큰 잭팟은 세금 목적으로 신고되므로, 카지노가 누구에게 지급했는지 기록한다.')),
    Q(T('Where in the game did Lottie first get asked for ID?', '로티가 처음 신분증 요구를 받은 곳은?'), [T('At the blackjack table', '블랙잭 테이블'), T('At the hotel desk', '호텔 프런트'), T('At the bar', '바'), T('At the airport', '공항')], 0,
      T('Dealers check ID at the table, often before you sit down.', '딜러는 테이블에서, 흔히 앉기 전에 신분증을 확인한다.')),
    Q(T('Can a casino ask a 40-year-old for ID?', '카지노가 40세에게 신분증을 요구할 수 있나?'), [T('Yes, any time', '그렇다, 언제든'), T('No, it is illegal', '아니다, 불법이다'), T('Only if they win', '이겼을 때만'), T('Only at slots', '슬롯에서만')], 0,
      T('A casino may check anyone’s ID. It is their license on the line.', '카지노는 누구의 신분증이든 확인할 수 있다. 면허가 걸린 일이기 때문이다.')),
  ],
};

export const INTRO_ZONES: Lesson = {
  id: 'intro_zones', module: 'intro',
  title: T('The Parts of a Casino', '카지노의 구역'),
  explain: [
    T('Every casino is built from the same pieces: the slot floor, the pit (table games), the cage (the casino’s bank), the players club desk, bars, and often a poker room, sportsbook, keno lounge and high-limit room.',
      '모든 카지노는 같은 조각으로 이루어진다: 슬롯 구역, 피트(테이블 게임), 케이지(카지노의 은행), 플레이어스 클럽 데스크, 바, 그리고 흔히 포커룸, 스포츠북, 키노 라운지, 하이리밋 룸.'),
    T('The pit is the area inside a ring of tables. Dealers and supervisors work inside; players sit outside. Don’t walk through it.',
      '피트는 테이블들이 둘러싼 안쪽 공간이다. 딜러와 감독은 안쪽에서, 손님은 바깥쪽에 앉는다. 안으로 걸어 들어가지 않는다.'),
    T('Cameras watch every table and the cage. Taking photos or video at a table is usually not allowed, and phones are usually not used during a hand.',
      '카메라가 모든 테이블과 케이지를 지켜본다. 테이블에서 사진이나 영상 촬영은 보통 허용되지 않고, 한 판이 진행되는 동안에는 보통 휴대폰을 쓰지 않는다.'),
  ],
  bank: [
    Q(T('Where do you turn chips into cash?', '칩을 현금으로 바꾸는 곳은?'), [T('The cage', '케이지'), T('The pit', '피트'), T('The bar', '바'), T('Any dealer', '아무 딜러')], 0, T('The cage is the casino’s bank. Dealers don’t pay out cash.', '케이지가 카지노의 은행이다. 딜러는 현금을 내주지 않는다.')),
    Q(T('What is “the pit”?', '“피트”는 무엇인가?'), [T('The area inside a ring of table games', '테이블 게임이 둘러싼 안쪽 공간'), T('The slot floor', '슬롯 구역'), T('The parking garage', '주차장'), T('The roped-off lounge where the high rollers sit', '하이롤러가 앉는 줄 쳐진 라운지')], 0, T('Dealers and supervisors work inside the pit; players sit around the outside.', '딜러와 감독은 피트 안에서 일하고, 손님은 바깥쪽에 앉는다.')),
    Q(T('You need to cross to the other side of the tables. You…', '테이블 반대편으로 가야 한다. 당신은…'), [T('Walk around the outside', '바깥쪽으로 돌아간다'), T('Cut through the pit', '피트를 가로지른다'), T('Duck under the rope', '로프 밑으로 지나간다'), T('Ask a dealer to escort you', '딜러에게 데려다 달라고 한다')], 0, T('The pit is for staff only. Walk around it.', '피트는 직원 전용이다. 돌아서 간다.')),
    Q(T('Where do you sign up for a players card?', '플레이어스 카드는 어디서 만드나?'), [T('The players club desk', '플레이어스 클럽 데스크'), T('The sportsbook', '스포츠북'), T('Any slot machine', '아무 슬롯머신'), T('The cage window, with your first cash-out', '첫 환전 때 케이지 창구에서')], 0, T('The players club desk issues cards and handles points and comps.', '플레이어스 클럽 데스크에서 카드를 발급하고 포인트와 콤프를 처리한다.')),
    Q(T('Can you film your blackjack hand on your phone?', '블랙잭 패를 휴대폰으로 찍어도 되나?'), [T('Usually not', '보통은 안 된다'), T('Always', '언제나 된다'), T('Only if you win', '이겼을 때만'), T('Only with flash off', '플래시만 끄면 된다')], 0, T('Most casinos don’t allow photos or video at the tables.', '대부분의 카지노는 테이블에서 사진·영상을 허용하지 않는다.')),
    Q(T('Is it true that casinos never have clocks?', '카지노에 시계가 절대 없다는 게 사실인가?'), [T('Mostly a myth', '대부분 지어낸 얘기다'), T('Yes, it is the law', '그렇다, 법이다'), T('Yes, every casino', '그렇다, 모든 카지노가'), T('Only in Las Vegas', '라스베이거스에서만')], 0, T('Many casinos have clocks. Even casino-design researcher Bill Friedman called the idea a misunderstanding.', '시계가 있는 카지노도 많다. 카지노 디자인 연구자 빌 프리드먼도 이 생각을 오해라고 했다.')),
    Q(T('Where do people who play $100+ a hand often play?', '한 판에 $100 이상 거는 사람들이 흔히 치는 곳은?'), [T('The high-limit room', '하이리밋 룸'), T('The keno lounge', '키노 라운지'), T('The cage', '케이지'), T('The buffet', '뷔페')], 0, T('Most larger casinos have a separate high-limit area with higher minimums.', '큰 카지노는 대부분 최소 베팅이 높은 하이리밋 구역을 따로 둔다.')),
    Q(T('Why are slot machines right inside the door at many downtown casinos?', '다운타운 카지노 입구 바로 안쪽에 슬롯이 많은 이유는?'), [T('So passers-by see and try them', '지나가는 사람이 보고 해 보게 하려고'), T('Because it is the law', '법이니까'), T('Because tables are too heavy', '테이블이 너무 무거워서'), T('For the cameras', '카메라 때문에')], 0, T('It is a design choice: put the easiest game where the most people walk.', '설계상 선택이다: 가장 쉬운 게임을 사람이 가장 많이 지나가는 곳에 둔다.')),
    Q(T('Who watches the tables from the ceiling cameras?', '천장 카메라로 테이블을 지켜보는 곳은?'), [T('Surveillance', '감시실'), T('The cage', '케이지'), T('Players club', '플레이어스 클럽'), T('Valet', '발레 파킹')], 0, T('Surveillance (“the eye in the sky”) records every table and the cage.', '감시실(“하늘의 눈”)이 모든 테이블과 케이지를 녹화한다.')),
    Q(T('A hand is in play. Your phone rings. What do you do?', '판이 진행 중인데 전화가 온다. 어떻게 하나?'), [T('Let it ring, or step away from the table', '울리게 두거나 테이블에서 떨어져서 받는다'), T('Answer and keep playing', '받으면서 계속 친다'), T('Answer quietly and keep your cards on the table', '조용히 받고 카드는 테이블에 둔다'), T('Ask the dealer to wait', '딜러에게 기다려 달라고 한다')], 0, T('Phone use during a hand is usually not allowed at the table. Step away to take a call.', '판이 진행되는 동안 테이블에서 휴대폰을 쓰는 건 보통 안 된다. 떨어져서 받는다.')),
  ],
};

export const INTRO_CHIPS: Lesson = {
  id: 'intro_chips', module: 'intro',
  title: T('Cash and Chips', '현금과 칩'),
  explain: [
    T('To buy in at a table, lay your cash flat on the felt between bets. The dealer counts it, calls it out, and pushes chips to you. Dealers never take money from your hand.',
      '테이블에서 바이인하려면 판과 판 사이에 현금을 펠트 위에 펴서 놓는다. 딜러가 세고, 금액을 외치고, 칩을 밀어 준다. 딜러는 절대 손에서 돈을 받지 않는다.'),
    T('Common Las Vegas colors: white $1, red $5, green $25, black $100, purple $500. Casinos choose their own, so read the number on the chip.',
      '라스베이거스에서 흔한 색: 흰색 $1, 빨강 $5, 초록 $25, 검정 $100, 보라 $500. 카지노마다 정하니 칩에 찍힌 숫자를 읽는다.'),
    T('When you leave, push your chips to the dealer and say “color up”. You get fewer, bigger chips. Cash them at the cage. A casino only cashes its own chips.',
      '일어설 때 칩을 딜러 쪽으로 밀고 “컬러 업”이라고 말한다. 적은 수의 큰 칩으로 바꿔 준다. 케이지에서 현금으로 바꾼다. 카지노는 자기 칩만 바꿔 준다.'),
  ],
  bank: [
    Q(T('How do you give the dealer $200 to buy in?', '바이인하려고 딜러에게 $200을 어떻게 주나?'), [T('Lay it flat on the felt', '펠트 위에 펴서 놓는다'), T('Hand it to the dealer', '딜러에게 건넨다'), T('Put it in the bet circle', '베팅 원 안에 놓는다'), T('Give it to the cocktail server', '칵테일 서버에게 준다')], 0, T('Cash goes on the table where the cameras can see it, never hand to hand.', '현금은 카메라가 보이는 테이블 위에 놓는다. 손에서 손으로는 안 된다.')),
    Q(T('A green chip is usually worth…', '초록 칩은 보통 얼마인가?'), [T('$25', '$25'), T('$5', '$5'), T('$100', '$100'), T('$1', '$1')], 0, T('Green is commonly $25 in Las Vegas, but always read the chip.', '라스베이거스에서 초록은 보통 $25지만, 언제나 칩을 읽자.')),
    Q(T('A black chip is usually worth…', '검정 칩은 보통 얼마인가?'), [T('$100', '$100'), T('$500', '$500'), T('$25', '$25'), T('$1,000', '$1,000')], 0, T('Black is commonly $100.', '검정은 보통 $100이다.')),
    Q(T('What does “color up” mean?', '“컬러 업”은 무슨 뜻인가?'), [T('Trade small chips for fewer big ones', '작은 칩을 적은 수의 큰 칩으로 바꾼다'), T('Bet on red', '빨강에 건다'), T('Swap your chips for another casino’s chips', '다른 카지노 칩으로 바꾼다'), T('Raise your bet', '베팅을 올린다')], 0, T('Coloring up makes your chips easy to carry and lets the table keep its small chips.', '컬러 업을 하면 칩을 들고 다니기 쉽고, 테이블은 작은 칩을 지킬 수 있다.')),
    Q(T('Where do you turn table chips into cash?', '테이블 칩을 현금으로 바꾸는 곳은?'), [T('The cage', '케이지'), T('At the table', '테이블'), T('A slot machine', '슬롯머신'), T('The bar', '바')], 0, T('Dealers don’t give cash; the cage does.', '딜러는 현금을 주지 않는다. 케이지가 준다.')),
    Q(T('You have chips from another casino. Where do you cash them?', '다른 카지노 칩이 있다. 어디서 바꾸나?'), [T('At that casino', '그 카지노에서'), T('At any cage', '아무 케이지에서'), T('At a bank', '은행에서'), T('At the airport', '공항에서')], 0, T('A casino only cashes its own chips.', '카지노는 자기 칩만 바꿔 준다.')),
    Q(T('When should you lay down cash to buy in?', '바이인 현금은 언제 내려놓나?'), [T('Between hands', '판과 판 사이에'), T('While cards are being dealt', '카드를 나누는 중에'), T('Right after you bust', '버스트하자마자'), T('Any time', '아무 때나')], 0, T('Wait for the hand to finish so the dealer can count it properly.', '딜러가 제대로 셀 수 있게 판이 끝날 때까지 기다린다.')),
    Q(T('Why does a dealer spread your cash out and call out the amount?', '딜러가 현금을 펼치고 금액을 외치는 이유는?'), [T('So cameras and the supervisor can see and hear it', '카메라와 감독이 보고 들을 수 있게'), T('So you can check it before it goes in the drop box', '드롭 박스에 넣기 전에 손님이 확인하라고'), T('It is bad luck not to', '안 하면 운이 나빠서'), T('To slow the game down', '게임을 늦추려고')], 0, T('Every cash transaction at a table is shown and called out for surveillance.', '테이블의 모든 현금 거래는 감시를 위해 보여 주고 외친다.')),
    Q(T('The cards are out. Can you add chips to your bet?', '카드가 나왔다. 베팅에 칩을 더해도 되나?'), [T('No, bets are locked once dealing starts', '안 된다. 딜이 시작되면 베팅은 고정이다'), T('Yes, any time', '언제든 된다'), T('Yes, if you are losing', '지고 있으면 된다'), T('Only with the dealer’s permission', '딜러가 허락하면 된다')], 0, T('Touching your bet after cards are dealt is not allowed (doubles and splits go next to it, not on it).', '카드가 나온 뒤 베팅을 만지는 건 안 된다(더블·스플릿은 옆에 놓지, 위에 놓지 않는다).')),
    Q(T('Which tells you a chip’s value for sure?', '칩의 금액을 확실히 알려 주는 것은?'), [T('The number printed on it', '칩에 찍힌 숫자'), T('Its color', '색깔'), T('The color, which is the same in every casino', '색깔, 어느 카지노나 똑같다'), T('Its size', '크기')], 0, T('Colors vary by casino. The printed number does not.', '색은 카지노마다 다르다. 찍힌 숫자는 다르지 않다.')),
  ],
};

export const INTRO_CAGE: Lesson = {
  id: 'intro_cage', module: 'intro',
  title: T('The Cage and Tickets', '케이지와 티켓'),
  explain: [
    T('Slot machines take bills and pay with printed tickets (TITO: ticket in, ticket out). Play a ticket in another machine, cash it at a kiosk, or take it to the cage. Tickets expire; read the back.',
      '슬롯머신은 지폐를 받고 인쇄된 티켓으로 지급한다(TITO: 티켓 인, 티켓 아웃). 다른 기계에 넣어 치거나, 키오스크에서 현금으로 바꾸거나, 케이지에 가져간다. 티켓은 기한이 있으니 뒷면을 읽는다.'),
    T('Casino ATMs charge a fee every time, often $8 to $12. A credit-card cash advance costs more: a percentage plus interest from day one.',
      '카지노 ATM은 매번 수수료를 뗀다. 흔히 $8~$12. 신용카드 현금 서비스는 더 비싸다: 수수료율에 첫날부터 이자.'),
    T('Cash transactions over $10,000 in a day are reported to the government. Splitting cash to stay under that line on purpose is itself illegal.',
      '하루 $10,000가 넘는 현금 거래는 정부에 보고된다. 그 선을 피하려고 일부러 나누는 것 자체가 불법이다.'),
  ],
  bank: [
    Q(T('A slot machine pays you with…', '슬롯머신은 무엇으로 지급하나?'), [T('A printed ticket', '인쇄된 티켓'), T('Cash from a drawer in the machine', '기계 서랍에서 나오는 현금'), T('Chips', '칩'), T('Coins in the tray, like the old days', '옛날처럼 트레이에 동전')], 0, T('Modern machines use ticket in, ticket out (TITO).', '요즘 기계는 티켓 인, 티켓 아웃(TITO)을 쓴다.')),
    Q(T('Where can you cash a slot ticket?', '슬롯 티켓은 어디서 현금으로 바꾸나?'), [T('A kiosk or the cage', '키오스크나 케이지'), T('A blackjack dealer', '블랙잭 딜러'), T('The bartender only', '바텐더만'), T('Nowhere; play it', '못 바꾼다. 쳐야 한다')], 0, T('Kiosks and the cage both redeem tickets.', '키오스크와 케이지 모두 티켓을 바꿔 준다.')),
    Q(T('Do slot tickets last forever?', '슬롯 티켓은 영원히 유효한가?'), [T('No, they expire; check the back', '아니다. 기한이 있으니 뒷면을 확인한다'), T('Yes, until the casino changes owners', '카지노 주인이 바뀌기 전까지는 그렇다'), T('Yes, at any casino in the state', '그렇다, 주 안의 어느 카지노에서나'), T('Only on the day printed', '찍힌 날만')], 0, T('Each casino sets its own expiration period.', '유효 기간은 카지노마다 다르다.')),
    Q(T('What does a casino ATM usually cost per withdrawal?', '카지노 ATM 인출 수수료는 보통 얼마인가?'), [T('About $8–$12', '약 $8~$12'), T('Nothing', '없다'), T('About 50 cents', '약 50센트'), T('About $50', '약 $50')], 0, T('Casino ATM fees are high, and your own bank may add one too.', '카지노 ATM 수수료는 비싸고, 내 은행이 따로 수수료를 더할 수도 있다.')),
    Q(T('Which is the most expensive way to get gambling money?', '도박 자금을 마련하는 가장 비싼 방법은?'), [T('A credit-card cash advance', '신용카드 현금 서비스'), T('Cash from home', '집에서 가져온 현금'), T('Your bank’s own ATM at home', '집 근처 내 은행 ATM'), T('A debit card at the grocery store', '마트에서 직불카드로 캐시백')], 0, T('Cash advances charge a fee and start interest immediately.', '현금 서비스는 수수료가 붙고 이자가 바로 시작된다.')),
    Q(T('Cash transactions over what amount per day are reported?', '하루 얼마가 넘는 현금 거래가 보고되나?'), [T('$10,000', '$10,000'), T('$1,000', '$1,000'), T('$100,000', '$100,000'), T('Nothing is reported', '보고되지 않는다')], 0, T('Casinos file a currency transaction report for cash over $10,000 in a day.', '카지노는 하루 $10,000가 넘는 현금에 대해 현금 거래 보고서를 낸다.')),
    Q(T('Is it okay to cash out $9,500 twice in a day to avoid the report?', '보고를 피하려고 하루에 $9,500씩 두 번 바꿔도 되나?'), [T('No, deliberately splitting is illegal', '안 된다. 일부러 나누는 건 불법이다'), T('Yes, it is clever', '된다. 영리한 방법이다'), T('Yes, at different windows', '다른 창구에서면 된다'), T('Yes, as long as each one is under $10,000', '각각 $10,000 미만이면 괜찮다')], 0, T('Breaking up cash to dodge reporting is called structuring, and it is a crime on its own.', '보고를 피하려고 현금을 쪼개는 것을 스트럭처링이라 하며, 그 자체로 범죄다.')),
    Q(T('What do cage cashiers do with your cash?', '케이지 직원은 현금을 어떻게 다루나?'), [T('Count it face up, out loud, in front of you', '앞면이 보이게, 소리 내어, 당신 앞에서 센다'), T('Count it in the back', '안쪽에서 센다'), T('Run it through a machine in the back room', '뒷방 기계로 센다'), T('Trust your number', '당신이 말한 숫자를 믿는다')], 0, T('Counting in view of the customer and the camera protects both sides.', '손님과 카메라 앞에서 세는 것이 양쪽을 다 지킨다.')),
    Q(T('You won $40 in slot credits. How do you take it with you?', '슬롯 크레딧 $40을 땄다. 어떻게 가져가나?'), [T('Press cash out and take the ticket', '캐시아웃을 누르고 티켓을 가져간다'), T('Ask security', '경비에게 묻는다'), T('Wait for coins', '동전을 기다린다'), T('Leave the credits; they are saved', '크레딧을 둔다. 저장된다')], 0, T('Credits left on a machine can be played by the next person. Always cash out and take the ticket.', '기계에 남긴 크레딧은 다음 사람이 칠 수 있다. 언제나 캐시아웃하고 티켓을 챙긴다.')),
    Q(T('Best way to avoid ATM fees on a casino trip?', '카지노 여행에서 ATM 수수료를 피하는 가장 좋은 방법은?'), [T('Bring the cash you plan to spend', '쓸 만큼 현금으로 가져온다'), T('Use many small withdrawals', '조금씩 여러 번 뽑는다'), T('Use a credit card advance', '신용카드 현금 서비스를 쓴다'), T('Borrow from the dealer', '딜러에게 빌린다')], 0, T('Bringing your budget in cash avoids fees and makes it easy to stop.', '예산을 현금으로 가져오면 수수료도 없고 멈추기도 쉽다.')),
  ],
};

export const INTRO_SIGNS: Lesson = {
  id: 'intro_signs', module: 'intro',
  title: T('Reading the Table Sign', '테이블 표지판 읽기'),
  explain: [
    T('Every table has a sign or printed felt: the minimum and maximum bet, and the key rules. Read it before you sit.',
      '모든 테이블에는 표지판이나 펠트 문구가 있다: 최소·최대 베팅과 핵심 규칙. 앉기 전에 읽는다.'),
    T('Blackjack: “pays 3 to 2” is the classic payout; “6 to 5” adds about 1.4% to the house edge. “Dealer stands on soft 17” is better for you than “hits soft 17” by about 0.2%.',
      '블랙잭: “3 대 2 지급”이 원래 지급이고, “6 대 5”는 하우스 엣지를 약 1.4% 올린다. “딜러 소프트 17 스탠드”가 “소프트 17 히트”보다 약 0.2% 유리하다.'),
    T('Roulette: look for how many green zeros the wheel has. One zero is 2.70%, two zeros 5.26%, three zeros 7.69%. The payouts are the same.',
      '룰렛: 휠에 초록 제로가 몇 개인지 본다. 제로 하나는 2.70%, 둘은 5.26%, 셋은 7.69%. 지급은 같다.'),
  ],
  bank: [
    Q(T('A sign says “$15 MIN · $1,000 MAX”. What is the smallest bet allowed?', '표지판에 “최소 $15 · 최대 $1,000”. 허용되는 가장 작은 베팅은?'), [T('$15', '$15'), T('$1', '$1'), T('$10', '$10'), T('$1,000', '$1,000')], 0, T('The minimum applies to each main bet.', '최소 금액은 본 베팅 하나하나에 적용된다.')),
    Q(T('You bet $20 and get blackjack. At 3 to 2 you get…', '$20을 걸고 블랙잭. 3 대 2면 얼마를 받나?'), [T('$30', '$30'), T('$24', '$24'), T('$20', '$20'), T('$40', '$40')], 0, T('3 to 2 means $3 for every $2: $20 × 1.5 = $30.', '3 대 2는 $2마다 $3: $20 × 1.5 = $30.')),
    Q(T('Same $20 blackjack at 6 to 5?', '같은 $20 블랙잭이 6 대 5면?'), [T('$24', '$24'), T('$30', '$30'), T('$20', '$20'), T('$25', '$25')], 0, T('6 to 5 means $6 for every $5: $20 × 1.2 = $24.', '6 대 5는 $5마다 $6: $20 × 1.2 = $24.')),
    Q(T('Which blackjack sign is better for the player?', '플레이어에게 더 유리한 블랙잭 표지판은?'), [T('Pays 3 to 2, dealer stands on soft 17', '3 대 2, 딜러 소프트 17 스탠드'), T('Pays 6 to 5, dealer hits soft 17', '6 대 5, 딜러 소프트 17 히트'), T('Pays 6 to 5, dealer stands on soft 17', '6 대 5, 딜러 소프트 17 스탠드'), T('They are all the same', '모두 같다')], 0, T('3 to 2 and stand on soft 17 are both the player-friendly rules.', '3 대 2와 소프트 17 스탠드는 둘 다 플레이어에게 유리한 규칙이다.')),
    Q(T('Roughly how much does 6 to 5 add to the house edge?', '6 대 5는 하우스 엣지를 대략 얼마나 올리나?'), [T('About 1.4%', '약 1.4%'), T('About 0.01%', '약 0.01%'), T('About 10%', '약 10%'), T('Nothing', '전혀')], 0, T('Paying 6 to 5 instead of 3 to 2 costs the player about 1.4%.', '3 대 2 대신 6 대 5로 받으면 플레이어가 약 1.4%를 더 내준다.')),
    Q(T('Which roulette wheel has the lowest house edge?', '하우스 엣지가 가장 낮은 룰렛 휠은?'), [T('Single zero (0)', '싱글 제로 (0)'), T('Double zero (0, 00)', '더블 제로 (0, 00)'), T('Triple zero (0, 00, 000)', '트리플 제로 (0, 00, 000)'), T('All equal', '모두 같다')], 0, T('2.70% vs 5.26% vs 7.69%. Same payouts, more zeros.', '2.70%, 5.26%, 7.69%. 지급은 같고 제로만 늘어난다.')),
    Q(T('A triple-zero wheel pays a single number…', '트리플 제로 휠에서 숫자 하나 적중은 얼마를 주나?'), [T('35 to 1, same as the others', '35 대 1, 다른 휠과 같다'), T('36 to 1', '36 대 1'), T('38 to 1, to make up for the extra zero', '38 대 1, 제로가 늘어난 만큼'), T('30 to 1', '30 대 1')], 0, T('That is exactly why the extra zero raises the house edge.', '그래서 제로가 하나 늘면 하우스 엣지가 오른다.')),
    Q(T('“H17” on a blackjack sign means…', '블랙잭 표지판의 “H17”은 무슨 뜻인가?'), [T('Dealer hits soft 17', '딜러가 소프트 17에서 히트'), T('House edge 17%', '하우스 엣지 17%'), T('17 hands per hour', '시간당 17판'), T('Maximum 17 players', '최대 17명')], 0, T('H17 means the dealer hits soft 17; it costs the player about 0.2%.', 'H17은 딜러가 소프트 17에서 히트한다는 뜻이고, 플레이어에게 약 0.2% 불리하다.')),
    Q(T('Where else are rules written if there is no sign?', '표지판이 없으면 규칙은 어디에 쓰여 있나?'), [T('On the felt', '펠트 위에'), T('On the ceiling', '천장에'), T('On the chips', '칩에'), T('Nowhere', '어디에도 없다')], 0, T('Blackjack felts print the payout and the soft-17 rule.', '블랙잭 펠트에는 지급률과 소프트 17 규칙이 인쇄되어 있다.')),
    Q(T('Two tables: $10 at 6 to 5, $15 at 3 to 2. You plan $15 bets anyway. Pick…', '두 테이블: $10에 6 대 5, $15에 3 대 2. 어차피 $15씩 걸 생각이다. 어디로?'), [T('The $15 table at 3 to 2', '$15, 3 대 2 테이블'), T('The $10 table at 6 to 5', '$10, 6 대 5 테이블'), T('Either', '아무거나'), T('Neither', '둘 다 아니다')], 0, T('A lower minimum does not help if the rules cost you more on every hand.', '최소 베팅이 낮아도 매 판 규칙이 더 비싸면 이득이 아니다.')),
  ],
};

export const INTRO_TIPS: Lesson = {
  id: 'intro_tips', module: 'intro',
  title: T('Tips and Cocktails', '팁과 칵테일'),
  explain: [
    T('Drinks are usually free while you gamble. Tip the server: $1 per drink is normal, in cash or a chip. Servers would rather not get slot tickets.',
      '게임하는 동안 음료는 보통 무료다. 서버에게 팁: 한 잔에 $1이 보통이고, 현금이나 칩으로. 서버는 슬롯 티켓을 반기지 않는다.'),
    T('Dealers earn mostly from tips (“tokes”), usually pooled among the dealers on a shift. A common way to tip is a small bet for the dealer, placed in front of your own bet.',
      '딜러는 주로 팁(“토크”)으로 번다. 보통 그 교대의 딜러들이 모아서 나눈다. 흔한 팁 방법은 자기 베팅 앞에 딜러 몫의 작은 베팅을 놓는 것이다.'),
    T('Tipping never changes the cards. It changes the mood at the table and the dealer’s paycheck.',
      '팁은 카드를 바꾸지 않는다. 테이블 분위기와 딜러의 월급을 바꿀 뿐이다.'),
  ],
  bank: [
    Q(T('A normal tip for a free drink is…', '무료 음료에 대한 보통 팁은?'), [T('$1', '$1'), T('Nothing', '없다'), T('$10', '$10'), T('A slot ticket for 25 cents', '25센트짜리 슬롯 티켓')], 0, T('$1 per drink is the usual tip.', '한 잔에 $1이 보통이다.')),
    Q(T('Why do servers dislike slot tickets as tips?', '서버가 슬롯 티켓 팁을 싫어하는 이유는?'), [T('They must go cash them on their own time', '자기 시간에 따로 바꾸러 가야 해서'), T('Tickets are illegal', '티켓은 불법이라서'), T('Tickets lose value', '티켓은 가치가 떨어져서'), T('Tickets are worth less than cash at the cage', '티켓은 케이지에서 현금보다 덜 쳐준다')], 0, T('Cash or a chip is easier for the person you are tipping.', '현금이나 칩이 받는 사람에게 편하다.')),
    Q(T('How do you place a bet for the dealer in blackjack?', '블랙잭에서 딜러 몫 베팅은 어떻게 놓나?'), [T('A chip in front of your bet circle', '베팅 원 앞에 칩 하나'), T('Hand it to the dealer during the hand', '판 중에 딜러에게 건넨다'), T('Put it in the tip box yourself', '팁 상자에 직접 넣는다'), T('Tell the supervisor', '감독에게 말한다')], 0, T('If your hand wins, the dealer’s bet wins too.', '내 손이 이기면 딜러 베팅도 이긴다.')),
    Q(T('Does tipping the dealer improve your luck?', '딜러에게 팁을 주면 운이 좋아지나?'), [T('No, it has no effect on the cards', '아니다. 카드에 아무 영향이 없다'), T('Yes, a little', '조금은 그렇다'), T('Yes, if you tip big', '크게 주면 그렇다'), T('Yes, the dealer deals a little more carefully', '그렇다, 딜러가 조금 더 신경 써서 돌린다')], 0, T('Results are random. Tips are a courtesy, not a strategy.', '결과는 무작위다. 팁은 예의지 전략이 아니다.')),
    Q(T('At most casinos, dealer tips are…', '대부분의 카지노에서 딜러 팁은?'), [T('Pooled and shared among the dealers', '모아서 딜러들이 나눈다'), T('Kept by the casino', '카지노가 가진다'), T('Kept by that one dealer', '그 딜러 혼자 가진다'), T('Kept by whoever is dealing at that moment', '그 순간 딜링하던 사람이 가진다')], 0, T('Pooling is common: the whole shift shares.', '모아서 나누는 것이 흔하다: 교대 전체가 나눈다.')),
    Q(T('The dealer’s bet wins. What happens next?', '딜러 몫 베팅이 이겼다. 다음은?'), [T('The dealer collects it as a tip', '딜러가 팁으로 가져간다'), T('You get it back', '당신이 돌려받는다'), T('It stays for the next hand automatically', '자동으로 다음 판에 남는다'), T('The supervisor keeps it', '감독이 가진다')], 0, T('Winnings on a dealer bet go to the dealers.', '딜러 베팅의 상금은 딜러들 몫이다.')),
    Q(T('Are drinks free while you gamble?', '게임하는 동안 음료는 무료인가?'), [T('Usually, yes', '보통 그렇다'), T('Never', '절대 아니다'), T('Only water', '물만'), T('Only for high rollers', '큰손만')], 0, T('Free drinks for active players are standard in Las Vegas.', '라스베이거스에서는 게임 중인 손님에게 음료가 무료인 것이 일반적이다.')),
    Q(T('You hit a big side bet. A customary tip is about…', '사이드벳이 크게 맞았다. 관례적인 팁은 대략?'), [T('3–10% of the win', '상금의 3~10%'), T('50%', '50%'), T('Nothing', '없다'), T('Half of the win, split with the crew', '당첨금의 절반, 크루와 나눈다')], 0, T('A small percentage of a big win is a common courtesy.', '큰 상금의 몇 퍼센트를 주는 것이 흔한 예의다.')),
    Q(T('Is tipping required?', '팁은 의무인가?'), [T('No, but it is customary', '아니다, 하지만 관례다'), T('Yes, by law', '그렇다, 법이다'), T('Yes, or you are asked to leave', '그렇다, 안 주면 쫓겨난다'), T('Only on weekends', '주말에만')], 0, T('Tips are voluntary, but service workers rely on them.', '팁은 자발적이지만 서비스 직원은 팁에 기대어 산다.')),
    Q(T('Dealer base pay is usually…', '딜러 기본급은 보통?'), [T('Low; tips are most of the income', '낮다. 수입 대부분이 팁이다'), T('Very high', '아주 높다'), T('High; tips are a small extra on top', '높다, 팁은 약간의 덤이다'), T('Paid by players directly', '손님이 직접 준다')], 0, T('Dealers are typically paid a low hourly wage plus tokes.', '딜러는 보통 낮은 시급에 토크를 더해 받는다.')),
  ],
};

export const INTRO_PLAYERS_CARD: Lesson = {
  id: 'intro_players_card', module: 'intro',
  title: T('The Players Card', '플레이어스 카드'),
  explain: [
    T('A players card is free. Put it in a slot machine, or hand it to the dealer at a table, and the casino records your play.',
      '플레이어스 카드는 무료다. 슬롯머신에 꽂거나 테이블에서 딜러에게 주면 카지노가 플레이를 기록한다.'),
    T('Comps come from theo, your theoretical loss: average bet × hands or spins per hour × hours × the house edge the casino assumes. Casinos return a fraction of theo, often 20–40%, as food, rooms or free play.',
      '콤프는 띠오, 즉 이론상 손실에서 나온다: 평균 베팅 × 시간당 판(스핀) 수 × 시간 × 카지노가 가정하는 하우스 엣지. 카지노는 띠오의 일부, 흔히 20~40%를 식사·객실·프리 플레이로 돌려준다.'),
    T('The card never changes the odds. And never play longer or bigger just to earn a comp: you will almost always lose more than it is worth.',
      '카드는 확률을 바꾸지 않는다. 그리고 콤프를 받으려고 더 오래, 더 크게 치지 않는다: 거의 언제나 콤프보다 더 잃는다.'),
  ],
  bank: [
    Q(T('Does a players card make a slot machine pay less?', '플레이어스 카드를 꽂으면 슬롯이 덜 주나?'), [T('No, results don’t depend on the card', '아니다. 결과는 카드와 상관없다'), T('Yes, the machine knows you are being tracked', '그렇다, 기계가 추적 중인 걸 안다'), T('Only on weekends', '주말에만'), T('Only for big winners', '크게 이긴 사람만')], 0, T('The card tracks play; it doesn’t touch the game’s random results.', '카드는 플레이를 기록할 뿐 게임의 무작위 결과는 건드리지 않는다.')),
    Q(T('What is “theo”?', '“띠오”는 무엇인가?'), [T('The casino’s estimate of what you will lose', '당신이 잃을 것으로 카지노가 추정한 금액'), T('Your actual loss', '실제로 잃은 돈'), T('A type of comp', '콤프의 한 종류'), T('The comp dollars printed on your card', '카드에 찍힌 콤프 금액')], 0, T('Theo = average bet × rate of play × time × assumed edge.', '띠오 = 평균 베팅 × 플레이 속도 × 시간 × 가정 엣지.')),
    Q(T('$10 average bet, 60 hands/hour, 2 hours, 2% assumed edge. Theo?', '평균 베팅 $10, 시간당 60판, 2시간, 가정 엣지 2%. 띠오는?'), [T('$24', '$24'), T('$12', '$12'), T('$1,200', '$1,200'), T('$2', '$2')], 0, T('10 × 60 × 2 × 0.02 = $24.', '10 × 60 × 2 × 0.02 = $24.')),
    Q(T('With $24 theo and 30% back, your comp is about…', '띠오 $24에 30% 환원이면 콤프는 약?'), [T('$7', '$7'), T('$24', '$24'), T('$30', '$30'), T('$72', '$72')], 0, T('$24 × 0.30 ≈ $7.20.', '$24 × 0.30 ≈ $7.20.')),
    Q(T('How does a table game rate you without a machine?', '기계가 없는 테이블 게임은 어떻게 등급을 매기나?'), [T('A supervisor records your average bet and time', '감독이 평균 베팅과 시간을 기록한다'), T('It doesn’t', '매기지 않는다'), T('Cameras count your chips automatically', '카메라가 칩을 자동으로 센다'), T('You fill in a form', '당신이 서류를 쓴다')], 0, T('Hand your card to the dealer when you sit; the floor rates your play.', '앉을 때 카드를 딜러에게 주면 플로어가 플레이를 평가한다.')),
    Q(T('Is the players card free?', '플레이어스 카드는 무료인가?'), [T('Yes', '그렇다'), T('No, $20', '아니다, $20'), T('Only for locals', '현지인만'), T('Only after $1,000 of play', '$1,000 친 뒤에만')], 0, T('Sign-up is free at the players club desk.', '플레이어스 클럽 데스크에서 무료로 가입한다.')),
    Q(T('Best reason to use a players card?', '플레이어스 카드를 쓰는 가장 좋은 이유는?'), [T('You get something back for play you were doing anyway', '어차피 할 플레이에 대해 뭔가를 돌려받는다'), T('It improves your odds', '확률이 좋아진다'), T('It lets you bet more', '더 많이 걸 수 있다'), T('The machine pays more when a card is inserted', '카드를 꽂으면 기계가 더 많이 준다')], 0, T('It is a rebate on play you already planned.', '이미 계획한 플레이에 대한 환급이다.')),
    Q(T('You need $20 more theo for a free steak. You should…', '공짜 스테이크까지 띠오 $20이 모자란다. 어떻게 하나?'), [T('Stop at your planned limit anyway', '그래도 정한 한도에서 멈춘다'), T('Raise your bets until you get it', '받을 때까지 베팅을 올린다'), T('Play two more hours', '두 시간 더 친다'), T('Borrow money', '돈을 빌린다')], 0, T('Chasing comps usually costs more than the comp is worth.', '콤프를 쫓으면 보통 콤프 값보다 더 든다.')),
    Q(T('Why did the Aurelian give Lottie a suite?', '아우렐리안이 로티에게 스위트를 준 이유는?'), [T('Her expected losses were large', '그녀의 예상 손실이 컸기 때문에'), T('It was her birthday', '생일이라서'), T('Every guest at the table got a suite', '테이블 손님 전원이 스위트를 받았다'), T('Rooms are always free', '객실은 늘 무료라서')], 0, T('Comps scale with theo. Big bets, big comps.', '콤프는 띠오에 비례한다. 큰 베팅, 큰 콤프.')),
    Q(T('Free play is best described as…', '프리 플레이를 가장 잘 설명한 것은?'), [T('Credits you can only gamble with', '도박에만 쓸 수 있는 크레딧'), T('Cash you can take home immediately', '바로 가져갈 수 있는 현금'), T('A discount at the buffet', '뷔페 할인'), T('A higher payout percentage', '더 높은 환수율')], 0, T('Free play must be played through; only what it wins can be cashed.', '프리 플레이는 쳐야만 하고, 그것으로 딴 돈만 바꿀 수 있다.')),
  ],
};

export const INTRO_BUDGET: Lesson = {
  id: 'intro_budget', module: 'intro',
  title: T('Budget and Walking Away', '예산과 일어서는 법'),
  explain: [
    T('Decide before you sit: how much you can afford to lose, and when you will stand up. Bring that amount in cash and leave the cards at home.',
      '앉기 전에 정한다: 잃어도 되는 금액, 그리고 언제 일어설지. 그 금액만 현금으로 가져오고 카드는 집에 둔다.'),
    T('Never chase losses. The next hand does not know what happened before. Trying to win it back is how a bad night becomes a disaster.',
      '잃은 돈을 쫓지 않는다. 다음 판은 이전에 무슨 일이 있었는지 모른다. 되찾으려는 시도가 나쁜 밤을 재앙으로 만든다.'),
    T('Nina’s 40x rule: sit with 40 times the table minimum, so the swings don’t knock you out in ten minutes. If gambling stops being fun, help is free and confidential.',
      '니나의 40배 규칙: 테이블 최소의 40배를 갖고 앉으면 오르내림에 10분 만에 털리지 않는다. 도박이 더 이상 즐겁지 않다면 무료로, 비밀이 지켜지는 도움을 받을 수 있다.'),
  ],
  bank: [
    Q(T('When should you set your loss limit?', '손실 한도는 언제 정하나?'), [T('Before you sit down', '앉기 전에'), T('After your first loss', '처음 잃은 뒤에'), T('When you are down half', '절반 잃었을 때'), T('Never', '정하지 않는다')], 0, T('Limits work when they are made with a clear head.', '한도는 머리가 맑을 때 정해야 효과가 있다.')),
    Q(T('Under Nina’s 40x rule, how much do you need for a $15 table?', '니나의 40배 규칙으로 $15 테이블에 필요한 돈은?'), [T('$600', '$600'), T('$150', '$150'), T('$400', '$400'), T('$1,500', '$1,500')], 0, T('$15 × 40 = $600.', '$15 × 40 = $600.')),
    Q(T('You lost $200 and planned to stop at $200. You…', '$200을 잃었고 $200에서 멈추기로 했다. 당신은…'), [T('Stand up', '일어선다'), T('Get $100 more from the ATM', 'ATM에서 $100 더 뽑는다'), T('Double your bets to win it back', '되찾으려고 베팅을 두 배로'), T('Switch to a different game', '다른 게임으로 옮긴다')], 0, T('A limit is only a limit if you keep it.', '지켜야 한도다.')),
    Q(T('Red has come up 8 times in a row. The next spin is…', '빨강이 8번 연속 나왔다. 다음 스핀은?'), [T('Just as likely to be red as before', '전과 똑같이 빨강일 확률'), T('Less likely to be red, by about half', '빨강일 확률이 절반쯤으로 준다'), T('More likely red', '빨강일 확률이 더 높다'), T('More likely black, because it is due', '검정이 나올 차례라 검정일 확률이 높다')], 0, T('Each spin is independent. Believing otherwise is the gambler’s fallacy.', '스핀은 매번 독립이다. 다르게 믿는 것이 도박사의 오류다.')),
    Q(T('What is “chasing losses”?', '“손실 추격”이란?'), [T('Betting more to win back what you lost', '잃은 돈을 되찾으려고 더 거는 것'), T('Leaving after a loss', '잃은 뒤 떠나는 것'), T('Tracking wins in a notebook', '수첩에 승리를 기록하는 것'), T('Following a hot table from casino to casino', '뜨거운 테이블을 따라 카지노를 옮겨 다니기')], 0, T('Chasing turns a planned loss into an unplanned one.', '추격은 계획한 손실을 계획에 없던 손실로 바꾼다.')),
    Q(T('Best way to carry your gambling budget?', '도박 예산을 가져가는 가장 좋은 방법은?'), [T('In cash, only that amount', '그 금액만 현금으로'), T('All your cards', '카드 전부'), T('A casino marker', '카지노 마커'), T('Bank card, so you never run short', '모자라지 않게 은행 카드로')], 0, T('When the cash is gone, the night is done.', '현금이 떨어지면 그날 밤은 끝이다.')),
    Q(T('You are up $300. A good habit is…', '$300 이기고 있다. 좋은 습관은?'), [T('Set some aside that you won’t bet again', '다시 걸지 않을 몫을 떼어 둔다'), T('Bet it all on one hand', '한 판에 전부 건다'), T('Stay until you double it', '두 배가 될 때까지 머문다'), T('Raise your bets while the luck is running', '운이 따를 때 베팅을 올린다')], 0, T('Locking up part of a win keeps a good night good.', '딴 돈 일부를 잠가 두면 좋은 밤이 좋게 끝난다.')),
    Q(T('Set a time limit too, because…', '시간 한도도 정하는 이유는?'), [T('Expected loss grows with every hour you play', '치는 시간마다 예상 손실이 늘어서'), T('Casinos close at night', '카지노가 밤에 문을 닫아서'), T('The house edge rises after the first hour', '첫 한 시간이 지나면 하우스 엣지가 오른다'), T('It is the law', '법이라서')], 0, T('Theo = bet × hands × hours × edge. Hours count.', '띠오 = 베팅 × 판 수 × 시간 × 엣지. 시간이 곧 돈이다.')),
    Q(T('A casino offers free play to come back and “win it back.” This is…', '카지노가 “되찾으라”며 프리 플레이를 준다. 이것은?'), [T('A marketing hook; the edge is unchanged', '마케팅 미끼다. 엣지는 그대로다'), T('A sure way to recover', '확실한 회복 방법'), T('A fair chance to get even at better odds', '더 좋은 확률로 본전을 찾을 기회'), T('A legal obligation', '법적 의무')], 0, T('Free play brings you back to a game that still has a house edge.', '프리 플레이는 여전히 하우스 엣지가 있는 게임으로 당신을 다시 데려온다.')),
    Q(T('If gambling stops feeling like fun, you can…', '도박이 더 이상 즐겁지 않다면?'), [T('Call a free, confidential helpline', '무료로 비밀이 지켜지는 상담 전화에 연락한다'), T('Play bigger to feel it again', '다시 느끼려고 더 크게 건다'), T('Switch casinos', '카지노를 바꾼다'), T('Ignore it', '무시한다')], 0, T('Help is available any time. In the US: 1-800-MY-RESET. In Korea: 1336.', '도움은 언제든 받을 수 있다. 한국: 1336. 미국: 1-800-MY-RESET.')),
  ],
};

export const INTRO_LESSONS = [INTRO_ID, INTRO_ZONES, INTRO_CHIPS, INTRO_CAGE, INTRO_SIGNS, INTRO_TIPS, INTRO_PLAYERS_CARD, INTRO_BUDGET];
