"""Ouvre le fichier dans WebKit (la famille de Safari), à la taille d'un iPhone, et analyse l'exemple.
Usage : python3 tests/webkit.py <capture.png>"""
import json, sys, time
from pathlib import Path
import gi
gi.require_version('Gtk', '3.0'); gi.require_version('WebKit2', '4.1')
from gi.repository import Gtk, WebKit2, GLib
page = Path(__file__).resolve().parent.parent / 'analyse-echecs.html'
vue = WebKit2.WebView.new_with_context(WebKit2.WebContext.new_ephemeral())
vue.get_settings().set_enable_write_console_messages_to_stdout(True)
fen = Gtk.OffscreenWindow(); fen.set_default_size(390, 664); fen.add(vue); fen.show_all()
t0 = time.time()
def js(code, suite):
    def fini(v, r):
        try: suite(json.loads(v.evaluate_javascript_finish(r).to_string()))
        except Exception as e: print('ERREUR', e); Gtk.main_quit()
    vue.evaluate_javascript(f'JSON.stringify((()=>{{{code}}})()??null)', -1, None, None, None, fini)
def capture():
    def ok(v, r):
        v.get_snapshot_finish(r).write_to_png(sys.argv[1]); Gtk.main_quit()
    vue.get_snapshot(WebKit2.SnapshotRegion.VISIBLE, WebKit2.SnapshotOptions.NONE, None, ok)
def attendre():
    def lu(x):
        if x['fini']: print(f"analysé en {time.time() - t0:.1f} s :", x['scores']); print('stockage durable :', x['durable']); GLib.timeout_add(400, lambda: capture())
        elif x['panne']: print('PANNE', x['panne']); capture()
        elif time.time() - t0 > 80: print('trop long', x); capture()
        else: GLib.timeout_add(500, attendre)
    js("const e=window.__e;return {fini:!!e.E.p?.fini,panne:e.E.p?.panne??null,fait:e.E.p?.fait??0,durable:e.Mem.durable,scores:document.querySelector('.scores')?.innerText??''}", lu)
    return False
def charge(v, ev):
    if ev == WebKit2.LoadEvent.FINISHED:
        print(f'chargé en {time.time() - t0:.1f} s')
        js("document.querySelector('#vitrine').click();return 1", lambda _: GLib.timeout_add(500, attendre))
vue.connect('load-changed', charge)
vue.connect('load-failed', lambda *a: (print('ÉCHEC chargement', a[3].message), Gtk.main_quit()))
GLib.timeout_add_seconds(95, Gtk.main_quit)
vue.load_uri(page.as_uri() + '#test'); Gtk.main()
