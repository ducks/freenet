"""Render the independent field guide with Python's standard library."""
import json
import os
from html import escape
from pathlib import Path
from string import Template
from urllib.parse import urlsplit
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent
SYSTEM = os.getenv('SYSTEM_FONTS') == '1'
OUT = ROOT / ('public' if SYSTEM else 'dist')
ASSETS = ['day.webp', 'night.webp', 'soft-serve-dark.svg', 'mallard.svg',
          'field.css', 'field.js', 'Atkinson-OFL.txt']
FONTS = ['vault-alarm', 'atkinson-hyperlegible', 'berkeley-mono']
ROUTES = {'/': 'index.html', '/projects/': 'projects/index.html', '/404.html': '404.html'}


def fonts():
    directory = os.getenv('FONT_DIR')
    names = [f'{family}-regular.woff2' for family in FONTS]
    if directory:
        return {name: (Path(directory) / name).read_bytes() for name in names}
    with ZipFile(Path.home() / 'Downloads/Freenet-Field-Guide.zip') as kit:
        return {name: kit.read('FieldGuide/private-fonts/' + name) for name in names}


def render():
    projects = json.loads((ROOT / 'projects.json').read_text())
    pins, rows = [], []
    for i, project in enumerate(projects, 1):
        x, y = project['x'], project['y']
        url = urlsplit(project['url'])
        if (url.scheme != 'https' or not url.hostname or '#' in project['url']
                or project['number'] != f'{i:02}' or not (0 <= x <= 100 and 0 <= y <= 100)):
            raise ValueError(project)
        number, name, desc, href = (escape(project[k]) for k in
                                    ('number', 'name', 'description', 'url'))
        pins.append(f'<a class="pin" href="{href}" style="left:{x}%;top:{y}%" '
                    f'aria-label="{number} {name}"><span>{number}</span>{name}</a>')
        rows.append(f'<a href="{href}"><h2><span>{number}</span> {name}</h2>{desc}</a>')

    mark = (ROOT / 'assets/soft-serve-light.svg').read_text()
    mark = mark.replace('#282828', 'currentColor').replace('#ed4a18', 'var(--bill)')
    template = Template((ROOT / 'page.html').read_text())
    scene = Template((ROOT / 'map.html').read_text()).substitute(pins='\n'.join(pins))
    intro = 'Five Freenet projects from Moist.'
    for route, filename in ROUTES.items():
        if route == '/':
            title, heading = 'Map', 'Freenet <span>Field Guide.</span>'
            copy = intro + '<br>Choose a landmark to explore.'
        elif route == '/projects/':
            title, heading = 'Index', 'Project <span>index.</span>'
            copy = intro + '<br>Choose a project to explore.'
        else:
            title, heading = '404', 'Page <span>not found.</span>'
            copy = 'Return to the map or browse the project index.'
        current = 'aria-current="page"'
        yield filename, template.substitute(
            title=title, route=route, mark=mark, heading=heading, copy=copy,
            description=copy.replace('<br>', ' '), home=current if title == 'Map' else '',
            index=current if title == 'Index' else '', scene=scene if title == 'Map' else '',
            layout='catalog' if title == 'Index' else 'home',
            listing='' if title == '404' else '<div class="index">' + '\n'.join(rows) + '</div>'
        ).encode()


def build():
    files = dict(render())
    files.update({'assets/' + name: (ROOT / 'assets' / name).read_bytes() for name in ASSETS})
    typography = 'system.css' if SYSTEM else 'webfonts.css'
    files['assets/field.css'] += (ROOT / 'assets' / typography).read_bytes()
    if not SYSTEM:
        files.update({'fonts/' + name: data for name, data in fonts().items()})
    for path in OUT.rglob('*'):
        if path.is_symlink() or (path.is_file() and str(path.relative_to(OUT)) not in files):
            raise ValueError(f'Unexpected build output: {path}')
    for name, data in files.items():
        dest = OUT / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)


if __name__ == '__main__':
    build()
