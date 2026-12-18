/*
 * Tests de la 0.4.3 (retours d'essai de la 0.4.2) :
 * - comptage des points par candidat pour toute l'émission (tout ou rien),
 *   « La même chanson » à valeur saisie à la main (« Finale » retirée au lot 5) ;
 * - affichage des scores à l'antenne sur demande ;
 * - chansons sans mots à trouver : importées et modifiables, signalées ;
 * - au résultat, chaque mot faux garde la place de son bon mot : rien ne
 *   bouge quand la correction s'affiche.
 */
if (typeof require === 'function') require('../charger-noyau.js');

(function () {
  'use strict';
  const { groupe, test, egal, vrai, faux } = globalThis.Tests;
  const P = globalThis.Paroles;
  const E = P.emission;

  /** Émission de trois chansons A, B, C et deux candidats. */
  function emission() {
    const em = E.creer();
    E.definirCandidats(em, ['Alice', 'Bruno']);
    ['A', 'B', 'C'].forEach((id) => E.ajouterChanson(em, P.chanson.creer({ id, titre: id })));
    return em;
  }

  /** Joue une chanson : candidat et points en jeu, puis résultat révélé. */
  function jouer(em, id, candidat, categorie, resultat, points) {
    E.definirEnJeu(em, { candidat, categorie, points });
    E.noterJeu(em, id);
    E.definirEtat(em, id, 'jouee');
    E.definirResultat(em, id, resultat);
  }

  const totaux = (em) => E.scores(em).map((s) => s.nom + ' ' + s.points);

  groupe('Comptage des points (retour d\'essai 0.4.2)', () => {
    test('au départ, chaque candidat a 0 point', () => {
      egal(totaux(emission()), ['Alice 0', 'Bruno 0']);
    });

    test('au départ, 10 points sont en jeu ; une ancienne émission sans points en jeu reçoit 10', () => {
      egal(E.pointsEnJeu(E.creer()), 10);
      const ancienne = E.creer();
      ancienne.enJeu = { candidat: 2, categorie: '' };
      egal(E.enJeu(ancienne).categorie, '10');
    });

    test('tout ou rien : une bonne réponse rapporte les points en jeu, une mauvaise 0', () => {
      const em = emission();
      jouer(em, 'A', 1, '20', 'bonne');
      jouer(em, 'B', 2, '40', 'mauvaise');
      jouer(em, 'C', 1, '30', 'bonne');
      egal(totaux(em), ['Alice 50', 'Bruno 0']);
    });

    test('les points sont ceux en jeu au moment du résultat, pas ceux choisis ensuite', () => {
      const em = emission();
      jouer(em, 'A', 1, '20', 'bonne');
      E.definirEnJeu(em, { candidat: 2, categorie: '50' }); // prépare la chanson suivante
      egal(totaux(em), ['Alice 20', 'Bruno 0']);
    });

    test('« Finale » (« La même chanson » avant le lot 9) : la valeur saisie à la main', () => {
      const em = emission();
      jouer(em, 'A', 1, 'meme', 'bonne', 25);
      jouer(em, 'B', 2, 'meme', 'bonne', '100');
      egal(totaux(em), ['Alice 25', 'Bruno 100']);
    });

    test('points en jeu : catégorie ou valeur saisie ; jamais « non précisés »', () => {
      const em = emission();
      E.definirEnJeu(em, { categorie: '30' });
      egal(E.pointsEnJeu(em), 30);
      E.definirEnJeu(em, { categorie: 'meme', points: 80 });
      egal(E.pointsEnJeu(em), 80);
      E.definirEnJeu(em, { categorie: 'meme', points: '' });
      egal(E.pointsEnJeu(em), 0);
      E.definirEnJeu(em, { categorie: '' }); // valeur inconnue : refusée, les points en jeu ne changent pas
      egal(E.enJeu(em).categorie, 'finale'); // « meme » est lu comme « finale » (lot 9)
      E.definirEnJeu(em, { categorie: '40' });
      egal(E.pointsEnJeu(em), 40);
    });

    test('une valeur saisie négative ou invalide compte pour 0', () => {
      const em = emission();
      E.definirEnJeu(em, { categorie: 'meme', points: -5 });
      egal(E.pointsEnJeu(em), 0);
      E.definirEnJeu(em, { categorie: 'meme', points: 'abc' });
      egal(E.pointsEnJeu(em), 0);
    });

    test('« Annuler » après le résultat : la chanson n\'est plus jouée, ses points disparaissent', () => {
      const em = emission();
      jouer(em, 'A', 1, '20', 'bonne');
      E.definirEtat(em, 'A', 'en_cours');
      E.definirResultat(em, 'A', null);
      egal(totaux(em), ['Alice 0', 'Bruno 0']);
    });

    test('une chanson rejouée compte une seule fois, avec son dernier résultat', () => {
      const em = emission();
      jouer(em, 'A', 1, '20', 'bonne');
      jouer(em, 'A', 1, '20', 'mauvaise');
      egal(totaux(em), ['Alice 0', 'Bruno 0']);
    });

    test('ajustement à la main, positif ou négatif, ajouté au total', () => {
      const em = emission();
      jouer(em, 'A', 1, '20', 'bonne');
      E.definirAjustement(em, 1, -5);
      E.definirAjustement(em, 2, '15');
      egal(totaux(em), ['Alice 15', 'Bruno 15']);
      egal(E.ajustement(em, 1), -5);
    });

    test('« Remettre les scores à zéro » : résultats, attributions et ajustements effacés', () => {
      const em = emission();
      jouer(em, 'A', 1, '20', 'bonne');
      jouer(em, 'B', 2, '40', 'bonne');
      E.definirAjustement(em, 1, 10);
      E.definirEtat(em, 'C', 'en_cours');
      E.remettreAZero(em);
      egal(totaux(em), ['Alice 0', 'Bruno 0']);
      egal(E.etat(em, 'A'), 'a_venir');
      egal(E.attribution(em, 'B'), null);
      egal(E.etat(em, 'C'), 'en_cours', 'la chanson en cours reste en cours');
    });

    test('un candidat retiré n\'apparaît plus dans les scores', () => {
      const em = emission();
      E.definirCandidats(em, ['Alice', 'Bruno', 'Chloé']);
      jouer(em, 'A', 3, '20', 'bonne');
      egal(totaux(em), ['Alice 0', 'Bruno 0', 'Chloé 20']);
      E.definirCandidats(em, ['Alice', 'Bruno']);
      egal(totaux(em), ['Alice 0', 'Bruno 0']);
    });
  });

  groupe('Scores à l\'antenne (retour d\'essai 0.4.2, revu en 0.8.2)', () => {
    const chanson = P.chanson.creer({ titre: 'Essai', lignes: P.chanson.analyserTexte('ligne un\nmoi [tous les soirs]').lignes });
    const candidats = [{ nom: 'Alice', points: 50 }, { nom: 'Bruno', points: 0 }];
    const sur = { candidats, scores: true, noms: false };

    test('prompteur : les scores demandés remplacent un écran vide ou le titre', () => {
      const vide = P.affichage.calculer({ chanson: null, jeu: null, noir: false });
      egal(P.affichage.pourEcran(vide, 'prompteur', sur), { noir: false, type: 'scores', scores: candidats });
      const titre = { noir: false, type: 'titre', titre: 'Essai', artiste: '', theme: '', candidat: '' };
      egal(P.affichage.pourEcran(titre, 'prompteur', sur).type, 'scores');
    });

    test('prompteur : jamais à la place des paroles (le candidat garde sa ligne)', () => {
      const jeu = P.jeu.appliquer(P.jeu.creer(), chanson, 'commencer');
      const a = P.affichage.calculer({ chanson, jeu, nbLignes: 2, noir: false });
      egal(P.affichage.pourEcran(a, 'prompteur', sur), a);
    });

    test('incrustation : le contenu ne change pas (les scores sont dans leurs cadres)', () => {
      const vide = P.affichage.calculer({ chanson: null, jeu: null, noir: false });
      egal(P.affichage.pourEcran(vide, 'incrustation', sur), vide);
    });

    test('« Noir » reste prioritaire', () => {
      const vide = P.affichage.calculer({ chanson: null, jeu: null, noir: true });
      egal(P.affichage.pourEcran(vide, 'prompteur', sur).noir, true);
    });

    test('sans la demande, rien ne change', () => {
      const vide = P.affichage.calculer({ chanson: null, jeu: null, noir: false });
      egal(P.affichage.pourEcran(vide, 'prompteur', { candidats, scores: false }), vide);
      egal(P.affichage.pourEcran(vide, 'prompteur', undefined), vide);
    });
  });

  groupe('Chansons sans mots à trouver (retour d\'essai 0.4.2)', () => {
    const sansTrou = ['# titre: Sans trou', 'première ligne', 'deuxième ligne'].join('\n');

    test('un .txt sans crochets est importé, avec un avertissement', () => {
      const r = P.formatTxt.lire(sansTrou, 'sans-trou.txt');
      vrai(r.ok, 'importé');
      vrai(r.avertissements.some((a) => a.texte.indexOf('aucun mot à trouver') >= 0), 'avertissement');
      vrai(P.chanson.sansTrou(r.chanson));
    });

    test('l\'éditeur peut l\'enregistrer : avertissement, pas erreur', () => {
      const c = P.chanson.creer({ titre: 'A', lignes: P.chanson.analyserTexte('pas de trou').lignes });
      const v = P.chanson.valider(c);
      egal(v.erreurs, []);
      vrai(v.avertissements.some((a) => a.indexOf('Aucun mot à trouver') === 0));
    });

    test('une chanson avec trou n\'est pas « sans trou »', () => {
      faux(P.chanson.sansTrou(P.chanson.creer({ titre: 'A', lignes: P.chanson.analyserTexte('moi [ici]').lignes })));
    });

    test('elle se déroule jusqu\'au bout, sans saisie possible', () => {
      const c = P.formatTxt.lire(sansTrou, 'sans-trou.txt').chanson;
      let jeu = P.jeu.appliquer(P.jeu.creer(), c, 'commencer');
      egal(jeu.ligne, 0);
      jeu = P.jeu.appliquer(jeu, c, 'ligneSuivante');
      egal(jeu.ligne, 1);
      faux(P.jeu.possible(jeu, c, 'saisir'));
      egal(P.affichage.calculer({ chanson: c, jeu, nbLignes: 2, noir: false }).lignes.map((l) => l.index), [1]);
    });

    test('elle s\'exporte telle quelle, sans crochets', () => {
      const c = P.formatTxt.lire(sansTrou, 'sans-trou.txt').chanson;
      vrai(P.formatTxt.ecrire(c).indexOf('première ligne\r\ndeuxième ligne') >= 0, 'fin de ligne Windows');
      faux(P.formatTxt.ecrire(c).indexOf('[') >= 0, 'aucun crochet');
    });
  });

  groupe('Mots faux : la place du bon mot est réservée (retour d\'essai 0.4.2)', () => {
    const chanson = P.chanson.creer({ titre: 'Essai', lignes: P.chanson.analyserTexte('ligne un\nmoi [tous les soirs]').lignes });
    function affichage(actions) {
      const jeu = actions.reduce((e, a) => P.jeu.appliquer(e, chanson, a), P.jeu.creer());
      return P.affichage.calculer({ chanson, jeu, nbLignes: 2, noir: false, accents: 'tolerant' });
    }
    const AVANT = ['commencer', 'ligneSuivante', 'saisir', { type: 'bloquer', mots: ['tous', '', 'matins'] }, 'reveler'];
    const motsDuTrou = (a) => a.lignes.flatMap((l) => l.mots).filter((m) => m.etat !== 'normal');

    test('résultat : chaque mot faux réserve la place de son bon mot (caché)', () => {
      const mots = motsDuTrou(affichage(AVANT));
      egal(mots[0].reserve, undefined, 'mot juste : rien à réserver');
      egal(mots[1].reserve, { texte: 'les', masque: false });
      egal(mots[2].reserve, { texte: 'soirs', masque: false });
    });

    test('correction : le bon mot réserve la place du mot faux, les largeurs ne changent pas', () => {
      const mots = motsDuTrou(affichage(AVANT.concat(['corriger'])));
      egal(mots[1], { texte: 'les', masque: false, etat: 'corrige', reserve: { texte: '___', masque: true } });
      egal(mots[2], { texte: 'soirs', masque: false, etat: 'corrige', reserve: { texte: 'matins', masque: false } });
    });
  });
})();
