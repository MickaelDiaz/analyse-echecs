export default async ({ js, photo, clic, attendre, dodo }) => {
  await attendre("document.querySelector('#mini .piece')"); await dodo(500);
  await photo('01-accueil');
  await photo('02-accueil-entier', true);
  await clic('#vitrine');
  await dodo(1500); await photo('03-analyse-en-cours');
  const t = Date.now();
  await attendre("window.__e.E.p?.fini"); console.log('exemple analysé en', ((Date.now() - t) / 1000).toFixed(1), 's');
  await dodo(300); await photo('04-bilan'); await photo('05-bilan-entier', true);
  await clic('.onglets [data-o=coup]'); await js("scrollTo(0,0)");
  await clic('#nav [data-a=moment]'); await dodo(300); await photo('06-moment');
  await js("document.querySelector('[data-o=feuille]').click()"); await dodo(200); await photo('07-feuille', true);
  console.log('largeur débordée ?', await js('document.documentElement.scrollWidth > innerWidth'));
};
