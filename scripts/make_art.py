"""Renders the icons, splash and store graphic from the game's own drawings: the duckling and the
weather are read out of src/ui/Art.tsx, so they always match. Needs playwright and Chrome.
Run: python3 scripts/make_art.py"""
import base64, os, re
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = open(f'{ROOT}/src/ui/Art.tsx').read()
FONT = base64.b64encode(open(f'{ROOT}/node_modules/@expo-google-fonts/chewy/400Regular/Chewy_400Regular.ttf', 'rb').read()).decode()
INK, PAPER = '#43324A', '#FFF8E9'
SKIN = {'body': '#FFD25E', 'shade': '#F0AE3C', 'light': '#FFE79B'}

def svg(jsx):
    """The drawings are plain shapes, so JSX to SVG is only spelling."""
    for k, v in SKIN.items(): jsx = jsx.replace('{k.%s}' % k, f'"{v}"')
    jsx = re.sub(r'\{k\.extra ===.*?: (<Path.*?/>)\}', r'\1', jsx)
    jsx = re.sub(r'<Extra .*?/>', '', jsx).replace('{INK}', f'"{INK}"')
    jsx = re.sub(r'=\{([\d.]+)\}', r'="\1"', jsx)
    jsx = re.sub(r'(stroke|fill)([A-Z])(\w+)=', lambda m: f'{m[1]}-{m[2].lower()}{m[3]}=', jsx)
    return re.sub(r'<(/?)(\w+)', lambda m: '<' + m[1] + m[2].lower(), jsx)
def between(a, b, start=0):
    i = SRC.index(a, start) + len(a); return SRC[i:SRC.index(b, i)]
body = svg(between('viewBox="0 0 160 200">', '</Svg>', SRC.index('export function DuckBody')))
foot = svg(between('viewBox="0 0 30 33">', '</Svg>'))
umbrella = svg(between('0: (\n', '\n  ),', SRC.index('const BACK')))
arc = lambda cx, cy, r, w: ''.join(f'<path d="M{cx-r+i*w*.95} {cy} A{r-i*w*.95} {r-i*w*.95} 0 0 1 {cx+r-i*w*.95} {cy}" fill="none" stroke="{c}" stroke-width="{w}"/>' for i, c in enumerate(('#E27D72', '#F4AE62', '#F6D36B', '#8DBB7A', '#6FB3C4', '#A58CC9')))
def duck(x, y, s, back=umbrella, front='', feet=True):
    f = ''.join(f'<g transform="translate({fx} 170) scale(.9)">{foot}</g>' for fx in (52, 84)) if feet else ''
    return f'<g transform="translate({x} {y}) scale({s})">{back}{f}{body}{front}</g>'
MONO = f'''<path d="M8 66 Q10 20 72 12 Q140 14 150 70 Q138 58 126 69 Q112 57 98 68 Q82 56 66 67 Q50 55 36 66 Q22 55 8 66 Z" fill="#fff"/><path d="M61 140 L70 60" stroke="#fff" stroke-width="6"/>
<path fill-rule="evenodd" d="M20 138 Q34 150 60 134 Q58 118 64 106 Q72 88 92 88 Q118 90 119 116 Q119 128 113 136 Q122 148 116 164 Q106 188 72 189 Q34 188 25 164 Q22 152 20 138 Z M84 106 a5.5 7 0 1 0 .1 0 Z M108 105 a5 7 0 1 0 .1 0 Z M88 125 Q100 117 116 124 Q104 136 88 125 Z" fill="#fff"/>'''
def hills(w, h, g, k=1.0):
    """Half the sky is rain, half is sun, and the rainbow joins them."""
    drops = ''.join(f'<path d="M{x} {y} l{-9*k} {40*k}" stroke="#DDEAF5" stroke-width="{11*k}" stroke-linecap="round"/>' for x, y in [((c + .5 + (r % 2) * .5) * 118 * k, (r * 92 + (c * 37) % 50) * k) for r in range(10) for c in range(int(w * .46 / (118 * k)))] if y < g * .85)
    rays = ''.join(f'<path d="M0 0 L{w*1.2} {-60*k} L{w*1.2} {60*k} Z" fill="#FFF3C6" opacity=".45" transform="translate({w*.93} {h*.07}) rotate({a})"/>' for a in range(92, 200, 18))
    return f'''<rect width="{w}" height="{h}" fill="#7E9CBF"/>{drops}<path d="M{w*.5} 0 Q{w*.44} {h*.22} {w*.52} {h*.42} Q{w*.46} {h*.62} {w*.53} {h} H{w} V0 Z" fill="#FBD677"/><g clip-path="url(#s)">{rays}</g><clipPath id="s"><path d="M{w*.5} 0 Q{w*.44} {h*.22} {w*.52} {h*.42} Q{w*.46} {h*.62} {w*.53} {h} H{w} V0 Z"/></clipPath>
<circle cx="{w*.93}" cy="{h*.07}" r="{150*k}" fill="#F9C846"/>'''
def ground(w, h, g, k):
    return f'<path d="M0 {g-30*k} Q{w*.3} {g-130*k} {w*.6} {g-20*k} T{w} {g-50*k} V{h} H0 Z" fill="#74A874"/><path d="M0 {g+20*k} Q{w*.5} {g-50*k} {w} {g+20*k} V{h} H0 Z" fill="#86B565"/><path d="M{w*.08} {g+60*k} Q{w*.2} {g+44*k} {w*.3} {g+52*k} M{w*.7} {g+70*k} Q{w*.82} {g+54*k} {w*.92} {g+64*k}" stroke="#fff" stroke-width="{14*k}" stroke-linecap="round" opacity=".25" fill="none"/>'
page = lambda w, h, b: f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{b}</svg>'
icon = page(1024, 1024, hills(1024, 1024, 860) + arc(512, 890, 480, 46) + ground(1024, 1024, 880, 1) + duck(104, 28, 4.9))
back = page(1024, 1024, hills(1024, 1024, 760) + arc(512, 790, 450, 44) + ground(1024, 1024, 760, 1))
fore = page(1024, 1024, duck(272, 206, 3))
def title(x, y, size, words):
    out = ''
    for dy, c in ((size * .07, INK), (0, PAPER)): out += f'<text x="{x}" y="{y+dy}" font-size="{size}" fill="{c}">{words}</text>'
    return out
font = f'<style>@font-face{{font-family:B;src:url(data:font/ttf;base64,{FONT})}}text{{font-family:B}}</style>'
feature = page(1024, 500, font + hills(1024, 500, 400, .55) + arc(800, 430, 290, 27) + ground(1024, 500, 420, .55) + duck(660, 46, 2.05)
    + title(52, 190, 142, 'Weather') + title(74, 318, 142, 'Waddle') + title(60, 398, 38, 'One tap, dressed for anything.'))
JOBS = [
    ('assets/icon.png', icon, 1024, 1024, False), ('design/store/play-store-icon-512.png', icon, 512, 512, False),
    ('assets/adaptive-icon-background.png', back, 1024, 1024, False), ('assets/adaptive-icon-foreground.png', fore, 1024, 1024, True),
    ('assets/adaptive-icon-monochrome.png', page(1024, 1024, f'<g transform="translate(272 206) scale(3)">{MONO}</g>'), 1024, 1024, True),
    ('assets/splash-icon.png', page(1024, 1024, duck(160, 70, 4.4)), 1024, 1024, True),
    ('design/store/feature-graphic-1024x500.png', feature, 1024, 500, False),
]
os.makedirs(f'{ROOT}/design/store', exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for path, art, w, h, alpha in JOBS:
        pg = b.new_page(viewport={'width': w, 'height': h})
        pg.set_content(f'<body style="margin:0;background:transparent">{art}<style>svg{{display:block;width:{w}px;height:{h}px}}</style>')
        pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(200)
        pg.screenshot(path=f'{ROOT}/{path}', omit_background=alpha); pg.close()
    b.close()
