// Fichier de plusieurs parties, profil, sauvegarde et restauration.
import { readFileSync } from 'node:fs';
export default async ({ js, photo, clic, attendre, dodo }) => {
  await js("localStorage.setItem('analyse-echecs:reglages', JSON.stringify({pseudo:'Hikaru',profondeur:8}))"); await js('location.reload()'); await dodo(1500);
  await attendre("document.querySelector('#mini .piece')");
  await js(`document.querySelector('#pgn').value=${JSON.stringify(readFileSync(process.env.MOIS, 'utf8'))}`); await js("document.querySelector('#import').requestSubmit()"); await dodo(500);
  console.log('parties listées :', await js("document.querySelectorAll('#choix li').length"), '| compte :', await js("document.querySelector('#intro').textContent")); await photo('20-choix');
  await js("document.querySelector('[data-serie=\"5\"]').click()"); await dodo(2500); await photo('20b-serie');
  await attendre("document.querySelectorAll('.oter').length === 5", 80000); await dodo(200); await photo('22-profil');
  console.log('déjà analysées :', await js("[...document.querySelectorAll('#choix small.d')].filter(x=>x.textContent==='déjà analysée').length"));
  // sauvegarde copiée, tout effacé, puis restaurée par le champ PGN
  const garde = await js("window.__e.Mem.sauvegarde()"); console.log('sauvegarde :', (garde.length / 1024).toFixed(0), 'Ko');
  await js('localStorage.clear()'); await js('location.reload()'); await dodo(1500); await attendre("document.querySelector('#mini .piece')");
  console.log('après effacement :', await js("document.querySelectorAll('.oter').length"));
  await js(`document.querySelector('#pgn').value=${JSON.stringify(garde)}`); await js("document.querySelector('#import').requestSubmit()"); await dodo(300);
  console.log('après restauration :', await js("document.querySelectorAll('.oter').length"), '|', await js("document.querySelector('#erreur').textContent"));
  console.log('exercices :', await js("document.querySelector('#faiblesses [data-a=exos]')?.textContent"), '| légende :', await js("document.querySelector('#legende').textContent"));
  await photo('21-profil', true);
  console.log('débordement :', await js('document.documentElement.scrollWidth > innerWidth'));
  // suppression en deux touches
  await js("document.querySelector('.oter').click();document.querySelector('.oter').click()"); await dodo(100); console.log('après suppression :', await js("document.querySelectorAll('.oter').length"));
};
