/*
 * Module « memoire » : ce que l'écran opérateur garde (section 12, lot 6).
 *
 * - Préférences : gardées dans le navigateur, reprises à chaque ouverture
 *   (raccourcis modifiés compris).
 * - Sauvegarde automatique : à chaque action, un instantané de l'émission et
 *   du déroulé ; à l'ouverture, « Reprendre là où on en était ? ».
 * - Fichier d'émission : « Enregistrer l'émission » et « Ouvrir une
 *   émission » (.json) ; rappel quand l'émission a changé depuis le dernier
 *   enregistrement.
 * - Journal : événements horodatés, gardés dans le navigateur, export .csv.
 *
 * Le stockage du navigateur peut être plein ou bloqué : chaque accès est
 * protégé, l'application continue de fonctionner sans lui.
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  const CLES = {
    preferences: 'paroles.preferences',
    sauvegarde: 'paroles.sauvegarde',
    precedente: 'paroles.sauvegarde.precedente',
    journal: 'paroles.journal'
  };

  function lire(cle) {
    try { return localStorage.getItem(cle); } catch (e) { return null; }
  }
  function ecrire(cle, valeur) {
    try { localStorage.setItem(cle, valeur); return true; } catch (e) { return false; }
  }

  let alerteStockage = false; // le message « sauvegarde impossible » n'est montré qu'une fois

  /* ----- Préférences ----- */

  function chargerPreferences() {
    const texte = lire(CLES.preferences);
    if (!texte) return Paroles.preferences.creer();
    try { return Paroles.preferences.normaliser(JSON.parse(texte)); } catch (e) { return Paroles.preferences.creer(); }
  }

  function enregistrerPreferences(prefs) {
    ecrire(CLES.preferences, JSON.stringify(prefs));
  }

  /* ----- Sauvegarde automatique ----- */

  /** Instantané de l'écran opérateur, rangé dans le navigateur. */
  function sauvegarder(app) {
    if (app.repriseEnAttente) return; // ne pas écraser la sauvegarde tant que l'opérateur n'a pas répondu
    if (app.pilote !== true) return;  // mode serveur : seul l'écran qui pilote sauvegarde (lot 7)
    const P = Paroles;
    const enSaisie = app.jeu && app.jeu.phase === 'saisie';
    const actif = document.activeElement;
    const focus = enSaisie && actif && actif.classList && actif.classList.contains('case-mot') ? Number(actif.dataset.index) : null;
    const texte = P.sauvegarde.versInstantane({
      emission: app.emission,
      courante: app.courante,
      jeu: app.jeu,
      historique: app.historique.liste(),
      cases: enSaisie ? P.proposition.lireCases() : null,
      focus,
      noir: app.noir,
      filtreTheme: app.filtreTheme,
      choix: app.choix,
      empreinteEnregistree: app.empreinteEnregistree
    });
    if (!ecrire(CLES.sauvegarde, texte) && !alerteStockage) {
      alerteStockage = true;
      P.dialogues.notifier('Sauvegarde automatique impossible (stockage du navigateur plein ou bloqué) : enregistrez l\'émission dans un fichier.', 'erreur');
    }
  }

  /**
   * À l'ouverture, avant le premier affichage : la sauvegarde à reprendre,
   * ou null. Tant qu'elle attend la réponse de l'opérateur, la sauvegarde
   * automatique est suspendue (sinon l'écran vide l'écraserait).
   */
  function preparerReprise(app) {
    const r = Paroles.sauvegarde.lireInstantane(lire(CLES.sauvegarde));
    if (!r.ok || !Paroles.sauvegarde.aReprendre(r)) return null;
    app.repriseEnAttente = true;
    return r;
  }

  /**
   * Propose de reprendre la sauvegarde trouvée à l'ouverture.
   * « Nouvelle émission » garde quand même l'ancienne sauvegarde de côté.
   */
  async function proposerReprise(app, r) {
    const P = Paroles;
    if (!r) return;
    app.repriseEnAttente = true;
    const quand = new Date(r.date);
    const chanson = r.courante ? r.emission.chansons.find((c) => c.id === r.courante) : null;
    const contenu = document.createElement('div');
    const p = document.createElement('p');
    p.textContent = 'Une émission a été sauvegardée automatiquement le ' + P.journal.date(quand) + ' à ' + P.journal.heure(quand).slice(0, 8) + ' : ' +
      r.emission.chansons.length + ' chanson' + (r.emission.chansons.length > 1 ? 's' : '') +
      (chanson ? ', « ' + chanson.titre + ' » en cours' : '') + '.';
    contenu.appendChild(p);
    const reprendre = await P.dialogues.ouvrir({
      titre: 'Reprendre là où on en était ?',
      message: contenu,
      boutons: [{ libelle: 'Nouvelle émission', valeur: false }, { libelle: 'Reprendre', valeur: true, style: 'principal' }],
      defaut: true,
      annuler: true
    });
    app.repriseEnAttente = false;
    if (reprendre) {
      app.emission = r.emission;
      app.courante = r.courante;
      app.jeu = r.jeu;
      app.historique.remplacer(r.historique);
      app.noir = r.noir;
      app.filtreTheme = r.filtreTheme;
      app.choix = r.choix;
      app.empreinteEnregistree = r.empreinteEnregistree;
      app.selection = r.courante;
      app.rafraichir();
      if (r.cases && app.jeu && app.jeu.phase === 'saisie') {
        P.proposition.remplirCases({ proposition: r.cases });
        app.rafraichir();
        // Le curseur revient dans la case où l'on tapait (retour d'essai 0.6.0) :
        // Ctrl+Z y agit sur la frappe, comme avant le rechargement, et non sur
        // les étapes du jeu.
        P.proposition.donnerFocus(r.focus != null ? r.focus : P.proposition.premiereCaseLibre(), true);
      }
      app.noter('Reprise après rechargement');
      P.dialogues.notifier('Émission reprise.');
    } else {
      ecrire(CLES.precedente, lire(CLES.sauvegarde) || '');
      app.rafraichir();
    }
  }

  /* ----- Journal ----- */

  function chargerJournal() {
    try {
      const j = JSON.parse(lire(CLES.journal) || '[]');
      return Array.isArray(j) ? j : [];
    } catch (e) {
      return [];
    }
  }

  function enregistrerJournal(journal) {
    ecrire(CLES.journal, JSON.stringify(journal));
  }

  /** Fenêtre « Journal » : derniers événements, export .csv, vider. */
  async function ouvrirJournal(app) {
    const P = Paroles;
    const contenu = document.createElement('div');
    contenu.className = 'contenu-journal';
    const resume = document.createElement('p');
    resume.textContent = app.journal.length
      ? app.journal.length + ' événement' + (app.journal.length > 1 ? 's' : '') + ' noté' + (app.journal.length > 1 ? 's' : '') + ' (heure du PC). Les 15 derniers :'
      : 'Aucun événement noté pour l\'instant.';
    contenu.appendChild(resume);
    if (app.journal.length) {
      const table = document.createElement('table');
      table.className = 'table-journal';
      app.journal.slice(-15).reverse().forEach((e) => {
        const tr = document.createElement('tr');
        [P.journal.heure(e.date), e.chanson, e.evenement, e.detail].forEach((t) => {
          const td = document.createElement('td');
          td.textContent = t;
          tr.appendChild(td);
        });
        table.appendChild(tr);
      });
      contenu.appendChild(table);
    }
    const conseil = document.createElement('p');
    conseil.className = 'pref-aide';
    conseil.textContent = 'Conseil de tournage : calez le timecode des caméras sur l\'heure du PC ; le journal donne alors directement les points d\'entrée au montage.';
    contenu.appendChild(conseil);
    const choix = await P.dialogues.ouvrir({
      titre: 'Journal',
      message: contenu,
      boutons: [
        { libelle: 'Vider le journal', valeur: 'vider', style: 'danger' },
        { libelle: 'Fermer', valeur: null },
        { libelle: 'Exporter le journal (.csv)', valeur: 'exporter', style: 'principal' }
      ],
      defaut: 'exporter',
      annuler: null
    });
    if (choix === 'exporter') {
      const nom = 'Journal ' + P.sauvegarde.nomFichier(app.emission.nom).replace(/\.json$/, '.csv');
      // Le BOM est ajouté par l'enregistrement : on le retire du texte du journal.
      const r = await P.fichiers.enregistrerFichier(nom, P.journal.versCsv(app.journal).replace(/^﻿/, ''), 'Journal (CSV)', '.csv', 'text/csv');
      if (r.ok) P.dialogues.notifier('Journal exporté : ' + r.nom + (r.telecharge ? ' (dossier Téléchargements).' : '.'));
    } else if (choix === 'vider') {
      const ok = await P.dialogues.confirmer('Vider le journal ?', 'Tous les événements notés seront effacés. Pensez à l\'exporter avant.', 'Vider', 'danger');
      if (ok) {
        app.journal = P.journal.creer();
        enregistrerJournal(app.journal);
        P.dialogues.notifier('Journal vidé.');
      }
    }
  }

  /* ----- Nouvelle émission ----- */

  /**
   * « Nouvelle émission » (retour d'essai 0.6.0) : conduite, candidats,
   * scores et jokers repartent à zéro ; les préférences et le journal restent.
   * Si l'émission en cours n'est dans aucun fichier, on propose de
   * l'enregistrer d'abord.
   */
  async function nouvelleEmission(app) {
    const P = Paroles;
    if (app.emission.chansons.length) {
      const nonEnregistree = app.aEnregistrer();
      const choix = await P.dialogues.ouvrir({
        titre: 'Nouvelle émission ?',
        message: 'La conduite, les candidats, les scores et les jokers repartent à zéro, et l\'émission s\'appelle « ' + P.emission.nomParDefaut() +
          ' » (modifiable dans « Préférences »). Les préférences et le journal sont gardés.' +
          (nonEnregistree ? ' L\'émission actuelle a des modifications qui ne sont dans aucun fichier.' : ''),
        boutons: nonEnregistree
          ? [
            { libelle: 'Annuler', valeur: null },
            { libelle: 'Enregistrer d\'abord', valeur: 'enregistrer', style: 'principal' },
            { libelle: 'Nouvelle émission sans enregistrer', valeur: 'nouvelle', style: 'danger' }
          ]
          : [{ libelle: 'Annuler', valeur: null }, { libelle: 'Nouvelle émission', valeur: 'nouvelle', style: 'principal' }],
        defaut: nonEnregistree ? 'enregistrer' : 'nouvelle',
        annuler: null
      });
      if (!choix) return;
      if (choix === 'enregistrer') {
        await enregistrerEmission(app);
        if (app.aEnregistrer()) return; // enregistrement annulé : on ne vide rien
      }
    }
    app.emission = app.emissionNeuve(); // nommée « Émission JJ/MM »
    app.dechargerChanson();
    app.selection = null;
    app.selections = [];
    app.filtreTheme = '';
    app.noir = false;
    app.scoresAffiches = false;
    app.nomsAffiches = false;
    app.encartAffiche = false;
    app.choix = null;
    app.empreinteEnregistree = null;
    app.noter('Nouvelle émission');
    app.rafraichir();
    P.dialogues.notifier('Nouvelle émission : la conduite est vide.');
  }

  /* ----- Fichier d'émission ----- */

  /** « Enregistrer l'émission » : un fichier .json (à appeler depuis un clic). */
  async function enregistrerEmission(app) {
    const P = Paroles;
    // Les images de l'habillage voyagent avec l'émission (lot 8).
    const texte = P.sauvegarde.versFichier(app.emission, app.preferences, P.VERSION, null, P.images.pourFichier(app.preferences));
    const r = await P.fichiers.enregistrerFichier(P.sauvegarde.nomFichier(app.emission.nom), texte, 'Émission Paroles', '.json', 'application/json');
    if (!r.ok) return;
    app.empreinteEnregistree = P.sauvegarde.empreinte(app.emission);
    app.noter('Émission enregistrée', r.nom);
    app.rafraichir();
    P.dialogues.notifier('Émission enregistrée : ' + r.nom + (r.telecharge ? ' (dossier Téléchargements).' : '.'));
  }

  /** « Ouvrir une émission » : relit un fichier .json choisi par l'opérateur. */
  async function ouvrirEmission(app, fichier) {
    const P = Paroles;
    let texte;
    try {
      texte = await fichier.text();
    } catch (e) {
      P.dialogues.informer('Lecture impossible', 'Le fichier « ' + fichier.name + ' » n\'a pas pu être lu.');
      return;
    }
    const lu = P.sauvegarde.lireFichier(texte);
    if (!lu.ok) {
      P.dialogues.informer('Fichier refusé', fichier.name + ' : ' + lu.erreurs.join(' '));
      return;
    }
    if (app.emission.chansons.length) {
      const nonEnregistree = app.aEnregistrer();
      const ok = await P.dialogues.confirmer(
        'Remplacer l\'émission en cours ?',
        'L\'émission « ' + fichier.name + ' » (' + lu.emission.chansons.length + ' chansons) remplacera la conduite, les scores et les jokers actuels.' +
          (nonEnregistree ? ' L\'émission actuelle a des modifications qui ne sont dans aucun fichier.' : ''),
        'Ouvrir',
        nonEnregistree ? 'danger' : 'principal'
      );
      if (!ok) return;
    }
    app.emission = lu.emission;
    app.dechargerChanson();
    app.selection = null;
    app.selections = [];
    app.filtreTheme = '';
    app.noir = false;
    app.scoresAffiches = false;
    app.nomsAffiches = false;
    app.encartAffiche = false;
    app.choix = null;
    if (lu.images) {
      for (const donnees of Object.values(lu.images)) await P.images.ajouter(donnees);
    }
    if (lu.preferences) app.appliquerPreferences(lu.preferences);
    app.empreinteEnregistree = P.sauvegarde.empreinte(app.emission);
    app.noter('Émission ouverte', fichier.name);
    app.rafraichir();
    P.dialogues.notifier('Émission ouverte : ' + fichier.name + '.');
  }

  function installer(app) {
    document.getElementById('btn-preferences').addEventListener('click', () => Paroles.preferencesUI.ouvrir(app));
    document.getElementById('btn-journal').addEventListener('click', () => ouvrirJournal(app));
    document.getElementById('btn-enregistrer').addEventListener('click', () => enregistrerEmission(app));
    document.getElementById('btn-nouvelle-emission').addEventListener('click', () => nouvelleEmission(app));
    const champ = document.getElementById('emission-import');
    document.getElementById('btn-ouvrir-emission').addEventListener('click', () => champ.click());
    champ.addEventListener('change', () => {
      if (champ.files.length) ouvrirEmission(app, champ.files[0]);
      champ.value = '';
    });
  }

  Paroles.memoire = {
    CLES, chargerPreferences, enregistrerPreferences, sauvegarder, preparerReprise, proposerReprise,
    chargerJournal, enregistrerJournal, ouvrirJournal, nouvelleEmission, enregistrerEmission, ouvrirEmission, installer
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
