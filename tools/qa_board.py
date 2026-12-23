#!/usr/bin/env python3
"""그림 검수판 만들기: 사람이 나오는 그림(시트·스탠딩·CG·엔딩·컷인·카드·스토어)을 1400px WebP로 줄이고 목록(data.json)을 만든다.
python3 tools/qa_board.py /home/claude/qa_page   →  <out>/index.html, data.json, img/*.webp  (페이지 원본은 docs/qa_board/index.html)
검수 결과는 페이지의 데이터베이스 reviews/<이미지 키> 에 {s: ok|bad|ask, n: 메모, t: 시각} 으로 남는다.
"""
import csv, glob, json, os, shutil, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/qa_page'
os.makedirs(f'{OUT}/img', exist_ok=True)
shutil.copy(f'{ROOT}/docs/qa_board/index.html', f'{OUT}/index.html')
meta = {}
for p in sorted(glob.glob(f'{ROOT}/docs/art/*/image_list.csv')):
    for r in csv.DictReader(open(p, encoding='utf-8-sig')):
        fn = r['filename']; fn = fn if fn.startswith('art/store/') else fn[:-4] + '.webp' if fn.endswith('.png') else fn
        meta[fn] = {'id': r['id'], 'desc': r.get('desc_ko', ''), 'ch': r.get('chapter', '')}
files = (sorted(glob.glob(f'{ROOT}/art/characters/**/*.webp', recursive=True)) + sorted(glob.glob(f'{ROOT}/art/cg/*.webp'))
         + sorted(glob.glob(f'{ROOT}/art/cutin/*.webp')) + sorted(glob.glob(f'{ROOT}/art/cards/*.webp'))
         + [f'{ROOT}/art/store/{n}.png' for n in ['key_visual', 'capsule_art', 'vertical_art', 'hero_art']]
         # 챕터 카드·배경 가운데 사람(또는 손)이 보이는 것: 눈으로 골랐다 (나머지 챕터 카드 61장·배경 63장·슬롯 그림에는 사람이 없다)
         + [f'{ROOT}/art/chapters/ch{n:02d}.webp' for n in (0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 13, 18)]
         + [f'{ROOT}/art/bg/ashford_dining.webp'])
recs = []
for f in files:
    rel = os.path.relpath(f, ROOT); m = meta.get(rel, {}); parts = rel.split('/'); base = os.path.basename(rel)
    if parts[1] == 'characters': who = parts[2].split('_', 1)[1]; group = '시트' if base.startswith('sheet') else '스탠딩'
    elif parts[1] == 'cg': who = ''; group = '엔딩 CG' if base.startswith('end_') else '이벤트 CG'
    elif parts[1] == 'cutin': who = 'lottie'; group = '컷인'
    elif parts[1] == 'cards': who = ''; group = '카드'
    elif parts[1] == 'chapters': who = ''; group = '챕터 카드'
    elif parts[1] == 'bg': who = ''; group = '배경'
    else: who = ''; group = '스토어'
    im = Image.open(f); W, H = im.size; im = im.convert('RGBA') if im.mode in ('RGBA', 'LA', 'P') else im.convert('RGB')
    s = min(1, 1400 / max(W, H)); t = im.resize((round(W * s), round(H * s)), Image.LANCZOS) if s < 1 else im
    key = rel.replace('art/', '', 1).rsplit('.', 1)[0].replace('/', '__')
    t.save(f'{OUT}/img/{key}.webp', 'WEBP', quality=80, method=4)
    recs.append({'k': key, 'f': rel, 'g': group, 'w': who, 'id': m.get('id', ''), 'd': m.get('desc', ''), 'ch': m.get('ch', ''), 'W': W, 'H': H})
fixed = json.load(open(f'{ROOT}/tools/handfix/changed.json')) if os.path.exists(f'{ROOT}/tools/handfix/changed.json') else {}
kit = json.load(open(f'{ROOT}/tools/handfix/kit11.json')) if os.path.exists(f'{ROOT}/tools/handfix/kit11.json') else {}
redrawn = set(json.load(open(f'{ROOT}/tools/handfix/redrawn.json'))) if os.path.exists(f'{ROOT}/tools/handfix/redrawn.json') else set()
fixed12 = json.load(open(f'{ROOT}/tools/handfix/kit12.json')) if os.path.exists(f'{ROOT}/tools/handfix/kit12.json') else {}
for r in recs:
    if r['f'] in fixed12: r['fx'] = '12차: ' + fixed12[r['f']]; continue
    if r['f'] in redrawn: r['fx'] = '11차: ChatGPT로 다시 그림'; continue
    if r['f'] in kit: r['kit'] = kit[r['f']]
    if r['f'] in fixed:
        r['fx'] = ('손 교체 (A 미소 표정의 손)' if r['f'].endswith('01_lottie/stand_A_crying.webp')
                   else '청자켓 디테일 단순화' + (' + 왼손 누끼 정리' if fixed[r['f']] else '') if '/01_lottie/' in r['f'] and ('stand_B' in r['f'] or 'sheet_B' in r['f'])
                   else '늘어뜨린 왼손 틈의 누끼 찌꺼기 정리')
import hashlib
for r in recs:  # 같은 이름으로 바뀐 그림을 브라우저가 예전 것으로 보여주지 않게
    r['v'] = hashlib.md5(open(f"{OUT}/img/{r['k']}.webp", 'rb').read()).hexdigest()[:8]
with open(f'{OUT}/data.json', 'w', encoding='utf-8') as fp:
    fp.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in recs) + '\n]\n')
print(len(recs), '장 →', OUT)
