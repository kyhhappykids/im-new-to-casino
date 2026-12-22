#!/usr/bin/env python3
"""7부 그림 목록과 키트: 로티 E 시트 1 + 스탠딩 6, 아마라·엘리엇 스탠딩 8, 시드니·아버지 스탠딩 4, 배경 5, CG 8, 챕터 카드 9 = 41장.
python3 tools/art_kit_phase7.py  →  docs/art/phase7/image_list.csv (게임 목록) + docs/art/step8/ (그리는 사람용 키트)
납품은 WebP 또는 PNG. tools/art_intake.py가 WebP로 맞춘다.
"""
import csv, os, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P1 = {r['id']: r for r in csv.DictReader(open(os.path.join(ROOT, 'docs/art/phase1/image_list.csv'), encoding='utf-8-sig'))}
STYLE = P1['14_dusty-sheetA']['prompt'].split('#1E5E3A. ')[0] + '#1E5E3A. '
HANDS = ' Hands anatomically correct: five fingers each, thumb on the inner side of the hand; when a hand makes a fist, the thumb wraps across the front of the index and middle fingers.'
FACES = ' Every named character must match their attached reference sheet exactly: face, hair, outfit, colors, relative height. Ignore the hand close-ups on the sheets.'
CARDS = ' Cards lie flat on the felt; nobody touches the cards except the dealer, and only where described.'
BG = 'background art only, no people, wide establishing shot, 16:9, no readable text, no logos. '
S = lambda n, o='A': f'art/characters/{n}/sheet_{o}.png'
LOTTIE_C, LOTTIE_B = S('01_lottie', 'C'), S('01_lottie', 'B')

def desc(num):
    return P1[f'{num}-sheetA']['prompt'].split('#1E5E3A. ')[1].split('. character reference sheet')[0]

rows = []
def add(id_, cat, folder, ch, fn, size, refs, ko, prompt):
    rows.append(dict(id=id_, category=cat, folder=folder, chapter=ch, filename=fn, size=size, reference=' ; '.join(refs), desc_ko=ko, prompt=prompt))


LOTTIE_E_DESC = 'young white American woman, honey-blonde hair in a neat low chignon, green eyes, slim 168cm, age 21, evening outfit for a high-limit casino room and a televised blackjack tournament: long-sleeved burgundy velvet midi dress with a modest round neckline, a small gold lantern pendant on a fine chain, small gold stud earrings, black low-heeled pumps, a small black clutch'
LE = 'Lottie (young white American woman, honey-blonde hair in a low chignon, green eyes, long-sleeved burgundy velvet midi dress, small gold lantern pendant)'
LD = 'Lottie (young white American woman, honey-blonde hair in a neat low ponytail, green eyes, navy blazer, white blouse, black trousers, small silver lantern brooch)'
LOTTIE_E, LOTTIE_D = S('01_lottie', 'E'), S('01_lottie', 'D')
VICTOR = 'Victor Crane (white man, 44, slicked dark hair with gray temples, tailored navy three-piece suit, gold pocket square)'
RICHARD = 'Richard Vance (white man, 58, silver hair, black three-piece suit, silver tie)'
AMARA = 'Amara Okeke (Nigerian-American woman, 30, short natural hair, emerald green jumpsuit, gold earrings)'
ELLIOT = 'Elliot Shaw (white man, 38, deliberately ordinary look, baseball cap, plain gray quarter-zip sweater, jeans)'
SYDNEY = 'Sydney Hartwell (white woman, 24, platinum blonde straight hair, white designer pantsuit)'
ROBERT = 'Robert Ashford (white man, 56, neat graying blond hair, charcoal suit, white shirt, no tie)'

add('01_lottie-sheetE', '인물 시트', 'standing', '56-63', 'art/characters/01_lottie/sheet_E.png', '2048x1536', [LOTTIE_D, S('01_lottie', 'B')], '로티 E 의상(이브닝) 시트 (먼저 그리고 E 스탠딩·CG에 참조로 쓴다)',
    STYLE + LOTTIE_E_DESC + '. Same face, eyes and hair color as the attached sheets. character reference sheet, front view, side view, back view, full body, 4 facial expressions (neutral, smile, surprised, serious), hand close-ups, color palette swatches, plain light gray background.' + HANDS)
for fc in ['neutral', 'smile', 'determined', 'troubled', 'surprised', 'serious']:
    add(f'lottie-E-{fc}', '스탠딩', 'standing', '56-63', f'art/characters/01_lottie/stand_E_{fc}.png', '1024x1536', [LOTTIE_E], f'로티 E {fc}',
        STYLE + LOTTIE_E_DESC + f', {fc} expression. full body standing sprite, facing slightly left, plain pure white background, even lighting, no ground shadow. Use the attached reference sheet; match face, hair, outfit, colors and height exactly, but ignore its hand close-ups.' + HANDS + ' Arms relaxed at the sides, the clutch held in the left hand.')

CAST = [('18_amara', '아마라 오케케', ['neutral', 'smile', 'surprised', 'serious']),
        ('19_elliot', '엘리엇 쇼', ['neutral', 'smile', 'surprised', 'serious']),
        ('28_sydney', '시드니 하트웰', ['sad', 'crying']),
        ('13_robert', '로버트 애시퍼드(아버지)', ['sad', 'smile'])]
for num, ko, faces in CAST:
    for fc in faces:
        extra = ', tears on the cheeks, mascara slightly smudged, shoulders drawn in' if fc == 'crying' else (', downcast eyes, the usual smug look gone' if fc == 'sad' and num == '28_sydney' else '')
        add(f'{num}-A-{fc}', '스탠딩', 'standing', '57-63', f'art/characters/{num}/stand_A_{fc}.png', '1024x1536', [S(num)], f'{ko} {fc}',
            STYLE + desc(num) + f', {fc} expression{extra}. full body standing sprite, facing slightly left, plain pure white background, even lighting, no ground shadow. Use the attached reference sheet; match face, hair, outfit, colors and height exactly, but ignore its hand close-ups.' + HANDS + ' Arms relaxed at the sides.')

BGS = [
    ('gilded_dining', 55, '길디드 룸 개인 식당', 'a small private dining room above a high-limit casino salon at night: one round table with white linen set for two, two upholstered chairs, gold leaf on the ceiling, a floor-to-ceiling window showing the glittering Las Vegas Strip skyline (no readable signs), a single orchid arrangement, warm candle light.'),
    ('host_lounge', 56, 'VIP 호스트 라운지', 'a quiet VIP host lounge in a luxury Strip casino resort in the afternoon: dark leather armchairs, one long walnut desk with a few phones and a tablet stand, framed black-and-white photos on the wall (blurred, no recognizable people), a small champagne bar, soft amber lighting, frosted glass doors to the casino floor.'),
    ('credit_office', 58, '카지노 크레딧 사무실', 'a small bright casino credit office behind the cashier cage: a white counter with a document tray and a pen stand holding a heavy gold pen, a printer, a computer monitor turned away, a framed policy document on the wall (lines only, no readable text), security glass, a door with a keypad.'),
    ('gilded_tournament', 59, '길디드 룸 토너먼트장', 'a luxury high-limit casino room converted into a blackjack tournament hall: rows of blackjack tables with green felt and numbered brass stands (no readable digits), a giant dark leaderboard screen on the back wall (glowing bars only, no text), a single raised final table in the center under spotlights with a television camera crane beside it, velvet ropes, gold chandeliers.'),
    ('aurelian_terrace', 61, '아우렐리안 테라스', 'a luxury resort terrace high above a pool at night or before dawn: lounge chairs with cream cushions, potted palms, a glass railing, the Las Vegas Strip lights spread below and dark mountains on the horizon, a few lanterns glowing, nobody around.'),
]
for name, ch, ko, body in BGS:
    add(f'BG-{name}', '배경', 'backgrounds', str(ch), f'art/bg/{name}.png', '1920x1080', [], ko, STYLE + BG + body)

CGS = [
    ('CG-047', 55, '공짜 저녁', [LOTTIE_D, S('30_richard')], f'A private dining room high above the Las Vegas Strip at night: {RICHARD} seated at a round table with white linen, smiling and sliding a cream invitation card with a gold border across the tablecloth toward {LD}, who sits opposite with a serious look, not touching the card; a menu with no prices lies closed beside her plate; the glittering Strip fills the window behind them.'),
    ('CG-048', 57, '길디드 룸의 슬립', [LOTTIE_E, S('18_amara'), S('19_elliot')], f'A high-limit blackjack room behind a velvet rope: in the foreground {AMARA} seated at a blackjack table playing two betting spots, chatting warmly with the dealer, two neat stacks of chips in front of her; {LE} standing just behind her shoulder, watching a floor supervisor in a dark suit who writes on a tablet; in the background at another table {ELLIOT} sitting alone, betting a single chip, a black ceiling dome camera above him.'),
    ('CG-049', 59, '베팅 퍽', [LOTTIE_E], f'A blackjack tournament table seen from the dealer side: six players seated, each with a stack of plain tournament chips; a round brass betting puck in front of seat one; a retired older man with a gray mustache, two brothers in matching polo shirts, a quiet woman with a small notebook, a college student in a hoodie with his phone face down on the rail, and {LE} in seat five sitting straight and focused; the dealer (woman in a white shirt and black vest) about to deal from a shoe; a big leaderboard glowing out of focus behind.'),
    ('CG-050', 60, '퇴출', [S('19_elliot'), S('11_victor'), LOTTIE_E], f'A high-limit blackjack table at night: {ELLIOT} seated with a few chips on the betting circle, calmly looking up over his shoulder at a stern shift manager in a dark suit and a uniformed security officer standing behind his chair; the dealer has stopped with her hands flat on the felt; in the background at the velvet rope {VICTOR} watching not Elliot but {LE}, who stands near another table with a worried look.'),
    ('CG-051', 61, '테라스의 시드니', [S('28_sydney'), LOTTIE_E], f'A resort terrace above a pool at night with the Las Vegas Strip lights below: {SYDNEY} sitting on a lounge chair crying, mascara smudged, a crumpled small paper slip in one hand; {LE} sitting on the next lounge chair, leaning toward her, holding out her phone with the screen toward Sydney (screen shows a blurred phone number, no readable digits); warm lanterns, palms.'),
    ('CG-052', 62, '서류철', [LOTTIE_E, S('30_richard')], f'A private dining room high above the Strip: {RICHARD} with one hand resting on an open leather folder on the white tablecloth, cold expression; inside the folder a copy of a signed document with a red PAID stamp shape (no readable words) and a page with one line highlighted in yellow (lines only, no readable text); {LE} sitting opposite, upright, eyes on him, jaw set; city lights in the window.'),
    ('CG-053', 63, '밑바닥까지', [LOTTIE_E, S('18_amara')], f'The televised final table of a blackjack tournament under spotlights, a camera crane swinging down overhead: {LE} pushing her entire stack of tournament chips forward into the betting circle with both hands, calm and decided; {AMARA} two seats away watching her with an approving half smile; a businessman in a gray suit (East Asian man, 50s, glasses) between them, calculating; the dealer waiting with the shoe; a brass betting puck in front of Lottie.'),
    ('CG-054', 63, '아버지에게 건 전화', [LOTTIE_E], f'A resort terrace just before dawn, the sky over the dark mountains turning gray and pink, the Strip lights fading below: {LE} standing alone at the glass railing holding her phone to her ear with her right hand, the small black clutch in her left hand with the corner of a check sticking out (no readable text), eyes wet but steady, a small brave smile; a lounge chair and a lantern behind her.'),
]
for cid, ch, ko, refs, body in CGS:
    add(cid, '이벤트 CG', 'cg', str(ch), f'art/cg/cg_{cid[3:]}_ch{ch}.png', '1920x1080', refs, ko, STYLE + '16:9 event illustration. ' + body + (FACES if refs else '') + HANDS + CARDS)

CC = [(55, 'Comped', 'a cream invitation card with a gold border on white linen beside a menu with no prices'),
      (56, 'The Host', 'a leather armchair, a phone and two front-row show tickets (blank) on a walnut desk'),
      (57, 'The Gilded Room', 'a velvet rope in front of a high-limit blackjack table, a tablet showing a blurred rating slip'),
      (58, 'Credit Line', 'a heavy gold pen lying on a blank credit application under bright office light'),
      (59, 'Blackjack Tournament', 'a brass betting puck on green felt beside a stack of tournament chips'),
      (60, 'Backed Off', 'a baseball cap and a coffee cup on a casino bar, a ceiling dome camera reflected in the cup'),
      (61, 'Sydney', 'a crumpled paper slip on a terrace lounge chair, the Strip lights blurred behind'),
      (62, 'The Offer', 'a closed black leather folder on white linen, one corner of a yellow-highlighted page showing'),
      (63, 'All the Way Down', 'a whole stack of tournament chips pushed into a betting circle under a spotlight')]
for n, t, scene in CC:
    add(f'CC-{n}', '챕터 카드', 'chapter_cards', str(n), f'art/chapters/ch{n}.png', '1920x1080', [], f'{n}장 {t}',
        STYLE + f'16:9 chapter title card, no text, no people faces, moody close-up of {scene}, strong negative space in the center for a title.')

os.makedirs(os.path.join(ROOT, 'docs/art/phase7'), exist_ok=True)
F = ['id', 'category', 'chapter', 'filename', 'size', 'reference', 'desc_ko', 'prompt']
with open(os.path.join(ROOT, 'docs/art/phase7/image_list.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, F, extrasaction='ignore'); w.writeheader(); w.writerows(rows)
OUT = os.path.join(ROOT, 'docs/art/step8')
if os.path.isdir(OUT): shutil.rmtree(OUT)
os.makedirs(OUT)
order = ['standing', 'backgrounds', 'cg', 'chapter_cards']
for i, folder in enumerate(order, 1):
    d = os.path.join(OUT, f'{i}_{folder}'); os.makedirs(d)
    with open(os.path.join(d, 'Prompts.txt'), 'w', encoding='utf-8') as f:
        for r in rows:
            if r['folder'] != folder: continue
            f.write(f"[{r['id']}] {r['desc_ko']}  →  {r['filename'].replace('.png', '.webp')}  ({r['size']})\n")
            if r['reference']: f.write(f"참조: {r['reference'].replace('.png', '.webp')}\n")
            f.write(r['prompt'] + '\n\n')
# 참조 시트를 키트에 넣는다 (스탠딩·CG가 쓰는 인물 전부)
refs = sorted({x.strip() for r in rows for x in r['reference'].split(';') if x.strip()})
rd = os.path.join(OUT, 'refs'); os.makedirs(rd)
for ref in refs:
    src = os.path.join(ROOT, ref.replace('.png', '.webp'))
    if os.path.exists(src): shutil.copy(src, os.path.join(rd, ref.split('/')[-2] + '_' + os.path.basename(src)))
with open(os.path.join(OUT, '0_README.txt'), 'w', encoding='utf-8') as f:
    f.write('카지노 처음인데요 — 8차 그림 키트 (7부 55~63장), %d장\n\n' % len(rows))
    f.write('1_standing      로티 E 시트 1 + E 스탠딩 6, 아마라 오케케 4, 엘리엇 쇼 4, 시드니 2(슬픔·울음), 아버지 2(슬픔·미소)\n')
    f.write('                로티 E(버건디 벨벳 원피스, 금색 랜턴 펜던트)는 새 시트다. 시트를 먼저 그리고, E 스탠딩과 CG-048~054에 그 시트를 참조로 쓴다\n')
    f.write('2_backgrounds   배경 5장 (개인 식당, 호스트 라운지, 크레딧 사무실, 토너먼트장, 테라스)\n')
    f.write('3_cg            CG 8장 (CG-047 ~ CG-054). CG-047만 로티 D(남색 블레이저), 나머지는 E\n')
    f.write('4_chapter_cards 챕터 카드 9장 (CC-55 ~ CC-63)\n')
    f.write('refs/           참조 시트 (프롬프트의 「참조」에 적힌 그림)\n\n')
    f.write('파일 이름: Prompts.txt의 화살표 뒤 이름 그대로. WebP로 보내면 된다 (PNG도 받는다).\n')
    f.write('스탠딩은 흰 배경 그대로 보내면 된다 (배경 지우기는 받는 쪽에서 한다).\n')
    f.write('손: 손가락 다섯 개, 엄지는 안쪽, 주먹이면 엄지가 검지·중지 앞을 감싼다.\n')
    f.write('카드: 딜러 말고는 아무도 카드에 손대지 않는다. 테이블 위 글자·숫자는 넣지 않는다(표지판은 게임이 코드로 그린다).\n')
    f.write('토너먼트 칩은 무늬 없는 단색 칩이면 된다. 순위판·서류·수표·휴대폰 화면에는 읽을 수 있는 글자와 숫자를 넣지 않는다.\n')
with open(os.path.join(OUT, 'image_list.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, F, extrasaction='ignore'); w.writeheader(); w.writerows(rows)
print(len(rows), {k: sum(r['folder'] == k for r in rows) for k in order}, 'refs', len(os.listdir(rd)))
