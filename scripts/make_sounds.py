"""Synthesises every sound from scratch, so the game ships no third-party audio. Run: python3 scripts/make_sounds.py"""
import math, os, random, struct, wave
R = 22050
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'sounds')
random.seed(4)

def write(name, data):
    peak = max(1e-6, max(abs(x) for x in data))
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
        w.writeframes(b''.join(struct.pack('<h', int(x / peak * 29000)) for x in data))

def tone(freq, secs, shape='tri', decay=6.0, attack=0.004, to=None):
    out, phase = [], 0.0
    n = int(R * secs)
    for i in range(n):
        t = i / R
        f = freq if to is None else freq * (to / freq) ** (i / n)
        phase += f / R
        p = phase % 1
        v = {'sin': math.sin(2 * math.pi * p), 'tri': 4 * abs(p - .5) - 1, 'sq': .5 if p < .5 else -.5}[shape]
        out.append(v * min(1, t / attack) * math.exp(-decay * t) * min(1, (n - i) / 80))
    return out

def noise(secs, decay, smooth):
    out, last = [], 0
    for i in range(int(R * secs)):
        last += (random.uniform(-1, 1) - last) * smooth
        out.append(last * math.exp(-decay * i / R))
    return out

def mix(*parts):
    n = max(int(at * R) + len(d) for at, d, _ in parts)
    out = [0.0] * n
    for at, d, g in parts:
        k = int(at * R)
        for i, x in enumerate(d): out[k + i] += x * g
    return out

write('tap', tone(520, .07, 'sin', 40, to=380))
note = lambda m: 440 * 2 ** ((m - 69) / 12)
def reed(m, secs, decay=2.2, bright=.5):
    """Clarinet-ish: odd harmonics, soft start, a little breath of vibrato."""
    f = note(m); n = int(R * secs); out = []
    for i in range(n):
        t = i / R; v = 2 * math.pi * f * t + .05 * math.sin(2 * math.pi * 5 * t)
        out.append((math.sin(v) + bright * .5 * math.sin(3 * v) + bright * .24 * math.sin(5 * v)) * min(1, t / .02) * math.exp(-decay * t) * min(1, (n - i) / 400))
    return out
def bell(m, secs=.7): return mix((0, tone(note(m), secs, 'sin', 6), 1), (0, tone(note(m) * 3.01, secs * .5, 'sin', 13), .28), (0, tone(note(m) * 5.4, .12, 'sin', 40), .15))
def quack(f, secs):
    out, phase = [], 0.0; n = int(R * secs)
    for i in range(n):
        k = i / n; g = f * (1 + .35 * math.sin(math.pi * k) - .25 * k); phase += g / R; p = phase % 1
        v = sum(math.sin(2 * math.pi * p * h) * a for h, a in ((1, .5), (2, .8), (3, 1), (4, .7), (5, .4), (6, .3)))
        out.append(v * min(1, k * 14) * (1 - k) ** .8)
    return out

# Dressing: four steps up a chord, each with its own texture.
write('rain', mix((0, noise(.12, 28, .25), 1.1), (.01, tone(note(65), .16, 'tri', 14), .8)))       # umbrella whump
write('sun', mix((0, noise(.05, 60, .8), .4), (0, tone(note(69), .18, 'tri', 13), .9)))              # straw tap
write('snow', mix((0, noise(.16, 20, .12), 1.6), (.01, tone(note(72), .2, 'sin', 12), .9)))          # soft wool
write('wind', mix((0, [x * math.sin(math.pi * i / (R * .2)) for i, x in enumerate(noise(.2, 3, .6))], .6), (.01, tone(note(77), .2, 'tri', 12), .7)))
write('clear', mix((0, bell(77, .35), .8), (.06, bell(81, .4), .8)))
write('oops', mix((0, noise(.3, 11, .3), .9), (.05, quack(300, .17), .5), (.24, quack(250, .2), .4)))
write('late', mix(*[(i * .045, bell(m, .3), .6) for i, m in enumerate((84, 88, 91))]))
write('rainbow', mix(*[(i * .06, bell(m, .9), .55) for i, m in enumerate((65, 69, 72, 77, 81, 84, 89, 93))]))
write('refill', mix((0, tone(300, .28, 'sin', 4, to=760), .7), (.26, bell(84, .4), .7)))
write('place', mix(*[(t, reed(m, .5, 4), .5) for t, m in ((0, 72), (.13, 77), (.26, 81), (.26, 69))]))
write('count', bell(77, .22))
write('best', mix(*[(t, mix((0, reed(m, .5, 4), .5), (0, bell(m + 12), .5)), .7) for t, m in ((0, 65), (.12, 69), (.24, 72), (.36, 77), (.36, 81))]))
write('rest', mix(*[(t, reed(m, .7, 3), .6) for t, m in ((0, 72), (.2, 69), (.4, 65))]))

# "Puddle's Walk": 24 bars in F, 104 bpm, swung. Tuba and banjo-like chords waddle under a clarinet;
# a glockenspiel takes the middle part. Form A A' B A'' C C' (4 bars each). Tails wrap to the start.
beat = 60 / 104
total = int(R * beat * 96)
music = [0.0] * total
def add(at, d, g):
    whole, frac = divmod(at, 1)
    if abs(frac - .5) < .01: at = whole + .62   # swing
    k = int(at * beat * R)
    for i, x in enumerate(d): music[(k + i) % total] += x * g
CH = {'F': (41, 48, (65, 69, 72)), 'C': (36, 43, (64, 67, 70)), 'Bb': (46, 41, (65, 70, 74)), 'Dm': (38, 45, (65, 69, 74)), 'Gm': (43, 38, (67, 70, 74)), 'Am': (45, 40, (64, 69, 72)), 'G': (43, 38, (65, 67, 71))}
FORM = ['F', 'Dm', 'Gm', 'C', 'F', 'Dm', 'C', 'F', 'Bb', 'Am', 'Gm', 'C', 'F', 'Dm', 'C', 'F', 'Dm', 'Am', 'Bb', 'F', 'Dm', 'G', 'C', 'C']
# (beat, note, length) for each bar
A1 = [[(0, 72, 1), (1, 69, .5), (1.5, 72, .5), (2, 77, 1.5), (3.5, 76, .5)], [(0, 74, 1), (1, 69, 1), (2, 74, 2)], [(0, 70, 1), (1, 67, .5), (1.5, 70, .5), (2, 74, 1), (3, 72, 1)], [(0, 67, 1.5), (1.5, 69, .5), (2, 70, 1), (3, 64, 1)]]
A2 = A1[:2] + [[(0, 72, .5), (.5, 74, .5), (1, 76, 1), (2, 79, 1), (3, 76, 1)], [(0, 77, 2), (2.5, 72, .5), (3, 65, 1)]]
B = [[(0, 86, 1), (1, 82, .5), (1.5, 86, .5), (2, 89, 1), (3, 86, 1)], [(0, 84, 1), (1, 81, .5), (1.5, 84, .5), (2, 88, 2)], [(0, 82, .5), (.5, 84, .5), (1, 86, 1), (2, 82, 1), (3, 79, 1)], [(0, 84, 1.5), (1.5, 82, .5), (2, 79, 1), (3, 76, 1)]]
C1 = [[(0, 69, 1.5), (1.5, 70, .5), (2, 69, 1), (3, 65, 1)], [(0, 67, 1.5), (1.5, 69, .5), (2, 64, 2)], [(0, 65, 1), (1, 70, 1), (2, 74, 1.5), (3.5, 72, .5)], [(0, 69, 2), (3, 72, 1)]]
C2 = [C1[0], [(0, 71, 1.5), (1.5, 74, .5), (2, 79, 2)], [(0, 76, 1), (1, 72, .5), (1.5, 76, .5), (2, 79, 1), (3, 82, 1)], [(0, 79, .5), (.5, 76, .5), (1, 74, .5), (1.5, 70, .5), (2, 67, 1)]]
tune = A1 + A2 + B + A2 + C1 + C2
for bar in range(24):
    low, high, ch = CH[FORM[bar]]; b = bar * 4
    for q, m in ((0, low), (2, high)): add(b + q, mix((0, tone(note(m), .5, 'tri', 5), 1), (0, tone(note(m) * 2, .3, 'sin', 9), .3)), .5)
    for q in (1, 3):
        for j, m in enumerate(ch): add(b + q + j * .012, tone(note(m), .22, 'tri', 15), .13)
        add(b + q, noise(.05, 60, .9), .1)
    if bar % 2: add(b + 3.5, tone(900, .05, 'sin', 60), .16); add(b + 3, tone(700, .05, 'sin', 60), .16)   # wooden clip-clop
    bells = 8 <= bar < 12
    for q, m, l in tune[bar]:
        add(b + q, bell(m, .9) if bells else reed(m, l * beat * .92, 1.6), .3 if bells else .27)
        if bar >= 12 and not bells and q % 2 == 0: add(b + q, bell(m + 12, .6), .07)
write('music', music)
