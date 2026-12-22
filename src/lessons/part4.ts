// 4부 레슨 9개: 풀사이드·연속 셔플, 스패니시 21, 프리 벳, 쓰리 카드 포커 두 개, 얼티밋 홀덤, 파이고우 포커, 포커룸 레이크, 새틀라이트.
// 숫자는 엔진(src/games)과 기획서 출처: 쓰리 카드는 정확 계산, 블랙잭 변형·파이고우는 시뮬레이션과 공개값.
import { Lesson, Question, Text, spread } from './types';

const T = (en: string, ko: string): Text => ({ en, ko });
const Q = (q: Text, choices: Text[], answer: number, why: Text): Question => ({ q, choices, answer, why });
const $ = (n: number) => '$' + (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toFixed(2));
const pick = <X,>(r: () => number, a: X[]) => a[Math.floor(r() * a.length)];
function money4(right: number, wrong0: number[]): Text[] {
  const wrong = spread(right, wrong0, 0.01);
  const u = [...new Set(wrong.map(w => Math.round(w * 100) / 100).filter(w => Math.abs(w - right) > 0.004 && w > 0))].slice(0, 3);
  return [right, ...u].map(v => T($(v), $(v)));
}

export const POOL_CSM: Lesson = {
  id: 'pool_csm', module: 'cards', title: T('Poolside Tables and the Shuffler', '풀사이드 테이블과 셔플 기계'),
  explain: [
    T('Party tables by the pool usually carry the worst rules in the building: 6:5 blackjack, dealer hits soft 17, high minimums. You are paying for the music and the sun.', '풀장 옆 파티 테이블은 대개 건물에서 가장 나쁜 규칙을 쓴다: 6:5 블랙잭, 딜러 소프트 17 히트, 높은 최소 베팅. 음악과 햇볕 값을 내는 셈이다.'),
    T('A continuous shuffling machine puts the cards back after every hand. Counting stops working and there are no shuffle breaks, so more hands are dealt per hour: the same edge costs more per hour.', '연속 셔플 기계는 판마다 카드를 되돌려 넣는다. 카운팅이 통하지 않고 섞는 시간이 없어서 시간당 판수가 늘어난다. 같은 엣지라도 시간당 비용이 커진다.'),
  ],
  bank: [
    Q(T('$25 blackjack at 6:5 pays…', '6:5에서 $25 블랙잭은?'), [T('$30', '$30'), T('$37.50', '$37.50'), T('$25', '$25'), T('$50', '$50')], 0, T('25 × 6/5 = 30. At 3:2 it would be 37.50.', '25 × 6/5 = 30. 3:2라면 37.50.')),
    Q(T('A continuous shuffler mainly…', '연속 셔플 기계가 주로 하는 일은?'), [T('Deals more hands per hour and stops card counting', '시간당 판수를 늘리고 카운팅을 막는다'), T('Removes tens from play', '10을 빼낸다'), T('Makes blackjack pay more', '블랙잭 지급을 늘린다'), T('Lowers the house edge by mixing better', '더 잘 섞어서 하우스 엣지를 낮춘다')], 0, T('Same edge, more hands.', '같은 엣지, 더 많은 판.')),
    Q(T('Edge of 6:5, dealer hits soft 17, six decks?', '6:5, 딜러 소프트 17 히트, 6덱의 엣지는?'), [T('About 2%', '약 2%'), T('About 0.4%', '약 0.4%'), T('About 7%', '약 7%'), T('Zero', '0')], 0, T('Roughly four times a good 3:2 game.', '좋은 3:2 게임의 약 네 배.')),
    Q(T('$25 a hand, 2% edge, 70 vs 84 hands an hour. Cost per hour?', '판당 $25, 엣지 2%, 시간당 70판 대 84판. 시간당 비용은?'), [T('$35 vs $42', '$35 대 $42'), T('$25 vs $30', '$25 대 $30'), T('$3.50 vs $4.20', '$3.50 대 $4.20'), T('The same', '같다')], 0, T('25 × 0.02 × 70 = 35; × 84 = 42.', '25 × 0.02 × 70 = 35, × 84 = 42.')),
    Q(T('Who “wins” the flamingo-shirt man’s $400?', '플라밍고 셔츠 남자의 400달러는 누가 “따나”?'), [T('Nobody at the table: he paid for a party', '테이블의 누구도 아니다: 그는 파티 값을 냈다'), T('The cocktail server, in tips', '팁으로 칵테일 서버가'), T('The next player', '다음 손님'), T('The dealer, who keeps the losing bets', '진 베팅을 가져가는 딜러')], 0, T('The house edge is the price; the dealer only deals.', '하우스 엣지가 가격이고, 딜러는 딜만 한다.')),
    Q(T('Best habit at a pool table?', '풀장 테이블에서 가장 좋은 습관은?'), [T('Read the sign before sitting, sober', '맨정신으로 앉기 전에 표지판을 읽는다'), T('Bet bigger to beat the shuffler', '셔플 기계를 이기려고 크게 건다'), T('Count cards', '카드를 센다'), T('Ask the DJ', 'DJ에게 묻는다')], 0, T('Bridget’s sober man left after three hands.', '브리짓이 말한 맨정신 손님은 세 판 만에 일어났다.')),
    Q(T('Insurance on a $50 bet costs…', '$50 베팅의 인슈어런스는?'), [T('$25, paying 2 to 1', '$25, 2 대 1 지급'), T('$50, paying even money', '$50, 1 대 1'), T('$10', '$10'), T('Nothing', '공짜')], 0, T('Half the bet; still a bad bet without counting.', '베팅의 절반. 카운팅 없이는 여전히 나쁜 베팅.')),
    Q(T('Wet bills at the pool. The dealer…', '풀장의 젖은 지폐. 딜러는?'), [T('Changes it through the normal process like any cash', '여느 현금처럼 정해진 절차로 바꿔 준다'), T('Refuses all cash', '현금을 전부 거절한다'), T('Keeps it as a tip', '팁으로 가진다'), T('Refuses it until the bills are completely dry', '지폐가 다 마를 때까지 거절한다')], 0, T('Cash on the table is spread and counted the same way.', '테이블 위 현금은 똑같이 펴고 센다.')),
    Q(T('Why do party pits get away with 6:5?', '파티 피트가 6:5를 쓸 수 있는 이유는?'), [T('Most players come for the atmosphere and never read the sign', '대부분 분위기 때문에 오고 표지판을 안 읽는다'), T('Pool pits are licensed separately, with their own rules', '풀 피트는 따로 허가받아 규칙이 다르다'), T('Players win more', '손님이 더 딴다'), T('Players at a party pit actually win more', '파티 피트 손님은 실제로 더 많이 딴다')], 0, T('Price follows what people are paying for.', '가격은 사람들이 돈을 내는 대상을 따라간다.')),
    Q(T('The sign says “Blackjack pays 3 to 2” at one table, “6 to 5” at the next. Same minimum. Choose…', '한 테이블은 “3 대 2”, 옆은 “6 대 5”. 최소 베팅 같음. 고를 곳은?'), [T('3 to 2', '3 대 2'), T('6 to 5', '6 대 5'), T('Either', '아무거나'), T('The louder one', '더 시끄러운 곳')], 0, T('Same price of entry, cheaper game.', '같은 입장료, 더 싼 게임.')),
  ],
  generate: r => {
    const bet = pick(r, [25, 30, 35, 40, 45, 50, 60, 75, 100, 125, 150, 200]);
    const kind = pick(r, ['bj65', 'win', 'ins'] as const);
    if (kind === 'bj65') return Q(T(`Poolside, 6:5. Blackjack on ${$(bet)}. Pay:`, `풀사이드 6:5. ${$(bet)}에 블랙잭. 지급액은?`), money4(bet * 1.2, [bet * 1.5, bet, bet * 2, bet * 1.25]), 0, T(`${$(bet)} × 6/5 = ${$(bet * 1.2)}.`, `${$(bet)} × 6/5 = ${$(bet * 1.2)}.`));
    if (kind === 'win') return Q(T(`A ${$(bet)} hand beats the dealer 19 to 18. Pay:`, `${$(bet)} 손이 19 대 18로 딜러를 이겼다. 지급액은?`), money4(bet, [bet * 1.2, bet * 1.5, bet * 2, bet / 2]), 0, T('Ordinary wins pay even money.', '보통 승리는 1 대 1.'));
    return Q(T(`Insurance taken on ${$(bet)}, dealer has blackjack. Insurance pays:`, `${$(bet)}에 인슈어런스, 딜러 블랙잭. 인슈어런스 지급액은?`), money4(bet, [bet / 2, bet * 1.5, bet * 2, bet * 1.2]), 0, T(`Insurance is ${$(bet / 2)} and pays 2 to 1: ${$(bet)}.`, `인슈어런스는 ${$(bet / 2)}이고 2 대 1: ${$(bet)}.`));
  },
};

export const S21_BASICS: Lesson = {
  id: 's21_basics', module: 'cards', title: T('Spanish 21', '스패니시 21'),
  explain: [
    T('Spanish decks have 48 cards: every ten is removed (jacks, queens and kings stay). That alone costs the player about two percent, so the house gives it back: player 21 always wins, late surrender, double on any number of cards, and bonuses.', '스패니시 덱은 48장이다. 10을 전부 뺀다(잭·퀸·킹은 남는다). 그것만으로 손님에게 약 2% 불리해서 하우스가 돌려준다: 플레이어 21 항상 승리, 늦은 항복, 카드 수 상관없이 더블, 보너스.'),
    T('Bonus 21: five cards 3:2, six cards 2:1, seven or more 3:1; 6-7-8 or 7-7-7 mixed 3:2, suited 2:1, spades 3:1. No bonus on a doubled hand. With perfect strategy the edge is about 0.4% (dealer stands on soft 17) or about 0.76% (dealer hits, no redoubling). Paradise also lets you redouble (up to three doubles) and “rescue” a double: take back the doubled amount and give up the original bet, like a surrender after doubling. This game’s coach plays a simpler strategy and gives up about 0.9%.', '보너스 21: 다섯 장 3:2, 여섯 장 2:1, 일곱 장 이상 3:1. 6-7-8이나 7-7-7은 섞이면 3:2, 같은 무늬 2:1, 스페이드 3:1. 더블한 손엔 보너스가 없다. 완벽한 전략으로 엣지는 약 0.4%(딜러 소프트 17 스탠드) 또는 약 0.76%(히트, 리더블 없음). 파라다이스는 리더블(최대 세 번 더블)과 더블 “레스큐”도 된다: 더블한 만큼 돌려받고 원래 베팅을 포기한다. 더블한 뒤의 항복과 같다. 이 게임의 코치는 더 단순한 전략이라 약 0.9%.'),
  ],
  bank: [
    Q(T('A Spanish deck has…', '스패니시 덱은?'), [T('48 cards, no tens', '48장, 10 없음'), T('52 cards', '52장'), T('40 cards, no face cards', '40장, 그림 카드 없음'), T('53 cards with a joker', '조커 포함 53장')], 0, T('Only the four tens are removed.', '10 네 장만 뺀다.')),
    Q(T('Player 21 against dealer 21 (not blackjack)?', '플레이어 21 대 딜러 21(블랙잭 아님)?'), [T('Player wins', '플레이어 승'), T('Push', '푸시'), T('Dealer wins', '딜러 승'), T('Replay', '다시')], 0, T('Player 21 always wins in Spanish 21.', '스패니시 21에서 플레이어 21은 항상 이긴다.')),
    Q(T('Five-card 21 on a doubled hand pays…', '더블한 손의 다섯 장 21은?'), [T('Even money', '1 대 1'), T('5 to 1', '5 대 1'), T('2 to 1', '2 대 1'), T('3 to 2, the five-card bonus', '3 대 2, 다섯 장 보너스')], 0, T('No bonuses after doubling.', '더블 후엔 보너스가 없다.')),
    Q(T('Suited 6-7-8 in spades pays…', '스페이드 6-7-8은?'), [T('3 to 1', '3 대 1'), T('2 to 1', '2 대 1'), T('3 to 2', '3 대 2'), T('Even money', '1 대 1')], 0, T('Mixed 3:2, suited 2:1, spades 3:1.', '섞이면 3:2, 같은 무늬 2:1, 스페이드 3:1.')),
    Q(T('Edge with perfect play, dealer hits soft 17, no redouble?', '완벽한 전략, 딜러 소프트 17 히트, 리더블 없음의 엣지는?'), [T('About 0.76%', '약 0.76%'), T('About 2%', '약 2%'), T('About 5%', '약 5%'), T('Below zero', '0 미만')], 0, T('Better than 6:5 blackjack by far.', '6:5 블랙잭보다 훨씬 낫다.')),
    Q(T('Using ordinary blackjack strategy at Spanish 21…', '스패니시 21에서 일반 블랙잭 전략을 쓰면?'), [T('Gives back part of the advantage: double less, hit more', '이점을 일부 토해 낸다: 더블은 덜, 히트는 더'), T('Costs nothing, because the bonuses cover the mistakes', '보너스가 실수를 메워 주니 손해가 없다'), T('Is exactly right; the decks are the same', '정확히 맞다, 덱이 같으니까'), T('Doubles the bonuses', '보너스가 두 배'), ], 0, T('No tens changes many decisions.', '10이 없으면 많은 판단이 바뀐다.')),
    Q(T('The super bonus needs…', '슈퍼 보너스의 조건은?'), [T('Suited 7-7-7 with the dealer showing a 7 of the same suit', '같은 무늬 7-7-7에 딜러 업카드도 같은 무늬 7'), T('Suited 7-7-7 in any suit, whatever the dealer shows', '딜러 카드와 상관없이 같은 무늬 7-7-7'), T('A blackjack in spades', '스페이드 블랙잭'), T('Any 7-7-7 with the dealer showing a 7', '딜러 업카드가 7일 때 아무 7-7-7')], 0, T('It pays $1,000 on $5–$24 and $5,000 on $25 or more, plus a small envy bonus to others at many casinos.', '$5~$24에 $1,000, $25 이상에 $5,000. 많은 카지노가 다른 손님에게 작은 축하 보너스도 준다.')),
    Q(T('Late surrender means…', '늦은 항복이란?'), [T('After the dealer checks for blackjack, give up half the bet', '딜러가 블랙잭을 확인한 뒤 베팅 절반을 포기'), T('Give up half the bet after you see your third card', '세 번째 카드를 본 뒤 절반을 포기한다'), T('Surrender after busting', '버스트 후 항복'), T('Get the whole bet back', '베팅 전부 돌려받기')], 0, T('Only on the first two cards.', '처음 두 장에서만.')),
    Q(T('Why do jacks, queens and kings stay?', '잭·퀸·킹은 왜 남기나?'), [T('Only the pip tens are removed; the game still needs ten-value cards', '숫자 10만 빼고, 10 값 카드는 게임에 여전히 필요하다'), T('Face cards count as nine in Spanish 21, so they stay', '스패니시 21에선 그림 카드가 9라서 남는다'), T('Removing them too would make the game unbeatable', '그것까지 빼면 게임을 이길 수 없게 되니까'), T('They pay the bonuses, so the house keeps them', '보너스를 주는 카드라서 하우스가 남겨 둔다')], 0, T('Ten-value cards drop from 16 to 12 per deck.', '10 값 카드가 덱당 16장에서 12장으로 준다.')),
    Q(T('Player blackjack against dealer blackjack?', '플레이어 블랙잭 대 딜러 블랙잭?'), [T('Player blackjack wins and pays 3:2', '플레이어 블랙잭이 이기고 3:2'), T('Player wins even money', '플레이어가 1 대 1로 이긴다'), T('Dealer wins', '딜러 승'), T('Push, as in ordinary blackjack', '보통 블랙잭처럼 푸시')], 0, T('Player blackjack always wins in Spanish 21.', '스패니시 21에서 플레이어 블랙잭은 항상 이긴다.')),
  ],
  generate: r => {
    const bet = pick(r, [10, 15, 20, 25, 30, 40, 50]);
    const h = pick(r, [
      { en: 'five-card 21', ko: '다섯 장 21', m: 1.5 }, { en: 'six-card 21', ko: '여섯 장 21', m: 2 }, { en: 'seven-card 21', ko: '일곱 장 21', m: 3 },
      { en: 'mixed-suit 6-7-8', ko: '무늬가 섞인 6-7-8', m: 1.5 }, { en: 'suited 7-7-7 in hearts (dealer shows a 9)', ko: '하트 7-7-7 (딜러 업카드 9)', m: 2 }, { en: 'spades 6-7-8', ko: '스페이드 6-7-8', m: 3 },
      { en: 'five-card 21 after doubling', ko: '더블한 뒤의 다섯 장 21', m: 1 }, { en: 'three-card 21 (9-5-7)', ko: '세 장 21 (9-5-7)', m: 1 },
    ]);
    return Q(T(`Spanish 21, ${$(bet)} bet: ${h.en}. Pay:`, `스패니시 21, ${$(bet)} 베팅: ${h.ko}. 지급액은?`), money4(bet * h.m, [bet, bet * 1.5, bet * 2, bet * 3, bet * 1.2]), 0,
      T(`Pays ${h.m === 1 ? 'even money' : h.m === 1.5 ? '3 to 2' : h.m === 2 ? '2 to 1' : '3 to 1'}: ${$(bet * h.m)}.`, `${h.m === 1 ? '1 대 1' : h.m === 1.5 ? '3 대 2' : h.m === 2 ? '2 대 1' : '3 대 1'}: ${$(bet * h.m)}.`));
  },
};

export const FREEBET_BASICS: Lesson = {
  id: 'freebet_basics', module: 'cards', title: T('Free Bet Blackjack', '프리 벳 블랙잭'),
  explain: [
    T('On a hard 9, 10 or 11 you may double for free: the house puts a yellow lammer beside your bet. Pairs except tens split for free. A free part is paid if the hand wins and simply taken back if it loses.', '하드 9, 10, 11이면 공짜로 더블할 수 있다. 하우스가 베팅 옆에 노란 래머를 놓는다. 10을 뺀 페어는 공짜로 스플릿. 공짜 부분은 이기면 받고, 지면 그냥 회수된다.'),
    T('The price: a dealer total of exactly 22 pushes every hand still standing, except a player blackjack. The dealer ends on 22 about 7–8% of the time. Optimal strategy edge is about 1%; this game’s coach plays a simpler strategy at about 1.1%.', '가격: 딜러가 정확히 22면 플레이어 블랙잭을 뺀 살아 있는 모든 손이 푸시. 딜러가 22로 끝나는 건 약 7~8%. 최적 전략 엣지는 약 1%, 이 게임 코치의 더 단순한 전략은 약 1.1%.'),
  ],
  bank: [
    Q(T('Free double on…', '공짜 더블은?'), [T('Hard 9, 10 and 11', '하드 9, 10, 11'), T('Pairs only', '페어만'), T('Soft 18', '소프트 18'), T('Any two cards totaling 9 to 11, soft or hard', '소프트든 하드든 합이 9~11인 두 장')], 0, T('Hard totals 9 to 11.', '하드 9~11.')),
    Q(T('Which pair does not split for free?', '공짜로 스플릿할 수 없는 페어는?'), [T('Tens', '10'), T('Aces', '에이스'), T('Eights', '8'), T('Twos', '2')], 0, T('Ten-value pairs: you pay to split, and usually should not.', '10 값 페어는 돈을 내야 하고, 대개 나누지 않는 게 낫다.')),
    Q(T('Dealer busts with exactly 22. Your 20…', '딜러가 정확히 22로 버스트. 내 20은?'), [T('Pushes', '푸시'), T('Wins', '승리'), T('Loses', '패배'), T('Wins double', '두 배 승리')], 0, T('The 22 rule is where the house earns.', '22 규칙에서 하우스가 번다.')),
    Q(T('Dealer 22, you have blackjack…', '딜러 22, 나는 블랙잭?'), [T('Blackjack is paid (it settled first)', '블랙잭은 지급된다(먼저 정산됨)'), T('Wins even money', '1 대 1로 이긴다'), T('Lose', '패배'), T('Push, because the dealer made 22', '푸시, 딜러가 22를 만들었으니')], 0, T('A natural is paid before the dealer draws.', '내추럴은 딜러가 받기 전에 지급된다.')),
    Q(T('A free double loses. You lose…', '공짜 더블이 졌다. 잃는 돈은?'), [T('Only your original bet', '처음 베팅만'), T('Half your bet', '베팅의 절반'), T('Nothing', '아무것도'), T('Twice your bet, the free one included', '공짜 몫까지 두 배')], 0, T('The lammer was the house’s money.', '래머는 하우스의 돈이었다.')),
    Q(T('Free Bet edge compared with a good 3:2 game?', '좋은 3:2 게임과 비교한 프리 벳 엣지는?'), [T('About double (about 1% vs about 0.5%)', '약 두 배 (약 1% 대 약 0.5%)'), T('Lower, about 0.2%', '더 낮다, 약 0.2%'), T('The same', '같다'), T('Lower, because the doubles are free', '더 낮다, 더블이 공짜니까')], 0, T('Free is the sign, 22 is the price.', '공짜는 간판, 22는 가격.')),
    Q(T('How often does the dealer end on exactly 22?', '딜러가 정확히 22로 끝나는 빈도는?'), [T('About 7–8% of hands', '약 7~8%'), T('About 15% of hands', '약 15%'), T('About 30%', '약 30%'), T('About 1 hand in 100', '약 100판에 1번')], 0, T('Often enough to pay for every free chip.', '공짜 칩 전부를 갚을 만큼 자주.')),
    Q(T('What does a good dealer do before a player is angry about 22?', '22로 손님이 화내기 전에 좋은 딜러가 하는 일은?'), [T('Points to the rule on the sign as the hand is dealt', '판을 시작할 때 표지판의 규칙을 짚어 준다'), T('Pays them anyway', '그냥 지급한다'), T('Calls security', '보안을 부른다'), T('Pays the player anyway to keep the peace', '분란을 막으려고 어쨌든 지급한다')], 0, T('Explain before, not after.', '나중이 아니라 먼저 설명한다.')),
    Q(T('A free split pair of 8s: the second hand loses. You lose…', '공짜 스플릿한 8 페어: 둘째 손이 졌다. 잃는 돈은?'), [T('Nothing on that hand', '그 손에선 없다'), T('Half a bet', '절반'), T('Two bets', '베팅 둘'), T('One bet, the house’s free one', '한 단위, 하우스가 준 공짜 몫')], 0, T('The second hand was the lammer.', '둘째 손은 래머였다.')),
    Q(T('Why would anyone call this game better?', '그래도 이 게임이 낫다고 말하는 이유는?'), [T('It is more exciting, not cheaper', '더 재미있지, 더 싸지는 않다'), T('Lower edge', '엣지가 낮아서'), T('No house edge', '하우스 엣지가 없어서'), T('The free doubles remove the house edge', '공짜 더블이 하우스 엣지를 없앤다')], 0, T('Fun has a price, and the sign states it.', '재미에도 가격이 있고, 표지판에 적혀 있다.')),
  ],
  generate: r => {
    const bet = pick(r, [15, 20, 25, 30, 50, 75, 100]);
    const k = pick(r, ['winD', 'loseD', 'p22'] as const);
    if (k === 'winD') return Q(T(`${$(bet)} bet, free double on 11, the hand wins. You collect in winnings:`, `${$(bet)} 베팅, 11에서 공짜 더블, 이겼다. 받는 상금은?`), money4(bet * 2, [bet, bet * 3, bet * 1.5]), 0, T(`Paid on the bet and the lammer: ${$(bet * 2)}.`, `베팅과 래머 모두 받는다: ${$(bet * 2)}.`));
    if (k === 'loseD') return Q(T(`${$(bet)} bet, free double on 10, the hand loses. You lose:`, `${$(bet)} 베팅, 10에서 공짜 더블, 졌다. 잃는 돈은?`), money4(bet, [bet * 2, bet / 2, bet * 3]), 0, T('Only your own bet; the lammer goes back to the rack.', '내 베팅만. 래머는 랙으로 돌아간다.'));
    return Q(T(`${$(bet)} on 19, dealer makes 22. You receive:`, `19에 ${$(bet)}, 딜러가 22. 받는 돈은?`), money4(bet, [bet * 2, bet * 1.5, bet / 2]), 0, T('A push: your bet back, nothing more.', '푸시: 베팅을 돌려받을 뿐.'));
  },
};

export const TCP_BASICS: Lesson = {
  id: 'tcp_basics', module: 'cards', title: T('Three Card Poker', '쓰리 카드 포커'),
  explain: [
    T('Ante, look, then Play (equal to the Ante) or fold. The dealer needs queen high to qualify; if not, the Ante pays even money and the Play pushes. With three cards a straight beats a flush, and three of a kind beats a straight.', '앤티를 걸고, 카드를 보고, 앤티만큼 플레이하거나 폴드한다. 딜러는 퀸 하이 이상이어야 자격. 아니면 앤티 1:1, 플레이 푸시. 세 장에서는 스트레이트가 플러시를 이기고, 트리플이 스트레이트를 이긴다.'),
    T('Strategy in one line: play Q-6-4 or better, fold worse. The house keeps 3.37% of the Ante, about 2.01% of everything wagered. The Ante bonus pays a straight 1, trips 4, straight flush 5 regardless of the dealer.', '전략 한 줄: Q-6-4 이상 플레이, 그보다 나쁘면 폴드. 하우스는 앤티의 3.37%, 건 돈 전체의 약 2.01%를 가져간다. 앤티 보너스는 딜러와 상관없이 스트레이트 1, 트리플 4, 스트레이트 플러시 5.'),
  ],
  bank: [
    Q(T('Play or fold: Q-6-4?', 'Q-6-4는?'), [T('Play', '플레이'), T('Fold', '폴드')], 0, T('Q-6-4 is the line.', 'Q-6-4가 기준선.')),
    Q(T('Play or fold: Q-5-3?', 'Q-5-3은?'), [T('Fold', '폴드'), T('Play', '플레이')], 0, T('Below Q-6-4.', 'Q-6-4보다 낮다.')),
    Q(T('Play or fold: J-10-9 of mixed suits?', '무늬 섞인 J-10-9는?'), [T('Play: it is a straight', '플레이: 스트레이트다'), T('Fold: it is under Q-6-4', '폴드: Q-6-4보다 낮다')], 0, T('J-10-9 is a straight.', 'J-10-9는 스트레이트다.')),
    Q(T('Which ranks higher with three cards?', '세 장에서 더 높은 것은?'), [T('Straight', '스트레이트'), T('Flush, as in five-card poker', '다섯 장 포커처럼 플러시')], 0, T('Three-card straights are rarer than flushes.', '세 장 스트레이트가 플러시보다 드물다.')),
    Q(T('Dealer has J-9-4. You played. Your bets…', '딜러가 J-9-4. 플레이했다. 내 베팅은?'), [T('Ante wins even money, Play pushes', '앤티 1:1 승, 플레이 푸시'), T('Ante pushes, Play wins', '앤티 푸시, 플레이 승리'), T('Both win', '둘 다 이긴다'), T('Both lose; the dealer qualified', '둘 다 진다, 딜러가 자격을 갖췄다')], 0, T('Jack high does not qualify.', '잭 하이는 자격이 없다.')),
    Q(T('House edge per Ante with perfect play?', '완벽한 전략에서 앤티당 엣지는?'), [T('3.37%', '3.37%'), T('0.5%', '0.5%'), T('7.28%', '7.28%'), T('11%', '11%')], 0, T('Exactly computed over all 22,100 × 18,424 deals.', '22,100 × 18,424가지를 정확히 계산한 값.')),
    Q(T('A man plays every hand “because you can’t win if you fold.” He…', '“폴드하면 못 이기니까” 매 판 플레이하는 남자는?'), [T('Loses more than the strategy player', '전략대로 치는 사람보다 더 잃는다'), T('Breaks even over time', '길게 보면 본전'), T('Loses the same', '똑같이 잃는다'), T('Wins more, by never giving up an ante', '앤티를 포기하지 않으니 더 딴다')], 0, T('Playing J-5-2 adds a second losing bet.', 'J-5-2를 플레이하면 지는 베팅을 하나 더 거는 셈.')),
    Q(T('Ante bonus on a straight flush, $10 Ante?', '$10 앤티, 스트레이트 플러시 앤티 보너스는?'), [T('$50', '$50'), T('$400', '$400'), T('$10', '$10'), T('$40', '$40')], 0, T('5 to 1 on the Ante, paid even if the dealer wins.', '앤티의 5배, 딜러가 이겨도 준다.')),
    Q(T('May the dealer tell you to play a hand?', '딜러가 “그거 플레이하세요”라고 해도 되나?'), [T('No; only what is printed, if asked', '안 된다. 물으면 인쇄된 것만'), T('Yes, always', '된다, 언제나'), T('Only for VIPs', 'VIP에게만'), T('Yes; dealers are trained to give advice', '그렇다, 딜러는 조언하도록 교육받는다')], 0, T('Dealers do not coach players.', '딜러는 손님을 코치하지 않는다.')),
    Q(T('Fold Q-7-3 “because it felt weak”?', '“약해 보여서” Q-7-3을 폴드?'), [T('A mistake: Q-7-3 beats Q-6-4, so play', '실수: Q-7-3은 Q-6-4보다 높으니 플레이'), T('Fine either way; it is a coin flip', '어느 쪽이든 괜찮다, 반반이다'), T('Correct if you feel it', '느낌이 그러면 맞다'), T('Correct: under Q-6-4, so fold', '맞다: Q-6-4 미만이니 폴드')], 0, T('Feelings are not part of the strategy.', '느낌은 전략이 아니다.')),
  ],
};

export const TCP_PAIRPLUS: Lesson = {
  id: 'tcp_pairplus', module: 'cards', title: T('Pair Plus: One Number on the Sign', '페어 플러스: 표지판의 숫자 하나'),
  explain: [
    T('Pair Plus pays on your own three cards, whatever the dealer has: pair 1, flush, straight 6, trips 30, straight flush 40. Most of the difference between tables is the flush.', '페어 플러스는 딜러와 상관없이 내 세 장에 지급한다: 페어 1, 플러시, 스트레이트 6, 트리플 30, 스트레이트 플러시 40. 테이블마다 다른 건 대개 플러시다.'),
    T('Flush 4 to 1 (1-4-6-30-40): house edge 2.32%. Flush 3 to 1 (1-3-6-30-40): 7.28%. Paradise pays 3.', '플러시 4 대 1(1-4-6-30-40): 엣지 2.32%. 플러시 3 대 1(1-3-6-30-40): 7.28%. 파라다이스는 3.'),
  ],
  bank: [
    Q(T('Pair Plus with the flush at 3 to 1?', '플러시 3 대 1 페어 플러스의 엣지는?'), [T('7.28%', '7.28%'), T('2.32%', '2.32%'), T('3.37%', '3.37%'), T('0%', '0%')], 0, T('Computed over all 22,100 hands.', '22,100가지 손 전부로 계산.')),
    Q(T('Pair Plus with the flush at 4 to 1?', '플러시 4 대 1이면?'), [T('2.32%', '2.32%'), T('7.28%', '7.28%'), T('1.41%', '1.41%'), T('5.26%', '5.26%')], 0, T('One number, five points.', '숫자 하나에 5%포인트.')),
    Q(T('Does Pair Plus depend on the dealer’s hand?', '페어 플러스는 딜러 패와 관련 있나?'), [T('No', '없다'), T('Yes', '있다')], 0, T('It pays on your three cards only.', '내 세 장에만 지급한다.')),
    Q(T('$10 Pair Plus, you hold a pair. Pay:', '$10 페어 플러스, 페어. 지급액은?'), [T('$10', '$10'), T('$30', '$30'), T('$60', '$60'), T('$5', '$5')], 0, T('Pair pays 1 to 1.', '페어는 1 대 1.')),
    Q(T('$10 Pair Plus, three of a kind. Pay:', '$10 페어 플러스, 트리플. 지급액은?'), [T('$300', '$300'), T('$400', '$400'), T('$60', '$60'), T('$40', '$40')], 0, T('Trips pay 30 to 1.', '트리플은 30 대 1.')),
    Q(T('Which line of the sign do you read first?', '표지판에서 먼저 읽을 줄은?'), [T('Flush', '플러시'), T('Pair', '페어'), T('Straight flush', '스트레이트 플러시'), T('The minimum', '최소 베팅')], 0, T('It is where tables differ.', '테이블마다 다른 곳이 거기다.')),
    Q(T('Best choice at a 1-3-6-30-40 table?', '1-3-6-30-40 테이블에서 가장 좋은 선택은?'), [T('Ante and Play only', '앤티와 플레이만'), T('Pair Plus only', '페어 플러스만'), T('Double the Pair Plus', '페어 플러스 두 배'), T('Pair Plus and fold every hand', '페어 플러스 걸고 매 판 폴드')], 0, T('2.01% of action beats 7.28%.', '전체 2.01%가 7.28%보다 낫다.')),
    Q(T('Pair Plus on $5 for 60 hands an hour at 7.28% costs about…', '$5 페어 플러스, 시간당 60판, 7.28%면 시간당 약…'), [T('$21.84', '$21.84'), T('$2.18', '$2.18'), T('$7.28', '$7.28'), T('$43.68', '$43.68')], 0, T('5 × 60 × 0.0728.', '5 × 60 × 0.0728.')),
    Q(T('A flush at 4 instead of 3 changes the edge by about…', '플러시가 3에서 4로 바뀌면 엣지는 약…'), [T('5 percentage points', '5%포인트'), T('0.1 points', '0.1%포인트'), T('50 points', '50%포인트'), T('About 0.1 percentage points', '약 0.1%p')], 0, T('7.28% → 2.32%.', '7.28% → 2.32%.')),
    Q(T('Is Pair Plus a “bad” bet on every table?', '페어 플러스는 어느 테이블에서나 “나쁜” 베팅인가?'), [T('No: the pay table decides', '아니다: 배당표가 정한다'), T('Yes, always', '그렇다, 늘'), T('It has no edge', '엣지가 없다'), T('Yes, it is always worse than the ante', '그렇다, 언제나 앤티보다 나쁘다')], 0, T('At 1-4-6-30-40 it is close to the main game.', '1-4-6-30-40이면 본 게임과 비슷하다.')),
  ],
  generate: r => {
    const b = pick(r, [5, 10, 15, 20, 25]);
    const h = pick(r, [{ en: 'a pair', ko: '페어', m: 1 }, { en: 'a flush (3-to-1 table)', ko: '플러시 (3 대 1 테이블)', m: 3 }, { en: 'a flush (4-to-1 table)', ko: '플러시 (4 대 1 테이블)', m: 4 }, { en: 'a straight', ko: '스트레이트', m: 6 }, { en: 'three of a kind', ko: '트리플', m: 30 }, { en: 'a straight flush', ko: '스트레이트 플러시', m: 40 }]);
    return Q(T(`${$(b)} Pair Plus, ${h.en}. Pay:`, `${$(b)} 페어 플러스, ${h.ko}. 지급액은?`), money4(b * h.m, [b, b * 3, b * 4, b * 6, b * 30, b * 40]), 0, T(`${h.m} to 1: ${$(b * h.m)}.`, `${h.m} 대 1: ${$(b * h.m)}.`));
  },
};

export const UTH_BASICS: Lesson = {
  id: 'uth_basics', module: 'cards', title: T('Ultimate Texas Hold’em', '얼티밋 텍사스 홀덤'),
  explain: [
    T('Ante and Blind are equal. You make one Play bet: 3x or 4x before the flop, 2x after the flop, 1x after the river, or fold. The dealer needs a pair to open; if not, the Ante pushes. The Blind pays only on a straight or better (500, 50, 10, 3, 3:2, 1); smaller wins push it.', '앤티와 블라인드는 같다. 플레이 베팅은 한 번: 플랍 전 3~4배, 플랍 후 2배, 리버 후 1배, 아니면 폴드. 딜러는 페어가 있어야 오픈, 아니면 앤티 푸시. 블라인드는 스트레이트 이상에서만 표대로(500, 50, 10, 3, 3:2, 1), 작은 승리면 푸시.'),
    T('There is no bluffing and no pot. The money is in the early 4x raise, so raise with more hands than poker players like: any ace, any pair of threes or better. Perfect play: about 2.19% of the Ante.', '블러핑도 팟도 없다. 돈은 일찍 하는 4배 레이즈에 있으니, 포커 선수가 내키는 것보다 많은 손으로 레이즈한다: 에이스 전부, 3 이상 페어 전부. 완벽한 전략: 앤티의 약 2.19%.'),
  ],
  bank: [
    Q(T('A-3 offsuit before the flop?', '플랍 전 A-3 오프수트는?'), [T('Raise 4x', '4배 레이즈'), T('Check', '체크'), T('Fold', '폴드'), T('Raise 3x', '3배 레이즈')], 0, T('Any ace raises 4x.', '에이스는 전부 4배.')),
    Q(T('Pocket 2s before the flop?', '플랍 전 2 페어는?'), [T('Check', '체크'), T('Raise 4x', '4배 레이즈'), T('Fold', '폴드'), T('Raise 3x', '3배 레이즈')], 0, T('Deuces are the one pair you check.', '2 페어만 체크한다.')),
    Q(T('Dealer has no pair. Your Ante…', '딜러가 페어가 없다. 내 앤티는?'), [T('Pushes', '푸시'), T('Wins', '승리'), T('Loses', '패배'), T('Pays 3:2', '3:2')], 0, T('Play and Blind still play.', '플레이와 블라인드는 그대로.')),
    Q(T('You win with two pair. The Blind…', '투 페어로 이겼다. 블라인드는?'), [T('Pushes', '푸시'), T('Pays 3 to 1', '3 대 1'), T('Pays even money', '1 대 1'), T('Loses', '패배')], 0, T('Straight or better to be paid.', '스트레이트 이상이어야 받는다.')),
    Q(T('$10 Blind, you win with a flush. Blind pays:', '$10 블라인드, 플러시로 승리. 블라인드 지급은?'), [T('$15', '$15'), T('$10', '$10'), T('$30', '$30'), T('$0', '$0')], 0, T('Flush pays 3 to 2 on the Blind.', '플러시는 블라인드 3 대 2.')),
    Q(T('Why “trap” the dealer with kings?', '킹 페어로 딜러를 “함정에 빠뜨리면”?'), [T('It costs money: the dealer cannot fold, so raise 4x now', '돈만 잃는다: 딜러는 폴드하지 않으니 지금 4배'), T('It is required on a pair', '페어면 의무다'), T('It wins more because the dealer will bet into you', '딜러가 베팅해 오니 더 많이 딴다'), T('It lowers the edge to zero', '엣지가 0이 된다')], 0, T('Checking kings turns a 4x win into a 1x win.', '킹을 체크하면 4배 승리가 1배가 된다.')),
    Q(T('Fold after the river costs…', '리버 후 폴드하면 잃는 것은?'), [T('Ante and Blind', '앤티와 블라인드'), T('Only the Ante', '앤티만'), T('Nothing', '없다'), T('Ante, Blind and Play', '앤티, 블라인드, 플레이')], 0, T('Both forced bets.', '의무 베팅 둘 다.')),
    Q(T('House edge with perfect strategy?', '완벽한 전략의 엣지는?'), [T('About 2.19% of the Ante', '앤티의 약 2.19%'), T('Zero, because it is poker', '0, 포커니까'), T('About 7%', '약 7%'), T('About 0.5%, like good blackjack', '좋은 블랙잭처럼 약 0.5%')], 0, T('As quoted by casino game guides.', '카지노 게임 안내에 나오는 값.')),
    Q(T('After the flop you hold a pair using one of your cards. Strategy?', '플랍 후 내 카드가 들어간 페어. 전략은?'), [T('Bet 2x', '2배 베팅'), T('Check', '체크'), T('Fold', '폴드'), T('Bet 4x', '4배 베팅')], 0, T('Hidden pairs bet 2x on the flop (not pocket 2s).', '숨은 페어는 플랍에서 2배(포켓 2 제외).')),
    Q(T('Who are you playing against?', '누구와 겨루나?'), [T('Only the dealer’s two cards', '딜러의 두 장뿐'), T('Everyone at the table', '테이블 전원'), T('The pot', '팟'), T('The player to your left', '왼쪽 손님')], 0, T('Other players’ hands do not matter.', '다른 손님의 패는 상관없다.')),
  ],
  generate: r => {
    const a = pick(r, [10, 15, 20, 25]);
    const h = pick(r, [{ en: 'royal flush', ko: '로열 플러시', m: 500 }, { en: 'straight flush', ko: '스트레이트 플러시', m: 50 }, { en: 'four of a kind', ko: '포카드', m: 10 }, { en: 'full house', ko: '풀하우스', m: 3 }, { en: 'flush', ko: '플러시', m: 1.5 }, { en: 'straight', ko: '스트레이트', m: 1 }, { en: 'three of a kind', ko: '트리플', m: 0 }]);
    return Q(T(`${$(a)} Blind. You beat the dealer with a ${h.en}. The Blind pays:`, `블라인드 ${$(a)}. ${h.ko}로 딜러를 이겼다. 블라인드 지급은?`), money4(a * h.m || 0.0001, [a, a * 3, a * 1.5, a * 10]).map(t => (t.en === '$0.00' ? T('$0 (push)', '$0 (푸시)') : t)), 0,
      T(h.m ? `Blind table: ${h.m === 1.5 ? '3 to 2' : h.m + ' to 1'}.` : 'Less than a straight: the Blind pushes.', h.m ? `블라인드 표: ${h.m === 1.5 ? '3 대 2' : h.m + ' 대 1'}.` : '스트레이트 미만: 블라인드 푸시.'));
  },
};

export const PAIGOW_BASICS: Lesson = {
  id: 'paigow_basics', module: 'cards', title: T('Pai Gow Poker', '파이고우 포커'),
  explain: [
    T('Fifty-two cards and a joker. Seven cards set into a five-card hand and a two-card hand; the five must beat the two or it is a foul. The joker is an ace, or fills a straight or flush. A-2-3-4-5 is the second-highest straight in many Nevada games.', '52장과 조커. 일곱 장을 다섯 장 손과 두 장 손으로 나눈다. 다섯 장이 두 장보다 높아야 하고 아니면 파울. 조커는 에이스이거나 스트레이트·플러시를 채운다. 네바다의 많은 게임에서 A-2-3-4-5는 두 번째로 높은 스트레이트.'),
    T('Win both hands: even money minus 5%. Lose both: lose. One each: push. Exact ties (copies) go to the banker. About four hands in ten push; the edge is about 2.5–2.8% per hand, but at about 30 slow hands an hour it is one of the cheapest hours in a casino. The dealer always sets the posted house way.', '두 손 다 이기면 1배에서 5%를 뗀다. 둘 다 지면 패. 하나씩이면 푸시. 똑같은 손(카피)은 뱅커. 열 판에 네 판쯤 푸시. 엣지는 판당 약 2.5~2.8%지만 시간당 약 30판으로 느려서 카지노에서 가장 싼 한 시간 중 하나. 딜러는 언제나 게시된 하우스 웨이로 세팅한다.'),
  ],
  bank: [
    Q(T('Win both hands on $100. You get…', '$100로 두 손 다 이겼다. 받는 돈은?'), [T('$95', '$95'), T('$100', '$100'), T('$105', '$105'), T('$90', '$90')], 0, T('Even money minus 5% commission.', '1배에서 5% 수수료.')),
    Q(T('Win the five-card hand, lose the two-card hand…', '다섯 장은 이기고 두 장은 졌다…'), [T('Push', '푸시'), T('Win', '승리'), T('Lose', '패배'), T('Half win', '절반 승리')], 0, T('One each is a push.', '하나씩이면 푸시.')),
    Q(T('Your two-card hand ties the banker exactly…', '두 장 손이 뱅커와 정확히 같다…'), [T('That hand goes to the banker', '그 손은 뱅커가 이긴다'), T('Redeal the hand', '다시 돌린다'), T('You win it', '내가 이긴다'), T('Push; equal hands split', '푸시, 같으면 나눈다')], 0, T('Copies go to the banker.', '카피는 뱅커.')),
    Q(T('Joker with K-Q-J-10 of mixed suits…', '무늬 섞인 K-Q-J-10과 조커…'), [T('Ace-high straight', '에이스 하이 스트레이트'), T('Pair of aces', '에이스 페어'), T('King high', '킹 하이'), T('Five of a kind', '파이브 카드')], 0, T('The joker fills the straight.', '조커가 스트레이트를 채운다.')),
    Q(T('Joker with a pair of 9s and nothing else…', '9 페어와 조커, 나머지는 없음…'), [T('Pair of 9s with an ace', '9 페어에 에이스'), T('Nothing: the joker is dead', '아무것도, 조커는 무효'), T('Two pair', '투 페어'), T('Three 9s: the joker is wild', '9 세 장: 조커는 와일드')], 0, T('The joker is only an ace here.', '여기선 조커가 에이스일 뿐.')),
    Q(T('Two-card hand pair of jacks, five-card hand ace high. That is…', '두 장 손 잭 페어, 다섯 장 손 에이스 하이. 이건?'), [T('A foul', '파울'), T('Fine', '괜찮다'), T('A push', '푸시'), T('A copy', '카피')], 0, T('The five-card hand must be higher.', '다섯 장 손이 더 높아야 한다.')),
    Q(T('House way for a full house (three 4s and two 5s)?', '풀하우스(4 세 장, 5 두 장)의 하우스 웨이는?'), [T('Split: three 4s behind, pair of 5s in front', '나눈다: 4 트리플은 뒤, 5 페어는 앞'), T('Keep it together, two low cards in front', '그대로 두고 낮은 두 장을 앞에'), T('Play the 5s behind', '5를 뒤에'), T('Fold', '폴드')], 0, T('A pair in front wins a lot of pushes back.', '앞의 페어가 푸시를 승리로 많이 바꾼다.')),
    Q(T('About how many hands push?', '푸시는 대략 몇 판?'), [T('About 4 in 10', '약 열 판에 네 판'), T('About 1 in 100', '약 백 판에 한 판'), T('Almost all', '거의 전부'), T('None', '없다')], 0, T('That is why the hour is cheap.', '그래서 한 시간이 싸다.')),
    Q(T('May you ask the dealer to set your hand?', '딜러에게 세팅을 부탁해도 되나?'), [T('Yes, the house way', '된다. 하우스 웨이로'), T('No, never', '절대 안 된다'), T('Only for $1,000 bets', '$1,000 베팅만'), T('Only at night', '밤에만')], 0, T('A common courtesy at the table.', '테이블의 흔한 배려.')),
    Q(T('Edge per hand, house way vs house way?', '하우스 웨이끼리 판당 엣지는?'), [T('About 2.7%', '약 2.7%'), T('About 0.4%', '약 0.4%'), T('About 11%', '약 11%'), T('Zero', '0')], 0, T('Our simulation: 2.78% with 41% pushes.', '우리 시뮬레이션: 2.78%, 푸시 41%.')),
  ],
  generate: r => {
    const b = pick(r, [25, 40, 50, 75, 100, 150, 200]);
    return Q(T(`$${b} bet wins both hands. After the 5% commission you are paid:`, `$${b} 베팅이 두 손 다 이겼다. 수수료 5%를 떼고 받는 돈은?`), money4(b * 0.95, [b, b * 1.05, b * 0.9, b * 0.5]), 0, T(`${$(b)} − 5% = ${$(b * 0.95)}.`, `${$(b)} − 5% = ${$(b * 0.95)}.`));
  },
};

export const POKER_RAKE: Lesson = {
  id: 'poker_rake', module: 'cards', title: T('The Poker Room and the Rake', '포커룸과 레이크'),
  explain: [
    T('In a poker room the players play each other. The house takes a rake, a small percentage of each pot with a cap (Belle Riviera: 10% up to $5, nothing if there is no flop), and does not care who wins.', '포커룸에선 손님끼리 친다. 하우스는 레이크, 즉 팟마다 상한이 있는 작은 비율(벨 리비에라: 10%, 최대 5달러, 플랍이 없으면 없음)을 떼고, 누가 이기든 상관하지 않는다.'),
    T('Skill matters here as it cannot at house-banked games, but the rake is paid by everyone. A busy $1/$2 table pays the house roughly $100–150 an hour.', '하우스와 겨루는 게임과 달리 실력이 통하지만, 레이크는 모두가 낸다. 바쁜 $1/$2 테이블은 하우스에 시간당 대략 100~150달러를 낸다.'),
  ],
  bank: [
    Q(T('$30 pot that saw a flop, 10% to $5. Rake?', '플랍까지 간 $30 팟, 10% 최대 $5. 레이크는?'), [T('$3', '$3'), T('$5', '$5'), T('$0', '$0'), T('$30', '$30')], 0, T('10% of 30.', '30의 10%.')),
    Q(T('$120 pot, 10% to $5. Rake?', '$120 팟, 10% 최대 $5. 레이크는?'), [T('$5', '$5'), T('$12', '$12'), T('$10', '$10'), T('$0', '$0')], 0, T('Capped at $5.', '최대 $5.')),
    Q(T('Everyone folds before the flop. Rake?', '플랍 전에 모두 폴드. 레이크는?'), [T('None: no flop, no drop', '없다: 플랍이 없으면 안 뗀다'), T('$5', '$5'), T('10%', '10%'), T('The usual 10%, up to $5', '평소처럼 10%, 최대 $5')], 0, T('A common rule.', '흔한 규칙.')),
    Q(T('Who does the house root for in a poker room?', '포커룸에서 하우스는 누구 편인가?'), [T('Nobody: it earns the rake either way', '아무도: 어차피 레이크를 번다'), T('The best player', '가장 잘 치는 사람'), T('The tourist', '관광객'), T('The weakest players, who lose the most', '가장 많이 잃는 약한 손님')], 0, T('That is the difference from table games.', '테이블 게임과의 차이.')),
    Q(T('Where does skill matter most?', '실력이 가장 중요한 곳은?'), [T('The poker room', '포커룸'), T('Roulette', '룰렛'), T('Keno', '키노'), T('Blackjack with the coach turned off', '코치를 끈 블랙잭')], 0, T('You play people, not a fixed edge.', '고정 엣지가 아니라 사람을 상대한다.')),
    Q(T('Who usually believes he is the best player?', '자기가 최고라고 믿는 사람은 대개?'), [T('Almost never the actual best player', '거의 언제나 진짜 최고가 아니다'), T('Always right', '늘 맞다'), T('The dealer', '딜러'), T('Usually the player who says so', '보통 그렇게 말하는 사람')], 0, T('Grace’s rule.', '그레이스의 규칙.')),
    Q(T('A good toke after winning a pot?', '팟을 이긴 뒤 적당한 팁은?'), [T('A dollar or so, to the dealer', '딜러에게 1달러 정도'), T('Half the pot', '팟의 절반'), T('Nothing ever', '절대 안 준다'), T('Ten percent of the pot, to the dealer', '팟의 10%, 딜러에게')], 0, T('Customary in US poker rooms.', '미국 포커룸의 관례.')),
    Q(T('“I put you on air,” said out loud…', '“블러프인 거 알아”를 소리 내 말하면?'), [T('Gives away information', '정보를 흘린다'), T('Is required', '의무다'), T('Wins the pot', '팟을 이긴다'), T('Shows you are an experienced player', '경험 많은 손님이라는 걸 보여 준다')], 0, T('Lottie’s set of sevens thanks him.', '로티의 7 셋이 고마워한다.')),
    Q(T('Rake 10% to $5 on 30 hands an hour, $4 a hand average. House earns about…', '시간당 30판, 판당 평균 $4 레이크. 하우스 수입은 약…'), [T('$120 an hour', '시간당 $120'), T('$4 an hour', '시간당 $4'), T('$1,200 an hour', '시간당 $1,200'), T('$30 an hour', '시간당 $30')], 0, T('30 × 4.', '30 × 4.')),
    Q(T('Grace’s stop rule for Lottie?', '그레이스가 로티에게 준 멈춤 규칙은?'), [T('Down half: get up and buy coffee', '절반 잃으면 일어나서 커피 사기'), T('Never stop', '멈추지 않기'), T('Buy in once more', '한 번 더 바이인'), T('Double up first, then go home', '먼저 두 배로 만들고 집에 간다')], 0, T('A stop decided before sitting.', '앉기 전에 정한 멈춤.')),
  ],
};

export const SATELLITE: Lesson = {
  id: 'satellite', module: 'cards', title: T('Tournaments and Satellites', '토너먼트와 새틀라이트'),
  explain: [
    T('In a tournament everyone pays the same buy-in and starts with the same chips; you can lose your buy-in and nothing more. Part of the buy-in is the house fee (here $10 of $65).', '토너먼트에선 모두 같은 바이인을 내고 같은 칩으로 시작한다. 잃을 수 있는 건 바이인뿐이다. 바이인 일부는 하우스 수수료(여기선 65달러 중 10달러).'),
    T('A satellite is a small tournament whose prize is a seat in a bigger one: ten $55 buy-ins make one $550 seat. Second place pays nothing. Decide your budget before you sit; re-entry is how a $65 evening becomes a $260 evening.', '새틀라이트는 상금이 더 큰 대회 자리인 작은 토너먼트다. 55달러 바이인 열 개가 550달러 자리 하나. 2등은 0달러. 앉기 전에 예산을 정하자. 재참가는 65달러 저녁을 260달러 저녁으로 만드는 방법이다.'),
  ],
  bank: [
    Q(T('$55 + $10 buy-in. The house keeps…', '$55 + $10 바이인. 하우스 몫은?'), [T('$10', '$10'), T('$55', '$55'), T('$65', '$65'), T('$0', '$0')], 0, T('The $55 goes to the prize.', '55달러는 상금으로.')),
    Q(T('Ten players, one $550 seat. Second place wins…', '열 명, $550 자리 하나. 2등 상금은?'), [T('Nothing', '없다'), T('$275', '$275'), T('$55', '$55'), T('Half the seat, $275', '자리의 절반, $275')], 0, T('Winner takes the seat.', '1등만 자리를 받는다.')),
    Q(T('Most you can lose in one entry?', '한 번 참가로 잃을 수 있는 최대 금액은?'), [T('The buy-in', '바이인'), T('Unlimited', '무제한'), T('Twice the buy-in', '바이인의 두 배'), T('The prize', '상금')], 0, T('That is the appeal for budgets.', '예산 짜기 좋은 이유.')),
    Q(T('Priya’s 10% chance assumed…', '프리야의 10%는 무엇을 가정했나?'), [T('Everyone equally skilled', '모두 실력이 같다'), T('Everyone bluffing', '모두 블러핑한다'), T('Lottie is the best', '로티가 최고다'), T('Lottie is better than the field', '로티가 다른 사람들보다 낫다')], 0, T('Ten equal players, one winner.', '같은 실력 열 명, 승자 하나.')),
    Q(T('Bust out, then re-enter three times at $65. The evening cost…', '탈락 후 $65로 세 번 재참가. 저녁 비용은?'), [T('$260', '$260'), T('$65', '$65'), T('$195', '$195'), T('$130', '$130')], 0, T('4 × 65.', '4 × 65.')),
    Q(T('Best time to set a tournament budget?', '토너먼트 예산을 정하기 좋은 때는?'), [T('Before sitting down', '앉기 전'), T('After busting', '탈락 후'), T('At the final table', '파이널 테이블에서'), T('Never', '정하지 않는다')], 0, T('Decide when you are calm.', '차분할 때 정한다.')),
    Q(T('What does a satellite winner receive?', '새틀라이트 우승자가 받는 것은?'), [T('An entry into a bigger tournament', '더 큰 대회 참가권'), T('A car', '자동차'), T('The house fee', '하우스 수수료'), T('The whole prize pool in cash', '상금 전액 현금')], 0, T('Sometimes with leftover cash.', '남는 돈을 함께 주기도 한다.')),
    Q(T('Nina’s advice: half of them will shove every hand after the first break. So…', '니나의 조언: 첫 휴식 뒤 절반은 매 판 올인한다. 그러니…'), [T('Wait for good hands and let them come to you', '좋은 패를 기다려 그들이 오게 한다'), T('Shove every hand too', '나도 매 판 올인'), T('Shove too, before they get lucky', '그들이 운을 타기 전에 같이 올인'), T('Call every shove, since most of them are bluffing', '대부분 블러핑이니 올인마다 콜')], 0, T('Patience against reckless players.', '무모한 상대엔 인내.')),
    Q(T('The house fee in a $65 satellite is what share of the buy-in?', '$65 새틀라이트의 수수료 비율은?'), [T('About 15%', '약 15%'), T('About 1%', '약 1%'), T('About 50%', '약 50%'), T('0%', '0%')], 0, T('10 / 65 ≈ 15%.', '10 / 65 ≈ 15%.')),
    Q(T('A good loss looks like…', '좋은 패배란?'), [T('Standing up at the budget, shaking hands', '예산에서 일어나 악수하기'), T('Asking for credit', '외상을 청하기'), T('Re-entering until you win', '이길 때까지 재참가'), T('Buying back in until you finally win', '이길 때까지 다시 바이인')], 0, T('Grace watches a lot of people lose.', '그레이스는 지는 사람을 많이 본다.')),
  ],
};

export const PART4_LESSONS: Lesson[] = [POOL_CSM, S21_BASICS, FREEBET_BASICS, TCP_BASICS, TCP_PAIRPLUS, UTH_BASICS, PAIGOW_BASICS, POKER_RAKE, SATELLITE];
