/*
 * Tests du lot 8 : plusieurs passages à trou dans une même chanson
 * (décision du 14 décembre 2026, choix « a » : une seule proposition).
 * Les passages peuvent être séparés par des lignes en clair ; tous les mots
 * cachés forment un seul jeu : une saisie, un blocage, une révélation, tout
 * ou rien, jokers et fausses propositions sur l'ensemble des mots cachés.
 */
if (typeof require === 'function') require('../charger-noyau.js');

(function () {
  'use strict';
  const { groupe, test, egal, vrai, faux } = globalThis.Tests;
  const P = globalThis.Paroles;

  const TEXTE = 'intro\nune [première] ligne,\nligne en clair, ici\n[encore] et [là]\nautre ligne\nfin [cachée]\napres';
  const chanson = P.chanson.creer({
    titre: 'Essai',
    lignes: P.chanson.analyserTexte(TEXTE).lignes,
    faux1: 'deuxième toujours ici ouverte',
    faux2: 'dernière jamais ailleurs montrée'
  });

  function etat(actions) {
    return actions.reduce((e, a) => P.jeu.appliquer(e, chanson, a), P.jeu.creer());
  }
  function calculer(actions) {
    return P.affichage.calculer({ chanson, jeu: etat(actions), nbLignes: 2, noir: false, accents: 'tolerant' });
  }

  groupe('Lot 8 : plusieurs passages à trou dans une chanson', () => {
    test('le texte est accepté : plus d\'erreur « deux passages »', () => {
      egal(P.chanson.analyserTexte(TEXTE).erreurs, []);
    });

    test('le fichier .txt est accepté', () => {
      const r = P.formatTxt.lire('# titre: A\n' + TEXTE, 'a.txt');
      egal(r.erreurs, []);
    });

    test('valider : ni erreur ni avertissement sur les passages séparés', () => {
      egal(P.chanson.valider(chanson), { erreurs: [], avertissements: [] });
    });

    test('passages() donne chaque groupe de lignes qui se suivent', () => {
      egal(P.chanson.passages(chanson), [{ debut: 1, fin: 1 }, { debut: 3, fin: 3 }, { debut: 5, fin: 5 }]);
      egal(P.chanson.passage(chanson), { debut: 1, fin: 5 });
    });

    test('passages() regroupe les lignes à trou consécutives', () => {
      const c = P.chanson.creer({ titre: 'B', lignes: P.chanson.analyserTexte('[a] b\n[c]\nclair\n[d]').lignes });
      egal(P.chanson.passages(c), [{ debut: 0, fin: 1 }, { debut: 3, fin: 3 }]);
    });

    test('tous les mots cachés forment un seul jeu (4 mots, une proposition)', () => {
      egal(P.chanson.motsATrouver(chanson).map((m) => m.mot), ['première', 'encore', 'là', 'cachée']);
      vrai(P.chanson.troisPropositionsDisponible(chanson));
      vrai(P.chanson.deuxMotsDisponible(chanson));
    });

    test('défilement : une ligne en clair entre deux passages garde sa ponctuation', () => {
      const a = calculer(['commencer', 'ligneSuivante', 'ligneSuivante']);
      const courante = a.lignes[0];
      egal(courante.index, 2);
      faux(courante.masquer);
      egal(courante.mots.map((m) => m.texte).join(' '), 'ligne en clair, ici');
    });

    test('défilement : les lignes à trou restent masquées', () => {
      const a = calculer(['commencer', 'ligneSuivante', 'ligneSuivante', 'ligneSuivante']);
      vrai(a.lignes[0].masquer);
      vrai(a.lignes[0].mots[0].masque);
    });

    test('étape « Passage à trou » sur une ligne à trou, « défilement » sur une ligne en clair entre deux', () => {
      egal(P.jeu.etape(etat(['commencer', 'ligneSuivante']), chanson), 'trou');
      egal(P.jeu.etape(etat(['commencer', 'ligneSuivante', 'ligneSuivante']), chanson), 'defilement');
      egal(P.jeu.etape(etat(['commencer', 'ligneSuivante', 'ligneSuivante', 'ligneSuivante']), chanson), 'trou');
    });

    test('saisie : seules les lignes qui ont des mots cachés s\'affichent, dans l\'ordre', () => {
      const a = calculer(['commencer', 'ligneSuivante', 'saisir']);
      egal(a.type, 'paroles');
      egal(a.lignes.map((l) => l.index), [1, 3, 5]);
      egal(a.lignes.every((l) => l.role === 'trou'), true);
    });

    test('résultat : tout ou rien sur l\'ensemble des mots cachés', () => {
      const juste = ['commencer', 'ligneSuivante', 'saisir', { type: 'bloquer', mots: ['première', 'encore', 'là', 'cachée'] }, 'reveler'];
      egal(P.jeu.statut(etat(juste), chanson, 'tolerant'), 'bonne');
      const unFaux = ['commencer', 'ligneSuivante', 'saisir', { type: 'bloquer', mots: ['première', 'encore', 'là', 'montrée'] }, 'reveler'];
      egal(P.jeu.statut(etat(unFaux), chanson, 'tolerant'), 'mauvaise');
    });

    test('après la révélation, « Ligne suivante » reprend après le dernier passage', () => {
      const e = etat(['commencer', 'ligneSuivante', 'saisir', { type: 'bloquer', mots: ['a', 'b', 'c', 'd'] }, 'reveler', 'ligneSuivante']);
      egal(e.ligne, 6);
    });

    test('export .txt : chaque passage garde ses crochets', () => {
      const t = P.formatTxt.ecrire(chanson);
      vrai(t.indexOf('une [première] ligne,') >= 0, t);
      vrai(t.indexOf('[encore] et [là]') >= 0, t);
      vrai(t.indexOf('fin [cachée]') >= 0, t);
    });
  });
})();
