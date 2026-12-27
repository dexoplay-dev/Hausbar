#!/usr/bin/env python3
"""Erzeugt index.html und bar.html aus src/tpl.html und src/rezepte.json.

Aufruf: python3 build.py          schreibt beide Dateien
        python3 build.py --check  prüft nur, ob sie aktuell sind
"""
import json, pathlib, sys

ROOT = pathlib.Path(__file__).parent
SEITEN = {
    'index.html': {'TITEL': 'Hausbar', 'MANIFEST': 'manifest.webmanifest', 'FARBE': '#9a3412', 'ICON': 'icon-192.png'},
    'bar.html': {'TITEL': 'Hausbar Bar', 'MANIFEST': 'manifest-bar.webmanifest', 'FARBE': '#14532d', 'ICON': 'icon-bar-192.png'},
}

tpl = (ROOT / 'src/tpl.html').read_text(encoding='utf-8')
rezepte = json.loads((ROOT / 'src/rezepte.json').read_text(encoding='utf-8'))
alt = []
for datei, werte in SEITEN.items():
    html = tpl
    for k, v in {**werte, 'R': json.dumps(rezepte, ensure_ascii=False).replace('</', '<\\/')}.items():
        assert f'__{k}__' in html, f'Platzhalter __{k}__ fehlt in src/tpl.html'
        html = html.replace(f'__{k}__', v)
    ziel = ROOT / datei
    if not ziel.exists() or ziel.read_text(encoding='utf-8') != html:
        alt.append(datei)
        if '--check' not in sys.argv:
            ziel.write_text(html, encoding='utf-8')
print('Geändert:' if alt else 'Alles aktuell.', *alt)
sys.exit(1 if alt and '--check' in sys.argv else 0)
