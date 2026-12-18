/*
 * Tests du lot 9, version 0.9.0 : la finale du conducteur de la production
 * (décisions du formateur des 17 et 18 décembre 2026, section 16) :
 *   - 4 candidats : manche 1 avec les candidats 1 et 2, manche 2 avec les
 *     candidats 3 et 4 ; à l'écran, seulement les 2 candidats de la manche,
 *     puis les 2 finalistes ;
 *   - « Finale » remplace « La même chanson » dans les points en jeu ;
 *   - finale : chanson imposée, le finaliste qui a le plus de points
 *     commence ; le second ne chante que si l'opérateur le décide ;
 *   - valeur de la finale et « Garder les points des manches » réglables.
 */
if (typeof require === 'function') require('../charger-noyau.js');

(function () {
  'use strict';
  const { groupe, test, egal, vrai, faux } = globalThis.Tests;
  const P = globalThis.Paroles;
  const E = P.emission;
  const F = P.finale;

  /** Émission inventée : 4 candidats, une chanson par manche et par candidat, une chanson de finale. */
  function emission() {
    const em = E.creer();
    E.definirCandidats(em, ['Alice', 'Bruno', 'Chloé', 'David']);
    [['M1', 'Rock'], ['M2', 'Jazz'], ['M3', 'Pop'], ['M4', 'Soul'], ['FIN', 'Finale'], ['FIN2', 'finale']].forEach(([id, theme]) => {
      E.ajouterChanson(em, P.chanson.creer({ id, titre: id, theme, lignes: P.chanson.analyserTexte('mot [un deux]').lignes }));
    });
    return em;
  }

  /** Joue une chanson : candidat, points et résultat notés comme à la révélation. */
  function jouer(em, id, candidat, points, resultat) {
    E.definirEnJeu(em, { candidat, categorie: String(points) });
    E.noterJeu(em, id);
    E.definirEtat(em, id, 'jouee');
    E.definirResultat(em, id, resultat);
  }

  /** Révélation du passage en cours de la finale. */
  function revelerFinale(em, resultat) {
    E.noterJeu(em, em.finale.chanson);
    E.definirEtat(em, em.finale.chanson, 'jouee');
    E.definirResultat(em, em.finale.chanson, resultat);
  }

  groupe('Lot 9 (0.9.0) : candidats de la manche à l\'écran', () => {
    test('par défaut : candidats 1 et 2 ; un seul candidat : lui seul', () => {
      const em = emission();
      egal(E.duo(em), [1, 2]);
      const seul = E.creer();
      E.definirCandidats(seul, ['Solo']);
      egal(E.duo(seul), [1]);
    });

    test('manche 1 : candidats 1 et 2 ; manche 2 : candidats 3 et 4 (s\'il y en a 4)', () => {
      const em = emission();
      egal(E.duoDeManche(em, 1), [1, 2]);
      egal(E.duoDeManche(em, 2), [3, 4]);
      const deux = E.creer();
      egal(E.duoDeManche(deux, 2), [1, 2]);
    });

    test('candidat du rang : 1er ou 2e candidat de la manche à l\'écran', () => {
      const em = emission();
      E.definirDuo(em, [3, 4]);
      egal(E.candidatDuRang(em, 1), 3);
      egal(E.candidatDuRang(em, 2), 4);
    });

    test('duo non valable (candidat retiré, deux fois le même) : retour aux candidats 1 et 2', () => {
      const em = emission();
      E.definirDuo(em, [3, 3]);
      egal(E.duo(em), [1, 2]);
      E.definirDuo(em, [3, 4]);
      E.definirCandidats(em, ['Alice', 'Bruno']);
      egal(E.duo(em), [1, 2]);
    });

    test('scores à l\'écran : seulement les 2 candidats de la manche, dans l\'ordre gauche, droite', () => {
      const em = emission();
      jouer(em, 'M1', 1, 20, 'bonne');
      jouer(em, 'M3', 3, 40, 'bonne');
      jouer(em, 'M4', 4, 50, 'bonne');
      egal(E.scoresAEcran(em).map((s) => [s.nom, s.points]), [['Alice', 20], ['Bruno', 0]]);
      E.definirDuo(em, [3, 4]);
      egal(E.scoresAEcran(em).map((s) => [s.nom, s.points]), [['Chloé', 40], ['David', 50]]);
    });

    test('le duo est gardé dans le fichier d\'émission', () => {
      const em = emission();
      E.definirDuo(em, [3, 4]);
      const relu = P.sauvegarde.lireFichier(P.sauvegarde.versFichier(em, null, '0.9.0', new Date()));
      egal(E.duo(relu.emission), [3, 4]);
    });
  });

  groupe('Lot 9 (0.9.0) : « Finale » remplace « La même chanson »', () => {
    test('les points en jeu : 10 à 50 et « Finale » à valeur saisie', () => {
      egal(P.chanson.CATEGORIES.map((c) => c.code), ['10', '20', '30', '40', '50', 'finale']);
      egal(P.chanson.categorie('finale').libelle, 'Finale');
      egal(P.chanson.categorie('finale').points, null);
    });

    test('une ancienne émission avec « La même chanson » est lue comme « Finale »', () => {
      const em = emission();
      E.definirEnJeu(em, { categorie: 'meme', points: 60 });
      egal(E.enJeu(em).categorie, 'finale');
      egal(E.pointsEnJeu(em), 60);
      em.enJeu = { candidat: 1, categorie: 'meme', points: 30 };
      egal(E.enJeu(em).categorie, 'finale');
      egal(P.chanson.categorie('meme').code, 'finale');
    });
  });

  groupe('Lot 9 (0.9.0) : préparer la finale', () => {
    test('chansons de la finale : thème « Finale » (sans tenir compte des majuscules)', () => {
      egal(F.chansonsDeFinale(emission()), ['FIN', 'FIN2']);
    });

    test('proposition : gagnant de chaque manche, celui qui a le plus de points commence', () => {
      const em = emission();
      jouer(em, 'M1', 1, 20, 'bonne');  // Alice 20, Bruno 0
      jouer(em, 'M3', 3, 30, 'bonne');  // Chloé 30
      jouer(em, 'M4', 4, 50, 'bonne');  // David 50
      const p = F.proposer(em);
      egal(p.chanson, 'FIN');
      egal(p.finalistes, [4, 1]);
      faux(p.egalite);
      egal(p.valeur, 0);
      vrai(p.garderPoints);
    });

    test('égalité dans une manche : finaliste à choisir ; égalité entre finalistes : tirage au sort signalé', () => {
      const em = emission();
      jouer(em, 'M3', 3, 30, 'bonne');
      egal(F.proposer(em).finalistes, [null, 3]); // manche 1 à égalité (0 - 0)
      jouer(em, 'M1', 1, 30, 'bonne');
      const p = F.proposer(em);
      egal(p.finalistes.slice().sort(), [1, 3]);
      vrai(p.egalite);
    });

    test('2 ou 3 candidats : les candidats 1 et 2 sont les finalistes', () => {
      const em = emission();
      E.definirCandidats(em, ['Alice', 'Bruno']);
      jouer(em, 'M2', 2, 40, 'bonne');
      egal(F.proposer(em).finalistes, [2, 1]);
    });

    test('vérification : chanson présente, deux finalistes différents, valeur positive ou nulle', () => {
      const em = emission();
      vrai(F.verifier(em, { chanson: 'FIN', finalistes: [1, 3], valeur: 50 }).ok);
      faux(F.verifier(em, { chanson: 'absente', finalistes: [1, 3], valeur: 50 }).ok);
      faux(F.verifier(em, { chanson: 'FIN', finalistes: [1, 1], valeur: 50 }).ok);
      faux(F.verifier(em, { chanson: 'FIN', finalistes: [1, null], valeur: 50 }).ok);
      faux(F.verifier(em, { chanson: 'FIN', finalistes: [1, 5], valeur: 50 }).ok);
      faux(F.verifier(em, { chanson: 'FIN', finalistes: [1, 3], valeur: -10 }).ok);
    });

    test('préparer : finale à l\'étape « prete », rien ne change dans le jeu', () => {
      const em = emission();
      vrai(F.preparer(em, { chanson: 'FIN', finalistes: [3, 1], valeur: '50', garderPoints: false }));
      egal(em.finale.etape, 'prete');
      egal(em.finale.valeur, 50);
      faux(em.finale.garderPoints);
      egal(em.finale.finalistes, [3, 1]);
      egal(E.duo(em), [1, 2]);
      faux(F.preparer(em, { chanson: 'FIN', finalistes: [3, 3], valeur: 50 }));
      egal(em.finale.finalistes, [3, 1]); // préparation refusée : l'ancienne reste
    });
  });

  groupe('Lot 9 (0.9.0) : déroulé de la finale', () => {
    function prete(garderPoints) {
      const em = emission();
      jouer(em, 'M1', 1, 20, 'bonne');
      jouer(em, 'M4', 4, 50, 'bonne');
      F.preparer(em, { chanson: 'FIN', finalistes: [4, 1], valeur: 100, garderPoints });
      return em;
    }

    test('commencer : 1er finaliste en jeu, catégorie « Finale » à la valeur choisie, finalistes à l\'écran', () => {
      const em = prete(true);
      egal(F.commencer(em), 4);
      egal(em.finale.etape, 'premier');
      egal(E.enJeu(em), { candidat: 4, categorie: 'finale', points: 100 });
      egal(E.duo(em), [4, 1]);
    });

    test('commencer remet la chanson imposée « à venir » (déjà jouée à la générale)', () => {
      const em = prete(true);
      jouer(em, 'FIN', 2, 30, 'bonne');
      F.commencer(em);
      egal(E.etat(em, 'FIN'), 'a_venir');
      egal(E.resultat(em, 'FIN'), null);
      egal(E.scores(em)[1].points, 0);
    });

    test('2e finaliste : seulement après le résultat du 1er ; le 1er garde son résultat', () => {
      const em = prete(true);
      F.commencer(em);
      faux(F.peutPasserAuSecond(em));
      revelerFinale(em, 'mauvaise');
      vrai(F.peutPasserAuSecond(em));
      egal(F.passerAuSecond(em), 1);
      egal(em.finale.etape, 'second');
      egal(em.finale.passages, [{ candidat: 4, resultat: 'mauvaise', points: 100 }]);
      egal(E.enJeu(em).candidat, 1);
      egal(E.etat(em, 'FIN'), 'a_venir');
      egal(E.resultat(em, 'FIN'), null);
      faux(F.peutPasserAuSecond(em));
    });

    test('scores : les points de la finale s\'ajoutent à ceux des manches (bonne réponse seulement)', () => {
      const em = prete(true);
      F.commencer(em);
      revelerFinale(em, 'bonne');
      egal(E.scores(em).map((s) => s.points), [20, 0, 0, 150]);
      F.passerAuSecond(em);
      revelerFinale(em, 'bonne');
      egal(E.scores(em).map((s) => s.points), [120, 0, 0, 150]);
      egal(E.scoresAEcran(em).map((s) => [s.numero, s.points]), [[4, 150], [1, 120]]);
    });

    test('« Garder les points des manches » décoché : à l\'écran, seulement les points de la finale', () => {
      const em = prete(false);
      F.commencer(em);
      egal(E.scoresAEcran(em).map((s) => s.points), [0, 0]);
      revelerFinale(em, 'bonne');
      egal(E.scoresAEcran(em).map((s) => s.points), [100, 0]);
      egal(E.scores(em)[3].points, 150); // le total de l'émission reste juste dans la conduite
    });

    test('jokers du 1er finaliste : restent consommés quand le 2e chante', () => {
      const em = prete(true);
      F.commencer(em);
      em.suivi.FIN.jokers = { deuxMots: 4, troisPropositions: null };
      revelerFinale(em, 'mauvaise');
      F.passerAuSecond(em);
      egal(E.jokersUtilises(em, 4).deuxMots, 1);
      egal(E.jokersUtilises(em, 1).deuxMots, 0);
    });

    test('terminer : possible après un résultat, avec ou sans 2e finaliste', () => {
      const em = prete(true);
      faux(F.peutTerminer(em));
      F.commencer(em);
      faux(F.peutTerminer(em));
      revelerFinale(em, 'bonne');
      vrai(F.peutTerminer(em));
      F.terminer(em);
      egal(em.finale.etape, 'terminee');
      faux(F.peutPasserAuSecond(em));
    });

    test('préparer à nouveau une finale commencée : ses résultats sont effacés', () => {
      const em = prete(true);
      F.commencer(em);
      revelerFinale(em, 'bonne');
      F.passerAuSecond(em);
      revelerFinale(em, 'bonne');
      vrai(F.preparer(em, { chanson: 'FIN', finalistes: [1, 4], valeur: 10 }));
      egal(em.finale.etape, 'prete');
      egal(E.etat(em, 'FIN'), 'a_venir');
      egal(E.scores(em).map((s) => s.points), [20, 0, 0, 50]);
    });

    test('« Remettre les scores à zéro » : la finale revient à l\'étape « prete », sans passage', () => {
      const em = prete(true);
      F.commencer(em);
      revelerFinale(em, 'bonne');
      F.passerAuSecond(em);
      E.remettreAZero(em);
      egal(em.finale.etape, 'prete');
      egal(em.finale.passages, []);
      egal(E.scores(em).map((s) => s.points), [0, 0, 0, 0]);
    });

    test('la finale est gardée dans le fichier d\'émission ; une finale abîmée est ignorée', () => {
      const em = prete(false);
      F.commencer(em);
      revelerFinale(em, 'mauvaise');
      F.passerAuSecond(em);
      const relu = P.sauvegarde.lireFichier(P.sauvegarde.versFichier(em, null, '0.9.0', new Date())).emission;
      egal(relu.finale, em.finale);
      const abime = JSON.parse(P.sauvegarde.versFichier(em, null, '0.9.0', new Date()));
      abime.emission.finale = { chanson: 'absente', finalistes: [1, 2], valeur: 10 };
      egal(P.sauvegarde.lireFichier(JSON.stringify(abime)).emission.finale, null);
    });
  });

  groupe('Lot 9 (0.9.0) : commandes de la finale', () => {
    test('actions du Stream Deck : finale, finaleSecond, finaleFin, sans touche par défaut', () => {
      ['finale', 'finaleSecond', 'finaleFin'].forEach((nom) => {
        const a = P.tableRaccourcis.ACTIONS.find((x) => x.action === nom);
        vrai(!!a, nom);
        egal(a.touches, []);
      });
    });
  });
})();
