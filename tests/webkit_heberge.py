"""Version hébergée dans WebKit (la famille de Safari) : mise en cache, liste chess.com, puis serveur coupé et réouverture.
Usage : python3 tests/webkit_heberge.py <dossier de captures> [pseudo]
Avec URL=https://… : teste la page en ligne, réseau coupé par un proxy qui ne répond pas."""
import functools, http.server, json, os, shutil, sys, tempfile, threading, time
from pathlib import Path
import gi
gi.require_version('Gtk', '3.0'); gi.require_version('WebKit2', '4.1')
from gi.repository import Gtk, WebKit2, GLib
RACINE = Path(__file__).resolve().parent.parent
SORTIE = Path(sys.argv[1]); SORTIE.mkdir(parents=True, exist_ok=True)
PSEUDO = sys.argv[2] if len(sys.argv) > 2 else None
tmp = Path(tempfile.mkdtemp(prefix='wk-')); (tmp / 'site').mkdir(); shutil.copytree(RACINE / 'docs', tmp / 'site' / 'analyse-echecs')
class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Muet, directory=str(tmp / 'site')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = os.environ.get('URL') or f'http://localhost:{srv.server_port}/analyse-echecs/'
gest = WebKit2.WebsiteDataManager(base_data_directory=str(tmp / 'd'), base_cache_directory=str(tmp / 'c'))
vue = WebKit2.WebView.new_with_context(WebKit2.WebContext.new_with_website_data_manager(gest))
vue.get_settings().set_enable_write_console_messages_to_stdout(True)
fen = Gtk.OffscreenWindow(); fen.set_default_size(390, 664); fen.add(vue); fen.show_all()
code = 1
def js(c, suite):
    def fini(v, r):
        try: x = json.loads(v.evaluate_javascript_finish(r).to_string())
        except Exception as e: x = None; print('     (js)', e)
        suite(x)
    vue.evaluate_javascript(f'JSON.stringify((()=>{{{c}}})()??null)', -1, None, None, None, fini)
def attendre(expr, delai, suite, nom):
    t = time.time()
    def lu(x):
        if x: suite(x)
        elif time.time() - t > delai: print('KO   attente :', nom); photo('echec.png', Gtk.main_quit)
        else: GLib.timeout_add(250, tour)
    def tour(): js('return ' + expr, lu); return False
    tour()
def photo(nom, suite):
    def ok(v, r): v.get_snapshot_finish(r).write_to_png(str(SORTIE / nom)); suite()
    vue.get_snapshot(WebKit2.SnapshotRegion.VISIBLE, WebKit2.SnapshotOptions.NONE, None, ok)
def un(): attendre("document.querySelector('#hors-ligne')?.hidden===false&&document.querySelector('#hors-ligne').textContent", 25, deux, 'mise en cache')
def deux(t): print('ok   mise en cache :', t); photo('wk-accueil.png', trois)
def trois():
    if not PSEUDO: return couper()
    js(f"document.querySelector('#pseudo').value={json.dumps(PSEUDO)};document.querySelector('#chesscom').requestSubmit();return 1", lambda _: attendre("(document.querySelector('#choix li')&&document.querySelector('#choix').innerText.slice(0,160))||document.querySelector('#retour-chesscom .erreur')?.textContent", 20, quatre, 'liste chess.com'))
def quatre(t): print('     chess.com :', t.replace('\n', ' | ')); GLib.timeout_add(1500, lambda: photo('wk-liste.png', couper))
def couper():
    global etape
    srv.shutdown(); srv.server_close(); etape = 'hors'
    if os.environ.get('URL'): gest.set_network_proxy_settings(WebKit2.NetworkProxyMode.CUSTOM, WebKit2.NetworkProxySettings.new('http://127.0.0.1:9', None))
    vue.load_uri('about:blank')
# En local, seul le serveur est arrêté : le témoin n'a de sens que pour la page en ligne, coupée par le mandataire
TEMOIN = "fetch('https://api.github.com/').then(()=>console.log('KO   le réseau répond encore'),()=>console.log('ok   réseau bien coupé'));" if os.environ.get('URL') else ''
def rouverte(_): print('ok   rouverte, réseau coupé'); js(TEMOIN + "document.querySelector('#pgn').value='1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0';document.querySelector('#import').requestSubmit();return 1", lambda _: attendre("document.querySelector('.scores')?.innerText", 60, fin, 'analyse hors ligne'))
def fin(t):
    global code
    code = 0; print('ok   analyse hors ligne :', t.replace('\n', ' ')); photo('wk-hors-ligne.png', Gtk.main_quit)
etape = 'ligne'
def charge(v, ev):
    global etape
    if ev != WebKit2.LoadEvent.FINISHED: return
    if etape == 'ligne': etape = '-'; un()
    elif etape == 'hors': etape = 'retour'; GLib.timeout_add(300, lambda: vue.load_uri(url))
    elif etape == 'retour': etape = '-'; attendre("!!document.querySelector('#mini .piece')", 15, rouverte, 'réouverture')
vue.connect('load-changed', charge)
vue.connect('load-failed', lambda *a: print('ÉCHEC chargement', a[2], a[3].message))
GLib.timeout_add_seconds(95, Gtk.main_quit)
vue.load_uri(url); Gtk.main(); shutil.rmtree(tmp, ignore_errors=True); sys.exit(code)
