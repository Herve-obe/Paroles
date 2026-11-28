/*
 * Tests du lot 4 : saisie de la proposition (section 6), blocage
 * (section 8), révélation du résultat puis de la correction (section 9),
 * et suite de la chanson. Règles revues après l'essai de la 0.4.0 :
 * proposition affichée seulement quand l'opérateur la valide (Entrée),
 * R révèle tout le résultat, Maj+R affiche la correction, sans délai.
 */
if (typeof require === 'function') require('../charger-noyau.js');

(function () {
  'use strict';
  const { groupe, test, egal, vrai, faux } = globalThis.Tests;
  const P = globalThis.Paroles;
  const jeu = P.jeu;

  /* 6 lignes : trou de 4 mots sur les lignes d'index 2 et 3, puis 2 lignes après. */
  const chanson = P.chanson.creer({
    titre: 'Essai',
    lignes: P.chanson.analyserTexte('ligne un\nligne deux\nmoi [tous les soirs],\n[été] ligne\nligne cinq\nligne six').lignes
  });

  /** Applique une suite d'actions (texte ou objet) à partir d'une chanson chargée. */
  function apres(actions) {
    return actions.reduce((etat, action) => jeu.appliquer(etat, chanson, action), jeu.creer());
  }
  const AU_TROU = ['commencer', 'ligneSuivante', 'ligneSuivante', 'ligneSuivante'];
  const SAISIE = AU_TROU.concat(['saisir']);
  const valider = (mots) => ({ type: 'validerProposition', mots });
  const bloquer = (mots) => (mots ? { type: 'bloquer', mots } : 'bloquer');

  groupe('Saisie de la proposition (section 6)', () => {
    test('« Saisir la proposition » est possible dès le passage à trou, et après, pas avant', () => {
      faux(jeu.possible(apres(['commencer']), chanson, 'saisir'));
      vrai(jeu.possible(apres(['commencer', 'ligneSuivante', 'ligneSuivante']), chanson, 'saisir'), 'première ligne du trou');
      vrai(jeu.possible(apres(AU_TROU.concat(['ligneSuivante'])), chanson, 'saisir'), 'ligne après le trou');
    });

    test('la saisie ouvre une case vide par mot à trouver', () => {
      const etat = apres(SAISIE);
      egal(jeu.etape(etat, chanson), 'saisie');
      egal(etat.proposition, ['', '', '', '']);
    });

    test('la proposition n\'est retenue que lorsqu\'elle est validée (Entrée)', () => {
      const etat = apres(SAISIE.concat([valider(['tous', '', ' soirs ', ''])]));
      egal(etat.proposition, ['tous', '', 'soirs', '']);
    });

    test('elle peut être validée à nouveau, corrigée, tant qu\'elle n\'est pas bloquée', () => {
      const etat = apres(SAISIE.concat([valider(['tous', 'les', 'matins', '']), valider(['tous', 'les', 'soirs', 'été'])]));
      egal(etat.proposition, ['tous', 'les', 'soirs', 'été']);
    });

    test('pendant la saisie, le défilement est arrêté', () => {
      const etat = apres(SAISIE);
      faux(jeu.possible(etat, chanson, 'ligneSuivante'));
      faux(jeu.possible(etat, chanson, 'lignePrecedente'));
    });
  });

  groupe('Bloquer (section 8)', () => {
    test('Ctrl+Entrée bloque en retenant les cases telles qu\'elles sont, même vides', () => {
      const etat = apres(SAISIE.concat([bloquer(['tous', '', '', ''])]));
      egal(jeu.etape(etat, chanson), 'bloque');
      egal(etat.proposition, ['tous', '', '', '']);
    });

    test('une fois bloquée, la proposition n\'est plus modifiable', () => {
      const etat = apres(SAISIE.concat([bloquer(['tous', '', '', ''])]));
      faux(jeu.possible(etat, chanson, valider(['a', 'b', 'c', 'd'])));
    });

    test('« Débloquer » ramène à la saisie, sans rien perdre', () => {
      const etat = apres(SAISIE.concat([bloquer(['tous', '', '', '']), 'debloquer']));
      egal(jeu.etape(etat, chanson), 'saisie');
      egal(etat.proposition, ['tous', '', '', '']);
    });

    test('« Débloquer » est impossible une fois le résultat révélé', () => {
      faux(jeu.possible(apres(SAISIE.concat([bloquer(), 'reveler'])), chanson, 'debloquer'));
    });
  });

  groupe('Révélation : résultat (R) puis correction (Maj+R)', () => {
    const PROPOSITION = SAISIE.concat([bloquer(['tous', 'les', 'matins', ''])]);

    test('R révèle tout le résultat d\'un coup', () => {
      const etat = apres(PROPOSITION.concat(['reveler']));
      egal(jeu.etape(etat, chanson), 'revele');
    });

    test('Maj+R affiche ensuite la correction', () => {
      const etat = apres(PROPOSITION.concat(['reveler', 'corriger']));
      egal(jeu.etape(etat, chanson), 'corrige');
    });

    test('la correction n\'est possible qu\'après le résultat ; le résultat seulement après le blocage', () => {
      faux(jeu.possible(apres(PROPOSITION), chanson, 'corriger'));
      faux(jeu.possible(apres(SAISIE), chanson, 'reveler'));
    });

    test('la révélation mot par mot n\'existe plus', () => {
      faux(jeu.possible(apres(PROPOSITION), chanson, 'revelerSuivant'));
    });
  });

  groupe('Statut et bascule (sections 9.1 et 9.3)', () => {
    test('tous les mots justes : « bonne », dès le résultat', () => {
      const etat = apres(SAISIE.concat([bloquer(['Tous', 'les', 'soirs', 'ete']), 'reveler']));
      egal(jeu.statut(etat, chanson, 'tolerant'), 'bonne');
    });

    test('un mot faux ou une case vide : « mauvaise »', () => {
      const etat = apres(SAISIE.concat([bloquer(['tous', 'les', 'soirs', '']), 'reveler']));
      egal(jeu.statut(etat, chanson, 'tolerant'), 'mauvaise');
      egal(jeu.statut(jeu.appliquer(etat, chanson, 'corriger'), chanson, 'tolerant'), 'mauvaise', 'la correction ne change pas le résultat');
    });

    test('pas de statut avant le résultat', () => {
      egal(jeu.statut(apres(SAISIE.concat([bloquer()])), chanson, 'tolerant'), null);
    });

    test('une bascule manuelle change le mot et le statut (règle 5)', () => {
      const etat = apres(SAISIE.concat([bloquer(['tous', 'les', 'soir', 'été']), 'reveler', { type: 'basculer', index: 2, accents: 'tolerant' }]));
      egal(etat.bascules, { 2: true });
      egal(jeu.statut(etat, chanson, 'tolerant'), 'bonne');
      const retour = jeu.appliquer(etat, chanson, { type: 'basculer', index: 2, accents: 'tolerant' });
      egal(jeu.statut(retour, chanson, 'tolerant'), 'mauvaise');
    });

    test('la bascule est possible une fois la proposition bloquée, puis révélée et corrigée', () => {
      const b = { type: 'basculer', index: 0, accents: 'tolerant' };
      faux(jeu.possible(apres(SAISIE), chanson, b));
      vrai(jeu.possible(apres(SAISIE.concat([bloquer()])), chanson, b));
      vrai(jeu.possible(apres(SAISIE.concat([bloquer(), 'reveler'])), chanson, b));
      vrai(jeu.possible(apres(SAISIE.concat([bloquer(), 'reveler', 'corriger'])), chanson, b));
    });
  });

  groupe('Après la révélation', () => {
    const REVELE = ['commencer', 'ligneSuivante', 'ligneSuivante', 'saisir', bloquer(), 'reveler', 'corriger'];

    test('« Ligne suivante » affiche la première ligne après le trou', () => {
      const etat = apres(REVELE);
      egal(etat.ligne, 2, 'saisie lancée sur la première ligne du trou');
      egal(jeu.appliquer(etat, chanson, 'ligneSuivante').ligne, 4);
    });

    test('ensuite, le défilement est libre jusqu\'à la dernière ligne', () => {
      const etat = apres(REVELE.concat(['ligneSuivante', 'ligneSuivante', 'lignePrecedente']));
      egal(etat.ligne, 4);
      egal(apres(REVELE.concat(['ligneSuivante', 'ligneSuivante'])).ligne, 5);
    });

    test('saisie lancée après le trou : « Ligne suivante » reprend à la ligne d\'après', () => {
      const etat = apres(AU_TROU.concat(['ligneSuivante', 'saisir', bloquer(), 'reveler', 'ligneSuivante']));
      egal(etat.ligne, 5);
    });

    test('chaque état reste intact : l\'annulation peut y revenir', () => {
      const avant = apres(SAISIE.concat([bloquer()]));
      jeu.appliquer(avant, chanson, 'reveler');
      egal(avant.phase, 'bloque');
    });
  });
})();
