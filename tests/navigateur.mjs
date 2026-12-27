// Pilote Chrome sans interface, page ouverte comme un simple fichier et réseau coupé :
// node tests/navigateur.mjs <scenario.mjs> <dossier de captures> [largeur] [hauteur] [clair|sombre]
import { spawn } from 'node:child_process';
import { writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
const [scen, out, W = 390, H = 664, theme = 'clair'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const url = new URL('../analyse-echecs.html#test', import.meta.url).href;
const prof = await mkdtemp(join(tmpdir(), 'ech-')), port = 9800 + process.pid % 500;
const ch = spawn('google-chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--no-first-run', '--disable-extensions', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
const dodo = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, n = 0; const att = new Map(), journal = [];
const fin = async (code) => { try { ws?.close(); } catch {} ch.kill(); await dodo(300); await rm(prof, { recursive: true, force: true }).catch(() => {}); process.exit(code); };
setTimeout(() => { console.log('délai dépassé'); fin(2); }, 100000);
let cible; for (let i = 0; i < 60 && !cible; i++) { await dodo(150); try { cible = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch {} }
ws = new WebSocket(cible.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && att.has(d.id)) { const [a, b] = att.get(d.id); att.delete(d.id); d.error ? b(new Error(d.error.message)) : a(d.result); }
  if (d.method === 'Runtime.exceptionThrown') journal.push('EXCEPTION ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
  if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) journal.push(d.params.type + ' ' + d.params.args.map((a) => a.value || a.description).join(' '));
  if (d.method === 'Network.requestWillBeSent' && /^https?:/.test(d.params.request.url)) journal.push('RÉSEAU ' + d.params.request.url);
  if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') journal.push('LOG ' + d.params.entry.text + ' ' + (d.params.entry.url ?? ''));
};
const cdp = (method, params = {}) => new Promise((a, b) => { const id = ++n; att.set(id, [a, b]); ws.send(JSON.stringify({ id, method, params })); });
for (const x of ['Runtime', 'Log', 'Page', 'Network']) await cdp(x + '.enable');
await cdp('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
await cdp('Emulation.setDeviceMetricsOverride', { width: +W, height: +H, deviceScaleFactor: 2, mobile: +W < 600 });
await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme === 'sombre' ? 'dark' : 'light' }] });
const js = async (e) => { const r = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const photo = async (nom, tout = false) => { const r = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: tout, ...(tout ? { clip: { x: 0, y: 0, width: +W, height: await js('document.documentElement.scrollHeight'), scale: 0.6 } } : {}) }); await writeFile(join(out, nom + '.png'), Buffer.from(r.data, 'base64')); };
const clic = async (sel) => { const b = await js(`(()=>{const e=typeof ${JSON.stringify(sel)}==='string'&&document.querySelector(${JSON.stringify(sel)});if(!e)return null;e.scrollIntoView({block:e.closest('#echiquier,#nav')?'nearest':'center'});const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`); if (!b) throw new Error('introuvable : ' + sel); for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x: b[0], y: b[1], button: 'left', clickCount: 1 }); await dodo(60); };
const attendre = async (e, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await js(`!!(${e})`)) return true; await dodo(100); } throw new Error('attente dépassée : ' + e); };
await cdp('Page.navigate', { url }); await dodo(1500);
let code = 0;
try { await (await import(pathToFileURL(resolve(scen)).href)).default({ js, photo, clic, attendre, dodo, cdp }); } catch (e) { console.log('ÉCHEC', e.message); code = 1; await photo('echec').catch(() => {}); }
if (journal.length) { console.log('JOURNAL\n' + [...new Set(journal)].slice(0, 12).join('\n')); code ||= 1; } else console.log('console propre');
await fin(code);
