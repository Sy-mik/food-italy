"""Ilustracje dań jako SVG w stylu „plakatu”: art/illustrations/<id>.webp -> src/illustrations/<id>.svg.
Obraz zmniejszony do 512 px, wygładzony (mediana 3) i sprowadzony do 16 kolorów, potem obrysowany vtracerem.
Wymaga ImageMagick (magick) i `pip install vtracer`. Bez argumentów przerabia tylko brakujące SVG;
podaj id dań, żeby zrobić je od nowa:  python scripts/trace-illustrations.py carbonara pesto-genovese"""
import glob, os, subprocess, sys, tempfile
import vtracer

SRC, OUT = 'art/illustrations', 'src/illustrations'
ids = sys.argv[1:] or [os.path.basename(p)[:-5] for p in sorted(glob.glob(f'{SRC}/*.webp'))
                       if not os.path.exists(f'{OUT}/{os.path.basename(p)[:-5]}.svg')]
with tempfile.TemporaryDirectory() as tmp:
    for n in ids:
        flat = f'{tmp}/{n}.png'
        subprocess.run(['magick', f'{SRC}/{n}.webp', '-resize', '512x512', '-statistic', 'median', '3',
                        '+dither', '-colors', '16', flat], check=True)
        vtracer.Config(filter_speckle=12, color_precision=5, layer_difference=40,
                       length_threshold=6.0, path_precision=1).convert_file(flat, f'{OUT}/{n}.svg')
        print(n, os.path.getsize(f'{OUT}/{n}.svg') // 1024, 'kB')
