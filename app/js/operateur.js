/*
 * Démarrage de l'écran opérateur : état de l'application et lien entre
 * les modules (conduite, éditeur, chanson en cours, pilotage, clavier).
 *
 * Toutes les actions passent par l'objet « app » ci-dessous ; après chaque
 * action, app.rafraichir() redessine l'écran.
 */
(function (racine) {
  'use strict';

  const P = racine.Paroles;

  const app = {
    emission: P.emission.creer(),
    selection: null,     // chanson sélectionnée dans la conduite (pour Modifier, Monter...)
    filtreTheme: '',     // filtre de thème de la conduite ('' : tous les thèmes)
    courante: null,      // chanson chargée pour le direct
    jeu: null,           // état du déroulé de la chanson chargée (module jeu)
    historique: P.jeu.creerHistorique(),
    preferences: P.preferences.creer(),  // modifiables au lot 6
    noir: false,         // bouton « Noir » enfoncé
    scoresAffiches: false, // scores à l'antenne à la place des paroles (bouton « Afficher les scores »)

    /** La chanson chargée, ou null. */
    chansonCourante() {
      return app.courante ? P.emission.trouver(app.emission, app.courante) : null;
    },

    /** Vrai si la chanson chargée a commencé et n'est pas terminée. */
    chansonEnCours() {
      return !!app.jeu && app.jeu.phase !== 'chargee' && !P.jeu.estRevele(app.jeu);
    },

    /** Action de jeu (bouton ou raccourci), mémorisée pour pouvoir l'annuler. */
    action(nom) {
      const chanson = app.chansonCourante();
      if (!chanson) return false;
      // Précisions ajoutées automatiquement : mots des cases, réglage des accents.
      const action = typeof nom === 'string' ? { type: nom } : Object.assign({}, nom);
      if ((action.type === 'bloquer' || action.type === 'validerProposition') && !action.mots) action.mots = P.proposition.lireCases();
      if (action.type === 'basculer') action.accents = app.preferences.accents;
      const nouvelEtat = P.jeu.appliquer(app.jeu, chanson, action);
      if (nouvelEtat === app.jeu) return false; // action impossible à cette étape
      // Au moment où le résultat est révélé, la chanson garde le candidat et
      // les points en jeu (les changer ensuite prépare la chanson suivante).
      if (!P.jeu.estRevele(app.jeu) && P.jeu.estRevele(nouvelEtat)) P.emission.noterJeu(app.emission, chanson.id);
      app.historique.memoriser(app.jeu);
      app.jeu = nouvelEtat;
      // Une action de jeu ramène les paroles à l'antenne : les scores ne
      // peuvent pas rester affichés par oubli pendant une chanson.
      app.scoresAffiches = false;
      app.rafraichir();
      // Après « Saisir la proposition », le curseur est dans la première case ;
      // après « Bloquer », il quitte les cases (les raccourcis R et Maj+R redeviennent actifs).
      if (action.type === 'saisir') P.proposition.donnerFocus(0);
      if (action.type === 'bloquer' && document.activeElement && document.activeElement.classList.contains('case-mot')) {
        document.activeElement.blur();
      }
      // Les cases reprennent ce qui est retenu (utile après « Débloquer »).
      if (action.type === 'debloquer') P.proposition.remplirCases(app.jeu);
      return true;
    },

    /** « Débloquer » : réservé aux erreurs de manipulation, avec confirmation (section 8). */
    async debloquer() {
      const ok = await P.dialogues.confirmer(
        'Débloquer la proposition ?',
        'La proposition redevient modifiable. À n\'utiliser qu\'en cas d\'erreur de manipulation.',
        'Débloquer'
      );
      if (ok) app.action('debloquer');
    },

    /** « Chanson suivante » : charge la chanson qui suit dans la conduite. */
    chansonSuivante() {
      const voisine = P.emission.voisine(app.emission, app.courante, 1, app.filtreTheme);
      if (voisine) app.chargerChanson(voisine);
      else P.dialogues.notifier('C\'était la dernière chanson de la conduite.');
    },

    /** L'état de la chanson chargée dans la conduite suit le déroulé (en cours, jouée + résultat). */
    synchroniserConduite() {
      const chanson = app.chansonCourante();
      if (!chanson || !app.jeu) return;
      // Une chanson déjà jouée, seulement rechargée, garde son résultat (et
      // ses points) tant qu'elle n'a pas recommencé.
      if (app.jeu.phase === 'chargee' && P.emission.etat(app.emission, chanson.id) === 'jouee') return;
      if (P.jeu.estRevele(app.jeu)) {
        P.emission.definirEtat(app.emission, chanson.id, 'jouee');
        P.emission.definirResultat(app.emission, chanson.id, P.jeu.statut(app.jeu, chanson, app.preferences.accents));
      } else {
        P.emission.definirEtat(app.emission, chanson.id, 'en_cours');
        P.emission.definirResultat(app.emission, chanson.id, null);
      }
    },

    /** « Annuler la dernière action » (limité à la chanson en cours). */
    annuler() {
      const precedent = app.historique.annuler();
      if (!precedent) return;
      const avant = app.jeu;
      app.jeu = precedent;
      app.rafraichir();
      // Retour du blocage à la saisie : les cases gardent ce qui était bloqué
      // (y compris ce qui n'avait pas été validé), repéré comme non validé.
      if (app.jeu.phase === 'saisie' && avant.phase === 'bloque') P.proposition.remplirCases(avant);
      else if (app.jeu.proposition) P.proposition.remplirCases(app.jeu);
      app.rafraichir();
    },

    /**
     * Charge une chanson pour le direct. Si une chanson est en cours,
     * demande d'abord une confirmation dans la page (section 11.1).
     */
    async chargerChanson(id) {
      if (!id || id === app.courante) return;
      if (app.chansonEnCours()) {
        const actuelle = app.chansonCourante();
        const ok = await P.dialogues.confirmer(
          'Changer de chanson ?',
          '« ' + actuelle.titre + ' » est en cours. Charger une autre chanson l\'arrête et la remet « à venir ».',
          'Changer de chanson'
        );
        if (!ok) return;
      }
      // La chanson quittée redevient « à venir » si elle n'était pas terminée.
      if (app.courante && P.emission.etat(app.emission, app.courante) === 'en_cours') {
        P.emission.definirEtat(app.emission, app.courante, 'a_venir');
      }
      app.courante = id;
      app.selection = id;
      app.scoresAffiches = false;
      app.jeu = P.jeu.creer();
      app.historique.vider();
      if (P.emission.etat(app.emission, id) !== 'jouee') P.emission.definirEtat(app.emission, id, 'en_cours');
      app.rafraichir();
    },

    /** Remet la chanson chargée au début (après modification dans l'éditeur). */
    rechargerCourante() {
      app.jeu = P.jeu.creer();
      app.historique.vider();
    },

    /**
     * « Arrêter la chanson » : ferme la chanson en cours et vide les écrans.
     * Confirmation dans la page si la chanson a commencé.
     */
    async arreterChanson() {
      const chanson = app.chansonCourante();
      if (!chanson) return;
      if (app.chansonEnCours()) {
        const ok = await P.dialogues.confirmer(
          'Arrêter la chanson ?',
          '« ' + chanson.titre + ' » sera fermée et les écrans de sortie se videront. Elle redeviendra « à venir » dans la conduite.',
          'Arrêter la chanson',
          'danger'
        );
        if (!ok) return;
      }
      if (P.emission.etat(app.emission, chanson.id) === 'en_cours') P.emission.definirEtat(app.emission, chanson.id, 'a_venir');
      app.dechargerChanson();
      app.rafraichir();
      P.dialogues.notifier('Chanson arrêtée.');
    },

    /** Plus aucune chanson chargée (après suppression de la chanson chargée). */
    dechargerChanson() {
      app.courante = null;
      app.jeu = null;
      app.historique.vider();
    },

    /** « Noir » : vide les écrans de sortie ; un second appui réaffiche. */
    basculerNoir() {
      app.noir = !app.noir;
      app.rafraichir();
    },

    /** « Afficher les scores » : les scores remplacent les paroles à l'antenne ; un second appui les retire. */
    basculerScores() {
      app.scoresAffiches = !app.scoresAffiches;
      app.rafraichir();
    },

    /** Raccourcis clavier : même effet que les boutons. */
    executer(action) {
      const chanson = app.chansonCourante();
      const etape = chanson ? P.jeu.etape(app.jeu, chanson) : 'aucune';
      switch (action) {
        case 'ligneSuivante':
        case 'lignePrecedente':
          app.action(action);
          break;
        case 'etapeSuivante':
          if (etape === 'chargee' || etape === 'intro') app.action('commencer');
          else if (chanson && P.jeu.possible(app.jeu, chanson, 'saisir')) app.action('saisir');
          break;
        case 'bloquer':
        case 'reveler':
        case 'corriger':
          app.action(action);
          break;
        case 'chansonPrecedente':
        case 'chansonSuivante': {
          // Seulement quand aucune chanson n'est en cours (décision 8).
          if (etape !== 'aucune' && etape !== 'chargee' && etape !== 'revele' && etape !== 'corrige') {
            P.dialogues.notifier('Flèches haut et bas inactives pendant une chanson : utilisez la conduite.');
            break;
          }
          const voisine = P.emission.voisine(app.emission, app.courante, action === 'chansonSuivante' ? 1 : -1, app.filtreTheme);
          if (voisine) app.chargerChanson(voisine);
          break;
        }
        case 'annuler':
          app.annuler();
          break;
        case 'noir':
          app.basculerNoir();
          break;
        case 'scores':
          app.basculerScores();
          break;
        case 'ouvrirEcran':
          P.sorties.ouvrir();
          break;
        case 'arreter':
          app.arreterChanson();
          break;
        default:
          break;
      }
    },

    /** Redessine tout l'écran (quelques dizaines d'éléments : bien moins de 50 ms). */
    rafraichir() {
      app.synchroniserConduite();
      document.getElementById('nom-emission').textContent = app.emission.nom;
      P.conduite.afficher(app);
      P.chansonEnCours.afficher(app);
      P.pilotage.afficher(app);
      P.proposition.afficher(app);
      const boutonNoir = document.getElementById('btn-noir');
      boutonNoir.classList.toggle('actif', app.noir);
      boutonNoir.title = app.noir ? 'Écrans de sortie au noir : cliquez pour réafficher' : 'Vider tous les écrans de sortie';
      P.conduite.afficherScores(app);
      P.sorties.diffuser(app);
    }
  };

  /* Branchements */
  P.conduite.installer(app);
  P.fichiers.installer(app);
  P.pilotage.installer(app);
  P.proposition.installer(app);
  P.sorties.installer(app);
  P.raccourcis.installer({
    executer: app.executer,
    estBloque: () => P.dialogues.estOuvert() || P.editeur.estOuvert(),
    // Dialogue puis éditeur sont prioritaires sur les raccourcis du jeu.
    avant: (e) => P.dialogues.gererClavier(e) || P.editeur.gererClavier(e)
  });
  P.raccourcis.afficherAideMemoire(document.getElementById('aide-memoire'));

  // Numéro de version, à vérifier avant tout essai (protocole de livraison).
  document.getElementById('version').textContent = 'version ' + P.VERSION;
  document.title = 'Paroles ' + P.VERSION + ' : écran opérateur';

  // Accès pour les tests automatiques de l'interface.
  P.app = app;
  app.rafraichir();
})(typeof globalThis !== 'undefined' ? globalThis : window);
