#!/usr/bin/env python3
"""Draws the wave-1 table layouts and the Silver Lantern chips as SVG.

python3 tools/gen_vectors.py      writes assets/tables/*.svg + *.zones.json, assets/chips/sl_*.svg

Tables are 1280x720, the game's stage size, seen from the player's seat. Their text uses the
game's fonts (Cinzel, Nunito), so the game puts them into the page inline, not as <img>.
Each table comes with a zones file: where the seats, cards and betting areas are, so the
screen code never hard-codes coordinates.
Chips have no text (an <img> cannot load the game's fonts): the numbers are drawn as strokes.
"""
import json, math, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TABLES = os.path.join(ROOT, 'assets', 'tables')
CHIPS = os.path.join(ROOT, 'assets', 'chips')
W, H = 1280, 720
SERIF = "Cinzel, 'Playfair Display', Georgia, serif"
SANS = "Nunito, 'Segoe UI', Arial, sans-serif"
GOLD, GOLD_DIM, CREAM = '#e3c46e', '#b8963f', '#f4eedd'
RED_N = {1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36}
NUM_RED, NUM_BLACK, ZERO_GREEN = '#b3242b', '#17151a', '#1f7a3f'
DOUBLE = [0,28,9,26,30,11,7,20,32,17,5,22,34,15,3,24,36,13,1,'00',27,10,25,29,12,8,19,31,18,6,21,33,16,4,23,35,14,2]
SINGLE = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26]
TRIPLE = [0, '000', '00'] + SINGLE[1:]


def f(x):
    return f'{x:.1f}'.rstrip('0').rstrip('.')


def defs_felt(felt, felt_dark):
    return f'''<defs>
<radialGradient id="felt" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="{felt}"/><stop offset="1" stop-color="{felt_dark}"/></radialGradient>
<linearGradient id="rail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b3b22"/><stop offset=".45" stop-color="#3b1d10"/><stop offset="1" stop-color="#1e0e07"/></linearGradient>
<linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1a12"/><stop offset="1" stop-color="#120a07"/></linearGradient>
<linearGradient id="tray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16161a"/><stop offset="1" stop-color="#3a3a42"/></linearGradient>
<filter id="soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.2"/></filter>
<pattern id="weave" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6 L6 0" stroke="#000" stroke-opacity=".05" stroke-width="1"/></pattern>
</defs>'''


def svg(body, felt='#0f5e3c', felt_dark='#073523'):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
            + defs_felt(felt, felt_dark) + body + '</svg>\n')


def text(x, y, s, size, fill=GOLD, family=SERIF, weight=700, anchor='middle', spacing=2, extra=''):
    return (f'<text x="{f(x)}" y="{f(y)}" font-family="{family}" font-size="{size}" font-weight="{weight}" '
            f'fill="{fill}" text-anchor="{anchor}" letter-spacing="{spacing}" {extra}>{s}</text>')


def arc_path(pid, cx, cy, r, a0, a1):
    """Circle arc from angle a0 to a1 (degrees, 0 = right, 90 = down), drawn so text reads left to right."""
    x0, y0 = cx + r * math.cos(math.radians(a0)), cy + r * math.sin(math.radians(a0))
    x1, y1 = cx + r * math.cos(math.radians(a1)), cy + r * math.sin(math.radians(a1))
    sweep = 0 if a0 > a1 else 1
    large = 1 if abs(a1 - a0) > 180 else 0
    return f'<path id="{pid}" d="M{f(x0)} {f(y0)} A{f(r)} {f(r)} 0 {large} {sweep} {f(x1)} {f(y1)}" fill="none"/>'


def arc_text(pid, s, size, fill=GOLD, spacing=3, family=SERIF, weight=700):
    return (f'<text font-family="{family}" font-size="{size}" font-weight="{weight}" fill="{fill}" letter-spacing="{spacing}">'
            f'<textPath href="#{pid}" startOffset="50%" text-anchor="middle">{s}</textPath></text>')


def lantern(x, y, s=1.0, color=GOLD):
    """The Silver Lantern mark: a hanging lantern, drawn around (x, y), ~40*s tall."""
    return (f'<g transform="translate({f(x)} {f(y)}) scale({s})" fill="none" stroke="{color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">'
            '<circle cx="0" cy="-19" r="3"/><path d="M-9 -10 L-6 -15 L6 -15 L9 -10 Z"/>'
            '<path d="M-10 -10 L10 -10 L8 12 L-8 12 Z"/><path d="M-4 -6 C-2 -1 -2 4 0 8 C2 4 2 -1 4 -6"/>'
            '<path d="M-11 12 L11 12 L9 17 L-9 17 Z"/></g>')


def chip_stack(x, y, color, n, r=18):
    out = []
    for i in range(n):
        yy = y - i * 4
        out.append(f'<ellipse cx="{f(x)}" cy="{f(yy + 3)}" rx="{r}" ry="{r * .42:.1f}" fill="#000" opacity=".25"/>'
                   f'<ellipse cx="{f(x)}" cy="{f(yy)}" rx="{r}" ry="{r * .42:.1f}" fill="{color}" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-dasharray="4 5"/>')
    return ''.join(out)


def dealer_tray(cx, y0=0, cols=None):
    """Chip rack at the dealer's position: a metal tray with tubes of chips, lowest value on the dealer's right."""
    cols = cols or ['#f2efe8', '#b3242b', '#1f7a3f', '#1c1a1d', '#5b2a86', '#e07a1f']
    w = 72 + 52 * (len(cols) - 1) + 40
    x0 = cx - w / 2
    o = [f'<rect x="{f(x0)}" y="{y0 - 10}" width="{f(w)}" height="74" rx="8" fill="url(#tray)" stroke="#5c5c66" stroke-width="2"/>']
    for i, c in enumerate(cols):
        x = x0 + 36 + i * 52
        o.append(f'<rect x="{f(x - 22)}" y="{y0 - 6}" width="44" height="62" rx="20" fill="#0c0c0e"/>')
        for k in range(9):
            o.append(f'<rect x="{f(x - 19)}" y="{y0 - 4 + k * 6.6:.1f}" width="38" height="6" rx="2" fill="{c}" stroke="#000" stroke-opacity=".35" stroke-width=".8"/>')
    return ''.join(o)


def shoe(x, y):
    return (f'<g transform="translate({x} {y}) rotate(-8)"><rect x="-58" y="-34" width="116" height="78" rx="10" fill="#1b1b20" stroke="#4d4d57" stroke-width="2"/>'
            '<rect x="-48" y="-26" width="92" height="56" rx="6" fill="#fbf7ee" opacity=".9"/>'
            '<path d="M-48 30 L44 30 L56 44 L-58 44 Z" fill="#101013"/>'
            '<rect x="-50" y="-30" width="100" height="10" rx="4" fill="#2c2c33"/></g>')


def discard(x, y):
    return (f'<g transform="translate({x} {y}) rotate(8)"><rect x="-46" y="-40" width="92" height="84" rx="8" fill="#ffffff" fill-opacity=".10" stroke="#ffffff" stroke-opacity=".35" stroke-width="2"/>'
            '<rect x="-38" y="-14" width="76" height="50" rx="5" fill="#9a2a3c"/><rect x="-38" y="-20" width="76" height="8" rx="3" fill="#fbf7ee"/></g>')


def placard(x, y, lines, w=220, h=96, title='TABLE LIMITS'):
    o = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="#0b0b10" stroke="{GOLD_DIM}" stroke-width="2"/>',
         text(x + w / 2, y + 22, title, 13, GOLD_DIM, SANS, 800, spacing=3)]
    for i, (s, size) in enumerate(lines):
        o.append(text(x + w / 2, y + 48 + i * 24, s, size, '#ffe9a8' if i == 0 else CREAM, SANS, 800 if i == 0 else 600, spacing=1))
    return ''.join(o)


# ---------------------------------------------------------------- blackjack / mini baccarat shape
CX, CY = 640, -120          # centre of the table's curve, above the screen
RAIL_RX, RAIL_RY = 770, 790  # inner edge of the padded rail


def half_table(felt, felt_dark, inner):
    bottom = CY + RAIL_RY
    floor = f'<rect width="{W}" height="{H}" fill="url(#wood)"/>'
    felt_e = f'<ellipse cx="{CX}" cy="{CY}" rx="{RAIL_RX}" ry="{RAIL_RY}" fill="url(#felt)"/><ellipse cx="{CX}" cy="{CY}" rx="{RAIL_RX}" ry="{RAIL_RY}" fill="url(#weave)"/>'
    rail = (f'<ellipse cx="{CX}" cy="{CY}" rx="{RAIL_RX + 26}" ry="{RAIL_RY + 26}" fill="none" stroke="url(#rail)" stroke-width="52"/>'
            f'<ellipse cx="{CX}" cy="{CY}" rx="{RAIL_RX + 3}" ry="{RAIL_RY + 3}" fill="none" stroke="#c9a253" stroke-width="3" opacity=".8"/>'
            f'<ellipse cx="{CX}" cy="{CY}" rx="{RAIL_RX + 44}" ry="{RAIL_RY + 44}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="3"/>')
    return svg(floor + felt_e + inner + rail, felt, felt_dark), bottom


def on_curve(r, deg):
    return CX + r * math.cos(math.radians(deg)), CY + r * math.sin(math.radians(deg))


def blackjack(house='SILVER LANTERN', pays='3 TO 2', h17=False, placard_lines=(('$5 MIN · $500 MAX', 20), ('Blackjack pays 3 to 2', 15)), felt=('#0f5e3c', '#073523'), tray=None, rule=None, ins='INSURANCE PAYS 2 TO 1'):
    # Seat 1 (first base) is on the dealer's left, which is the screen's right; seat 7 (third base) is at the left.
    seats_deg = [34 + i * 18.6667 for i in range(7)]
    seats = []
    o = []
    # text bands
    o.append(arc_path('house', CX, CY, 318, 150, 30))
    o.append(arc_text('house', f'·  {house}  ·', 14, GOLD_DIM, 6, SANS, 800))
    o.append(arc_path('bjpays', CX, CY, 352, 150, 30))
    o.append(arc_text('bjpays', f'BLACKJACK PAYS {pays}', 30, GOLD, 5))
    o.append(arc_path('dealerrule', CX, CY, 384, 150, 30))
    o.append(arc_text('dealerrule', rule or ('DEALER MUST HIT SOFT 17' if h17 else 'DEALER MUST DRAW TO 16 AND STAND ON ALL 17s'), 16, CREAM, 3, SANS, 800))
    o.append(f'<path d="{band(418, 452, 127, 53)}" fill="none" stroke="{GOLD}" stroke-width="2.5"/>')
    o.append(arc_path('ins', CX, CY, 441, 150, 30))
    o.append(arc_text('ins', ins, 22 if len(ins) < 26 else 17, GOLD, 6 if len(ins) < 26 else 3))
    for i, d in enumerate(seats_deg):
        x, y = on_curve(640, d)
        cx_, cy_ = on_curve(510, d)
        seats.append({'seat': i + 1, 'x': round(x), 'y': round(y),
                      'cards': [round(cx_), round(cy_)], 'angle': round(90 - d, 1)})
        rot = 90 - d
        o.append(f'<g transform="translate({f(x)} {f(y)}) rotate({f(-rot)})">'
                 f'<circle r="44" fill="#000" fill-opacity=".10" stroke="{GOLD}" stroke-width="3"/>'
                 f'<circle r="36" fill="none" stroke="{GOLD}" stroke-width="1.2" stroke-opacity=".7"/></g>')
    o.append(dealer_tray(640, 0, tray))
    o.append(shoe(1010, 70))
    o.append(discard(330, 64))
    o.append(placard(24, 18, list(placard_lines), 230, 86))
    s, bottom = half_table(felt[0], felt[1], ''.join(o))
    zones = {'size': [W, H], 'dealerCards': [640, 128], 'shoe': [1010, 70], 'discard': [330, 64],
             'tray': [640, 30], 'placard': [24, 18, 230, 86], 'seats': seats, 'playerSeat': 4,
             'railY': bottom, 'insuranceBand': [418, 452]}
    return s, zones


def band(r0, r1, a0, a1):
    """Closed band between radii r0 and r1, angles a0..a1, around the table centre."""
    def p(r, a):
        x, y = on_curve(r, a)
        return f'{f(x)} {f(y)}'
    return (f'M{p(r0, a0)} A{r0} {r0} 0 0 0 {p(r0, a1)} L{p(r1, a1)} A{r1} {r1} 0 0 1 {p(r1, a0)} Z')


def mini_baccarat():
    seat_nums = [1, 2, 3, 5, 6, 7, 8]  # no seat 4: many baccarat tables skip it (4 sounds like "death" in Chinese)
    seats_deg = [34 + i * 18.6667 for i in range(7)]
    o, seats = [], []
    o.append(arc_path('tie', CX, CY, 360, 150, 30))
    o.append(arc_text('tie', 'TIE BETS PAY 8 TO 1', 22, GOLD, 5))
    o.append(arc_path('vig', CX, CY, 390, 150, 30))
    o.append(arc_text('vig', '5% COMMISSION ON WINNING BANKER BETS', 13, CREAM, 2, SANS, 800))
    # dealer's commission boxes, one per seat
    for k, n in enumerate(seat_nums):
        x = 640 - 3 * 46 + k * 46
        o.append(f'<rect x="{x - 19}" y="166" width="38" height="28" rx="4" fill="none" stroke="{CREAM}" stroke-opacity=".55" stroke-width="1.5"/>')
        o.append(text(x, 186, str(n), 16, CREAM, SANS, 800, spacing=0, extra='fill-opacity=".7"'))
    # the two hands on the dealer's side
    for label, x, col in (('PLAYER', 440, '#2f6fb0'), ('BANKER', 840, '#c0392b')):
        o.append(f'<rect x="{x - 110}" y="72" width="220" height="82" rx="10" fill="none" stroke="{col}" stroke-width="3"/>')
        o.append(text(x, 148, label, 16, col, SANS, 800, spacing=4))
    for i, d in enumerate(seats_deg):
        rot = 90 - d
        x, y = on_curve(642, d)
        seats.append({'seat': seat_nums[i], 'x': round(x), 'y': round(y), 'angle': round(rot, 1), 'areas': {}})
        g = [f'<g transform="translate({f(x)} {f(y)}) rotate({f(-rot)})">']
        boxes = (('player', 'PLAYER', 0, '#2f6fb0', 46), ('banker', 'BANKER', -64, '#c0392b', 46), ('tie', 'TIE', -118, GOLD, 34))
        for key, label, dy, col, hgt in boxes:
            g.append(f'<rect x="-58" y="{dy - hgt / 2}" width="116" height="{hgt}" rx="10" fill="#000" fill-opacity=".10" stroke="{col}" stroke-width="2.5"/>')
            g.append(text(0, dy + 6, label, 15 if key != 'tie' else 13, col, SANS, 800, spacing=3))
            seats[-1]['areas'][key] = [round(x - dy * math.sin(math.radians(-rot))), round(y + dy * math.cos(math.radians(-rot)))]
        g.append(f'<circle cx="0" cy="44" r="13" fill="{GOLD}"/>')
        g.append(text(0, 50, str(seat_nums[i]), 15, '#20160a', SANS, 900, spacing=0))
        g.append('</g>')
        o.append(''.join(g))
    o.append(dealer_tray(640, 0, ['#1f7a3f', '#1c1a1d', '#5b2a86', '#e07a1f', '#c9b037', '#8a8f98']))
    o.append(shoe(1030, 80))
    o.append(discard(320, 64))
    o.append(placard(24, 18, [('$25 MIN · $10,000 MAX', 18), ('Tie pays 8 to 1', 15)], 230, 86))
    s, bottom = half_table('#6b1420', '#3a0910', ''.join(o))
    return s, {'size': [W, H], 'playerHand': [440, 108], 'bankerHand': [840, 108], 'shoe': [1030, 80],
               'seats': seats, 'playerSeat': 5, 'railY': bottom,
               'note': 'Seat numbers skip 4. Rules preset: rules/baccarat/aurelian_main.json'}


# ---------------------------------------------------------------- roulette
def roulette(kind):
    zeros = {'single': [0], 'double': ['00', 0], 'triple': ['00', '000', 0]}[kind]  # top to bottom
    cw, ch = 60, 84
    x0, y0 = 410, 150
    gx = x0 + cw          # first number column
    o, cells = [], {}
    felt, felt_dark = '#0f5e3c', '#073523'
    o.append(f'<rect width="{W}" height="{H}" fill="url(#felt)"/><rect width="{W}" height="{H}" fill="url(#weave)"/>')
    # wheel well on the left (the wheel itself is wheel_*.svg, drawn by the game on top)
    o.append(f'<circle cx="200" cy="330" r="190" fill="url(#rail)"/><circle cx="200" cy="330" r="170" fill="#140b07"/>')
    line = f'stroke="{CREAM}" stroke-width="2"'
    # zeros
    zh = 3 * ch / len(zeros)
    for i, z in enumerate(zeros):
        y = y0 + i * zh
        pts = (f'{gx} {f(y)} {gx} {f(y + zh)} {x0 + 14} {f(y + zh)} {x0} {f(y + zh / 2)} {x0 + 14} {f(y)}'
               if len(zeros) == 1 else f'{gx} {f(y)} {gx} {f(y + zh)} {x0 + 8} {f(y + zh)} {x0} {f(y + zh / 2)} {x0 + 8} {f(y)}')
        o.append(f'<polygon points="{pts}" fill="{ZERO_GREEN}" {line}/>')
        o.append(text(x0 + cw / 2 + 4, y + zh / 2 + 10, str(z), 28 if len(str(z)) < 3 else 22, CREAM, SERIF, 700, spacing=0))
        cells[str(z)] = [x0 + cw / 2, y + zh / 2, cw, zh]
    # numbers: top row 3,6,..36; middle 2,5..; bottom 1,4..
    for c in range(12):
        for r in range(3):
            n = c * 3 + (3 - r)
            x, y = gx + c * cw, y0 + r * ch
            o.append(f'<rect x="{x}" y="{y}" width="{cw}" height="{ch}" fill="none" {line}/>')
            o.append(f'<ellipse cx="{x + cw / 2}" cy="{y + ch / 2}" rx="22" ry="26" fill="{NUM_RED if n in RED_N else NUM_BLACK}"/>')
            o.append(text(x + cw / 2, y + ch / 2 + 9, str(n), 24, CREAM, SERIF, 700, spacing=0))
            cells[str(n)] = [x + cw / 2, y + ch / 2, cw, ch]
    # columns
    cx = gx + 12 * cw
    for r in range(3):
        y = y0 + r * ch
        o.append(f'<rect x="{cx}" y="{y}" width="{cw}" height="{ch}" fill="none" {line}/>')
        o.append(text(cx + cw / 2, y + ch / 2 - 4, '2 TO', 14, CREAM, SANS, 800, spacing=1) + text(cx + cw / 2, y + ch / 2 + 16, '1', 16, CREAM, SANS, 800, spacing=0))
        cells[f'column{3 - r}'] = [cx + cw / 2, y + ch / 2, cw, ch]
    # dozens
    yd = y0 + 3 * ch
    for k, lab in enumerate(['1st 12', '2nd 12', '3rd 12']):
        x = gx + k * 4 * cw
        o.append(f'<rect x="{x}" y="{yd}" width="{4 * cw}" height="62" fill="none" {line}/>')
        o.append(text(x + 2 * cw, yd + 41, lab, 24, CREAM, SERIF, 700, spacing=2))
        cells[f'dozen{k + 1}'] = [x + 2 * cw, yd + 31, 4 * cw, 62]
    # even money
    ye = yd + 62
    for k, (key, lab) in enumerate([('low', '1 to 18'), ('even', 'EVEN'), ('red', ''), ('black', ''), ('odd', 'ODD'), ('high', '19 to 36')]):
        x = gx + k * 2 * cw
        o.append(f'<rect x="{x}" y="{ye}" width="{2 * cw}" height="62" fill="none" {line}/>')
        if key in ('red', 'black'):
            mx, my = x + cw, ye + 31
            o.append(f'<polygon points="{mx - 40} {my} {mx} {my - 20} {mx + 40} {my} {mx} {my + 20}" fill="{NUM_RED if key == "red" else NUM_BLACK}" stroke="{CREAM}" stroke-width="1.5"/>')
        else:
            o.append(text(x + cw, ye + 40, lab, 20, CREAM, SERIF, 700, spacing=1))
        cells[key] = [x + cw, ye + 31, 2 * cw, 62]
    o.append(f'<rect x="{x0 - 6}" y="{y0 - 6}" width="{14 * cw + 12}" height="{3 * ch + 124 + 12}" rx="6" fill="none" stroke="{GOLD}" stroke-width="2.5"/>')
    zero_names = {'single': 'SINGLE ZERO', 'double': 'DOUBLE ZERO', 'triple': 'TRIPLE ZERO'}[kind]
    house = 'SILVER LANTERN' if kind == 'double' else 'THE AURELIAN'
    o.append(text(x0 + 7 * cw, 112, f'{house}  ·  {zero_names}', 26, GOLD, SERIF, 700, spacing=5))
    limits = {'single': [('$100 MIN · $5,000 MAX', 17), ('Straight up max $500', 14)],
              'double': [('$5 MIN · $1,000 MAX', 18), ('Straight up max $100', 14)],
              'triple': [('$15 MIN · $5,000 MAX', 18), ('Straight up max $200', 14)]}[kind]
    o.append(placard(24, 560, limits, 250, 92))
    if kind != 'single':
        note = 'TOP LINE 0·00·1·2·3 PAYS 6 TO 1' if kind == 'double' else 'NO TOP-LINE BET ON THIS TABLE'
        o.append(text(x0 + 7 * cw, 668, note, 14, CREAM, SANS, 800, spacing=2, extra='fill-opacity=".65"'))
    zones = {'size': [W, H], 'wheel': [200, 330, 170], 'cell': [cw, ch], 'grid': [gx, y0], 'zeros': [str(z) for z in zeros],
             'cells': {k: [round(v, 1) for v in vals] for k, vals in cells.items()}, 'placard': [24, 560, 250, 92]}
    return svg(''.join(o), felt, felt_dark), zones


def wheel(kind):
    order = {'single': SINGLE, 'double': DOUBLE, 'triple': TRIPLE}[kind]
    n = len(order)
    R0, R1, R2 = 168, 132, 100  # outer, number ring inner, pocket ring inner
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-170 -170 340 340" width="340" height="340">',
         '<defs><radialGradient id="cone" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#8a5a2b"/><stop offset=".7" stop-color="#4a2a12"/><stop offset="1" stop-color="#2a170a"/></radialGradient></defs>']
    o.append(f'<circle r="{R0}" fill="#2a170a"/>')
    step = 360 / n
    for i, p in enumerate(order):
        a0, a1 = math.radians(-90 - step / 2 + i * step), math.radians(-90 + step / 2 + i * step)
        col = ZERO_GREEN if isinstance(p, str) or p == 0 else (NUM_RED if p in RED_N else NUM_BLACK)
        def pt(r, a):
            return f'{f(r * math.cos(a))} {f(r * math.sin(a))}'
        o.append(f'<path d="M{pt(R0 - 4, a0)} A{R0 - 4} {R0 - 4} 0 0 1 {pt(R0 - 4, a1)} L{pt(R2, a1)} A{R2} {R2} 0 0 0 {pt(R2, a0)} Z" fill="{col}" stroke="#d9c38a" stroke-width="1"/>')
        am = -90 + i * step
        rx, ry = (R0 - 20) * math.cos(math.radians(am)), (R0 - 20) * math.sin(math.radians(am))
        o.append(f'<text x="{f(rx)}" y="{f(ry)}" font-family="{SERIF}" font-size="{12 if len(str(p)) < 3 else 10}" font-weight="700" fill="{CREAM}" text-anchor="middle" dominant-baseline="central" transform="rotate({f(am + 90)} {f(rx)} {f(ry)})">{p}</text>')
    o.append(f'<circle r="{R1 - 6}" fill="none" stroke="#d9c38a" stroke-width="1.5"/>')
    o.append(f'<circle r="{R2}" fill="url(#cone)" stroke="#d9c38a" stroke-width="2"/>')
    for k in range(4):  # turret
        o.append(f'<path d="M0 0 L0 -62" stroke="#d9c38a" stroke-width="6" stroke-linecap="round" transform="rotate({k * 90})"/>')
        o.append(f'<circle cx="0" cy="-62" r="7" fill="#e8d6a0" transform="rotate({k * 90})"/>')
    o.append('<circle r="16" fill="#e8d6a0"/><circle r="6" fill="#8a6a2a"/></svg>\n')
    return ''.join(o), order


# ---------------------------------------------------------------- craps (one end of the table)
def die(x, y, v, s=22):
    pips = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 4: [(-1, -1), (1, -1), (-1, 1), (1, 1)],
            5: [(-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1)], 6: [(-1, -1), (1, -1), (-1, 0), (1, 0), (-1, 1), (1, 1)]}[v]
    o = [f'<rect x="{f(x - s / 2)}" y="{f(y - s / 2)}" width="{s}" height="{s}" rx="{s * .2:.1f}" fill="#fbf7ee"/>']
    for px, py in pips:
        o.append(f'<circle cx="{f(x + px * s * .27)}" cy="{f(y + py * s * .27)}" r="{s * .09:.1f}" fill="#b3242b"/>')
    return ''.join(o)


def craps(limits='$5 MIN · $1,000 MAX', title='TABLE LIMITS · 3-4-5x ODDS', felt=('#0f5e3c', '#073523')):
    o, zones = [], {}
    o.append(f'<rect width="{W}" height="{H}" fill="url(#wood)"/>')
    o.append(f'<rect x="16" y="16" width="{W - 32}" height="{H - 32}" rx="30" fill="url(#rail)"/>')
    o.append(f'<rect x="44" y="44" width="{W - 88}" height="{H - 88}" rx="18" fill="url(#felt)"/><rect x="44" y="44" width="{W - 88}" height="{H - 88}" rx="18" fill="url(#weave)"/>')
    L = f'fill="none" stroke="{CREAM}" stroke-width="2.5"'
    # place numbers row
    nums = [(4, '4'), (5, '5'), (6, 'SIX'), (8, '8'), (9, 'NINE'), (10, '10')]
    bx, by, bw, bh = 250, 64, 110, 150
    o.append(f'<rect x="90" y="{by}" width="{bx - 90}" height="{bh}" {L}/>')
    o.append(text(170, by + 62, "DON'T", 22, CREAM, SERIF, 700, spacing=2))
    o.append(text(170, by + 92, 'COME', 22, CREAM, SERIF, 700, spacing=2))
    o.append(text(170, by + 122, 'BAR', 13, CREAM, SANS, 800, spacing=2) + die(140, by + 117, 6, 16) + die(200, by + 117, 6, 16))
    zones['dontCome'] = [170, by + bh / 2, bx - 90, bh]
    for k, (n, lab) in enumerate(nums):
        x = bx + k * bw
        o.append(f'<rect x="{x}" y="{by}" width="{bw}" height="{bh}" {L}/>')
        o.append(f'<line x1="{x}" y1="{by + 26}" x2="{x + bw}" y2="{by + 26}" stroke="{CREAM}" stroke-width="1.5"/>')
        o.append(f'<line x1="{x}" y1="{by + bh - 26}" x2="{x + bw}" y2="{by + bh - 26}" stroke="{CREAM}" stroke-width="1.5"/>')
        o.append(text(x + bw / 2, by + bh / 2 + 15, lab, 44 if len(lab) < 3 else 30, '#ffe9a8', SERIF, 700, spacing=1))
        zones[f'place{n}'] = [x + bw / 2, by + bh / 2, bw, bh - 52]
    # come
    ry = by + bh
    o.append(f'<rect x="90" y="{ry}" width="{bx + 6 * bw - 90}" height="140" {L}/>')
    o.append(text((90 + bx + 6 * bw) / 2, ry + 92, 'COME', 64, NUM_RED, SERIF, 700, spacing=14))
    zones['come'] = [(90 + bx + 6 * bw) / 2, ry + 70, bx + 6 * bw - 90, 140]
    # field
    fy = ry + 140
    o.append(f'<rect x="200" y="{fy}" width="{bx + 6 * bw - 200}" height="110" {L}/>')
    o.append(text((200 + bx + 6 * bw) / 2, fy + 32, 'FIELD', 24, '#ffe9a8', SERIF, 700, spacing=10))
    fx = 250
    for k, v in enumerate(['2', '3', '4', '9', '10', '11', '12']):
        x = fx + k * 98 + (0 if k < 3 else 20)
        if v in ('2', '12'):
            o.append(f'<circle cx="{x}" cy="{fy + 70}" r="26" fill="none" stroke="#ffe9a8" stroke-width="2"/>')
            o.append(text(x, fy + 104, 'PAYS DOUBLE' if v == '2' else 'PAYS TRIPLE', 10, '#ffe9a8', SANS, 800, spacing=1))
        o.append(text(x, fy + 81, v, 30, CREAM, SERIF, 700, spacing=0))
        if k < 6:
            o.append(f'<circle cx="{x + 49 + (10 if k == 2 else 0)}" cy="{fy + 70}" r="3" fill="{CREAM}"/>')
    zones['field'] = [(200 + bx + 6 * bw) / 2, fy + 55, bx + 6 * bw - 200, 110]
    # don't pass bar
    dy = fy + 110
    o.append(f'<rect x="200" y="{dy}" width="{bx + 6 * bw - 200}" height="52" {L}/>')
    o.append(text((200 + bx + 6 * bw) / 2 - 30, dy + 36, "DON'T PASS BAR", 26, CREAM, SERIF, 700, spacing=4) + die(860, dy + 26, 6, 18) + die(884, dy + 26, 6, 18))
    zones['dontPass'] = [(200 + bx + 6 * bw) / 2, dy + 26, bx + 6 * bw - 200, 52]
    # pass line: wraps along the bottom and up the left
    py = dy + 52
    o.append(f'<path d="M60 {by} L90 {by} L90 {py} L{bx + 6 * bw} {py} L{bx + 6 * bw} {py + 64} L60 {py + 64} Z" {L}/>')
    o.append(text((90 + bx + 6 * bw) / 2, py + 46, 'PASS LINE', 38, CREAM, SERIF, 700, spacing=12))
    o.append(text(75, (by + py) / 2, 'PASS LINE', 18, CREAM, SERIF, 700, spacing=8, extra=f'transform="rotate(-90 75 {(by + py) / 2})"'))
    zones['pass'] = [(90 + bx + 6 * bw) / 2, py + 32, bx + 6 * bw - 30, 64]
    # big 6 / big 8 in the corner, beside the field and the don't pass bar
    o.append(f'<rect x="90" y="{fy}" width="110" height="162" {L}/>')
    o.append(f'<path d="M90 {fy} L200 {fy + 162}" stroke="{CREAM}" stroke-width="2"/>')
    o.append(text(122, fy + 70, '6', 52, NUM_RED, SERIF, 700, spacing=0) + text(170, fy + 142, '8', 52, NUM_RED, SERIF, 700, spacing=0))
    zones['big6'] = [122, fy + 52, 64, 80]
    zones['big8'] = [170, fy + 112, 64, 80]
    # props in the centre, to the right
    px0, pw = bx + 6 * bw + 30, W - 64 - (bx + 6 * bw + 30)
    o.append(f'<rect x="{px0}" y="64" width="{pw}" height="{py + 64 - 64}" rx="8" fill="#000" fill-opacity=".12" stroke="{GOLD}" stroke-width="2.5"/>')
    yy = 64
    o.append(f'<rect x="{px0}" y="{yy}" width="{pw}" height="46" {L}/>' + text(px0 + pw / 2, yy + 32, 'SEVEN · 4 TO 1', 22, NUM_RED, SERIF, 700, spacing=2))
    zones['any7'] = [px0 + pw / 2, yy + 23, pw, 46]
    yy += 46
    hw = pw / 2
    for k, (n, a, pay) in enumerate([(6, 3, '9 TO 1'), (10, 5, '7 TO 1'), (8, 4, '9 TO 1'), (4, 2, '7 TO 1')]):
        x, y = px0 + (k % 2) * hw, yy + (k // 2) * 96
        o.append(f'<rect x="{f(x)}" y="{y}" width="{f(hw)}" height="96" {L}/>')
        o.append(die(x + hw / 2 - 16, y + 38, a, 28) + die(x + hw / 2 + 16, y + 38, a, 28))
        o.append(text(x + hw / 2, y + 82, pay, 16, CREAM, SANS, 800, spacing=1))
        zones[f'hard{n}'] = [round(x + hw / 2, 1), y + 48, round(hw, 1), 96]
    yy += 192
    qw = pw / 4
    for k, (key, d1, d2, pay) in enumerate([('aceDeuce', 1, 2, '15 TO 1'), ('aces', 1, 1, '30 TO 1'), ('boxcars', 6, 6, '30 TO 1'), ('yo', 5, 6, '15 TO 1')]):
        x = px0 + k * qw
        o.append(f'<rect x="{f(x)}" y="{yy}" width="{f(qw)}" height="78" {L}/>')
        o.append(die(x + qw / 2 - 12, yy + 30, d1, 20) + die(x + qw / 2 + 12, yy + 30, d2, 20))
        o.append(text(x + qw / 2, yy + 64, pay, 12, CREAM, SANS, 800, spacing=0))
        zones[key] = [round(x + qw / 2, 1), yy + 39, round(qw, 1), 78]
    yy += 78
    o.append(f'<rect x="{px0}" y="{yy}" width="{pw}" height="46" {L}/>' + text(px0 + pw / 2, yy + 32, 'ANY CRAPS · 7 TO 1', 20, NUM_RED, SERIF, 700, spacing=2))
    zones['anyCraps'] = [px0 + pw / 2, yy + 23, pw, 46]
    yy += 46
    o.append(text(px0 + pw / 2, yy + 40, 'PROPOSITION BETS', 13, GOLD_DIM, SANS, 800, spacing=4))
    o.append(text(px0 + pw / 2, yy + 62, 'one roll unless hardway', 12, CREAM, SANS, 600, spacing=1, extra='fill-opacity=".6"'))
    o.append(placard(940, 590, [(limits, 15)], 276, 54, title))
    zones['size'] = [W, H]
    zones['puck'] = {'off': [170, by + 36], **{str(n): [bx + k * bw + bw / 2, by + 14] for k, (n, _) in enumerate(nums)}}
    zones['note'] = 'One end of a double-end table, seen from the pass line. Props sit in the middle of a real table; here they are on the right.'
    return svg(''.join(o), felt[0], felt[1]), {k: ([round(x, 1) if isinstance(x, float) else x for x in v] if isinstance(v, list) else v) for k, v in zones.items()}


# ---------------------------------------------------------------- chips
GLYPH = {
    '0': 'M4 0 C1 0 0 3 0 6 C0 9 1 12 4 12 C7 12 8 9 8 6 C8 3 7 0 4 0 Z',
    '1': 'M1.6 2.6 L4.6 0 L4.6 12 M1.6 12 L7.6 12',
    '2': 'M0.6 3 C0.6 1.1 2 0 4 0 C6 0 7.4 1.1 7.4 3 C7.4 5.6 3.6 7.6 0.4 12 L7.6 12',
    '5': 'M7.4 0 L1.2 0 L0.6 5.6 C1.6 4.9 2.8 4.6 4 4.6 C6.5 4.6 8 6.1 8 8.3 C8 10.5 6.3 12 4 12 C2.3 12 1 11.3 0 10.3',
}
CHIPS_SL = [
    # value, base, spots, ring/inlay accent
    (1, '#f2efe8', '#2f5d8a', '#2f5d8a'),
    (5, '#b3242b', '#f6f1e6', '#b3242b'),
    (25, '#1f7a3f', '#f6f1e6', '#1f7a3f'),
    (100, '#1c1a1d', '#f6f1e6', '#1c1a1d'),
    (500, '#5b2a86', '#f2d36b', '#5b2a86'),
    (1000, '#e07a1f', '#2a1a0e', '#a8520c'),
]


def number_paths(s, cx, cy, height, color, sw=1.7):
    scale = height / 12
    adv = 10.4
    width = (len(s) * adv - 2.4) * scale
    x = cx - width / 2
    o = []
    for ch in s:
        o.append(f'<path transform="translate({f(x)} {f(cy - height / 2)}) scale({scale:.3f})" d="{GLYPH[ch]}" fill="none" stroke="{color}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/>')
        x += adv * scale
    return ''.join(o)


def chip(value, base, spots, accent):
    o = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200" width="200" height="200">',
         f'<defs><radialGradient id="sh" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></radialGradient></defs>',
         f'<circle r="97" fill="{base}" stroke="#000" stroke-opacity=".35" stroke-width="2"/>']
    for k in range(8):  # edge spots
        a0, a1 = math.radians(k * 45 - 9), math.radians(k * 45 + 9)
        def pt(r, a):
            return f'{f(r * math.cos(a))} {f(r * math.sin(a))}'
        o.append(f'<path d="M{pt(96, a0)} A96 96 0 0 1 {pt(96, a1)} L{pt(76, a1)} A76 76 0 0 0 {pt(76, a0)} Z" fill="{spots}"/>')
    o.append(f'<circle r="72" fill="none" stroke="{spots}" stroke-width="2.5" stroke-dasharray="3 6"/>')
    inlay = '#f4efe2'
    o.append(f'<circle r="62" fill="{inlay}" stroke="{accent}" stroke-width="4"/>')
    o.append(f'<circle r="55" fill="none" stroke="#9aa3ab" stroke-width="1.5"/>')
    o.append(lantern(0, -30, 0.62, '#8d969e'))
    s = str(value)
    height = {1: 40, 2: 38, 3: 30, 4: 24}[len(s)]
    o.append(number_paths(s, 0, 14, height, accent if value != 1 else '#2f5d8a', 1.9 if len(s) < 3 else 1.6))
    for side in (-1, 1):  # two little stars either side of the lantern
        o.append(f'<path transform="translate({side * 26} -28) scale(.5)" d="M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2 Z" fill="#9aa3ab"/>')
    o.append('<circle r="97" fill="url(#sh)"/></svg>\n')
    return ''.join(o)


def main():
    os.makedirs(TABLES, exist_ok=True)
    os.makedirs(CHIPS, exist_ok=True)
    out = {}
    out['blackjack_silver_lantern'] = blackjack()
    out['blackjack_aurelian'] = blackjack('THE AURELIAN', '3 TO 2', True, (('$25 MIN · $5,000 MAX', 18), ('Blackjack pays 3 to 2', 15)), ('#3b1e5a', '#1d0c30'), ['#1f7a3f', '#1c1a1d', '#5b2a86', '#e07a1f', '#c9b037', '#8a8f98'])
    out['blackjack_aurelian_party'] = blackjack('THE AURELIAN · PARTY PIT', '6 TO 5', True, (('$15 MIN · $1,000 MAX', 18), ('Blackjack pays 6 to 5', 15)), ('#14405e', '#0a2236'), ['#b3242b', '#1f7a3f', '#1c1a1d', '#5b2a86', '#e07a1f', '#c9b037'])
    out['blackjack_fremont_shop'] = blackjack('COPPER CORNER', '6 TO 5', True, (('$1 MIN · $25 MAX', 20), ('Blackjack pays 6 to 5', 15)), ('#2e5a1f', '#16300c'), ['#f2efe8', '#b3242b', '#1f7a3f', '#1c1a1d', '#5b2a86', '#e07a1f'])
    PAR = ['#f2efe8', '#b3242b', '#1f7a3f', '#1c1a1d', '#5b2a86', '#e07a1f']
    out['blackjack_paradise_pool'] = blackjack('PARADISE · POOLSIDE', '6 TO 5', True, (('$25 MIN · $1,000 MAX', 18), ('Continuous shuffle', 15)), ('#0f6b72', '#06393d'), PAR)
    out['blackjack_paradise_spanish21'] = blackjack('PARADISE · SPANISH 21', '3 TO 2', True, (('$15 MIN · $1,000 MAX', 18), ('Player 21 always wins', 15)), ('#7a1a22', '#3d0b10'), PAR,
                                                    rule='PLAYER 21 ALWAYS WINS · DEALER HITS SOFT 17', ins='5-CARD 21 PAYS 3 TO 2 · 6-7-8 · 7-7-7 BONUS')
    out['blackjack_paradise_freebet'] = blackjack('PARADISE · FREE BET', '3 TO 2', True, (('$15 MIN · $1,000 MAX', 18), ('Dealer 22 pushes', 15)), ('#1d4f2a', '#0c2914'), PAR,
                                                  rule='FREE DOUBLES ON 9 10 11 · FREE SPLITS EXCEPT 10s', ins='DEALER 22 PUSHES ALL BETS')
    out['mini_baccarat_aurelian'] = mini_baccarat()
    out['craps_silver_lantern'] = craps()
    out['craps_golden_spur'] = craps('$5 MIN · $2,000 MAX', 'GOLDEN SPUR · 10x ODDS', ('#5a2a14', '#2e1206'))
    for kind, name in (('single', 'roulette_single_gilded'), ('double', 'roulette_double_silver_lantern'), ('triple', 'roulette_triple_aurelian')):
        out[name] = roulette(kind)
        w, order = wheel(kind)
        open(os.path.join(TABLES, f'wheel_{kind}.svg'), 'w').write(w)
    for name, (s, z) in out.items():
        open(os.path.join(TABLES, name + '.svg'), 'w').write(s)
        json.dump(z, open(os.path.join(TABLES, name + '.zones.json'), 'w'), ensure_ascii=False, indent=1)
    for v, b, sp, ac in CHIPS_SL:
        open(os.path.join(CHIPS, f'sl_{v}.svg'), 'w').write(chip(v, b, sp, ac))
    print('tables:', len(out), '+ 3 wheels; chips:', len(CHIPS_SL))


if __name__ == '__main__':
    main()
