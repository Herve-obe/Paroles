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

  /** Une émission neuve, nommée « Émission JJ/MM » (retour d'essai 0.6.1). */
  function emissionNeuve() {
    const em = P.emission.creer();
    em.nom = P.emission.nomParDefaut();
    return em;
  }

  const app = {
    emission: emissionNeuve(),
    emissionNeuve,
    selection: null,     // chanson active dans la conduite (pour Modifier, Monter...)
    selections: [],      // chansons sélectionnées (Maj+clic, Ctrl+clic) : pour Supprimer et Exporter
    ancre: null,         // point de départ d'un Maj+clic
    filtreTheme: '',     // filtre de thème de la conduite ('' : tous les thèmes)
    courante: null,      // chanson chargée pour le direct
    jeu: null,           // état du déroulé de la chanson chargée (module jeu)
    historique: P.jeu.creerHistorique(),
    preferences: P.memoire.chargerPreferences(), // gardées dans le navigateur (lot 6)
    journal: P.memoire.chargerJournal(),         // événements horodatés (section 12)
    empreinteEnregistree: null, // empreinte de l'émission au dernier « Enregistrer » ou « Ouvrir »
    repriseEnAttente: false,    // la question « Reprendre ? » est posée : pas de sauvegarde automatique
    noir: false,         // bouton « Noir » enfoncé
    modeServeur: false,  // page ouverte depuis Paroles-serveur (lot 7)
    pilote: true,        // cet écran opérateur pilote (mode serveur : un seul pilote)
    scoresAffiches: false, // scores à l'antenne (bouton « Afficher les scores », touche S)
    nomsAffiches: false,   // noms des candidats à l'antenne (bouton « Afficher les noms », touche N ; 0.8.2)
    encartAffiche: false,  // encart « points + mots manquants » (bouton « Afficher l'encart », touche P ; 0.8.5)
    essai: null,           // préférences en cours de réglage, montrées en direct (onglet « Habillage », 0.8.2)
    choix: null,           // choix du thème préparé (module choixTheme, 0.8.4) ; null : rien de préparé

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
      if ((action.type === 'bloquer' || action.type === 'validerProposition' || action.type === 'jokerDeuxMots') && !action.mots) {
        action.mots = P.proposition.lireCases();
      }
      if (action.type === 'basculer') action.accents = app.preferences.accents;
      // Jokers (lot 5) : décomptés au candidat en jeu, dans la limite de ses jokers.
      if (action.type === 'jokerDeuxMots' || action.type === 'jokerTroisPropositions') {
        const type = action.type === 'jokerDeuxMots' ? 'deuxMots' : 'troisPropositions';
        if (app.jokersRestants()[type] <= 0) {
          P.dialogues.notifier('Plus de joker de ce type pour ce candidat.', 'erreur');
          return false;
        }
        action.candidat = P.emission.enJeu(app.emission).candidat;
        if (action.type === 'jokerTroisPropositions' && !action.ordre) action.ordre = P.jeu.tirerOrdre();
      }
      const nouvelEtat = P.jeu.appliquer(app.jeu, chanson, action);
      if (nouvelEtat === app.jeu) return false; // action impossible à cette étape
      // Journal (section 12) : chanson lancée, passage à trou, jokers, blocage, résultat…
      P.journal.evenementsDeLAction(app.jeu, nouvelEtat, action, chanson, {
        accents: app.preferences.accents,
        points: P.emission.pointsEnJeu(app.emission)
      }).forEach((e) => app.noter(e.evenement, e.detail));
      // Au moment où le résultat est révélé, la chanson garde le candidat et
      // les points en jeu (les changer ensuite prépare la chanson suivante).
      if (!P.jeu.estRevele(app.jeu) && P.jeu.estRevele(nouvelEtat)) P.emission.noterJeu(app.emission, chanson.id);
      app.historique.memoriser(app.jeu);
      app.jeu = nouvelEtat;
      // « Afficher le titre » ou « Commencer » retire le choix du thème de l'écran (0.8.4).
      if ((action.type === 'afficherTitre' || action.type === 'commencer') && app.choix && app.choix.etape !== 'pret') {
        app.choix = P.choixTheme.appliquer(app.choix, { type: 'retirer' });
        app.noter('Choix du thème retiré de l\'écran');
      }
      // Depuis la 0.8.2, les scores ne cachent plus les paroles (cadres à part
      // dans l'incrustation ; sur le prompteur, jamais à la place d'une ligne) :
      // ils restent à l'antenne jusqu'à ce que l'opérateur les retire.
      app.rafraichir();
      // Après « Saisir la proposition », le curseur est dans la première case ;
      // après « Bloquer », il quitte les cases (les raccourcis R et Maj+R redeviennent actifs).
      if (action.type === 'saisir') P.proposition.donnerFocus(0);
      if (action.type === 'jokerDeuxMots') P.proposition.donnerFocus(P.proposition.premiereCaseLibre());
      if (action.type === 'bloquer' && document.activeElement && document.activeElement.classList.contains('case-mot')) {
        document.activeElement.blur();
      }
      // Les cases reprennent ce qui est retenu (utile après « Débloquer »).
      if (action.type === 'debloquer') P.proposition.remplirCases(app.jeu);
      return true;
    },

    /**
     * Note un événement dans le journal, avec la chanson chargée et le
     * candidat en jeu (heure du PC).
     */
    noter(evenement, detail) {
      const chanson = app.chansonCourante();
      app.journal = P.journal.ajouter(app.journal, {
        evenement,
        detail,
        chanson: chanson ? chanson.titre : '',
        candidat: P.emission.nomCandidat(app.emission, P.emission.enJeu(app.emission).candidat)
      });
      P.memoire.enregistrerJournal(app.journal);
    },

    /** Applique de nouvelles préférences (fenêtre « Préférences », fichier d'émission) et les garde. */
    appliquerPreferences(prefs) {
      app.preferences = P.preferences.normaliser(prefs);
      P.raccourcis.definirTable(app.preferences.raccourcis);
      P.memoire.enregistrerPreferences(app.preferences);
      app.rafraichir();
      // Les images de l'habillage qui ne servent plus sont oubliées (lot 8).
      if (app.imagesChargees) P.images.nettoyer(app.preferences);
    },

    /** L'émission a-t-elle changé depuis le dernier enregistrement dans un fichier ? */
    aEnregistrer() {
      if (!app.emission.chansons.length) return false;
      return P.sauvegarde.empreinte(app.emission) !== app.empreinteEnregistree;
    },

    /**
     * Mode serveur (lot 7) : le serveur dit si cet écran pilote. Un écran qui
     * ne pilote pas est recouvert d'un message et n'envoie rien aux écrans.
     */
    definirPilote(pilote, adressePilote) {
      const avant = app.pilote;
      app.pilote = pilote;
      document.getElementById('non-pilote').hidden = pilote;
      document.getElementById('non-pilote-texte').textContent = 'L\'écran opérateur ' +
        (adressePilote ? 'du poste ' + adressePilote + ' ' : '') + 'pilote déjà cette émission.';
      if (pilote && avant !== true) {
        app.noter('Écran opérateur pilote');
        app.rafraichir(); // les écrans de sortie reçoivent aussitôt l'affichage de ce pilote
      }
    },

    /** « Prendre la main » (mode serveur), après confirmation. */
    async prendreLaMain() {
      const ok = await P.dialogues.confirmer(
        'Prendre la main ?',
        'Cet écran opérateur pilotera l\'émission et l\'autre ne pourra plus rien envoyer aux écrans. ' +
          'À n\'utiliser que si l\'autre écran est fermé ou son PC en panne.',
        'Prendre la main',
        'danger'
      );
      if (!ok) return;
      if (!(await P.sorties.prendreLaMain())) P.dialogues.informer('Impossible de prendre la main', 'Le serveur ne répond pas : vérifiez que Paroles-serveur est lancé, puis rechargez la page.');
    },

    /** Jokers restants du candidat en jeu (section 7.3). */
    jokersRestants() {
      return P.emission.jokersRestants(app.emission, P.emission.enJeu(app.emission).candidat, app.preferences.jokers);
    },

    /**
     * Joker « 2 mots » (section 7.1) : les 2 mots proposés par défaut sont
     * cochés ; l'opérateur peut en choisir d'autres avant de confirmer.
     */
    async jokerDeuxMots() {
      const chanson = app.chansonCourante();
      if (!chanson || !P.jeu.possible(app.jeu, chanson, 'jokerDeuxMots')) return;
      const mots = P.proposition.lireCases();
      const defaut = P.jeu.casesDeuxMots(app.jeu, chanson, mots);
      const bons = P.chanson.motsATrouver(chanson);
      const contenu = document.createElement('div');
      contenu.className = 'choix-joker';
      const aide = document.createElement('p');
      aide.textContent = 'Les 2 mots cochés vont s\'afficher en vert et leurs cases seront verrouillées. ' +
        'Cocher un autre mot décoche le plus ancien des deux.';
      contenu.appendChild(aide);
      bons.forEach((m, k) => {
        const label = document.createElement('label');
        const coche = document.createElement('input');
        coche.type = 'checkbox';
        coche.dataset.index = String(k);
        coche.checked = defaut.indexOf(k) >= 0;
        coche.disabled = (app.jeu.joker || []).indexOf(k) >= 0;
        const texte = String(mots[k] || '').trim();
        label.append(coche, document.createTextNode(' Mot ' + (k + 1) + ' : « ' + m.mot + ' »' + (texte ? ' (case : ' + texte + ')' : ' (case vide)')));
        contenu.appendChild(label);
      });
      // Mots cochés, du plus ancien au plus récent : jamais plus de 2 (retour d'essai 0.5.0).
      let choix = defaut.slice();
      const coches = () => choix.slice().sort((a, b) => a - b);
      const attente = P.dialogues.ouvrir({
        titre: 'Joker 2 mots',
        message: contenu,
        boutons: [{ libelle: 'Annuler', valeur: false }, { libelle: 'Révéler ces 2 mots', valeur: true, style: 'principal' }],
        defaut: true,
        annuler: false
      });
      // Le bouton de confirmation n'est actif qu'avec exactement 2 mots cochés.
      const confirmer = document.querySelector('#dialogue .actions button.principal');
      contenu.addEventListener('change', (e) => {
        if (!e.target.dataset || e.target.dataset.index === undefined) return;
        choix = P.jeu.cocherDeuxMots(choix, Number(e.target.dataset.index));
        contenu.querySelectorAll('input[type="checkbox"]').forEach((c) => {
          if (!c.disabled) c.checked = choix.indexOf(Number(c.dataset.index)) >= 0;
        });
        confirmer.disabled = choix.length !== 2;
      });
      if (!(await attente)) return;
      const cases = coches();
      if (cases.length === 2) app.action({ type: 'jokerDeuxMots', mots, cases });
    },

    /**
     * « Rejouer la chanson » (section 10) : la chanson repart du début, sans
     * proposition. Avant, on choisit quoi faire des jokers qu'elle a utilisés.
     */
    async rejouer() {
      const chanson = app.chansonCourante();
      if (!chanson || !app.jeu) return;
      const jokers = P.jeu.jokersDe(app.jeu);
      const utilises = [jokers.deuxMots && '« 2 mots »', jokers.troisPropositions && '« 2 propositions »'].filter(Boolean);
      let choix = 'rendre';
      if (utilises.length) {
        const defaut = app.preferences.rejouerJokers === 'garder' ? 'garder' : 'rendre';
        choix = await P.dialogues.ouvrir({
          titre: 'Rejouer la chanson ?',
          message: '« ' + chanson.titre + ' » va repartir du début, sans proposition. Jokers utilisés sur cette chanson : ' +
            utilises.join(' et ') + '. Que faire de ces jokers ?',
          boutons: [
            { libelle: 'Annuler', valeur: null },
            { libelle: 'Garder les jokers consommés', valeur: 'garder', style: defaut === 'garder' ? 'principal' : '' },
            { libelle: 'Rendre les jokers', valeur: 'rendre', style: defaut === 'rendre' ? 'principal' : '' }
          ],
          defaut,
          annuler: null
        });
      } else {
        const ok = await P.dialogues.confirmer('Rejouer la chanson ?',
          '« ' + chanson.titre + ' » va repartir du début, sans proposition. Aucun joker n\'a été utilisé.', 'Rejouer');
        choix = ok ? 'rendre' : null;
      }
      if (!choix) return;
      P.emission.rejouerJokers(app.emission, chanson.id, choix);
      app.noter('Chanson rejouée', utilises.length ? (choix === 'garder' ? 'jokers gardés comme consommés' : 'jokers rendus') : '');
      // Le résultat (et ses points) s'efface jusqu'à la nouvelle révélation.
      P.emission.definirEtat(app.emission, chanson.id, 'en_cours');
      P.emission.definirResultat(app.emission, chanson.id, null);
      app.jeu = P.jeu.creer();
      app.historique.vider();
      app.rafraichir();
      P.dialogues.notifier('Chanson remise au début' + (utilises.length ? (choix === 'garder' ? ' : jokers gardés comme consommés.' : ' : jokers rendus.') : '.'));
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
      // Jokers utilisés sur la chanson : « Annuler » un joker le rend aussitôt.
      P.emission.noterJokers(app.emission, chanson.id, app.jeu);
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
      app.noter('Annulation de la dernière action', 'étape : ' + P.jeu.etape(precedent, app.chansonCourante()));
      app.rafraichir();
      // Retour du blocage à la saisie : les cases gardent ce qui était bloqué
      // (y compris ce qui n'avait pas été validé), repéré comme non validé.
      const jokerAnnule = app.jeu.phase === 'saisie' && avant.phase === 'saisie' &&
        (avant.joker || []).length > (app.jeu.joker || []).length;
      if (app.jeu.phase === 'saisie' && avant.phase === 'bloque') P.proposition.remplirCases(avant);
      // Joker « 2 mots » annulé : seules ses cases sont rendues, la frappe des autres reste.
      else if (jokerAnnule) P.proposition.remplirCases(app.jeu, (avant.joker || []).filter((k) => (app.jeu.joker || []).indexOf(k) < 0));
      // Validation annulée pendant la saisie (retour d'essai 0.6.2) : les écrans
      // reviennent à la proposition d'avant, mais les cases gardent ce qui est
      // tapé, repéré comme non validé : rien n'est effacé.
      else if (app.jeu.phase === 'saisie' && avant.phase === 'saisie') { /* cases inchangées */ }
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
      app.jeu = P.jeu.creer();
      app.historique.vider();
      if (P.emission.etat(app.emission, id) !== 'jouee') P.emission.definirEtat(app.emission, id, 'en_cours');
      app.noter('Chanson chargée');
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
      app.noter('Chanson arrêtée');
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
      app.noter(app.noir ? 'Noir' : 'Fin du noir');
      app.rafraichir();
    },

    /** « Afficher les scores » : cadres des scores à l'antenne ; un second appui les retire. */
    basculerScores() {
      app.scoresAffiches = !app.scoresAffiches;
      app.noter(app.scoresAffiches ? 'Scores à l\'antenne' : 'Scores retirés de l\'antenne');
      app.rafraichir();
    },

    /** « Afficher les noms » (0.8.2) : noms des candidats à l'antenne ; un second appui les retire. */
    basculerNoms() {
      app.nomsAffiches = !app.nomsAffiches;
      app.noter(app.nomsAffiches ? 'Noms des candidats à l\'antenne' : 'Noms des candidats retirés de l\'antenne');
      app.rafraichir();
    },

    /** « Afficher l'encart » (0.8.5) : points en jeu et mots manquants à l'antenne ; un second appui le retire. */
    basculerEncart() {
      app.encartAffiche = !app.encartAffiche;
      app.noter(app.encartAffiche ? 'Encart points et mots à l\'antenne' : 'Encart retiré de l\'antenne');
      app.rafraichir();
    },

    /**
     * Étape du choix du thème (0.8.4) : bouton, raccourci ou Stream Deck.
     * « Choisir » charge aussi la chanson dans le jeu ; si l'opérateur refuse
     * d'arrêter la chanson en cours, rien ne change.
     */
    async actionChoix(action) {
      const C = P.choixTheme;
      if (!app.choix) {
        P.dialogues.notifier('Préparez d\'abord le choix du thème (« Préparer… » dans la conduite).', 'erreur');
        return false;
      }
      if (!C.possible(app.choix, action)) return false;
      const nouveau = C.appliquer(app.choix, action);
      if (action.type === 'choisir') {
        const id = C.chansonChoisie(nouveau);
        if (!P.emission.trouver(app.emission, id)) {
          P.dialogues.notifier('Cette chanson n\'est plus dans la conduite.', 'erreur');
          return false;
        }
        await app.chargerChanson(id);
        if (app.courante !== id) return false; // changement de chanson refusé
        // En jeu (0.8.5) : points du thème et candidat dont c'est le tour.
        const points = C.pointsDuTheme(nouveau);
        const candidat = P.emission.candidatDuRang(app.emission, C.candidatDuTour(nouveau)); // lot 9 : candidats de la manche
        P.emission.definirEnJeu(app.emission, Object.assign(
          points ? { categorie: String(points) } : {},
          candidat <= app.emission.candidats.length ? { candidat } : {}
        ));
        const attendus = points ? C.MOTS_PAR_POINTS[points] : null;
        const chanson = app.chansonCourante();
        const n = chanson ? P.chanson.motsATrouver(chanson).length : 0;
        if (attendus && n !== attendus) {
          P.dialogues.notifier('« ' + chanson.titre + ' » a ' + n + ' mot' + (n > 1 ? 's' : '') + ' à trouver ; la production en demande ' + attendus + ' à ' + points + ' points.');
        }
      }
      const ancien = app.choix;
      app.choix = nouveau;
      const t = nouveau.designe !== null ? nouveau.themes[nouveau.designe].nom : '';
      const notes = {
        envoyer: ['Choix du thème à l\'écran', nouveau.themes.map((x) => x.nom).join(', ')],
        retirer: ['Choix du thème retiré de l\'écran', nouveau.joues.length > ancien.joues.length ? 'thème joué : ' + ancien.themes[ancien.designe].nom : ''],
        rendre: ['Thème remis en jeu', nouveau.themes[action.theme] ? nouveau.themes[action.theme].nom : ''],
        designer: ['Thème désigné', t],
        valider: ['Thème validé', t],
        choisir: ['Chanson choisie', t],
        retour: ['Choix du thème : étape précédente', '']
      };
      app.noter(notes[action.type][0], notes[action.type][1]);
      app.rafraichir();
      return true;
    },

    /**
     * « Commencer la finale » (lot 9) : charge la chanson imposée, met le 1er
     * finaliste en jeu (catégorie « Finale » à la valeur choisie) et les
     * finalistes à l'écran. Si l'opérateur refuse d'arrêter la chanson en
     * cours, rien ne change.
     */
    async finaleCommencer() {
      const F = P.finale;
      const f = app.emission.finale;
      if (!f) {
        P.dialogues.notifier('Préparez d\'abord la finale (« Préparer la finale… »).', 'erreur');
        return false;
      }
      if (!P.emission.trouver(app.emission, f.chanson)) {
        P.dialogues.notifier('La chanson imposée n\'est plus dans la conduite : préparez la finale à nouveau.', 'erreur');
        return false;
      }
      if (F.enCours(app.emission)) {
        const ok = await P.dialogues.confirmer('Recommencer la finale ?',
          'La finale a déjà commencé. La recommencer efface ses résultats (1er et 2e finalistes).', 'Recommencer la finale', 'danger');
        if (!ok) return false;
      }
      if (app.courante === f.chanson) {
        if (app.chansonEnCours()) {
          const ok = await P.dialogues.confirmer('Commencer la finale ?',
            'La chanson imposée est en cours : elle va repartir du début pour le 1er finaliste.', 'Commencer la finale');
          if (!ok) return false;
        }
      } else {
        await app.chargerChanson(f.chanson);
        if (app.courante !== f.chanson) return false; // changement de chanson refusé
      }
      const premier = F.commencer(app.emission);
      P.emission.definirEtat(app.emission, f.chanson, 'en_cours');
      app.jeu = P.jeu.creer();
      app.historique.vider();
      if (app.choix && app.choix.etape !== 'pret') app.choix = P.choixTheme.appliquer(app.choix, { type: 'retirer' });
      const nom = P.emission.nomCandidat(app.emission, premier);
      app.noter('Finale commencée', nom + ' chante en premier ; finale : ' + f.valeur + ' points');
      app.rafraichir();
      P.dialogues.notifier('Finale : ' + nom + ' chante en premier. La chanson imposée est chargée.');
      return true;
    },

    /** « Faire chanter le 2e finaliste » (lot 9) : la même chanson repart du début pour lui. */
    finaleSecond() {
      const F = P.finale;
      if (!F.peutPasserAuSecond(app.emission)) {
        P.dialogues.notifier('Le 2e finaliste chante après le résultat du 1er (finale commencée, résultat révélé).', 'erreur');
        return false;
      }
      const id = app.emission.finale.chanson;
      const premier = P.emission.attribution(app.emission, id);
      const second = F.passerAuSecond(app.emission);
      if (app.courante !== id) {
        app.courante = id;
        app.selection = id;
      }
      P.emission.definirEtat(app.emission, id, 'en_cours');
      app.jeu = P.jeu.creer();
      app.historique.vider();
      const nom = P.emission.nomCandidat(app.emission, second);
      app.noter('Finale : 2e finaliste', nom + (premier ? ' ; résultat du 1er gardé' : ''));
      app.rafraichir();
      P.dialogues.notifier('Finale : au tour de ' + nom + '. La chanson repart du début, sans la proposition du 1er finaliste.');
      return true;
    },

    /** « Terminer la finale » (lot 9) : après un résultat. */
    finaleTerminer() {
      const F = P.finale;
      if (!F.terminer(app.emission)) {
        P.dialogues.notifier('La finale se termine après un résultat révélé.', 'erreur');
        return false;
      }
      const texte = F.resultats(app.emission).map((r) => P.emission.nomCandidat(app.emission, r.candidat) + ' : ' +
        (r.resultat === 'bonne' ? 'bonne réponse' : 'mauvaise réponse')).join(' ; ');
      app.noter('Finale terminée', texte);
      app.rafraichir();
      P.dialogues.notifier('Finale terminée. ' + texte + '.');
      return true;
    },

    /** « Envoyer à l'écran » / « Retirer de l'écran » (touche T). */
    basculerChoix() {
      if (!app.choix) return app.actionChoix({ type: 'envoyer' });
      return app.actionChoix({ type: app.choix.etape === 'pret' ? 'envoyer' : 'retirer' });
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
        case 'noms':
          app.basculerNoms();
          break;
        case 'encart':
          app.basculerEncart();
          break;
        case 'choixTheme':
          app.basculerChoix();
          break;
        case 'choix1':
        case 'choix2':
        case 'choix3':
        case 'choix4': {
          const a = P.choixTheme.actionDuNumero(app.choix, Number(action.slice(-1)));
          if (a) app.actionChoix(a);
          else if (!app.choix) app.actionChoix({ type: 'envoyer' }); // message « Préparez d'abord… »
          break;
        }
        case 'validerTheme':
          app.actionChoix({ type: 'valider' });
          break;
        case 'retourChoix':
          app.actionChoix({ type: 'retour' });
          break;
        case 'manche1':
        case 'manche2':
          P.choixThemeUI.chargerManche(app, action === 'manche1' ? 1 : 2);
          break;
        case 'finale':
          app.finaleCommencer();
          break;
        case 'finaleSecond':
          app.finaleSecond();
          break;
        case 'finaleFin':
          app.finaleTerminer();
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
      const prefs = app.preferences;
      // Le nom appartient à l'émission (il voyage dans le fichier d'émission).
      const nom = document.getElementById('nom-emission');
      nom.textContent = app.emission.nom;
      nom.hidden = !prefs.elements.nomEmission;
      // Éléments affichés (préférences) : aide-mémoire, aperçus.
      document.querySelector('.aide-memoire').hidden = !prefs.elements.aideMemoire;
      document.querySelector('.apercus').hidden = !prefs.elements.apercus;
      P.raccourcis.afficherAideMemoire(document.getElementById('aide-memoire'));
      // Rappel : émission modifiée depuis le dernier enregistrement du fichier.
      const enregistrer = document.getElementById('btn-enregistrer');
      const aEnregistrer = app.aEnregistrer();
      enregistrer.classList.toggle('a-enregistrer', aEnregistrer);
      enregistrer.title = aEnregistrer
        ? 'Modifications pas encore enregistrées dans un fichier d\'émission : cliquez pour enregistrer (.json)'
        : 'Enregistrer toute l\'émission dans un fichier (.json)';
      P.conduite.afficher(app);
      P.chansonEnCours.afficher(app);
      P.pilotage.afficher(app);
      P.proposition.afficher(app);
      const boutonNoir = document.getElementById('btn-noir');
      boutonNoir.classList.toggle('actif', app.noir);
      boutonNoir.title = app.noir ? 'Écrans de sortie au noir : cliquez pour réafficher' : 'Vider tous les écrans de sortie';
      P.conduite.afficherScores(app);
      P.choixThemeUI.afficher(app);
      P.finaleUI.afficher(app);
      app.afficherJokers();
      P.sorties.diffuser(app);
      P.memoire.sauvegarder(app); // sauvegarde automatique à chaque action (section 12)
    },

    /** Jokers restants du candidat en jeu, à droite de l'écran opérateur. */
    afficherJokers() {
      const r = app.jokersRestants();
      const candidat = P.emission.nomCandidat(app.emission, P.emission.enJeu(app.emission).candidat);
      document.getElementById('titre-jokers').textContent = 'Jokers de ' + candidat;
      document.getElementById('jokers-restants').textContent = '« 2 mots » : ' + r.deuxMots + ' · « 2 propositions » : ' + r.troisPropositions;
    }
  };

  /* Branchements */
  P.conduite.installer(app);
  P.fichiers.installer(app);
  P.pilotage.installer(app);
  P.proposition.installer(app);
  P.choixThemeUI.installer(app);
  P.finaleUI.installer(app);
  P.sorties.installer(app);
  P.raccourcis.installer({
    executer: app.executer,
    estBloque: () => P.dialogues.estOuvert() || P.editeur.estOuvert() || P.preferencesUI.estOuvert() || app.pilote !== true,
    // Dialogue, éditeur puis préférences sont prioritaires sur les raccourcis du jeu ;
    // un écran qui ne pilote pas (mode serveur) n'agit sur rien.
    avant: (e) => P.dialogues.gererClavier(e) || P.editeur.gererClavier(e) || P.preferencesUI.gererClavier(e) || app.pilote !== true
  });
  P.raccourcis.definirTable(app.preferences.raccourcis);
  P.memoire.installer(app);
  // Mode serveur (lot 7) : repère dans le bandeau, et « Prendre la main ».
  document.getElementById('mode-serveur').hidden = !app.modeServeur;
  document.getElementById('btn-prendre-main').addEventListener('click', () => app.prendreLaMain());

  // Numéro de version, à vérifier avant tout essai (protocole de livraison).
  document.getElementById('version').textContent = 'version ' + P.VERSION;
  document.title = 'Paroles ' + P.VERSION + ' : écran opérateur';

  // Accès pour les tests automatiques de l'interface.
  P.app = app;
  // Après un rechargement accidentel : « Reprendre là où on en était ? » (section 12).
  // La sauvegarde est lue avant le premier affichage, qui ne doit pas l'écraser.
  const reprise = P.memoire.preparerReprise(app);
  app.rafraichir();
  P.memoire.proposerReprise(app, reprise);
  // Images de l'habillage (lot 8) : lues dans la base du navigateur, puis
  // envoyées aux écrans de sortie avec l'affichage en cours.
  P.images.charger().then(() => {
    app.imagesChargees = true;
    app.rafraichir();
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
