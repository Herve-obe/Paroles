/*
 * Tests du lot 4 : ce que montrent les écrans de sortie pendant la saisie
 * (jaune, après validation), le blocage (bleu), le résultat (vert et rouge),
 * la correction (bons mots en vert) et le statut (sections 6, 8 et 9).
 */
if (typeof require === 'function') require('../charger-noyau.js');

(function () {
  'use strict';
  const { groupe, test, egal, vrai, faux } = globalThis.Tests;
  const P = globalThis.Paroles;

  const chanson = P.chanson.creer({
    titre: 'Essai',
    lignes: P.chanson.analyserTexte('ligne un\nmoi [tous les soirs],\n[été] ligne\nligne après').lignes
  });

  function etat(actions) {
    return actions.reduce((e, a) => P.jeu.appliquer(e, chanson, a), P.jeu.creer());
  }
  function calculer(actions) {
    return P.affichage.calculer({ chanson, jeu: etat(actions), nbLignes: 2, noir: false, accents: 'tolerant' });
  }
  const SAISIE = ['commencer', 'ligneSuivante', 'saisir'];
  const valider = (mots) => ({ type: 'validerProposition', mots });
  const bloquer = (mots) => ({ type: 'bloquer', mots });
  const motsDuTrou = (a) => a.lignes.flatMap((l) => l.mots).filter((m) => m.etat !== 'normal');

  groupe('Saisie, blocage, résultat et correction sur les écrans de sortie', () => {
    test('de la saisie à la révélation : toutes les lignes du trou ensemble (décision 4)', () => {
      const a = calculer(SAISIE);
      egal(a.lignes.map((l) => l.index), [1, 2]);
      egal(a.lignes.map((l) => l.role), ['trou', 'trou']);
    });

    test('saisie lancée après le trou : les lignes du trou sont affichées', () => {
      egal(calculer(['commencer', 'ligneSuivante', 'ligneSuivante', 'ligneSuivante', 'saisir']).lignes.map((l) => l.index), [1, 2]);
    });

    test('avant validation, rien de la proposition n\'est montré : des « _ »', () => {
      egal(motsDuTrou(calculer(SAISIE)).map((m) => m.etat), ['vide', 'vide', 'vide', 'vide']);
    });

    test('proposition validée : mots en jaune, cases vides en « _ »', () => {
      egal(motsDuTrou(calculer(SAISIE.concat([valider(['tous', '', 'matins', ''])]))), [
        { texte: 'tous', masque: false, etat: 'propose' },
        { texte: '___', masque: true, etat: 'vide' },
        { texte: 'matins', masque: false, etat: 'propose' },
        { texte: '___', masque: true, etat: 'vide' }
      ]);
    });

    test('bloqué : la proposition passe en bleu', () => {
      const a = calculer(SAISIE.concat([bloquer(['tous', '', '', ''])]));
      egal(motsDuTrou(a)[0], { texte: 'tous', masque: false, etat: 'bloque' });
      egal(motsDuTrou(a)[1].etat, 'vide');
    });

    test('résultat (R) : justes en vert (bon mot), faux en rouge, cases vides en « _ » rouges', () => {
      const a = calculer(SAISIE.concat([bloquer(['TOUS', '', 'matins', 'ete']), 'reveler']));
      egal(motsDuTrou(a), [
        { texte: 'tous', masque: false, etat: 'juste' },
        { texte: '___', masque: true, etat: 'faux', reserve: { texte: 'les', masque: false } },
        { texte: 'matins', masque: false, etat: 'faux', reserve: { texte: 'soirs', masque: false } },
        { texte: 'été', masque: false, etat: 'juste' }
      ]);
    });

    test('au résultat, le bon mot d\'un mot faux n\'est pas affiché : il réserve seulement sa place', () => {
      const mots = motsDuTrou(calculer(SAISIE.concat([bloquer(['tous', '', 'matins', '']), 'reveler'])));
      egal(mots.map((m) => m.texte), ['tous', '___', 'matins', '_'.repeat(3)]);
    });

    test('avant le résultat, le bon mot n\'est jamais envoyé', () => {
      const texte = JSON.stringify(calculer(SAISIE.concat([bloquer(['tous', '', 'matins', ''])])));
      faux(texte.indexOf('soirs') >= 0, 'soirs');
      faux(texte.indexOf('"les"') >= 0, 'les');
    });

    test('correction (Maj+R) : les mots faux sont remplacés par le bon mot, en vert', () => {
      const a = calculer(SAISIE.concat([bloquer(['tous', '', 'matins', 'été']), 'reveler', 'corriger']));
      egal(motsDuTrou(a), [
        { texte: 'tous', masque: false, etat: 'juste' },
        { texte: 'les', masque: false, etat: 'corrige', reserve: { texte: '___', masque: true } },
        { texte: 'soirs', masque: false, etat: 'corrige', reserve: { texte: 'matins', masque: false } },
        { texte: 'été', masque: false, etat: 'juste' }
      ]);
    });

    test('jamais de statut à l\'écran : les couleurs des mots suffisent (retour d\'essai 0.4.1)', () => {
      egal(calculer(SAISIE.concat([bloquer(['tous', 'les', 'soirs', 'ete']), 'reveler'])).statut, undefined, 'tout juste');
      egal(calculer(SAISIE.concat([bloquer(['tous', '', '', '']), 'reveler'])).statut, undefined, 'un mot faux');
      egal(calculer(SAISIE.concat([bloquer(['tous', '', '', '']), 'reveler', 'corriger'])).statut, undefined, 'correction');
    });

    test('après la révélation, « Ligne suivante » reprend les paroles normales', () => {
      const a = calculer(SAISIE.concat([bloquer(['', '', '', '']), 'reveler', 'ligneSuivante']));
      egal(a.lignes.map((l) => l.index), [3]);
      egal(a.lignes[0].role, 'courante');
      egal(a.statut, undefined);
    });
  });

  groupe('Préférences du lot 4', () => {
    test('accents tolérants, plus de délai de correction ni de textes de statut', () => {
      const p = P.preferences.creer();
      egal(p.accents, 'tolerant');
      egal(p.delaiCorrection, undefined);
      egal(p.textesStatut, undefined);
    });

    test('fonds d\'incrustation proposés : noir, vert, bleu, magenta (découpe OBS / vMix)', () => {
      egal(P.preferences.FONDS_INCRUSTATION.map((f) => f.code), ['noir', 'vert', 'bleu', 'magenta']);
      egal(P.preferences.fondIncrustation('magenta').couleur, '#ff00ff');
    });

    test('sur un fond bleu, le bandeau passe en gris anthracite (pour ne pas être découpé)', () => {
      egal(P.preferences.fondIncrustation('bleu').bandeau, '#2b2f36');
      egal(P.preferences.fondIncrustation('noir').bandeau, '#14213d');
    });
  });
})();
