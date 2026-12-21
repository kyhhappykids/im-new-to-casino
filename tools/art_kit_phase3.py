#!/usr/bin/env python3
"""3부 그림 목록과 키트: 배경 14, 스탠딩 20, CG 6, 챕터 카드 9 = 49장.
python3 tools/art_kit_phase3.py  →  docs/art/phase3/image_list.csv (게임 목록) + docs/art/step4/ (그리는 사람용 키트)
"""
import csv, os, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P1 = {r['id']: r for r in csv.DictReader(open(os.path.join(ROOT, 'docs/art/phase1/image_list.csv'), encoding='utf-8-sig'))}
STYLE = P1['14_dusty-sheetA']['prompt'].split('#1E5E3A. ')[0] + '#1E5E3A. '
HANDS = ' Hands anatomically correct: five fingers each, thumb on the inner side of the hand; when a hand makes a fist, the thumb wraps across the front of the index and middle fingers.'
FACES = ' Every named character must match their attached reference sheet exactly: face, hair, outfit, colors, relative height. Ignore the hand close-ups on the sheets.'
BG = 'background art only, no people, wide establishing shot, 16:9, no readable text, no logos. '
S = lambda n, o='A': f'art/characters/{n}/sheet_{o}.png'
LOTTIE_B, NINA_A = S('01_lottie', 'B'), S('02_nina')

def desc(num):
    return P1[f'{num}-sheetA']['prompt'].split('#1E5E3A. ')[1].split('. character reference sheet')[0]

rows = []
def add(id_, cat, folder, ch, fn, size, refs, ko, prompt):
    rows.append(dict(id=id_, category=cat, folder=folder, chapter=ch, filename=fn, size=size, reference=' ; '.join(refs), desc_ko=ko, prompt=prompt))

BGS = [
    ('big_top_exterior', 19, '빅 톱 외관', 'a circus-tent-shaped casino on the north Las Vegas Strip at dusk, pink and white stripes, a giant neon clown sign waving with no letters, palm trees, traffic light trails.'),
    ('big_top_floor', 19, '빅 톱 메인 플로어', 'interior of a circus-themed budget casino: striped tent ceiling, a carousel bar with painted horses, trapeze rigging above slot rows, carnival bulbs, rows of table games.'),
    ('big_top_party_pit', 19, '빅 톱 파티 피트', 'a party pit in a circus-themed casino: blackjack tables with purple felt, small raised dancer platforms with poles but no people, colored stage lights, a DJ booth, balloons.'),
    ('big_top_slots', 20, '빅 톱 슬롯 구역', 'dense rows of modern penny video slot machines with tall curved screens, glowing toppers, a ticket redemption kiosk, circus-striped carpet, a small slot machine cabinet standing open in the foreground with its door swung out.'),
    ('desert_star_exterior', 21, '데저트 스타 외관', 'a modest locals casino in a suburban west Las Vegas strip mall area in morning light, a star-shaped neon sign without letters, big parking lot full of pickup trucks, a dentist office and a bakery next door, mountains behind.'),
    ('desert_star_floor', 21, '데저트 스타 플로어', 'a comfortable locals casino floor: low ceiling, warm wood, rows of video poker machines, a cafe entrance with a breakfast special board without text, small blackjack pit.'),
    ('desert_star_bar', 21, '데저트 스타 바 탑', 'a casino bar with video poker machines built into the bar top, coffee mugs, a laminated strategy card on the counter, soft morning light, bottles behind the bar.'),
    ('lucky_burro_exterior', 23, '러키 버로 외관', 'an old-fashioned locals casino on Boulder Highway at midday, a neon donkey wearing a cowboy hat on the sign without letters, a short line of seniors outside a side entrance, cracked asphalt, desert heat shimmer.'),
    ('lucky_burro_bingo', 23, '러키 버로 빙고 홀', 'a large bingo hall: long tables with paper bingo sheets and colorful daubers, a caller stand with a clear ball blower dome full of balls, big electronic number boards on the walls, rows of seats.'),
    ('lucky_burro_keno', 24, '러키 버로 키노 라운지', 'a quiet keno lounge: soft upholstered chairs, a long writing counter with crayons and blank tickets, two big glowing boards showing a grid of numbers 1 to 80, a ball draw machine with a glass bowl, mostly empty.'),
    ('laughlin_road', 25, '래플린 가는 길', 'a two-lane highway through the Mojave desert heading south, Joshua trees, distant mountains, heat haze, a small faded roadside sign with no text, bright midday sky.'),
    ('laughlin_riverwalk', 25, '래플린 리버워크', 'a riverside walkway along a wide blue-green river in a small desert casino town, casino resorts lining the bank, a small covered water taxi boat at a dock, people fishing from a railing, Arizona hills across the water, hot sun.'),
    ('riverbend_floor', 25, '리버벤드 플로어', 'a riverside casino floor with big windows onto the river, a roped-off block of identical slot machines set up for a tournament with a large leaderboard screen showing no readable text, a banner without letters.'),
    ('stadium_gaming', 26, '스타디움 게이밍', 'an electronic table games stadium inside a casino: tiers of padded seats with touch screen terminals facing a single real roulette wheel on a raised stage under cameras and large video screens.'),
]
for name, ch, ko, body in BGS:
    add(f'BG-{name}', '배경', 'backgrounds', str(ch), f'art/bg/{name}.png', '1920x1080', [], ko, STYLE + BG + body)

CAST = [('08_dave', '데이브', ['neutral', 'smile', 'laughing', 'serious']), ('09_teddy', '테디', ['neutral', 'smile', 'laughing']),
        ('16_lucia', '루시아', ['neutral', 'smile', 'laughing']), ('17_bernie', '버니', ['neutral', 'smile', 'laughing']),
        ('22_santiago', '산티아고', ['neutral', 'smile', 'laughing', 'serious']), ('24_hassan', '하산', ['neutral', 'smile', 'laughing'])]
for num, ko, faces in CAST:
    for fc in faces:
        add(f'{num}-A-{fc}', '스탠딩', 'standing', '19-27', f'art/characters/{num}/stand_A_{fc}.png', '1024x1536', [S(num)], f'{ko} {fc}',
            STYLE + desc(num) + f', {fc} expression. full body standing sprite, facing slightly left, plain pure white background, even lighting, no ground shadow. Use the attached reference sheet; match face, hair, outfit, colors and height exactly, but ignore its hand close-ups.' + HANDS + ' Arms relaxed at the sides.')

LB = 'Lottie (young white American woman, long wavy honey-blonde hair in a loose ponytail, green eyes, oversized vintage denim jacket, white t-shirt, black jeans)'
CGS = [
    ('CG-023', 19, '파티 피트', [LOTTIE_B, S('07_priya'), S('09_teddy')], f'Teddy in his sparkly purple dealer vest dealing blackjack at a party pit table with a big grin, colored stage lights, an empty dancer platform behind him; {LB} and Priya seated at the table, Priya pointing at a small table limit sign, cards lying face up on the felt, nobody touching them.'),
    ('CG-024', 20, '슬롯 기계 속', [S('22_santiago'), LOTTIE_B, S('07_priya')], f'Santiago the slot technician holding a slot machine door open with a keyring in his other hand, showing the inside of the cabinet: a cash box, a ticket printer and a small circuit board with a seal sticker; {LB} and Priya peering in curiously.'),
    ('CG-025', 22, '전략 카드', [S('08_dave'), LOTTIE_B], f'Dave at a bar-top video poker machine sliding a worn laminated strategy card across the bar toward {LB}, two coffee mugs, the screen showing five playing cards including a two, warm morning light.'),
    ('CG-026', 23, '빙고 홀', [LOTTIE_B, S('16_lucia')], f'{LB} frantically marking six paper bingo sheets with a purple dauber, an elderly woman beside her calmly unwrapping a sandwich with eighteen sheets already marked, Lucia in her sparkly red blazer at the caller stand with the ball blower in the background holding up a ball.'),
    ('CG-027', 24, '키노 라운지', [S('17_bernie'), LOTTIE_B], f'Bernie at a keno counter handing a blank keno ticket and a crayon to {LB}, a big glowing number board behind them, a glass bowl of numbered balls, quiet lounge.'),
    ('CG-028', 25, '강가', [LOTTIE_B, NINA_A, S('07_priya')], f'{LB}, Nina in her dark suit and Priya standing on a riverside dock at sunset, a small water taxi pulling in, casino lights starting to glow along the river bank, Nina pointing across the water.'),
]
for cid, ch, ko, refs, body in CGS:
    add(cid, '이벤트 CG', 'cg', str(ch), f'art/cg/cg_{cid[3:]}_ch{ch}.png', '1920x1080', refs, ko, STYLE + '16:9 event illustration. ' + body + FACES + HANDS)

CC = [(19, 'The Big Top', 'a striped circus tent ceiling over casino lights with a single spotlight'), (20, 'Penny Slots', 'a single penny coin on the edge of a glowing slot machine button panel'),
      (21, 'Nine-Six', 'a video poker pay table glass glowing in the dark, numbers blurred and unreadable'), (22, 'Desert Star', 'a coffee mug next to a laminated card on a bar top, morning light'),
      (23, 'Bingo Night', 'colorful bingo daubers standing on paper bingo sheets'), (24, 'Keno Runner', 'a crayon lying on a blank keno ticket'),
      (25, 'River Day', 'a small water taxi wake on a blue-green river at sunset'), (26, 'Stadium Seats', 'empty padded seats with touch screens facing a lit roulette wheel'),
      (27, 'Lottie’s Notes', 'an open notebook with hand-drawn charts and a coffee stain, pencil, no readable text')]
for n, t, scene in CC:
    add(f'CC-{n}', '챕터 카드', 'chapter_cards', str(n), f'art/chapters/ch{n}.png', '1920x1080', [], f'{n}장 {t}',
        STYLE + f'16:9 chapter title card, no text, no people faces, moody close-up of {scene}, strong negative space in the center for a title.')

os.makedirs(os.path.join(ROOT, 'docs/art/phase3'), exist_ok=True)
F = ['id', 'category', 'chapter', 'filename', 'size', 'reference', 'desc_ko', 'prompt']
with open(os.path.join(ROOT, 'docs/art/phase3/image_list.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, F, extrasaction='ignore'); w.writeheader(); w.writerows(rows)
OUT = os.path.join(ROOT, 'docs/art/step4')
if os.path.isdir(OUT): shutil.rmtree(OUT)
os.makedirs(OUT)
order = ['standing', 'backgrounds', 'cg', 'chapter_cards']
for i, folder in enumerate(order, 1):
    d = os.path.join(OUT, f'{i}_{folder}'); os.makedirs(d)
    with open(os.path.join(d, 'Prompts.txt'), 'w', encoding='utf-8') as f:
        for r in rows:
            if r['folder'] != folder: continue
            f.write(f"[{r['id']}] {r['desc_ko']}  →  {r['filename']}  ({r['size']})\n")
            if r['reference']: f.write(f"참조: {r['reference']}\n")
            f.write(r['prompt'] + '\n\n')
with open(os.path.join(OUT, 'image_list.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, F, extrasaction='ignore'); w.writeheader(); w.writerows(rows)
print(len(rows), {k: sum(r['folder'] == k for r in rows) for k in order})
