// L'école, au doigt : danger, thème, ouverture, finale contre le moteur, pat, partie célèbre.
export default async ({ js, photo, clic, attendre, dodo }) => {
  const dit = async (s) => js(`document.querySelector(${JSON.stringify(s)})?.innerText?.replace(/\\s+/g,' ') ?? null`);
  const bon = (ok, ...m) => console.log(ok ? 'ok  ' : 'KO  ', ...m);
  const jouer = async (u) => { await clic(`#echiquier [data-c=${u.slice(0, 2)}]`); await clic(`#echiquier [data-c=${u.slice(2, 4)}]`); if (u[4]) { await dodo(80); await clic(`.promo [data-p=${u[4]}]`); } await dodo(80); };
  const pret = () => attendre('window.__e.Ecole.fen()', 8000);
  await attendre("document.querySelector('#apprendre li')"); await js("document.querySelector('#apprendre').scrollIntoView()"); await photo('30-apprendre');
  bon((await js("document.querySelectorAll('#apprendre li').length")) === 5, 'cinq entrées', await dit('#apprendre'));

  // Danger : une bonne réponse, une mauvaise, puis « aucune »
  const D = await js("JSON.parse(document.getElementById('exercices').textContent).danger");
  await clic('[data-ecole=danger]'); await dodo(700); await photo('31-danger');
  await clic(`#echiquier [data-c=${D[0][2]}]`); await dodo(100); bon(/^Exact/.test(await dit('#panneau h2')), 'danger trouvé', await dit('#panneau')); await photo('32-danger-ok');
  await clic('[data-lecon=suivante]'); await dodo(700); await clic('[data-lecon=aucune]'); bon(/Si, une pièce/.test(await dit('#panneau')), 'danger nié', await dit('#panneau .bloc'));
  await clic('[data-lecon=solution]'); await dodo(80); console.log('    ', await dit('#panneau')); await clic('[data-lecon=suivante]'); await dodo(700);
  const vide = D.findIndex((x) => !x[2]); for (let k = 2; k < vide; k++) { await clic('[data-lecon=solution]'); await clic('[data-lecon=suivante]'); await dodo(650); }
  await clic('[data-lecon=aucune]'); bon(/rien à craindre/.test(await dit('#panneau h2')), 'aucun danger', await dit('#panneau h2'));
  await clic('[data-a=remonter]'); await dodo(100); bon(/1 sur 64|2 sur 64/.test(await dit('[data-ecole=danger]')), 'progrès gardé', await dit('[data-ecole=danger]'));

  // Thèmes : mat en un (faute puis juste), fourchette en deux coups
  await clic('[data-ecole=themes]'); await dodo(100); await photo('33-themes', true);
  const M = await js("JSON.parse(document.getElementById('exercices').textContent).themes");
  await clic('[data-ecole="theme:mat1"]'); await pret(); await dodo(250); await photo('34-mat1');
  const faux = await js(`(()=>{const l=[...document.querySelectorAll('.piece.mobile')];return l.length})()`); bon(faux > 0, 'pièces jouables', faux);
  const sol = M.mat1[0][1].split(' ')[1]; await jouer(sol); await dodo(150); bon(/c.est ça/.test(await dit('#panneau h2')), 'mat trouvé', await dit('#panneau')); await photo('35-mat1-ok');
  await clic('[data-lecon=suivante]'); await pret(); await dodo(200);
  const s2 = M.mat1[1][1].split(' ')[1], autre = await js(`(()=>{for(const p of window.__e.table.pieces){const c='abcdefgh'[p.s&7]+((p.s>>3)+1);const m=window.__e.table.coupsDe(c).find(x=>x.lan!=='${s2}'&&!x.san.endsWith('#')&&!x.promotion);if(m)return m.lan}})()`);
  await jouer(autre); bon(/pas le bon coup/.test(await dit('#panneau')), 'faux coup refusé', autre, await dit('#panneau .bloc')); await dodo(900);
  await clic('[data-lecon=indice]'); await dodo(60); console.log('    ', await dit('#panneau .bloc')); await jouer(s2); await dodo(100); bon(/reverras/.test(await dit('#panneau')), 'pas compté avec faute');
  await clic('[data-a=remonter]'); await dodo(80); bon(/1 sur 40/.test(await dit('[data-ecole="theme:mat1"]')), await dit('[data-ecole="theme:mat1"]'));
  await clic('[data-ecole="theme:fourchette"]'); await pret(); await dodo(250);
  for (const u of M.fourchette[0][1].split(' ').filter((_, i) => i % 2)) { await pret(); await dodo(250); await jouer(u); await dodo(100); }
  bon(/c.est ça/.test(await dit('#panneau h2')), 'fourchette', await dit('#panneau')); await clic('[data-a=remonter]'); await clic('#cours-retour'); await dodo(80);

  // Ouverture : lire, puis rejouer avec une faute, puis sans
  await clic('[data-ecole=ouvertures]'); await dodo(80); await photo('36-ouvertures', true); await clic('#cours-liste [data-ecole="ouverture:dame-h5"]'); await dodo(80); await photo('37-ouverture');
  await clic('[data-ecole="ligne:dame-h5:0"]'); await dodo(80); for (let i = 0; i < 4; i++) { await clic('#nav [data-a=apres]'); await dodo(60); } await dodo(250); await photo('38-lire'); console.log('    ', (await dit('#panneau')).slice(0, 260));
  const L = await js("(()=>{return [...document.querySelectorAll('.fil button')].map(b=>b.textContent)})()"); console.log('     ligne', L.join(' '));
  for (const faute of [true, false]) {
    await clic(faute ? '#nav [data-a=moment]' : '[data-lecon=rejouer]');
    const coups = ['e7e5', 'b8c6', 'g7g6', 'g8f6', 'f8g7', 'd7d6', 'e8g8'];
    for (const [k, u] of coups.entries()) { await pret(); await dodo(250); if (faute && k === 1) { await jouer('g7g6'); console.log('    ', await dit('#panneau p')); await photo('39-rejouer'); await dodo(900); } await jouer(u); await dodo(80); }
    await dodo(900); bon(faute ? /1 coup à revoir/.test(await dit('#panneau h2')) : /Ligne sue/.test(await dit('#panneau h2')), await dit('#panneau h2'));
  }
  await clic('[data-a=remonter]'); await dodo(80); bon(/sue/.test(await dit('[data-ecole="ligne:dame-h5:0"]')), await dit('[data-ecole="ligne:dame-h5:0"]')); await clic('#cours-retour'); await clic('#cours-retour'); await dodo(80);

  // Finales : mat en suivant les indices, puis pat volontaire
  await clic('[data-ecole=finales]'); await dodo(80); await clic('#cours-liste [data-ecole="finale:tour"]'); await dodo(100); await photo('40-finale-page'); await clic('[data-ecole="position:tour:2"]'); await pret();
  for (let n = 0; n < 12 && !/Mat en/.test(await dit('#panneau h2')); n++) {
    await attendre("window.__e.Ecole.fen()", 20000); await clic('[data-lecon=indice]'); await attendre("document.querySelector('.fl.mieux')", 25000);
    const u = await js(`(()=>{const l=document.querySelector('.fl.mieux polygon').points[0],t=document.querySelector('.fl.mieux line'),f=(x,y)=>'abcdefgh'[Math.floor(x)]+(8-Math.floor(y));return f(+t.getAttribute('x1'),+t.getAttribute('y1'))+f(l.x,l.y)})()`);
    await jouer(u); await dodo(350);
  }
  bon(/Mat en/.test(await dit('#panneau h2')), 'finale', await dit('#panneau h2'), await dit('#panneau p')); await photo('41-finale-mat');
  await clic('[data-a=remonter]'); await clic('#cours-retour'); await dodo(80); await clic('#cours-liste [data-ecole="finale:tour"]'); await clic('[data-ecole="position:tour:2"]'); await pret();
  await jouer('h7b7'); await dodo(200); console.log('     Tb7+ :', await dit('#panneau h2'), '|', await dit('#panneau p'));
  await attendre("/Partie nulle|Coup 2/.test(document.querySelector('#panneau h2').innerText)", 20000); await attendre("/Partie nulle/.test(document.querySelector('#panneau h2').innerText)||window.__e.Ecole.fen()", 20000); console.log('     après :', await dit('#panneau h2'), '|', await dit('#panneau p'));
  if (/Ra8/.test(await dit('#panneau p'))) { await jouer('c6b6'); await dodo(150); bon((await dit('#panneau h2')) === 'Pat', 'pat reconnu', await dit('#panneau p')); await photo('45-pat'); }
  await clic('[data-lecon=reprendre]'); await dodo(80); bon(/repris/.test(await dit('#panneau')), 'coup repris', await dit('#panneau h2'));
  await clic('[data-a=remonter]'); await clic('#cours-retour'); await clic('#cours-retour'); await dodo(80);

  // Partie célèbre : ouverte d'un coup, puis retour à la liste
  await clic('[data-ecole=celebres]'); await dodo(80); await photo('42-celebres', true); const t = Date.now(); await clic('[data-ecole="celebre:siecle"]'); await attendre("document.querySelector('.scores')"); bon(true, 'partie célèbre ouverte en', Date.now() - t, 'ms :', (await dit('#panneau')).slice(0, 200)); await dodo(300); await photo('43-siecle');
  await clic('#nav [data-a=moment]'); await dodo(300); await photo('44-siecle-coup'); await clic('[data-a=remonter]'); await dodo(80); bon((await js('document.body.dataset.vue')) === 'cours', 'retour à la liste'); await clic('#cours-retour');
  bon((await js('document.body.dataset.vue')) === 'accueil' && !(await js("document.querySelector('#parties h2')")), 'parties célèbres non enregistrées parmi les tiennes');
  bon(!(await js('document.documentElement.scrollWidth > innerWidth')), 'pas de débordement');
};
