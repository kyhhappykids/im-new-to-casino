// 5부 레슨 10개: 바카라 셈, 드로 규칙, 베팅과 EZ, 로드, 드래곤 타이거, 파이고우 타일, 시크보, VIP와 설날, 살롱 지급, 도박사의 오류.
// 숫자는 엔진의 정확 계산(src/games/baccarat.ts, dragontiger.ts, sicbo.ts)과 tools/sim_part5.ts(타일).
import { bankerDraws } from '../games/baccarat';
import { newTileSet, value2 } from '../games/paigowtiles';
import { sbMultiplier, TOTAL_PAYS, PAYS } from '../games/sicbo';
import { Lesson, Question, Text, spread } from './types';

const T = (en: string, ko: string): Text => ({ en, ko });
const Q = (q: Text, choices: Text[], answer: number, why: Text): Question => ({ q, choices, answer, why });
const $ = (n: number) => '$' + (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toFixed(2));
const pick = <X,>(r: () => number, a: X[]) => a[Math.floor(r() * a.length)];
const same = (s: string) => T(s, s);
function money4(right: number, wrong0: number[]): Text[] {
  const wrong = spread(right, wrong0, 0.01);
  const u = [...new Set(wrong.map(w => Math.round(w * 100) / 100).filter(w => Math.abs(w - right) > 0.004 && w >= 0))].slice(0, 3);
  return [right, ...u].map(v => same($(v)));
}
const CARD_NAMES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const cv = (i: number) => (i >= 9 ? 0 : i + 1);

export const BAC_COUNT: Lesson = {
  id: 'bac_count', module: 'asian', title: T('Counting a Baccarat Hand', '바카라 손 세기'),
  explain: [
    T('Aces count 1, two to nine count their face, tens and pictures count 0. Add the cards and keep only the last digit: 7 + 8 = 15 counts 5. The best hand is 9.', '에이스는 1, 2~9는 숫자대로, 10과 그림 카드는 0. 더해서 끝자리만 남긴다: 7 + 8 = 15는 5. 가장 좋은 손은 9.'),
    T('An 8 or 9 on the first two cards is a natural: nobody draws, the hand is over. Player and Banker are just the names of the two hands; you may bet on either.', '처음 두 장이 8이나 9면 내추럴: 아무도 더 받지 않고 끝난다. 플레이어와 뱅커는 두 손의 이름일 뿐이고, 어느 쪽에든 걸 수 있다.'),
  ],
  bank: [
    Q(T('King and nine count…', '킹과 9는?'), [same('9'), same('19'), same('0'), same('1')], 0, T('King is 0.', '킹은 0.')),
    Q(T('Seven, eight: count…', '7과 8은?'), [same('5'), same('15'), same('1'), same('8')], 0, T('15, last digit 5.', '15, 끝자리 5.')),
    Q(T('Ace and ace count…', '에이스와 에이스는?'), [same('2'), same('22'), same('11'), same('12')], 0, T('Aces are 1 in baccarat.', '바카라에서 에이스는 1.')),
    Q(T('A natural is…', '내추럴이란?'), [T('8 or 9 on the first two cards', '처음 두 장이 8이나 9'), T('Any 9', '어떤 9든'), T('A pair', '페어'), T('Three cards totalling 9', '세 장으로 9')], 0, T('Then nobody draws.', '그러면 아무도 받지 않는다.')),
    Q(T('Player 9 with three cards, Banker natural 8. Winner?', '플레이어 세 장 9, 뱅커 내추럴 8. 승자는?'), [T('Impossible: a natural ends the hand before any third card', '불가능: 내추럴이면 세 번째 카드 전에 끝난다'), T('Banker, because a natural always beats a drawn hand', '뱅커, 내추럴은 언제나 뽑은 패를 이긴다'), T('Tie', '타이'), T('Player: a three-card 9 beats a natural 8', '플레이어: 세 장 9가 내추럴 8을 이긴다')], 0, T('A natural on either side stops all drawing.', '어느 쪽이든 내추럴이면 아무도 받지 않는다.')),
    Q(T('Who decides whether a hand draws a third card?', '세 번째 카드를 받을지는 누가 정하나?'), [T('The printed rules', '인쇄된 규칙'), T('The dealer', '딜러'), T('The biggest bettor', '가장 크게 건 손님'), T('The pit boss', '피트 보스')], 0, T('Punto banco has no decisions after the bet.', '푼토 반코에는 베팅 후 결정이 없다.')),
    Q(T('Queen, jack, ten: count…', '퀸, 잭, 10은?'), [same('0'), same('30'), same('10'), same('3')], 0, T('All zero: “baccarat”, the worst hand.', '전부 0: “바카라”, 가장 나쁜 손.')),
    Q(T('Nine, nine, nine: count…', '9, 9, 9는?'), [same('7'), same('27'), same('9'), same('0')], 0, T('27, last digit 7.', '27, 끝자리 7.')),
  ],
  generate: r => {
    const n = r() < 0.6 ? 2 : 3; const cards = Array.from({ length: n }, () => Math.floor(r() * 13));
    const total = cards.reduce((a, c) => a + cv(c), 0) % 10;
    const names = cards.map(c => CARD_NAMES[c]).join(' + ');
    // 흔한 실수(그림 카드를 10으로 센다) 하나와, 나머지는 0~9에서 무작위: 가운데 값이 정답이 되지 않게
    const naive = cards.reduce((a, c) => a + Math.min(c + 1, 10), 0) % 10;
    const others = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(v => v !== total && v !== naive).sort(() => r() - 0.5);
    const wrong = (naive !== total ? [naive] : []).concat(others).slice(0, 3);
    const ch = [total, ...wrong].map(v => same(String(v)));
    return Q(T(`${names} counts:`, `${names}의 점수는?`), ch, 0, T(`Tens and pictures are 0, keep the last digit: ${total}.`, `10과 그림은 0, 끝자리만: ${total}.`));
  },
};

export const BAC_DRAW: Lesson = {
  id: 'bac_draw', module: 'asian', title: T('The Drawing Rules', '드로 규칙'),
  explain: [
    T('No natural? Player draws on 0–5 and stands on 6–7. If Player stands, Banker draws on 0–5 and stands on 6–7.', '내추럴이 없으면: 플레이어는 0~5면 받고 6~7이면 선다. 플레이어가 섰다면 뱅커도 0~5면 받고 6~7이면 선다.'),
    T('If Player drew, Banker follows the table: 0–2 always draws; 3 draws unless Player’s third card is 8; 4 draws on 2–7; 5 draws on 4–7; 6 draws on 6–7; 7 stands. Guests never need it. Dealers need it perfectly.', '플레이어가 받았다면 뱅커는 표를 따른다: 0~2는 항상 받고, 3은 플레이어 세 번째 카드가 8일 때만 빼고 받고, 4는 2~7, 5는 4~7, 6은 6~7일 때 받고, 7은 선다. 손님은 몰라도 되고, 딜러는 완벽히 알아야 한다.'),
  ],
  bank: [
    Q(T('Player has 5, no naturals. Player…', '플레이어 5, 내추럴 없음. 플레이어는?'), [T('Draws', '받는다'), T('Stands', '선다'), T('Chooses', '고른다'), T('Wins', '이긴다')], 0, T('0–5 draws.', '0~5는 받는다.')),
    Q(T('Player stands on 7. Banker has 5. Banker…', '플레이어 7로 섬. 뱅커 5. 뱅커는?'), [T('Draws', '받는다'), T('Stands', '선다'), T('Pushes', '푸시'), T('Wins', '이긴다')], 0, T('When Player stands, Banker draws on 0–5.', '플레이어가 서면 뱅커는 0~5에서 받는다.')),
    Q(T('Banker 3, Player’s third card an 8. Banker…', '뱅커 3, 플레이어 세 번째 카드 8. 뱅커는?'), [T('Stands', '선다'), T('Draws', '받는다'), T('Wins', '이긴다'), T('Burns a card', '카드를 버린다')], 0, T('3 draws unless the third card is 8.', '3은 세 번째 카드가 8일 때만 선다.')),
    Q(T('Banker 6, Player’s third card a 7. Banker…', '뱅커 6, 플레이어 세 번째 카드 7. 뱅커는?'), [T('Draws', '받는다'), T('Stands', '선다'), T('Pushes', '푸시'), T('Loses', '진다')], 0, T('6 draws only on 6 or 7.', '6은 6이나 7일 때만 받는다.')),
    Q(T('Banker 7 after Player drew. Banker…', '플레이어가 받은 뒤 뱅커 7. 뱅커는?'), [T('Stands', '선다'), T('Draws', '받는다'), T('Draws on 8–9 only', '8~9일 때만 받는다'), T('Splits', '나눈다')], 0, T('7 always stands.', '7은 항상 선다.')),
  ],
  generate: r => {
    const b = Math.floor(r() * 8); const p3 = r() < 0.2 ? null : Math.floor(r() * 10);
    const draws = bankerDraws(b, p3);
    const q = p3 === null
      ? T(`Player stood on ${6 + Math.floor(r() * 2)}. Banker has ${b}. Banker…`, `플레이어가 ${6 + Math.floor(r() * 2)}로 섰다. 뱅커 ${b}. 뱅커는?`)
      : T(`Player drew a third card worth ${p3}. Banker has ${b}. Banker…`, `플레이어의 세 번째 카드 값 ${p3}. 뱅커 ${b}. 뱅커는?`);
    return Q(q, [T(draws ? 'Draws' : 'Stands', draws ? '받는다' : '선다'), T(draws ? 'Stands' : 'Draws', draws ? '선다' : '받는다')], 0,
      p3 === null ? T('Player stood, so Banker draws on 0–5.', '플레이어가 섰으니 뱅커는 0~5에서 받는다.')
        : T('Banker 0–2 draws; 3 unless 8; 4 on 2–7; 5 on 4–7; 6 on 6–7; 7 stands.', '뱅커 0~2 받음, 3은 8만 빼고, 4는 2~7, 5는 4~7, 6은 6~7, 7은 섬.'));
  },
};

export const BAC_BETS: Lesson = {
  id: 'bac_bets', module: 'asian', title: T('Banker, Player, Tie and EZ', '뱅커, 플레이어, 타이, EZ'),
  explain: [
    T('Because of the drawing rules Banker wins about 45.9% of hands, Player 44.6%, Tie 9.5%. Banker pays 1 to 1 less 5% commission: edge 1.06%. Player pays even money: 1.24%. Tie at 8 to 1: 14.36% (at 9 to 1, 4.84%).', '드로 규칙 때문에 뱅커는 약 45.9%, 플레이어 44.6%, 타이 9.5%를 이긴다. 뱅커는 1 대 1에서 5% 수수료: 엣지 1.06%. 플레이어 1 대 1: 1.24%. 8 대 1 타이: 14.36% (9 대 1이면 4.84%).'),
    T('EZ Baccarat drops the commission; a Banker win with a three-card 7 pushes instead: 1.02%. The side bets are the price of the excitement: Dragon 7 (40 to 1) 7.61%, Panda 8 (25 to 1) 10.19%.', 'EZ 바카라는 수수료가 없고, 대신 뱅커가 세 장 7로 이기면 푸시: 1.02%. 사이드 베팅은 흥분의 값이다: 드래곤 7(40 대 1) 7.61%, 판다 8(25 대 1) 10.19%.'),
  ],
  bank: [
    Q(T('Cheapest standard bet?', '표준 바카라에서 가장 싼 베팅은?'), [T('Banker, 1.06%', '뱅커, 1.06%'), T('Player, 1.24%', '플레이어, 1.24%'), T('Tie, 14.36%', '타이, 14.36%'), T('All equal', '모두 같다')], 0, T('Even after the commission.', '수수료를 내고도.')),
    Q(T('Tie at 8 to 1 costs about…', '8 대 1 타이의 엣지는?'), [same('14.36%'), same('1.24%'), same('4.84%'), same('9.52%')], 0, T('Ten times more than Banker.', '뱅커의 열 배 넘게.')),
    Q(T('Player and Banker bets on a tie…', '타이가 나오면 플레이어·뱅커 베팅은?'), [T('Push', '푸시'), T('Lose', '진다'), T('Lose half', '절반을 잃는다'), T('Win 8 to 1', '8 대 1로 이긴다')], 0, T('Standard punto banco.', '표준 푼토 반코.')),
    Q(T('EZ Baccarat: Banker wins with a three-card 7. Banker bets…', 'EZ 바카라: 뱅커가 세 장 7로 이김. 뱅커 베팅은?'), [T('Push', '푸시'), T('Win even money', '1 대 1 승리'), T('Win 40 to 1', '40 대 1 승리'), T('Lose', '진다')], 0, T('That push replaces the commission.', '그 푸시가 수수료를 대신한다.')),
    Q(T('Dragon 7 pays 40 to 1 and costs…', '드래곤 7은 40 대 1, 엣지는?'), [same('7.61%'), same('1.02%'), same('0%'), same('25%')], 0, T('Hits about 2.25% of hands.', '약 2.25%의 판에서 나온다.')),
    Q(T('Panda 8 is…', '판다 8은?'), [T('Player wins with a three-card 8, 25 to 1', '플레이어가 세 장 8로 이기면 25 대 1'), T('Any 8', '어떤 8이든'), T('Banker natural 8', '뱅커 내추럴 8'), T('Banker wins with a three-card 8, 25 to 1', '뱅커가 세 장 8로 이기면, 25 대 1')], 0, T('Edge 10.19%.', '엣지 10.19%.')),
    Q(T('Why does Banker pay a commission?', '뱅커는 왜 수수료를 내나?'), [T('The drawing rules make Banker win slightly more often', '드로 규칙 때문에 뱅커가 조금 더 자주 이긴다'), T('Tradition only', '전통일 뿐'), T('Banker is the casino', '뱅커가 카지노라서'), T('Tradition from the salons; it changes nothing', '살롱 전통일 뿐, 아무것도 바꾸지 않는다')], 0, T('45.9% against 44.6%.', '45.9% 대 44.6%.')),
  ],
  generate: r => {
    const bet = pick(r, [25, 40, 50, 75, 100, 150, 200, 300, 500]);
    const k = pick(r, ['banker', 'player', 'tie', 'ez'] as const);
    if (k === 'banker') return Q(T(`Banker wins. ${$(bet)} on Banker is paid:`, `뱅커 승. 뱅커에 건 ${$(bet)}의 지급액은?`), money4(bet * 0.95, [bet, bet * 0.9, bet * 1.05, bet * 0.5]), 0, T(`Even money less 5%: ${$(bet * 0.95)}.`, `1 대 1에서 5%를 빼면 ${$(bet * 0.95)}.`));
    if (k === 'player') return Q(T(`Player wins. ${$(bet)} on Player is paid:`, `플레이어 승. 플레이어에 건 ${$(bet)}의 지급액은?`), money4(bet, [bet * 0.95, bet * 1.5, bet * 2]), 0, T('Even money, no commission.', '1 대 1, 수수료 없음.'));
    if (k === 'tie') return Q(T(`Tie. ${$(bet / 5)} on Tie is paid:`, `타이. 타이에 건 ${$(bet / 5)}의 지급액은?`), money4(bet / 5 * 8, [bet / 5 * 9, bet / 5, bet / 5 * 7]), 0, T('8 to 1.', '8 대 1.'));
    return Q(T(`EZ Baccarat. Banker wins 7 to 5 with three cards. ${$(bet)} on Banker:`, `EZ 바카라. 뱅커가 세 장으로 7 대 5 승. 뱅커에 건 ${$(bet)}는?`), [T('Push: the bet stays', '푸시: 베팅 그대로'), same($(bet)), same($(bet * 0.95)), T('Lose', '진다')], 0, T('Three-card Banker 7 pushes in EZ.', 'EZ에서 뱅커 세 장 7은 푸시.'));
  },
};

export const BAC_ROADS: Lesson = {
  id: 'bac_roads', module: 'asian', title: T('Reading the Roads', '로드 읽기'),
  explain: [
    T('The Bead Plate records each hand in order, down then across. The Big Road stacks streaks: same winner, same column; when the winner changes, start a new column. Ties are a slash on the last circle. A streak longer than six turns sideways: a dragon tail.', '비드 플레이트는 판을 순서대로 위에서 아래로, 그다음 옆으로 적는다. 빅 로드는 연속을 쌓는다: 같은 쪽이 이기면 같은 줄, 바뀌면 새 줄. 타이는 마지막 동그라미에 빗금. 여섯 칸보다 길면 옆으로 꺾인다: 드래곤 테일.'),
    T('The Big Eye Boy, Small Road and Cockroach Road describe the shape of the Big Road. None of them predicts anything: each hand comes from the shoe, which does not read the screen. Casinos supply the cards and pencils because believers stay longer. Dealers never comment on the road.', '빅 아이 보이, 스몰 로드, 코크로치 로드는 빅 로드의 모양을 설명할 뿐이다. 어느 것도 예측하지 않는다: 판은 슈에서 나오고, 슈는 화면을 읽지 않는다. 카지노가 카드와 연필을 주는 건 믿는 사람이 더 오래 앉기 때문이다. 딜러는 로드에 대해 말하지 않는다.'),
  ],
  bank: [
    Q(T('On the Big Road, a new column starts when…', '빅 로드에서 새 줄이 시작될 때는?'), [T('The winner changes', '이긴 쪽이 바뀔 때'), T('A tie comes', '타이가 나올 때'), T('Six hands pass', '여섯 판마다'), T('The shoe changes', '슈가 바뀔 때')], 0, T('Ties do not start columns.', '타이는 줄을 시작하지 않는다.')),
    Q(T('A tie on the Big Road is shown as…', '빅 로드의 타이 표시는?'), [T('A slash on the last circle', '마지막 동그라미의 빗금'), T('A new column', '새 줄'), T('A green circle in its own cell', '자기 칸의 초록 동그라미'), T('Nothing at all', '아무 표시 없음')], 0, T('The Bead Plate gives it its own green bead.', '비드 플레이트는 초록 구슬 하나를 따로 쓴다.')),
    Q(T('Nine Bankers in a row. The next hand is…', '뱅커 9연승. 다음 판은?'), [T('About 45.9% Banker, 44.6% Player, as always', '언제나처럼 뱅커 약 45.9%, 플레이어 44.6%'), T('A likely tie', '타이가 나올 듯'), T('Hot for Banker', '뱅커가 뜨겁다'), T('Due for Player after a run that long', '그렇게 길게 갔으니 플레이어 차례')], 0, T('Card removal moves this by hundredths of a percent at most.', '빠진 카드는 이걸 기껏해야 100분의 1퍼센트쯤 움직인다.')),
    Q(T('A guest asks Daniel, “Is Banker hot?” He says…', '손님이 다니엘에게 “뱅커가 뜨거워요?” 그의 대답은?'), [T('“Every hand is new.”', '“모든 판은 새 판입니다.”'), T('“Very hot, bet big.”', '“아주 뜨거워요, 크게 거세요.”'), T('“Player is due.”', '“플레이어 차례예요.”'), T('“Follow the Cockroach Road.”', '“코크로치 로드를 따라가세요.”')], 0, T('Dealers never give road advice.', '딜러는 로드 조언을 하지 않는다.')),
    Q(T('Why do casinos give out scorecards and pencils?', '카지노는 왜 점수 카드와 연필을 주나?'), [T('Pattern-hunters play longer', '패턴을 찾는 손님이 더 오래 친다'), T('They help players win', '손님이 이기게 돕는다'), T('It is the law', '법이다'), T('To count cards', '카드를 세라고')], 0, T('The road is a very good host.', '로드는 아주 훌륭한 호스트다.')),
    Q(T('A dragon tail is…', '드래곤 테일이란?'), [T('A streak that runs past six and turns sideways', '여섯 칸을 넘겨 옆으로 꺾인 연속'), T('A tie streak', '연속 타이'), T('A Dragon 7 win at the end of the shoe', '슈 끝의 드래곤 7 승리'), T('The last hand of the shoe', '슈의 마지막 판')], 0, T('Long streaks are normal in 70-odd hands a shoe.', '한 슈 70여 판이면 긴 연속은 평범하다.')),
    Q(T('Bead Plate or Big Road: which records every hand, ties included, in its own cell?', '비드 플레이트와 빅 로드 중 타이까지 모든 판을 제 칸에 적는 것은?'), [T('The Bead Plate', '비드 플레이트'), T('The Big Road', '빅 로드'), T('The Cockroach Road', '코크로치 로드'), T('Neither', '둘 다 아니다')], 0, T('The Big Road folds ties into slashes.', '빅 로드는 타이를 빗금으로 접는다.')),
    Q(T('Banker, Banker, Player, Banker on the Big Road makes…', '빅 로드에 뱅커, 뱅커, 플레이어, 뱅커를 적으면?'), [T('Three columns: two reds, one blue, one red', '세 줄: 빨강 둘, 파랑 하나, 빨강 하나'), T('Two columns', '두 줄'), T('One column of four, all marked together', '네 개가 한 줄, 모두 같이 표시'), T('Four columns', '네 줄')], 0, T('A new column every time the winner changes.', '이긴 쪽이 바뀔 때마다 새 줄.')),
    Q(T('The man at table six filled four scorecards and bet $5,000 on Player because a road “turned blue”. What changed in the shoe?', '6번 테이블 남자는 점수 카드 넉 장을 채우고 로드가 “파랗게 됐다”며 플레이어에 5천 달러를 걸었다. 슈에서 무엇이 바뀌었나?'), [T('Nothing', '아무것도'), T('Player became likelier', '플레이어가 유리해졌다'), T('Banker became likelier', '뱅커가 유리해졌다'), T('Ties became likelier', '타이가 유리해졌다')], 0, T('The screen describes; the shoe decides.', '화면은 설명하고, 슈가 정한다.')),
    Q(T('The derived roads (Big Eye Boy and others) show…', '파생 로드(빅 아이 보이 등)가 보여 주는 것은?'), [T('Whether the Big Road’s shape repeats; nothing about the next hand', '빅 로드 모양이 반복되는지. 다음 판은 아니다'), T('Which side the next hand favors, based on the pattern', '무늬로 본 다음 판의 유리한 쪽'), T('How the cut card was placed when the shoe began', '슈를 시작할 때 컷 카드 위치'), T('Which side is due next, read from the pattern', '무늬로 읽는 다음 차례')], 0, T('Red means repeating, blue means changing: description, not prediction.', '빨강은 반복, 파랑은 변화: 설명이지 예측이 아니다.')),
  ],
};

export const DT_BASICS: Lesson = {
  id: 'dt_basics', module: 'asian', title: T('Dragon Tiger', '드래곤 타이거'),
  explain: [
    T('One card to Dragon, one to Tiger. King high, ace low, suits do not matter. Dragon and Tiger pay even money; on a tie they lose half. That half is the whole house edge: 3.73%.', '드래곤에 한 장, 타이거에 한 장. 킹이 가장 높고 에이스가 가장 낮고, 무늬는 상관없다. 드래곤·타이거는 1 대 1, 비기면 절반을 잃는다. 그 절반이 하우스 엣지 전부: 3.73%.'),
    T('A tie comes about 7.47% of the time with eight decks. Tie at 11 to 1: 10.36%; at 8 to 1: 32.77%. Suited tie at 50 to 1: 13.98%. About 140 rounds an hour: the simplest game is one of the most expensive per hour.', '8덱에서 타이는 약 7.47%. 11 대 1이면 10.36%, 8 대 1이면 32.77%. 같은 무늬 타이 50 대 1은 13.98%. 시간당 약 140판: 가장 단순한 게임이 시간당 가장 비싼 축에 든다.'),
  ],
  bank: [
    Q(T('Dragon 7, Tiger 7. A $20 Dragon bet…', '드래곤 7, 타이거 7. 드래곤 $20 베팅은?'), [T('Loses $10', '$10을 잃는다'), T('Pushes', '푸시'), T('Loses $20', '$20을 잃는다'), T('Wins $20', '$20을 딴다')], 0, T('Half the bet on a tie.', '타이면 절반.')),
    Q(T('Which is higher in Dragon Tiger?', '드래곤 타이거에서 더 높은 카드는?'), [T('2 over ace', '에이스보다 2'), T('Ace over king', '킹보다 에이스'), T('Spades over hearts', '하트보다 스페이드'), T('10 over jack', '잭보다 10')], 0, T('Ace is the lowest card.', '에이스가 가장 낮다.')),
    Q(T('Dragon/Tiger edge with half-loss ties?', '비기면 절반을 잃을 때 드래곤·타이거 엣지는?'), [same('3.73%'), same('1.06%'), same('7.47%'), same('0%')], 0, T('Half of a 7.47% tie.', '7.47% 타이의 절반.')),
    Q(T('Same cards, tie paying 8 to 1 instead of 11 to 1. Edge…', '같은 카드인데 타이가 11 대 1 대신 8 대 1이면 엣지는?'), [T('About 32.8% instead of 10.4%', '10.4% 대신 약 32.8%'), T('Zero', '0'), T('Lower', '낮아진다'), T('Unchanged, the tie is a side bet', '그대로, 타이는 사이드 베팅이니까')], 0, T('Read the sign.', '표지판을 읽자.')),
    Q(T('$10 a round, 140 rounds an hour, 3.73%. Expected cost per hour?', '판당 $10, 시간당 140판, 3.73%. 시간당 예상 비용은?'), [T('About $52', '약 $52'), T('About $10', '약 $10'), T('About $5', '약 $5'), T('About $140', '약 $140')], 0, T('10 × 140 × 0.0373 = 52.22.', '10 × 140 × 0.0373 = 52.22.')),
  ],
  generate: r => {
    const bet = pick(r, [10, 20, 25, 30, 40, 50, 100, 200]);
    const k = pick(r, ['win', 'tieMain', 'tieBet', 'suited'] as const);
    if (k === 'win') return Q(T(`Dragon king, Tiger 9. ${$(bet)} on Dragon:`, `드래곤 킹, 타이거 9. 드래곤에 건 ${$(bet)}는?`), [T(`Wins ${$(bet)}`, `${$(bet)} 승`), T(`Loses ${$(bet)}`, `${$(bet)} 패`), T(`Loses ${$(bet / 2)}`, `${$(bet / 2)} 잃음`), T('Push', '푸시')], 0, T('King is high.', '킹이 높다.'));
    if (k === 'tieMain') return Q(T(`Dragon 4, Tiger 4. ${$(bet)} on Tiger:`, `드래곤 4, 타이거 4. 타이거에 건 ${$(bet)}는?`), [T(`Loses ${$(bet / 2)}`, `${$(bet / 2)} 잃음`), T('Push', '푸시'), T(`Loses ${$(bet)}`, `${$(bet)} 패`), T(`Wins ${$(bet)}`, `${$(bet)} 승`)], 0, T('Ties take half.', '타이는 절반을 가져간다.'));
    if (k === 'tieBet') return Q(T(`Dragon queen, Tiger queen. ${$(bet)} on Tie (11 to 1) is paid:`, `드래곤 퀸, 타이거 퀸. 타이(11 대 1)에 건 ${$(bet)}의 지급액은?`), money4(bet * 11, [bet * 8, bet * 12, bet * 10]), 0, T('11 to 1.', '11 대 1.'));
    return Q(T(`Dragon 6♥, Tiger 6♥. ${$(bet)} on Suited Tie (50 to 1):`, `드래곤 하트 6, 타이거 하트 6. 수티드 타이(50 대 1)에 건 ${$(bet)}는?`), money4(bet * 50, [bet * 11, bet * 25, bet * 40]), 0, T('Same rank and suit: 50 to 1.', '숫자와 무늬가 같으면 50 대 1.'));
  },
};

export const TILES_BASICS: Lesson = {
  id: 'tiles_basics', module: 'asian', title: T('Pai Gow Tiles', '파이고우 타일'),
  explain: [
    T('Thirty-two Chinese dominoes, no blanks; ones and fours are red, half of the double six is red. Four tiles each, set into a high hand and a low hand of two. Win both to win, lose both to lose, one each is a push. Winning hands pay 5% commission.', '중국 도미노 32개, 빈 칸 없음. 1점과 4점은 빨강, 6-6은 절반이 빨강. 각자 넷을 받아 두 장씩 높은 손과 낮은 손으로 나눈다. 둘 다 이기면 승, 둘 다 지면 패, 하나씩이면 푸시. 이긴 손은 5% 수수료.'),
    T('Pairs rank first: Gee Joon (1-2 with 2-4) on top, then Teen 6-6, Day 1-1, Yun 4-4, Gor 1-3 and down to the four mixed pairs. Then Wong (Teen or Day with a 9) and Gong (with an 8). Then points: last digit, the Gee Joon tiles count 3 or 6. Equal points: the higher single tile wins; identical (a copy) or 0–0 goes to the bank. Against the house way a player gives up about 2.5%; banking cuts it to about half a percent.', '페어가 먼저: 맨 위가 지존(1-2와 2-4), 그다음 틴 6-6, 데이 1-1, 윤 4-4, 고 1-3, 아래로 섞인 페어 넷까지. 그다음 왕(틴·데이 + 9)과 공(+ 8). 그다음 점수: 끝자리, 지존 타일은 3이나 6. 점수가 같으면 높은 단일 타일이 이기고, 같으면(카피) 또는 0 대 0이면 뱅커. 하우스 웨이 상대로 손님은 약 2.5%를 내주고, 뱅커를 잡으면 약 0.5%.'),
  ],
  bank: [
    Q(T('The highest hand in pai gow tiles?', '파이고우 타일에서 가장 높은 손은?'), [T('Gee Joon: 1-2 with 2-4', '지존: 1-2와 2-4'), T('Two 9s', '9 두 개'), T('Teen Wong', '틴 왕'), T('Pair of Teens, the double sixes', '티 페어, 6-6 두 개')], 0, T('The Supreme Pair.', '지존 페어.')),
    Q(T('Teen (6-6) with a 4-5 is…', '틴(6-6)과 4-5는?'), [T('A Wong, worth 11', '왕, 11점'), T('Worth 1 point', '1점'), T('A Gong, worth 10', '공, 10점'), T('A pair', '페어')], 0, T('Teen or Day with a 9-spot tile.', '틴이나 데이 + 9점 타일.')),
    Q(T('Player 0, bank 0, player’s high tile is a Teen. Winner?', '손님 0점, 뱅커 0점, 손님 높은 타일이 틴. 승자는?'), [T('The bank: 0–0 always goes to the bank', '뱅커: 0 대 0은 언제나 뱅커'), T('Redeal', '다시 돌린다'), T('Push', '푸시'), T('The player, on the higher tile', '높은 타일을 가진 플레이어')], 0, T('Zero ties ignore the tiles.', '0 대 0은 타일을 보지 않는다.')),
    Q(T('Both hands 7 points, both highest tiles 3-4 and 2-5 (both Chop Chit). Winner?', '둘 다 7점, 높은 타일이 3-4와 2-5(둘 다 잡칠). 승자는?'), [T('The bank (copy)', '뱅커 (카피)'), T('The player', '손님'), T('Push', '푸시'), T('The higher pip count', '점이 많은 쪽')], 0, T('The mixed sevens rank equally.', '섞인 7은 같은 순위.')),
    Q(T('Can a 1-2 count as 6?', '1-2를 6으로 셀 수 있나?'), [T('Yes, the Gee Joon tiles count 3 or 6', '그렇다, 지존 타일은 3이나 6'), T('Only when it is paired with the other Gee Joon tile', '다른 지준 타일과 짝을 이룰 때만'), T('Only in pairs', '페어일 때만'), T('No, 1-2 always counts as 3', '아니다, 1-2는 언제나 3')], 0, T('Whichever is better for the hand.', '손에 유리한 쪽으로.')),
    Q(T('Are there blank halves on pai gow tiles?', '파이고우 타일에 빈 칸이 있나?'), [T('No: every half shows 1 to 6 pips', '없다: 모든 칸에 점이 1~6개'), T('Yes, one blank-blank', '있다, 빈 칸 두 개짜리 하나'), T('Yes, seven of them', '있다, 일곱 개'), T('Yes, seven tiles have one blank half', '그렇다, 일곱 개는 한쪽이 비어 있다')], 0, T('Western dominoes have blanks; Chinese dominoes do not.', '서양 도미노엔 빈 칸이 있고 중국 도미노엔 없다.')),
    Q(T('Why does Mei bank so often?', '메이는 왜 그렇게 자주 뱅커를 잡나?'), [T('The bank wins copies: about 0.5% instead of 2.5%', '뱅커가 카피를 가져간다: 2.5% 대신 약 0.5%'), T('Banking lets her see everyone’s tiles before she sets', '뱅커는 맞추기 전에 모두의 타일을 본다'), T('Players may not bank in Las Vegas', '라스베이거스에선 손님이 뱅커를 못 잡는다'), T('The bank pays no commission at all', '뱅커는 수수료를 전혀 안 낸다')], 0, T('Patience is also a strategy.', '인내도 전략이다.')),
  ],
  generate: r => {
    const all = newTileSet(); const a = all[Math.floor(r() * 32)]; let b = all[Math.floor(r() * 32)]; while (b.id === a.id) b = all[Math.floor(r() * 32)];
    const v = value2(a, b);
    const right = v.label;
    const others = new Set<string>(); const pool = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    while (others.size < 3) { const x = pick(r, pool); if (x !== right[0]) others.add(x); }
    return Q(T(`Two-tile hand ${a.a}-${a.b} and ${b.a}-${b.b}. What is it?`, `두 장 손 ${a.a}-${a.b}와 ${b.a}-${b.b}. 이 손은?`),
      [T(right[0], right[1]), ...[...others].map(x => T(x, `${x}점`))], 0,
      T('Pairs first, then Wong/Gong, then the last digit (Gee Joon tiles count 3 or 6).', '페어가 먼저, 그다음 왕·공, 그다음 끝자리 (지존 타일은 3이나 6).'));
  },
};

export const SICBO_BASICS: Lesson = {
  id: 'sicbo_basics', module: 'asian', title: T('Sic Bo', '시크보'),
  explain: [
    T('Three dice, 216 equally likely results. Small (4–10) and Big (11–17) pay even money and lose to any triple: 105 winning results each, edge 2.78%. Odd and Even work the same way.', '주사위 셋, 216가지가 똑같이 나온다. 스몰(4~10)과 빅(11~17)은 1 대 1이고 트리플에 진다: 각각 105가지에서 이겨 엣지 2.78%. 홀·짝도 같다.'),
    T('Single number: pays 1, 2 or 3 to 1 for one, two or three matching dice: 7.87%. Specific triple 180 to 1 (fair would be 215): 16.2%. Any triple 30 to 1: 13.89%. Totals 9.7% to 19%. The brighter the square, the more it costs.', '단일 숫자: 맞는 주사위 하나·둘·셋에 1·2·3 대 1: 7.87%. 특정 트리플 180 대 1(공정하면 215): 16.2%. 애니 트리플 30 대 1: 13.89%. 합계 베팅 9.7%~19%. 칸이 밝을수록 비싸다.'),
  ],
  bank: [
    Q(T('Best bets on the Sic Bo table?', '시크보 테이블에서 가장 좋은 베팅은?'), [T('Small, Big, Odd, Even: 2.78%', '스몰·빅·홀·짝: 2.78%'), T('Specific triple', '특정 트리플'), T('Total 4', '합 4'), T('Any triple, because it pays 30 to 1', '애니 트리플, 30 대 1이니까')], 0, T('They only lose to the six triples.', '여섯 가지 트리플에서만 진다.')),
    Q(T('4-4-4: a Big bet…', '4-4-4: 빅 베팅은?'), [T('Loses', '진다'), T('Wins', '이긴다'), T('Pushes', '푸시'), T('Wins 30 to 1', '30 대 1')], 0, T('Any triple beats Small and Big, even though 12 is “big”.', '12가 “빅”이어도 트리플이면 진다.')),
    Q(T('Specific triple pays 180 to 1. Fair odds would be…', '특정 트리플은 180 대 1. 공정한 배당은?'), [T('215 to 1', '215 대 1'), T('180 to 1', '180 대 1'), T('30 to 1', '30 대 1'), T('6 to 1', '6 대 1')], 0, T('One way in 216.', '216가지 중 하나.')),
    Q(T('How many of the 216 results are triples?', '216가지 중 트리플은 몇 가지?'), [same('6'), same('1'), same('18'), same('36')], 0, T('1-1-1 through 6-6-6.', '1-1-1부터 6-6-6까지.')),
    Q(T('Single number 5 bet, dice 5-5-2. Pays…', '단일 숫자 5 베팅, 주사위 5-5-2. 지급은?'), [T('2 to 1', '2 대 1'), T('1 to 1', '1 대 1'), T('3 to 1', '3 대 1'), T('Loses', '진다')], 0, T('Two fives: 2 to 1.', '5가 둘: 2 대 1.')),
  ],
  generate: r => {
    const d: [number, number, number] = [1 + Math.floor(r() * 6), 1 + Math.floor(r() * 6), 1 + Math.floor(r() * 6)];
    const bet = pick(r, [10, 20, 25, 50, 100]);
    const b = pick(r, [{ kind: 'small' as const }, { kind: 'big' as const }, { kind: 'single' as const, n: d[Math.floor(r() * 3)] }, { kind: 'total' as const, n: d[0] + d[1] + d[2] < 4 || d[0] + d[1] + d[2] > 17 ? 10 : d[0] + d[1] + d[2] }, { kind: 'anyTriple' as const }]);
    const m = sbMultiplier(b, d);
    const name = b.kind === 'small' ? T('Small', '스몰') : b.kind === 'big' ? T('Big', '빅') : b.kind === 'single' ? T(`single ${b.n}`, `단일 숫자 ${b.n}`) : b.kind === 'total' ? T(`total ${b.n} (${TOTAL_PAYS[b.n]} to 1)`, `합계 ${b.n} (${TOTAL_PAYS[b.n]} 대 1)`) : T(`any triple (${PAYS.anyTriple} to 1)`, `애니 트리플 (${PAYS.anyTriple} 대 1)`);
    const right = m > 0 ? T(`Wins ${$(bet * m)}`, `${$(bet * m)} 승`) : T(`Loses ${$(bet)}`, `${$(bet)} 패`);
    const wrongs = [m > 0 ? T(`Loses ${$(bet)}`, `${$(bet)} 패`) : T(`Wins ${$(bet)}`, `${$(bet)} 승`), T(`Wins ${$(bet * (Math.abs(m) + 1))}`, `${$(bet * (Math.abs(m) + 1))} 승`), T('Push', '푸시')];
    return Q(T(`Dice ${d.join('-')}. ${$(bet)} on ${name.en}:`, `주사위 ${d.join('-')}. ${name.ko}에 ${$(bet)}:`), [right, ...wrongs], 0, T('Small 4–10, Big 11–17, both lose to any triple; singles pay per matching die.', '스몰 4~10, 빅 11~17, 둘 다 트리플에 진다. 단일 숫자는 맞는 주사위 수만큼.'));
  },
};

export const VIP_HOSTING: Lesson = {
  id: 'vip_hosting', module: 'asian', title: T('New Year, Hosts and Rebates', '설날, 호스트, 손실 할인'),
  explain: [
    T('In the month that holds Lunar New Year, Strip baccarat win can jump by 80% or more over the year before, just because the holiday moved. Hosts prepare: red and gold, oranges, the number 8, no fourth floor, no clocks as gifts, and the guest speaks first.', '설이 든 달에는 연휴가 옮겨 갔다는 이유만으로 스트립 바카라 승리액이 전년보다 80% 넘게 뛰기도 한다. 호스트는 준비한다: 빨강과 금색, 귤, 숫자 8, 4층 없음, 시계 선물 금지, 손님이 먼저 말하기.'),
    T('Big players negotiate a discount on loss (DOL): a share of their losses back in cash, usually with a minimum playing time. It lowers the price of each hand but rewards playing longer and bigger. Ask the honest question: would I play more because of it?', '큰손은 손실 할인(DOL)을 협상한다: 잃은 돈의 일부를 현금으로 돌려받고, 보통 최소 플레이 시간이 붙는다. 판당 가격은 낮추지만, 더 오래 더 크게 치는 것에 보상한다. 정직한 질문은 하나: 그것 때문에 내가 더 치게 되나?'),
  ],
  bank: [
    Q(T('A 10% discount on loss after a $100,000 losing trip returns…', '10% 손실 할인, 10만 달러를 잃은 여행. 돌려받는 돈은?'), [same('$10,000'), same('$1,000'), same('$100,000'), T('Nothing', '없음')], 0, T('Paid only if you lose.', '잃었을 때만 준다.')),
    Q(T('If the same player wins $100,000, the DOL pays…', '같은 손님이 10만 달러를 따면 손실 할인은?'), [T('Nothing', '없음'), same('$10,000'), same('$5,000'), T('Double', '두 배')], 0, T('A rebate on losses only.', '손실에만 주는 할인.')),
    Q(T('Why is 8 lucky for many Chinese guests?', '많은 중국인 손님에게 8이 행운인 이유는?'), [T('It sounds like prosperity', '번영과 소리가 비슷하다'), T('It is the house edge', '하우스 엣지라서'), T('Eight decks', '8덱이라서'), T('No reason', '이유 없음')], 0, T('And 4 sounds like death.', '그리고 4는 죽음과 소리가 같다.')),
    Q(T('A good gift for a Chinese guest at New Year?', '설날 중국인 손님에게 좋은 선물은?'), [T('Mandarin oranges', '귤'), T('A clock', '시계'), T('Four of anything', '무엇이든 네 개'), T('White flowers', '흰 꽃')], 0, T('A clock as a gift is a bad omen.', '시계 선물은 불길하게 여긴다.')),
    Q(T('Why do loss rebates usually require minimum play?', '손실 할인에 보통 최소 플레이 조건이 붙는 이유는?'), [T('The edge needs many hands to outweigh the rebate', '할인을 이기려면 엣지가 많은 판에 걸쳐 작동해야 한다'), T('To tire the player so the rebate is never claimed', '지쳐서 리베이트를 못 받게 하려고'), T('So the guest has time to win it back', '손님이 만회할 시간을 주려고'), T('A Board rule', '보드 규정')], 0, T('A short lucky run plus a rebate can cost the casino.', '짧은 행운에 할인까지 붙으면 카지노가 손해 볼 수 있다.')),
    Q(T('Lunar New Year falls in January one year and February the next. February baccarat win on the Strip…', '설이 한 해는 1월, 다음 해는 2월. 스트립의 2월 바카라 승리액은?'), [T('Can jump 80% or more year over year', '전년보다 80% 넘게 뛸 수 있다'), T('Is not reported', '보고하지 않는다'), T('Always falls', '언제나 떨어진다'), T('Stays the same; the holiday is the same week', '그대로, 명절은 늘 같은 주니까')], 0, T('Nevada’s Gaming Control Board reports it every month.', '네바다 게이밍 컨트롤 보드가 매달 발표한다.')),
    Q(T('A host’s job with a premium guest is to…', '큰손 손님을 맡은 호스트의 일은?'), [T('Make the visit good and the offer clear, never to push more play', '방문을 즐겁게, 제안은 분명하게. 더 치라고 떠밀지는 않는다'), T('Hide the edge so the guest enjoys the evening', '손님이 즐기도록 엣지를 감춘다'), T('Match any offer from a rival so the guest never leaves', '경쟁사 제안을 맞춰 손님을 놓치지 않는다'), T('Keep the guest playing as long as possible', '손님이 최대한 오래 치게 한다')], 0, T('Wei sells tea and service, not luck.', '웨이는 운이 아니라 차와 서비스를 판다.')),
    Q(T('Red envelopes (lai see) handed to staff at New Year should be…', '설날 직원에게 건네진 붉은 봉투(라이씨)는?'), [T('Handled under the house’s toke rules, like any tip', '여느 팁처럼 하우스의 팁 규칙대로 처리한다'), T('Returned with a polite refusal, as gifts are forbidden', '선물은 금지라 정중히 거절하며 돌려준다'), T('Returned with a lecture', '설교와 함께 돌려준다'), T('Kept privately, since they are gifts', '선물이니 개인이 갖는다')], 0, T('Lottie dropped it, unopened, in the dealers’ toke box.', '로티는 열지 않고 딜러 팁 상자에 넣었다.')),
    Q(T('Victor offers 15% back on losses; Wei offers nothing extra. Mr. Lau stays because…', '빅터는 손실 15% 할인, 웨이는 추가 제안 없음. 라우 선생님이 남은 이유는?'), [T('He trusts the people and the tea, and he was told the real price', '사람과 차를 믿고, 진짜 가격을 들었다'), T('Victor’s casino has a worse table game license', '빅터 카지노의 테이블 허가가 더 나쁘다'), T('Wei promised him a bigger credit line next month', '웨이가 다음 달 더 큰 크레딧을 약속했다'), T('The rebate was smaller than it looked on paper', '리베이트가 서류에 보이는 것보다 작았다')], 0, T('Price first; the rest is hospitality.', '가격이 먼저, 나머지는 환대.')),
    Q(T('Lottie’s answer to Mr. Lau was honest because…', '로티의 대답이 정직했던 이유는?'), [T('She told him what the offer costs, not what he might win', '그가 딸 수 있는 게 아니라 그 제안의 비용을 말했다'), T('She promised the Palazzo would treat him better', '팔라초가 더 잘 대접하겠다고 약속했다'), T('She insulted Victor', '빅터를 모욕했다'), T('She promised a win', '승리를 약속했다')], 0, T('Price first.', '가격이 먼저.')),
  ],
};

export const SALON_PAY: Lesson = {
  id: 'salon_pay', module: 'asian', title: T('The Salon: Squeeze and Payouts', '살롱: 스퀴즈와 지급'),
  explain: [
    T('In a squeeze game the cards are dealt face down and the guest with the highest Player bet squeezes the Player cards; the highest Banker bet squeezes Banker’s. Guests may bend the cards; every shoe uses new decks.', '스퀴즈 게임에서는 카드를 엎어서 딜하고, 플레이어에 가장 많이 건 손님이 플레이어 카드를, 뱅커에 가장 많이 건 손님이 뱅커 카드를 스퀴즈한다. 손님은 카드를 구부려도 되고, 슈마다 새 덱을 쓴다.'),
    T('The squeeze changes nothing: the cards were set when the shoe was shuffled. It changes the next eight seconds, and the dealer never takes that away. Payouts: Banker even money less 5%, Player even money, Tie 8 to 1 with Player and Banker bets pushing.', '스퀴즈는 아무것도 바꾸지 않는다. 카드는 슈를 섞을 때 정해졌다. 다음 8초를 바꿀 뿐이고, 딜러는 그걸 빼앗지 않는다. 지급: 뱅커 1 대 1에서 5%, 플레이어 1 대 1, 타이 8 대 1, 플레이어·뱅커 베팅은 푸시.'),
  ],
  bank: [
    Q(T('Who squeezes the Player cards?', '플레이어 카드는 누가 스퀴즈하나?'), [T('The guest with the highest Player bet', '플레이어에 가장 많이 건 손님'), T('The dealer', '딜러'), T('The guest with the biggest Banker bet', '뱅커에 가장 크게 건 손님'), T('The pit boss', '피트 보스')], 0, T('Highest bet on that side.', '그쪽에 가장 많이 건 손님.')),
    Q(T('After a squeeze shoe the cards are…', '스퀴즈 슈가 끝나면 카드는?'), [T('Retired; new decks for the next shoe', '폐기, 다음 슈는 새 덱'), T('Ironed and reused', '펴서 다시 쓴다'), T('Given to the guest', '손님에게 준다'), T('Reshuffled into the next shoe', '다음 슈에 섞는다')], 0, T('Bent cards could be recognized later.', '구부린 카드는 나중에 알아볼 수 있다.')),
    Q(T('Does squeezing change the result?', '스퀴즈가 결과를 바꾸나?'), [T('No', '아니다'), T('Yes, slowly', '그렇다, 천천히'), T('Only for Banker', '뱅커만'), T('Only on naturals', '내추럴만')], 0, T('The order was fixed at the shuffle.', '순서는 셔플 때 정해졌다.')),
  ],
  generate: r => {
    const bet = pick(r, [100, 200, 300, 500, 1000, 1500, 2000, 5000, 10000]);
    const k = pick(r, ['banker', 'player', 'tieOn', 'tieBet', 'road'] as const);
    if (k === 'banker') return Q(T(`Salon. Banker wins. ${$(bet)} on Banker. Pay:`, `살롱. 뱅커 승. 뱅커에 ${$(bet)}. 지급액은?`), money4(bet * 0.95, [bet, bet * 0.9, bet * 0.5]), 0, T(`${$(bet)} less 5%: ${$(bet * 0.95)}.`, `${$(bet)}에서 5%를 빼면 ${$(bet * 0.95)}.`));
    if (k === 'player') return Q(T(`Salon. Player wins. ${$(bet)} on Player. Pay:`, `살롱. 플레이어 승. 플레이어에 ${$(bet)}. 지급액은?`), money4(bet, [bet * 0.95, bet * 2, bet * 1.5]), 0, T('Even money.', '1 대 1.'));
    if (k === 'tieOn') return Q(T(`Tie, 6 to 6. ${$(bet)} on Banker:`, `타이, 6 대 6. 뱅커에 건 ${$(bet)}는?`), [T('Push: leave it', '푸시: 그대로 둔다'), T('Take it', '걷는다'), T(`Pay ${$(bet * 0.95)}`, `${$(bet * 0.95)} 지급`), T('Take half', '절반을 걷는다')], 0, T('Player and Banker push on a tie.', '타이면 플레이어·뱅커는 푸시.'));
    if (k === 'tieBet') { const t = bet / 10; return Q(T(`Tie. ${$(t)} on Tie. Pay:`, `타이. 타이에 ${$(t)}. 지급액은?`), money4(t * 8, [t * 9, t * 11, t]), 0, T('8 to 1.', '8 대 1.')); }
    return Q(T('Mr. Lau: “Seven Bankers. Is Player due?” The dealer says…', '라우 선생님: “뱅커 일곱 번. 플레이어 차례인가?” 딜러의 대답은?'), [T('“Every hand is new, sir.”', '“모든 판은 새 판입니다, 선생님.”'), T('“Yes, bet Player.”', '“네, 플레이어에 거세요.”'), T('“Banker is hot, stay.”', '“뱅커가 뜨거워요, 그대로 가세요.”'), T('“Watch the Cockroach Road.”', '“코크로치 로드를 보세요.”')], 0, T('No comment on the road, ever.', '로드 이야기는 절대 하지 않는다.'));
  },
};

export const FALLACY: Lesson = {
  id: 'gamblers_fallacy', module: 'asian', title: T('The Gambler’s Fallacy', '도박사의 오류'),
  explain: [
    T('The gambler’s fallacy is the belief that a streak makes the other result “due”. At Monte Carlo on 18 August 1913, black came up 26 times in a row on roulette; players lost fortunes betting red because red was “due”. The wheel had no memory.', '도박사의 오류는 연속이 나오면 반대 결과가 “나올 차례”라고 믿는 것이다. 1913년 8월 18일 몬테카를로 룰렛에서 검은색이 26번 연속 나왔고, 빨강이 “나올 차례”라고 건 손님들이 큰돈을 잃었다. 휠에는 기억이 없었다.'),
    T('Its twin is the hot-hand belief: “Banker is hot, ride it.” Both fail for the same reason. What works: a fixed bet, a fixed budget, a fixed time, and standing up when you said you would.', '쌍둥이는 뜨거운 손 믿음이다: “뱅커가 뜨거우니 탄다.” 둘 다 같은 이유로 틀렸다. 통하는 것: 정해진 베팅, 정해진 예산, 정해진 시간, 그리고 말한 때 일어서기.'),
  ],
  bank: [
    Q(T('Black 10 times in a row on a single-zero wheel. Red next spin?', '싱글 제로 휠에서 검은색 10연속. 다음에 빨강이 나올 확률은?'), [T('18/37, as always', '언제나처럼 18/37'), T('About 60%', '약 60%'), T('Much lower', '훨씬 낮다'), T('Much higher, after ten blacks', '검정 열 번 뒤라 훨씬 높다')], 0, T('Independent spins.', '독립된 회전.')),
    Q(T('Monte Carlo, 1913: black came up…', '1913년 몬테카를로: 검은색이 몇 번 연속?'), [T('26 times in a row', '26번'), T('100 times', '100번'), T('7 times', '7번'), T('13 times, and then red came', '13번, 그다음 빨강')], 0, T('The night that named the fallacy.', '그 오류에 이름을 붙인 밤.')),
    Q(T('Thirteen Bankers in a row. Lottie bets…', '뱅커 13연속. 로티가 거는 곳은?'), [T('The same $25 on Banker, as planned', '계획대로 뱅커에 같은 $25'), T('$200 on Player', '플레이어에 $200'), T('All on Tie', '전부 타이'), T('Doubles on Banker to ride the streak', '연속을 타려고 뱅커에 두 배')], 0, T('The plan does not read the road.', '계획은 로드를 읽지 않는다.')),
    Q(T('“Hot hand” and “due” are…', '“뜨거운 손”과 “나올 차례”는?'), [T('Two versions of the same mistake', '같은 실수의 두 얼굴'), T('Opposite strategies that both work', '둘 다 통하는 반대 전략'), T('Casino rules', '카지노 규칙'), T('Card-counting terms', '카운팅 용어')], 0, T('Both treat independent results as connected.', '둘 다 독립된 결과를 이어진 것으로 본다.')),
    Q(T('A long streak in one shoe is…', '한 슈에서 긴 연속은?'), [T('Normal: in 70-odd hands a run of 6+ happens most shoes', '평범하다: 70여 판이면 대부분 슈에 6연속 이상이 나온다'), T('A sign of a bad shuffle, so ask for a new shoe', '셔플이 나빴다는 신호, 새 슈를 요청'), T('A sign to bet big', '크게 걸라는 신호'), T('A sign the shoe is set, so bet with it', '슈가 짜여 있다는 신호, 따라 걸자')], 0, T('Streaks feel rare and are not.', '연속은 드물게 느껴지지만 드물지 않다.')),
    Q(T('A coin lands heads five times. Tails on the next toss?', '동전이 다섯 번 연속 앞면. 다음에 뒷면이 나올 확률은?'), [same('50%'), T('More than 50%', '50%보다 크다'), T('Less than 50%', '50%보다 작다'), T('About 97%', '약 97%')], 0, T('The coin has no memory.', '동전에는 기억이 없다.')),
    Q(T('Martingale (double after every loss) on Banker…', '마틴게일(질 때마다 두 배)로 뱅커를 치면?'), [T('Keeps the same edge and risks a huge loss to win a small amount', '엣지는 그대로, 작은 돈을 따려고 큰 손실을 감수한다'), T('Is illegal', '불법이다'), T('Turns the 5% commission into a small edge for you', '5% 수수료를 내게 유리한 작은 엣지로 바꾼다'), T('Beats baccarat if your bankroll is big enough', '자금만 충분하면 바카라를 이긴다')], 0, T('Eight losses in a row from $25 means a $6,400 bet.', '$25에서 8연패면 다음 베팅은 $6,400.')),
    Q(T('Why does the fallacy feel true?', '그 오류는 왜 그럴듯하게 느껴지나?'), [T('People expect short runs to look balanced', '사람들은 짧은 결과도 고르게 보일 거라 기대한다'), T('It is true in baccarat, which uses a finite shoe', '유한한 슈를 쓰는 바카라에서는 사실이다'), T('The casino says so', '카지노가 그렇게 말해서'), T('Because of the commission', '수수료 때문에')], 0, T('Balance only shows up over very many hands.', '고른 모양은 아주 많은 판에서만 보인다.')),
    Q(T('Lottie lost $25,000 in an hour by…', '로티는 한 시간에 2만 5천 달러를 어떻게 잃었나?'), [T('Chasing a “cold” Banker on someone else’s advice', '남의 말을 듣고 “식은” 뱅커를 피해 쫓아다녀서'), T('A dealer mistake', '딜러 실수로'), T('Betting the tie every hand for the 8 to 1 payout', '8 대 1 배당 때문에 매 판 타이에 걸어서'), T('Side bets only', '사이드 베팅만으로')], 0, T('She bet Player eleven times because Banker was “cold”.', '뱅커가 “식었다”는 말에 플레이어에 열한 번 걸었다.')),
    Q(T('The best stop rule?', '가장 좋은 멈춤 규칙은?'), [T('Decide budget and time before sitting, then keep them', '앉기 전에 예산과 시간을 정하고 지킨다'), T('Stop once you are up, and play on while you are down', '앞서면 멈추고, 지면 계속한다'), T('Stop when the Big Road changes color', '빅 로드 색이 바뀌면 멈춘다'), T('Never stop while losing', '지고 있을 땐 멈추지 않는다')], 0, T('Lottie sat with $200 and a five o’clock stop.', '로티는 200달러와 5시 멈춤을 갖고 앉았다.')),
  ],
};

export const PART5_LESSONS: Lesson[] = [BAC_COUNT, BAC_DRAW, BAC_BETS, BAC_ROADS, DT_BASICS, TILES_BASICS, SICBO_BASICS, VIP_HOSTING, SALON_PAY, FALLACY];
