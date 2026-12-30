// Programme du jour : cases, changement de jour et de semaine, liens, objectifs mesurés, fin. La date est imposée.
export default async ({ js, photo, clic, attendre, dodo, cdp }) => {
  const bon = (ok, ...m) => console.log(ok ? 'ok  ' : 'KO  ', ...m), dit = (s) => js(`document.querySelector(${JSON.stringify(s)})?.innerText?.replace(/\\s+/g,' ') ?? null`);
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{const D=Date,j=()=>localStorage.getItem('jour-test');window.Date=class extends D{constructor(...a){if(a.length||!j())super(...a);else super(j()+'T18:00:00')}static now(){return j()?new D(j()+'T18:00:00').getTime():D.now()}};})()` });
  const le = async (jour) => { await js(`localStorage.setItem('jour-test','${jour}')`); await js('location.reload()'); await dodo(1200); await attendre("document.querySelector('.taches')||document.querySelector('[data-a=reprendre]')"); };
  const noms = () => js("[...document.querySelectorAll('.taches b')].map(x=>x.textContent).join(' | ')"), coches = () => js("document.querySelectorAll('.taches input:checked').length"), texte = () => dit('#programme p');
  const semer = (l) => js(`(()=>{for(const [id,date,gaffe,n,mats,max,res] of ${JSON.stringify(l)})localStorage.setItem('analyse-echecs:p:'+id,JSON.stringify({id,date,vue:1,cote:null,compte:window.__e.Mem.reglages.pseudo,blancs:'a',noirs:'b',pgn:'1. e4 e5',lignes:[],resume:{v:2,c:'w',n,classes:{gaffe},mats,cadeaux:[0,0],max,min:40,res,prec:60,precAdv:60,phases:{},erreurs:[],roque:null,ouv:null,echanges:0}}))})()`);
  await js('localStorage.clear()');

  await le('2026-12-30'); bon(/Semaine 1 sur 4, à partir du 31 décembre\. Environ/.test(await texte()), 'veille', await texte());
  await le('2026-12-31'); bon(/^Semaine 1 sur 4\. Environ/.test(await texte()), await texte()); console.log('    ', await noms());
  const n = await js("document.querySelectorAll('.taches li').length"); bon(n === 5, 'cinq tâches');
  bon(await js("[...document.querySelectorAll('.taches a')].every(a=>a.href.startsWith('https://www.chess.com/')&&a.target==='_blank'&&a.rel==='noopener')"), 'liens', await js("[...document.querySelectorAll('.taches a')].map(a=>a.href).join(' ')"));
  bon(!(await js("document.querySelector('.taches [data-a=exos]')")), "pas de bouton « Mes erreurs » tant qu'il n'y en a pas");
  bon(await js("[...document.querySelectorAll('.taches label,.taches button,.taches a')].every(x=>x.getBoundingClientRect().height>=44)"), 'cibles de 44 px');
  await js("document.querySelector('#programme').scrollIntoView()"); await photo('60-programme');
  await clic('[data-tache=puzzles]'); await clic('.taches li:nth-child(2) label'); bon((await coches()) === 2, 'deux cochées, dont une par le texte'); await clic('[data-tache=puzzles]'); bon((await coches()) === 1, 'une décochée');
  await le('2026-12-31'); bon((await coches()) === 1, 'gardée après réouverture');
  for (const t of ['puzzles', 'ouverture', 'partie', 'erreurs']) await clic(`[data-tache=${t}]`);
  bon(/Journée faite.*1 jour complet\./.test(await texte()), await texte()); await photo('61-fait');
  await le('2027-01-01'); bon((await coches()) === 0 && /1 jour complet\./.test(await texte()), 'lendemain : cases vides, jour compté', await texte());

  // Page restée ouverte pendant la nuit
  await clic('[data-tache=puzzles]'); await js("localStorage.setItem('jour-test','2027-01-02');document.dispatchEvent(new Event('visibilitychange'))"); await dodo(80); bon((await coches()) === 0, 'jour suivant sans recharger');

  // Boutons de la page : la leçon s'ouvre et on revient
  for (const s of ['.taches li:nth-child(2) button', '.taches li:nth-child(3) button']) { await clic(s); await dodo(150); console.log('     ouvre', await dit('#cours h1')); await js('document.querySelector("#cours-retour").click()'); await dodo(80); await js('document.body.dataset.vue')!=='accueil' && await js('document.querySelector("#cours-retour").click()'); await dodo(80); }
  bon((await js('document.body.dataset.vue')) === 'accueil', "retour à l'accueil");
  for (const [d, w] of [['2027-01-06', 1], ['2027-01-07', 2], ['2027-01-14', 3], ['2027-01-21', 4], ['2027-01-27', 4]]) { await le(d); bon((await texte()).startsWith(`Semaine ${w} sur 4`), d, await noms());
    for (const c of await js("[...document.querySelectorAll('.taches [data-ecole]')].map(b=>b.dataset.ecole)")) { await js(`document.querySelector('.taches [data-ecole="${c}"]').click()`); await dodo(60); bon((await js('document.body.dataset.vue')) === 'cours' && !!(await dit('#cours h1')), '   ', c, '=>', await dit('#cours h1')); await js('window.__e.Ecole.ouvrir("accueil")'); await dodo(60); } }

  // Objectifs : 2 parties avant, 1 depuis
  await semer([['a1', '2026-12-28', 3, 30, [2, 1], 95, 1], ['a2', '2026-12-29', 1, 50, [1, 0], 90, 0], ['b1', '2027-01-03', 1, 40, [1, 1], 99, 1]]); await le('2027-01-05'); await clic('#programme details:last-of-type summary'); await dodo(80);
  const o = await dit('.objectifs'); bon(/Avant : 5,0\. Depuis le 31 décembre : 2,5\./.test(o) && /Avant : 1 sur 3\. Depuis le 31 décembre : 1 sur 1\./.test(o) && /Avant : 1 sur 2\. Depuis le 31 décembre : 1 sur 1\./.test(o), o); bon(/Sur 1 partie seulement/.test(await dit('#programme')), 'mise en garde'); await photo('62-objectifs');
  await le('2027-01-28'); bon(/Programme terminé/.test(await dit('#programme')), 'fin'); await photo('63-fin'); await clic('[data-a=reprendre]'); bon(/^Semaine 1 sur 4\. Environ/.test(await texte()), 'recommencé', await texte());
  bon(!(await js('document.documentElement.scrollWidth > innerWidth')), 'pas de débordement');
};
