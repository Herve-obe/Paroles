/*
 * Tests du lot 8, version 0.8.4 : choix du thème et de la chanson à
 * l'écran (décision du 14 décembre 2026, validée le 16 décembre) : 3 thèmes
 * et 2 chansons par thème préparés en régie ; thèmes affichés un par un ;
 * thème désigné en surbrillance ; validation ; 2 cartouches de chanson
 * (titre, « Artiste - année ») ; la chanson choisie est chargée. Année des
 * chansons (clé « annee » du .txt). Cartouches des thèmes et des chansons
 * réglables dans l'onglet « Habillage ».
 */
if (typeof require === 'function') require('../charger-noyau.js');

(function () {
  'use strict';
  const { groupe, test, egal, vrai, faux } = globalThis.Tests;
  const P = globalThis.Paroles;
  const C = P.choixTheme;
  const H = P.habillage;

  /** Conduite : 5 thèmes ; « Jazz » n'a qu'une chanson. */
  function conduite() {
    const em = P.emission.creer();
    [['Années 80', 'A1', 'Chanteur A', '1984'], ['Années 80', 'A2', 'Chanteuse B', '1986'], ['Années 80', 'A3', '', ''],
      ['Disney', 'D1', 'Studio', '1994'], ['Disney', 'D2', 'Studio', ''],
      ['Variété', 'V1', 'Groupe C', '2001'], ['Variété', 'V2', 'Groupe D', '1999'],
      ['Rock', 'R1', 'Groupe E', '1970'], ['Rock', 'R2', 'Groupe F', '1975'],
      ['Jazz', 'J1', 'Trio G', '1960']].forEach(([theme, titre, artiste, annee]) => {
      P.emission.ajouterChanson(em, P.chanson.creer({ id: titre, titre, artiste, annee, theme, lignes: [] }));
    });
    return em;
  }

  groupe('Lot 8 (0.8.4) : année des chansons', () => {
    test('champ « annee » : texte nettoyé, vide par défaut', () => {
      egal(P.chanson.creer({}).annee, '');
      egal(P.chanson.creer({ annee: '  1985 ' }).annee, '1985');
    });

    test('fichier .txt : « # annee: » lu (avec ou sans accent) et écrit après l\'artiste', () => {
      const lu = P.formatTxt.lire('# titre: Essai\n# artiste: Quelqu\'un\n# année: 1985\nUne [ligne]\n');
      vrai(lu.ok, JSON.stringify(lu.erreurs));
      egal(lu.chanson.annee, '1985');
      faux(lu.avertissements.some((x) => /inconnue/.test(x.message)), 'clé « année » reconnue');
      const texte = P.formatTxt.ecrire(lu.chanson);
      vrai(/# artiste: Quelqu'un\r\n# annee: 1985\r\n/.test(texte), texte);
      egal(P.formatTxt.ecrire(P.chanson.creer({ titre: 'Sans année', lignes: [] })).indexOf('annee'), -1);
    });
  });

  groupe('Lot 8 (0.8.4) : préparation du choix du thème', () => {
    test('proposition par défaut : les 4 premiers thèmes qui ont au moins 2 chansons, leurs 2 premières chansons, 20 à 50 points', () => {
      egal(C.proposer(conduite()), [
        { theme: 'Années 80', points: 20, chansons: ['A1', 'A2'] },
        { theme: 'Disney', points: 30, chansons: ['D1', 'D2'] },
        { theme: 'Rock', points: 40, chansons: ['R1', 'R2'] },
        { theme: 'Variété', points: 50, chansons: ['V1', 'V2'] }
      ]);
    });

    test('thèmes disponibles : ceux de la conduite, avec leurs chansons dans l\'ordre de la conduite', () => {
      const t = C.themesDisponibles(conduite());
      egal(t.map((x) => x.nom), ['Années 80', 'Disney', 'Jazz', 'Rock', 'Variété']);
      egal(t[0].chansons, ['A1', 'A2', 'A3']);
    });

    test('vérification : 4 thèmes différents, 2 chansons différentes et connues par thème', () => {
      const em = conduite();
      vrai(C.verifier(C.proposer(em), em).ok);
      const erreurs = (prep) => C.verifier(prep, em).erreurs.join(' | ');
      const p = () => C.proposer(em);
      let x = p(); x.pop();
      vrai(/4 thèmes/.test(erreurs(x)), erreurs(x));
      x = p(); x[2].theme = 'Disney';
      vrai(/« Disney » est choisi deux fois/.test(erreurs(x)), erreurs(x));
      x = p(); x[1].theme = '  ';
      vrai(/Thème 2 : choisissez un thème/.test(erreurs(x)), erreurs(x));
      x = p(); x[0].chansons = ['A1', 'A1'];
      vrai(/Thème 1 : choisissez 2 chansons différentes/.test(erreurs(x)), erreurs(x));
      x = p(); x[2].chansons = ['V1', 'inconnue'];
      vrai(/Thème 3 : une chanson n'est plus dans la conduite/.test(erreurs(x)), erreurs(x));
      x = p(); x[1].chansons = ['D1'];
      vrai(/Thème 2 : choisissez 2 chansons différentes/.test(erreurs(x)), erreurs(x));
    });
  });

  groupe('Lot 8 (0.8.4) : étapes du choix à l\'écran', () => {
    const depart = () => C.creer(C.proposer(conduite()));

    test('préparé : rien à l\'écran ; « Envoyer à l\'écran » montre les 4 thèmes', () => {
      const em = conduite();
      const e = depart();
      egal(e.etape, 'pret');
      egal(C.pourEcran(e, em), null);
      const t = C.appliquer(e, { type: 'envoyer' });
      egal(t.etape, 'themes');
      egal(C.pourEcran(t, em), { etape: 'themes', themes: ['Années 80', 'Disney', 'Rock', 'Variété'], joues: [], designe: null, chansons: [], chanson: null });
    });

    test('désigner un thème (on peut changer d\'avis), puis le valider : les 2 cartouches de chanson arrivent', () => {
      const em = conduite();
      let e = C.appliquer(depart(), { type: 'envoyer' });
      faux(C.possible(e, { type: 'valider' }), 'aucun thème désigné');
      e = C.appliquer(e, { type: 'designer', theme: 0 });
      e = C.appliquer(e, { type: 'designer', theme: 1 });
      egal([e.etape, e.designe], ['designe', 1]);
      e = C.appliquer(e, { type: 'valider' });
      egal(e.etape, 'valide');
      egal(C.pourEcran(e, em).chansons, [
        { titre: 'D1', artiste: 'Studio', annee: '1994' },
        { titre: 'D2', artiste: 'Studio', annee: '' }
      ]);
      faux(C.possible(e, { type: 'designer', theme: 2 }), 'le thème est validé');
    });

    test('choisir la chanson : rend son identifiant pour la charger ; on peut changer de chanson', () => {
      let e = C.appliquer(C.appliquer(C.appliquer(depart(), { type: 'envoyer' }), { type: 'designer', theme: 2 }), { type: 'valider' });
      e = C.appliquer(e, { type: 'choisir', chanson: 1 });
      egal([e.etape, e.chanson, C.chansonChoisie(e)], ['chanson', 1, 'R2']);
      e = C.appliquer(e, { type: 'choisir', chanson: 0 });
      egal(C.chansonChoisie(e), 'R1');
      egal(C.chansonChoisie(depart()), null);
    });

    test('« Étape précédente » : chanson → thème validé → thème désigné → 4 thèmes', () => {
      let e = C.appliquer(C.appliquer(C.appliquer(depart(), { type: 'envoyer' }), { type: 'designer', theme: 0 }), { type: 'valider' });
      e = C.appliquer(e, { type: 'choisir', chanson: 0 });
      const etapes = [];
      while (C.possible(e, { type: 'retour' })) { e = C.appliquer(e, { type: 'retour' }); etapes.push(e.etape); }
      egal(etapes, ['valide', 'designe', 'themes']);
      egal([e.designe, e.chanson], [null, null]);
    });

    test('« Retirer de l\'écran » à toute étape ; renvoyer repart des 4 thèmes', () => {
      let e = C.appliquer(C.appliquer(depart(), { type: 'envoyer' }), { type: 'designer', theme: 0 });
      e = C.appliquer(e, { type: 'retirer' });
      egal([e.etape, e.designe], ['pret', null]);
      egal(C.appliquer(e, { type: 'envoyer' }).etape, 'themes');
      vrai(C.appliquer(e, { type: 'retirer' }) === e, 'déjà retiré : rien ne change');
    });

    test('touches 1 à 4 : désignent un thème, puis (thème validé) choisissent une chanson', () => {
      let e = C.appliquer(depart(), { type: 'envoyer' });
      egal(C.actionDuNumero(e, 4), { type: 'designer', theme: 3 });
      egal(C.actionDuNumero(e, 5), null, 'il n\'y a que 4 thèmes');
      e = C.appliquer(C.appliquer(e, { type: 'designer', theme: 2 }), { type: 'valider' });
      egal(C.actionDuNumero(e, 2), { type: 'choisir', chanson: 1 });
      egal(C.actionDuNumero(e, 3), null, 'il n\'y a que 2 chansons');
      egal(C.actionDuNumero(depart(), 1), null, 'rien à l\'écran');
    });

    test('action impossible : l\'état ne change pas', () => {
      const e = depart();
      vrai(C.appliquer(e, { type: 'valider' }) === e);
      vrai(C.appliquer(e, { type: 'designer', theme: 5 }) === e);
      vrai(C.appliquer(null, { type: 'envoyer' }) === null);
    });
  });

  groupe('Lot 8 (0.8.4) : cartouches des thèmes et des chansons dans l\'habillage', () => {
    test('par défaut : 4 places de thème et la place du thème choisi, en haut ; 2 places de chanson dessous', () => {
      const h = H.creer();
      egal(Object.keys(h), ['bandeau', 'scores', 'noms', 'themes', 'chansons', 'encart', 'grille', 'reference', 'polices']);
      egal(h.themes.positions.length, 5);
      egal(H.PLACE_THEME_CHOISI, 4);
      egal(h.chansons.positions.length, 2);
      vrai(h.themes.positions[4].y < h.chansons.positions[0].y && h.chansons.positions[0].y < h.chansons.positions[1].y);
      vrai([0, 1, 2].every((i) => h.themes.positions[i].y < h.themes.positions[i + 1].y), 'les 4 thèmes empilés');
      egal(H.normaliser({}).themes, H.creerElement('themes'), 'préférences de la 0.8.3 : thèmes par défaut');
    });

    test('« Tous » déplace les 5 places des thèmes ensemble, sans sortir de l\'image', () => {
      const h = H.creer();
      const avant = h.themes.positions.map((p) => p.y);
      H.deplacer(h, { element: 'themes', candidat: 'deux', ref: 0 }, 0, 10);
      egal(h.themes.positions.map((p) => p.y), avant.map((y) => y + 10));
      H.placer(h, { element: 'themes', candidat: 4 }, 0, 0);
      egal(h.themes.positions[4], { x: 0, y: 0 });
      egal(H.positionDe(h, { element: 'chansons', candidat: 1 }), h.chansons.positions[1]);
    });

    test('raccourcis T, 1 (&), 2 (é), 3 ("), 4 (\'), V ; « Étape précédente » sans touche, pour le Stream Deck', () => {
      const t = P.tableRaccourcis.creer();
      egal(t.choixTheme, ['T']);
      egal(t.choix1, ['1', '&']);
      egal(t.choix2, ['2', 'É']);
      egal(t.choix3, ['3', '"']);
      egal(t.choix4, ['4', "'"]);
      egal(t.validerTheme, ['V']);
      egal(t.retourChoix, []);
      // Table enregistrée avant la 0.8.4 : les nouvelles actions reçoivent leurs touches par défaut.
      egal(P.tableRaccourcis.normaliser({ reveler: ['R'] }).choixTheme, ['T']);
    });
  });

  groupe('Lot 8 (0.8.4) : choix du thème gardé par la sauvegarde automatique', () => {
    test('normaliser : état gardé tel quel ; état abîmé refusé ou ramené à une étape possible', () => {
      const em = conduite();
      let e = C.creer(C.proposer(em));
      e = C.appliquer(C.appliquer(C.appliquer(e, { type: 'envoyer' }), { type: 'designer', theme: 1 }), { type: 'valider' });
      egal(C.normaliser(JSON.parse(JSON.stringify(e))), e);
      egal(C.normaliser(null), null);
      egal(C.normaliser({ themes: [] }), null);
      egal(C.normaliser(Object.assign({}, e, { designe: 9 })).etape, 'themes');
      egal(C.normaliser(Object.assign({}, e, { etape: 'chanson', chanson: null })).etape, 'valide');
    });
  });
})();
