"""Regenera los iconos con Python 3 y CairoSVG."""
import pathlib
import re
import cairosvg

root = pathlib.Path(__file__).resolve().parents[1] / 'assets' / 'images'
source = (root / 'couples-mark.svg').read_text()
mark = re.search(r'<svg[^>]+>(.*)</svg>', source, flags=re.S)[1]
outputs = [
    ('icon.png', 1024, '#98636D', '#FFFFFF', 60, False),
    ('android-icon-foreground.png', 432, None, '#FFFFFF', 52, False),
    ('android-icon-background.png', 432, '#98636D', None, 0, False),
    ('android-icon-monochrome.png', 432, None, '#000000', 52, True),
    ('splash-icon.png', 288, None, '#98636D', 80, True),
    ('favicon.png', 48, '#98636D', '#FFFFFF', 85, False),
]
for name, size, bg, fg, scale, solid in outputs:
    contents = f'<rect width="100" height="100" fill="{bg}"/>' if bg else ''
    if fg:
        symbol = mark.splitlines()[1] if solid else mark
        pad = (100 - scale) / 2
        contents += f'<g transform="translate({pad} {pad}) scale({scale / 100})">{symbol.replace("currentColor", fg)}</g>'
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 100 100">{contents}</svg>'
    cairosvg.svg2png(bytestring=svg.encode(), write_to=str(root / name))
