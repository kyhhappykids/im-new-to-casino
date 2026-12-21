#!/usr/bin/env python3
"""4부 그림 목록과 키트: 배경 8, 스탠딩 11, CG 6, 챕터 카드 9 = 34장.
python3 tools/art_kit_phase4.py  →  docs/art/phase4/image_list.csv (게임 목록) + docs/art/step5/ (그리는 사람용 키트)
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

BGS = [
    ('paradise_exterior', 28, '파라다이스 외관', 'a modern forty-story glass resort tower in the middle of the Las Vegas Strip in bright morning sun, a huge pool deck visible beside it with palm trees and white cabanas, a long line of young people in swimwear at a dayclub entrance, no signage letters.'),
    ('paradise_pool', 28, '파라다이스 풀장', 'a Las Vegas dayclub pool party venue: turquoise pool, white cabanas with misters, a DJ booth, palm trees, and three blackjack tables under large white umbrellas at the edge of the pool deck, felt slightly wet, bright midday sun.'),
    ('paradise_pit', 29, '파라다이스 카드 피트', 'an indoor casino card pit in a modern Strip resort: a ring of different card tables with colorful felts (blackjack variants, three card poker with three betting circles, a pai gow poker table with a dragon on the felt), cool blue and gold lighting, low ceiling with chandeliers, a pit podium in the center.'),
    ('paradise_backstage', 28, '파라다이스 직원 구역', 'a casino back-of-house dealer break room and corridor: lockers, a time clock, a shift schedule board without readable text, vending machine, a mirror with a sign-in clipboard, fluorescent light, a door to the casino floor.'),
    ('paradise_cabana', 35, '파라다이스 카바나', 'a luxury private poolside cabana with white curtains tied back, a single blackjack table with a padded rail inside, champagne bucket on a side table, view of the pool and the Strip towers behind, afternoon sun.'),
    ('belle_riviera_exterior', 34, '벨 리비에라 외관', 'a classic 1959 glamour resort on the Las Vegas Strip at dusk: palm-lined curved drive, an arched white porte-cochere, Mediterranean blue tile accents, warm marquee lights without readable letters, a doorman stand.'),
    ('belle_riviera_poker', 34, '벨 리비에라 포커룸', 'a large elegant casino poker room: about thirty poker tables with green felt and padded rails, a brass rail along the walkway, a big waiting-list screen with no readable text, warm wood and blue tile, chandeliers.'),
    ('belle_riviera_tournament', 36, '벨 리비에라 토너먼트 구역', 'a poker tournament area in a classic resort: ten poker tables in rows, large tournament clock screens on the walls with no readable text, chip racks, a tournament director podium, evening light.'),
]
for name, ch, ko, body in BGS:
    add(f'BG-{name}', '배경', 'backgrounds', str(ch), f'art/bg/{name}.png', '1920x1080', [], ko, STYLE + BG + body)

CAST = [('23_bridget', '브리짓', ['neutral', 'smile', 'laughing', 'annoyed']), ('25_grace', '그레이스', ['neutral', 'smile', 'laughing', 'serious']),
        ('10_wei', '웨이 린', ['neutral', 'smile', 'serious'])]
for num, ko, faces in CAST:
    for fc in faces:
        add(f'{num}-A-{fc}', '스탠딩', 'standing', '28-36', f'art/characters/{num}/stand_A_{fc}.png', '1024x1536', [S(num)], f'{ko} {fc}',
            STYLE + desc(num) + f', {fc} expression. full body standing sprite, facing slightly left, plain pure white background, even lighting, no ground shadow. Use the attached reference sheet; match face, hair, outfit, colors and height exactly, but ignore its hand close-ups.' + HANDS + ' Arms relaxed at the sides.')

LD = 'Lottie (young white American woman, honey-blonde hair in a neat low bun, green eyes, dealer uniform: white long-sleeve shirt, burgundy vest, black bow tie, a small gold palm-tree pin instead of a lantern pin, black slacks)'
LB = 'Lottie (young white American woman, long wavy honey-blonde hair in a loose ponytail, green eyes, oversized vintage denim jacket, white t-shirt, black jeans)'
CGS = [
    ('CG-029', 28, '풀사이드 블랙잭', [LOTTIE_C, S('26_theodore'), S('23_bridget')], f'{LD} dealing blackjack at a table under a big white umbrella beside a turquoise dayclub pool, cheerful guests in swimwear and sunglasses seated at the table, Theodore Blackwood in a black suit standing behind her with arms folded, watching; Bridget in a bartender vest passing with a tray of drinks, bright sun.' + CARDS),
    ('CG-030', 29, '스패니시 21 슈퍼 보너스', [LOTTIE_C, S('26_theodore'), S('07_priya')], f'At a Spanish 21 table, a delighted retired schoolteacher (older white woman, gray bob, cardigan) with hands raised in shock; in front of her on the felt three sevens of diamonds lying face up, and the dealer\'s upcard also a seven of diamonds; {LD} behind the table smiling with her hands open and away from the cards; Theodore leaning in with a rare surprised expression; Priya at the end of the table grinning.' + CARDS),
    ('CG-031', 31, '쓰리 카드 포커', [LOTTIE_C, S('07_priya')], f'A three card poker table seen from above at an angle: each seat has three betting circles labeled by shape only (no letters), three cards face up in front of each player, {LD} dealing, turning over the dealer\'s three cards with one hand; a loud man in a Hawaiian shirt groaning, a woman with a folded hand; Priya watching with a notebook.' + CARDS),
    ('CG-032', 33, '파이고우 포커', [LOTTIE_C, S('26_theodore')], f'A quiet pai gow poker table with a dragon pattern on the felt: an elderly African man of about eighty (Mr. Okafor, neat gray beard, flat cap, tweed jacket) carefully setting his seven cards into a front row of two cards and a back row of five cards, a joker card visible; {LD} behind the table waiting patiently; Theodore at the podium in the background.' + CARDS),
    ('CG-033', 35, '카바나의 시드니', [LOTTIE_C, S('28_sydney')], f'Inside a luxury poolside cabana, Sydney (platinum blonde, white designer pantsuit, sunglasses pushed up) lounging at a private blackjack table with a smug grin and a glass of champagne, tall stacks of chips; {LD} behind the table counting out chips face up with a calm professional face, cards on the felt.' + CARDS),
    ('CG-034', 36, '새틀라이트', [LOTTIE_B, S('25_grace'), S('10_wei'), S('02_nina'), S('07_priya')], f'A poker tournament table late at night with only two players left: {LB} pushing her chips all in, facing a tiny silent grandmother (white hair, cardigan, very calm) with a small stack; Grace Watson in a black blazer standing as tournament director; on the rail behind, Nina, Priya and Wei Lin (long black high ponytail, dark green mandarin-collar jacket with gold frog buttons) watching; tournament clock screen glowing in the background with no readable numbers.' + CARDS),
]
for cid, ch, ko, refs, body in CGS:
    add(cid, '이벤트 CG', 'cg', str(ch), f'art/cg/cg_{cid[3:]}_ch{ch}.png', '1920x1080', refs, ko, STYLE + '16:9 event illustration. ' + body + FACES + HANDS)

CC = [(28, 'Paradise Pool', 'a wet blackjack table edge under a white umbrella with sunlight sparkling on pool water'),
      (29, 'Spanish 21', 'three face-down cards fanned on red felt beside a stack of chips, warm pit lights'),
      (30, 'Free Bet', 'a single bright yellow lammer button resting next to a stack of chips on blackjack felt'),
      (31, 'Three Cards', 'three betting circles in a row on blue felt with a single chip in each'),
      (32, 'Hold’em vs the House', 'a dealer button and two face-down cards on felt under a spotlight'),
      (33, 'Pai Gow Poker', 'a joker card lying beside a small porcelain dragon on dark green felt'),
      (34, 'Belle Riviera', 'a brass rail and empty poker table under a chandelier, blue tiles'),
      (35, 'Old Friends', 'a champagne glass with a lipstick mark beside a pair of sunglasses on a white cabana table'),
      (36, 'Satellite', 'a tournament clock glowing above a lone short stack of chips')]
for n, t, scene in CC:
    add(f'CC-{n}', '챕터 카드', 'chapter_cards', str(n), f'art/chapters/ch{n}.png', '1920x1080', [], f'{n}장 {t}',
        STYLE + f'16:9 chapter title card, no text, no people faces, moody close-up of {scene}, strong negative space in the center for a title.')

os.makedirs(os.path.join(ROOT, 'docs/art/phase4'), exist_ok=True)
F = ['id', 'category', 'chapter', 'filename', 'size', 'reference', 'desc_ko', 'prompt']
with open(os.path.join(ROOT, 'docs/art/phase4/image_list.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, F, extrasaction='ignore'); w.writeheader(); w.writerows(rows)
OUT = os.path.join(ROOT, 'docs/art/step5')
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
    f.write('카지노 처음인데요 — 5차 그림 키트 (4부 28~36장), %d장\n\n' % len(rows))
    f.write('1_standing      스탠딩 11장 (브리짓 4, 그레이스 4, 웨이 린 3)\n')
    f.write('2_backgrounds   배경 8장 (파라다이스 5, 벨 리비에라 3)\n')
    f.write('3_cg            CG 6장 (CG-029 ~ CG-034)\n')
    f.write('4_chapter_cards 챕터 카드 9장 (CC-28 ~ CC-36)\n')
    f.write('refs/           참조 시트 (프롬프트의 「참조」에 적힌 그림). 로티는 B(데님), C(딜러 유니폼) 시트를 쓴다\n\n')
    f.write('파일 이름: Prompts.txt의 화살표 뒤 이름 그대로. WebP로 보내면 된다 (PNG도 받는다).\n')
    f.write('스탠딩은 흰 배경 그대로 보내면 된다 (배경 지우기는 받는 쪽에서 한다).\n')
    f.write('손: 손가락 다섯 개, 엄지는 안쪽, 주먹이면 엄지가 검지·중지 앞을 감싼다.\n')
    f.write('카드: 딜러 말고는 아무도 카드에 손대지 않는다. 테이블 위 글자·숫자는 넣지 않는다(표지판은 게임이 코드로 그린다).\n')
    f.write('파라다이스에서 로티는 C 의상(딜러 유니폼)을 입지만, 금색 등불 핀 대신 작은 야자수 핀을 단다.\n')
with open(os.path.join(OUT, 'image_list.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, F, extrasaction='ignore'); w.writeheader(); w.writerows(rows)
print(len(rows), {k: sum(r['folder'] == k for r in rows) for k in order}, 'refs', len(os.listdir(rd)))
