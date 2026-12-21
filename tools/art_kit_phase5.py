#!/usr/bin/env python3
"""5부 그림 목록과 키트: 배경 7, 인물 시트 1, 스탠딩 11, CG 6, 챕터 카드 9 = 34장.
python3 tools/art_kit_phase5.py  →  docs/art/phase5/image_list.csv (게임 목록) + docs/art/step6/ (그리는 사람용 키트)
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

LAU_DESC = 'Hong Kong Chinese man, age 68, silver hair combed back, round gold-rimmed glasses, kind deep laugh lines, calm and dignified, wearing a dark charcoal Chinese-collar suit jacket over a white shirt, a small red pocket square, black trousers, polished black shoes, a jade ring on his right hand'

BGS = [
    ('palazzo_exterior', 37, '팔라초 루멘 외관', 'a luxury resort on the Las Vegas Strip at blue hour: two curved towers of white stone and gold-tinted glass, a grand porte-cochere with a fountain, a row of black luxury cars, warm gold lighting, no signage letters.'),
    ('lumen_salon', 37, '루멘 살롱 (고액 바카라)', 'a hushed high-limit baccarat salon: eleven large kidney-shaped baccarat tables with deep red felt and gold trim, each with a small screen above showing rows of red and blue circles only, ivory silk wall panels, gold chandeliers, jade-green carpet, tea service on a side cart, no players.'),
    ('lumen_pit', 38, '루멘 아시안 게임 피트', 'a lively casino pit of Asian table games: mini baccarat tables with red felt, a Dragon Tiger table with a gold dragon and a gold tiger painted on the felt, a Sic Bo table with a glass dice dome and a lit grid of squares on the felt, red and gold lanterns overhead, warm light.'),
    ('lumen_tiles', 41, '루멘 파이고우 타일 테이블', 'a quiet corner of a casino pit with a single pai gow tiles table: dark green felt, thirty-two ivory-colored Chinese domino tiles stacked face down in eight stacks of four, a small black dice cup with three dice, a brass lamp, wood paneling.'),
    ('palazzo_lobby', 43, '팔라초 루멘 로비 (설날)', 'a grand resort lobby decorated for Lunar New Year: hundreds of red silk lanterns hanging from a painted dawn-sky ceiling, a giant arrangement of blossoming plum branches and mandarin orange trees, a red lion-dance costume resting on a stand, gold accents, no readable text.'),
    ('lumen_office', 43, '웨이 린의 사무실', 'an elegant casino executive office overlooking the casino floor through a one-way glass wall, dark wood desk with a tea set and a small jade dragon, security camera monitors on one wall showing blurry tables, orchids, night city lights.'),
    ('lumen_private', 44, '프라이빗 살롱', 'a private baccarat room for one guest: a single long baccarat table with deep red felt and nine padded chairs, a dealing shoe, a small screen with red and blue circles, silk screens with painted cranes, low gold light, a tea table in the corner.'),
]
for name, ch, ko, body in BGS:
    add(f'BG-{name}', '배경', 'backgrounds', str(ch), f'art/bg/{name}.png', '1920x1080', [], ko, STYLE + BG + body)

add('31_lau-sheetA', '인물 시트', 'standing', '43-44', 'art/characters/31_lau/sheet_A.png', '2048x1536', [], '라우 선생님 인물 시트 (먼저 그리고, 라우 스탠딩·CG에 참조로 쓴다)',
    STYLE + LAU_DESC + '. character reference sheet, front view, side view, back view, full body, 4 facial expressions (neutral, smile, surprised, serious), hand close-ups, color palette swatches, plain light gray background.' + HANDS)

CAST = [('20_daniel', '다니엘 오', ['neutral', 'smile', 'serious', 'surprised'], None),
        ('21_mei', '메이 탄', ['neutral', 'smile', 'laughing', 'serious'], None),
        ('31_lau', '라우 선생님', ['neutral', 'smile', 'laughing'], LAU_DESC)]
for num, ko, faces, d in CAST:
    for fc in faces:
        add(f'{num}-A-{fc}', '스탠딩', 'standing', '37-45', f'art/characters/{num}/stand_A_{fc}.png', '1024x1536', [S(num)], f'{ko} {fc}',
            STYLE + (d or desc(num)) + f', {fc} expression. full body standing sprite, facing slightly left, plain pure white background, even lighting, no ground shadow. Use the attached reference sheet; match face, hair, outfit, colors and height exactly, but ignore its hand close-ups.' + HANDS + ' Arms relaxed at the sides.')

LD = 'Lottie (young white American woman, honey-blonde hair in a neat low bun, green eyes, dealer uniform: white long-sleeve shirt, burgundy vest, black bow tie, a small gold lotus pin instead of a lantern pin, black slacks)'
LB = 'Lottie (young white American woman, long wavy honey-blonde hair in a loose ponytail, green eyes, oversized vintage denim jacket, white t-shirt, black jeans)'
WEI = 'Wei Lin (long black high ponytail, jade drop earrings, dark green mandarin-collar jacket with gold frog buttons, black trousers)'
LAU = 'Mr. Lau (silver hair, round gold-rimmed glasses, charcoal Chinese-collar jacket, red pocket square)'
BACC = ' Baccarat cards are dealt from a dealing shoe; Player and Banker areas on the felt are marked by color only (blue and red), no letters.'
CGS = [
    ('CG-035', 37, '첫날 루멘 살롱', [LOTTIE_B, S('20_daniel'), S('10_wei')], f'In a hushed high-limit baccarat salon with red felt and gold chandeliers, Daniel Oh (Korean-American baccarat dealer, burgundy vest with gold trim, black bow tie) at an empty baccarat table turning over two cards face up in one smooth motion beside a dealing shoe, two cards in the blue Player area and two in the red Banker area; {LB} standing at the rail watching with nervous concentration; {WEI} beside her, composed, hands clasped.' + BACC + CARDS),
    ('CG-036', 39, '로드를 읽는 사람들', [LOTTIE_C, S('20_daniel')], f'A busy mini baccarat table seen from the side: above it a screen showing a grid of red and blue circles in columns (no letters or numbers), guests leaning over small paper scorecards filling them in with short golf pencils, one man with four scorecards spread out frowning in concentration; {LD} standing behind Daniel Oh (burgundy vest, bow tie) who deals with a neutral face; Lottie looks at the man with quiet recognition.' + BACC + CARDS),
    ('CG-037', 41, '메이의 타일', [LOTTIE_C, S('21_mei')], f'At a pai gow tiles table with dark green felt, Mei Tan (Chinese woman about sixty, gray hair in a bun, small reading glasses, dark green cardigan, pearl necklace) seated, sliding forward two neat pairs of ivory Chinese domino tiles with two fingers without looking down, a calm small smile; a black dice cup and three dice on the felt; the remaining tiles stacked face down in a woodpile of stacks of four; {LD} seated next to her staring at four face-up tiles in front of her, overwhelmed. Domino pips are simple red and white dots.' + CARDS),
    ('CG-038', 43, '설날 로비', [LOTTIE_C, S('10_wei'), S('31_lau')], f'A grand resort lobby on Lunar New Year: hundreds of red lanterns overhead, a red and gold lion dance performing by the doors, mandarin orange trees in pots; {LAU} arriving with two family members, smiling warmly; {WEI} bowing slightly to greet him; {LD} a step behind Wei holding a lacquered tray with a tea set, bowing politely.' + CARDS),
    ('CG-039', 44, '스퀴즈', [LOTTIE_C, S('31_lau'), S('20_daniel'), S('11_victor')], f'A private baccarat room with one long red-felt table: {LAU} seated alone, leaning in, slowly bending a single face-down playing card the long way with both thumbs to peek at it, intense and delighted; Daniel Oh (burgundy vest, bow tie) at the dealing shoe, perfectly still; {LD} standing behind the dealer with hands folded; in the doorway Victor Crane (slicked dark hair with gray temples, navy three-piece suit, gold pocket square) holding an envelope, smiling a practiced smile. Only Mr. Lau touches the card he is squeezing.' + BACC),
    ('CG-040', 45, '열세 번의 뱅커', [LOTTIE_B, S('20_daniel')], f'Four in the morning at a nearly empty mini baccarat table: {LB} seated alone as a guest with a small stack of chips and one chip placed in the red Banker area, jaw set, eyes on the table not the screen; above the table a scoreboard screen showing one very long column of red circles running down to the bottom of the grid and then turning sideways along the bottom row, no letters; the dealer (generic, burgundy vest) dealing; empty chairs, quiet pit, a single cocktail server in the distance.' + BACC + CARDS),
]
for cid, ch, ko, refs, body in CGS:
    add(cid, '이벤트 CG', 'cg', str(ch), f'art/cg/cg_{cid[3:]}_ch{ch}.png', '1920x1080', refs, ko, STYLE + '16:9 event illustration. ' + body + FACES + HANDS)

CC = [(37, 'Palazzo Lumen', 'a gold-tinted glass tower reflected in a fountain at blue hour'),
      (38, 'Punto Banco', 'two face-down cards on deep red felt beside a dealing shoe, gold light'),
      (39, 'The Road', 'a small paper scorecard of red and blue circles with a short pencil lying on it'),
      (40, 'Dragon Tiger', 'a gold dragon and a gold tiger painted on felt, a single card in front of each'),
      (41, 'Tiles', 'ivory Chinese domino tiles stacked face down beside a black dice cup'),
      (42, 'Sic Bo', 'three dice under a glass dome on a softly lit grid of squares'),
      (43, 'Red Lanterns', 'red silk lanterns glowing against a dark ceiling, one mandarin orange below'),
      (44, 'The Squeeze', 'a single bent playing card face down on red felt under a low lamp'),
      (45, 'Gambler’s Fallacy', 'a long column of red circles on a dark scoreboard screen, one empty chair in front')]
for n, t, scene in CC:
    add(f'CC-{n}', '챕터 카드', 'chapter_cards', str(n), f'art/chapters/ch{n}.png', '1920x1080', [], f'{n}장 {t}',
        STYLE + f'16:9 chapter title card, no text, no people faces, moody close-up of {scene}, strong negative space in the center for a title.')

os.makedirs(os.path.join(ROOT, 'docs/art/phase5'), exist_ok=True)
F = ['id', 'category', 'chapter', 'filename', 'size', 'reference', 'desc_ko', 'prompt']
with open(os.path.join(ROOT, 'docs/art/phase5/image_list.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, F, extrasaction='ignore'); w.writeheader(); w.writerows(rows)
OUT = os.path.join(ROOT, 'docs/art/step6')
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
    f.write('카지노 처음인데요 — 6차 그림 키트 (5부 37~45장), %d장\n\n' % len(rows))
    f.write('1_standing      라우 선생님 인물 시트 1장 + 스탠딩 11장 (다니엘 4, 메이 4, 라우 3)\n')
    f.write('                라우는 새 인물이다. 시트를 먼저 그리고, 라우 스탠딩과 CG-038·039에 그 시트를 참조로 쓴다\n')
    f.write('2_backgrounds   배경 7장 (팔라초 루멘)\n')
    f.write('3_cg            CG 6장 (CG-035 ~ CG-040)\n')
    f.write('4_chapter_cards 챕터 카드 9장 (CC-37 ~ CC-45)\n')
    f.write('refs/           참조 시트 (프롬프트의 「참조」에 적힌 그림). 로티는 B(데님), C(딜러 유니폼) 시트를 쓴다\n\n')
    f.write('파일 이름: Prompts.txt의 화살표 뒤 이름 그대로. WebP로 보내면 된다 (PNG도 받는다).\n')
    f.write('스탠딩은 흰 배경 그대로 보내면 된다 (배경 지우기는 받는 쪽에서 한다).\n')
    f.write('손: 손가락 다섯 개, 엄지는 안쪽, 주먹이면 엄지가 검지·중지 앞을 감싼다.\n')
    f.write('카드: 딜러 말고는 아무도 카드에 손대지 않는다. 테이블 위 글자·숫자는 넣지 않는다(표지판은 게임이 코드로 그린다).\n')
    f.write('팔라초 루멘에서 로티는 C 의상(딜러 유니폼)을 입지만, 금색 등불 핀 대신 작은 금색 연꽃 핀을 단다.\n')
    f.write('바카라 테이블의 플레이어·뱅커 칸은 파랑·빨강 색으로만 구분한다. 점수판 화면도 동그라미만, 글자·숫자 없음.\n')
with open(os.path.join(OUT, 'image_list.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, F, extrasaction='ignore'); w.writeheader(); w.writerows(rows)
print(len(rows), {k: sum(r['folder'] == k for r in rows) for k in order}, 'refs', len(os.listdir(rd)))
