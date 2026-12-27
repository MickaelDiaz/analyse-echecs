// Mémoire des parties, dans l'appareil uniquement.
const CLE = 'analyse-echecs:';
const local = {
  lire(k) { try { return JSON.parse(localStorage.getItem(CLE + k)); } catch { return null; } },
  ecrire(k, v) { try { localStorage.setItem(CLE + k, JSON.stringify(v)); return true; } catch { return false; } },
  oter(k) { try { localStorage.removeItem(CLE + k); } catch { /* rien à faire */ } },
  cles() { try { return Object.keys(localStorage).filter((k) => k.startsWith(CLE + 'p:')).map((k) => k.slice(CLE.length)); } catch { return []; } },
};

// Le compte suivi tant qu'on n'en a pas choisi un autre dans Réglages.
export const DEFAUT = 'Germika1';
export const reglages = { pseudo: DEFAUT, ...(local.lire('reglages') ?? {}) };
const parties = new Map();

export function regler(k, v) { reglages[k] = v; local.ecrire('reglages', reglages); }

export const lister = () => [...parties.values()].sort((a, b) => b.vue - a.vue);
export const trouver = (id) => parties.get(id);

export function garder(p) {
  parties.set(p.id, p);
  if (!local.ecrire('p:' + p.id, p)) {
    // Plus de place : on oublie les plus anciennes.
    for (const v of lister().slice(12)) local.oter('p:' + v.id);
    local.ecrire('p:' + p.id, p);
  }
}
export function oublier(id) { parties.delete(id); local.oter('p:' + id); }

for (const k of local.cles()) { const p = local.lire(k); if (p?.id) parties.set(p.id, p); }

// Certains lecteurs de fichiers n'enregistrent rien : la page le dit au lieu de perdre des parties en silence.
export const durable = local.ecrire('essai', 1) && local.lire('essai') === 1;
local.oter('essai');

const ENTETE = 'ANALYSE-ECHECS:';
export const sauvegarde = () => ENTETE + JSON.stringify({ reglages, parties: lister() });
export const estSauvegarde = (t) => t.startsWith(ENTETE);
export function restaurer(t) {
  const d = JSON.parse(t.slice(ENTETE.length));
  if (!Array.isArray(d.parties)) throw new Error('sauvegarde illisible');
  if (reglages.pseudo === DEFAUT && d.reglages?.pseudo) reglages.pseudo = d.reglages.pseudo;
  for (const k in d.reglages) reglages[k] ??= d.reglages[k];
  local.ecrire('reglages', reglages);
  let n = 0;
  for (const p of d.parties) if (p?.id && p.pgn && Array.isArray(p.lignes) && !(parties.get(p.id)?.vue >= p.vue)) { garder(p); n++; }
  return n;
}
