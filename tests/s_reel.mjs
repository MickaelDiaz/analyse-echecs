import { readFileSync } from 'node:fs';
const pgn = readFileSync(process.env.PGN, 'utf8');
export default async ({ js, photo, clic, attendre, dodo }) => {
  await js(`localStorage.setItem('analyse-echecs:reglages', JSON.stringify({pseudo:'${process.env.PSEUDO}',profondeur:12}))`); await js('location.reload()'); await dodo(1500);
  await attendre("document.querySelector('#mini .piece')");
  // erreurs d'import
  for (const [txt, mot] of [['', 'Colle'], ['https://www.chess.com/game/live/1', 'lien'], ['bonjour', 'PGN'], ['[Variant "Chess960"]\n\n1. e4', 'variante']]) {
    await js(`document.querySelector('#pgn').value=${JSON.stringify(txt)}`); await js("document.querySelector('#import').requestSubmit()"); await dodo(80);
    const m = await js("document.querySelector('#erreur').textContent"); console.log(m.includes(mot) ? 'ok  ' : 'KO  ', 'erreur :', m);
  }
  await js(`document.querySelector('#pgn').value=${JSON.stringify(pgn)}`); await clic('#import [type=submit]');
  await attendre('window.__e.E.p?.fini'); await dodo(300); await photo('10-bilan', true);
  await js("document.querySelector('.feuille,[data-o=coup]').click()"); await js("[...document.querySelectorAll('.onglets button')][1].click()"); await js("document.querySelector('.feuille [data-ply=\"67\"]').click()"); await js("document.querySelector('[data-o=coup]').click()"); await dodo(300);
  await photo('11-gaffe'); await photo('12-gaffe-entier', true);
  await clic('[data-a=voir-suite]'); await dodo(1400); await photo('13-punition');
  await clic('#nav [data-a=moment]'); await dodo(200);
  // essai à la main : on revient au début et on joue d4 (case à case)
  await js("document.querySelector('#nav [data-a=debut]').click()"); await dodo(300);
  await clic('#echiquier [data-c=d2]'); await dodo(80); console.log('cibles d2 :', await js("document.querySelectorAll('.cible').length")); await clic('#echiquier [data-c=d4]');
  await attendre("document.querySelector('#ligne-eval strong')"); await photo('14-essai');
  await clic('[data-a=retour]'); await js("document.querySelector('[data-o=bilan]').click()"); await clic('[data-a=exos-partie]'); await dodo(700); await photo('15-exercice');
  await clic('[data-a=indice]'); await clic('[data-a=indice]'); await dodo(100); await photo('16-indice');
  // rejouer le coup fautif, puis la solution
  const X = "window.__e.E.exo";
  const jouer = async (u) => { await clic(`#echiquier [data-c=${u.slice(0, 2)}]`); await clic(`#echiquier [data-c=${u.slice(2, 4)}]`); };
  await jouer(await js(`${X}.m.lan`)); await dodo(200); console.log('mauvais :', await js("document.querySelector('#panneau .bloc strong, #panneau .bloc')?.textContent")); await dodo(1000);
  await jouer(await js(`${X}.p.lignes[${X}.i][0].pv[0]`)); await dodo(300); console.log('bon :', await js("document.querySelector('#panneau h2').textContent"), await js(`JSON.stringify(${X}.p.exos)`)); await photo('17-reussi');
  await clic('[data-a=exo-suivant]'); await dodo(600); if (await js("!!document.querySelector('[data-a=solution]')")) { await clic('[data-a=solution]'); await dodo(200); } await photo('18-solution');
  await clic('[data-a=quitter]'); await clic('[data-a=remonter]'); await dodo(300); await photo('19-accueil', true);
  await js('location.reload()'); await dodo(1500); await attendre("document.querySelector('#parties .ligne-partie')"); await clic('#parties .ligne-partie'); await dodo(300);
  console.log('partie retrouvée sans recalcul :', await js('window.__e.E.p.fini'), '| débordement :', await js('document.documentElement.scrollWidth > innerWidth'));
};
