/*
 * Tests du lot 8, version 0.8.7 : manches préparées à l'avance
 * (décision du formateur du 17 décembre 2026, section 16) :
 *   - chaque chanson peut porter sa manche et ses points (clés « manche » et
 *     « points » du .txt, cases de l'éditeur) ;
 *   - Paroles propose une manche à partir de ces chansons ;
 *   - les 2 manches préparées sont gardées dans l'émission (et son fichier) ;
 *   - commandes du Stream Deck « manche1 » et « manche2 ».
 */
if (typeof require === 'function') require('../charger-noyau.js');

(function () {
  'use strict';
  const { groupe, test, egal, vrai, faux } = globalThis.Tests;
  const P = globalThis.Paroles;
  const C = P.choixTheme;

  /** Conduite inventée : manche 1 (4 thèmes), manche 2 (4 thèmes), une chanson sans manche. */
  function conduite() {
    const em = P.emission.creer();
    [['Rock', 1, 50, 'R1'], ['Rock', 1, 50, 'R2'], ['Rock', 1, 50, 'R3'],
      ['Jazz', 1, 20, 'J1'], ['Jazz', 1, 20, 'J2'],
      ['Pop', 1, 40, 'P1'], ['Pop', 1, 40, 'P2'],
      ['Soul', 1, 30, 'S1'], ['Soul', 1, 30, 'S2'],
      ['Disco', 2, 20, 'D1'], ['Disco', 2, 20, 'D2'],
      ['Funk', 2, 30, 'F1'], ['Funk', 2, 30, 'F2'],
      ['Rap', 2, 40, 'A1'], ['Rap', 2, 40, 'A2'],
      ['Blues', 2, 50, 'B1'], ['Blues', 2, 50, 'B2'],
      ['Libre', '', '', 'L1']
    ].forEach(([theme, manche, points, titre]) => {
      P.emission.ajouterChanson(em, P.chanson.creer({ id: titre, titre, theme, manche: String(manche), points: String(points), lignes: P.chanson.analyserTexte('mot [un deux trois]').lignes }));
    });
    return em;
  }

  groupe('Lot 8 (0.8.7) : manche et points d\'une chanson', () => {
    test('champs « manche » et « points » gardés quand ils sont permis, vides sinon', () => {
      const c = P.chanson.creer({ titre: 'T', manche: '2', points: '30', lignes: [] });
      egal(c.manche, '2');
      egal(c.points, '30');
      const d = P.chanson.creer({ titre: 'T', manche: 'trois', points: '35', lignes: [] });
      egal(d.manche, '');
      egal(d.points, '');
      egal(P.chanson.creer({ titre: 'T', manche: 1, points: 20, lignes: [] }).manche, '1');
      egal(P.chanson.creer({ titre: 'T', lignes: [] }).points, '');
    });

    test('.txt : clés « manche » et « points » lues et écrites', () => {
      const r = P.formatTxt.lire('# titre: Essai\n# theme: Rock\n# manche: 2\n# points: 40\n\nmot [un deux]\n', 'essai.txt');
      vrai(r.ok);
      egal(r.chanson.manche, '2');
      egal(r.chanson.points, '40');
      const texte = P.formatTxt.ecrire(r.chanson);
      vrai(/# manche: 2\r\n# points: 40\r\n/.test(texte), texte);
      const relu = P.formatTxt.lire(texte, 'relu.txt');
      egal([relu.chanson.manche, relu.chanson.points], ['2', '40']);
    });

    test('.txt : manche ou points non permis : avertissement, valeur ignorée', () => {
      const r = P.formatTxt.lire('# titre: Essai\n# manche: finale\n# points: 35\n\nmot [un]\n', 'essai.txt');
      vrai(r.ok);
      egal(r.chanson.manche, '');
      egal(r.chanson.points, '');
      vrai(r.avertissements.some((a) => /manche/.test(a.message)), JSON.stringify(r.avertissements));
      vrai(r.avertissements.some((a) => /points/.test(a.message)), JSON.stringify(r.avertissements));
    });

    test('.txt sans ces clés : rien n\'est écrit', () => {
      const texte = P.formatTxt.ecrire(P.chanson.creer({ titre: 'T', lignes: [] }));
      faux(/manche|points/.test(texte), texte);
    });
  });

  groupe('Lot 8 (0.8.7) : proposition d\'une manche', () => {
    test('2 manches', () => egal(C.NOMBRE_MANCHES, 2));

    test('manche 1 : ses 4 thèmes, rangés par points, 2 premières chansons de chacun', () => {
      const prep = C.proposerManche(conduite(), 1);
      egal(prep.map((t) => [t.theme, t.points, t.chansons]),
        [['Jazz', 20, ['J1', 'J2']], ['Soul', 30, ['S1', 'S2']], ['Pop', 40, ['P1', 'P2']], ['Rock', 50, ['R1', 'R2']]]);
      vrai(C.verifier(prep, conduite()).ok);
    });

    test('manche 2 : les chansons de la manche 2 seulement', () => {
      const prep = C.proposerManche(conduite(), 2);
      egal(prep.map((t) => t.theme), ['Disco', 'Funk', 'Rap', 'Blues']);
      egal(prep.map((t) => t.points), [20, 30, 40, 50]);
    });

    test('aucune chanson pour cette manche : proposition vide', () => {
      const em = P.emission.creer();
      P.emission.ajouterChanson(em, P.chanson.creer({ titre: 'X', theme: 'Rock', lignes: [] }));
      egal(C.proposerManche(em, 1), []);
    });

    test('thème sans points : points proposés selon sa place', () => {
      const em = P.emission.creer();
      ['A', 'B'].forEach((t) => ['1', '2'].forEach((n) => P.emission.ajouterChanson(em, P.chanson.creer({ id: t + n, titre: t + n, theme: t, manche: '1', lignes: [] }))));
      egal(C.proposerManche(em, 1).map((t) => t.points), [20, 30]);
    });
  });

  groupe('Lot 8 (0.8.7) : manches gardées dans l\'émission', () => {
    test('émission neuve : 2 manches vides', () => egal(P.emission.creer().manches, [null, null]));

    test('enregistrer une manche, la relire ; la proposition sert tant qu\'elle n\'est pas enregistrée', () => {
      const em = conduite();
      const proposee = C.prepManche(em, 1);
      faux(proposee.enregistree);
      egal(proposee.premier, 1);
      egal(proposee.themes.map((t) => t.theme), ['Jazz', 'Soul', 'Pop', 'Rock']);
      const prep = proposee.themes.slice().reverse();
      prep[3] = { theme: 'Jazz', points: 10, chansons: ['J2', 'J1'] };
      C.enregistrerManche(em, 1, prep, 2);
      const lue = C.prepManche(em, 1);
      vrai(lue.enregistree);
      egal(lue.premier, 2);
      egal(lue.themes.map((t) => [t.theme, t.points]), [['Rock', 50], ['Pop', 40], ['Soul', 30], ['Jazz', 10]]);
      egal(lue.themes[3].chansons, ['J2', 'J1']);
      lue.themes[0].theme = 'modifié';
      egal(C.prepManche(em, 1).themes[0].theme, 'Rock', 'copie, pas la manche elle-même');
      egal(em.manches[1], null, 'manche 2 inchangée');
    });

    test('fichier d\'émission : manches gardées ; manche abîmée oubliée', () => {
      const em = conduite();
      C.enregistrerManche(em, 2, C.proposerManche(em, 2), 2);
      const relue = P.sauvegarde.lireFichier(P.sauvegarde.versFichier(em, null, '0.8.7', new Date())).emission;
      egal(relue.manches[0], null);
      egal(relue.manches[1].themes.map((t) => t.theme), ['Disco', 'Funk', 'Rap', 'Blues']);
      egal(relue.manches[1].premier, 2);
      const abimee = JSON.parse(JSON.stringify(em));
      abimee.manches = [{ themes: 'non' }, { themes: [{ theme: 'A' }], premier: 3 }];
      egal(P.sauvegarde.normaliserEmission(abimee).manches, [null, null]);
      delete abimee.manches;
      egal(P.sauvegarde.normaliserEmission(abimee).manches, [null, null], 'fichier d\'avant la 0.8.7');
    });

    test('manche enregistrée dont une chanson a été supprimée : la vérification le dit', () => {
      const em = conduite();
      C.enregistrerManche(em, 1, C.proposerManche(em, 1), 1);
      P.emission.supprimerChanson(em, 'J1');
      const v = C.verifier(C.prepManche(em, 1).themes, em);
      faux(v.ok);
      vrai(v.erreurs.some((e) => /plus dans la conduite/.test(e)), v.erreurs.join(' '));
    });

    test('raccourcis : manche1 et manche2, sans touche par défaut', () => {
      const liste = P.tableRaccourcis.ACTIONS;
      const m1 = liste.find((a) => a.action === 'manche1');
      const m2 = liste.find((a) => a.action === 'manche2');
      vrai(m1 && m2, 'actions présentes');
      egal(m1.touches, []);
      egal(m2.touches, []);
    });
  });
})();
