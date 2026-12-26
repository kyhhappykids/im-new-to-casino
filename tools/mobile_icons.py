"""App icon and splash screens for the Capacitor Android project (mobile/android), from art/store/app_icon.png
and the English library logo. Run after `npx cap add android`: python3 tools/mobile_icons.py"""
import os
from PIL import Image, ImageDraw
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
res = os.path.join(R, 'mobile/android/app/src/main/res')
icon = Image.open(os.path.join(R, 'art/store/app_icon.png')).convert('RGB')
logo = Image.open(os.path.join(R, 'art/store/steam/en/library_logo.png')).convert('RGBA')
BG = (20, 7, 15)  # #14070f, capacitor backgroundColor
edge = icon.getpixel((4, 4))
for d, px in {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}.items():
    i = icon.resize((px, px), Image.LANCZOS)
    i.save(f'{res}/mipmap-{d}/ic_launcher.png')
    mask = Image.new('L', (px * 4, px * 4), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, px * 4 - 1, px * 4 - 1], fill=255)
    r = Image.new('RGBA', (px, px)); r.paste(i, (0, 0), mask.resize((px, px), Image.LANCZOS)); r.save(f'{res}/mipmap-{d}/ic_launcher_round.png')
    fg = int(px * 108 / 48); inner = int(fg * 0.66)
    f = Image.new('RGBA', (fg, fg), edge + (255,)); f.paste(icon.resize((inner, inner), Image.LANCZOS), ((fg - inner) // 2,) * 2)
    f.save(f'{res}/mipmap-{d}/ic_launcher_foreground.png')
with open(f'{res}/values/ic_launcher_background.xml', 'w') as fh:
    fh.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#%02X%02X%02X</color>\n</resources>\n' % edge)

def splash(w, h):
    s = Image.new('RGB', (w, h), BG)
    lw = int(min(w, h * 16 / 9) * 0.55)
    l = logo.copy(); l.thumbnail((lw, lw)); s.paste(l, ((w - l.width) // 2, (h - l.height) // 2), l)
    return s
for d, (w, h) in {'mdpi': (480, 320), 'hdpi': (800, 480), 'xhdpi': (1280, 720), 'xxhdpi': (1600, 960), 'xxxhdpi': (1920, 1280)}.items():
    splash(w, h).save(f'{res}/drawable-land-{d}/splash.png')
    splash(h, w).save(f'{res}/drawable-port-{d}/splash.png')
splash(480, 320).save(f'{res}/drawable/splash.png')
print('icons and splash written')
