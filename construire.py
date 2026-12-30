#!/usr/bin/env python3
"""Assemble src/ en un seul fichier qui contient tout : analyse-echecs.html, et docs/ pour GitHub Pages.
Usage : python3 construire.py"""
import base64, hashlib, re
from pathlib import Path

ICI = Path(__file__).resolve().parent
SRC, DON = ICI / 'src', ICI / 'outils' / 'donnees'
ORDRE = ['chess', 'regles', 'ouvertures', 'lexique', 'bilan', 'profil', 'moteur', 'pieces', 'echiquier', 'stockage', 'cours', 'ecole', 'programme', 'app']
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()

def module(nom):
    """Un module ES devient une fonction : les imports lisent M, les exports y sont rangés."""
    s, noms = (SRC / 'js' / f'{nom}.js').read_text('utf8'), []
    s = re.sub(r"^import \* as (\w+) from '\./(\w+)\.js';", r'const \1 = M.\2;', s, flags=re.M)
    s = re.sub(r"^import \{([^}]*)\} from '\./(\w+)\.js';", lambda m: f"const {{{m[1].replace(' as ', ': ')}}} = M.{m[2]};", s, flags=re.M)
    def export(m):
        noms.append(m[2]); return f'{m[1]} {m[2]}'
    s = re.sub(r'^export ((?:async )?function|class|const|let) (\w+)', export, s, flags=re.M)
    def liste(m):
        noms.extend(x.strip() for x in m[1].split(',')); return ''
    s = re.sub(r'^export \{([^}]*)\};?', liste, s, flags=re.M)
    assert not re.search(r'^(import|export)\b', s, flags=re.M), f'import ou export non traité dans {nom}.js'
    return f"M.{nom} = (() => {{\n{s}\nreturn {{ {', '.join(dict.fromkeys(noms))} }};\n}})();"

sur = lambda s: s.replace('</script', '<\\/script')
polices = ''.join(f"@font-face{{font-family:'Libre Franklin';font-weight:400 800;src:url(data:font/woff2;base64,{b64(DON / f)}) format('woff2');unicode-range:{u}}}\n" for f, u in [
    ('libre-franklin-latin-ext.woff2', 'U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF'),
    ('libre-franklin-latin.woff2', 'U+0000-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215')])
moteur = SRC / 'moteur' / 'stockfish-18-lite-single'
code_moteur = moteur.with_suffix('.js').read_text('utf8')
assert '</script' not in code_moteur
page = (SRC / 'index.html').read_text('utf8')
page = page.replace('<!-- STYLE -->', f'<link rel="icon" href="data:image/png;base64,{b64(SRC / "icone.png")}">\n<style>\n{polices}{(SRC / "style.css").read_text("utf8")}</style>')
page = page.replace('<!-- SCRIPTS -->', '\n'.join([
    f'<script type="application/json" id="table-ouvertures">{(SRC / "js" / "ouvertures.json").read_text("utf8").replace("<", chr(92) + "u003c")}</script>',
    *(f'<script type="application/json" id="{n}">{(SRC / "js" / f"{n}.json").read_text("utf8").replace("<", chr(92) + "u003c")}</script>' for n in ('exercices', 'celebres')),
    f'<script type="text/plain" id="moteur-js">{code_moteur}</script>',
    f'<script type="text/plain" id="moteur-wasm">{b64(moteur.with_suffix(".wasm"))}</script>',
    "<script>\n'use strict';\nconst M = {};\n" + sur('\n'.join(module(n) for n in ORDRE)) + '\n</script>']))
# 1. Fichier seul, à ouvrir d'un double-clic
sortie = ICI / 'analyse-echecs.html'
sortie.write_text(page.replace('<!-- PAGES -->\n', ''), 'utf8')
print(f'{sortie.name} : {sortie.stat().st_size / 1e6:.1f} Mo')

# 2. Version hébergée (GitHub Pages) : la même page, plus l'icône et le hors ligne
DOCS = ICI / 'docs'
DOCS.mkdir(exist_ok=True)
hebergee = page.replace('<!-- PAGES -->', '''<meta name="robots" content="noindex">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Analyse">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icone-180.png">''')
version = hashlib.sha256(hebergee.encode()).hexdigest()[:10]
(DOCS / 'index.html').write_text(hebergee, 'utf8')
(DOCS / 'sw.js').write_text((SRC / 'pages' / 'sw.js').read_text('utf8').replace('echecs-VERSION', f'echecs-{version}'), 'utf8')
for f in ('manifest.webmanifest', 'icone-180.png', 'icone-512.png'):
    (DOCS / f).write_bytes((SRC / 'pages' / f).read_bytes())
(DOCS / '.nojekyll').touch()
print(f'docs/ : version {version}')
