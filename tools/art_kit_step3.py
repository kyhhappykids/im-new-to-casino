#!/usr/bin/env python3
"""그림 3차 키트: 1단계에서 남은 그림(CG·컷인·챕터 카드·슬롯·키 비주얼) + 2부 그림 전부.
docs/art/phase1/image_list.csv와 docs/art/phase2/image_list.csv에서 뽑아 프롬프트를 손보고, 참조 시트를 붙인다.
python3 tools/art_kit_step3.py  →  docs/art/step3/
"""
import csv, os, re, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P1 = list(csv.DictReader(open(os.path.join(ROOT, 'docs/art/phase1/image_list.csv'), encoding='utf-8-sig')))
P2 = list(csv.DictReader(open(os.path.join(ROOT, 'docs/art/phase2/image_list.csv'), encoding='utf-8-sig')))
OUT = os.path.join(ROOT, 'docs/art/step3')
STYLE = P1[0]['prompt'].split('#1E5E3A. ')[0] + '#1E5E3A. '
HANDS = ' Hands anatomically correct: five fingers each, thumb on the inner side of the hand; when a hand makes a fist, the thumb wraps across the front of the index and middle fingers.'
FACES = ' Every named character must match their attached reference sheet exactly: face, hair, outfit, colors, relative height. Ignore the hand close-ups on the sheets.'

S = lambda n, o='A': f'art/characters/{n}/sheet_{o}.png'
LOTTIE_A, LOTTIE_B, LOTTIE_C = S('01_lottie'), S('01_lottie', 'B'), S('01_lottie', 'C')
NINA_A, NINA_B = S('02_nina'), S('02_nina', 'B')
LOTTIE_A_TXT = 'Lottie (young white American woman, long wavy honey-blonde hair, green eyes, champagne sequined birthday dress)'
LOTTIE_B_TXT = 'Lottie (young white American woman, long wavy honey-blonde hair in a loose ponytail, green eyes, oversized vintage denim jacket, white t-shirt, black jeans, white sneakers)'
LOTTIE_C_TXT = 'Lottie (young white American woman, honey-blonde hair in a neat low bun, green eyes, Silver Lantern dealer uniform: white long-sleeve shirt, burgundy vest, black bow tie, small gold lantern pin, black slacks)'

# CG·컷인: 프롬프트 본문 고침과 참조 시트
CG = {
    'CG-001': ([LOTTIE_A, 'art/characters/90_extras/limo_driver.png'], None),
    'CG-002': ([LOTTIE_A, 'art/characters/90_extras/dealer_m.png'], '16:9 event illustration. Lottie in her champagne birthday dress at a crowded luxury blackjack table piling chips on the small side-bet circles, the dealer neutral, other players exchanging worried looks.'),
    'CG-003': ([LOTTIE_A], '16:9 event illustration. close-up of a roulette wheel with three green zero pockets side by side, the ball resting in a green pocket, Lottie in her champagne birthday dress behind it with a shocked face, crowd groaning.'),
    'CG-004': ([LOTTIE_A, S('11_victor'), S('26_theodore')], None),
    'CG-005': ([LOTTIE_A], None),
    'CG-006': ([LOTTIE_A, NINA_B], '16:9 event illustration. Nina in her leather jacket finding exhausted Lottie, still in her rumpled champagne birthday dress, sitting on a suitcase under the glowing LED canopy street at dawn, Nina holding two coffees, half amused half worried.'),
    'CG-007': ([LOTTIE_B, S('06_carmen')], None),
    'CG-008': ([LOTTIE_B, NINA_A], None),
    'CG-009': ([LOTTIE_B, NINA_A, 'art/characters/90_extras/dealer_f.png'], None),
    'CG-010': ([LOTTIE_B], None),
    'CG-011': ([LOTTIE_B, S('05_marisol')], None),
    'CG-012': ([LOTTIE_B, NINA_A], None),
    'CG-013': ([LOTTIE_B, S('13_robert')], None),
    'CG-014': ([LOTTIE_B], None),
    'CG-015': ([LOTTIE_B, NINA_A], None),
    'CG-016': ([S('03_sal')], '16:9 event illustration. sepia flashback: Sal Castellano about thirty years younger (same face, dark hair instead of gray) in a 1970s suit proudly opening the doors of a small downtown casino under a vintage lantern-shaped neon sign without letters.'),
}
CUT = {
    'CUT-seven_out': 'Lottie frozen in horror as two dice land showing four and three, the table groaning in the background.',
    'CUT-blackjack': 'Lottie slamming down an ace and a king of spades on green felt with a triumphant grin, dynamic angle, speed lines.',
}
# 2부 새 CG (대본 part2.ts에 cg로 걸려 있음)
NEW_CG = [
    ('CG-017', '10', 'art/cg/cg_017_ch10.png', '지하 연습실: 손 털기', [LOTTIE_B, S('04_otis'), S('07_priya')],
     'Casino basement training room with one worn craps table; Otis in his dark suit watching sternly with arms folded while Lottie in her denim jacket claps once and shows both open palms toward a ceiling camera dome, Priya in her maroon hoodie copying her beside the table, fluorescent light and a warm desk lamp.'),
    ('CG-018', '12', 'art/cg/cg_018_ch12.png', '프리 오즈', [LOTTIE_B, S('07_priya'), S('04_otis')],
     'Close view over a craps layout: Lottie carefully stacking a tall pile of chips behind a small pass line bet while Priya points at a notebook full of fractions, Otis\' hand resting on the rail, a white ON puck on the six.'),
    ('CG-019', '14', 'art/cg/cg_019_ch14.png', '칩 자르기', [NINA_A, LOTTIE_B],
     'Nina in her dark suit at a roulette layout cutting a stack of colored wheel chips into four neat stacks of five with one finger, a small crystal marker standing on one number, Lottie leaning in wide-eyed.'),
    ('CG-020', '16', 'art/cg/cg_020_ch16.png', '오스카의 주사위', [S('29_oscar'), S('14_dusty'), LOTTIE_B],
     'Old western-style downtown casino with brass and cowhide; Oscar in his dice-print bowling shirt holding two dice between two fingers, sixes facing up, staring intently at the far wall of the craps table, Dusty in cowboy hat laughing behind the table, Lottie watching puzzled.'),
    ('CG-021', '17', 'art/cg/cg_021_ch17.png', '오디션', [LOTTIE_C, NINA_A, S('04_otis'), S('14_dusty')],
     'Lottie in her dealer uniform standing behind a craps table showing both open palms after finishing, confident; Otis, Nina and Dusty sitting on the player side as test players, Dusty applauding, Otis checking his watch with a hidden smile.'),
    ('CG-022', '18', 'art/cg/cg_022_ch18.png', '감시실', [S('15_joy'), LOTTIE_C],
     'Dim casino surveillance room with a wall of monitors showing overhead views of tables; Joy in her black hoodie with a headset around her neck pausing a frame of a roulette layout where one brown chip is sliding onto a number, Lottie in her dealer uniform standing beside her, relieved.'),
]
CC_FEAT = {0: ('Lottie in her champagne birthday dress', [LOTTIE_A])}
STAND_C = ['neutral', 'smile', 'determined', 'surprised', 'troubled', 'excited']

rows = []
def add(r, cat, folder, refs, prompt):
    rows.append(dict(id=r['id'], category=cat, folder=folder, chapter=r.get('chapter', ''), filename=r['filename'], size=r['size'],
                     reference=' ; '.join(refs), desc_ko=r['desc_ko'], prompt=prompt))

# 1) 로티 딜러 의상 시트 + 스탠딩
add(dict(id='01_lottie-sheetC', chapter='-', filename=LOTTIE_C, size='1920x1080', desc_ko='로티 딜러 의상 시트 (2부)'), '인물 시트', 'characters', [LOTTIE_A, LOTTIE_B],
    STYLE + LOTTIE_C_TXT.replace('Lottie (', '').rstrip(')') + ', black low-heeled shoes, no name tag text. Same face, eyes and hair color as the attached sheets. character reference sheet, front view, side view, back view, full body, 4 facial expressions (neutral, smile, surprised, serious), color palette swatches, plain light gray background.' + HANDS)
for fc in STAND_C:
    add(dict(id=f'lottie-C-{fc}', chapter='17-18', filename=f'art/characters/01_lottie/stand_C_{fc}.png', size='1024x1536', desc_ko=f'로티 딜러 의상 {fc}'), '스탠딩', 'standing', [LOTTIE_C],
        STYLE + LOTTIE_C_TXT.replace('Lottie (', '').rstrip(')') + f', {fc} expression. full body standing sprite, facing slightly left, plain pure white background, even lighting, no ground shadow. Use the attached reference sheet; match face, hair, outfit, colors and height exactly, but ignore its hand close-ups.' + HANDS + ' Arms relaxed at the sides.')
# 2) 2부 목록 (배경·챕터 카드·스탠딩)
for r in P2:
    cat = r['category']
    if cat == '스탠딩':
        p = r['prompt'].replace(' Hands anatomically correct: five fingers each, thumb on the inner side of the hand, relaxed natural pose.', HANDS + ' Arms relaxed at the sides.')
        add(r, cat, 'standing', [r['reference']], p)
    elif cat == '배경':
        add(r, cat, 'backgrounds', [], r['prompt'])
    elif cat == '챕터 카드':
        add(r, cat, 'chapter_cards', [], r['prompt'])
# 3) 1단계에서 남은 것
for r in P1:
    cat, body = r['category'], r['prompt'].split('#1E5E3A. ', 1)[-1]
    if cat == '이벤트 CG':
        refs, fix = CG[r['id']]
        add(r, cat, 'cg', refs, STYLE + (fix or body) + FACES + HANDS)
    elif cat == '컷인':
        head = body.split('no text. ')[0] + 'no text. '
        act = CUT.get(r['id'], body.split('no text. ')[1])
        act = act.replace('Lottie', LOTTIE_B_TXT, 1)
        add(r, cat, 'cutin', [LOTTIE_B], STYLE + head + act + FACES + HANDS)
    elif cat == '챕터 카드':
        n = int(re.search(r'CC-(\d+)', r['id']).group(1))
        feat, refs = CC_FEAT.get(n, ('Lottie in her denim jacket', [LOTTIE_B]))
        add(r, cat, 'chapter_cards', refs, STYLE + body.replace('featuring Lottie.', f'featuring {feat}, small in the frame, no other people.') + FACES + HANDS)
    elif cat == '슬롯':
        p = body.replace('plain white background', 'plain pure white background (it will be keyed out), no drop shadow')
        add(r, cat, 'slots', [], STYLE + p)
    elif cat == '스토어':
        add(r, cat, 'store', [LOTTIE_A, NINA_A], STYLE + body + ', no text, no logos.' + FACES + HANDS)
for cid, ch, fn, ko, refs, body in NEW_CG:
    add(dict(id=cid, chapter=ch, filename=fn, size='1920x1080', desc_ko=ko), '이벤트 CG', 'cg', refs, STYLE + '16:9 event illustration. ' + body + FACES + HANDS)

if os.path.isdir(OUT): shutil.rmtree(OUT)
os.makedirs(OUT)
order = ['characters', 'standing', 'backgrounds', 'cg', 'cutin', 'chapter_cards', 'slots', 'store']
rows.sort(key=lambda r: (order.index(r['folder']), r['id']))
with open(os.path.join(OUT, 'image_list.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, ['id', 'category', 'chapter', 'filename', 'size', 'reference', 'desc_ko', 'prompt'], extrasaction='ignore')
    w.writeheader(); w.writerows(rows)
for i, folder in enumerate(order, 1):
    part = [r for r in rows if r['folder'] == folder]
    d = os.path.join(OUT, f'{i}_{folder}'); os.makedirs(d)
    with open(os.path.join(d, 'Prompts.txt'), 'w', encoding='utf-8') as f:
        for r in part:
            f.write(f"[{r['id']}] {r['desc_ko']}  →  {r['filename']}  ({r['size']})\n")
            if r['reference']: f.write(f"참조: {r['reference']}\n")
            f.write(r['prompt'] + '\n\n')
counts = {folder: sum(r['folder'] == folder for r in rows) for folder in order}
print(len(rows), counts)
