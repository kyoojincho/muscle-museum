#!/usr/bin/env python3
"""Puts the app together from the files in this folder.

  python3 src/build.py                      the app for its own web address: index.html, sw.js and manifest.webmanifest, next to this folder
  python3 src/build.py --claude page.html   the same app as one page for Claude, where the log is kept in the reader's Claude account

Both come from the same page.html, colours.js, model.js and app.js. What only one of them has is marked:
<!--[web]--> ... <!--[/]-->  or  /*[claude]*/ ... /*[/]*/
"""
import argparse, base64, datetime, hashlib, json, re
from pathlib import Path

HERE = Path(__file__).resolve().parent
SITE = ''  # the web address, ending in a slash: link previews need it for the picture

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('--claude', metavar='FILE')
ap.add_argument('--out', default=str(HERE.parent), help='folder for the web version')
ap.add_argument('--date', default=str(datetime.date.today()), help='shown as the day of the update, 2026-01-31')
ap.add_argument('--site', default=SITE)
args = ap.parse_args()
kind = 'claude' if args.claude else 'web'


def read(name):  # one file, without what belongs to the other version
    text = (HERE / name).read_text().rstrip('\n')
    return re.sub(r'(?:<!--|/\*)\[(\w+)\](?:-->|\*/)(.*?)(?:<!--|/\*)\[/\](?:-->|\*/)', lambda m: m[2] if m[1] == kind else '', text, flags=re.S)


def figures():  # the body drawings, once each: male and female, front and back
    svg = json.loads((HERE / 'figures.json').read_text())
    order = 'body knee shin arm trap chest df ds dr bi tri lat low obl abs abd add quad ham glute calf sol'.split()
    fill = lambda m: 'var(--flesh)' if m == 'body' else 'var(--tone)' if m in ('knee', 'shin', 'arm') else f'var(--{m},var(--tone))'
    licence = (HERE / 'musclemap-licence.txt').read_text().split('\n---')[0].strip()
    out = '<!-- The body drawings are simplified from MuscleMap (https://github.com/Jsplice/MuscleMap).\n\n' + licence + '\n-->\n<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>\n'
    for v in ('mf', 'mb', 'ff', 'fb'):
        parts = []  # neighbours that share a colour go into one path
        for m in order:
            if m not in svg[v]:
                continue
            f = fill(m)
            if parts and parts[-1][0] == f:
                parts[-1][1] += svg[v][m]
            else:
                parts.append([f, svg[v][m]])
        out += f'<g id="{v}">\n' + '\n'.join(f'<path fill="{f}" d="{d}"/>' for f, d in parts) + '\n</g>\n'
    return out + '</defs></svg>'


def logos(text):  # a new logo gets a new address, so that nobody is handed the old one from a copy kept somewhere
    return re.sub(r'icons/[\w-]+\.png', lambda m: f'{m[0]}?v={hashlib.sha256((Path(args.out) / m[0]).read_bytes()).hexdigest()[:8]}', text)


crops = json.loads((HERE / 'crops.json').read_text())
crop = '{' + ',\n'.join(f"{s}:{{" + ','.join(f"'{k}':'{' '.join(map(str, b))}'" for k, b in crops[s].items()) + '}' for s in ('m', 'f')) + '}'
app = read('app.js').replace('@@CROP@@', crop).replace('@@STORE@@', read(f'store.{kind}.js'))
if kind == 'web':
    app = app.replace('@@WEB@@', read('web.js'))
page = read('page.html')
for name, text in (('COLOURS', read('colours.js')), ('DEFS', figures()), ('MODEL', read('model.js')), ('APP', app)):
    assert page.count(f'@@{name}@@') == 1, name
    page = page.replace(f'@@{name}@@', text)

if kind == 'web':
    day = datetime.date.fromisoformat(args.date)
    page = logos(page.replace('@@DATE@@', f'{day.day} {day:%B %Y}').replace('@@SITE@@', args.site))
    # only the scripts in this page may run, and nothing may be sent anywhere: the browser itself holds the app to that
    scripts = ' '.join("'sha256-" + base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() + "'" for s in re.findall(r'<script[^>]*>(.*?)</script>', page, re.S))
    page = page.replace('@@CSP@@', f"default-src 'none'; script-src {scripts}; style-src 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'")
assert '@@' not in page, re.findall(r'@@\w*@@', page)
page += '\n'

if kind == 'claude':
    Path(args.claude).write_text(page)
    print(args.claude, len(page), 'characters')
else:
    out = Path(args.out)
    (out / 'index.html').write_text(page)
    (out / 'manifest.webmanifest').write_text(logos((HERE / 'manifest.webmanifest').read_text()))
    files = ['./', 'manifest.webmanifest', 'fonts/archivo.woff2', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', *(f'guide/{n}-{mode}.webp' for n in range(1, 6) for mode in ('dark', 'light'))]
    mark = hashlib.sha256()
    for f in files:
        mark.update((out / ('index.html' if f == './' else f)).read_bytes())
    (out / 'sw.js').write_text(read('sw.js').replace('@@VERSION@@', mark.hexdigest()[:12]).replace('@@FILES@@', json.dumps(files)) + '\n')
    print(out / 'index.html', len(page), 'characters, version', mark.hexdigest()[:12])
