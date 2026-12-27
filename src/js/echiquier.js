// Échiquier tactile : toucher la pièce puis la case, ou la glisser.
import { plateau, numCase, nomCase } from './regles.js';
import { PIECES } from './pieces.js';

const NS = 'http://www.w3.org/2000/svg';
if (!document.getElementById('jeu-pieces')) {
  const s = document.createElementNS(NS, 'svg');
  s.id = 'jeu-pieces'; s.setAttribute('width', 0); s.setAttribute('height', 0); s.setAttribute('aria-hidden', 'true');
  s.style.position = 'absolute';
  s.innerHTML = PIECES;
  document.body.prepend(s);
}
const dessin = (c, t) => `<svg viewBox="0 0 45 45" aria-hidden="true"><use href="#${c}${t}"/></svg>`;

export class Echiquier {
  // coupsDe(case) -> [{ to, promotion }] ; surCoup({ from, to, promotion })
  constructor(el, { coupsDe = () => [], surCoup = () => {}, surCase = () => false, fixe = false } = {}) {
    Object.assign(this, { el, coupsDe, surCoup, surCase, sens: 'w', pieces: [], choisie: null });
    el.classList.add('echiquier');
    el.innerHTML = '<div class="cases"></div><div class="pieces"></div><svg class="fleches" viewBox="0 0 8 8" aria-hidden="true"></svg><div class="promo" hidden></div>';
    [this.cases, this.couche, this.svg, this.promo] = el.children;
    this.dessinerCases();
    if (!fixe) this.ecouter();
  }

  xy(s) { const x = s & 7, y = 7 - (s >> 3); return this.sens === 'w' ? [x, y] : [7 - x, 7 - y]; }
  dessinerCases() {
    let h = '';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const s = this.sens === 'w' ? (7 - y) * 8 + x : y * 8 + 7 - x;
      const n = nomCase(s);
      h += `<div class="${(x + y) % 2 ? 'f' : 'c'}" data-c="${n}">${x === 0 ? `<i class="r">${n[1]}</i>` : ''}${y === 7 ? `<i class="l">${n[0]}</i>` : ''}</div>`;
    }
    this.cases.innerHTML = h;
  }
  caseEl(n) { return this.cases.querySelector(`[data-c="${n}"]`); }

  orienter(c) {
    if (c === this.sens) return;
    this.sens = c;
    this.dessinerCases();
    for (const p of this.pieces) this.placer(p);
    this.decorer(this.deco ?? {});
  }
  placer(p) { const [x, y] = this.xy(p.s); p.el.style.transform = `translate(${x * 100}%, ${y * 100}%)`; }

  poser(fen, deco = {}) {
    const b = plateau(fen), libres = [...this.pieces], garde = [];
    const manquent = [];
    for (let s = 0; s < 64; s++) if (b[s]) {
      const i = libres.findIndex((p) => p.s === s && p.t === b[s].t && p.c === b[s].c);
      if (i >= 0) garde.push(libres.splice(i, 1)[0]); else manquent.push(s);
    }
    for (const s of manquent) {
      const { t, c } = b[s];
      let i = libres.findIndex((p) => p.t === t && p.c === c);
      if (i < 0) i = -1;
      let p;
      if (i >= 0) { p = libres.splice(i, 1)[0]; p.s = s; }
      else {
        const el = document.createElement('div');
        el.className = 'piece'; el.innerHTML = dessin(c, t);
        this.couche.append(el);
        p = { s, t, c, el };
      }
      this.placer(p); garde.push(p);
    }
    for (const p of libres) p.el.remove();
    this.pieces = garde;
    this.fen = fen;
    this.choisir(null);
    this.majMobiles();
    this.decorer(deco);
    this.el.setAttribute('aria-label', `Échiquier, trait aux ${fen.split(' ')[1] === 'w' ? 'Blancs' : 'Noirs'}`);
  }
  majMobiles() { for (const p of this.pieces) p.el.classList.toggle('mobile', this.coupsDe(nomCase(p.s)).length > 0); }

  // dernier: [de, vers], marque: { case, signe, classe }, fleches: [{ de, vers, type }], cercles: [case]
  decorer(deco) {
    this.deco = deco;
    this.cases.querySelectorAll('.dernier,.vise').forEach((e) => e.classList.remove('dernier', 'vise'));
    this.el.querySelector('.marque')?.remove();
    for (const c of deco.dernier ?? []) this.caseEl(c)?.classList.add('dernier');
    for (const c of deco.cercles ?? []) this.caseEl(c)?.classList.add('vise');
    if (deco.marque) {
      const m = document.createElement('span'), [x, y] = this.xy(numCase(deco.marque.case));
      m.className = `marque signe k-${deco.marque.classe}`; m.textContent = deco.marque.signe;
      m.style.left = `${Math.min(97, (x + 1) * 12.5 - 1.2)}%`; m.style.top = `${Math.max(3, y * 12.5 + 1.2)}%`;
      this.el.append(m);
    }
    this.svg.innerHTML = (deco.fleches ?? []).map(({ de, vers, type }) => {
      const [x1, y1] = this.xy(numCase(de)), [x2, y2] = this.xy(numCase(vers));
      const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l;
      const ax = x1 + 0.5 + ux * 0.3, ay = y1 + 0.5 + uy * 0.3, bx = x2 + 0.5 - ux * 0.12, by = y2 + 0.5 - uy * 0.12;
      const cx = bx - ux * 0.42, cy = by - uy * 0.42;
      return `<g class="fl ${type}"><line x1="${ax}" y1="${ay}" x2="${cx}" y2="${cy}"/><polygon points="${bx},${by} ${cx - uy * 0.25},${cy + ux * 0.25} ${cx + uy * 0.25},${cy - ux * 0.25}"/></g>`;
    }).join('');
  }

  choisir(n) {
    this.cases.querySelectorAll('.choisie,.cible,.prise').forEach((e) => e.classList.remove('choisie', 'cible', 'prise'));
    this.choisie = n;
    if (!n) return;
    this.caseEl(n).classList.add('choisie');
    for (const m of this.coupsDe(n)) this.caseEl(m.to)?.classList.add(this.pieces.some((p) => nomCase(p.s) === m.to) ? 'prise' : 'cible');
  }

  caseSous(e) {
    const r = this.el.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / r.width * 8), y = Math.floor((e.clientY - r.top) / r.height * 8);
    if (x < 0 || x > 7 || y < 0 || y > 7) return null;
    return nomCase(this.sens === 'w' ? (7 - y) * 8 + x : y * 8 + 7 - x);
  }

  tenter(from, to) {
    const l = this.coupsDe(from).filter((m) => m.to === to);
    if (!l.length) return false;
    this.choisir(null);
    if (l.length === 1) { this.surCoup({ from, to }); return true; }
    // Promotion : quatre pièces au choix
    const c = this.pieces.find((p) => nomCase(p.s) === from).c;
    this.promo.innerHTML = [['q', 'Dame'], ['r', 'Tour'], ['b', 'Fou'], ['n', 'Cavalier']].map(([t, n]) => `<button type="button" data-p="${t}" aria-label="${n}">${dessin(c, t)}</button>`).join('');
    this.promo.hidden = false;
    this.promo.onclick = (e) => {
      const b = e.target.closest('[data-p]');
      this.promo.hidden = true;
      if (b) this.surCoup({ from, to, promotion: b.dataset.p }); else this.poser(this.fen, this.deco);
    };
    return true;
  }

  ecouter() {
    let g = null;
    this.el.addEventListener('pointerdown', (e) => {
      if (e.button || !this.promo.hidden) return;
      const n = this.caseSous(e);
      if (!n || this.surCase(n)) return;
      const deja = this.choisie;
      if (deja && deja !== n && this.tenter(deja, n)) return;
      const p = this.pieces.find((x) => nomCase(x.s) === n);
      if (!p || !this.coupsDe(n).length) { this.choisir(null); return; }
      this.choisir(n);
      g = { p, n, deja: deja === n, x: e.clientX, y: e.clientY, bouge: false, id: e.pointerId };
      this.el.setPointerCapture(e.pointerId);
    });
    this.el.addEventListener('pointermove', (e) => {
      if (!g || e.pointerId !== g.id) return;
      if (!g.bouge && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 6) return;
      g.bouge = true;
      const r = this.el.getBoundingClientRect(), t = r.width / 8;
      g.p.el.classList.add('en-main');
      g.p.el.style.transform = `translate(${e.clientX - r.left - t / 2}px, ${e.clientY - r.top - t * (e.pointerType === 'touch' ? 0.95 : 0.5)}px)`;
    });
    const lacher = (e) => {
      if (!g || e.pointerId !== g.id) return;
      const { p, n, bouge, deja } = g; g = null;
      p.el.classList.remove('en-main');
      const vers = e.type === 'pointerup' ? this.caseSous(e) : null;
      if (!bouge) { if (deja) this.choisir(null); return; }
      if (!vers || vers === n || !this.tenter(n, vers)) { this.placer(p); this.choisir(null); }
    };
    this.el.addEventListener('pointerup', lacher);
    this.el.addEventListener('pointercancel', lacher);
  }
}
