/*
 * Tests du lot 5 : jokers « 2 mots » et « 2 propositions » (ex-« 3 propositions »), compteurs par
 * candidat, « Rejouer la chanson » (sections 7 et 10 ; règles de test 6, 7, 9).
 */
if (typeof require === 'function') require('../charger-noyau.js');

(function () {
  'use strict';
  const { groupe, test, egal, vrai, faux } = globalThis.Tests;
  const P = globalThis.Paroles;
  const J = P.jeu;
  const E = P.emission;

  /** Chanson d'essai : trou de 4 mots, fausses propositions de 4 mots. */
  function chanson(options) {
    return P.chanson.creer(Object.assign({
      id: 'A',
      titre: 'Essai',
      faux1: 'tous les matins d\'hiver',
      faux2: 'toutes ces nuits encore',
      lignes: P.chanson.analyserTexte('ligne un\nmoi [tous les soirs],\n[été] comme hiver').lignes
    }, options || {}));
  }
  const C = chanson();
  const SAISIE = ['commencer', 'ligneSuivante', 'saisir'];
  function etat(actions, c) {
    return actions.reduce((e, a) => J.appliquer(e, c || C, a), J.creer());
  }
  const deuxMots = (mots, cases) => ({ type: 'jokerDeuxMots', mots, cases, candidat: 1 });
  const troisProps = (ordre) => ({ type: 'jokerTroisPropositions', ordre, candidat: 1 });

  groupe('Joker « 2 mots » (section 7.1, règle 6)', () => {
    test('révèle les 2 premiers mots encore vides : bons mots, verrouillés', () => {
      const e = etat(SAISIE.concat([deuxMots(['tous', '', '', ''])]));
      egal(e.joker, [1, 2]);
      egal(e.proposition, ['', 'les', 'soirs', ''], 'seuls les mots révélés sont affichés ; « tous » n\'était pas validé');
      egal(e.jokers.deuxMots, { candidat: 1 });
    });

    test('moins de 2 cases vides : complète avec les premières cases remplies (décision 11)', () => {
      egal(etat(SAISIE.concat([deuxMots(['tous', 'les', '', 'ete'])])).joker, [0, 2]);
      egal(etat(SAISIE.concat([deuxMots(['a', 'b', 'c', 'd'])])).joker, [0, 1]);
    });

    test('l\'opérateur peut choisir d\'autres mots', () => {
      egal(etat(SAISIE.concat([deuxMots(['', '', '', ''], [3, 0])])).joker, [0, 3]);
    });

    test('fenêtre du joker : cocher un 3e mot décoche le plus ancien (retour d\'essai 0.5.0)', () => {
      egal(J.cocherDeuxMots([1, 2], 0), [2, 0]);
      egal(J.cocherDeuxMots([2, 0], 3), [0, 3]);
      egal(J.cocherDeuxMots([1, 2], 2), [1], 'décocher retire le mot');
      egal(J.cocherDeuxMots([1], 3), [1, 3]);
    });

    test('un choix invalide reprend le choix par défaut', () => {
      egal(etat(SAISIE.concat([deuxMots(['', '', '', ''], [1, 1])])).joker, [0, 1]);
      egal(etat(SAISIE.concat([deuxMots(['', '', '', ''], [0, 9])])).joker, [0, 1]);
    });

    test('les mots révélés sont toujours justes, et ne se basculent pas', () => {
      const e = etat(SAISIE.concat([deuxMots(['', '', '', '']), { type: 'bloquer', mots: ['x', 'y', 'z', 'ete'] }]));
      egal(e.proposition, ['tous', 'les', 'z', 'ete'], 'les cases du joker gardent le bon mot');
      egal(J.evaluation(e, C, 'tolerant').mots.map((m) => m.juste), [true, true, false, true]);
      faux(J.possible(e, C, { type: 'basculer', index: 0 }));
    });

    test('une seule fois par chanson, seulement pendant la saisie', () => {
      faux(J.possible(etat(SAISIE.concat([deuxMots([])])), C, deuxMots([])), 'déjà utilisé');
      faux(J.possible(etat(['commencer', 'ligneSuivante']), C, deuxMots([])), 'avant la saisie');
      faux(J.possible(etat(SAISIE.concat(['bloquer'])), C, deuxMots([])), 'après le blocage');
    });

    test('indisponible si le trou compte 2 mots ou moins', () => {
      const petite = chanson({ lignes: P.chanson.analyserTexte('moi [tous les] soirs').lignes, faux1: 'a b', faux2: 'c d' });
      faux(J.possible(etat(['commencer', 'saisir'], petite), petite, deuxMots([])));
    });

    test('sur les écrans : les mots révélés en vert pendant la saisie', () => {
      const a = P.affichage.calculer({ chanson: C, jeu: etat(SAISIE.concat([deuxMots([])])), nbLignes: 2, noir: false, accents: 'tolerant' });
      const mots = a.lignes.flatMap((l) => l.mots).filter((m) => m.etat !== 'normal');
      egal(mots.map((m) => m.texte + ':' + m.etat), ['tous:joker', 'les:joker', '_____:vide', '___:vide']);
    });

    test('annuler le joker le rend : l\'état d\'avant ne le compte plus', () => {
      const avant = etat(SAISIE);
      egal(avant.jokers.deuxMots, null);
      egal(avant.joker, []);
    });
  });

  groupe('Joker « 2 propositions » (section 7.2, règle 7, décision du 18 décembre 2026)', () => {
    test('2 versions, la bonne et la fausse proposition 1, dans l\'ordre tiré, repérées A, B', () => {
      const e = etat(SAISIE.concat([troisProps([1, 0])]));
      egal(J.versions(e, C).map((v) => v.lettre + ' : ' + v.mots.map((m) => m.texte).join(' ')), [
        'A : tous les matins d\'hiver',
        'B : tous les soirs été'
      ]);
    });

    test('la fausse proposition 2 d\'un ancien fichier est ignorée', () => {
      egal(J.versions(etat(SAISIE.concat([troisProps([0, 1])])), C).length, 2);
    });

    test('l\'ordre reste fixe une fois tiré', () => {
      const e = etat(SAISIE.concat([troisProps([1, 0]), { type: 'validerProposition', mots: ['a', '', '', ''] }]));
      egal(e.jokers.troisPropositions.ordre, [1, 0]);
    });

    test('un ordre invalide (ou l\'ordre à 3 d\'une ancienne version) est remplacé par A = bonne, B = fausse', () => {
      egal(etat(SAISIE.concat([troisProps([0, 0])])).jokers.troisPropositions.ordre, [0, 1]);
      egal(etat(SAISIE.concat([troisProps([2, 0, 1])])).jokers.troisPropositions.ordre, [0, 1]);
    });

    test('un ancien état enregistré avec 3 versions n\'en montre que 2', () => {
      const e = etat(SAISIE);
      e.jokers = Object.assign({}, e.jokers, { troisPropositions: { candidat: 1, ordre: [2, 1, 0], visible: true } });
      egal(J.versions(e, C).map((v) => v.lettre + ' : ' + v.mots.map((m) => m.texte).join(' ')), [
        'A : tous les matins d\'hiver',
        'B : tous les soirs été'
      ]);
    });

    test('tirage : 0, 1 ou 1, 0, et les deux sortent', () => {
      const vus = {};
      for (let i = 0; i < 40; i += 1) {
        const o = J.tirerOrdre();
        egal(o.slice().sort(), [0, 1]);
        vus[o.join()] = true;
      }
      egal(Object.keys(vus).sort(), ['0,1', '1,0']);
    });

    test('les écrans montrent les 2 versions à la place du trou', () => {
      const a = P.affichage.calculer({ chanson: C, jeu: etat(SAISIE.concat([troisProps([0, 1])])), nbLignes: 2, noir: false });
      egal(a.type, 'propositions');
      egal(a.versions.map((v) => v.lettre), ['A', 'B']);
    });

    test('le choix remplit les cases (en jaune) et les versions disparaissent', () => {
      const e = etat(SAISIE.concat([troisProps([1, 0]), { type: 'choisirVersion', version: 1 }]));
      egal(e.proposition, ['tous', 'les', 'soirs', 'été']);
      faux(e.jokers.troisPropositions.visible);
      egal(P.affichage.calculer({ chanson: C, jeu: e, nbLignes: 2, noir: false }).type, 'paroles');
    });

    test('pas de version C', () => {
      faux(J.possible(etat(SAISIE.concat([troisProps([0, 1])])), C, { type: 'choisirVersion', version: 2 }));
    });

    test('après « 2 mots », les mots révélés sont identiques dans les 2 versions et ne changent pas au choix', () => {
      const e = etat(SAISIE.concat([deuxMots(['', '', '', '']), troisProps([1, 0])]));
      J.versions(e, C).forEach((v) => {
        egal(v.mots[0], { texte: 'tous', joker: true });
        egal(v.mots[1], { texte: 'les', joker: true });
      });
      const choisi = J.appliquer(e, C, { type: 'choisirVersion', version: 0 }); // A = faux 1
      egal(choisi.proposition, ['tous', 'les', 'matins', 'd\'hiver']);
    });

    test('valider ou bloquer retire aussi les 2 versions de l\'écran', () => {
      faux(etat(SAISIE.concat([troisProps([0, 1]), { type: 'validerProposition', mots: ['a', '', '', ''] }])).jokers.troisPropositions.visible);
      faux(etat(SAISIE.concat([troisProps([0, 1]), { type: 'bloquer', mots: ['a', '', '', ''] }])).jokers.troisPropositions.visible);
    });

    test('disponible avec la seule fausse proposition 1', () => {
      const seule = chanson({ faux2: '' });
      vrai(J.possible(etat(SAISIE, seule), seule, troisProps()));
    });

    test('indisponible sans fausse proposition 1 correcte', () => {
      const sans = chanson({ faux1: '' });
      faux(J.possible(etat(SAISIE, sans), sans, troisProps()));
      const mauvaisNombre = chanson({ faux1: 'trop court' });
      faux(J.possible(etat(SAISIE, mauvaisNombre), mauvaisNombre, troisProps()));
    });

    test('une seule fois par chanson ; les deux jokers sur la même chanson sont permis (décision 10)', () => {
      const e = etat(SAISIE.concat([troisProps([0, 1])]));
      faux(J.possible(e, C, troisProps()));
      vrai(J.possible(e, C, deuxMots([])));
    });
  });

  groupe('Compteurs de jokers par candidat (sections 7.3 et 10)', () => {
    function emission() {
      const em = E.creer();
      ['A', 'B'].forEach((id) => E.ajouterChanson(em, chanson({ id })));
      return em;
    }
    const DEPART = { deuxMots: 1, troisPropositions: 1 };
    const utilise = (deux, trois) => ({ jokers: { deuxMots: deux ? { candidat: deux } : null, troisPropositions: trois ? { candidat: trois } : null } });

    test('au départ, chaque candidat a ses jokers', () => {
      egal(E.jokersRestants(emission(), 1, DEPART), { deuxMots: 1, troisPropositions: 1 });
    });

    test('un joker utilisé sur une chanson est décompté au candidat qui l\'a utilisé', () => {
      const em = emission();
      E.noterJokers(em, 'A', utilise(2, null));
      egal(E.jokersRestants(em, 2, DEPART), { deuxMots: 0, troisPropositions: 1 });
      egal(E.jokersRestants(em, 1, DEPART), { deuxMots: 1, troisPropositions: 1 });
    });

    test('jamais en dessous de 0', () => {
      const em = emission();
      E.noterJokers(em, 'A', utilise(1, 1));
      E.noterJokers(em, 'B', utilise(1, null));
      egal(E.jokersRestants(em, 1, DEPART), { deuxMots: 0, troisPropositions: 0 });
    });

    test('« Rejouer la chanson », « Rendre les jokers » : le compteur revient à sa valeur d\'avant (règle 9)', () => {
      const em = emission();
      E.noterJokers(em, 'A', utilise(1, 1));
      E.rejouerJokers(em, 'A', 'rendre');
      E.noterJokers(em, 'A', J.creer()); // la chanson repart de zéro
      egal(E.jokersRestants(em, 1, DEPART), { deuxMots: 1, troisPropositions: 1 });
    });

    test('« Garder les jokers consommés » : le compteur ne change pas (règle 9)', () => {
      const em = emission();
      E.noterJokers(em, 'A', utilise(1, null));
      E.rejouerJokers(em, 'A', 'garder');
      E.noterJokers(em, 'A', J.creer());
      egal(E.jokersRestants(em, 1, DEPART), { deuxMots: 0, troisPropositions: 1 });
    });

    test('« Réinitialiser les jokers » : tous les compteurs reviennent au départ, les scores restent', () => {
      const em = emission();
      E.noterJokers(em, 'A', utilise(1, 2));
      E.rejouerJokers(em, 'A', 'garder');
      E.noterJokers(em, 'B', utilise(2, null));
      E.definirEnJeu(em, { candidat: 1, categorie: '30' });
      E.noterJeu(em, 'B');
      E.definirEtat(em, 'B', 'jouee');
      E.definirResultat(em, 'B', 'bonne');
      E.reinitialiserJokers(em);
      egal(E.jokersRestants(em, 1, DEPART), DEPART);
      egal(E.jokersRestants(em, 2, DEPART), DEPART);
      egal(E.scores(em)[0].points, 30);
    });

    test('« Remettre les scores à zéro » rend aussi les jokers', () => {
      const em = emission();
      E.noterJokers(em, 'A', utilise(1, null));
      E.rejouerJokers(em, 'B', 'garder');
      E.remettreAZero(em);
      egal(E.jokersRestants(em, 1, DEPART), DEPART);
    });

    test('préférences par défaut : 1 joker de chaque, « Rendre » proposé à « Rejouer »', () => {
      const prefs = P.preferences.creer();
      egal(prefs.jokers, { deuxMots: 1, troisPropositions: 1 });
      egal(prefs.rejouerJokers, 'rendre');
    });
  });

  groupe('Sélection de plusieurs chansons (demande du formateur, lot 5)', () => {
    function conduite() {
      const em = E.creer();
      [['A', 'Rock'], ['B', 'Jazz'], ['C', 'Rock'], ['D', 'Jazz'], ['E', '']].forEach(([id, theme]) =>
        E.ajouterChanson(em, P.chanson.creer({ id, titre: id, theme })));
      return em; // ordre affiché : Jazz (B, D), Rock (A, C), sans thème (E)
    }

    test('Maj+clic : toutes les chansons entre les deux, dans l\'ordre affiché', () => {
      egal(E.plage(conduite(), 'D', 'C', ''), ['D', 'A', 'C']);
      egal(E.plage(conduite(), 'E', 'B', ''), ['B', 'D', 'A', 'C', 'E'], 'de bas en haut aussi');
    });

    test('avec le filtre de thème : seulement les chansons affichées', () => {
      egal(E.plage(conduite(), 'A', 'C', 'Rock'), ['A', 'C']);
      egal(E.plage(conduite(), 'B', 'C', 'Rock'), ['C'], 'la première chanson n\'est plus affichée');
    });
  });

  groupe('Points en jeu (décision du formateur, lot 5)', () => {
    test('lot 9 : « Finale » remplace « La même chanson », dont l\'ancien code reste lu', () => {
      vrai(!!P.chanson.categorie('finale'));
      egal(P.chanson.categorie('meme').code, 'finale');
    });
  });
})();
