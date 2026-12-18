/*
 * Tests du lot 8, version 0.8.2 : scores et noms des candidats dans leurs
 * propres cadres sur l'incrustation, réglables comme le bandeau (style
 * aucun, couleur ou image ; position X et Y), déplacement d'un candidat ou
 * des deux ensemble, grille, carton de référence, touche N (décision du
 * 14 décembre 2026).
 */
if (typeof require === 'function') require('../charger-noyau.js');

(function () {
  'use strict';
  const { groupe, test, egal, vrai, faux } = globalThis.Tests;
  const P = globalThis.Paroles;
  const H = P.habillage;

  const PNG = 'data:image/png;base64,iVBORw0KGgo=';
  const image = { empreinte: H.empreinte(PNG), nom: 'cadre.png', octets: 8, largeur: 360, hauteur: 150 };

  groupe('Lot 8 (0.8.2) : cadres des scores et des noms', () => {
    test('par défaut : deux cadres de score et deux cartouches de nom, candidat 1 à gauche, candidat 2 à droite', () => {
      const h = H.creer();
      egal(Object.keys(h), ['bandeau', 'scores', 'noms', 'themes', 'chansons', 'encart', 'grille', 'reference', 'polices']);
      egal(h.scores.positions.length, 2);
      vrai(h.scores.positions[0].x < h.scores.positions[1].x);
      vrai(h.noms.positions[0].x < h.noms.positions[1].x);
      egal([h.scores.style, h.noms.style], ['couleur', 'couleur']);
      egal(h.scores.positions[1].x + h.scores.largeur, 1920 - 90, 'même marge à droite qu\'à gauche');
    });

    test('anciennes préférences (0.8.1) : bandeau avec image → style image, sans image → couleur unie', () => {
      egal(H.normaliserCadre({ image }).style, 'image');
      egal(H.normaliserCadre({}).style, 'couleur');
      egal(H.normaliserCadre({ image, style: 'aucun' }).style, 'aucun');
      egal(H.normaliser({ bandeau: { gauche: 120 } }).scores, H.creerElement('scores'));
    });

    test('réglages abîmés ramenés dans leurs bornes ; éléments gardés dans l\'image', () => {
      const e = H.normaliserElement('scores', { style: 'video', largeur: 5000, hauteur: 10, tailleTexte: 900, couleurTexte: 'blanc', positions: [{ x: 1900, y: -5 }, 'x'] });
      egal([e.style, e.largeur, e.hauteur, e.tailleTexte, e.couleurTexte], ['couleur', 1920, 30, 300, '#ffffff']);
      egal(e.positions[0], { x: 0, y: 0 }, 'cadre de 1920 px de large : x = 0');
      egal(e.positions[1], { x: 0, y: 60 }, 'position abîmée : valeur par défaut, ramenée dans l\'image');
      const n = H.normaliserElement('noms', { largeur: 400, positions: [{ x: 1800, y: 1070 }] });
      egal(n.positions[0], { x: 1520, y: 1016 });
      egal(H.normaliserElement('scores', { largeur: 1920 }).positions[1].x, 0, 'position par défaut ramenée elle aussi dans l\'image');
    });

    test('grille et carton de référence', () => {
      egal(H.normaliserGrille({ visible: true, pas: 33 }), { visible: true, pas: 40, aimanter: true });
      egal(H.normaliserGrille({ pas: 20, aimanter: false }), { visible: false, pas: 20, aimanter: false });
      egal(H.normaliserReference({ image, opacite: 3 }).opacite, 10);
      egal(H.normaliserReference({ image: { empreinte: 'faux' } }).image, null);
    });

    test('aimanter : la valeur va sur la ligne de grille la plus proche', () => {
      egal([H.aimanter(119, 40), H.aimanter(101, 40), H.aimanter(13, 10), H.aimanter(57, 0)], [120, 120, 10, 57]);
    });
  });

  groupe('Lot 8 (0.8.2) : position X et Y, un candidat ou les deux', () => {
    test('bandeau : X = bord gauche, Y = haut du bandeau pour 1 ligne', () => {
      const h = H.creer();
      egal(H.positionDe(h, { element: 'bandeau' }), { x: 90, y: 1080 - 70 - 140 });
      H.placer(h, { element: 'bandeau' }, 100, 800);
      egal([h.bandeau.gauche, h.bandeau.bas], [100, 140]);
      H.placer(h, { element: 'bandeau' }, 5000, -50);
      egal([h.bandeau.gauche, h.bandeau.bas], [1920 - 1740, 1080 - 140], 'gardé dans l\'image');
    });

    test('un seul candidat : l\'autre ne bouge pas', () => {
      const h = H.creer();
      const avant = JSON.stringify(h.scores.positions[1]);
      H.placer(h, { element: 'scores', candidat: 0 }, 300, 400);
      egal(h.scores.positions[0], { x: 300, y: 400 });
      egal(JSON.stringify(h.scores.positions[1]), avant);
      H.deplacer(h, { element: 'scores', candidat: 1 }, -10, 5);
      egal(h.scores.positions[1], { x: 1620, y: 65 });
    });

    test('les deux ensemble : même déplacement, l\'écart ne change pas', () => {
      const h = H.creer();
      const ecart = h.noms.positions[1].x - h.noms.positions[0].x;
      H.deplacer(h, { element: 'noms', candidat: 'deux' }, 0, 100);
      egal([h.noms.positions[0].y, h.noms.positions[1].y], [296, 296]);
      H.placer(h, { element: 'noms', candidat: 'deux', ref: 1 }, 1400, 296);
      egal(h.noms.positions[1].x, 1400);
      egal(h.noms.positions[1].x - h.noms.positions[0].x, ecart);
    });

    test('les deux ensemble au bord de l\'image : ils s\'arrêtent ensemble', () => {
      const h = H.creer();
      const ecart = h.scores.positions[1].x - h.scores.positions[0].x;
      H.deplacer(h, { element: 'scores', candidat: 'deux' }, 500, -500);
      egal(h.scores.positions[1].x, 1920 - 200, 'le candidat 2 touche le bord droit');
      egal(h.scores.positions[1].x - h.scores.positions[0].x, ecart);
      egal([h.scores.positions[0].y, h.scores.positions[1].y], [0, 0]);
    });
  });

  groupe('Lot 8 (0.8.2) : couches d\'un cadre de score ou de nom', () => {
    test('position, taille et texte du candidat', () => {
      const e = H.creerElement('scores');
      const st = H.stylesElement(e, null, 1);
      egal([st.cadre.left, st.cadre.top, st.cadre.width, st.cadre.height], ['1630px', '60px', '200px', '120px']);
      egal([st.texte.color, st.texte.fontSize, st.texte.left, st.texte.right], ['#ffffff', '72px', '12px', '12px']);
    });

    test('style « couleur » : fond et filet ; « aucun » : texte seul, sans fond ni contour', () => {
      const e = H.normaliserElement('noms', { couleurFond: '#f2c230', bord: 'filet-halo' });
      const couleur = H.stylesElement(e, null, 0);
      egal([couleur.cadre.background, couleur.bord.display, couleur.cadre.boxShadow !== 'none'], ['#f2c230', 'block', true]);
      const rien = H.stylesElement(Object.assign({}, e, { style: 'aucun' }), null, 0);
      egal([rien.cadre.background, rien.bord.display, rien.cadre.boxShadow, rien.image.display], ['transparent', 'none', 'none', 'none']);
    });

    test('style « image », coins préservés : un cadre bas réduit ses coins au lieu de les rogner', () => {
      const e = H.normaliserElement('noms', { style: 'image', image, ajustement: 'bords', coins: 50, hauteur: 64 });
      const st = H.stylesElement(e, 'blob:x', 0);
      egal([st.cadre.background, st.image.display], ['transparent', 'block']);
      egal(st.image.borderImage, 'url("blob:x") 50 fill / 32px / 0 stretch');
    });
  });

  groupe('Lot 8 (0.8.2) : touche « Afficher les noms »', () => {
    test('N par défaut, à côté de S (scores)', () => {
      const t = P.tableRaccourcis.creer();
      egal([t.scores, t.noms], [['S'], ['N']]);
      egal(P.tableRaccourcis.actionDe(t, 'N'), 'noms');
    });

    test('ancienne table de raccourcis (sans « noms ») : N ajouté, sauf si N sert déjà', () => {
      egal(P.tableRaccourcis.normaliser({ scores: ['S'] }).noms, ['N']);
      egal(P.tableRaccourcis.normaliser({ reveler: ['N'] }).noms, [], 'N reste à « Révéler »');
    });
  });
})();
