// Compte par défaut, analyse automatique, réglages. chess.com est imité : la page ne reçoit que ce que contient MOIS.
import { readFileSync } from 'node:fs';
export default async ({ js, photo, clic, attendre, dodo, cdp }) => {
  const bon = (ok, ...m) => console.log(ok ? 'ok  ' : 'KO  ', ...m);
  const jeux = readFileSync(process.env.MOIS, 'utf8').split(/\n\n(?=\[Event )/).filter((x) => x.trim()).slice(0, 8);
  const lui = process.env.PSEUDO, defaut = await js('window.__e.Mem.DEFAUT');
  const faux = `const J=${JSON.stringify(jeux)},LUI=${JSON.stringify(lui)};window.demandes=[];window.panne=sessionStorage.panne==='1';
    window.fetch=async(u)=>{u=String(u);if(!u.includes('api.chess.com'))throw new Error('hors test');window.demandes.push(u);if(window.panne)throw new TypeError('réseau');
    const nom=u.split('/player/')[1].split('/')[0],rep=(x,s=200)=>new Response(JSON.stringify(x),{status:s});if(nom==='inconnu')return rep({},404);
    if(u.endsWith('archives'))return rep({archives:['https://api.chess.com/pub/player/'+nom+'/games/2026/12']});
    return rep({games:J.map((p)=>({rules:'chess',pgn:nom===LUI.toLowerCase()?p:p.replaceAll('"'+LUI+'"','"'+${JSON.stringify(defaut)}+'"')}))})};
    Object.defineProperty(navigator,'onLine',{get:()=>true});`;
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: faux });
  const dit = (s) => js(`document.querySelector(${JSON.stringify(s)})?.innerText?.replace(/\\s+/g,' ') ?? null`), oter = () => js("document.querySelectorAll('.oter').length");
  const ouvrir = async () => { await js('location.reload()'); await dodo(1500); await attendre("document.querySelector('#mini .piece')"); };
  await js("localStorage.clear();localStorage.setItem('analyse-echecs:reglages', JSON.stringify({profondeur:6}))"); await ouvrir();

  bon((await dit('#intro')).includes(defaut), 'compte par défaut', await dit('#intro'));
  bon(await js("document.querySelector('#reglages').hidden && !document.querySelector('#pseudo').offsetParent"), 'pseudo visible seulement dans Réglages');
  await attendre("document.querySelector('#serie .barre')", 10000); bon(true, 'analyse lancée seule', await dit('#serie p')); bon((await js('scrollY')) === 0, "l'écran n'a pas bougé"); await photo('50-auto', true);
  bon((await js('window.__e.calculs()')) === 1, 'écran gardé allumé pendant le calcul');
  await attendre("document.querySelectorAll('.oter').length === 5", 60000); await dodo(300);
  bon(/^3 parties à analyser/.test(await dit('#choix')), 'reste', (await dit('#choix')).slice(0, 130)); bon(/profil sur 5/.test(await dit('#faiblesses h2')), await dit('#faiblesses h2')); await photo('51-apres', true);

  // Arrêt : l'écran est rendu
  await ouvrir(); await attendre("document.querySelector('[data-a=stop-serie]')", 10000); await clic('[data-a=stop-serie]'); await dodo(300);
  bon((await js('window.__e.calculs()')) === 0, 'arrêt : écran rendu', (await dit('#choix h2')));
  await clic('[data-serie="5"]'); await attendre("document.querySelectorAll('.oter').length === 8", 60000); await dodo(300); bon(await js("document.querySelector('#choix').hidden"), 'plus rien à analyser');
  await ouvrir(); await dodo(500); bon(/À jour/.test(await dit('#retour-chesscom')), await dit('#retour-chesscom'));

  // Changer de compte
  await clic('[data-a=reglages]'); await photo('52-reglages'); await js(`document.querySelector('#pseudo').value='inconnu'`); await clic('#chesscom [type=submit]'); await dodo(300);
  bon(/ne connaît pas/.test(await dit('#retour-chesscom')), await dit('#retour-chesscom')); bon((await oter()) === 0, "les parties de l'autre compte ne se mélangent pas");
  await js(`document.querySelector('#pseudo').value=${JSON.stringify(defaut)}`); await clic('#chesscom [type=submit]'); await dodo(300); bon((await oter()) === 8, 'retour au premier compte', await dit('#faiblesses h2'));

  // Sans réseau : ouverture muette, erreur seulement si on demande
  await js("sessionStorage.panne='1'"); await ouvrir(); await dodo(300); bon((await dit('#retour-chesscom')) === '' && (await oter()) === 8, 'ouverture sans réseau, aucun message');
  await clic('[data-a=chercher]'); await dodo(300); bon(/ne répond pas/.test(await dit('#retour-chesscom')), await dit('#retour-chesscom'));
  bon(!(await js('document.documentElement.scrollWidth > innerWidth')), 'pas de débordement');
};
