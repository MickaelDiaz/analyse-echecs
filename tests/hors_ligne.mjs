// Version hébergée : liste chess.com en ligne, puis réseau et serveur coupés, la page doit se rouvrir et analyser.
// node tests/hors_ligne.mjs <dossier de captures> <pseudo>
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
const [out, pseudo] = process.argv.slice(2); await mkdir(out, { recursive: true });
const docs = fileURLToPath(new URL('../docs/', import.meta.url)), T = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = createServer(async (q, r) => { const n = new URL(q.url, 'http://x').pathname.replace('/analyse-echecs/', '') || 'index.html'; try { const d = await readFile(join(docs, n)); r.writeHead(200, { 'content-type': T[extname(n)] }); r.end(d); } catch { r.writeHead(404); r.end(); } }).listen(0);
const url = `http://localhost:${srv.address().port}/analyse-echecs/`, prof = await mkdtemp(join(tmpdir(), 'hl-')), port = 9400 + process.pid % 300, dodo = (ms) => new Promise((r) => setTimeout(r, ms));
const ch = spawn('google-chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const fin = async (c) => { ch.kill(); srv.close(); srv.closeAllConnections(); await dodo(300); await rm(prof, { recursive: true, force: true }).catch(() => {}); process.exit(c); };
setTimeout(() => { console.log('délai dépassé'); fin(2); }, 85000);
let c; for (let i = 0; i < 60 && !c; i++) { await dodo(150); try { c = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch {} }
const ws = new WebSocket(c.webSocketDebuggerUrl), att = new Map(); let n = 0; await new Promise((r) => { ws.onopen = r; });
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') console.log('EXCEPTION', d.params.exceptionDetails.exception?.description); att.get(d.id)?.(d); };
const cdp = (method, params = {}) => new Promise((r) => { att.set(++n, (d) => r(d.result)); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async (e) => (await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.value;
const attendre = async (e, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await js(`!!(${e})`)) return true; await dodo(150); } console.log('KO   attente :', e); await fin(1); };
const photo = async (f) => writeFile(join(out, f), Buffer.from((await cdp('Page.captureScreenshot')).data, 'base64'));
await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 664, deviceScaleFactor: 2, mobile: true });
await cdp('Page.navigate', { url }); await attendre("document.querySelector('#hors-ligne')?.hidden === false", 20000); console.log('ok   enregistrée :', await js("document.querySelector('#hors-ligne').textContent")); await photo('1-accueil.png');
if (pseudo) { await js(`document.querySelector('#pseudo').value=${JSON.stringify(pseudo)}; document.querySelector('#chesscom').requestSubmit()`); await attendre("document.querySelector('#choix li') || document.querySelector('#retour-chesscom .erreur')", 25000); console.log('     chess.com :', await js("document.querySelector('#choix h2')?.textContent ?? document.querySelector('#retour-chesscom').textContent")); await photo('2-liste.png'); }
srv.close(); srv.closeAllConnections(); await cdp('Page.navigate', { url: 'about:blank' }); await dodo(300);
await cdp('Page.navigate', { url: url + '#test' }); await attendre("document.querySelector('#mini .piece')", 15000); console.log('ok   rouverte, serveur coupé');
await js("document.querySelector('#chesscom').requestSubmit()"); await dodo(200);
// Un PGN collé, pour que le moteur calcule vraiment (les parties célèbres sont analysées d'avance)
await js("document.querySelector('#pgn').value='1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0';document.querySelector('#import').requestSubmit()"); await attendre("document.querySelector('.scores')", 45000); console.log('ok   analyse complète hors ligne'); await fin(0);
