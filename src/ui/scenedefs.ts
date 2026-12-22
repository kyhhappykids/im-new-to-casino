// 장면 미션 대본: 5~8부의 퀴즈 자리를 대신한다. 선택마다 계기판이 움직이고, 끝에 그 장의 사람이 판정한다.
// 모든 선택지는 실제로 그럴듯한 행동이다: "정답 찾기"가 아니라 무엇을 지키고 무엇을 내줄지 고르는 장면.
import type { L } from './tablekit';
import type { SceneDef } from './missions';
const T = (en: string, ko: string): L => ({ en, ko });

export const SCENES: Record<string, SceneDef> = {
  // 43장 붉은 등: 라우 선생님의 설날 밤
  p5c7: {
    meters: [{ key: 'trust', label: T('Mr. Lau’s trust', '라우 선생님의 신뢰'), start: 50 }, { key: 'house', label: T('Salon’s evening', '살롱의 저녁'), start: 50 }],
    beats: [
      { who: 'narr', text: T('Eight o’clock. The lion dance has gone quiet. Mr. Lau steps out of the elevator with his son and two nephews. Wei bows slightly and waits. Lottie is holding a gift bag the front desk handed her ten minutes ago.', '8시. 사자춤이 잦아든다. 라우 선생님이 아들, 조카 둘과 엘리베이터에서 나온다. 웨이는 살짝 고개를 숙이고 기다린다. 로티 손에는 10분 전 프런트가 건넨 선물 가방이 있다.'),
        options: [
          { label: T('Bow a little and wait for him to speak first', '살짝 고개 숙이고 먼저 말씀하시길 기다린다'), fx: { trust: 10 }, reply: T('He looks at her for a moment longer than at Wei. “Happy New Year, trainee.” Then, to his son, in Cantonese, something that makes the son laugh.', '웨이보다 그녀를 조금 더 오래 본다. “새해 복 많이 받아요, 수습생.” 그러고는 아들에게 광둥어로 뭔가 말하고, 아들이 웃는다.'), who: 'lau' },
          { label: T('Greet him first with the Cantonese New Year wish Wei taught you', '웨이가 가르쳐 준 광둥어 새해 인사로 먼저 인사한다'), fx: { trust: 4 }, reply: T('“Gung hei fat choy” comes out with the tones wrong, but whole. Mr. Lau smiles politely. Wei, later, quietly: “Nice effort. The guest speaks first.”', '“꽁헤이팟초이”는 성조가 틀렸지만 끝까지 나왔다. 라우 선생님이 예의 바르게 웃는다. 나중에 웨이가 조용히: “노력은 좋았어요. 손님이 먼저 말해요.”'), who: 'wei' },
          { label: T('Present the gift bag from the front desk: an engraved desk clock', '프런트가 준 선물 가방을 건넨다: 이름을 새긴 탁상시계'), fx: { trust: -15 }, bad: T('A clock is a funeral gift. Check every gift before it reaches a guest, even the hotel’s own.', '시계는 장례 선물이다. 손님에게 닿기 전에 모든 선물을 확인하자, 호텔이 준 것도.'), reply: T('Wei takes the bag out of her hands before it reaches him. Later: “A clock. Sòng zhōng. To give a clock sounds like attending a funeral. Check every gift, even the hotel’s.”', '선물이 닿기 전에 웨이가 가방을 받아 든다. 나중에: “시계. 쑹중. 시계를 선물하는 건 장례를 치른다는 말과 소리가 같아요. 호텔이 준 것도 다 확인해요.”'), who: 'wei' },
        ] },
      { who: 'lau', text: T('“The Aurelian sent me a letter. Fifteen percent back on my losses if I play there this week. Mr. Crane wrote it himself. Young lady, you work for Wei. Tell me why I should stay.”', '“아우렐리안에서 편지가 왔어요. 이번 주에 거기서 치면 손실의 15퍼센트를 돌려준대요. 크레인 씨가 직접 썼더군요. 아가씨, 웨이 밑에서 일하죠. 내가 왜 여기 있어야 하는지 말해 봐요.”'),
        options: [
          { label: T('“A discount on losses only pays you if you lose. It also has a minimum play. Ask him how many hands.”', '“손실 할인은 지셔야만 받는 거예요. 최소 플레이 조건도 있고요. 몇 판인지 물어보세요.”'), fx: { trust: 14, house: 0 }, reply: T('Mr. Lau laughs out loud. “Wei, she tells me to read the small print. Twenty-one years, nobody here told me to read anything.” He does not take out the letter again.', '라우 선생님이 크게 웃는다. “웨이, 이 아가씨가 작은 글씨를 읽으래요. 21년 동안 여기서 아무도 뭘 읽으라고 한 적이 없는데.” 그는 편지를 다시 꺼내지 않는다.'), who: 'lau', flag: ['lau', 'honest'] },
          { label: T('“We’ll match it. Sixteen percent, tonight.”', '“맞춰 드릴게요. 오늘 밤 16퍼센트.”'), fx: { trust: 4, house: -25 }, reply: T('Wei’s smile does not move. Afterward, in the corridor: “You just offered sixteen percent with no minimum on a 1.06 percent game. That is a gift of the whole edge. Only I can make offers, and I would not have made that one.”', '웨이의 미소는 그대로다. 나중에 복도에서: “엣지 1.06퍼센트 게임에 최소 조건 없이 16퍼센트를 제안했어요. 엣지를 통째로 선물한 거예요. 제안은 나만 할 수 있고, 나라면 그 제안은 안 했어요.”'), who: 'wei', flag: ['lau', 'matched'] },
          { label: T('“Because you have been here twenty-one years, and the tea is already poured.”', '“21년을 여기 계셨고, 차는 이미 따라 두었으니까요.”'), fx: { trust: 6 }, reply: T('“Charming.” He sips. “Crane is charming too.” It was a nice answer. It was not an answer.', '“매력적이군요.” 차를 마신다. “크레인도 매력적이죠.” 좋은 대답이었다. 대답은 아니었다.'), who: 'lau' },
        ] },
      { who: 'lau', seconds: 20, text: T('The first shoe. Mr. Lau has the biggest Player bet. He pushes the two face-down Player cards toward Lottie with one finger. “You. For luck. Squeeze them for me.”', '첫 슈. 플레이어에 가장 크게 건 사람은 라우 선생님이다. 엎어 둔 플레이어 카드 두 장을 손가락 하나로 로티 쪽으로 민다. “아가씨가. 행운을 위해. 대신 짜 줘요.”'),
        options: [
          { label: T('Slide them back: “Only the guest touches them, Mr. Lau. I’ll pour the tea.”', '다시 밀어 드린다: “손님만 만지실 수 있어요, 라우 선생님. 저는 차를 따를게요.”'), fx: { trust: 8, house: 5 }, reply: T('He squeezes the first card slowly, corner by corner. A nine. The salon exhales. “Correct,” he says, and it is not clear if he means the card or her.', '첫 장을 모서리부터 천천히 짠다. 9. 살롱이 숨을 내쉰다. “맞아요.” 카드를 말하는지 그녀를 말하는지 알 수 없다.'), who: 'lau' },
          { label: T('Look at Wei and let him decide', '웨이를 보고 그가 정하게 한다'), fx: { trust: 2 }, reply: T('Wei answers for her, gently, the same rule. Mr. Lau shrugs and squeezes. It cost nothing and showed nothing.', '웨이가 대신, 부드럽게, 같은 규칙을 말한다. 라우 선생님은 어깨를 으쓱하고 짠다. 잃은 것도, 보여 준 것도 없었다.'), who: 'wei' },
          { label: T('Squeeze them for him; it is New Year and he asked', '대신 짠다. 설날이고 직접 부탁했으니'), fx: { trust: -5, house: -10 }, bad: T('Staff never touch a guest’s cards. Game protection is not a matter of manners: surveillance logged it, and the floor had to step in.', '직원은 손님의 카드를 절대 만지지 않는다. 게임 보호는 예절의 문제가 아니다: 감시실이 기록했고 플로어가 나서야 했다.'), reply: T('The floor supervisor is at her shoulder before the second corner. Staff do not touch a guest’s cards; surveillance logs it. Mr. Lau is embarrassed for her, which is worse than being angry.', '둘째 모서리 전에 플로어 감독이 어깨에 와 있다. 직원은 손님의 카드를 만지지 않는다. 감시실이 기록한다. 라우 선생님은 화내기보다 그녀를 민망해한다. 그게 더 나쁘다.'), who: 'wei' },
        ] },
      { who: 'lau', text: T('Midnight. He is up a little. As his family leaves he presses a red envelope into Lottie’s hands. Inside, five crisp hundred-dollar bills.', '자정. 그는 조금 앞서 있다. 가족과 떠나면서 로티 손에 붉은 봉투를 쥐여 준다. 안에는 빳빳한 100달러 다섯 장.'),
        options: [
          { label: T('Take it with both hands, thank him, and put it in the toke box', '두 손으로 받고 감사드린 뒤 토크 박스에 넣는다'), fx: { trust: 8, house: 5 }, reply: T('Wei nods once. “Lai see goes where every toke goes. He saw you take it properly. That is what he will remember.”', '웨이가 한 번 고개를 끄덕인다. “라이씨는 다른 팁과 같은 곳으로 가요. 제대로 받는 걸 그분이 봤어요. 그분이 기억할 건 그거예요.”'), who: 'wei' },
          { label: T('Politely refuse: staff should not take cash from guests', '정중히 사양한다: 직원은 손님 현금을 받으면 안 되니까'), fx: { trust: -20 }, reply: T('His hand stays out a moment too long. Wei, later: “Refusing a red envelope at New Year is refusing his good wishes. Take it, then follow the toke rules.”', '그의 손이 너무 오래 내밀어져 있다. 나중에 웨이: “설날에 붉은 봉투를 거절하는 건 덕담을 거절하는 거예요. 받고, 그다음 팁 규칙을 따라요.”'), who: 'wei' },
          { label: T('Thank him and keep it; it was a personal gift', '감사드리고 간직한다. 개인적인 선물이었으니'), fx: { trust: 0 }, reply: T('', ''), who: 'wei', foul: T('Wei finds out from the toke log, which is empty. Every tip in the salon is pooled under the house’s toke rules, gifts at New Year included. Keeping it is taking from the crew. Try the evening again.', '웨이는 비어 있는 토크 기록으로 알게 된다. 살롱의 팁은 설날 선물까지 모두 하우스 규칙에 따라 모은다. 혼자 가지는 건 크루의 몫을 가져가는 것이다. 저녁을 다시 해 보자.') },
        ] },
    ],
    judge: m => m.trust >= 65 && m.house >= 45
      ? { ok: true, text: T('Mr. Lau books the salon again for the Lantern Festival, two weeks out. Wei writes the date in the book and, beside it, in pencil: “Ashford.”', '라우 선생님이 2주 뒤 원소절에도 살롱을 예약한다. 웨이가 장부에 날짜를 쓰고, 옆에 연필로 적는다: “애시퍼드.”') }
      : m.trust < 65 ? { ok: false, text: T('Polite, warm, and a little forgettable. On the way out Mr. Lau asks Wei what time the Aurelian’s baccarat salon opens. Trust is earned in the small rules.', '예의 바르고 따뜻했지만, 기억에 남지 않았다. 나가는 길에 라우 선생님이 아우렐리안 바카라 살롱이 몇 시에 여는지 웨이에게 묻는다. 신뢰는 작은 규칙에서 쌓인다.') }
      : { ok: false, text: T('Mr. Lau had a lovely evening, and the salon paid for it. Hospitality is not the same as giving the edge away.', '라우 선생님은 멋진 저녁을 보냈고, 그 값은 살롱이 냈다. 환대는 엣지를 내주는 것과 다르다.') },
  },

  // 46장 장부: 은행과의 통화
  p6c1: {
    meters: [{ key: 'cred', label: T('Bank’s confidence', '은행의 신뢰'), start: 40 }, { key: 'gap', label: T('Monthly gap ($k)', '월 부족분 ($k)'), start: -28 }],
    beats: [
      { who: 'narr', text: T('Nine a.m. Desert Mutual’s loan officer, Mr. Pruitt, on speaker. Nina has the ledger open; Lottie has the spreadsheet. “Your drop last quarter was eighteen million dollars. How does a business that takes in eighteen million miss a seventy-eight-thousand-dollar payment?”', '오전 9시. 디저트 뮤추얼 대출 담당 프루잇 씨가 스피커폰으로. 니나는 장부를, 로티는 스프레드시트를 펴 두었다. “지난 분기 드롭이 1,800만 달러였어요. 1,800만 달러를 받는 사업이 어떻게 7만 8천 달러를 못 냅니까?”'),
        options: [
          { label: T('“Drop is cash exchanged for chips. Our win, what we kept, was two point one million, and the covenant is on cash flow after tax and payroll.”', '“드롭은 칩으로 바꾼 현금이에요. 우리가 실제로 남긴 윈은 210만이고, 약정은 세금과 급여 뒤의 현금 흐름 기준이에요.”'), fx: { cred: 15 }, reply: T('A pause. Paper moving. “All right. Then walk me from two point one to seventy thousand a month.” Nina looks at Lottie like she has just seen a magic trick.', '잠시 정적. 종이 넘기는 소리. “좋아요. 그럼 210만에서 월 7만까지 차근차근 설명해 보세요.” 니나가 마술이라도 본 얼굴로 로티를 본다.'), who: 'nina' },
          { label: T('“Most of that drop went back out to winners. Casinos are a thin-margin business.”', '“드롭 대부분은 이긴 손님에게 다시 나갔어요. 카지노는 마진이 얇은 사업이에요.”'), fx: { cred: 3 }, reply: T('“Thin margin on eighteen million is still a lot of margin, Ms. Ashford.” He sounds like a man who has heard “thin margin” before.', '“1,800만에 얇은 마진이라도 꽤 큰 마진이죠, 애시퍼드 씨.” ‘얇은 마진’을 들어 본 사람의 목소리다.'), who: 'nina' },
          { label: T('“Hold was unlucky last quarter. Two bad weeks at the tables.”', '“지난 분기엔 홀드 운이 나빴어요. 테이블에서 2주가 안 좋았고요.”'), fx: { cred: -8 }, reply: T('“Two quarters in a row of bad luck is called a trend.” Nina closes her eyes. Luck is the one thing a lender never wants to hear about.', '“두 분기 연속 운이 나쁘면 그걸 추세라고 하죠.” 니나가 눈을 감는다. 대출자가 가장 듣기 싫어하는 말이 운이다.'), who: 'nina' },
        ] },
      { who: 'narr', text: T('“Where does the money go, then?” Lottie reads the lines. Gaming tax, payroll, comps, free play, power, insurance. One line jumps out: free play, forty-one thousand a month, given to anyone with a card, winning or losing.', '“그럼 돈은 어디로 갑니까?” 로티가 줄을 읽는다. 게이밍 세금, 급여, 콤프, 프리 플레이, 전기, 보험. 한 줄이 튀어나온다: 프리 플레이, 월 4만 1천, 카드만 있으면 이기든 지든 누구에게나.'),
        options: [
          { label: T('“We’ll replace free play with free lessons. It costs eight thousand, and it teaches people to come back.”', '“프리 플레이를 무료 레슨으로 바꿀게요. 8천이면 되고, 다시 오게 만들어요.”'), fx: { cred: 8, gap: 33 }, reply: T('“Lessons.” A dry laugh. “Send me the numbers.” Nina writes FREE PLAY → LESSONS on the ledger in pencil, then goes over it in pen.', '“레슨이라.” 마른 웃음. “숫자를 보내 주세요.” 니나가 장부에 연필로 ‘프리 플레이 → 레슨’이라고 쓰고, 그 위를 펜으로 덧쓴다.'), who: 'nina', flag: ['plan', 'lessons'] },
          { label: T('“We’ll cut free play to zero and keep the savings.”', '“프리 플레이를 없애고 그 돈을 아낄게요.”'), fx: { cred: 4, gap: 41 }, reply: T('“Bigger number.” He writes it down. Nina, off speaker: “The regulars will notice the mailers stop. Some of them come for that card.” More money now, fewer regulars later.', '“더 큰 숫자네요.” 받아 적는다. 니나가 스피커 밖에서: “단골들이 우편물이 끊긴 걸 알 거야. 그 카드 때문에 오는 사람도 있어.” 지금은 돈이 더, 나중엔 단골이 덜.'), who: 'nina', flag: ['plan', 'cut'] },
          { label: T('“We’ll tighten the slots from eight to ten percent. Nobody can see it from the stool.”', '“슬롯 보유율을 8에서 10퍼센트로 조일게요. 의자에서는 아무도 몰라요.”'), fx: { cred: -10, gap: 30 }, reply: T('Nina looks at her for a long second. “Is that the Silver Lantern you came here to learn?” The number works on paper. It is exactly what Grandpa Sal never did.', '니나가 그녀를 한참 본다. “네가 배우러 온 실버 랜턴이 그거야?” 서류상으로는 숫자가 맞는다. 살 할아버지가 절대 하지 않던 일이다.'), who: 'nina', flag: ['plan', 'tight'] },
        ] },
      { who: 'narr', text: T('“Last question. Meridian has asked what it would cost to buy your note. Give me one reason not to sell it to them on Friday.”', '“마지막 질문입니다. 메리디안이 이 대출 채권을 사려면 얼마냐고 물었어요. 금요일에 그쪽에 팔지 말아야 할 이유를 하나 대 보세요.”'),
        options: [
          { label: T('“Give us one quarter with a written plan and a monthly report to you, line by line.”', '“한 분기만 주세요. 서면 계획과 매달 한 줄씩 보고를 드릴게요.”'), fx: { cred: 15 }, reply: T('“Monthly, by the tenth. If the ratio is under one and a quarter at the end of the quarter, I sell.” A deadline is better than a sale.', '“매달 10일까지. 분기 말에 비율이 1.25 아래면 팝니다.” 매각보다는 기한이 낫다.'), who: 'nina' },
          { label: T('“My father could guarantee the loan.”', '“제 아버지가 보증을 설 수 있어요.”'), fx: { cred: 6, gap: 0 }, reply: T('“The Ashford Grand?” Interest, then caution. “A guarantor would help.” Nina is very still. It would work. It would also make the Silver Lantern an Ashford problem.', '“애시퍼드 그랜드요?” 관심, 그리고 경계. “보증인이 있으면 도움이 되겠죠.” 니나는 꼼짝도 않는다. 통할 것이다. 그리고 실버 랜턴을 애시퍼드 집안 문제로 만들 것이다.'), who: 'nina', flag: ['nina', 'hurt'] },
          { label: T('“Because Meridian will turn a sixty-year-old casino into a parking garage.”', '“메리디안은 60년 된 카지노를 주차장으로 만들 테니까요.”'), fx: { cred: -4 }, reply: T('“I’m a bank, Ms. Ashford. Parking garages pay their loans.” True, and not his problem.', '“저는 은행입니다, 애시퍼드 씨. 주차장은 대출을 갚아요.” 맞는 말이고, 그의 문제가 아니다.'), who: 'nina' },
        ] },
    ],
    judge: m => m.cred >= 65 && m.gap >= 0
      ? { ok: true, text: T('Ninety days, a written plan, and a banker who now says “win” instead of “drop.” Nina pours two coffees and drinks both.', '90일, 서면 계획, 그리고 이제 ‘드롭’ 대신 ‘윈’이라고 말하는 은행원. 니나가 커피 두 잔을 따르고 둘 다 마신다.') }
      : m.cred < 65 ? { ok: false, text: T('Mr. Pruitt hangs up politely, which is worse than hanging up angry. A lender listens for one thing: do you know where your own money goes?', '프루잇 씨가 정중하게 전화를 끊는다. 화내며 끊는 것보다 나쁘다. 대출자는 하나만 듣는다: 자기 돈이 어디로 가는지 아는가?') }
      : { ok: false, text: T('He trusts you, but the plan still leaves a hole every month. Find the money in the ledger, not in a promise.', '신뢰는 얻었지만 계획은 여전히 매달 구멍이 난다. 약속이 아니라 장부에서 돈을 찾자.') },
  },

  // 49장 하늘의 눈: 카메라가 꺼진 밤
  p6c4: {
    meters: [{ key: 'comp', label: T('Compliance', '준법'), start: 30 }, { key: 'cash', label: T('Cash this week ($k)', '이번 주 현금 ($k)'), start: 12 }],
    beats: [
      { who: 'joy', seconds: 25, text: T('“It’s eleven at night. Table three’s camera has been black for nine days. Enforcement’s after-hours line is open. If you call, it goes on the record tonight. If you wait for the repair, maybe nobody ever knows.”', '“밤 11시예요. 3번 테이블 카메라가 9일째 꺼져 있어요. 집행국 야간 번호는 열려 있고요. 지금 전화하면 오늘 밤 기록에 남아요. 수리를 기다리면, 어쩌면 아무도 모를 수도.”'),
        options: [
          { label: T('Call Enforcement now and report it yourself', '지금 집행국에 전화해 직접 신고한다'), fx: { comp: 30 }, reply: T('The agent on duty takes the details, the table number, the dates. “Get coverage on that table tonight and call us when it’s fixed.” It takes six minutes. It feels like an hour.', '근무 요원이 내용과 테이블 번호, 날짜를 받아 적는다. “오늘 밤 그 테이블에 대체 감시를 붙이고, 고치면 연락 주세요.” 6분 걸린다. 한 시간 같다.'), who: 'joy', flag: ['selfreport', 1] },
          { label: T('Email the Board first thing tomorrow with the repair quote attached', '내일 아침 첫 시간에 수리 견적을 붙여 보드에 이메일을 보낸다'), fx: { comp: 12 }, flag: ['selfreport', 'email'], bad: T('Nevada’s surveillance standards say to notify the Enforcement Division immediately, not the next business morning. Report first, then cover the table, then fix it.', '네바다 감시 기준은 다음 영업일 아침이 아니라 즉시 집행국에 알리라고 한다. 먼저 신고, 그다음 대체 감시, 그다음 수리.'), reply: T('Better than nothing, and in writing. Joy: “The rule says immediately. Tomorrow at nine is ten more hours of a live table with no picture.”', '아무것도 안 하는 것보단 낫고, 서면이다. 조이: “규정은 ‘즉시’예요. 내일 9시면 사진 없는 테이블이 열 시간 더 도는 거예요.”'), who: 'joy' },
          { label: T('Close table three until the camera is fixed and report it then', '카메라를 고칠 때까지 3번 테이블을 닫고 그때 신고한다'), fx: { comp: 5, cash: -2 }, flag: ['selfreport', 'late'], bad: T('Closing the table does not replace the report: Enforcement has to hear about it immediately. That was the nine-day mistake.', '테이블을 닫는다고 신고를 대신하지 않는다: 집행국은 즉시 알아야 한다. 그게 9일짜리 실수였다.'), reply: T('That is what Nina did, nine days ago. Closing the table helps; it does not replace the report. Joy writes the time in the log without a word.', '9일 전에 니나가 한 일이다. 테이블을 닫는 건 도움이 되지만 신고를 대신하지 않는다. 조이가 말없이 시간을 기록에 적는다.'), who: 'joy' },
        ] },
      { who: 'joy', text: T('“Friday night is our best night, and table three is our busiest table. Until the camera works, it needs other coverage. Your options.”', '“금요일 밤은 우리 최고의 밤이고 3번은 가장 바쁜 테이블이에요. 카메라가 될 때까지 다른 감시가 필요해요. 방법은요.”'),
        options: [
          { label: T('Put Otis on table three as a standing supervisor all night', '오티스를 밤새 3번 테이블 전담 감독으로 세운다'), fx: { comp: 15, cash: -1 }, reply: T('Otis brings a stool, then never sits on it. “Nobody short-pays on my watch,” he tells the dealer. The table runs, and somebody can see every card.', '오티스가 의자를 가져오지만 한 번도 앉지 않는다. “내가 보는 데선 아무도 덜 주지 않아.” 딜러에게 말한다. 테이블은 돌고, 누군가는 카드를 다 본다.'), who: 'otis' },
          { label: T('Turn the camera over table four to cover table three at a wide angle', '4번 테이블 위 카메라를 넓게 돌려 3번까지 비춘다'), fx: { comp: 6 }, bad: T('Coverage has to show the cards, the chips and who is sitting there, clearly enough to settle a dispute. A wide shot of chairs is not coverage.', '감시는 분쟁을 가릴 만큼 선명하게 카드, 칩, 앉은 사람을 보여 줘야 한다. 의자가 보이는 넓은 화면은 감시가 아니다.'), reply: T('Joy checks the picture: you can see chairs and chips, not the cards. “Better than black. Not clear enough to settle a dispute.” Coverage has to show cards, chips and who is sitting there.', '조이가 화면을 본다: 의자와 칩은 보이고 카드는 안 보인다. “깜깜한 것보단 낫죠. 분쟁을 가릴 만큼 선명하진 않아요.” 감시는 카드, 칩, 앉은 사람이 보여야 한다.'), who: 'joy' },
          { label: T('Keep table three closed on Friday too', '금요일에도 3번 테이블을 닫아 둔다'), fx: { comp: 10, cash: -4 }, reply: T('Safe, and it costs the best table on the best night. Nina adds up what a closed Friday means for the covenant and does not say the number out loud.', '안전하다. 그리고 최고의 밤에 최고의 테이블을 잃는다. 니나가 닫힌 금요일이 약정에 뭘 뜻하는지 더해 보고, 그 숫자를 소리 내 말하지 않는다.'), who: 'nina' },
        ] },
      { who: 'nina', text: T('“The repair is four thousand dollars. The price plates for every table are twelve. We can’t do both this month.”', '“수리비가 4천이야. 모든 테이블 가격 명판은 1만 2천. 이번 달엔 둘 다는 못 해.”'),
        options: [
          { label: T('Fix the camera first; the plates wait a month', '카메라부터 고친다. 명판은 한 달 기다린다'), fx: { comp: 15, cash: -4 }, reply: T('The technician comes at seven the next morning. Joy turns screen nineteen back on and, for the first time in nine days, there is a table on it.', '기술자가 다음 날 아침 7시에 온다. 조이가 19번 화면을 다시 켜고, 9일 만에 처음으로 그 위에 테이블이 보인다.'), who: 'joy', flag: ['repairfirst', 1] },
          { label: T('Do the plates first; they bring customers back, the camera can wait two weeks', '명판부터. 손님을 다시 데려오니까, 카메라는 2주 기다려도 된다'), fx: { comp: -15, cash: 0 }, reply: T('Joy, flatly: “Two more weeks of a dark table after we reported it. The next agent who visits will ask why.” The plates are beautiful. The screen stays black.', '조이, 담담하게: “신고하고도 2주 더 깜깜한 테이블. 다음에 오는 요원이 이유를 물을 거예요.” 명판은 아름답다. 화면은 계속 까맣다.'), who: 'joy' },
          { label: T('Ask the repair company for a payment plan and do both', '수리 업체에 분할 결제를 부탁하고 둘 다 한다'), fx: { comp: 10, cash: -6, loan: 1 }, reply: T('They agree, at eighteen percent. The camera works by Tuesday. It is more expensive, and it is done.', '업체가 동의한다, 연 18퍼센트로. 카메라는 화요일에 된다. 더 비싸지만, 해결됐다.'), who: 'nina' },
        ] },
    ],
    judge: m => m.comp >= 70 && m.cash >= 0 && (m.loan ?? 0) > 0
      ? { ok: true, text: T('A self-report and coverage on the table the same night, and a repair paid for in installments at eighteen percent. Expensive, and done: the screen is back by Tuesday, and every Monday the log gets a signature.', '자진 신고, 그날 밤 테이블 대체 감시, 그리고 연 18퍼센트 분할로 낸 수리. 비싸지만 해결됐다: 화요일에 화면이 돌아오고, 매주 월요일 기록에 서명이 남는다.') }
      : m.comp >= 70 && m.cash >= 0
      ? { ok: true, text: T('A self-report, coverage on the table the same night, and a repair before anything else. The log Joy keeps now has a signature on every Monday: Lottie’s.', '자진 신고, 그날 밤 테이블 대체 감시, 무엇보다 먼저 수리. 조이의 기록에는 이제 매주 월요일 서명이 있다: 로티의 것.') }
      : m.comp < 70 ? { ok: false, text: T('The table ran without a clear picture longer than the rules allow. Report immediately, cover the table at once, fix it in good faith. In that order.', '규정이 허용하는 것보다 오래, 선명한 화면 없이 테이블이 돌았다. 즉시 신고, 바로 대체 감시, 성실히 수리. 이 순서로.') }
      : { ok: false, text: T('Compliant, and the week ran out of cash. The covenant still counts every dollar; find the way that does both.', '규정은 지켰지만 이번 주 현금이 바닥났다. 약정은 여전히 1달러까지 센다. 둘 다 되는 길을 찾자.') },
  },

  // 51장 감독관: 케이지의 금요일 밤
  p6c6: {
    meters: [{ key: 'comp', label: T('Compliance', '준법'), start: 40 }, { key: 'cash', label: T('Monthly room in the budget ($k)', '월 예산 여유 ($k)'), start: 4 }],
    beats: [
      { who: 'carmen', seconds: 30, text: T('Friday, 1 a.m., window two. Mr. Hollis again: “Fifty-five hundred, please.” The shared log shows he cashed out sixty-two hundred at window one at nine. Same gaming day.', '금요일 새벽 1시, 2번 창구. 또 홀리스 씨: “5,500 부탁해요.” 공유 기록을 보니 9시에 1번 창구에서 6,200을 바꿨다. 같은 게이밍 데이.'),
        options: [
          { label: T('Ask for his ID first, then pay and file the CTR on the total', '먼저 신분증을 받고, 지급한 뒤 합계로 CTR을 낸다'), fx: { comp: 25 }, reply: T('He grumbles and hands over his license. Carmen enters it, pays, and the CTR goes in for eleven thousand seven hundred. Four minutes.', '투덜대며 면허증을 건넨다. 카르멘이 입력하고 지급하고, CTR은 11,700으로 들어간다. 4분.'), who: 'carmen' },
          { label: T('Pay only forty-five hundred so the night stays under ten thousand', '오늘 밤 1만 달러 아래가 되게 4,500만 지급한다'), fx: { comp: 0 }, reply: T('', ''), foul: T('Helping a customer stay under the threshold is structuring, by the casino. Over $10,000 in a gaming day gets a CTR, whatever the windows. Try the night again.', '손님이 기준 아래에 머물게 돕는 건 카지노가 하는 구조화다. 게이밍 데이에 1만 달러를 넘으면 창구와 상관없이 CTR. 밤을 다시 해 보자.') },
          { label: T('Pay him now and file the CTR in the morning from the log', '지금 지급하고 아침에 기록을 보고 CTR을 낸다'), fx: { comp: -10 }, reply: T('The report gets filed, but without the ID you were supposed to verify before the cash left the window. The rule is ID before the transaction is concluded; Helen would call this half a report.', '보고는 들어가지만, 현금이 창구를 떠나기 전에 확인했어야 할 신분증이 없다. 규정은 거래가 끝나기 전에 신분증이다. 헬렌이라면 반쪽 보고라고 할 것이다.'), who: 'carmen' },
        ] },
      { who: 'carmen', text: T('A different regular, at the counter, quietly: “Fourteen thousand in chips. Do it as seven now and seven tomorrow, would you? I hate paperwork.”', '다른 단골이 카운터에서 조용히: “칩 1만 4천이요. 오늘 7천, 내일 7천으로 해 주시겠어요? 서류가 싫어서.”'),
        options: [
          { label: T('“We count the whole day anyway. I’ll do the fourteen tonight with the form, it takes two minutes.”', '“어차피 하루 전체로 셉니다. 오늘 1만 4천을 서류와 함께, 2분이면 돼요.”'), fx: { comp: 20 }, reply: T('He shrugs and signs. Carmen also notes the request on the suspicious-activity worksheet for the compliance officer, and says nothing to him about that.', '그가 어깨를 으쓱하고 서명한다. 카르멘은 그 요청을 준법 책임자용 의심 거래 작업지에도 적고, 그에게는 아무 말도 하지 않는다.'), who: 'carmen' },
          { label: T('“If I split it, I have to report you as suspicious. Still want that?”', '“나눠 드리면 의심 거래로 신고해야 해요. 그래도요?”'), fx: { comp: -10 }, reply: T('Carmen winces. “Never tell a customer a suspicious-activity report is coming. That is a tip-off, and it’s against the rules on its own.”', '카르멘이 움찔한다. “의심 거래 보고가 들어간다고 손님에게 절대 말하지 마요. 그건 귀띔이고, 그 자체로 규정 위반이에요.”'), who: 'carmen' },
          { label: T('Decline to split it and let him decide what to do', '나눠 주는 건 거절하고 손님이 정하게 한다'), fx: { comp: 10 }, bad: T('Refusing is right, and not enough: an attempt to structure is written up for the compliance officer’s suspicious-activity review, whether or not it succeeded.', '거절은 옳지만 충분하지 않다: 구조화 시도는 성공했든 아니든 준법 책임자의 의심 거래 검토를 위해 적어 둔다.'), reply: T('He leaves with the chips. Not wrong. But the request itself was the thing to write down.', '그는 칩을 들고 떠난다. 틀린 건 아니다. 하지만 그 요청 자체가 적어 둘 일이었다.'), who: 'carmen' },
        ] },
      { who: 'helen', text: T('“Your corrective plan says a night supervisor. That is sixty-five hundred a month. Some small houses cross-train two cashiers and share one log instead. Either can satisfy the Board if it works. Which is yours?”', '“시정 계획에 야간 감독자가 있네요. 월 6,500이죠. 작은 업장 중에는 대신 케이지 직원 둘을 교차 교육하고 기록 하나를 공유하는 곳도 있어요. 제대로 돌아가면 어느 쪽이든 보드는 받아들입니다. 어느 쪽인가요?”'),
        options: [
          { label: T('A full-time night supervisor on every shift', '모든 교대에 상근 야간 감독자'), fx: { comp: 15, cash: -6.5 }, reply: T('“The most expensive answer, and the easiest to audit.” Nina does the sum twice: sixty-five hundred a month the Lantern does not have this quarter.', '“가장 비싼 답이고, 감사하기 가장 쉬운 답이죠.” 니나가 숫자에 움찔하고 서명한다.'), who: 'helen' },
          { label: T('Cross-train two cashiers and share one log, reviewed every morning', '케이지 직원 둘 교차 교육, 매일 아침 검토하는 공유 기록 하나'), fx: { comp: 10, cash: -2 }, reply: T('“Cheaper, and it only works if someone reads the log every morning. I will check that it’s read.” A real choice, and now Lottie owns it.', '“더 싸고, 누군가 매일 아침 기록을 읽어야만 돌아가요. 읽는지 확인하겠습니다.” 진짜 선택이고, 이제 로티의 몫이다.'), who: 'helen' },
          { label: T('Keep things as they are and add a reminder on the cage computer', '지금처럼 두고 케이지 컴퓨터에 알림을 추가한다'), fx: { comp: -10 }, bad: T('A reminder is what the cage had in March, when the report was missed. A corrective plan has to change who checks the log, not add a pop-up.', '알림은 보고를 놓친 3월에도 있었다. 시정 계획은 팝업을 더하는 게 아니라 기록을 누가 확인하는지를 바꿔야 한다.'), reply: T('“A reminder is what you had in March.” Helen writes a sentence Lottie cannot read upside down.', '“알림은 3월에도 있었죠.” 헬렌이 로티가 거꾸로 읽을 수 없는 문장을 적는다.'), who: 'helen' },
        ] },
    ],
    judge: m => m.comp >= 75 && m.cash >= 0
      ? { ok: true, text: T('ID before cash, every report filed, nothing tipped off, and a corrective plan the Lantern can afford. Helen leaves at noon and does not come back for a long time.', '모든 보고는 제출됐고, 귀띔은 없었고, 랜턴이 감당할 수 있는 시정 계획. 헬렌은 정오에 떠나 오래 돌아오지 않는다.') }
      : m.cash < 0 ? { ok: false, text: T('Compliant, and the Lantern cannot pay for it: sixty-five hundred a month it does not have this quarter. A plan that works on paper and breaks the covenant is not a plan. Find the one that does both.', '규정은 지켰지만 랜턴이 감당하지 못한다: 이번 분기에 없는 월 6,500. 서류상 통하고 약정을 깨는 계획은 계획이 아니다. 둘 다 되는 것을 찾자.') }
      : { ok: false, text: T('The cage needs three things at once: the total of the gaming day, ID before cash, and silence about what gets reported. Then a plan that someone actually checks.', '케이지에는 세 가지가 동시에 필요하다: 게이밍 데이 합계, 현금 전에 신분증, 무엇을 보고하는지에 대한 침묵. 그리고 누군가 실제로 확인하는 계획.') },
  },

  // 52장 청문회
  p6c7: {
    meters: [{ key: 'board', label: T('Commission’s view', '위원회의 시선'), start: 45 }],
    beats: [
      { who: 'chair', text: T('“Miss Ashford. Your camera was dark for nine days before anyone told the Board. Why should we believe it will not happen again?”', '“애시퍼드 씨. 보드에 알리기 전까지 카메라가 9일 동안 꺼져 있었습니다. 다시는 그러지 않을 거라고 왜 믿어야 합니까?”'),
        options: [
          { label: T('“Because the problem was a repair that could sit in a drawer. We now repair first and budget after, and every malfunction goes to Enforcement the same day.”', '“문제는 서랍에 들어갈 수 있었던 수리였어요. 이제는 수리가 먼저고 예산은 나중이며, 모든 고장은 그날 집행국에 갑니다.”'), fx: { board: 25 }, reply: T('A commissioner on the left writes something down and underlines it. The chair nods slowly.', '왼쪽 위원이 뭔가 적고 밑줄을 긋는다. 의장이 천천히 고개를 끄덕인다.'), who: 'chair' },
          { label: T('“Because we have hired a full-time surveillance officer.”', '“상근 감시 요원을 채용했기 때문입니다.”'), fx: { board: 10 }, reply: T('“Staff helps. Staff was not the failure.” A fair answer to a different question.', '“인력은 도움이 되죠. 인력이 실패의 원인은 아니었습니다.” 다른 질문에 대한 괜찮은 대답이었다.'), who: 'chair' },
          { label: T('“Because the camera was the previous management’s decision. I’ve been here four months.”', '“카메라는 이전 경영진의 결정이었습니다. 저는 온 지 넉 달 됐어요.”'), fx: { board: -15 }, reply: T('Nina is sitting beside her. The chair looks at Nina, then back. “The licensee is the licensee, Miss Ashford.”', '니나가 옆에 앉아 있다. 의장이 니나를 보고, 다시 그녀를 본다. “면허 보유자는 면허 보유자입니다, 애시퍼드 씨.”'), who: 'chair', flag: ['nina', 'hurt'] },
        ] },
      { who: 'chair', text: T('“The stipulation asks for a cage supervisor on every shift and an independent compliance review each quarter for a year. That is expensive for a property your size. Do you object to any term?”', '“합의안은 모든 교대에 케이지 감독자, 1년간 분기마다 독립 준법 감사를 요구합니다. 그 규모 업장엔 비싼 조건이죠. 반대하는 조건이 있습니까?”'),
        options: [
          { label: T('“No objection. The reviews will tell you what I just told you, or they’ll tell me what I missed.”', '“반대 없습니다. 감사가 제가 방금 드린 말을 확인해 주거나, 제가 놓친 걸 알려 줄 겁니다.”'), fx: { board: 15 }, reply: T('“Noted.” The word sounds kinder than it looks on paper.', '“기록하겠습니다.” 서류에서 보이는 것보다 따뜻하게 들린다.'), who: 'chair' },
          { label: T('“We ask that the reviews be every six months instead of quarterly, to save cost.”', '“비용을 줄이도록 감사를 분기 대신 6개월마다로 해 주시길 요청합니다.”'), fx: { board: 0 }, reply: T('The chair checks with the Board’s counsel, who shakes her head. “The stipulation is what was negotiated.” Asking is allowed. It made you look like you were negotiating.', '의장이 보드 법률 고문과 확인하고, 고문은 고개를 젓는다. “합의안은 협상된 그대로입니다.” 요청은 할 수 있다. 협상하는 것처럼 보였을 뿐.'), who: 'chair' },
          { label: T('“We object to the fine. We reported ourselves.”', '“벌금에 반대합니다. 저희가 자진 신고했잖아요.”'), fx: { board: -20 }, reply: T('“The self-report is why the fine is twenty thousand and not something else.” The room goes quiet in a way Lottie will remember for a long time.', '“자진 신고했기 때문에 벌금이 다른 액수가 아니라 2만 달러인 겁니다.” 방이 조용해진다. 로티가 오래 기억할 조용함이다.'), who: 'chair' },
        ] },
      { who: 'chair', seconds: 30, text: T('“Ms. Castellano. You are the owner of record. Did you know the camera was dark?”', '“카스텔라노 씨. 기록상 소유주시죠. 카메라가 꺼진 걸 알고 계셨습니까?”'),
        options: [
          { label: T('Stay silent and let Nina answer for herself', '말하지 않고 니나가 직접 답하게 한다'), fx: { board: 15 }, reply: T('“Yes. The quote was four thousand dollars and I put it in a drawer. It was my decision.” The chair writes one word. Nina’s hands are steady.', '“네. 견적이 4천 달러였고 서랍에 넣었습니다. 제 결정이었어요.” 의장이 한 단어를 적는다. 니나의 손은 떨리지 않는다.'), who: 'nina', flag: ['nina', 'owned'] },
          { label: T('“We both knew. I should have pushed sooner.”', '“둘 다 알았어요. 제가 더 빨리 밀어붙였어야 했어요.”'), fx: { board: 10 }, reply: T('Generous, and partly true. The chair looks at Nina anyway. “The question was for Ms. Castellano.”', '너그럽고, 일부는 사실이다. 의장은 그래도 니나를 본다. “질문은 카스텔라노 씨에게 드린 겁니다.”'), who: 'chair' },
          { label: T('Answer for her: “She was covering shifts after the layoffs. It slipped.”', '대신 답한다: “해고 뒤로 근무를 메우느라 놓쳤어요.”'), fx: { board: -20 }, reply: T('It is kind, and it is an excuse in front of five commissioners. Nina says, quietly, “It didn’t slip. I decided.”', '다정하지만, 위원 다섯 앞에서는 변명이다. 니나가 조용히 말한다. “놓친 게 아니에요. 제가 정했어요.”'), who: 'nina', flag: ['nina', 'hurt'] },
        ] },
    ],
    judge: m => m.board >= 70
      ? { ok: true, text: T('You named what failed, accepted the terms, and let the owner answer for herself. Ownership, a plan already working, and no blame: that is what a Commission listens for.', '무엇이 실패했는지 말했고, 조건을 받아들였고, 주인이 직접 답하게 했다. 책임, 이미 돌아가는 계획, 남 탓 없음: 위원회가 듣는 건 그것이다.') }
      : { ok: false, text: T('The Commission listens for ownership: what failed, what you changed, and no blame. Arguing terms or answering for the owner makes the plan sound weaker than it is.', '위원회는 책임을 듣는다: 무엇이 실패했고, 무엇을 바꿨고, 누구 탓도 없는지. 조건을 다투거나 주인 대신 답하면 계획이 실제보다 약하게 들린다.') },
  },

  // 55장 콤프: 길디드 룸의 저녁
  p7c1: {
    meters: [{ key: 'read', label: T('Read on Richard', '리처드 읽기'), start: 40 }, { key: 'free', label: T('Kept off the felt ($k)', '펠트 밖에 둔 돈 ($k)'), start: 25 }],
    beats: [
      { who: 'richard', text: T('“Your birthday, Miss Ashford. A thousand a hand, sixty hands an hour, two hours, and we rate blackjack at two percent. What were you worth to us?”', '“생일 밤, 애시퍼드 씨. 판당 1천, 시간당 60판, 2시간, 그리고 우리는 블랙잭을 2퍼센트로 쳐요. 우리한테 얼마짜리였죠?”'),
        options: [
          { label: T('“Two thousand four hundred in theo. I lost fifty thousand because I played badly. The suite cost you less than the towels.”', '“띠오 2,400. 5만을 잃은 건 제가 엉망으로 쳤기 때문이고요. 스위트는 수건값보다 덜 드셨죠.”'), fx: { read: 15 }, reply: T('Richard puts his fork down. “Fremont Street teaches arithmetic. Good.” For the first time he looks at her and not past her.', '리처드가 포크를 내려놓는다. “프리몬트 스트리트는 산수를 가르치는군요. 좋아요.” 처음으로 그녀를 지나쳐서가 아니라 똑바로 본다.'), who: 'richard' },
          { label: T('“Fifty thousand dollars. That’s what I lost.”', '“5만 달러요. 제가 잃은 금액이에요.”'), fx: { read: -5 }, reply: T('“That is what you lost. It is not what you were worth.” He seems almost disappointed, which is its own kind of compliment.', '“그건 잃은 금액이죠. 값어치는 아니에요.” 거의 실망한 듯하다. 그것도 일종의 칭찬이다.'), who: 'richard' },
          { label: T('“Six hundred. At my real edge, half a percent, not two.”', '“600이요. 제 실제 엣지인 0.5퍼센트로 치면요, 2퍼센트가 아니라.”'), fx: { read: 5 }, reply: T('“If you had played well, yes. You did not, that night.” Right arithmetic, wrong night: the rating is about how a player actually plays.', '“잘 쳤다면, 그렇죠. 그날 밤은 아니었어요.” 계산은 맞고, 밤이 틀렸다. 레이팅은 손님이 실제로 어떻게 치는가다.'), who: 'richard' },
        ] },
      { who: 'richard', text: T('“The Gilded Invitational, next month. Sixty players, three hundred thousand in prizes. Your entry is on me.” He slides a card across the linen: ten-thousand-dollar entry, waived. In small print: invited players must hold twenty-five thousand in front money or an approved credit line.', '“다음 달 길디드 인비테이셔널. 선수 60명, 상금 30만. 참가비는 제가 내죠.” 그가 리넨 위로 카드를 민다: 1만 달러 참가비 면제. 작은 글씨: 초대 선수는 2만 5천 달러의 예치금이나 승인된 크레딧 라인을 갖춰야 한다.'),
        options: [
          { label: T('“The entry is free. The door into it costs twenty-five thousand.”', '“참가는 공짜. 들어가는 문이 2만 5천이네요.”'), fx: { read: 12 }, reply: T('“Victor can help you with the door. That is what hosts are for.” He smiles. She has read the card, and he knows she has.', '“문은 빅터가 도와드릴 수 있죠. 호스트가 그러라고 있는 겁니다.” 그가 웃는다. 그녀가 카드를 읽었고, 그도 그걸 안다.'), who: 'richard' },
          { label: T('“I’ll put up the Stake as front money. It’s just sitting there.”', '“스테이크를 예치금으로 걸게요. 그냥 놀고 있는 돈이니까.”'), fx: { read: -5, free: -25 }, reply: T('“Splendid.” Too quickly. Front money on deposit at the cage is a bankroll one walk away from the felt, every hour of the tournament.', '“훌륭하군요.” 너무 빠르다. 케이지에 맡긴 예치금은 토너먼트 내내 펠트에서 몇 걸음 떨어진 판돈이다.'), who: 'richard', flag: ['stake', 'deposited'] },
          { label: T('“Ask Victor for a credit line, then. I won’t draw on it.”', '“그럼 빅터에게 크레딧 라인을 부탁할게요. 안 쓸 거예요.”'), fx: { read: -10, free: -25 }, reply: T('Victor appears with the application before dessert, as if he had been holding it. A signed line is a marker one signature away.', '디저트 전에 빅터가 신청서를 들고 나타난다. 들고 기다렸던 것처럼. 서명한 라인은 서명 한 번이면 마커다.'), who: 'victor', flag: ['victor', 'line'] },
        ] },
      { who: 'victor', text: T('Dessert. Victor bends to her ear. “If you’d like, the suite upstairs is yours for the week of the tournament. And a little free play, ten thousand, to warm up.”', '디저트. 빅터가 귀에 대고 속삭인다. “원하시면 토너먼트 주간 동안 위층 스위트를 쓰세요. 몸 풀기용 프리 플레이도 조금, 1만 정도.”'),
        options: [
          { label: T('“What theo do you need from me for that, Victor?”', '“그걸 받으려면 제 띠오가 얼마여야 하죠, 빅터?”'), fx: { read: 12 }, reply: T('A pause, then the honest number, because she asked it in his language: “About four hours a day at five hundred.” The suite has a price after all.', '잠시 뒤, 정직한 숫자. 그의 언어로 물었으니까. “하루 네 시간, 판당 500 정도.” 스위트에도 결국 가격이 있다.'), who: 'victor' },
          { label: T('“The suite yes, the free play no.”', '“스위트는 받고, 프리 플레이는 됐어요.”'), fx: { read: 4 }, reply: T('Reasonable. A suite costs them housekeeping on an empty night; it also puts her bed forty floors above a casino for a week.', '합리적이다. 빈 방 스위트는 그들에게 청소비뿐이다. 동시에 일주일 동안 카지노 40층 위에서 자게 된다.'), who: 'victor' },
          { label: T('“Both, thank you. It’s comped.”', '“둘 다 고마워요. 콤프잖아요.”'), fx: { read: -12, free: -10 }, reply: T('“Of course.” Ten thousand in free play is ten thousand that has to be bet, at his tables, before it is anything.', '“물론이죠.” 1만 프리 플레이는 뭐라도 되기 전에 그의 테이블에서 걸어야 하는 1만이다.'), who: 'victor' },
        ] },
    ],
    judge: m => m.read >= 70 && m.free >= 15
      ? { ok: true, text: T('Every offer priced in theo before you answered it, and nothing signed or deposited. A comp is the house giving back part of what it expects you to lose; knowing that number is the whole defense.', '대답하기 전에 모든 제안을 띠오로 값매겼고, 서명도 예치도 없었다. 콤프는 하우스가 당신이 잃을 거라 예상하는 돈의 일부를 돌려주는 것이다. 그 숫자를 아는 게 방어의 전부다.') }
      : m.free < 15 ? { ok: false, text: T('A comfortable evening that ends with money on deposit or a signed line forty floors below her bed. The invitation was free; the door was the price.', '편안한 저녁이 예치금이나 서명한 라인으로 끝났다. 침대 40층 아래에. 초대는 공짜였고, 문이 가격이었다.') }
      : { ok: false, text: T('Richard enjoyed the dinner more than you did. Price every offer in theo before you answer it.', '리처드가 당신보다 저녁을 더 즐겼다. 대답하기 전에 모든 제안을 띠오로 값매기자.') },
  },

  // 64장 옥상: 조이와 플로어 돌기
  p8c1: {
    meters: [{ key: 'care', label: T('Floor ready', '플로어 준비'), start: 30 }, { key: 'budget', label: T('Training budget ($k)', '교육 예산 ($k)'), start: 7 }],
    beats: [
      { who: 'joy', text: T('By the ATM. A woman in scrubs takes out three hundred, walks to the slots, and comes back eight minutes later for three hundred more. The helpline card on the ATM still shows the old number.', '현금 인출기 옆. 간호복 차림 여성이 300을 뽑아 슬롯으로 가더니, 8분 뒤 300을 더 뽑으러 돌아온다. 인출기 옆 상담 카드에는 아직 예전 번호가 있다.'),
        options: [
          { label: T('Replace the cards with the new 1-800-MY-RESET number on every ATM tonight, and leave her alone', '오늘 밤 모든 인출기 카드를 새 번호 1-800-MY-RESET으로 바꾸고, 그분은 그냥 둔다'), fx: { care: 20, budget: -1 }, reply: T('Joy nods. “The sign is the job. Watching her is not; we don’t diagnose customers.” The new cards go up before ten.', '조이가 고개를 끄덕인다. “안내가 우리 일이에요. 그분을 지켜보는 건 아니고요. 우리는 손님을 진단하지 않아요.” 10시 전에 새 카드가 붙는다.'), who: 'joy' },
          { label: T('Walk over and ask her, kindly, whether she’s all right', '다가가 다정하게 괜찮으냐고 묻는다'), fx: { care: 5 }, bad: T('The old number was still on every ATM card. Regulation 5.170 requires current helpline material where people get money; the floor walk was for fixing that, not for checking on one guest.', '모든 인출기 카드에 예전 번호가 남아 있었다. 규정 5.170은 돈을 뽑는 곳에 최신 상담 안내를 요구한다. 플로어 돌기는 그걸 고치려는 것이지, 손님 한 명을 살피려는 게 아니었다.'), reply: T('She stiffens. “I’m fine. I work nights.” Joy, afterward: “Kind, and you put her on the spot. Training is about knowing the signs and where help is. Make the help easy to find.”', '그녀가 굳는다. “괜찮아요. 야간 근무해요.” 나중에 조이: “다정했지만 곤란하게 만들었어요. 교육은 징후와 도움이 어디 있는지 아는 거예요. 도움을 찾기 쉽게 만들어요.”'), who: 'joy' },
          { label: T('Ask the cage to stop her from withdrawing more', '케이지에 더 인출하지 못하게 막아 달라고 한다'), fx: { care: -10 }, bad: T('The cage cannot bar a customer who has not asked, and the old helpline number stayed on the ATMs. Make the help easy to find; let the customer choose the self-limit.', '케이지는 요청하지 않은 손님을 막을 수 없고, 인출기에는 예전 번호가 그대로 남았다. 도움을 찾기 쉽게 하고, 자기 제한은 손님이 고르게.'), reply: T('Carmen shakes her head. “We can’t bar a customer who hasn’t asked. If she signs the self-limit form, then yes, in writing.” The tool exists; it belongs to her.', '카르멘이 고개를 젓는다. “요청하지 않은 손님을 막을 순 없어요. 자기 제한 서류에 서명하면, 그땐 서면으로 돼요.” 도구는 있다. 그녀의 것이다.'), who: 'carmen' },
        ] },
      { who: 'carmen', text: T('At the cage, a regular named Mr. Ortiz: “My wife says I have to stop cashing checks here. Can you do that? Just checks. I still want to come for the buffet.”', '케이지에 단골 오르티스 씨: “아내가 여기서 수표 바꾸는 걸 그만두래요. 그거 되나요? 수표만요. 뷔페는 계속 오고 싶어서.”'),
        options: [
          { label: T('Give him the self-limit form for check cashing, explain it, and let him sign it if he wants', '수표 교환 자기 제한 서류를 드리고 설명한 뒤, 원하시면 서명하게 한다'), fx: { care: 20 }, reply: T('He reads it twice and signs. Carmen files it and flags his card. “Buffet’s still on Tuesday,” she tells him, and he laughs.', '두 번 읽고 서명한다. 카르멘이 서류를 넣고 카드에 표시한다. “뷔페는 화요일 그대로예요.” 그가 웃는다.'), who: 'carmen', flag: ['ortiz', 'signed'] },
          { label: T('Tell him you’ll just remember not to cash his checks', '수표는 안 바꿔 드리도록 기억해 두겠다고 한다'), fx: { care: 0 }, reply: T('Carmen: “Remember on whose shift? The program has to be in writing so every cashier honors it.” A promise is not a program.', '카르멘: “누구 근무 때 기억해요? 모든 직원이 지키려면 서면이어야 해요.” 약속은 제도가 아니다.'), who: 'carmen' },
          { label: T('Suggest he bar himself from the whole casino to be safe', '안전하게 카지노 전체 출입을 막으시라고 권한다'), fx: { care: 6 }, bad: T('He asked for one thing and left with nothing signed. The self-limit program is the customer’s choice: offer what it does, then let him sign for what he wants.', '그는 하나를 부탁했고 아무것도 서명하지 못하고 떠났다. 자기 제한 제도는 손님의 선택이다: 무엇을 하는지 알려 주고, 원하는 것에 서명하게 하자.'), reply: T('He frowns. “I didn’t ask for that.” Offer what the program does, and let the customer choose what to sign.', '그가 얼굴을 찌푸린다. “그걸 부탁한 건 아닌데.” 제도가 할 수 있는 걸 알려 주고, 무엇에 서명할지는 손님이 고른다.'), who: 'carmen' },
        ] },
      { who: 'joy', text: T('“Last thing. Training. The Board wants every employee who deals with customers in the gaming area trained on the signs and the help. Who do we put through it first?”', '“마지막. 교육이요. 보드는 게이밍 구역에서 손님을 상대하는 모든 직원에게 징후와 도움을 교육하라고 해요. 누구부터 시킬까요?”'),
        options: [
          { label: T('Everyone on the floor: dealers, cage, slot techs, cocktail servers', '플로어 전원: 딜러, 케이지, 슬롯 기술자, 칵테일 서버'), fx: { care: 20, budget: -6 }, reply: T('“Servers too?” “They see more than anyone.” Joy books four sessions and adds one for herself.', '“서버도요?” “누구보다 많이 보잖아요.” 조이가 교육 네 번을 잡고, 자기 것도 하나 넣는다.'), who: 'joy' },
          { label: T('Managers first, then they teach their teams', '관리자부터, 그다음 그들이 팀을 가르친다'), fx: { care: 4, budget: -2 }, reply: T('It is cheaper and slower, and the dealers working Friday will not hear it for a month.', '더 싸고 더 느리다. 금요일 근무 딜러들은 한 달 동안 못 듣는다.'), who: 'joy' },
          { label: T('Security, since they deal with problems', '문제를 다루는 보안팀'), fx: { care: 3, budget: -1 }, reply: T('Security is not who sees a customer reach for the ATM the third time. The rule is about everyone who deals with patrons on the floor.', '인출기에 세 번째 손을 뻗는 손님을 보는 건 보안팀이 아니다. 규정은 플로어에서 손님을 상대하는 모두다.'), who: 'joy' },
        ] },
    ],
    judge: m => m.care >= 75 && m.budget >= 0
      ? { ok: true, text: T('New cards on every ATM, a signed self-limit form in the file, and training booked for everyone on the floor. Joy: “Now invite them.”', '모든 인출기에 새 카드, 서류철엔 서명한 자기 제한 양식, 플로어 전원 교육 예약. 조이: “이제 초대해요.”') }
      : { ok: false, text: T('Good intentions, uneven floor. Signs where people get money, a program in writing that the customer chooses, and training for everyone who deals with patrons.', '마음은 좋았지만 플로어는 고르지 않다. 돈을 뽑는 곳에 안내, 손님이 고르는 서면 제도, 손님을 상대하는 모두의 교육.') },
  },

  // 65장 처음 온 사람들의 밤: 손님에게 테이블 골라 주기
  p8c2: {
    meters: [{ key: 'fit', label: T('Guests well matched', '손님 맞춤'), start: 0 }],
    beats: [
      { who: 'narr', text: T('Mrs. Kim, 68, retired teacher: “I have sixty dollars and three hours, and I want to sit down and talk to people.”', '김 여사, 68세, 은퇴 교사: “60달러와 세 시간이 있어요. 앉아서 사람들이랑 얘기하고 싶어요.”'),
        options: [
          { label: T('$1 bingo cards in the lounge: about $6 an hour', '라운지의 $1 빙고 카드: 시간당 약 $6'), fx: { fit: 25 }, reply: T('Three hours, about eighteen dollars of expected cost, and a table of regulars who adopt her by the second game.', '세 시간, 기대 비용 약 18달러, 그리고 둘째 게임쯤 그녀를 받아 주는 단골 테이블.'), who: 'narr' },
          { label: T('$5 blackjack at 3:2: about $2 an hour if she plays basic strategy', '3:2 $5 블랙잭: 기본 전략이면 시간당 약 $2'), fx: { fit: 15 }, reply: T('Cheaper per hour, and sixty dollars is only twelve bets; one bad shoe ends her night in forty minutes.', '시간당은 더 싸지만, 60달러는 베팅 열두 번뿐이다. 나쁜 슈 하나면 40분 만에 밤이 끝난다.'), who: 'narr' },
          { label: T('Penny slots at 50¢ a spin: she can sit as long as she likes', '스핀당 50센트 페니 슬롯: 원하는 만큼 앉아 있을 수 있다'), fx: { fit: 0 }, reply: T('Fifty cents, six hundred spins an hour, nine percent hold: about twenty-seven dollars an hour. Her sixty lasts a little over two hours, alone at a screen.', '50센트, 시간당 600번, 보유율 9퍼센트: 시간당 약 27달러. 60달러는 화면 앞에서 혼자 두 시간 조금 넘게 간다.'), who: 'narr' },
        ] },
      { who: 'narr', text: T('Marcus, 24, nurse, two hundred dollars: “I want the one where people cheer. And I want to actually have a chance.”', '마커스, 24세, 간호사, 200달러: “사람들이 환호하는 거요. 그리고 진짜로 승산이 있었으면 좋겠어요.”'),
        options: [
          { label: T('$5 craps, pass line with full odds: under 0.5% on the total bet', '$5 크랩스, 패스 라인에 풀 오즈: 전체 베팅 대비 0.5% 미만'), fx: { fit: 25 }, reply: T('Thirty-odd decisions an hour on the line, a crowd, and the best bet in the house. Otis shows him where to put the odds.', '라인에서 시간당 결정 서른 번 남짓, 사람들, 하우스 최고의 베팅. 오티스가 오즈를 어디 놓는지 보여 준다.'), who: 'otis' },
          { label: T('$5 craps, but the field and the hardways because they hit more', '$5 크랩스, 하지만 자주 맞는 필드와 하드웨이'), fx: { fit: 5 }, reply: T('Loud, fun, and about three to eleven percent. Same crowd, many times the price.', '시끄럽고 재밌고, 약 3~11퍼센트. 같은 사람들, 몇 배의 가격.'), who: 'otis' },
          { label: T('Roulette, red or black, so the odds are almost even', '룰렛 빨강·검정, 거의 반반이니까'), fx: { fit: 3 }, reply: T('5.26% on a double-zero wheel: “almost even” costs more than ten times the pass line with odds, and nobody cheers at roulette.', '더블 제로 휠 5.26%: ‘거의 반반’이 오즈 붙인 패스 라인의 열 배가 넘는다. 그리고 룰렛에선 아무도 환호하지 않는다.'), who: 'narr' },
        ] },
      { who: 'narr', text: T('The man in the fishing hat, after his penny-slot math: “Fine. I still like machines. What should I play instead?”', '페니 슬롯 계산 뒤의 낚시 모자 아저씨: “좋아요. 그래도 난 기계가 좋아요. 대신 뭘 칠까요?”'),
        options: [
          { label: T('25¢ 9/6 Jacks or Better, five coins, with the hold chart: about $4 an hour', '25센트 9/6 잭스 오어 베터, 5코인, 홀드 표와 함께: 시간당 약 $4'), fx: { fit: 25 }, reply: T('A dollar and a quarter a hand, six hundred hands an hour, about half a percent: four dollars an hour, and something to think about on every hand.', '판당 1.25달러, 시간당 600판, 약 0.5퍼센트: 시간당 4달러, 그리고 매 판 생각할 거리.'), who: 'dave' },
          { label: T('The same penny machine at one line instead of fifty', '같은 페니 기계를 50줄 대신 1줄로'), fx: { fit: 5 }, reply: T('Cheaper, and the hold stays twelve percent; he just loses slower.', '더 싸다. 보유율은 그대로 12퍼센트, 천천히 잃을 뿐.'), who: 'narr' },
          { label: T('$1 Deuces Wild at the Big Top, since Deuces is a good game', '빅 톱의 $1 듀스 와일드, 듀스는 좋은 게임이니까'), fx: { fit: 5 }, reply: T('That one is the 25-15-9-4-4-3 table: 98.91%, and five dollars a hand. Deuces is a good game only with the full-pay glass.', '그건 25-15-9-4-4-3 배당표다: 98.91%, 판당 5달러. 듀스는 풀페이 유리판일 때만 좋은 게임이다.'), who: 'dave' },
        ] },
      { who: 'narr', seconds: 25, text: T('A couple on their honeymoon, five hundred dollars, one night: “We want to play together, at the same table, and not lose it all in an hour.”', '신혼부부, 500달러, 하룻밤: “같은 테이블에서 같이 치고 싶어요. 한 시간 만에 다 잃지 않고요.”'),
        options: [
          { label: T('$10 mini-baccarat, both on Banker: about $9 an hour each', '$10 미니 바카라, 둘 다 뱅커: 각자 시간당 약 $9'), fx: { fit: 22 }, reply: T('Ten dollars, about eighty hands an hour, 1.06%: under nine dollars an hour each, side by side, nothing to learn but where to put the chip.', '10달러, 시간당 약 80판, 1.06%: 각자 시간당 9달러 아래, 나란히, 칩 놓는 곳 말고는 배울 것도 없다.'), who: 'narr' },
          { label: T('$10 blackjack at the 3:2 table, sharing one spot', '3:2 $10 블랙잭, 한 자리를 같이'), fx: { fit: 20 }, reply: T('Sharing a spot halves the speed and they argue about every sixteen. Cheap, and very married.', '한 자리를 나누면 속도가 절반이고 16마다 다툰다. 싸고, 아주 부부답다.'), who: 'narr' },
          { label: T('The Big Six wheel, since it’s easy and festive', '쉽고 흥겨운 빅 식스 휠'), fx: { fit: 4 }, reply: T('Easy, festive and 11 to 24 percent. At five dollars a spin, their five hundred is an evening only if the wheel is slow.', '쉽고 흥겹고 11~24퍼센트. 스핀당 5달러면, 휠이 느릴 때만 500달러가 하룻밤이 된다.'), who: 'narr' },
        ] },
    ],
    judge: m => m.fit >= 80
      ? { ok: true, text: T('Four guests, four games that fit their money, their time and what they wanted from the night. The man in the fishing hat takes a hold chart home.', '손님 넷, 각자의 돈과 시간과 그날 밤 원하는 것에 맞는 게임 넷. 낚시 모자 아저씨가 홀드 표를 집에 가져간다.') }
      : { ok: false, text: T('Cheap per hour is not the whole answer: fit the bankroll, the time and what the person came for, then pick the lowest price among those.', '시간당 싸기만 하면 다가 아니다. 판돈, 시간, 그 사람이 원하는 것에 맞추고, 그 안에서 가장 싼 것을.') },
  },

  // 69장 초대장: 라이선스 청문회
  p8c6: {
    meters: [{ key: 'suit', label: T('Suitability', '적격성'), start: 40 }],
    beats: [
      { who: 'helen', text: T('Before the hearing, Helen Park reviews the application with Lottie. “Section nine: credit history with gaming establishments. The marker from your birthday. Repaid early. Do you list it?”', '청문회 전, 헬렌 박이 로티와 신청서를 검토한다. “9항: 카지노 크레딧 이력. 생일 밤의 마커. 기한 전에 상환. 적을 건가요?”'),
        options: [
          { label: T('“Yes. The marker, the amount, the date and how I paid it.”', '“네. 마커, 금액, 날짜, 그리고 어떻게 갚았는지.”'), fx: { suit: 25 }, reply: T('“Good. We had already found it. We always find it. The question was whether you would tell us.”', '“좋아요. 우리는 이미 찾았어요. 언제나 찾죠. 문제는 당신이 말할지였어요.”'), who: 'helen', flag: ['marker', 'disclosed'] },
          { label: T('“It was repaid. Does it still count?”', '“갚은 건데, 그래도 들어가요?”'), fx: { suit: 8 }, reply: T('“It counts. It also helps you, if you list it.” She waits while Lottie writes it in.', '“들어가요. 적으면 오히려 도움이 되고요.” 로티가 써 넣는 동안 기다린다.'), who: 'helen', flag: ['marker', 'disclosed'] },
          { label: T('“It was personal, and it’s paid. I’d rather leave it off.”', '“개인적인 일이고 다 갚았어요. 빼고 싶어요.”'), fx: { suit: -30 }, reply: T('Helen closes the folder. “Omissions are the most common reason applications fail. Not the marker. The omission.”', '헬렌이 서류철을 덮는다. “누락이 신청이 떨어지는 가장 흔한 이유예요. 마커가 아니라 누락이요.”'), who: 'helen' },
        ] },
      { who: 'helen', text: T('“Section twelve: source of funds for your five percent. Where is the money coming from?”', '“12항: 5퍼센트 지분 자금의 출처. 돈은 어디서 나와요?”'),
        options: [
          { label: T('“My tournament prize and a year of wages, with the bank statements.”', '“토너먼트 상금과 1년치 급여, 은행 내역서와 함께요.”'), fx: { suit: 20 }, reply: T('Helen checks the statements against the tax form the Aurelian issued for the prize and the payroll records. Every dollar has a paper trail.', '헬렌이 내역서를 아우렐리안이 상금에 발행한 세금 서류, 급여 기록과 대조한다. 모든 달러에 서류가 있다.'), who: 'helen' },
          { label: T('“Part of it is a gift from my father.”', '“일부는 아버지가 주신 선물이에요.”'), fx: { suit: 5 }, reply: T('“Then your father becomes part of the investigation, his holdings in New Jersey included.” Allowed. It also makes the license partly his story.', '“그럼 아버지가 조사 대상이 돼요. 뉴저지 자산까지 포함해서.” 허용된다. 그리고 라이선스가 일부 그의 이야기가 된다.'), who: 'helen' },
          { label: T('“Nina is lending it to me against my future share.”', '“니나가 제 미래 지분을 담보로 빌려줘요.”'), fx: { suit: -5 }, reply: T('“A loan from the existing owner to buy her own shares is a structure the Board will look at very closely.” Not illegal. Complicated, on the record.', '“기존 소유주가 자기 지분을 사라고 빌려주는 구조는 보드가 아주 자세히 볼 거예요.” 불법은 아니다. 기록상 복잡할 뿐.'), who: 'helen' },
        ] },
      { who: 'chair', text: T('“Ms. Ashford, your family owns two casinos on the Boardwalk. Why do you want five percent of a downtown property with fourteen tables?”', '“애시퍼드 씨, 가족이 보드워크에 카지노 두 곳을 갖고 있죠. 왜 테이블 열네 개짜리 다운타운 업장 5퍼센트를 원합니까?”'),
        options: [
          { label: T('“Because I didn’t inherit it. I learned it from the cage up, and I want to own the part I helped build: a floor where every game shows its price.”', '“물려받지 않았으니까요. 케이지부터 배웠고, 제가 만든 부분을 갖고 싶어요: 모든 게임이 가격을 보여 주는 플로어.”'), fx: { suit: 15 }, reply: T('One commissioner smiles at “from the cage up.” The chair calls the vote.', '위원 한 명이 ‘케이지부터’에서 웃는다. 의장이 표결에 부친다.'), who: 'chair' },
          { label: T('“Because it’s a good investment. Downtown is growing.”', '“좋은 투자니까요. 다운타운이 성장하고 있어요.”'), fx: { suit: 5 }, reply: T('A reasonable answer from anyone. The Commission is not judging the investment; it is judging the applicant.', '누구라도 할 수 있는 합리적 대답. 위원회는 투자가 아니라 신청자를 심사한다.'), who: 'chair' },
          { label: T('“Because Meridian wanted it, and I wanted them not to have it.”', '“메리디안이 원했고, 저는 그들이 갖지 못하길 원했으니까요.”'), fx: { suit: -15 }, reply: T('True, and it sounds like a feud on the record. The chair lets it sit for a moment before moving on.', '사실이고, 기록상으로는 원한처럼 들린다. 의장이 잠시 그 말을 두었다가 넘어간다.'), who: 'chair' },
        ] },
    ],
    judge: m => m.suit >= 80
      ? { ok: true, text: T('Everything disclosed, every dollar traced, and a reason in your own words. A suitability hearing is not asking whether you are perfect; it asks whether you told them everything.', '모두 공개했고, 모든 달러를 추적할 수 있고, 이유는 자기 말로. 적격성 심사는 완벽한지를 묻지 않는다. 전부 말했는지를 묻는다.') }
      : { ok: false, text: T('Omissions and complicated money slow a license down more than an old marker ever could. Disclose everything; show where every dollar came from; tell them why in your own words.', '누락과 복잡한 자금은 오래된 마커보다 라이선스를 훨씬 늦춘다. 모두 공개하고, 모든 달러의 출처를 보이고, 이유는 자기 말로.') },
  },

  // 71장 일어서기: 공항 가는 차 안, 다음 사람의 냅킨
  p8c8: {
    meters: [{ key: 'safe', label: T('Plan holds', '계획의 힘'), start: 30 }, { key: 'fun', label: T('Still a fun night', '여전히 즐거운 밤'), start: 50 }],
    beats: [
      { who: 'nina', text: T('Five in the morning, Nina’s car, the airport road. “Write one for Alex’s sister. First trip, next month. She has fifteen hundred in savings and rent due on the first. What’s line one?”', '새벽 5시, 니나의 차, 공항 가는 길. “알렉스 누나 것도 하나 써 줘. 첫 여행, 다음 달. 저축 1,500에 1일에 월세가 나가. 첫 줄은?”'),
        options: [
          { label: T('Bring $200 in cash: money she could lose and still pay rent', '현금 $200: 잃어도 월세를 낼 수 있는 돈'), fx: { safe: 25, fun: 0 }, reply: T('“Two hundred. Written in pen.” Nina nods at the road.', '“200. 펜으로.” 니나가 도로를 보며 고개를 끄덕인다.'), who: 'nina' },
          { label: T('Bring $500, so a bad first hour doesn’t end the trip', '$500, 첫 한 시간이 나빠도 여행이 끝나지 않게'), fx: { safe: 10, fun: 10 }, bad: T('Five hundred is a third of her savings with rent due on the first. The budget line is money she could lose and still pay rent.', '500은 1일에 월세가 나가는데 저축의 3분의 1이다. 예산 줄은 잃어도 월세를 낼 수 있는 돈이다.'), reply: T('“Five hundred is a third of her savings.” Reasonable for the trip, harder for the rent.', '“500은 저축의 3분의 1이야.” 여행엔 합리적이고, 월세엔 빠듯하다.'), who: 'nina' },
          { label: T('“It’s her trip. She decides on the night.”', '“그녀의 여행이야. 그날 밤에 정하게.”'), fx: { safe: -15, fun: 5 }, bad: T('A plan decided on the night is not a plan. That was the birthday.', '그날 밤에 정하는 계획은 계획이 아니다. 생일 밤이 그랬다.'), reply: T('“That’s how your birthday went.” She doesn’t say it unkindly.', '“네 생일 밤이 그랬지.” 모질게 말하지는 않는다.'), who: 'nina' },
        ] },
      { who: 'nina', text: T('“Line two: where and how much a hand?”', '“둘째 줄: 어디서, 한 판에 얼마?”'),
        options: [
          { label: T('$5 at a 3:2 table downtown: about $2 an hour, forty bets of cushion', '다운타운 3:2 $5: 시간당 약 $2, 베팅 마흔 번의 여유'), fx: { safe: 20, fun: 10 }, reply: T('“And she can talk to the dealer.” Cheap, slow, sociable.', '“딜러랑 얘기도 할 수 있고.” 싸고, 느리고, 어울리기 좋다.'), who: 'nina' },
          { label: T('$5 craps on the pass line with odds, for the crowd', '사람들 때문에, 패스 라인에 오즈 붙인 $5 크랩스'), fx: { safe: 15, fun: 20 }, reply: T('“Loud, cheap, and the best bet in the house. She’ll come home hoarse.” The odds swing more, and she will love it.', '“시끄럽고 싸고 하우스 최고의 베팅. 목이 쉬어서 오겠네.” 오즈 때문에 출렁임은 크지만 그녀는 좋아할 것이다.'), who: 'nina' },
          { label: T('Penny slots, so the money lasts', '돈이 오래가게 페니 슬롯'), fx: { safe: -5, fun: 5 }, bad: T('A dollar fifty a spin at six hundred spins an hour is about a hundred dollars an hour. Lasting is not cheap; the napkin needs a cheap game.', '스핀당 1.50, 시간당 600번이면 시간당 약 100달러. 오래가는 건 싼 게 아니다. 냅킨엔 싼 게임이 필요하다.'), reply: T('“At a dollar fifty a spin? That’s a hundred an hour.” Lasting is not the same as cheap.', '“스핀당 1.50에? 시간당 100이야.” 오래가는 것과 싼 건 다르다.'), who: 'nina' },
        ] },
      { who: 'nina', text: T('“Line three: when does she stop?”', '“셋째 줄: 언제 멈춰?”'),
        options: [
          { label: T('At −$200, at +$150, or at midnight, whichever comes first', '−$200, +$150, 아니면 자정, 먼저 오는 쪽'), fx: { safe: 20, fun: 5 }, reply: T('“A win line too. Most people forget that one.”', '“이익 선까지. 다들 그걸 잊어.”'), who: 'nina' },
          { label: T('When the $200 is gone; no other line, so she can enjoy a hot streak', '$200이 다 떨어지면. 다른 선은 없이, 운이 좋을 땐 즐기게'), fx: { safe: 5, fun: 15 }, bad: T('A napkin with only a loss line leaves every win on the table. Write where you stop when it goes well, too.', '손실 선만 있는 냅킨은 딴 돈을 전부 테이블에 남긴다. 잘될 때 멈출 곳도 쓰자.'), reply: T('“So if she’s up five hundred at two in the morning, the plan says keep going.” A loss line alone leaves the win on the table.', '“그럼 새벽 2시에 500 앞서 있으면 계획은 계속 치라는 거네.” 손실 선만 있으면 딴 돈이 테이블에 남는다.'), who: 'nina' },
          { label: T('After two hours, whatever happens', '무슨 일이 있어도 두 시간 뒤'), fx: { safe: 12, fun: 0 }, reply: T('“Time is a good line. Money is a better one. Both is best.”', '“시간도 좋은 선이야. 돈이 더 좋고. 둘 다가 최고.”'), who: 'nina' },
        ] },
      { who: 'nina', seconds: 20, text: T('“Last line. The host offers her a marker, or the ATM is right there. What does the napkin say?”', '“마지막 줄. 호스트가 마커를 내밀거나, 인출기가 바로 옆이야. 냅킨엔 뭐라고 써?”'),
        options: [
          { label: T('No markers, no ATM, cards stay in the hotel safe', '마커 없음, 인출기 없음, 카드는 호텔 금고에'), fx: { safe: 20, fun: 0 }, reply: T('“The safe. That’s the line I’d have needed.” Nina is quiet for a mile.', '“금고. 내가 필요했던 줄이 그거야.” 니나가 1마일 동안 말이 없다.'), who: 'nina' },
          { label: T('Debit card only, for emergencies', '직불 카드만, 비상용'), fx: { safe: 0, fun: 5 }, bad: T('Every ATM in a casino is an emergency at one in the morning. No cards on the floor at all.', '새벽 1시엔 카지노의 모든 인출기가 비상이다. 플로어엔 카드 없이.'), reply: T('“Every ATM in a casino is an emergency at one in the morning.”', '“새벽 1시엔 카지노의 모든 인출기가 비상이야.”'), who: 'nina' },
          { label: T('A marker only if she’s winning', '이기고 있을 때만 마커'), fx: { safe: -15, fun: 5 }, bad: T('A napkin with a marker on it is a napkin with no last line. No credit, no ATM: that line is the one that holds when the others bend.', '마커가 적힌 냅킨은 마지막 줄이 없는 냅킨이다. 크레딧 없음, 인출기 없음: 다른 줄이 휘어도 버티는 건 그 줄이다.'), reply: T('“Nobody asks for a marker while they’re winning.”', '“이기고 있을 때 마커를 달라는 사람은 없어.”'), who: 'nina' },
        ] },
    ],
    judge: m => m.safe >= 75 && m.fun >= 50
      ? { ok: true, text: T('Four lines on a napkin from the Jade Pavilion bar: a budget she can lose, a cheap game she will enjoy, a written place to stop, and no way to borrow. Nina folds it into the glove box.', '제이드 파빌리온 바 냅킨 위의 네 줄: 잃어도 되는 예산, 즐길 싼 게임, 적어 둔 멈출 곳, 빌릴 길 없음. 니나가 접어서 글러브 박스에 넣는다.') }
      : m.safe < 75 ? { ok: false, text: T('A nice night, written by someone who hopes it goes well. A napkin is for the moment it doesn’t: a budget she can lose, a cheap game, a loss line and a win line, and no credit.', '잘되길 바라는 사람이 쓴 즐거운 밤. 냅킨은 잘 안 될 때를 위한 것이다: 잃어도 되는 예산, 싼 게임, 손실 선과 이익 선, 크레딧 없음.') }
      : { ok: false, text: T('Safe, and so tight she won’t enjoy it, and a plan nobody enjoys is a plan nobody keeps. Leave room for the fun part.', '안전하지만 너무 빡빡해서 즐겁지 않다. 아무도 즐기지 않는 계획은 아무도 지키지 않는다. 즐거운 부분의 자리를 남기자.') },
  },
};
