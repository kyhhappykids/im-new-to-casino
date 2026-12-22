#!/usr/bin/env python3
"""받은 그림을 게임용 WebP로 넣는다. 그림 키트는 PNG로 받고, 저장소와 게임에는 WebP만 둔다.

  python3 tools/art_intake.py 받은.zip [받은폴더 ...]   zip이나 폴더 안의 art/**.png·webp → art/**.webp
  python3 tools/art_intake.py --repo                  저장소 art/ 안에 남은 PNG를 모두 WebP로
  python3 tools/art_intake.py --manifest              src/story/art_manifest.json만 다시 만든다

규칙
- 투명 그림(스탠딩·슬롯 기호): 알파 240 이상은 255로 올린다(생성 그림의 1% 비침 제거). 색 품질 90, 알파는 무손실.
- 불투명 그림(배경·CG·컷인·챕터 카드·시트): 품질 86.
- art/store/ 는 스팀·앱스토어 제출용이라 PNG 그대로 둔다(스토어가 WebP를 받지 않음).
"""
import csv, glob, json, os, sys, tempfile, zipfile
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, 'art')
LISTS = ['docs/art/phase1/image_list.csv', 'docs/art/phase1_step2/image_list.csv', 'docs/art/phase2/image_list.csv', 'docs/art/step3/image_list.csv', 'docs/art/phase3/image_list.csv', 'docs/art/phase4/image_list.csv', 'docs/art/phase5/image_list.csv', 'docs/art/phase6/image_list.csv', 'docs/art/phase7/image_list.csv', 'docs/art/phase8/image_list.csv', 'docs/art/phase9/image_list.csv']
KEEP_PNG = ('art/store/',)


def game_path(rel: str) -> str:
    """키트의 PNG 경로 → 게임이 읽는 경로"""
    return rel if rel.startswith(KEEP_PNG) else rel[:-4] + '.webp' if rel.endswith('.png') else rel


def convert(src: str, rel: str) -> tuple[int, int]:
    dst = os.path.join(ROOT, game_path(rel))
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    im = Image.open(src)
    if rel.startswith(KEEP_PNG):
        im.save(dst, optimize=False)
    elif im.mode in ('RGBA', 'LA', 'P') and 'A' in im.convert('RGBA').getbands():
        a = np.array(im.convert('RGBA'))
        if a[..., 3].min() < 255:
            a[..., 3][a[..., 3] >= 240] = 255
            Image.fromarray(a).save(dst, 'WEBP', quality=90, alpha_quality=100, method=6)
        else:
            Image.fromarray(a[..., :3]).save(dst, 'WEBP', quality=86, method=6)
    else:
        im.convert('RGB').save(dst, 'WEBP', quality=86, method=6)
    old = os.path.join(ROOT, rel)
    if old != dst and os.path.exists(old):
        os.remove(old)
    return os.path.getsize(src), os.path.getsize(dst)


def intake_dir(d: str) -> list[tuple[str, int, int]]:
    out = []
    files = glob.glob(os.path.join(d, '**', '*.png'), recursive=True) + glob.glob(os.path.join(d, '**', '*.webp'), recursive=True)
    for f in sorted(files):
        rel = os.path.relpath(f, d).replace(os.sep, '/')
        if rel.endswith('.webp'):
            rel = rel[:-5] + '.png'  # 이미 WebP로 받은 그림: 키트 경로(PNG)로 맞춘 뒤 같은 규칙으로 다시 저장
        i = rel.find('art/')
        if i < 0:
            continue
        rel = rel[i:]
        a, b = convert(f, rel)
        out.append((rel, a, b))
    return out


def manifest() -> int:
    m = {}
    for p in LISTS:
        for r in csv.DictReader(open(os.path.join(ROOT, p), encoding='utf-8-sig')):
            m[r['id']] = game_path(r['filename'])
    json.dump(m, open(os.path.join(ROOT, 'src/story/art_manifest.json'), 'w'), ensure_ascii=False, indent=0)
    return len(m)


def main(args: list[str]) -> None:
    done = []
    if '--repo' in args:
        with tempfile.TemporaryDirectory() as t:
            # 제자리 변환: 원본을 임시로 옮겨 두고 같은 경로로 넣는다
            for f in glob.glob(os.path.join(ART, '**', '*.png'), recursive=True):
                rel = os.path.relpath(f, ROOT).replace(os.sep, '/')
                if rel.startswith(KEEP_PNG):
                    continue
                tmp = os.path.join(t, rel); os.makedirs(os.path.dirname(tmp), exist_ok=True); os.replace(f, tmp)
            done += intake_dir(t)
    for a in args:
        if a.startswith('--'):
            continue
        if a.endswith('.zip'):
            with tempfile.TemporaryDirectory() as t:
                zipfile.ZipFile(a).extractall(t)
                done += intake_dir(t)
        else:
            done += intake_dir(a)
    n = manifest()
    if done:
        before = sum(x[1] for x in done); after = sum(x[2] for x in done)
        print(f'{len(done)}장: {before / 1e6:.1f} MB → {after / 1e6:.1f} MB ({after / before * 100:.0f}%)')
    print(f'manifest {n}개')


if __name__ == '__main__':
    main(sys.argv[1:])
