"""Ilustracje dań jako papierowe figurki SVG: art/illustrations/<id>.webp -> src/illustrations/<id>.svg.
Obraz zmniejszony do 512 px, wygładzony (mediana 3) i sprowadzony do 16 kolorów, potem obrysowany vtracerem i wycięty z tła:
bez beżu dookoła, z białym brzegiem i kadrem dopasowanym do dania, żeby wszystkie były tej samej wielkości.
Wymaga ImageMagick (magick) i `pip install vtracer`. Bez argumentów przerabia tylko brakujące SVG;
podaj id dań, żeby zrobić je od nowa:  python scripts/trace-illustrations.py carbonara pesto-genovese"""
import glob, os, re, subprocess, sys, tempfile
import vtracer

SRC, OUT, EDGE, PAD = 'art/illustrations', 'src/illustrations', '#fffaf0', 14
# przy 16 kolorach te dania gubiły czerwień mięsa albo kawałek talerza
COLORS = dict.fromkeys(['melanzana-rossa-di-rotonda', 'mortadella-di-campotosto', 'pitina'], 24)
RECT = re.compile(r'M0,0C170\.7,0,341\.3,0,512,0c0,170\.7,0,341\.3,0,512c-170\.7,0-341\.3,0-512,0C0,341\.3,0,170\.7,0,0Z')
NUM = re.compile(r'-?(?:\d+\.?\d*|\.\d+)')

def cut(svg):
    paths = re.findall(r'<path d="([^"]*)" fill="(#\w{6})"\s*/>', svg)
    base, out = None, []
    for d, col in paths:
        if out or not RECT.match(d):
            out.append((d, col))
            continue
        # warstwa na cały kadr to tło; otwory w drugiej takiej warstwie pokazują kolor pierwszej, więc stają się kształtem w tym kolorze
        holes = RECT.sub('', d, count=1)
        if holes:
            out.append((holes, base or col))
        base = col
    assert base and out, 'brak warstwy tła na cały kadr'
    # wnętrze talerza bywało tylko prześwitującym tłem (sarde in saor): pod spód idzie zewnętrzny obrys największego kształtu w kolorze tła
    area = lambda p: (lambda x0, y0, x1, y1: (x1 - x0) * (y1 - y0))(*bbox([p]))
    return [(max(out, key=area)[0].split('Z')[0] + 'Z', base), *out]

def bbox(paths):
    """pole wszystkich punktów ścieżek (z punktami kontrolnymi krzywych)"""
    xs, ys = [], []
    for d, _ in paths:
        x = y = sx = sy = 0.0
        for cmd, arg in re.findall(r'([A-Za-z])([^A-Za-z]*)', d):
            n = [float(v) for v in NUM.findall(arg)]
            if cmd in 'Zz':
                x, y = sx, sy
                continue
            assert cmd in 'MmLlCc', f'nieznane polecenie {cmd}'
            step = 6 if cmd in 'Cc' else 2
            for i in range(0, len(n), step):
                pts = [(n[j] + (x if cmd.islower() else 0), n[j + 1] + (y if cmd.islower() else 0)) for j in range(i, i + step, 2)]
                x, y = pts[-1]
                if cmd in 'Mm' and i == 0:
                    sx, sy = x, y
                xs += [p[0] for p in pts]; ys += [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)

def figure(svg):
    paths = cut(svg)
    x0, y0, x1, y1 = bbox(paths)
    side = max(x1 - x0, y1 - y0) + 2 * PAD
    vb = f'{(x0 + x1 - side) / 2:.0f} {(y0 + y1 - side) / 2:.0f} {side:.0f} {side:.0f}'
    # brzeg to ta sama grupa drugi raz: --e zamienia wszystkie kolory na biel, a gruba kreska poszerza sylwetkę
    art = ''.join(f'<path d="{d}" fill="var(--e,{c})"/>' for d, c in paths)
    # width i height: bez nich Firefox nie rysuje SVG na płótnie (regions/flat/canvas.ts)
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="{vb}"><use href="#a" style="--e:{EDGE}" stroke="{EDGE}" stroke-width="22" stroke-linejoin="round"/><g id="a">{art}</g></svg>\n'

if __name__ == '__main__':
    ids = sys.argv[1:] or [os.path.basename(p)[:-5] for p in sorted(glob.glob(f'{SRC}/*.webp'))
                           if not os.path.exists(f'{OUT}/{os.path.basename(p)[:-5]}.svg')]
    with tempfile.TemporaryDirectory() as tmp:
        for n in ids:
            flat, traced, out = f'{tmp}/{n}.png', f'{tmp}/{n}.svg', f'{OUT}/{n}.svg'
            subprocess.run(['magick', f'{SRC}/{n}.webp', '-resize', '512x512', '-statistic', 'median', '3',
                            '+dither', '-colors', str(COLORS.get(n, 16)), flat], check=True)
            vtracer.Config(filter_speckle=12, color_precision=5, layer_difference=40,
                           length_threshold=6.0, path_precision=1).convert_file(flat, traced)
            with open(traced) as f: svg = figure(f.read())
            with open(out, 'w') as f: f.write(svg)
            print(n, os.path.getsize(out) // 1024, 'kB')
