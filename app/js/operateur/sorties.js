/*
 * Module « sorties » (côté opérateur) : ouverture des écrans de sortie,
 * voyants du bandeau, envoi de l'affichage et aperçus (sections 3.1 et 3.2).
 *
 * À chaque changement, l'opérateur envoie l'affichage complet (et pas une
 * différence) : un écran de sortie ne peut donc jamais « dériver », et un
 * écran rouvert se recale dès le premier message.
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  const CLE_SAUVEGARDE = 'paroles.affichage';
  const DELAI_ABSENCE = 2500; // ms sans nouvelle d'un écran : il est considéré fermé

  const etat = {
    app: null,
    liaison: null,
    session: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    seq: 0,
    message: null,
    imagesEnvoyees: new Set(), // empreintes déjà envoyées aux écrans (lot 8)
    fenetres: { 1: null, 2: null },                 // fenêtres ouvertes par cet écran opérateur
    presence: { 1: { vu: 0, plein: false }, 2: { vu: 0, plein: false } }
  };

  /** Vrai si l'écran de sortie n° numero est ouvert. */
  function estOuvert(numero) {
    const f = etat.fenetres[numero];
    return Date.now() - etat.presence[numero].vu < DELAI_ABSENCE || (!!f && !f.closed && etat.presence[numero].vu === 0);
  }

  /** Les deux fenêtres connues (pour l'envoi direct). */
  function fenetres() {
    return [etat.fenetres[1], etat.fenetres[2]];
  }

  /** Encart affiché : points en jeu et nombre de mots à trouver de la chanson chargée, ou null. */
  function encartEnJeu(app, chanson) {
    if (!app.encartAffiche) return null;
    return {
      points: Paroles.emission.pointsEnJeu(app.emission),
      mots: chanson ? Paroles.chanson.motsATrouver(chanson).length : 0
    };
  }

  /** Message « etat » envoyé aux écrans de sortie. */
  function construireMessage(app) {
    const chanson = app.chansonCourante();
    const prefs = app.preferences;
    // Essai en direct des réglages de l'onglet « Habillage » (0.8.2) : les
    // écrans montrent l'habillage en cours de réglage, scores et noms visibles.
    const essai = app.essai;
    const habillage = essai ? essai.habillage : prefs.habillage;
    return {
      type: 'etat',
      session: etat.session,
      seq: ++etat.seq,
      affichage: Paroles.affichage.calculer({
        chanson,
        jeu: app.jeu,
        // On envoie assez de lignes pour l'écran qui en montre le plus ;
        // chaque écran ne garde que celles de son mode.
        nbLignes: Math.max(prefs.nbLignes.prompteur, prefs.nbLignes.incrustation),
        ligneSuivante: prefs.elements.ligneSuivante,
        // Écran titre : artiste, thème, nom du candidat en jeu (éléments affichés, lot 6).
        elements: prefs.elements,
        candidat: Paroles.emission.nomCandidat(app.emission, Paroles.emission.enJeu(app.emission).candidat),
        noir: app.noir,
        accents: prefs.accents,
        textesStatut: prefs.textesStatut
      }),
      // Scores et noms des candidats, sur demande de l'opérateur (0.8.2).
      surimpression: {
        // Lot 9 : seulement les 2 candidats de la manche (puis les finalistes).
        candidats: Paroles.emission.scoresAEcran(app.emission).map((s) => ({ nom: s.nom, points: s.points })),
        scores: !!app.scoresAffiches,
        noms: !!app.nomsAffiches,
        essai: !!essai,
        // Choix du thème (0.8.4) ; pendant le réglage des éléments « Thèmes »
        // et « Chansons » de l'onglet Habillage, un exemple à la place.
        choix: essai && essai.choix ? essai.choix : Paroles.choixTheme.pourEcran(app.choix, app.emission),
        // Encart « points + mots manquants » (0.8.5) : sur demande, ou exemple pendant l'essai.
        encart: essai ? (essai.encart || null) : encartEnJeu(app, chanson)
      },
      // Grille de placement, seulement pendant l'essai en direct.
      aides: { grille: essai && habillage.grille && habillage.grille.visible ? habillage.grille.pas : 0 },
      preferences: {
        ecrans: prefs.ecrans,
        nbLignes: prefs.nbLignes,
        fondIncrustation: prefs.fondIncrustation,
        fondBandeau: essai ? essai.fondBandeau : prefs.fondBandeau,
        fonduTitre: prefs.fonduTitre,
        defilement: prefs.defilement,
        couleurs: prefs.couleurs,   // couleurs du jeu (préférences, lot 6)
        taille: prefs.taille,       // taille du texte : automatique ou fixe
        habillage                   // bandeau, scores et noms de l'incrustation (lot 8) : les images n'y sont qu'en empreinte
      }
    };
  }

  /** Envoie l'affichage en cours aux écrans et met à jour les aperçus. */
  function diffuser(app) {
    // Mode serveur : seul l'écran opérateur qui pilote envoie quelque chose (lot 7).
    if (app.pilote !== true) return;
    // Le menu du fond d'incrustation suit les préférences (modifiables aussi dans « Préférences »).
    const choixFond = document.getElementById('choix-fond');
    if (choixFond.value !== app.preferences.codeFond) choixFond.value = app.preferences.codeFond;
    envoyerImages(app);
    etat.message = construireMessage(app);
    etat.liaison.envoyer(etat.message, fenetres());
    // Copie dans la mémoire du navigateur : un écran rechargé l'affiche aussitôt.
    try { localStorage.setItem(CLE_SAUVEGARDE, JSON.stringify(etat.message)); } catch (e) { /* mémoire pleine ou bloquée */ }
    dessinerApercus();
  }

  /**
   * Images de l'habillage (lot 8) : chacune part une seule fois, avant le
   * premier affichage qui s'en sert ; un écran qui arrive les reçoit toutes.
   */
  function envoyerImages(app) {
    if (!Paroles.images) return;
    const cles = Paroles.images.utilisees(app.preferences, true).concat(app.essai ? Paroles.images.utilisees(app.essai, true) : []);
    cles.forEach((cle) => {
      if (etat.imagesEnvoyees.has(cle)) return;
      const donnees = Paroles.images.obtenir(cle);
      if (!donnees) return;
      etat.liaison.envoyer({ type: 'image', empreinte: cle, donnees }, fenetres());
      etat.imagesEnvoyees.add(cle);
    });
  }

  /** Aperçus en temps réel de chaque écran de sortie, à droite de l'écran opérateur. */
  function dessinerApercus() {
    if (!etat.message) return;
    document.querySelectorAll('[data-apercu-ecran]').forEach((cadre) => {
      const numero = Number(cadre.dataset.apercuEcran);
      const scene = cadre.querySelector('.scene');
      Paroles.renduSortie.dessiner(scene, etat.message, numero);
      Paroles.renduSortie.mettreALEchelle(scene, cadre.clientWidth, cadre.clientHeight);
      const mode = etat.app.preferences.ecrans[numero - 1].mode;
      cadre.parentElement.querySelector('.apercu-nom').textContent = 'Écran ' + numero + ' : ' + mode;
    });
  }

  /** Voyants du bandeau : un par écran de sortie ; un clic ouvre ou ferme cet écran. */
  /** Mode serveur : un écran opérateur qui ne pilotait pas prend la main (lot 7). */
  function prendreLaMain() {
    return fetch('pilote/prendre?client=' + encodeURIComponent(etat.liaison.client), { method: 'POST' })
      .then((r) => r.ok)
      .catch(() => false);
  }

  function majVoyants() {
    const app = etat.app;
    const zone = document.getElementById('voyants');
    [1, 2].forEach((numero) => {
      let voyant = zone.querySelector('[data-ecran="' + numero + '"]');
      if (!voyant) {
        voyant = document.createElement('button');
        voyant.type = 'button';
        voyant.dataset.ecran = String(numero);
        zone.appendChild(voyant);
      }
      const ouvert = estOuvert(numero);
      const plein = ouvert && etat.presence[numero].plein;
      const mode = app.preferences.ecrans[numero - 1].mode;
      const texte = 'Écran ' + numero + ' : ' + (ouvert ? mode + (plein ? ' · plein écran' : ' · fenêtre') : 'fermé');
      if (voyant.textContent !== texte) voyant.textContent = texte;
      voyant.className = 'voyant' + (ouvert ? ' ouvert' : '') + (plein ? ' plein' : '');
      voyant.title = ouvert
        ? (plein ? 'Ouvert en plein écran.' : 'Ouvert, pas en plein écran : double-cliquez dans la fenêtre.') + ' Cliquez ici pour fermer cet écran.'
        : 'Fermé. Cliquez ici pour ouvrir cet écran.';
    });
    document.getElementById('btn-ouvrir-ecran').disabled = estOuvert(1) && estOuvert(2);
  }

  /**
   * Ouvre un écran de sortie : celui demandé (clic sur son voyant) ou la
   * première place libre (bouton « Ouvrir un écran de sortie », F2).
   * Doit être appelé depuis un clic ou une touche (sinon le navigateur bloque la fenêtre).
   */
  function ouvrir(numeroDemande) {
    const numero = numeroDemande || [1, 2].find((n) => !estOuvert(n));
    if (!numero) {
      Paroles.dialogues.notifier('Les 2 écrans de sortie sont déjà ouverts.');
      return;
    }
    const decalage = 40 * numero;
    const fenetre = window.open(
      'sortie.html?ecran=' + numero,
      'paroles-ecran-' + numero,
      'popup=yes,width=960,height=540,left=' + (window.screenX + decalage) + ',top=' + (window.screenY + decalage)
    );
    if (!fenetre) {
      Paroles.dialogues.informer(
        'Fenêtre bloquée',
        'Le navigateur a bloqué l\'ouverture de l\'écran de sortie. Autorisez les fenêtres pop-up pour cette page (icône à droite de la barre d\'adresse), puis recommencez.'
      );
      return;
    }
    etat.fenetres[numero] = fenetre;
    etat.presence[numero] = { vu: 0, plein: false };
    majVoyants();
  }

  /** Ferme l'écran de sortie n° numero (après confirmation dans la page). */
  async function fermer(numero) {
    const ok = await Paroles.dialogues.confirmer(
      'Fermer l\'écran de sortie ' + numero + ' ?',
      'La fenêtre de l\'écran ' + numero + ' sera fermée. Un clic sur son voyant la rouvrira.',
      'Fermer l\'écran',
      'danger'
    );
    if (!ok) return;
    // L'écran se ferme lui-même à la réception du message ; on le ferme aussi
    // directement quand cet écran opérateur l'a ouvert.
    etat.liaison.envoyer({ type: 'fermer', ecran: numero }, fenetres());
    const f = etat.fenetres[numero];
    try { if (f && !f.closed) f.close(); } catch (e) { /* déjà fermée */ }
    etat.fenetres[numero] = null;
    etat.presence[numero] = { vu: 1, plein: false };
    majVoyants();
  }

  /** Messages reçus des écrans de sortie. */
  function recevoir(message, source) {
    const numero = message.ecran === 2 ? 2 : 1;
    if (source && (message.type === 'bonjour' || message.type === 'presence')) etat.fenetres[numero] = source;

    if (message.type === 'bonjour' || message.type === 'presence') {
      etat.presence[numero] = { vu: Date.now(), plein: !!message.pleinEcran };
      // Un écran qui arrive reçoit tout de suite l'affichage en cours.
      if (message.type === 'bonjour' && etat.app) {
        etat.imagesEnvoyees.clear(); // il n'a pas encore les images de l'habillage
        diffuser(etat.app);
      }
      majVoyants();
    } else if (message.type === 'au-revoir') {
      etat.presence[numero] = { vu: 1, plein: false }; // vu très ancien : fermé
      etat.fenetres[numero] = null;
      majVoyants();
    } else if (message.type === 'touche') {
      if (etat.app.pilote === true) Paroles.raccourcis.toucheDistante(message);
    } else if (message.type === 'action') {
      // Commande d'un Stream Deck reçue par le serveur (GET /action/<nom>) : même
      // effet que la touche du raccourci, avec les mêmes garde-fous.
      if (etat.app.pilote === true) Paroles.raccourcis.actionDistante(message.action);
    } else if (message.type === 'pilote') {
      etat.app.definirPilote(!!message.pilote, message.adressePilote);
    }
  }

  function installer(app) {
    etat.app = app;
    etat.liaison = Paroles.liaison.creer(recevoir, { role: 'operateur' });
    // Mode serveur : on attend que le serveur dise si cet écran pilote (lot 7).
    app.modeServeur = etat.liaison.modeServeur;
    app.pilote = etat.liaison.modeServeur ? null : true;
    document.getElementById('btn-ouvrir-ecran').addEventListener('click', () => ouvrir());
    document.getElementById('voyants').addEventListener('click', (e) => {
      const voyant = e.target.closest('[data-ecran]');
      if (!voyant) return;
      const numero = Number(voyant.dataset.ecran);
      if (estOuvert(numero)) fermer(numero);
      else ouvrir(numero);
    });
    document.getElementById('btn-noir').addEventListener('click', () => app.basculerNoir());

    // Fond de l'incrustation : noir, vert, bleu, ou magenta pour une capture par OBS ou vMix.
    const choixFond = document.getElementById('choix-fond');
    Paroles.preferences.FONDS_INCRUSTATION.forEach((f) => choixFond.add(new Option(f.libelle, f.code)));
    choixFond.value = app.preferences.codeFond;
    choixFond.addEventListener('change', () => {
      Paroles.preferences.choisirFond(app.preferences, choixFond.value);
      app.appliquerPreferences(app.preferences); // gardé dans les préférences
    });
    // Les écrans déjà ouverts (écran opérateur rechargé) se signalent tout de suite.
    etat.liaison.envoyer({ type: 'appel' });
    setInterval(majVoyants, 500);
    // Les aperçus suivent la taille de leur cadre.
    if (typeof ResizeObserver === 'function') {
      const observateur = new ResizeObserver(() => dessinerApercus());
      document.querySelectorAll('[data-apercu-ecran]').forEach((cadre) => observateur.observe(cadre));
    }
    majVoyants();
  }

  Paroles.sorties = { installer, diffuser, ouvrir, fermer, estOuvert, prendreLaMain };
})(typeof globalThis !== 'undefined' ? globalThis : window);
