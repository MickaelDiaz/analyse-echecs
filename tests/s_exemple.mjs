export default async ({ js, photo, clic, attendre, dodo }) => {
  await attendre("document.querySelector('#mini .piece')"); await dodo(500);
  await photo('01-accueil');
  await photo('02-accueil-entier', true);
  await js("document.querySelector('#pgn').value='1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0';document.querySelector('#import').requestSubmit()"); // le moteur calcule vraiment
  await dodo(1500); await photo('03-analyse-en-cours');
  const t = Date.now();
  await attendre("window.__e.E.p?.fini"); console.log('partie collée analysée en', ((Date.now() - t) / 1000).toFixed(1), 's');
  await dodo(300); await photo('04-bilan'); await photo('05-bilan-entier', true);
  await clic('.onglets [data-o=coup]'); await js("scrollTo(0,0)");
  await clic('#nav [data-a=moment]'); await dodo(300); await photo('06-moment');
  await js("document.querySelector('[data-o=feuille]').click()"); await dodo(200); await photo('07-feuille', true);
  console.log('largeur débordée ?', await js('document.documentElement.scrollWidth > innerWidth'));
};
