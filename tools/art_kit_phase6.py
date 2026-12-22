#!/usr/bin/env python3
"""6부 그림 목록과 키트: 로티 D 시트 1 + 스탠딩 6, 스탠딩 8(헬렌·리처드), 배경 3, CG 6, 챕터 카드 9 = 33장.
python3 tools/art_kit_phase6.py  →  docs/art/phase6/image_list.csv (게임 목록) + docs/art/step7/ (그리는 사람용 키트)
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

LOTTIE_D_DESC = 'young white American woman, honey-blonde hair in a neat low ponytail, green eyes, slim 168cm, age 21, assistant general manager of a small downtown casino: tailored navy blazer, white silk blouse, slim black trousers, black low-heeled shoes, a small silver lantern brooch on the left lapel, small gold stud earrings, a slim brown leather portfolio'
LD = 'Lottie (young white American woman, honey-blonde hair in a neat low ponytail, green eyes, navy blazer, white blouse, black trousers, small silver lantern brooch)'
LB = 'Lottie (young white American woman, long wavy honey-blonde hair in a loose ponytail, green eyes, oversized vintage denim jacket, white t-shirt, black jeans)'
NINA = 'Nina (Italian-American woman, 27, dark brown hair in a low bun, hazel eyes, charcoal blazer, black turtleneck, small silver lantern brooch)'
LOTTIE_D = S('01_lottie', 'D')

add('01_lottie-sheetD', '인물 시트', 'standing', '47-54', 'art/characters/01_lottie/sheet_D.png', '2048x1536', [LOTTIE_B, LOTTIE_C], '로티 D 의상(부총지배인) 시트 (먼저 그리고 D 스탠딩·CG에 참조로 쓴다)',
    STYLE + LOTTIE_D_DESC + '. Same face, eyes and hair color as the attached sheets. character reference sheet, front view, side view, back view, full body, 4 facial expressions (neutral, smile, surprised, serious), hand close-ups, color palette swatches, plain light gray background.' + HANDS)
for fc in ['neutral', 'smile', 'determined', 'troubled', 'surprised', 'serious']:
    add(f'lottie-D-{fc}', '스탠딩', 'standing', '47-54', f'art/characters/01_lottie/stand_D_{fc}.png', '1024x1536', [LOTTIE_D], f'로티 D {fc}',
        STYLE + LOTTIE_D_DESC + f', {fc} expression. full body standing sprite, facing slightly left, plain pure white background, even lighting, no ground shadow. Use the attached reference sheet; match face, hair, outfit, colors and height exactly, but ignore its hand close-ups.' + HANDS + ' Arms relaxed at the sides.')

CAST = [('12_helen', '헬렌 박', ['neutral', 'serious', 'smile', 'surprised']),
        ('30_richard', '리처드 밴스', ['neutral', 'smile', 'cold', 'serious'])]
for num, ko, faces in CAST:
    for fc in faces:
        add(f'{num}-A-{fc}', '스탠딩', 'standing', '51-52', f'art/characters/{num}/stand_A_{fc}.png', '1024x1536', [S(num)], f'{ko} {fc}',
            STYLE + desc(num) + f', {fc} expression. full body standing sprite, facing slightly left, plain pure white background, even lighting, no ground shadow. Use the attached reference sheet; match face, hair, outfit, colors and height exactly, but ignore its hand close-ups.' + HANDS + ' Arms relaxed at the sides.')

BGS = [
    ('hearing_room', 52, '게이밍 커미션 회의실', 'a state government public hearing room: a long curved wooden dais with five empty high-backed chairs and microphones, the Nevada state seal shape on the wall as a plain gold circle with no text, a lectern and two counsel tables facing the dais, rows of audience chairs, flags without readable text, daylight from high windows.'),
    ('lantern_reopened_floor', 53, '새 단장한 실버 랜턴 플로어', 'a small, warm, freshly renovated downtown Las Vegas casino floor: six table games with burgundy felt, a small brass plate on a stand at the head of every table (plates blank, no readable text), rows of slot machines each with a small card-sized sticker (blank), new silver lantern-shaped lamps, polished wood rail, clean carpet with a lantern pattern, an inviting cage window at the back.'),
    ('lantern_reopening_night', 53, '실버 랜턴 재개장의 밤', 'the entrance of a small vintage casino on Fremont Street at night under the huge arched LED canopy: a big glowing silver lantern sign turning above the door (no letters), a red ribbon stretched across the open doors, strings of lights, a small crowd area on the pedestrian street, balloons in burgundy and gold.'),
]
for name, ch, ko, body in BGS:
    add(f'BG-{name}', '배경', 'backgrounds', str(ch), f'art/bg/{name}.png', '1920x1080', [], ko, STYLE + BG + body)

CGS = [
    ('CG-041', 46, '장부', [LOTTIE_B, S('02_nina')], f'Two in the morning in a cramped casino owner office: {NINA} sitting on the edge of the desk, tired, holding a bank letter; {LB} in the desk chair bent over an old green cloth-bound ledger, one finger running down a column, a laptop open beside it with a spreadsheet (no readable numbers), an adding machine with a long curl of paper tape, a cold cup of coffee, a framed old black-and-white photo of the casino on the wall.'),
    ('CG-042', 49, '꺼진 화면', [LOTTIE_D, S('15_joy')], f'A dim casino surveillance room with a wall of about thirty monitors showing tables, slot rows and the cage from above in blue-gray light; one monitor in the middle is completely black; Joy Nakamura (Japanese-American woman, short undercut black hair, black hoodie over a dark polo, headset around her neck) pointing at the black monitor; {LD} beside her, shocked, one hand on the back of Joy\'s chair.'),
    ('CG-043', 50, '패스트 포스트', [], 'A freeze-frame from a ceiling surveillance camera looking straight down on a roulette table, slightly grainy blue-gray security footage look with a thin timecode bar shape in the corner (no readable digits): the ball resting in a pocket of the wheel; at the rail a woman in a red dress tipping her cocktail glass so the drink splashes across the rail; the dealer turning toward the spill; on the other side a man in a tan jacket sliding a single brown chip onto one number of the layout with two fingers, the chip circled by a thin red highlight ring drawn on the footage.'),
    ('CG-044', 52, '커미션 청문회', [LOTTIE_D, S('02_nina'), S('30_richard')], f'A public state hearing room: five commissioners at a long curved wooden dais (two women, three men, diverse ages and ethnicities, business attire), the chair in the middle leaning toward her microphone; at the counsel table facing them {LD} standing and speaking with calm resolve, one hand resting on a slim folder, {NINA} seated beside her; in the second row of the audience Richard Vance (white man, silver hair, black three-piece suit, silver tie) watching with a thin smile.'),
    ('CG-045', 53, '재개장의 밤', [LOTTIE_D, S('02_nina'), S('14_dusty'), S('31_lau'), S('05_marisol'), S('04_otis')], f'Reopening night at the door of a small vintage casino on Fremont Street under the arched LED canopy: {LD} and {NINA} holding big golden scissors together, about to cut a red ribbon across the doors, both laughing; Dusty McCann (old white man, white handlebar mustache, cowboy hat, brown western suit, bolo tie) clapping; Marisol (Hispanic woman, black curly high ponytail, black vest) holding a tray of lemonade glasses; Otis (tall Black man, gray beard, glasses, dark suit) smiling at the door; Mr. Lau (silver hair, round gold glasses, charcoal Chinese-collar jacket) arriving with his family at the edge of the crowd; balloons in burgundy and gold, a small cheering crowd.'),
    ('CG-046', 54, '1.31', [LOTTIE_D, S('02_nina')], f'Early morning light through the blinds of a small casino office: {NINA} with both arms raised in a victory shout; {LD} sitting at the desk staring at a printed report with one hand over her mouth, eyes shining; on the desk the green ledger, a calculator, an envelope of heavy cream paper with a gold border lying half under the report.'),
]
for cid, ch, ko, refs, body in CGS:
    add(cid, '이벤트 CG', 'cg', str(ch), f'art/cg/cg_{cid[3:]}_ch{ch}.png', '1920x1080', refs, ko, STYLE + '16:9 event illustration. ' + body + (FACES if refs else '') + HANDS)

CC = [(46, 'The Ledger', 'an old green cloth-bound ledger open under a desk lamp, a fountain pen across it'),
      (47, 'House Edge', 'a single casino chip spinning on its edge on burgundy felt'),
      (48, 'Six to Five', 'a blackjack table felt with the payout line printed in gold, a blank brass price plate beside it'),
      (49, 'The Eye in the Sky', 'a black smoked-glass ceiling dome camera above a casino table, a red recording light'),
      (50, 'Past Post', 'a roulette ball resting in a pocket, a single chip sliding across the layout, motion blur'),
      (51, 'The Inspector', 'a closed leather folder and a gold investigator badge without text on a cage counter'),
      (52, 'The Hearing', 'an empty wooden dais with five microphones under daylight'),
      (53, 'Grand Reopening', 'a red ribbon and golden scissors in front of a glowing silver lantern'),
      (54, 'Quarter One', 'a printed quarterly report on a desk at sunrise, a coffee cup, blinds casting stripes')]
for n, t, scene in CC:
    add(f'CC-{n}', '챕터 카드', 'chapter_cards', str(n), f'art/chapters/ch{n}.png', '1920x1080', [], f'{n}장 {t}',
        STYLE + f'16:9 chapter title card, no text, no people faces, moody close-up of {scene}, strong negative space in the center for a title.')

os.makedirs(os.path.join(ROOT, 'docs/art/phase6'), exist_ok=True)
F = ['id', 'category', 'chapter', 'filename', 'size', 'reference', 'desc_ko', 'prompt']
with open(os.path.join(ROOT, 'docs/art/phase6/image_list.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, F, extrasaction='ignore'); w.writeheader(); w.writerows(rows)
OUT = os.path.join(ROOT, 'docs/art/step7')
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
    f.write('카지노 처음인데요 — 7차 그림 키트 (6부 46~54장), %d장\n\n' % len(rows))
    f.write('1_standing      로티 D 시트 1 + D 스탠딩 6, 헬렌 박 4, 리처드 밴스 4\n')
    f.write('                로티 D(부총지배인 의상)는 새 시트다. 시트를 먼저 그리고, D 스탠딩과 CG-042·044·045·046에 그 시트를 참조로 쓴다\n')
    f.write('2_backgrounds   배경 3장 (커미션 회의실, 새 단장한 플로어, 재개장의 밤)\n')
    f.write('3_cg            CG 6장 (CG-041 ~ CG-046). CG-043은 감시 카메라 화면 느낌, 참조 인물 없음\n')
    f.write('4_chapter_cards 챕터 카드 9장 (CC-46 ~ CC-54)\n')
    f.write('refs/           참조 시트 (프롬프트의 「참조」에 적힌 그림)\n\n')
    f.write('파일 이름: Prompts.txt의 화살표 뒤 이름 그대로. WebP로 보내면 된다 (PNG도 받는다).\n')
    f.write('스탠딩은 흰 배경 그대로 보내면 된다 (배경 지우기는 받는 쪽에서 한다).\n')
    f.write('손: 손가락 다섯 개, 엄지는 안쪽, 주먹이면 엄지가 검지·중지 앞을 감싼다.\n')
    f.write('카드: 딜러 말고는 아무도 카드에 손대지 않는다. 테이블 위 글자·숫자는 넣지 않는다(표지판은 게임이 코드로 그린다).\n')
    f.write('6부에서 로티는 47장부터 D 의상(남색 블레이저, 흰 블라우스, 은색 랜턴 브로치)을 입는다. 46장(CG-041)만 B(데님).\n')
    f.write('명판·스티커·서류에는 글자와 숫자를 넣지 않는다(게임이 코드로 그린다).\n')
with open(os.path.join(OUT, 'image_list.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, F, extrasaction='ignore'); w.writeheader(); w.writerows(rows)
print(len(rows), {k: sum(r['folder'] == k for r in rows) for k in order}, 'refs', len(os.listdir(rd)))
