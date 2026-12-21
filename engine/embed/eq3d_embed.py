#!/usr/bin/env python3
"""Print the HTML to embed an Equipment3D viewer in a single-file deck (MIT).

Usage:
    python eq3d_embed.py --eq pump --folder path/to/equipment3d [--start cut] [--step 4] [--lang th] [--loader]

--eq       viewer key from equipment3d/manifest.json (pump, hx-aes, tray-column, ...)
--folder   the equipment3d folder; its thumbs/<key>.jpg is inlined as the still image shown when the folder is missing
--start    cut | flow | explode | field | perf | faults | quiz | parts   (optional)
--step     field step number when --start field
--loader   also print the loader <script> (paste it once per deck, after the slides)
"""
import argparse, base64, html, json, pathlib, sys

ap = argparse.ArgumentParser()
ap.add_argument('--eq', required=True); ap.add_argument('--folder', required=True)
ap.add_argument('--start', choices=['cut', 'flow', 'explode', 'field', 'perf', 'faults', 'quiz', 'parts']); ap.add_argument('--step', type=int); ap.add_argument('--lang', default='th', choices=['th', 'en'])
ap.add_argument('--loader', action='store_true')
a = ap.parse_args()
folder = pathlib.Path(a.folder)
man = json.loads((folder / 'manifest.json').read_text(encoding='utf-8'))
item = next((i for i in man['items'] if i['key'] == a.eq), None)
if not item:
    sys.exit(f"'{a.eq}' is not in {folder / 'manifest.json'}; available: " + ', '.join(i['key'] for i in man['items']))
img = base64.b64encode((folder / item['thumb']).read_bytes()).decode()
attrs = f'data-eq="{html.escape(a.eq, quote=True)}" data-lang="{a.lang}"' + (f' data-start="{a.start}"' if a.start else '') + (f' data-step="{a.step}"' if a.step else '')
title = html.escape(item['title'][a.lang], quote=True)
print(f'<div class="eq3d-embed" {attrs} style="width:100%;aspect-ratio:16/9">'
      f'<img class="eq3d-still" alt="{title}" src="data:image/jpeg;base64,{img}"></div>')
if a.loader:
    here = pathlib.Path(__file__).resolve().parent
    js = next((p for p in (here / 'eq3d-loader.js', here.parent / 'assets' / 'eq3d-loader.js') if p.exists()), None)
    if not js: sys.exit('eq3d-loader.js not found next to this script or in ../assets')
    print('<script>\n' + js.read_text(encoding='utf-8') + '</script>')
