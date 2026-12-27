// Pilotage de Stockfish (UCI) : un ou plusieurs moteurs, une file de positions.

// La page contient le moteur : son code et son binaire (en base64) sont dans deux balises <script>.
let binaire = null, source = null;
function preparerMoteur() {
  if (binaire) return;
  const b = atob(document.getElementById('moteur-wasm').textContent.trim());
  binaire = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) binaire[i] = b.charCodeAt(i);
  // Aucun fichier à charger : le Worker reçoit le binaire par message et le sert lui-même à Stockfish.
  const avant = "let ok;const W=new Promise(r=>{ok=r});self.addEventListener('message',e=>{if(e.data&&e.data.wasm){e.stopImmediatePropagation();ok(e.data.wasm)}});self.fetch=async()=>new Response(await W,{headers:{'content-type':'application/wasm'}});\n";
  source = URL.createObjectURL(new Blob([avant, document.getElementById('moteur-js').textContent], { type: 'text/javascript' }));
}

function creerWorker() {
  preparerMoteur();
  return new Promise((ok, ko) => {
    const w = new Worker(source + '#moteur.wasm');
    const t = setTimeout(() => { w.terminate(); ko(new Error('le moteur ne répond pas')); }, 45000);
    w.onerror = (e) => { clearTimeout(t); w.terminate(); ko(new Error(e.message || 'moteur refusé')); };
    w.onmessage = (e) => { if (String(e.data).includes('uciok')) { clearTimeout(t); w.onerror = null; ok(w); } };
    w.postMessage({ wasm: binaire.buffer });
    w.postMessage('uci');
  });
}

class Moteur {
  constructor(w) {
    this.w = w; this.tache = null;
    w.onmessage = (e) => { for (const l of String(e.data).split('\n')) this.lire(l); };
    w.postMessage('setoption name Hash value 32');
  }
  lire(l) {
    const t = this.tache;
    if (!t) return;
    if (l.startsWith('info ') && l.includes(' pv ')) {
      if (/ (lower|upper)bound /.test(l)) return;
      const m = l.match(/ depth (\d+).* multipv (\d+).* score (cp|mate) (-?\d+).* pv (.+)$/);
      if (!m) return;
      const s = t.noirs ? -1 : 1, v = +m[4] * s;
      t.lignes[+m[2] - 1] = { ...(m[3] === 'cp' ? { cp: v } : { mat: v }), pv: m[5].trim().split(' ').slice(0, 12), p: +m[1] };
      if (+m[2] === t.multipv || +m[2] === t.lignes.length) t.surInfo?.(t.lignes.filter(Boolean));
    } else if (l.startsWith('bestmove')) {
      this.tache = null;
      t.fini(t.lignes.filter(Boolean));
    }
  }
  lancer(t) {
    this.tache = t; t.lignes = []; t.noirs = t.fen.split(' ')[1] === 'b';
    this.w.postMessage(`setoption name MultiPV value ${t.multipv}`);
    this.w.postMessage(`position fen ${t.fen}`);
    this.w.postMessage(`go depth ${t.profondeur} movetime ${t.ms}`);
  }
}

export class Equipe {
  constructor() { this.moteurs = []; this.file = []; this.n = 0; }

  async demarrer(nb = 1, fabrique = creerWorker) {
    this.moteurs.push(new Moteur(await fabrique()));
    // Les suivants arrivent en renfort sans bloquer le premier résultat.
    for (let i = 1; i < nb; i++) fabrique().then((w) => { this.moteurs.push(new Moteur(w)); this.avancer(); }, () => {});
  }

  // Scores rendus du point de vue des Blancs : { cp } ou { mat } (positif : les Blancs matent).
  analyser(fen, { profondeur = 14, multipv = 3, ms = 6000, urgent = false, groupe = 'partie', surInfo } = {}) {
    return new Promise((fini) => {
      const t = { fen, profondeur, multipv, ms, groupe, surInfo, fini };
      urgent ? this.file.unshift(t) : this.file.push(t);
      this.avancer();
    });
  }

  annuler(groupe) {
    this.file = this.file.filter((t) => t.groupe !== groupe);
    for (const m of this.moteurs) if (m.tache?.groupe === groupe) { m.tache.surInfo = null; m.tache.fini = () => this.avancer(); m.w.postMessage('stop'); }
  }

  avancer() {
    for (const m of this.moteurs) {
      if (m.tache || !this.file.length) continue;
      const t = this.file.shift(), fini = t.fini;
      t.fini = (r) => { fini(r); this.avancer(); };
      m.lancer(t);
    }
  }
}
