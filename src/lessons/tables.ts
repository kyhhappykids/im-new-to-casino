// 2부 레슨 11개: 크랩스 7개, 룰렛 4개. 지급 계산 문제는 엔진의 배당표로 만든다.
import { PLACE_PAYS, TRUE_ODDS, exactEdges } from '../games/craps';
import { houseEdge } from '../games/roulette';
import { Lesson, Question, Text, spread } from './types';

const T = (en: string, ko: string): Text => ({ en, ko });
const Q = (q: Text, choices: Text[], answer: number, why: Text): Question => ({ q, choices, answer, why });
const $ = (n: number) => '$' + (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toFixed(2));
const pct = (x: number) => (x * 100).toFixed(2) + '%';
/** 정답과 그럴듯한 오답 셋 */
function moneyChoices(right: number, wrong: number[]): { choices: Text[]; answer: number } {
  // 오답 후보를 섞어서 고른다: 정답이 늘 같은 순위에 오지 않게
  const uniq = [...new Set(spread(right, wrong.filter(w => w !== right && w > 0).sort(() => Math.random() - 0.5), 0.01))].filter(w => w !== right && w > 0).slice(0, 3);
  const all = [right, ...uniq];
  return { choices: all.map(v => T($(v), $(v))), answer: 0 };
}
const E = exactEdges();

export const CRAPS_CREW: Lesson = {
  id: 'craps_crew', module: 'craps', title: T('The Table and the Crew', '테이블과 크루'),
  explain: [
    T('A craps table has a crew of four: a seated boxman in the middle who watches the money, two base dealers who pay bets at each end, and a stickman across from the box who handles the dice and the center bets.', '크랩스 테이블에는 크루 넷이 있다: 가운데 앉아 돈을 지키는 박스맨, 양쪽 끝에서 베팅을 지급하는 베이스 딜러 둘, 박스 맞은편에서 주사위와 가운데 베팅을 맡는 스틱맨.'),
    T('The layout is the same at both ends: pass line, don’t pass, come, don’t come, field, place numbers. Proposition bets sit in the middle, in front of the stickman.', '레이아웃은 양쪽 끝이 똑같다: 패스, 돈 패스, 컴, 돈 컴, 필드, 플레이스 숫자. 프로포지션 베팅은 가운데, 스틱맨 앞에 있다.'),
    T('The puck shows the game state: black “OFF” means a come-out roll is next; white “ON” sits on the point number.', '퍽이 게임 상태를 보여 준다: 검은 “OFF”는 다음이 컴아웃 롤이라는 뜻, 흰 “ON”은 포인트 숫자 위에 놓인다.'),
  ],
  bank: [
    Q(T('Who sits in the middle of the craps table?', '크랩스 테이블 가운데 앉는 사람은?'), [T('The boxman', '박스맨'), T('The stickman', '스틱맨'), T('A base dealer', '베이스 딜러'), T('The shooter', '슈터')], 0, T('The boxman sits between the two base dealers and supervises the money.', '박스맨은 두 베이스 딜러 사이에 앉아 돈을 감독한다.')),
    Q(T('Who handles the dice between rolls?', '롤 사이에 주사위를 다루는 사람은?'), [T('The stickman', '스틱맨'), T('The boxman', '박스맨'), T('The floor supervisor', '플로어 감독'), T('Any player', '아무 손님')], 0, T('The stickman pushes the dice to the shooter with the stick and calls the roll.', '스틱맨이 막대로 주사위를 슈터에게 밀어 주고 롤을 부른다.')),
    Q(T('How many dealers work a full craps table?', '꽉 찬 크랩스 테이블에는 딜러가 몇 명인가?'), [T('Four', '넷'), T('Three', '세 명'), T('Two', '둘'), T('One, plus the shooter', '한 명, 그리고 슈터')], 0, T('Boxman, two base dealers, stickman.', '박스맨, 베이스 딜러 둘, 스틱맨.')),
    Q(T('The puck is black and says OFF. The next roll is…', '퍽이 검은색 OFF다. 다음 롤은?'), [T('A come-out roll', '컴아웃 롤'), T('A point roll', '포인트 롤'), T('A practice roll', '연습 롤'), T('The last roll of the night', '그날 마지막 롤')], 0, T('OFF means no point is set yet.', 'OFF는 아직 포인트가 없다는 뜻이다.')),
    Q(T('Where are the proposition bets?', '프로포지션 베팅은 어디에 있나?'), [T('In the middle, in front of the stickman', '가운데, 스틱맨 앞'), T('Behind the pass line', '패스 라인 뒤'), T('Next to the come box', '컴 박스 옆'), T('On the rail, in front of each player', '레일 위, 각 손님 앞에')], 0, T('The center of the layout holds the one-roll and hardway bets.', '레이아웃 가운데에 한 번 굴림 베팅과 하드웨이가 있다.')),
    Q(T('Why do dealers clap and show their palms when they leave?', '딜러가 떠날 때 손뼉을 치고 손바닥을 보이는 이유는?'), [T('To show the cameras their hands are empty', '손이 비었다는 걸 카메라에 보이려고'), T('To signal the boxman that the table is hot', '테이블이 뜨겁다고 박스맨에게 알리려고'), T('To call the next dealer', '다음 딜러를 부르려고'), T('To ask for a tip', '팁을 달라고')], 0, T('“Clearing hands” proves no chips are being carried off.', '“손 털기”는 칩을 들고 나가지 않는다는 증명이다.')),
    Q(T('A $12-an-hour trainee dealer earns most of their money from…', '시급 $12 연수생 딜러의 수입 대부분은?'), [T('Tokes (tips)', '토크(팁)'), T('Commission on losses', '손님 손실의 수수료'), T('Free meals', '무료 식사'), T('Bonuses from the boxman', '박스맨의 보너스')], 0, T('Dealers are paid a low hourly wage plus tips.', '딜러는 낮은 시급에 팁을 더해 받는다.')),
    Q(T('Both ends of a craps layout are…', '크랩스 레이아웃의 양쪽 끝은?'), [T('The same', '똑같다'), T('Different games', '다른 게임이다'), T('One for pass, one for don’t pass', '한쪽은 패스, 한쪽은 돈 패스'), T('One for high rollers', '한쪽은 큰손용')], 0, T('The table is mirrored so players at both ends can bet everything.', '양쪽 손님이 모든 베팅을 할 수 있도록 테이블이 대칭이다.')),
    Q(T('The puck is white and sits on 9. The point is…', '퍽이 흰색으로 9 위에 있다. 포인트는?'), [T('9', '9'), T('7', '7'), T('None', '없다'), T('4', '4')], 0, T('The ON puck marks the point.', 'ON 퍽이 포인트를 표시한다.')),
    Q(T('Who decides whether a disputed roll counts?', '논란이 된 롤이 유효한지 정하는 사람은?'), [T('The boxman', '박스맨'), T('The shooter', '슈터'), T('The loudest player', '가장 시끄러운 손님'), T('The cocktail server', '칵테일 서버')], 0, T('The boxman settles disputes at the table.', '테이블의 분쟁은 박스맨이 정리한다.')),
  ],
};

export const CRAPS_PASS: Lesson = {
  id: 'craps_pass', module: 'craps', title: T('Pass Line and the Come-Out', '패스 라인과 컴아웃'),
  explain: [
    T('Bet the pass line before the come-out roll. 7 or 11 wins, 2, 3 or 12 loses (craps). Any other total becomes the point.', '컴아웃 롤 전에 패스 라인에 건다. 7이나 11이면 승리, 2·3·12면 패배(크랩스). 나머지 합은 포인트가 된다.'),
    T('After a point is set, the pass line wins if the point repeats before a 7, and loses on a 7 (“seven out”). The pass line’s edge is 1.41%.', '포인트가 선 뒤에는 7보다 포인트가 먼저 다시 나오면 승리, 7이 먼저면 패배(“세븐 아웃”). 패스 라인 엣지는 1.41%.'),
    T('Shooters throw with one hand, both dice to the far wall, and never pass the dice hand to hand.', '슈터는 한 손으로, 두 주사위를 맞은편 벽까지 던지고, 주사위를 손에서 손으로 넘기지 않는다.'),
  ],
  bank: [
    Q(T('Come-out roll: 11. Pass line…', '컴아웃 롤 11. 패스 라인은?'), [T('Wins', '이긴다'), T('Loses', '진다'), T('Pushes', '비긴다'), T('Sets a point of 11', '포인트 11이 된다')], 0, T('7 and 11 win on the come-out.', '컴아웃의 7과 11은 승리다.')),
    Q(T('Come-out roll: 3. Pass line…', '컴아웃 롤 3. 패스 라인은?'), [T('Loses', '진다'), T('Wins', '이긴다'), T('Pushes', '비긴다'), T('Sets a point of 3', '포인트 3이 된다')], 0, T('2, 3 and 12 are craps on the come-out.', '컴아웃의 2·3·12는 크랩스다.')),
    Q(T('Come-out roll: 8. What happens?', '컴아웃 롤 8. 어떻게 되나?'), [T('8 becomes the point', '8이 포인트가 된다'), T('Pass wins', '패스 승리'), T('Pass loses', '패스 패배'), T('Roll again, nothing happens', '아무 일 없이 다시 굴린다')], 0, T('4, 5, 6, 8, 9, 10 become the point.', '4·5·6·8·9·10은 포인트가 된다.')),
    Q(T('The point is 6. The shooter rolls 7. Pass line…', '포인트 6. 슈터가 7을 굴렸다. 패스 라인은?'), [T('Loses (seven out)', '진다 (세븐 아웃)'), T('Stays up for the next roll', '다음 굴림까지 그대로'), T('Pushes', '비긴다'), T('Wins, because 7 always wins', '이긴다, 7은 언제나 이긴다')], 0, T('After the point, a 7 loses the line and ends the shooter’s turn.', '포인트 뒤의 7은 라인이 지고 슈터 차례가 끝난다.')),
    Q(T('The point is 6. The shooter rolls 6. Pass line…', '포인트 6. 슈터가 6을 굴렸다. 패스 라인은?'), [T('Wins even money', '1 대 1로 이긴다'), T('Wins 6 to 5', '6 대 5로 이긴다'), T('Loses', '진다'), T('Wins 7 to 6, like a place bet', '플레이스처럼 7 대 6으로 이긴다')], 0, T('The pass line itself pays even money; only odds pay true odds.', '패스 라인 자체는 1 대 1이다. 진짜 확률대로 주는 건 오즈뿐이다.')),
    Q(T('The point is 9. The shooter rolls 11. Pass line…', '포인트 9. 슈터가 11을 굴렸다. 패스 라인은?'), [T('Nothing happens', '아무 일 없다'), T('Wins even money, as on the come-out', '컴아웃처럼 1 대 1로 이긴다'), T('Loses', '진다'), T('Wins, because 11 is a natural', '이긴다, 11은 내추럴이니까')], 0, T('Once a point is set, only the point or a 7 decides the line.', '포인트가 서면 포인트나 7만이 라인을 정한다.')),
    Q(T('House edge on the pass line?', '패스 라인의 하우스 엣지는?'), [T(pct(E.pass), pct(E.pass)), T('5.26%', '5.26%'), T('0%', '0%'), T('16.67%', '16.67%')], 0, T('One of the lowest edges in the casino.', '카지노에서 가장 낮은 축에 드는 엣지다.')),
    Q(T('How does the shooter throw?', '슈터는 어떻게 던지나?'), [T('One hand, both dice hit the far wall', '한 손으로, 두 주사위가 맞은편 벽에 닿게'), T('Two hands, softly', '두 손으로, 살살'), T('Two hands, rolled gently to the middle', '두 손으로, 가운데로 살살'), T('Hand the dice to the dealer', '딜러에게 건넨다')], 0, T('Hitting the wall randomizes the dice.', '벽을 맞히면 주사위가 무작위로 섞인다.')),
    Q(T('Most likely total on two dice?', '주사위 두 개로 가장 잘 나오는 합은?'), [T('7', '7'), T('6', '6'), T('8', '8'), T('12', '12')], 0, T('Six of the 36 combinations make 7.', '36가지 조합 중 6가지가 7이다.')),
    Q(T('Can you put a new pass line bet down after the point is set?', '포인트가 선 뒤에 패스 라인에 새로 걸 수 있나?'), [T('No; use a come bet instead', '안 된다. 대신 컴 베팅을 쓴다'), T('Yes, any time', '언제든 된다'), T('Only on 6 or 8', '6이나 8일 때만'), T('Only with the boxman’s permission', '박스맨이 허락하면')], 0, T('Line bets go down on the come-out. Mid-hand, the come bet does the same job.', '라인 베팅은 컴아웃 때 건다. 중간에는 컴 베팅이 같은 역할을 한다.')),
  ],
};

const ODDS_LINE = [5, 10, 15, 25];
const ODDS_MULT: Record<number, number> = { 4: 3, 10: 3, 5: 4, 9: 4, 6: 5, 8: 5 };
export const CRAPS_ODDS: Lesson = {
  id: 'craps_odds', module: 'craps', title: T('Free Odds', '프리 오즈'),
  explain: [
    T('Once a point is set you may back your line bet with “odds.” Odds pay the true chance: 2:1 on 4/10, 3:2 on 5/9, 6:5 on 6/8. They have no house edge.', '포인트가 서면 라인 베팅 뒤에 “오즈”를 얹을 수 있다. 오즈는 진짜 확률대로 준다: 4·10은 2:1, 5·9는 3:2, 6·8은 6:5. 하우스 엣지가 없다.'),
    T('The casino limits odds to a multiple of the line bet. 3-4-5x means 3x on 4/10, 4x on 5/9, 5x on 6/8; with full odds every point pays six times the line bet.', '카지노는 오즈를 라인 베팅의 몇 배로 제한한다. 3-4-5배는 4·10에 3배, 5·9에 4배, 6·8에 5배. 최대로 얹으면 어느 포인트든 라인 베팅의 6배를 받는다.'),
    T('Odds can be taken down or reduced at any time. Don’t bettors “lay” odds: they risk more to win less, also at true odds.', '오즈는 언제든 빼거나 줄일 수 있다. 돈 패스 손님은 오즈를 “레이”한다: 더 많이 걸고 적게 받는데, 역시 진짜 확률대로다.'),
  ],
  bank: [
    Q(T('House edge on free odds?', '프리 오즈의 하우스 엣지는?'), [T('0%', '0%'), T('1.41%', '1.41%'), T('5%', '5%'), T('It depends on the point', '포인트에 따라 다르다')], 0, T('They pay exactly the true chances.', '진짜 확률대로 정확히 지급한다.')),
    Q(T('Why do casinos offer a bet with no edge?', '카지노가 엣지 없는 베팅을 주는 이유는?'), [T('You must make a line bet (with an edge) first, and it keeps players at the table', '엣지가 있는 라인 베팅을 먼저 해야 하고, 손님을 테이블에 붙잡아 두니까'), T('The state requires one fair bet on every table, so they post it', '주가 테이블마다 공정한 베팅 하나를 요구해서 둔다'), T('The law requires it', '법이 요구해서'), T('They don’t', '주지 않는다')], 0, T('Odds raise action and loyalty without lowering the line bet’s edge.', '오즈는 라인 엣지를 낮추지 않으면서 베팅 액수와 충성도를 높인다.')),
  ],
  generate: r => {
    const pts = [4, 5, 6, 8, 9, 10]; const p = pts[Math.floor(r() * 6)]; const line = ODDS_LINE[Math.floor(r() * 4)];
    const odds = line * ODDS_MULT[p]; const [x, y] = TRUE_ODDS[p];
    const win = odds * x / y;
    const mc = moneyChoices(win, [odds, odds * 2, line * x / y, win + line, Math.round(odds * 7 / 6)]);
    return Q(T(`Point ${p}. ${$(line)} on the pass line with full odds (${$(odds)}). The point hits. What do the odds pay?`, `포인트 ${p}. 패스 라인 ${$(line)}에 최대 오즈 ${$(odds)}. 포인트가 나왔다. 오즈 지급액은?`), mc.choices, mc.answer,
      T(`Odds on ${p} pay ${x} to ${y}: ${$(odds)} × ${x}/${y} = ${$(win)}. The line pays ${$(line)} even money on top.`, `${p}의 오즈는 ${x} 대 ${y}: ${$(odds)} × ${x}/${y} = ${$(win)}. 라인은 따로 ${$(line)}를 1 대 1로 받는다.`));
  },
};

export const CRAPS_COME_PLACE: Lesson = {
  id: 'craps_come_place', module: 'craps', title: T('Come and Place Bets', '컴과 플레이스'),
  explain: [
    T('A come bet works like a new pass line bet made after the point: the next roll is its own come-out, and it moves to its own number.', '컴 베팅은 포인트 뒤에 거는 새 패스 라인 같은 것이다: 다음 롤이 그 베팅만의 컴아웃이고, 자기 숫자로 옮겨 간다.'),
    T('Place bets go straight on 4, 5, 6, 8, 9 or 10 and win when that number rolls before a 7. They pay 9:5 (4/10), 7:5 (5/9), 7:6 (6/8).', '플레이스 베팅은 4·5·6·8·9·10에 바로 걸고, 7보다 그 숫자가 먼저 나오면 이긴다. 지급은 9:5(4·10), 7:5(5·9), 7:6(6·8).'),
    T(`Edges: place 6/8 ${pct(E.place6)}, 5/9 ${pct(E.place5)}, 4/10 ${pct(E.place4)}. Bet 6/8 in $6 units and the others in $5 units so payouts come out in whole dollars. Place bets are “off” on the come-out by default.`, `엣지: 플레이스 6·8 ${pct(E.place6)}, 5·9 ${pct(E.place5)}, 4·10 ${pct(E.place4)}. 6·8은 6달러 단위, 나머지는 5달러 단위로 걸어야 지급이 딱 떨어진다. 플레이스는 기본적으로 컴아웃 때 꺼져 있다.`),
  ],
  bank: [
    Q(T('Place 6 or 8 pays…', '플레이스 6·8의 지급은?'), [T('7 to 6', '7 대 6'), T('6 to 5', '6 대 5'), T('Even money', '1 대 1'), T('9 to 5', '9 대 5')], 0, T('7:6, which is why $6 units pay a clean $7.', '7:6. 그래서 6달러 단위면 깔끔하게 7달러가 나온다.')),
    Q(T('Best place bet by house edge?', '하우스 엣지로 가장 좋은 플레이스 베팅은?'), [T('6 or 8', '6이나 8'), T('4 or 10', '4나 10'), T('5 or 9', '5나 9'), T('All equal', '모두 같다')], 0, T(`Place 6/8 is ${pct(E.place6)}, far better than 4/10 at ${pct(E.place4)}.`, `플레이스 6·8은 ${pct(E.place6)}로, 4·10의 ${pct(E.place4)}보다 훨씬 낫다.`)),
    Q(T('You make a come bet and the next roll is 7. The come bet…', '컴 베팅을 했는데 다음 롤이 7이다. 컴 베팅은?'), [T('Wins', '이긴다'), T('Loses', '진다'), T('Moves to 7', '7로 옮겨 간다'), T('Pushes', '비긴다')], 0, T('That roll is the come bet’s own come-out, where 7 wins (and the pass line sevens out).', '그 롤은 컴 베팅만의 컴아웃이라 7이면 이긴다(패스 라인은 세븐 아웃).')),
  ],
  generate: r => {
    const pts = [4, 5, 6, 8, 9, 10]; const p = pts[Math.floor(r() * 6)];
    const unit = p === 6 || p === 8 ? 6 : 5; const k = 1 + Math.floor(r() * 5); const bet = unit * k;
    const [x, y] = PLACE_PAYS[p]; const win = bet * x / y;
    const mc = moneyChoices(win, [bet, bet * 2, Math.round(bet * 6 / 5), Math.round(bet * 9 / 5), Math.round(bet * 7 / 5), Math.round(bet * 7 / 6)]);
    return Q(T(`${$(bet)} placed on the ${p}. The ${p} rolls. Pay:`, `플레이스 ${p}에 ${$(bet)}. ${p}가 나왔다. 지급액은?`), mc.choices, mc.answer,
      T(`Place ${p} pays ${x} to ${y}: ${$(bet)} × ${x}/${y} = ${$(win)}. The bet stays up.`, `플레이스 ${p}는 ${x} 대 ${y}: ${$(bet)} × ${x}/${y} = ${$(win)}. 베팅은 그대로 남는다.`));
  },
};

export const CRAPS_DONT: Lesson = {
  id: 'craps_dont', module: 'craps', title: T('Don’t Pass', '돈 패스'),
  explain: [
    T(`Don’t pass is the opposite of the pass line: on the come-out 2 or 3 wins, 7 or 11 loses, and 12 is a push (“bar 12”). After a point, a 7 wins and the point loses. Edge ${pct(E.dontPass)}.`, `돈 패스는 패스 라인의 반대다: 컴아웃에서 2·3이면 승리, 7·11이면 패배, 12는 비김(“바 12”). 포인트 뒤에는 7이 승리, 포인트가 패배. 엣지 ${pct(E.dontPass)}.`),
    T('Don’t bettors win when most of the table loses, so the etiquette is to stay quiet. It is a perfectly fair way to play.', '돈 패스 손님은 테이블 대부분이 잃을 때 이기므로, 조용히 있는 게 예의다. 완전히 정당한 방법이다.'),
  ],
  bank: [
    Q(T('Come-out roll 12. Don’t pass…', '컴아웃 롤 12. 돈 패스는?'), [T('Pushes', '비긴다'), T('Wins', '이긴다'), T('Loses', '진다'), T('Sets a point', '포인트가 된다')], 0, T('“Bar 12”: the 12 is barred so the house keeps its edge.', '“바 12”: 하우스가 엣지를 지키려고 12를 막아 둔다.')),
    Q(T('Come-out roll 7. Don’t pass…', '컴아웃 롤 7. 돈 패스는?'), [T('Loses', '진다'), T('Wins', '이긴다'), T('Pushes', '비긴다'), T('Nothing happens', '아무 일 없다')], 0, T('7 and 11 win for the pass line, so they lose for the don’t.', '7과 11은 패스가 이기므로 돈 패스는 진다.')),
    Q(T('Point is 4. The shooter rolls 7. Don’t pass…', '포인트 4. 슈터가 7. 돈 패스는?'), [T('Wins', '이긴다'), T('Loses', '진다'), T('Pushes', '비긴다'), T('Stays up', '그대로 남는다')], 0, T('After the point, the don’t wants a 7 first.', '포인트 뒤에 돈 패스는 7이 먼저 나오길 바란다.')),
    Q(T('Edge on don’t pass compared with pass?', '돈 패스와 패스의 엣지 비교는?'), [T('Slightly lower', '약간 낮다'), T('Much higher', '훨씬 높다'), T('Exactly the same', '정확히 같다'), T('Zero', '0이다')], 0, T(`${pct(E.dontPass)} vs ${pct(E.pass)}.`, `${pct(E.dontPass)} 대 ${pct(E.pass)}.`)),
    Q(T('Polite way to bet the don’t?', '돈 패스를 예의 있게 거는 방법은?'), [T('Quietly, without cheering against the table', '테이블을 향해 환호하지 않고 조용히'), T('Loudly, to annoy the shooter', '슈터를 약 올리며 크게'), T('Loudly, so the table knows where you stand', '크게, 테이블이 내 편을 알 수 있게'), T('It is not allowed', '허용되지 않는다')], 0, T('Craps is social; most players bet with the shooter.', '크랩스는 사교적인 게임이고 대부분 슈터 편에 건다.')),
    Q(T('Point is 10. The shooter rolls 10. Don’t pass…', '포인트 10. 슈터가 10. 돈 패스는?'), [T('Loses', '진다'), T('Wins', '이긴다'), T('Pushes', '비긴다'), T('Moves to 10', '10으로 옮겨 간다')], 0, T('The point repeating is a win for the pass line and a loss for the don’t.', '포인트가 다시 나오면 패스는 이기고 돈 패스는 진다.')),
    Q(T('Come-out roll 2. Don’t pass…', '컴아웃 롤 2. 돈 패스는?'), [T('Wins', '이긴다'), T('Loses', '진다'), T('Pushes', '비긴다'), T('Sets a point', '포인트가 된다')], 0, T('2 and 3 win for the don’t; only 12 is barred.', '2와 3은 돈 패스 승리. 12만 막혀 있다.')),
    Q(T('Laying odds on the don’t with a point of 4 means…', '포인트 4에서 돈 패스 오즈를 레이하면?'), [T('Risk $2 to win $1', '$2를 걸어 $1을 받는다'), T('Risk $1 to win $2', '$1을 걸어 $2를 받는다'), T('Even money', '1 대 1'), T('Risk $6 to win $5', '$6을 걸어 $5를 받는다')], 0, T('The don’t is the favourite after a point, so laid odds pay the reverse of true odds, still with no edge.', '포인트 뒤에는 돈 패스가 유리하므로, 레이 오즈는 진짜 확률의 반대로 지급하고 엣지는 여전히 없다.')),
    Q(T('Can a don’t pass bet be taken down after the point?', '포인트 뒤에 돈 패스 베팅을 뺄 수 있나?'), [T('Yes, but it gives up a bet that is now in your favour', '된다. 하지만 이제 유리해진 베팅을 버리는 것이다'), T('No, never', '절대 안 된다'), T('Only on a 6 or 8', '6·8일 때만'), T('No; once the point is set it stays until it wins or loses', '안 된다, 포인트가 서면 끝날 때까지 남는다')], 0, T('Once a point is set, the don’t wins more often than it loses; removing it is legal but costly.', '포인트가 서면 돈 패스가 더 자주 이긴다. 빼는 건 합법이지만 손해다.')),
    Q(T('Why do most players bet the pass line instead?', '대부분 손님이 패스 라인에 거는 이유는?'), [T('They like winning together with the table', '테이블과 함께 이기는 게 좋아서'), T('Its edge is much lower', '엣지가 훨씬 낮아서'), T('The pass line has a much lower house edge', '패스 라인의 하우스 엣지가 훨씬 낮다'), T('The don’t pays less', '돈 패스가 덜 줘서')], 0, T('The two edges are nearly identical; the choice is social.', '두 엣지는 거의 같다. 선택은 분위기의 문제다.')),
  ],
};

const PROPS: [Text, number, string][] = [
  [T('Any seven (4 to 1)', '애니 세븐 (4 대 1)'), E.any7, 'any7'], [T('Any craps (7 to 1)', '애니 크랩스 (7 대 1)'), E.anyCraps, 'anyCraps'],
  [T('Hard 6 or 8 (9 to 1)', '하드 6·8 (9 대 1)'), E.hard6, 'hard6'], [T('Hard 4 or 10 (7 to 1)', '하드 4·10 (7 대 1)'), E.hard4, 'hard4'],
  [T('Yo-eleven (15 to 1)', '요-일레븐 (15 대 1)'), 2 / 18, 'yo'], [T('Aces or twelve (30 to 1)', '에이시스·트웰브 (30 대 1)'), 5 / 36, 'aces'],
];
export const CRAPS_CENTER: Lesson = {
  id: 'craps_center', module: 'craps', title: T('The Trap in the Middle', '가운데의 함정'),
  explain: [
    T('The center of the table holds the proposition bets: big payouts, big edges. Most are one-roll bets; hardways stay up until a 7 or the “easy” way.', '테이블 가운데에는 프로포지션 베팅이 있다: 큰 배당, 큰 엣지. 대부분 한 번 굴림 베팅이고, 하드웨이는 7이나 “이지” 웨이가 나올 때까지 남는다.'),
    T(`Edges: hard 6/8 ${pct(E.hard6)}, hard 4/10 ${pct(E.hard4)}, yo ${pct(2 / 18)}, any craps ${pct(E.anyCraps)}, aces/twelve ${pct(5 / 36)}, any seven ${pct(E.any7)}. The pass line is ${pct(E.pass)}.`, `엣지: 하드 6·8 ${pct(E.hard6)}, 하드 4·10 ${pct(E.hard4)}, 요 ${pct(2 / 18)}, 애니 크랩스 ${pct(E.anyCraps)}, 에이시스·트웰브 ${pct(5 / 36)}, 애니 세븐 ${pct(E.any7)}. 패스 라인은 ${pct(E.pass)}.`),
  ],
  bank: [
    Q(T('A $5 hard 8 is up. The shooter rolls 5-3. The hard 8…', '하드 8에 $5. 슈터가 5-3을 굴렸다. 하드 8은?'), [T('Loses (8 came “easy”)', '진다 (8이 “이지”로 나왔다)'), T('Wins 9 to 1', '9 대 1로 이긴다'), T('Pushes, since no 7 was rolled', '7이 안 나왔으니 푸시'), T('Stays up, since 8 was rolled', '8이 나왔으니 그대로 남는다')], 0, T('Hardways lose on a 7 or on that number made the easy way.', '하드웨이는 7이나 그 숫자의 이지 조합에 진다.')),
    Q(T('Field: which totals win?', '필드에서 이기는 합은?'), [T('2, 3, 4, 9, 10, 11, 12', '2, 3, 4, 9, 10, 11, 12'), T('5, 6, 7, 8', '5, 6, 7, 8'), T('Only 2 and 12', '2와 12만'), T('3, 4, 5, 9, 10, 11', '3, 4, 5, 9, 10, 11')], 0, T(`Many numbers win, but 5, 6, 7 and 8 roll more often. Edge ${pct(E.field3x)} with triple on 12.`, `이기는 숫자는 많지만 5·6·7·8이 더 자주 나온다. 12 세 배 지급일 때 엣지 ${pct(E.field3x)}.`)),
  ],
  generate: r => {
    const i = Math.floor(r() * PROPS.length); const [name, edge] = PROPS[i];
    const pool = [...PROPS.filter((_, k) => k !== i).map(p => p[1]), E.pass, E.place6, E.field3x].filter(x => pct(x) !== pct(edge)).sort(() => Math.random() - 0.5);
    const others = [...new Set(pool.map(x => pct(x)))].slice(0, 3);
    const mc = { choices: [T(pct(edge), pct(edge)), ...others.map(o => T(o, o))], answer: 0 };
    return Q(T(`House edge on ${name.en}?`, `${name.ko}의 하우스 엣지는?`), mc.choices, mc.answer, T(`${name.en}: ${pct(edge)}. Compare the pass line at ${pct(E.pass)}.`, `${name.ko}: ${pct(edge)}. 패스 라인 ${pct(E.pass)}와 비교하자.`));
  },
};

export const CRAPS_ETIQUETTE: Lesson = {
  id: 'craps_etiquette', module: 'craps', title: T('Shooter Etiquette', '슈터 매너'),
  explain: [
    T('Buy in between rolls by laying cash on the layout and saying “change only.” Don’t toss chips or cash while the dice are out.', '바이인은 롤 사이에 현금을 레이아웃에 놓고 “체인지 온리”라고 말한다. 주사위가 나가 있을 때는 칩이나 현금을 던지지 않는다.'),
    T('The shooter picks two dice from the stick, uses one hand, and throws to the far wall. Keep your hands out of the table when the dice are out.', '슈터는 스틱이 내민 주사위 중 두 개를 골라 한 손으로 맞은편 벽까지 던진다. 주사위가 나가 있을 때는 손을 테이블에서 뺀다.'),
    T('Place bets by putting chips in the come area and telling the dealer (“six and eight”). Saying “seven” at the table is considered bad luck by many players. Dice results are random no matter how they are set or thrown.', '플레이스는 칩을 컴 구역에 놓고 딜러에게 말한다(“식스 앤 에잇”). 테이블에서 “세븐”이라고 말하는 걸 불운하다고 여기는 손님이 많다. 주사위를 어떻게 맞춰 던지든 결과는 무작위다.'),
  ],
  bank: [
    Q(T('When do you buy in at craps?', '크랩스에서 바이인은 언제 하나?'), [T('Between rolls', '롤 사이에'), T('While the dice are in the air', '주사위가 공중에 있을 때'), T('Only on the come-out', '컴아웃 때만'), T('At the cage only', '케이지에서만')], 0, T('Never interrupt a roll with cash or chips.', '현금이나 칩으로 롤을 방해하지 않는다.')),
    Q(T('How many hands may the shooter use?', '슈터는 손을 몇 개 쓸 수 있나?'), [T('One', '하나'), T('Two', '둘'), T('Any number', '제한 없음'), T('None; the stickman throws', '없다. 스틱맨이 던진다')], 0, T('One hand, so the dice can’t be switched.', '주사위를 바꿔치기하지 못하게 한 손만 쓴다.')),
    Q(T('A player says they can control the dice by setting them. In fact…', '손님이 주사위를 맞춰 놓으면 결과를 조절할 수 있다고 한다. 실제로는?'), [T('Bouncing off the wall makes results random', '벽에 튕기면 결과는 무작위다'), T('It works if you practice', '연습하면 된다'), T('It works only with red dice', '빨간 주사위로만 된다'), T('Casinos allow it because it works', '효과가 있어서 카지노가 허락한다')], 0, T('The wall’s bumps exist precisely to randomize every throw.', '벽의 돌기는 바로 매 던짐을 무작위로 만들기 위해 있다.')),
    Q(T('How do you make a place bet?', '플레이스 베팅은 어떻게 하나?'), [T('Put chips in the come area and tell the dealer', '컴 구역에 칩을 놓고 딜러에게 말한다'), T('Reach over and put chips on the number', '손을 뻗어 숫자 위에 직접 놓는다'), T('Toss chips at the stickman', '스틱맨에게 칩을 던진다'), T('Ask the boxman', '박스맨에게 부탁한다')], 0, T('Dealers place chips on the numbers for you.', '숫자 위에는 딜러가 대신 놓아 준다.')),
    Q(T('Why don’t players say “seven” at a hot table?', '뜨거운 테이블에서 “세븐”이라고 말하지 않는 이유는?'), [T('Superstition; it has no effect on the dice', '미신이다. 주사위에는 영향이 없다'), T('The crew fines anyone who says it', '말하면 크루가 벌금을 매긴다'), T('It makes the dice land on 7', '주사위가 7로 떨어진다'), T('The boxman fines you', '박스맨이 벌금을 매긴다')], 0, T('Pure superstition, but politeness counts at a craps table.', '순전한 미신이지만, 크랩스 테이블에서는 예의가 중요하다.')),
    Q(T('The stickman offers you the dice. You…', '스틱맨이 주사위를 내밀었다. 당신은?'), [T('Pick two with one hand', '한 손으로 두 개를 고른다'), T('Take all five', '다섯 개를 다 가져간다'), T('Ask a friend to pick', '친구에게 골라 달라고 한다'), T('Wait for the boxman', '박스맨을 기다린다')], 0, T('Pick two of the dice offered, with one hand.', '내민 주사위 중 두 개를 한 손으로 고른다.')),
    Q(T('A die flies off the table. The shooter should…', '주사위 하나가 테이블 밖으로 튀었다. 슈터는?'), [T('Let the crew handle it and wait', '크루에게 맡기고 기다린다'), T('Run and pick it up', '뛰어가서 줍는다'), T('Shoot with one die', '주사위 하나로 던진다'), T('Pick it up and throw it again right away', '주워서 바로 다시 던진다')], 0, T('The crew inspects or replaces any die that leaves the table.', '테이블 밖으로 나간 주사위는 크루가 검사하거나 바꾼다.')),
    Q(T('Where do your chips go when you are not betting them?', '걸지 않는 칩은 어디에 두나?'), [T('In the rail in front of you', '앞쪽 레일 안에'), T('On the pass line', '패스 라인 위에'), T('In your drink', '음료잔 안에'), T('On the boxman’s table', '박스맨 자리에')], 0, T('The rail is your chip storage; watch it, as it is easy to reach.', '레일이 칩 보관함이다. 손이 쉽게 닿으니 잘 지켜보자.')),
    Q(T('Tipping the crew at craps is often done by…', '크랩스에서 크루에게 팁을 주는 흔한 방법은?'), [T('Making a bet “for the dealers”', '“딜러 몫” 베팅을 해 주기'), T('Throwing chips at the stickman', '스틱맨에게 칩 던지기'), T('Leaving cash on the floor', '바닥에 현금 두기'), T('It is not allowed', '허용되지 않는다')], 0, T('A small bet for the crew, often on the line or a hardway, is the usual toke.', '크루 몫으로 라인이나 하드웨이에 작은 베팅을 해 주는 것이 흔한 토크다.')),
    Q(T('Cash on the table: what does “change only” mean?', '테이블 위 현금에 “체인지 온리”란?'), [T('Turn this into chips; it is not a bet', '칩으로 바꿔 달라, 베팅이 아니다'), T('Bet it all on the next roll', '다음 롤에 전부 건다'), T('Bet it on the next roll, then change what is left', '다음 굴림에 걸고 남은 걸 바꿔 달라'), T('Put it all on the pass line', '전부 패스 라인에 건다')], 0, T('Some casinos let cash play; saying “change only” avoids a mistake.', '현금 베팅을 받아 주는 곳도 있어서 “체인지 온리”라고 말하면 실수를 막는다.')),
  ],
};

const ROU_PAY: [Text, number, number][] = [
  [T('straight up', '스트레이트'), 35, 1], [T('split', '스플릿'), 17, 2], [T('street', '스트리트'), 11, 3], [T('corner', '코너'), 8, 4],
  [T('six line', '식스라인'), 5, 6], [T('dozen', '더즌'), 2, 12], [T('red', '빨강'), 1, 18],
];
export const ROULETTE_BETS: Lesson = {
  id: 'roulette_bets', module: 'roulette', title: T('Bets and Payouts', '베팅과 배당'),
  explain: [
    T('Inside bets go on the numbers: straight up 35:1, split 17:1, street 11:1, corner 8:1, six line 5:1. Outside bets: dozens and columns 2:1; red/black, odd/even, 1–18/19–36 pay 1:1.', '인사이드는 숫자 위에: 스트레이트 35:1, 스플릿 17:1, 스트리트 11:1, 코너 8:1, 식스라인 5:1. 아웃사이드: 더즌·컬럼 2:1, 빨강/검정·홀/짝·1~18/19~36은 1:1.'),
    T(`On a double-zero wheel every bet has the same edge, ${pct(houseEdge({ kind: 'red' }, 'double'))}, except the top line 0-00-1-2-3 at ${pct(houseEdge({ kind: 'basket' }, 'double'))}.`, `더블 제로 휠에서는 모든 베팅의 엣지가 ${pct(houseEdge({ kind: 'red' }, 'double'))}로 같고, 탑 라인 0-00-1-2-3만 ${pct(houseEdge({ kind: 'basket' }, 'double'))}다.`),
  ],
  bank: [
    Q(T('Which bet is worst on a double-zero wheel?', '더블 제로 휠에서 가장 나쁜 베팅은?'), [T('Top line 0-00-1-2-3', '탑 라인 0-00-1-2-3'), T('Red', '빨강'), T('The dozens', '더즌'), T('Straight up on a single number', '숫자 하나 스트레이트')], 0, T('The five-number bet pays 6:1 when fair would be 6.6:1.', '다섯 숫자 베팅은 6:1을 주는데, 공정하려면 6.6:1이어야 한다.')),
    Q(T('Does covering more numbers lower the house edge?', '숫자를 많이 덮으면 하우스 엣지가 낮아지나?'), [T('No; every bet has the same edge', '아니다. 모든 베팅의 엣지가 같다'), T('Yes, on the outside bets only', '바깥 베팅만 그렇다'), T('Only on red', '빨강에서만'), T('Yes, spreading out lowers the edge', '그렇다, 넓게 걸면 엣지가 낮아진다')], 0, T('Coverage changes how often you win, not what you lose on average.', '덮는 칸 수는 이기는 빈도를 바꿀 뿐, 평균 손실은 바꾸지 않는다.')),
  ],
  generate: r => {
    const [name, pay] = ROU_PAY[Math.floor(r() * ROU_PAY.length)]; const chips = 1 + Math.floor(r() * 5); const unit = [1, 5, 5, 25][Math.floor(r() * 4)];
    const bet = chips * unit; const win = bet * pay;
    const mc = moneyChoices(win, [bet * (pay + 1), bet * (pay - 1), bet * 36, bet * 17, bet * 8, bet * 11]);
    return Q(T(`${chips} chip(s) of ${$(unit)} on a ${name.en} win. Pay (not counting the bet itself):`, `${$(unit)} 칩 ${chips}개를 건 ${name.ko}가 맞았다. 지급액은(원금 제외)?`), mc.choices, mc.answer,
      T(`A ${name.en} pays ${pay} to 1: ${$(bet)} × ${pay} = ${$(win)}, and the bet stays with the player.`, `${name.ko}는 ${pay} 대 1: ${$(bet)} × ${pay} = ${$(win)}. 원금은 손님 것으로 남는다.`));
  },
};

export const ROULETTE_ZEROS: Lesson = {
  id: 'roulette_zeros', module: 'roulette', title: T('0, 00 and 000', '0, 00, 000'),
  explain: [
    T('Payouts assume 36 numbers. Every green zero is an extra pocket the house wins on: single zero 2.70%, double zero 5.26%, triple zero 7.69%.', '배당은 숫자 36개를 기준으로 한다. 초록 제로는 하우스가 이기는 칸이 하나씩 느는 것이다: 싱글 2.70%, 더블 5.26%, 트리플 7.69%.'),
    T('Count the green pockets before you sit. A lower minimum on a worse wheel is not a bargain.', '앉기 전에 초록 칸을 센다. 나쁜 휠의 낮은 최소 베팅은 싼 게 아니다.'),
  ],
  bank: [
    Q(T('Edge of single-zero roulette?', '싱글 제로 룰렛의 엣지는?'), [T('2.70%', '2.70%'), T('5.26%', '5.26%'), T('7.69%', '7.69%'), T('0%', '0%')], 0, T('1 green pocket out of 37.', '37칸 중 초록 한 칸.')),
    Q(T('Edge of double-zero roulette?', '더블 제로 룰렛의 엣지는?'), [T('5.26%', '5.26%'), T('2.70%', '2.70%'), T('10%', '10%'), T('1.41%', '1.41%')], 0, T('2 green pockets out of 38.', '38칸 중 초록 두 칸.')),
    Q(T('Edge of triple-zero roulette?', '트리플 제로 룰렛의 엣지는?'), [T('7.69%', '7.69%'), T('5.26%', '5.26%'), T('2.70%', '2.70%'), T('15%', '15%')], 0, T('3 green pockets out of 39.', '39칸 중 초록 세 칸.')),
    Q(T('A straight-up bet pays on a triple-zero wheel…', '트리플 제로 휠에서 스트레이트 지급은?'), [T('35 to 1, same as any wheel', '35 대 1, 다른 휠과 같다'), T('33 to 1, three less than usual', '33 대 1, 평소보다 셋 적게'), T('36 to 1', '36 대 1'), T('38 to 1, to make up for the third zero', '38 대 1, 세 번째 제로만큼')], 0, T('Same payout, more pockets: that is the whole trick.', '지급은 같고 칸만 늘었다. 그게 비결 전부다.')),
    Q(T('$15 triple zero or $25 double zero, betting $25 a spin either way?', '어차피 한 번에 $25를 건다면 $15 트리플 제로와 $25 더블 제로 중?'), [T('$25 double zero', '$25 더블 제로'), T('$15 triple zero', '$15 트리플 제로'), T('Same thing', '똑같다'), T('Neither', '둘 다 아니다')], 0, T('Your bet size is the same; the wheel decides the price.', '베팅 크기는 같다. 가격은 휠이 정한다.')),
    Q(T('Red came up 10 times in a row. Next spin, red is…', '빨강이 10번 연속 나왔다. 다음 스핀에서 빨강은?'), [T('Exactly as likely as before', '전과 정확히 같은 확률'), T('Due, so bet a little more', '나올 차례, 조금 더 건다'), T('More likely', '더 나온다'), T('Less likely, because black is due', '덜 나온다, 검정이 나올 차례다')], 0, T('The wheel has no memory.', '휠은 기억이 없다.')),
    Q(T('Which wheel has 38 pockets?', '칸이 38개인 휠은?'), [T('Double zero', '더블 제로'), T('Single zero', '싱글 제로'), T('Triple zero', '트리플 제로'), T('All of them', '전부')], 0, T('1–36 plus 0 and 00.', '1~36에 0과 00.')),
    Q(T('If you bet $25 a spin for 60 spins on double zero, the expected loss is about…', '더블 제로에서 한 번에 $25씩 60번 걸면 예상 손실은 약?'), [T('$79', '$79'), T('$25', '$25'), T('$150', '$150'), T('$0', '$0')], 0, T('$25 × 60 × 5.26% ≈ $79.', '$25 × 60 × 5.26% ≈ $79.')),
    Q(T('Same 60 spins of $25 on single zero?', '같은 $25 × 60번을 싱글 제로에서 하면?'), [T('About $41', '약 $41'), T('About $79', '약 $79'), T('About $115', '약 $115'), T('About $10', '약 $10')], 0, T('$25 × 60 × 2.70% ≈ $41.', '$25 × 60 × 2.70% ≈ $41.')),
    Q(T('Same 60 spins of $25 on triple zero?', '같은 $25 × 60번을 트리플 제로에서 하면?'), [T('About $115', '약 $115'), T('About $79', '약 $79'), T('About $41', '약 $41'), T('About $200', '약 $200')], 0, T('$25 × 60 × 7.69% ≈ $115.', '$25 × 60 × 7.69% ≈ $115.')),
  ],
};

export const ROULETTE_CHIPS: Lesson = {
  id: 'roulette_chips', module: 'roulette', title: T('Roulette Chips', '룰렛 칩'),
  explain: [
    T('At roulette each player gets “wheel chips” in their own color, so the dealer knows whose bet is whose. They have no printed value: the value is set when you buy in.', '룰렛에서는 손님마다 자기 색의 “휠 칩”을 받는다. 그래야 딜러가 누구 베팅인지 안다. 칩에 금액이 찍혀 있지 않고, 바이인할 때 가치가 정해진다.'),
    T('Wheel chips only work at that table. Before you leave, the dealer changes them back into regular casino chips.', '휠 칩은 그 테이블에서만 쓸 수 있다. 떠나기 전에 딜러가 일반 카지노 칩으로 바꿔 준다.'),
  ],
  bank: [
    Q(T('Why does each player get a different color?', '손님마다 색이 다른 이유는?'), [T('So the dealer knows whose bet is whose', '딜러가 누구 베팅인지 알게'), T('For luck', '행운을 위해'), T('Higher colors pay more', '색에 따라 더 준다'), T('Higher colors pay a bigger bonus', '높은 색일수록 보너스가 크다')], 0, T('Dozens of bets overlap on the same numbers.', '같은 숫자 위에 여러 사람의 베팅이 겹친다.')),
    Q(T('Can you take wheel chips to the cage?', '휠 칩을 케이지에 가져갈 수 있나?'), [T('No; change them at the table first', '없다. 먼저 테이블에서 바꾼다'), T('Yes, but only on the same day', '같은 날에만 된다'), T('Only after midnight', '자정 이후에만'), T('Yes, the cage changes every color', '그렇다, 케이지가 모든 색을 바꿔 준다')], 0, T('Their value only exists at that wheel.', '그 가치는 그 휠에서만 존재한다.')),
    Q(T('You buy in for $100 and ask for 100 chips. Each chip is worth…', '$100에 칩 100개를 달라고 했다. 칩 하나의 가치는?'), [T('$1', '$1'), T('$5', '$5'), T('$0.50', '$0.50'), T('Nothing', '없다')], 0, T('$100 ÷ 100 chips = $1 each.', '$100 ÷ 100개 = 하나에 $1.')),
    Q(T('Can two players at one table have the same color?', '한 테이블에서 두 손님이 같은 색을 가질 수 있나?'), [T('No', '없다'), T('Yes', '있다'), T('Only couples', '커플만'), T('Only if they bet red', '빨강에 걸면')], 0, T('The color identifies the player.', '색이 곧 손님을 뜻한다.')),
    Q(T('Where is the value of a wheel chip written?', '휠 칩의 가치는 어디에 적혀 있나?'), [T('A marker on the wheel’s rim or the dealer’s chip rack shows it', '휠 테두리나 딜러 칩 랙의 표시로 보여 준다'), T('On a card the dealer hands you', '딜러가 주는 카드에'), T('On your players card', '플레이어스 카드에'), T('On the chip itself, in small print around the edge', '칩 자체의 가장자리에 작게')], 0, T('Dealers mark each color’s value with a button or marker at the wheel.', '딜러는 색마다의 가치를 휠 옆 버튼이나 마커로 표시한다.')),
    Q(T('You want to leave the roulette table. First you…', '룰렛 테이블을 떠나려 한다. 먼저?'), [T('Ask the dealer to “color up” your wheel chips', '딜러에게 휠 칩을 “컬러 업” 해 달라고 한다'), T('Put them in your pocket', '주머니에 넣는다'), T('Take them to the cage like regular chips', '일반 칩처럼 케이지로 가져간다'), T('Give them to another player', '다른 손님에게 준다')], 0, T('The dealer swaps them for casino chips of the same total.', '딜러가 같은 금액의 카지노 칩으로 바꿔 준다.')),
    Q(T('Can you bet regular casino chips at roulette?', '룰렛에서 일반 카지노 칩으로 걸 수 있나?'), [T('Usually on outside bets, and the dealer must be able to tell them apart', '보통 아웃사이드에는 되고, 딜러가 구분할 수 있어야 한다'), T('Only inside, because outside bets need wheel chips', '안쪽만, 바깥 베팅은 휠 칩이 필요하다'), T('Yes, anywhere on the layout, just like at blackjack', '그렇다, 블랙잭처럼 레이아웃 어디든'), T('Never; mixing chips is not allowed at the wheel', '절대 안 된다, 휠에서는 섞을 수 없다')], 0, T('Many tables accept casino chips, but wheel chips avoid mix-ups on inside bets.', '많은 테이블이 카지노 칩을 받지만, 인사이드에서 헷갈리지 않도록 휠 칩을 쓴다.')),
    Q(T('The dealer says “no more bets” and waves a hand. You…', '딜러가 “노 모어 벳”하며 손을 흔든다. 당신은?'), [T('Stop placing or moving chips', '칩을 놓거나 옮기지 않는다'), T('Add one more chip quickly', '재빨리 칩을 하나 더 놓는다'), T('Pick up your losing bets', '진 베팅을 치운다'), T('Ask for change', '잔돈을 부탁한다')], 0, T('A late bet is “past posting” and can be cheating.', '늦은 베팅은 “패스트 포스팅”으로, 속임수가 될 수 있다.')),
    Q(T('After a spin, the dealer puts a marker (“dolly”) on the winning number. That means…', '스핀 뒤 딜러가 당첨 숫자에 마커(“돌리”)를 놓았다. 그 뜻은?'), [T('Don’t touch any bets until it is removed', '마커를 치울 때까지 베팅에 손대지 않는다'), T('Bet on it now', '지금 거기에 걸어라'), T('That number is closed', '그 숫자는 닫혔다'), T('Bet on that number again before it is cleared', '치우기 전에 그 숫자에 다시 건다')], 0, T('The dolly stays while losing bets are cleared and winners are paid.', '진 베팅을 치우고 이긴 베팅을 지급하는 동안 돌리가 놓여 있다.')),
    Q(T('A table minimum says “$10 inside, $10 outside.” Inside, it means…', '최소가 “인사이드 $10, 아웃사이드 $10”이다. 인사이드는?'), [T('Your inside bets together must total at least $10', '인사이드 베팅 합이 $10 이상'), T('You may cover ten inside numbers at most, $1 each', '안쪽 숫자는 최대 열 개, 각 $1'), T('Each inside number needs its own $10', '안쪽 숫자마다 $10씩'), T('You can only bet 10 numbers', '숫자 10개까지만')], 0, T('Inside minimums usually count all your inside chips together.', '인사이드 최소는 보통 인사이드 칩을 모두 합쳐 센다.')),
  ],
};

export const ROULETTE_BIGSIX: Lesson = {
  id: 'roulette_bigsix', module: 'roulette', title: T('The Big Six Wheel', '빅 식스'),
  explain: [
    T('The Big Six (money wheel) usually has 54 slots: 24 × $1, 15 × $2, 7 × $5, 4 × $10, 2 × $20 and 2 logo slots. You bet on a denomination; it pays that many to one.', '빅 식스(머니 휠)는 보통 칸이 54개다: $1 24칸, $2 15칸, $5 7칸, $10 4칸, $20 2칸, 로고 2칸. 금액 칸에 걸면 그 숫자 대 1로 준다.'),
    T('Edges: $1 11.1%, $2 16.7%, $5 22.2%, $10 18.5%, $20 22.2%, logo (40 to 1) 24.1%. Even the best spot is about eight times worse than the pass line.', '엣지: $1 11.1%, $2 16.7%, $5 22.2%, $10 18.5%, $20 22.2%, 로고(40 대 1) 24.1%. 가장 좋은 칸도 패스 라인보다 약 8배 나쁘다.'),
  ],
  bank: [
    Q(T('Best bet on the Big Six?', '빅 식스에서 가장 나은 베팅은?'), [T('$1 (11.1%)', '$1 (11.1%)'), T('$20 (22.2%)', '$20 (22.2%)'), T('Logo (24.1%)', '로고 (24.1%)'), T('$5 (22.2%)', '$5 (22.2%)')], 0, T('24 of 54 slots pay 1 to 1: (24 − 30) ÷ 54 = −11.1%.', '54칸 중 24칸이 1 대 1: (24 − 30) ÷ 54 = −11.1%.')),
    Q(T('How many slots on a standard Big Six wheel?', '표준 빅 식스 휠의 칸 수는?'), [T('54', '54'), T('38', '38'), T('36', '36'), T('100', '100')], 0, T('24 + 15 + 7 + 4 + 2 + 2 = 54.', '24 + 15 + 7 + 4 + 2 + 2 = 54.')),
    Q(T('A $5 bet on the $10 slot wins. Pay:', '$10 칸에 $5를 걸어 맞았다. 지급액은?'), [T('$50', '$50'), T('$10', '$10'), T('$5', '$5'), T('$100', '$100')], 0, T('The $10 slot pays 10 to 1.', '$10 칸은 10 대 1이다.')),
    Q(T('Compared with the pass line (1.41%), the Big Six $1 slot is…', '패스 라인(1.41%)과 비교하면 빅 식스 $1 칸은?'), [T('About 8 times worse', '약 8배 나쁘다'), T('About twice as bad', '약 두 배 나쁘다'), T('About the same, both are around 1–2%', '비슷하다, 둘 다 1~2% 정도'), T('Twice as good', '두 배 좋다')], 0, T('11.1% ÷ 1.41% ≈ 8.', '11.1% ÷ 1.41% ≈ 8.')),
    Q(T('Why is the Big Six near the casino entrance?', '빅 식스가 카지노 입구 근처에 있는 이유는?'), [T('It is simple and eye-catching, and it earns a lot per dollar', '단순하고 눈에 띄며, 1달러당 많이 번다'), T('Nevada requires one wheel game in sight of the door', '네바다는 문에서 보이는 휠 게임을 요구한다'), T('It is the fairest game', '가장 공정한 게임이라서'), T('It has the lowest edge, so it draws crowds', '엣지가 가장 낮아서 사람이 모인다')], 0, T('Bright, easy, high edge: perfect for passers-by.', '화려하고 쉽고 엣지가 높다: 지나가는 사람에게 딱이다.')),
    Q(T('A $2 bet on the $20 slot wins. Pay:', '$20 칸에 $2를 걸어 맞았다. 지급액은?'), [T('$40', '$40'), T('$20', '$20'), T('$22', '$22'), T('$80', '$80')], 0, T('20 to 1 on $2 is $40.', '$2에 20 대 1이면 $40.')),
    Q(T('A $1 bet on a logo slot wins. Pay:', '로고 칸에 $1을 걸어 맞았다. 지급액은?'), [T('$40', '$40'), T('$20', '$20'), T('$54', '$54'), T('$100', '$100')], 0, T('Logo slots usually pay 40 to 1.', '로고 칸은 보통 40 대 1이다.')),
    Q(T('How many $1 slots does a standard wheel have?', '표준 휠에서 $1 칸은 몇 개인가?'), [T('24', '24'), T('15', '15'), T('7', '7'), T('2', '2')], 0, T('24 of the 54 slots.', '54칸 중 24칸.')),
    Q(T('Worst bet on the Big Six?', '빅 식스에서 가장 나쁜 베팅은?'), [T('A logo slot (24.1%)', '로고 칸 (24.1%)'), T('$1 (11.1%)', '$1 (11.1%)'), T('$10 (18.5%)', '$10 (18.5%)'), T('$20 slot (22.2%)', '$20 칸 (22.2%)')], 0, T('One slot of 54 paying 40 to 1: (40 − 53) ÷ 54 ≈ −24.1%.', '54칸 중 1칸에 40 대 1: (40 − 53) ÷ 54 ≈ −24.1%.')),
    Q(T('Can you change the Big Six odds with a betting system?', '베팅 방식으로 빅 식스 확률을 바꿀 수 있나?'), [T('No; every spin is independent', '없다. 매 스핀은 독립이다'), T('Yes, by doubling after losses', '있다. 지면 두 배로'), T('Yes, by watching the last results', '있다. 지난 결과를 보면'), T('Only early in the day', '아침에만')], 0, T('No pattern changes the slots on the wheel.', '어떤 패턴도 휠의 칸을 바꾸지 못한다.')),
  ],
};

export const TABLE_LESSONS = [CRAPS_CREW, CRAPS_PASS, CRAPS_ODDS, CRAPS_COME_PLACE, CRAPS_DONT, CRAPS_CENTER, CRAPS_ETIQUETTE, ROULETTE_BETS, ROULETTE_ZEROS, ROULETTE_CHIPS, ROULETTE_BIGSIX];
