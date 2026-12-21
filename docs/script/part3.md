# Part 3

원문(영어)과 한국어를 나란히 둔다. 게임 데이터는 `src/story/`. `npm run script:md`로 다시 만든다.

## Chapter 19 — The Big Top / 빅 톱

레슨: bigtop_value · 미션: 표지판을 읽고 빅 톱에서 가장 좋은 베팅 찾기.

*[bg: big_top_exterior]*

- _North end of the Strip. A casino shaped like a circus tent, painted pink and white, with a clown on the sign who has been waving at traffic since before Lottie was born._
  _스트립 북쪽 끝. 서커스 천막 모양의 카지노, 분홍과 흰색 줄무늬, 로티가 태어나기 전부터 차들을 향해 손을 흔들어 온 광대 간판._
- **Priya** _(smile)_: Field trip rules from Nina: we each get two hundred dollars, we play everything, and we write down the price of every game.
  **프리야**: 니나의 현장 학습 규칙: 각자 200달러, 전부 쳐 보고, 게임마다 가격을 적는다.
- **Lottie** _(excited)_: The price of a game. Last month I would have said games were free and money just… left.
  **로티**: 게임의 가격. 지난달의 나라면 게임은 공짜고 돈이 그냥… 사라지는 거라고 했을 거야.

*[bg: big_top_floor]*

- _Inside: a carousel bar that actually turns, trapeze artists over the slot floor, and a long row of tables under a striped ceiling._
  _안에는 진짜로 도는 회전목마 바, 슬롯 위를 나는 공중그네 곡예사, 줄무늬 천장 아래 길게 늘어선 테이블들._

*[bg: big_top_party_pit]*

- **Teddy Brooks** _(smile)_: Welcome to the party pit! Teddy Brooks. Otis trained me, two years ago, in that same basement. He said you clap your hands like you mean it now.
  **테디 브룩스**: 파티 피트에 온 걸 환영해! 테디 브룩스야. 2년 전에 그 지하실에서 오티스한테 배웠지. 네가 이제 손뼉을 진심으로 친다더라.

*[cg: CG-023]*

- **Teddy Brooks** _(laughing)_: Music, dancers on the platforms, fifteen-dollar blackjack. Everybody loves this pit.
  **테디 브룩스**: 음악, 단상 위의 댄서들, 15달러 블랙잭. 다들 이 피트를 좋아해.

*[bg: big_top_party_pit]*

> 표지판: PARTY PIT BLACKJACK / $15 – $500 / BLACKJACK PAYS 6 TO 5 / DEALER HITS SOFT 17
- **Lottie** _(neutral)_: Six to five. Dealer hits soft seventeen.
  **로티**: 6 대 5. 딜러는 소프트 17에서 히트.
- **Priya** _(serious)_: That’s about two percent. Four times the Silver Lantern’s game. The dancers are very good, but they are not free.
  **프리야**: 그거 약 2퍼센트야. 실버 랜턴 게임의 네 배. 댄서들은 정말 잘하지만, 공짜는 아니야.
  > **Nina’s note** 6:5 with dealer hitting soft 17 has a house edge of about 2%, against about 0.4–0.6% for 3:2 games. On a $15 bet that is roughly 30 cents a hand instead of 8.
  > **니나의 주석** 6:5에 딜러 소프트 17 히트는 하우스 엣지가 약 2%다. 3:2 게임은 약 0.4~0.6%. 15달러 베팅이면 한 판에 8센트가 아니라 약 30센트.
- **Teddy Brooks** _(neutral)_: Hey, I don’t write the rules. I just deal them and smile. And the tips are great here, because people are happy.
  **테디 브룩스**: 야, 규칙은 내가 만든 게 아니야. 난 딜하고 웃을 뿐이야. 그리고 여긴 팁이 좋아. 다들 기분이 좋거든.
- _Across the aisle, a roulette wheel with three green pockets. Lottie stops walking._
  _통로 건너편, 초록 칸이 세 개인 룰렛. 로티가 걸음을 멈춘다._
> 표지판: ROULETTE / 0 · 00 · 000 / $10 MIN INSIDE · $10 MIN OUTSIDE
- **Lottie** _(troubled)_: Hello, old friend. You took four thousand dollars from me on my birthday.
  **로티**: 안녕, 오랜 친구. 내 생일에 4천 달러를 가져갔지.
- **Priya** _(smile)_: Seven point six nine percent. And next to it, the Big Six wheel, which starts at eleven.
  **프리야**: 7.69퍼센트. 그리고 그 옆의 빅 식스는 11퍼센트부터 시작해.
- **Teddy Brooks** _(smile)_: Okay, smart people. If you had to bet one dollar in this whole building, where would you put it?
  **테디 브룩스**: 좋아, 똑똑이들. 이 건물 전체에서 1달러를 딱 한 번 건다면 어디에 걸래?
- **Lottie** _(determined)_: Give me a minute. And all the signs.
  **로티**: 1분만. 그리고 표지판 전부.

## Chapter 20 — Penny Slots / 페니 슬롯

레슨: slots_rng, slots_hold · 미션: 페니 슬롯 200번 돌리고, 베팅보다 적게 준 “당첨” 세기.

*[bg: big_top_slots]*

- _The slot floor at the Big Top never stops making noise. Bells, music, a voice shouting BIG WIN every ninety seconds from somewhere._
  _빅 톱의 슬롯 구역은 소리가 멈추지 않는다. 종소리, 음악, 그리고 어디선가 90초마다 외치는 “빅 윈!”_
- **Santiago Luna** _(neutral)_: Don’t mind me. Machine 4417 is jammed. Santiago Luna, slot tech, nineteen years. You’re the Silver Lantern girls? Nina said to show you the inside.
  **산티아고 루나**: 신경 쓰지 마. 4417번 기계가 걸렸어. 산티아고 루나, 슬롯 기술자, 19년 차. 실버 랜턴 아가씨들이지? 니나가 속을 보여 주라더라.

*[cg: CG-024]*

- _He opens the cabinet with two keys. Inside: a cash box, a ticket printer, and a small sealed board with a tamper sticker._
  _그가 열쇠 두 개로 기계를 연다. 안에는 현금함, 티켓 프린터, 그리고 봉인 스티커가 붙은 작은 기판._
- **Santiago Luna** _(serious)_: That’s the brain. A random number generator, running all the time, even when nobody’s playing. When you press spin, it takes whatever number it’s on. The reels are just a show.
  **산티아고 루나**: 저게 두뇌야. 난수 발생기. 아무도 안 칠 때도 계속 돌아. 스핀을 누르는 순간 그때의 숫자를 집어. 릴은 그냥 쇼야.
  > **Nina’s note** Each spin’s result is decided by the random number generator when you press the button. The machine is never “due”: past spins change nothing.
  > **니나의 주석** 각 스핀의 결과는 버튼을 누르는 순간 난수 발생기가 정한다. 기계는 “터질 때”가 되는 법이 없다. 지난 스핀은 아무것도 바꾸지 않는다.
- **Lottie** _(surprised)_: So when a man next to me says this machine is hot…
  **로티**: 그럼 옆에 앉은 아저씨가 이 기계 지금 뜨겁다고 하면…
- **Santiago Luna** _(smile)_: He’s telling you how he feels. The chip doesn’t have feelings. And the sticker means nobody changes it without the Gaming Control Board knowing.
  **산티아고 루나**: 그건 그 사람 기분이야. 칩은 기분이 없어. 그리고 이 스티커는 게이밍 컨트롤 보드 모르게 아무도 못 바꾼다는 뜻이고.

*[bg: big_top_slots]*

- **Priya** _(serious)_: Here’s the part nobody believes. Penny machines are the tightest slots in Nevada. In 2025 the state’s penny machines kept about nine cents of every dollar played. Quarters kept about seven and a half.
  **프리야**: 아무도 안 믿는 부분. 페니 슬롯이 네바다에서 가장 빡빡한 슬롯이야. 2025년에 주 전체 페니 기계는 건 돈 1달러당 약 9센트를 가져갔어. 쿼터 기계는 약 7.5센트.
  > **Nina’s note** Nevada Gaming Control Board, 2025: 1-cent slots won 9.09% of money played statewide; 25-cent slots about 7.6%. “Penny” describes the smallest unit, not the bet.
  > **니나의 주석** 네바다 게이밍 컨트롤 보드, 2025년: 1센트 슬롯은 주 전체에서 건 돈의 9.09%를, 25센트 슬롯은 약 7.6%를 가져갔다. “페니”는 가장 작은 단위일 뿐, 베팅 금액이 아니다.
- **Lottie** _(troubled)_: But it’s a penny. How much can I lose?
  **로티**: 그래도 1센트잖아. 얼마나 잃겠어?
- **Santiago Luna** _(laughing)_: Look at the bet button. Fifty lines, five credits a line. A penny machine, two dollars fifty a spin. Six hundred spins an hour.
  **산티아고 루나**: 베팅 버튼 봐. 50라인, 라인당 5크레딧. 페니 기계인데 한 번에 2달러 50센트. 한 시간에 600번.
- **Priya** _(neutral)_: Fifteen hundred dollars an hour through the machine. At nine percent, about a hundred and thirty-five dollars an hour. More than the party pit.
  **프리야**: 시간당 기계를 거쳐 가는 돈 1,500달러. 9퍼센트면 시간당 약 135달러. 파티 피트보다 비싸.
- _The machine next to them erupts: lights, music, coins raining on the screen. The display says WIN 1.60. The bet was 2.50._
  _옆 기계가 터진다. 불빛, 음악, 화면 위로 쏟아지는 동전. 화면에는 WIN 1.60. 베팅은 2.50이었다._
- **Santiago Luna** _(serious)_: That’s the one I hate. A loss that throws a party. The machine celebrates, your brain celebrates, and you’re ninety cents poorer.
  **산티아고 루나**: 내가 제일 싫어하는 거야. 잔치를 벌이는 손실. 기계가 축하하고, 네 뇌가 축하하고, 넌 90센트 가난해졌지.
  > **Nina’s note** A “loss disguised as a win” pays back less than the bet but plays win sounds. Researchers have found players often remember these as wins.
  > **니나의 주석** “승리로 위장한 손실”은 베팅보다 적게 돌려주면서 당첨 소리를 낸다. 연구에 따르면 사람들은 이것을 이긴 것으로 기억하는 경우가 많다.
- **Hassan Ali** _(smile)_: Ladies! Hassan Ali, slot host. Have you got a players card? Free play on your birthday, points on every spin, and tonight we have a drawing for a car.
  **하산 알리**: 아가씨들! 하산 알리, 슬롯 호스트예요. 플레이어스 카드 있으세요? 생일엔 프리 플레이, 스핀마다 포인트, 그리고 오늘 밤엔 자동차 추첨이 있어요.
- **Lottie** _(smile)_: I have one at the Silver Lantern. How much do the points give back?
  **로티**: 실버 랜턴 카드는 있어요. 포인트로 얼마나 돌려받아요?
- **Hassan Ali** _(laughing)_: You’re the first person this month who asked the right question. A fraction of a percent. Use the card, enjoy the free buffet, and never play more to earn points.
  **하산 알리**: 이번 달에 제대로 된 질문을 한 사람은 손님이 처음이에요. 1퍼센트도 안 돼요. 카드는 쓰시고, 공짜 뷔페는 즐기시고, 포인트 때문에 더 치지는 마세요.

## Chapter 21 — Nine-Six / 나인-식스

레슨: vp_paytables · 미션: 비디오 포커 기계 넷 중 배당표가 가장 좋은 것 고르기.

*[bg: desert_star_exterior]*

- _Fifteen minutes west of the Strip, past a dentist, a pet store and a Mexican bakery: the Desert Star. No volcano, no circus. A parking lot full of pickup trucks at 10 a.m._
  _스트립에서 서쪽으로 15분, 치과와 애견 용품점과 멕시코 빵집을 지나면 데저트 스타. 화산도 서커스도 없다. 오전 10시, 픽업트럭으로 가득 찬 주차장._

*[bg: desert_star_floor]*

- **Nina** _(smile)_: This is where Las Vegas gambles. Locals. People who live here and come back every week. They know every machine in the building.
  **니나**: 여기가 라스베이거스 사람들이 도박하는 곳이야. 현지인. 여기 살면서 매주 오는 사람들. 이 건물 기계를 하나하나 다 알아.
- **Nina** _(serious)_: And they know which ones are worth sitting at. I want you to meet the best video poker player I know.
  **니나**: 그리고 어느 기계에 앉을 가치가 있는지도 알지. 내가 아는 최고의 비디오 포커 선수를 소개해 줄게.

*[bg: desert_star_bar]*

- **Dave** _(neutral)_: Dave Kowalski. Retired, thirty years driving a cement truck. Sit down. Don’t touch anything until you’ve read the glass.
  **데이브**: 데이브 코왈스키. 은퇴했어. 30년 동안 레미콘 트럭을 몰았지. 앉아. 유리판을 읽기 전엔 아무것도 만지지 마.
- **Lottie** _(neutral)_: The glass?
  **로티**: 유리판이요?
> 표지판: JACKS OR BETTER / FULL HOUSE ......... 9 / FLUSH .............. 6 / (per coin)
- **Dave** _(serious)_: The pay table. Two numbers tell you almost everything. Full house and flush. Nine and six. That’s the good one: ninety-nine point five four percent with perfect play.
  **데이브**: 배당표. 숫자 두 개가 거의 전부를 말해 줘. 풀하우스와 플러시. 9와 6. 그게 좋은 거야. 완벽하게 치면 99.54퍼센트.
  > **Nina’s note** Jacks or Better is named by its full house and flush pays: 9/6 returns 99.54% with perfect play, 8/5 only 97.30%. Same game, same cards, different glass.
  > **니나의 주석** 잭스 오어 베터는 풀하우스와 플러시 배당으로 부른다. 9/6은 완벽한 플레이로 99.54%, 8/5는 97.30%뿐. 같은 게임, 같은 카드, 다른 유리판.
- **Dave** _(neutral)_: Walk to the Strip and you’ll find eight-five, or worse, in the same cabinet with the same music. Nobody tells you. You have to read it.
  **데이브**: 스트립에 가면 똑같은 기계, 똑같은 음악에 8/5나 그보다 나쁜 걸 찾게 될 거야. 아무도 말 안 해 줘. 직접 읽어야 해.
- **Priya** _(surprised)_: Wait. What’s that one at the end? Deuces Wild?
  **프리야**: 잠깐. 저 끝에 있는 건 뭐예요? 듀스 와일드?
> 표지판: DEUCES WILD / WILD ROYAL ......... 25 / FIVE OF A KIND ..... 15 / STRAIGHT FLUSH ...... 9 / FOUR OF A KIND ...... 5 / FULL HOUSE .......... 3 / FLUSH ............... 2
- **Dave** _(smile)_: Twenty-five, fifteen, nine, five, three, two. Full-pay Deuces. A hundred point seven six percent, if you play every hand perfectly.
  **데이브**: 25, 15, 9, 5, 3, 2. 풀페이 듀스. 모든 판을 완벽하게 치면 100.76퍼센트.
  > **Nina’s note** Full-pay Deuces Wild (25-15-9-5-3-2-2-1) returns 100.76% with perfect strategy. A small change, like four of a kind paying 4, drops it below 99%.
  > **니나의 주석** 풀페이 듀스 와일드(25-15-9-5-3-2-2-1)는 완벽한 전략으로 100.76%를 돌려준다. 포카드 배당이 4로 바뀌는 정도의 작은 차이로 99% 아래로 떨어진다.
- **Lottie** _(excited)_: More than a hundred? Then we win! Why is anyone playing anything else?
  **로티**: 100이 넘어? 그럼 우리가 이기는 거잖아! 왜 다들 다른 걸 해?
- **Dave** _(laughing)_: Because “if you play perfectly” is doing a lot of work in that sentence. Most people play deuces like it’s Jacks or Better. They hold a pair of kings and throw away a deuce.
  **데이브**: 그 문장에서 “완벽하게 치면”이 엄청 큰 일을 하고 있으니까. 대부분은 듀스를 잭스 오어 베터처럼 쳐. 킹 원 페어를 잡고 듀스를 버려.
- **Priya** _(serious)_: And the extra point seven six is over hundreds of thousands of hands. In one evening, the swings are much bigger than that.
  **프리야**: 그리고 그 0.76은 수십만 판에 걸친 얘기야. 하룻저녁 동안의 출렁임은 그보다 훨씬 커.
- **Dave** _(neutral)_: Exactly. I play it like a job. A budget, a stop time, a strategy card I’ve had since 1998. Most nights I still lose. Read the glass first. Then decide if you want to play at all.
  **데이브**: 맞아. 난 일처럼 쳐. 예산, 멈출 시간, 1998년부터 쓰는 전략 카드. 그래도 대부분의 밤엔 잃어. 유리판부터 읽어. 그다음에 칠지 말지 정해.

## Chapter 22 — Desert Star / 데저트 스타

레슨: vp_deuces · 미션: 풀페이 듀스 와일드 100판, 전략 손실 1% 미만으로.

*[bg: desert_star_bar · cg: CG-025]*

- _Dave puts a laminated card on the bar between them. The corners are soft from twenty-eight years of thumbs._
  _데이브가 코팅된 카드를 바 위에 놓는다. 28년 동안 엄지에 닳아 모서리가 부드럽다._

*[bg: desert_star_bar]*

- **Dave** _(serious)_: First rule of Deuces. Count your deuces before you look at anything else. Never throw one away. A deuce is the best card in the deck.
  **데이브**: 듀스 첫 번째 규칙. 다른 걸 보기 전에 2부터 세. 절대 버리지 마. 2가 이 덱에서 제일 좋은 카드야.
- **Dave** _(neutral)_: Second rule. A pair is not a hand. Three of a kind is the first thing that pays, and the deck is full of them.
  **데이브**: 두 번째 규칙. 원 페어는 패가 아니야. 처음 돈을 주는 게 트리플이고, 덱엔 그게 잔뜩 있어.
- **Lottie** _(troubled)_: So two kings and nothing else… I keep the kings.
  **로티**: 그럼 킹 두 장에 나머지는 아무것도 없으면… 킹을 잡아.
- **Dave** _(smile)_: Yes. Two kings and a deuce? Keep all three. That’s already trips. Two pairs and no deuce? Keep only one pair. People never believe that one.
  **데이브**: 그래. 킹 두 장에 2 하나? 셋 다 잡아. 이미 트리플이야. 투 페어에 2가 없으면? 페어 하나만 잡아. 그건 아무도 안 믿어.
  > **Nina’s note** In Deuces Wild, two pair pays nothing, so with no deuces you keep just one pair and draw three. The game handles this for you in the coach panel.
  > **니나의 주석** 듀스 와일드에서 투 페어는 아무것도 주지 않는다. 2가 없으면 페어 하나만 잡고 세 장을 바꾼다. 게임의 코치 창이 알려 준다.
- **Nina** _(smile)_: Dave, tell her why the Desert Star keeps a game it loses money on.
  **니나**: 데이브, 데저트 스타가 왜 손해 보는 게임을 놔두는지 얘기해 줘.
- **Dave** _(laughing)_: Because almost nobody plays it perfectly. The machine earns on mistakes. And because guys like me drink coffee, eat in the café, bring our wives on Saturday and play the slots on the way out.
  **데이브**: 거의 아무도 완벽하게 못 치니까. 기계는 실수로 돈을 벌어. 그리고 나 같은 사람들이 커피 마시고, 카페에서 밥 먹고, 토요일엔 아내를 데려오고, 나가는 길엔 슬롯을 치니까.
- **Nina** _(serious)_: Locals casinos live on loyalty. Good video poker, cheap food, cheap tables, mailers with free play. They can’t win with a volcano, so they win with value.
  **니나**: 현지인 카지노는 단골로 먹고살아. 좋은 비디오 포커, 싼 음식, 싼 테이블, 프리 플레이가 든 우편물. 화산으로 못 이기니까 가치로 이기는 거야.
- _Lottie plays. On her eleventh hand: a deuce, the king and queen of hearts, a seven, a four. She starts to hold the king and queen._
  _로티가 친다. 열한 번째 판: 2, 하트 킹과 퀸, 7, 4. 로티가 킹과 퀸을 잡으려 한다._
- **Dave** _(serious)_: Stop. What did I say about deuces?
  **데이브**: 멈춰. 2에 대해 내가 뭐라고 했지?
- **Lottie** _(determined)_: Never throw one away. Deuce, king, queen. Three to a royal.
  **로티**: 절대 버리지 않는다. 2, 킹, 퀸. 로열 세 장.
- **Priya** _(smile)_: I’m writing this down. “The machine pays for knowledge.” That’s a good line for my thesis.
  **프리야**: 이거 적을게. “기계는 지식에 돈을 낸다.” 내 논문에 좋은 문장이야.
- **Dave** _(neutral)_: And it charges for everything else. Budget’s gone, you stand up. Even on a machine that pays a hundred and one.
  **데이브**: 그리고 나머지 전부엔 돈을 받지. 예산이 끝나면 일어나. 101퍼센트 주는 기계라도.

## Chapter 23 — Bingo Night / 빙고의 밤

레슨: bingo_basics · 미션: 종이 카드로 빙고 한 세션, 불린 숫자를 빠짐없이 표시하기.

*[bg: lucky_burro_exterior]*

- _Boulder Highway, 12:40 p.m. The Lucky Burro: a sign with a donkey wearing a cowboy hat, a nine-ninety-nine prime rib, and a line already forming outside the bingo hall._
  _볼더 하이웨이, 오후 12시 40분. 러키 버로: 카우보이 모자를 쓴 당나귀 간판, 9달러 99센트 프라임 립, 그리고 벌써 빙고 홀 밖에 늘어선 줄._

*[bg: lucky_burro_bingo]*

- **Lucia Perez** _(smile)_: First timers? Lucia Perez, I call the one o’clock. Sessions start every odd hour. You buy a pack for the whole session, not one game.
  **루시아 페레스**: 처음 오셨어요? 루시아 페레스, 1시 세션 콜러예요. 세션은 홀수 시마다 시작해요. 한 게임이 아니라 세션 전체용 팩을 사는 거예요.
> 표지판: 1 P.M. SESSION / PAPER PACK  $12  (6 ON) / 10 GAMES / COVERALL  $500 IN 52 NUMBERS / $150 CONSOLATION
- **Lucia Perez** _(neutral)_: Twelve dollars: six cards for every game, ten games. Paper and a dauber, or rent a handheld that marks everything for you.
  **루시아 페레스**: 12달러: 게임마다 카드 여섯 장, 열 게임. 종이와 도버로 하거나, 전부 자동으로 표시해 주는 핸드헬드를 빌리면 돼요.
- **Lottie** _(excited)_: Paper. I want the full experience. And a purple dauber.
  **로티**: 종이요. 제대로 해 보고 싶어요. 그리고 보라색 도버.
- **Lucia Perez** _(laughing)_: Six cards is a lot when I get going. Don’t be a hero. Daub, don’t think.
  **루시아 페레스**: 내가 속도를 내면 여섯 장은 많아요. 영웅 되려고 하지 마요. 생각 말고 찍어요.
- **Priya** _(serious)_: Lucia, quick question. The prizes are the same whether there are forty people or two hundred?
  **프리야**: 루시아, 질문 하나만. 사람이 마흔 명이든 이백 명이든 상금은 똑같아요?
- **Lucia Perez** _(smile)_: Posted prizes, honey. Same every session.
  **루시아 페레스**: 공지된 상금이에요. 세션마다 똑같아요.
- **Priya** _(surprised)_: Then on a slow Tuesday afternoon, this room might pay out more than it takes in. And on Saturday night with two hundred people, it keeps about three dollars of every four.
  **프리야**: 그럼 한산한 화요일 오후엔 이 방이 받는 돈보다 더 많이 내줄 수도 있겠네요. 그리고 토요일 밤에 이백 명이면 4달러 중 약 3달러를 가져가고.
  > **Nina’s note** With fixed prizes, each card’s chance depends on how many cards are in the room. In this game’s session, about 40 players get back more than they pay; about 200 players get back roughly a quarter.
  > **니나의 주석** 상금이 고정이면 카드 한 장의 확률은 방에 있는 카드 수에 달려 있다. 이 게임의 세션에서는 약 40명이면 낸 돈보다 많이 돌려받고, 약 200명이면 4분의 1 정도만 돌려받는다.
- **Lucia Perez** _(laughing)_: You sound like my manager. Bingo isn’t where the Burro makes money. It’s where the regulars spend the afternoon. Then they eat, they play a little, they come back Thursday.
  **루시아 페레스**: 우리 매니저처럼 말하네요. 빙고는 버로가 돈 버는 데가 아니에요. 단골들이 오후를 보내는 곳이지. 그다음에 밥 먹고, 조금 치고, 목요일에 다시 와요.
- _The blower starts. Ping-pong balls dance in the clear dome. The room goes quiet in a way no casino floor ever does._
  _송풍기가 돌기 시작한다. 투명한 돔 안에서 탁구공들이 춤춘다. 카지노 플로어에선 절대 들을 수 없는 고요가 방을 채운다._
- **Lucia Perez** _(neutral)_: Under the B… seven. B-seven.
  **루시아 페레스**: B 아래… 7. B-7.
- **Lottie** _(determined)_: B-seven, B-seven… I have it twice!
  **로티**: B-7, B-7… 두 장에 있어!

*[cg: CG-026]*

- _Beside her, an eighty-year-old woman with eighteen cards and three daubers has already marked them all, and is unwrapping a sandwich._
  _옆자리, 카드 열여덟 장과 도버 세 개를 든 여든 살 할머니는 이미 전부 표시하고 샌드위치 포장을 벗기고 있다._

## Chapter 24 — Keno Runner / 키노 러너

레슨: keno_basics, keno_cost · 미션: 라이브 키노 10게임, 비디오 키노 100게임을 하고 시간당 비용 비교하기.

*[bg: lucky_burro_keno]*

- _Past the café, a lounge with soft chairs, a long counter and two big boards of numbers, one to eighty. Most of the chairs are empty._
  _카페를 지나면 푹신한 의자, 긴 카운터, 1부터 80까지 숫자가 적힌 큰 전광판 두 개가 있는 라운지. 의자는 대부분 비어 있다._
- **Bernie Gold** _(smile)_: Bernie Gold. I’ve written keno since 1981. Back then there were forty-some keno lounges in this town. Now you can count them on your hands.
  **버니 골드**: 버니 골드. 1981년부터 키노를 썼지. 그땐 이 도시에 키노 라운지가 마흔 개가 넘었어. 지금은 손가락으로 셀 수 있어.
  > **Nina’s note** A Las Vegas study counted 46 casinos with live keno in 1993 and 27 in 2017; there are fewer today.
  > **니나의 주석** 라스베이거스의 한 조사에서 라이브 키노가 있는 카지노는 1993년 46곳, 2017년 27곳이었다. 지금은 더 적다.

*[cg: CG-027]*

- **Bernie Gold** _(neutral)_: Eighty numbers. We draw twenty. You pick one to ten of them on a ticket, called spots. Mark it with this crayon. Yes, a crayon.
  **버니 골드**: 숫자 80개. 우린 20개를 뽑아. 손님은 그중 1개에서 10개를 티켓에 골라. 그걸 스팟이라고 해. 이 크레용으로 표시해. 그래, 크레용.
- **Lottie** _(smile)_: And when they used to have keno runners…
  **로티**: 그리고 예전에 키노 러너가 있었을 땐…
- **Bernie Gold** _(laughing)_: Young women walking the restaurant and the pool, collecting tickets so you never had to get up. Now there’s a little monitor by every table in the café. Nobody runs.
  **버니 골드**: 젊은 여자들이 식당이랑 수영장을 돌면서 티켓을 받아 왔지. 손님은 일어날 필요가 없었어. 지금은 카페 테이블마다 작은 모니터가 있어. 아무도 안 뛰어.
> 표지판: LIVE KENO  $1 TICKET / 1 SPOT: CATCH 1 PAYS 3 / 4 SPOT: 2→1  3→4  4→110 / 8 SPOT: 5→9  6→83  7→1,500  8→25,000
- **Priya** _(serious)_: One spot pays three for one. You have a one-in-four chance. That’s a twenty-five percent house edge, and the bigger tickets are close to thirty.
  **프리야**: 1스팟은 1달러에 3달러를 줘. 확률은 4분의 1. 하우스 엣지 25퍼센트고, 큰 티켓은 30퍼센트에 가까워.
  > **Nina’s note** Keno pays “for 1”: the payout includes your bet. Live keno edges usually run about 25–30%, the highest of any casino game.
  > **니나의 주석** 키노는 “for 1”로 지급한다. 지급액에 베팅이 포함된다. 라이브 키노 엣지는 보통 25~30%로, 카지노 게임 중 가장 높다.
- **Lottie** _(surprised)_: Thirty percent? That’s worse than the zeros!
  **로티**: 30퍼센트? 제로보다 나쁘잖아!
- **Bernie Gold** _(smile)_: Worst odds in the house. And one of the cheapest games in the house. Think about it, smart girl.
  **버니 골드**: 이 건물에서 제일 나쁜 확률. 그리고 이 건물에서 제일 싼 게임 중 하나. 생각해 봐, 똑똑한 아가씨.
- **Lottie** _(determined)_: Because it’s slow. One game every… six minutes? A dollar a game, ten games an hour, thirty percent… three dollars an hour.
  **로티**: 느리니까. 한 게임에… 6분? 게임당 1달러, 시간당 10게임, 30퍼센트… 시간당 3달러.
- **Bernie Gold** _(laughing)_: And the coffee is free. Now walk over to the video keno machine by the door.
  **버니 골드**: 커피는 공짜고. 이제 문 옆 비디오 키노 기계로 가 봐.
- **Priya** _(neutral)_: Better pay table, about eight percent. But it plays a game every few seconds. Four hundred games an hour at a quarter is a hundred dollars through it, eight dollars an hour. At a dollar a game it’s thirty-two.
  **프리야**: 배당표는 더 좋아. 약 8퍼센트. 그런데 몇 초에 한 게임이야. 25센트로 시간당 400게임이면 100달러가 지나가고 시간당 8달러. 게임당 1달러면 32달러.
  > **Nina’s note** Cost per hour = bet × games per hour × house edge. A worse game played slowly can cost less than a better game played fast.
  > **니나의 주석** 시간당 비용 = 베팅 × 시간당 게임 수 × 하우스 엣지. 나쁜 게임을 천천히 하는 게 좋은 게임을 빨리 하는 것보다 쌀 수 있다.

*[bg: lucky_burro_keno]*

- **Bernie Gold** _(neutral)_: Everybody asks me for lucky numbers. Here’s my board, forty years of results. Pick any number on it. It came up as often as all the others.
  **버니 골드**: 다들 나한테 행운의 숫자를 물어. 여기 내 기록판, 40년치 결과야. 아무 숫자나 골라 봐. 다른 숫자들만큼 나왔어.

## Chapter 25 — River Day / 강가의 하루

레슨: slot_tournament · 미션: 리버벤드 슬롯 토너먼트에 나가서 상금이 어디서 오는지 계산하기.

*[bg: laughlin_road]*

- _Ninety miles south, past Searchlight and a lot of nothing: Laughlin, Nevada. A row of casinos on the bank of the Colorado River, with Arizona on the other side._
  _남쪽으로 90마일, 서치라이트와 끝없는 사막을 지나면 네바다주 래플린. 콜로라도강 둑을 따라 늘어선 카지노들, 강 건너편은 애리조나._

*[bg: laughlin_riverwalk]*

- **Nina** _(smile)_: Grandpa brought me here every summer. He said Laughlin is what Las Vegas was before it got famous.
  **니나**: 할아버지가 여름마다 날 여기 데려왔어. 래플린은 라스베이거스가 유명해지기 전 모습이라고 하셨지.

*[cg: CG-028]*

- _A water taxi putters between casino docks for a few dollars a ride. Retirees fish off the Riverwalk. It is 41 degrees in the shade._
  _수상 택시가 몇 달러에 카지노 선착장 사이를 오간다. 은퇴한 노인들이 리버워크에서 낚시를 한다. 그늘에서 섭씨 41도._

*[bg: laughlin_riverwalk]*

- **Lottie** _(excited)_: Everyone says Laughlin has the loosest slots. Five-dollar blackjack, cheap rooms, everything’s a bargain.
  **로티**: 다들 래플린 슬롯이 제일 후하대. 5달러 블랙잭, 싼 방, 전부 다 싸고.
- **Priya** _(serious)_: The rooms and the food, yes. The slots, no. In 2025 Laughlin’s machines kept more than the Strip’s: about eight point two percent against seven point nine. The loosest in the Las Vegas area were the Boulder Highway locals.
  **프리야**: 방이랑 음식은 맞아. 슬롯은 아니야. 2025년에 래플린 기계는 스트립보다 더 많이 가져갔어. 약 8.2퍼센트 대 7.9퍼센트. 라스베이거스 지역에서 제일 후한 곳은 볼더 하이웨이 현지인 카지노였어.
  > **Nina’s note** Slot hold, 2025 (Nevada Gaming Control Board, via UNLV): Downtown Las Vegas 8.30%, Laughlin 8.22%, Strip 7.90%, Boulder Strip 6.43%. “Cheap town” and “loose slots” are not the same thing.
  > **니나의 주석** 2025년 슬롯 보유율(네바다 게이밍 컨트롤 보드, UNLV 정리): 다운타운 8.30%, 래플린 8.22%, 스트립 7.90%, 볼더 스트립 6.43%. “싼 동네”와 “후한 슬롯”은 같은 말이 아니다.
- **Lottie** _(troubled)_: Nothing in this state is what people say it is.
  **로티**: 이 주에선 아무것도 사람들 말 같지가 않네.
- **Nina** _(laughing)_: Now you’re a local.
  **니나**: 이제 현지인 다 됐네.

*[bg: riverbend_floor]*

- _Inside the Riverbend, a banner: SLOT TOURNAMENT TODAY · $20 ENTRY · $1,000 FIRST PRIZE. Forty machines roped off, all showing the same game._
  _리버벤드 안의 현수막: 오늘 슬롯 토너먼트 · 참가비 20달러 · 1등 상금 1,000달러. 줄로 막아 둔 기계 40대가 모두 같은 게임을 띄우고 있다._
- **Hassan Ali** _(smile)_: Fancy seeing you here! I run tournaments for three properties. Twenty minutes, tournament credits, highest score wins. You can’t lose more than the entry.
  **하산 알리**: 여기서 다 보네요! 저 세 군데 토너먼트를 맡고 있어요. 20분, 토너먼트 크레딧, 최고 점수가 이겨요. 참가비보다 더 잃을 수는 없어요.
- **Priya** _(neutral)_: That part is true, and I like it. A known price for an afternoon. The question is only how big the prize pool is compared to the entries.
  **프리야**: 그건 사실이고 마음에 들어요. 오후 한나절의 가격이 정해져 있다는 거. 문제는 상금 총액이 참가비 총액에 비해 얼마나 크냐는 것뿐이에요.
- **Hassan Ali** _(laughing)_: Two hundred players at twenty dollars, and we pay out two thousand five hundred.
  **하산 알리**: 참가자 이백 명에 20달러씩, 그리고 우리가 내주는 건 2,500달러.
- **Lottie** _(determined)_: Four thousand in, twenty-five hundred out. The house keeps fifteen hundred and everyone eats at the buffet after. Still… twenty minutes of pressing a button as fast as I can?
  **로티**: 4천 들어오고 2천5백 나가. 하우스가 1천5백을 갖고, 끝나면 다들 뷔페에 가지. 그래도… 20분 동안 버튼을 최대한 빨리 누르는 거?
- **Nina** _(smile)_: It’s twenty dollars for a story. Go. I’ll hold your water.
  **니나**: 이야깃거리 하나에 20달러야. 가. 물은 내가 들고 있을게.

## Chapter 26 — Stadium Seats / 스타디움 좌석

레슨: etg_basics · 미션: 스타디움 룰렛 30스핀, 라이브 테이블과 시간당 비용 비교하기.

*[bg: stadium_gaming]*

- _Back in Las Vegas. At the edge of the Big Top floor: rows of padded seats with touch screens, facing one real roulette wheel and one real dealer under a camera._
  _다시 라스베이거스. 빅 톱 플로어 가장자리, 터치스크린이 달린 푹신한 좌석들이 줄지어 있고, 그 앞엔 카메라 아래 진짜 룰렛 휠과 진짜 딜러 한 명._
- **Teddy Brooks** _(smile)_: Stadium gaming. One dealer, sixty seats. Three-dollar minimum. No chips, no waiting for a spot at the rail, and nobody to tip if you don’t want to.
  **테디 브룩스**: 스타디움 게이밍. 딜러 한 명에 좌석 60개. 최소 3달러. 칩도 없고, 레일 자리 기다릴 필요도 없고, 원치 않으면 팁 줄 사람도 없어.
- **Lottie** _(surprised)_: Three dollars! The table next to it is fifteen.
  **로티**: 3달러! 옆 테이블은 15달러인데.
> 표지판: STADIUM ROULETTE / 0 · 00 / $3 MIN · ELECTRONIC BETTING / SAME PAYOUTS AS TABLE GAMES
- **Priya** _(serious)_: Same double-zero wheel, same five point two six percent. The difference is the clock. A live table spins about forty times an hour. With touch screens, there’s no paying, no sorting chips.
  **프리야**: 똑같은 더블 제로 휠, 똑같은 5.26퍼센트. 다른 건 시계야. 라이브 테이블은 시간당 약 40스핀. 터치스크린이면 지급도 칩 정리도 없어.
- **Teddy Brooks** _(neutral)_: We do about sixty an hour here. Some electronic games with a computer dealer go even faster.
  **테디 브룩스**: 여긴 시간당 약 60스핀이야. 컴퓨터 딜러가 하는 전자 게임 중엔 더 빠른 것도 있어.
  > **Nina’s note** Electronic table games often have lower minimums and play faster. Lower bet, more decisions: check the cost per hour, not just the minimum.
  > **니나의 주석** 전자 테이블 게임은 최소 베팅이 낮고 진행이 빠른 경우가 많다. 베팅은 낮고 결정은 많다. 최소 베팅만 보지 말고 시간당 비용을 보자.
- **Lottie** _(determined)_: Three dollars, sixty spins, five point two six… nine forty-seven an hour. The fifteen-dollar table at forty spins… thirty-one fifty-six.
  **로티**: 3달러, 60스핀, 5.26… 시간당 9달러 47센트. 15달러 테이블에 40스핀이면… 31달러 56센트.
- **Priya** _(smile)_: So here it really is cheaper, as long as you bet three dollars and not five times three because the button is easy.
  **프리야**: 그럼 여긴 정말 싼 거네. 버튼이 쉽다고 3달러씩 다섯 번 누르지 않는다면.
- **Teddy Brooks** _(laughing)_: Funny you say that. The average bet on these seats goes up every hour. Nobody counts touches.
  **테디 브룩스**: 재밌는 얘기네. 이 좌석의 평균 베팅은 시간마다 올라가. 아무도 터치 횟수는 안 세거든.
- **Nina** _(neutral)_: And notice what’s missing. No dealer to say “you sure about that bet?” No neighbor who stands up and goes home. A good table has people in it. A screen just waits.
  **니나**: 그리고 뭐가 없는지 봐. “그 베팅 괜찮으세요?”라고 말해 줄 딜러가 없어. 일어나서 집에 가는 옆 사람도 없고. 좋은 테이블엔 사람이 있어. 화면은 그냥 기다려.

## Chapter 27 — Lottie’s Notes / 로티의 노트

레슨: 없음 · 미션: 현장 학습 시험 통과: 슬롯·비디오 포커·키노·빙고 20문제 중 16개 이상.

*[bg: lottie_apartment]*

- _Three weeks, three Las Vegases. Lottie spreads the notebook across her kitchen table in the weekly rental: prices, pay tables, cost per hour, a coffee stain shaped like Nevada._
  _3주, 세 개의 라스베이거스. 로티가 주 단위 임대 아파트 식탁에 노트를 펼친다. 가격, 배당표, 시간당 비용, 네바다 모양의 커피 얼룩._
- **Lottie** _(determined)_: Nina asked one question. What are the sixty new slot machines across the street, and what do we do about them.
  **로티**: 니나는 질문 하나를 했다. 길 건너 새 슬롯머신 60대는 뭐고, 우린 어떻게 할 것인가.

*[bg: nina_office]*

- **Nina** _(smile)_: Go.
  **니나**: 말해 봐.
- **Lottie** _(neutral)_: They’re penny video slots. Bright, loud, fifty lines, two-fifty a spin. I walked over and asked a tech. He wouldn’t tell me the hold, but every penny machine in this state keeps more than our nine-six video poker.
  **로티**: 페니 비디오 슬롯이야. 밝고, 시끄럽고, 50라인, 한 번에 2달러 50센트. 가서 기술자한테 물어봤어. 보유율은 안 알려 줬지만, 이 주의 페니 기계는 전부 우리 9/6 비디오 포커보다 많이 가져가.
- **Lottie** _(determined)_: We can’t out-shout them. The Big Top has trapeze artists. So we do what the Desert Star does. We win on value and on people. Nine-six stays. Three-to-two stays. The keno lounge stays slow.
  **로티**: 목소리로는 못 이겨. 빅 톱엔 공중그네 곡예사가 있어. 그러니까 데저트 스타처럼 해야 해. 가치와 사람으로 이기는 거야. 9/6은 그대로. 3:2도 그대로. 키노 라운지는 계속 느리게.
- **Nina** _(serious)_: And?
  **니나**: 그리고?
- **Lottie** _(smile)_: And we put the price on the sign. Every game on our floor gets a little card: the house edge and what it costs per hour at the minimum bet. Nobody in this town does that.
  **로티**: 그리고 표지판에 가격을 적어. 우리 플로어의 모든 게임에 작은 카드를 붙여. 하우스 엣지랑 최소 베팅일 때 시간당 비용. 이 도시에서 그런 데는 아무 데도 없어.
- **Nina** _(surprised)_: A casino that tells you exactly how much you’ll lose.
  **니나**: 얼마나 잃을지 정확히 알려 주는 카지노.
- **Lottie** _(excited)_: A casino that tells you how much the evening costs. Like a menu. People don’t hate prices. They hate surprises. I would know.
  **로티**: 저녁 한 끼가 얼마인지 알려 주는 카지노. 메뉴판처럼. 사람들은 가격을 싫어하지 않아. 깜짝 놀라는 걸 싫어하지. 내가 잘 알아.
- **Nina** _(laughing)_: Grandpa would have loved you. Otis is going to hate the extra signs. Do it.
  **니나**: 할아버지가 널 좋아하셨을 거야. 오티스는 표지판 늘어난다고 싫어하겠지만. 해 봐.
- **Lottie** _(determined)_: Nine months to my birthday. This is the first thing I put on the family table.
  **로티**: 내 생일까지 아홉 달. 우리 집 식탁에 올릴 첫 번째 물건이야.
- **Priya** _(smile)_: I can make the cards. I’ve got all the numbers. My advisor is going to think I’ve joined a casino.
  **프리야**: 카드는 내가 만들게. 숫자는 다 있어. 지도 교수님은 내가 카지노에 취직한 줄 알겠다.
- **Nina** _(smile)_: One more thing, Lottie. Paradise, on the Strip. They’re hiring weekend dealers for their pool tables and their poker table games. Good money, terrible rules. Want to see the card games from the other side?
  **니나**: 하나만 더, 로티. 스트립의 파라다이스. 주말 풀사이드 테이블이랑 포커 테이블 게임 딜러를 뽑는대. 돈은 좋고 규칙은 끔찍해. 카드 게임을 반대편에서 보고 싶어?
- **Lottie** _(determined)_: Spanish twenty-one, three card poker, pai gow… I don’t know any of them.
  **로티**: 스패니시 21, 쓰리 카드 포커, 파이고우… 하나도 몰라.
- **Nina** _(smirk)_: You didn’t know blackjack either.
  **니나**: 블랙잭도 몰랐잖아.
- _Part 4 — The Card Tables._
  _4부 — 카드 테이블._
