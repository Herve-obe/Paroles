/*
 * Tests du lot 8, version 0.8.5 : adaptation au dossier de la production
 * (décision du 17 décembre 2026, section 16) :
 *   - 4 thèmes par manche, chacun avec ses points (20, 30, 40, 50) ;
 *   - un thème joué ne peut plus être choisi (il reste à l'écran, grisé) ;
 *   - les candidats choisissent à tour de rôle ;
 *   - nombre de mots à trouver selon les points (3, 5, 6, 8) : avertissement ;
 *   - encart « points + mots manquants » sur l'incrustation.
 */
if (typeof require === 'function') require('../charger-noyau.js');

(function () {
  'use strict';
  const { groupe, test, egal, vrai, faux } = globalThis.Tests;
  const P = globalThis.Paroles;
  const C = P.choixTheme;
  const H = P.habillage;

  /** Conduite inventée : 4 thèmes de 2 chansons ; nombre de mots à trouver variable. */
  function conduite() {
    const em = P.emission.creer();
    [['Thème A', 'A1', 'mot [un deux trois]'], ['Thème A', 'A2', 'mot [un deux]'],
      ['Thème B', 'B1', 'mot [un deux trois quatre cinq]'], ['Thème B', 'B2', 'mot sans trou'],
      ['Thème C', 'C1', 'mot [un deux trois quatre cinq six]'], ['Thème C', 'C2', 'mot [un deux trois quatre cinq six]'],
      ['Thème D', 'D1', 'mot [un deux trois quatre cinq six sept huit]'], ['Thème D', 'D2', 'mot [un deux trois quatre cinq six sept huit]']
    ].forEach(([theme, titre, texte]) => {
      P.emission.ajouterChanson(em, P.chanson.creer({ id: titre, titre, theme, lignes: P.chanson.analyserTexte(texte).lignes }));
    });
    return em;
  }
  const action = (e, type, x) => C.appliquer(e, Object.assign({ type }, x || {}));
  /** Joue le thème t, chanson 0, puis le retire (comme « Afficher le titre »). */
  function jouer(e, t) {
    e = action(action(action(action(e, 'envoyer'), 'designer', { theme: t }), 'valider'), 'choisir', { chanson: 0 });
    return action(e, 'retirer');
  }

  groupe('Lot 8 (0.8.5) : 4 thèmes par manche, avec leurs points', () => {
    test('4 thèmes ; points proposés 20, 30, 40, 50 ; gardés dans le choix', () => {
      const em = conduite();
      egal(C.NOMBRE_THEMES, 4);
      const prep = C.proposer(em);
      egal(prep.map((t) => t.points), [20, 30, 40, 50]);
      const e = C.creer(prep);
      egal(e.themes.map((t) => t.points), [20, 30, 40, 50]);
      egal([e.joues, e.premier], [[], 1]);
    });

    test('points refusés s\'ils ne sont pas 10, 20, 30, 40 ou 50', () => {
      const em = conduite();
      const prep = C.proposer(em);
      prep[1].points = 35;
      vrai(/Thème 2 : choisissez les points/.test(C.verifier(prep, em).erreurs.join(' | ')));
      prep[1].points = '30';
      vrai(C.verifier(prep, em).ok, 'points en texte acceptés');
      egal(C.creer(prep).themes[1].points, 30);
    });

    test('points du thème validé, pour « En jeu »', () => {
      let e = C.creer(C.proposer(conduite()));
      egal(C.pointsDuTheme(e), null);
      e = action(action(action(e, 'envoyer'), 'designer', { theme: 2 }), 'valider');
      egal(C.pointsDuTheme(e), 40);
    });
  });

  groupe('Lot 8 (0.8.5) : thèmes joués', () => {
    test('retirer le choix après avoir choisi la chanson marque le thème comme joué', () => {
      const e = jouer(C.creer(C.proposer(conduite())), 1);
      egal([e.etape, e.joues], ['pret', [1]]);
      // Retiré avant le choix de la chanson : le thème n'est pas joué.
      const f = action(action(action(action(C.creer(C.proposer(conduite())), 'envoyer'), 'designer', { theme: 0 }), 'valider'), 'retirer');
      egal(f.joues, []);
    });

    test('un thème joué ne peut plus être désigné ; il est grisé à l\'écran', () => {
      const em = conduite();
      let e = jouer(C.creer(C.proposer(em)), 1);
      e = action(e, 'envoyer');
      faux(C.possible(e, { type: 'designer', theme: 1 }));
      egal(C.actionDuNumero(e, 2), null);
      egal(C.actionDuNumero(e, 3), { type: 'designer', theme: 2 });
      egal(C.pourEcran(e, em).joues, [1]);
    });

    test('« Remettre en jeu » un thème joué par erreur (choix retiré ou thèmes à l\'écran)', () => {
      let e = jouer(C.creer(C.proposer(conduite())), 3);
      e = action(e, 'rendre', { theme: 3 });
      egal(e.joues, []);
      faux(C.possible(e, { type: 'rendre', theme: 3 }), 'pas joué');
    });

    test('les 4 thèmes joués : la manche est terminée', () => {
      let e = C.creer(C.proposer(conduite()));
      faux(C.mancheTerminee(e));
      [0, 1, 2, 3].forEach((t) => { e = jouer(e, t); });
      egal(e.joues, [0, 1, 2, 3]);
      vrai(C.mancheTerminee(e));
    });
  });

  groupe('Lot 8 (0.8.5) : tour des candidats', () => {
    test('le candidat qui commence, puis l\'autre, à tour de rôle', () => {
      let e = C.creer(C.proposer(conduite()));
      egal(C.candidatDuTour(e), 1);
      e = jouer(e, 0);
      egal(C.candidatDuTour(e), 2);
      e = jouer(e, 1);
      egal(C.candidatDuTour(e), 1);
    });

    test('le candidat 2 peut commencer (tirage au sort)', () => {
      const prep = C.proposer(conduite());
      let e = C.creer(prep, { premier: 2 });
      egal(C.candidatDuTour(e), 2);
      e = jouer(e, 0);
      egal(C.candidatDuTour(e), 1);
    });
  });

  groupe('Lot 8 (0.8.5) : nombre de mots à trouver selon les points', () => {
    test('table de la production : 20 = 3 mots, 30 = 5, 40 = 6, 50 = 8', () => {
      egal(C.MOTS_PAR_POINTS, { 20: 3, 30: 5, 40: 6, 50: 8 });
    });

    test('avertissements (sans bloquer) pour les chansons qui ne correspondent pas', () => {
      const em = conduite();
      const a = C.controlerMots(C.proposer(em), em);
      egal(a, [
        'Thème A (20 points) : « A2 » a 2 mots à trouver au lieu de 3.',
        'Thème B (30 points) : « B2 » n\'a pas de mots à trouver (5 attendus).'
      ]);
      vrai(C.verifier(C.proposer(em), em).ok, 'la préparation reste valable');
    });
  });

  groupe('Lot 8 (0.8.5) : choix gardé par la sauvegarde automatique', () => {
    test('points, thèmes joués et candidat qui commence sont gardés ; un ancien choix à 3 thèmes est oublié', () => {
      let e = jouer(C.creer(C.proposer(conduite()), { premier: 2 }), 2);
      e = action(e, 'envoyer');
      egal(C.normaliser(JSON.parse(JSON.stringify(e))), e);
      egal(C.normaliser(Object.assign({}, e, { joues: [2, 2, 9, 'x'] })).joues, [2]);
      egal(C.normaliser(Object.assign({}, e, { premier: 7 })).premier, 1);
      const ancien = { themes: [1, 2, 3].map((i) => ({ nom: 'T' + i, chansons: ['a', 'b'] })), etape: 'pret' };
      egal(C.normaliser(ancien), null);
    });
  });

  groupe('Lot 8 (0.8.5) : habillage', () => {
    test('préférences de la 0.8.4 (3 thèmes et le thème choisi) : le thème choisi garde sa place', () => {
      const ancien = H.creer();
      ancien.themes.positions = [{ x: 10, y: 300 }, { x: 10, y: 450 }, { x: 10, y: 600 }, { x: 10, y: 100 }];
      const h = H.normaliser(JSON.parse(JSON.stringify(ancien)));
      egal(h.themes.positions.length, 5);
      egal(h.themes.positions[H.PLACE_THEME_CHOISI], { x: 10, y: 100 });
      egal(h.themes.positions.slice(0, 3), [{ x: 10, y: 300 }, { x: 10, y: 450 }, { x: 10, y: 600 }]);
      egal(h.themes.positions[3], H.creerElement('themes').positions[3], '4e thème : place par défaut');
    });

    test('encart « points + mots manquants » : un élément de plus, une place', () => {
      vrai(H.ELEMENTS.indexOf('encart') >= 0);
      const h = H.creer();
      egal(h.encart.positions.length, 1);
      egal(H.normaliser({}).encart, H.creerElement('encart'));
    });

    test('texte de l\'encart', () => {
      egal(H.texteEncart(20, 3), ['20 points', '3 mots manquants']);
      egal(H.texteEncart(10, 1), ['10 points', '1 mot manquant']);
      egal(H.texteEncart(30, 0), ['30 points', '']);
    });

    test('raccourcis : 4 (\') pour le 4e thème, P pour l\'encart', () => {
      const t = P.tableRaccourcis.creer();
      egal(t.choix4, ['4', "'"]);
      egal(t.encart, ['P']);
      egal(P.tableRaccourcis.normaliser({ reveler: ['R'] }).encart, ['P']);
    });
  });
})();
