#!/usr/bin/env python3
"""1단계 2차 그림 키트: 배경 20장 + 스탠딩 76장. docs/art/phase1/image_list.csv에서 뽑아 고치고 더한다.
python3 tools/art_kit_step2.py  →  docs/art/phase1_step2/
"""
import csv, os, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'docs/art/phase1/image_list.csv')
OUT = os.path.join(ROOT, 'docs/art/phase1_step2')
rows = list(csv.DictReader(open(SRC, encoding='utf-8-sig')))
STYLE = rows[0]['prompt'].split('. ')[0] + '. '  # 공통 화풍 문장
STYLE = rows[0]['prompt'][:rows[0]['prompt'].index('young white American')]
BG_HEAD = 'background art only, no people, wide establishing shot, 16:9. '

fix = {  # 대본에 맞춰 고친 배경
    'BG-lantern_pit': 'small cozy downtown casino pit, low ceiling, deep red carpet patterned with small gold lantern motifs, four blackjack tables, one craps table, one roulette table, warm neon accents, rope stanchions around the dealers\' side of the pit.',
    'BG-lantern_cage': 'downtown casino cashier cage, brass bars and glass windows, counting trays, a large vintage round wall clock with simple tick marks and no numerals hanging above the cage, deep red carpet with small gold lantern motifs, low ceiling.',
    'BG-lantern_exterior': 'small old downtown casino exterior at night under a giant curved LED canopy street, vintage neon lantern-shaped sign without letters, two bulbs of the sign dark, worn but charming.',
}
new = [
    ('BG-lantern_exterior_day', '배경', '1', 'art/bg/lantern_exterior_day.png', '1920x1080', '실버 랜턴 외관 (아침)',
     'small old downtown casino exterior in bright morning daylight under a giant curved canopy with its lights off, vintage lantern-shaped sign without letters, sidewalk being hosed down, empty street, worn but charming.'),
    ('BG-fremont_street_day', '배경', '3', 'art/bg/fremont_street_day.png', '1920x1080', '프리몬트 거리 (낮)',
     'pedestrian street under a giant curved canopy in daytime, canopy lights off, soft shade, vintage neon signs without letters unlit, a few closed souvenir stands.'),
    ('BG-gaming_control', '배경', '1', 'art/bg/gaming_control.png', '1920x1080', '게이밍 컨트롤 등록 사무실',
     'plain government office waiting room, rows of gray plastic chairs, service counter with glass partitions, a fingerprint scanner on the counter, blank number display with no digits, beige walls, fluorescent lights, no flags, no seals, no text.'),
]
ref = {  # 스탠딩 → 시트
    '01_lottie-A': 'art/characters/01_lottie/sheet_A.png', 'lottie-B': 'art/characters/01_lottie/sheet_B.png',
    '02_nina-A': 'art/characters/02_nina/sheet_A.png', 'nina-B': 'art/characters/02_nina/sheet_B.png',
}
os.makedirs(OUT, exist_ok=True)
out_rows = []
for r in rows:
    if r['category'] == '배경':
        if r['id'] in fix:
            r = dict(r); r['prompt'] = STYLE + BG_HEAD + fix[r['id']]; r['desc_ko'] += ' (대본에 맞춰 수정)'
        r = dict(r); r['reference'] = ''
        out_rows.append(r)
for n in new:
    out_rows.append(dict(zip(['id', 'category', 'chapter', 'filename', 'size', 'desc_ko'], n[:6]), prompt=STYLE + BG_HEAD + n[6], reference=''))
for r in rows:
    if r['category'] != '스탠딩':
        continue
    r = dict(r)
    key = r['id'].rsplit('-', 1)[0]
    if key in ref: r['reference'] = ref[key]
    elif r['id'].startswith('EX-'): r['reference'] = '(없음: 처음 그린 장이 기준)'
    else:
        num = key.split('-')[0]
        r['reference'] = f'art/characters/{num}/sheet_A.png'
    r['prompt'] = r['prompt'].replace('Match the reference sheet exactly.', 'Use the attached reference sheet; match face, hair, outfit, colors and height exactly, but ignore its hand close-ups. Hands anatomically correct: five fingers each, thumb on the inner side of the hand, relaxed natural pose.')
    out_rows.append(r)
with open(os.path.join(OUT, 'image_list.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, ['id', 'category', 'chapter', 'filename', 'size', 'reference', 'desc_ko', 'prompt'], extrasaction='ignore')
    w.writeheader(); w.writerows(out_rows)
for cat, folder in (('배경', 'backgrounds'), ('스탠딩', 'standing')):
    os.makedirs(os.path.join(OUT, folder), exist_ok=True)
    with open(os.path.join(OUT, folder, 'Prompts.txt'), 'w', encoding='utf-8') as f:
        for r in out_rows:
            if r['category'] != cat: continue
            f.write(f"[{r['id']}] {r['desc_ko']}  →  {r['filename']}  ({r['size']})\n")
            if r.get('reference'): f.write(f"참조 시트: {r['reference']}\n")
            f.write(r['prompt'] + '\n\n')
print(len([r for r in out_rows if r['category'] == '배경']), 'backgrounds,', len([r for r in out_rows if r['category'] == '스탠딩']), 'standing')
