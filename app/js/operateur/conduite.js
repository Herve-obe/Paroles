/*
 * Module « conduite » : liste des chansons de l'émission, à gauche de
 * l'écran opérateur (section 3.1), et ses boutons.
 *
 * Sélection (lot 5, demande du formateur) : un clic sélectionne une
 * chanson ; Maj+clic ajoute toutes les chansons entre la dernière cliquée
 * et celle-ci ; Ctrl+clic ajoute ou retire une chanson. « Supprimer » et
 * « Exporter » agissent sur toute la sélection ; « Modifier », « Charger »,
 * « Monter » et « Descendre » demandent une seule chanson.
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  /** Libellé des points : « 20 points », « Finale (80 points) »… ('' pour une ancienne chanson sans points notés). */
  function libellePoints(code, points) {
    const c = Paroles.chanson.categorie(code);
    if (!c) return '';
    return c.points === null && points ? c.libelle + ' (' + points + ' points)' : c.libelle;
  }

  /** Pastille des chansons sans mots à trouver (importées pour être complétées). */
  function pastilleSansTrou() {
    const p = document.createElement('span');
    p.className = 'pastille-sans-trou';
    p.textContent = 'sans trou';
    p.title = 'Aucun mot à trouver : marquez-les avec « Modifier » avant de jouer cette chanson.';
    return p;
  }

  /**
   * Affiche la conduite, classée par thème (ordre alphabétique, sans thème à
   * la fin ; dans un thème, l'ordre choisi à la main), avec le filtre de thème.
   */
  /**
   * Remet la sélection d'accord avec la conduite : chansons supprimées
   * retirées ; une sélection faite ailleurs (import, chargement, éditeur)
   * par app.selection devient la seule chanson sélectionnée.
   */
  function normaliserSelection(app) {
    const em = app.emission;
    const existe = (id) => Paroles.emission.index(em, id) >= 0;
    app.selections = (app.selections || []).filter(existe);
    if (app.selection != null && !existe(app.selection)) app.selection = null;
    if (app.selection != null && app.selections.indexOf(app.selection) < 0) app.selections = [app.selection];
    if (app.selection == null) app.selection = app.selections.length ? app.selections[app.selections.length - 1] : null;
    if (app.ancre == null || !existe(app.ancre)) app.ancre = app.selection;
  }

  /** Clic dans la conduite : simple, Maj+clic (plage) ou Ctrl+clic (ajoute ou retire). */
  function cliquer(app, id, e) {
    const P = Paroles;
    if (e.shiftKey && app.ancre) {
      app.selections = P.emission.plage(app.emission, app.ancre, id, app.filtreTheme);
      app.selection = id; // l'ancre ne bouge pas : un autre Maj+clic repart d'elle
    } else if (e.ctrlKey || e.metaKey) {
      const i = app.selections.indexOf(id);
      if (i >= 0) app.selections.splice(i, 1);
      else app.selections.push(id);
      app.selection = i >= 0 ? (app.selections[app.selections.length - 1] || null) : id;
      app.ancre = id;
    } else {
      app.selections = [id];
      app.selection = id;
      app.ancre = id;
    }
  }

  /** Chansons sélectionnées, dans l'ordre de la conduite affichée. */
  function selectionnees(app) {
    normaliserSelection(app);
    const ordre = Paroles.emission.ordreAffiche(app.emission, '');
    return app.selections.slice().sort((a, b) => ordre.indexOf(a) - ordre.indexOf(b));
  }

  function afficher(app) {
    const P = Paroles;
    const em = app.emission;
    const liste = document.getElementById('liste-conduite');
    liste.textContent = '';
    normaliserSelection(app);

    document.getElementById('conduite-compte').textContent =
      em.chansons.length + ' chanson' + (em.chansons.length > 1 ? 's' : '');
    afficherFiltre(app);

    if (!em.chansons.length) {
      const vide = document.createElement('li');
      vide.className = 'liste-vide';
      vide.textContent = 'Aucune chanson. Importez les fichiers .txt de l\'émission (« Importer un dossier ») ou cliquez sur « Nouvelle chanson ».';
      liste.appendChild(vide);
    }

    let themeCourant = null;
    P.emission.ordreAffiche(em, app.filtreTheme).forEach((id) => {
      const chanson = P.emission.trouver(em, id);
      const theme = (chanson.theme || '').trim();
      if (theme !== themeCourant) {
        // En-tête de thème
        const entete = document.createElement('li');
        entete.className = 'groupe-theme';
        entete.textContent = theme || 'Sans thème';
        liste.appendChild(entete);
        themeCourant = theme;
      }

      const li = document.createElement('li');
      li.dataset.id = chanson.id;
      if (app.selections.indexOf(chanson.id) >= 0) li.classList.add('selectionnee');
      if (chanson.id === app.courante) li.classList.add('chargee');

      const titre = document.createElement('span');
      titre.className = 'conduite-titre';
      titre.textContent = chanson.titre || '(sans titre)';
      titre.title = chanson.titre + (chanson.artiste ? ' (' + chanson.artiste + ')' : '');

      const etat = P.emission.etat(em, chanson.id);
      const badge = document.createElement('span');
      badge.className = 'etat etat-' + etat;
      const resultat = P.emission.resultat(em, chanson.id);
      badge.textContent = P.emission.LIBELLES_ETAT[etat] + (etat === 'jouee' && resultat ? ' · ' + (resultat === 'bonne' ? 'bonne réponse' : 'mauvaise réponse') : '');
      if (etat === 'jouee' && resultat) badge.classList.add('resultat-' + resultat);

      // Détails : l'artiste, puis, pour une chanson jouée, le candidat et les points.
      // Une chanson sans mots à trouver porte la pastille « sans trou » (retour d'essai 0.4.2).
      const details = document.createElement('span');
      details.className = 'conduite-details';
      if (P.chanson.sansTrou(chanson)) details.appendChild(pastilleSansTrou());
      const morceaux = [chanson.artiste];
      const joue = P.emission.attribution(em, chanson.id);
      if (joue) morceaux.push(P.emission.nomCandidat(em, joue.candidat), libellePoints(joue.categorie, joue.points));
      details.appendChild(document.createTextNode(morceaux.filter(Boolean).join(' · ')));

      li.append(titre, badge, details);
      liste.appendChild(li);
    });

    mettreAJourBoutons(app);
  }

  /** Filtre de thème : tous, un thème, ou les chansons sans thème. */
  function afficherFiltre(app) {
    const P = Paroles;
    const select = document.getElementById('filtre-theme');
    const themes = P.emission.themes(app.emission);
    const sansTheme = app.emission.chansons.some((c) => !(c.theme || '').trim());
    const valeurs = [''].concat(themes, sansTheme ? [P.emission.SANS_THEME] : []);
    // Un thème disparu (chanson supprimée ou modifiée) : retour à « Tous les thèmes ».
    if (valeurs.indexOf(app.filtreTheme) < 0) app.filtreTheme = '';
    select.textContent = '';
    select.add(new Option('Tous les thèmes', ''));
    themes.forEach((t) => select.add(new Option(t, t)));
    if (sansTheme) select.add(new Option('Sans thème', P.emission.SANS_THEME));
    select.value = app.filtreTheme;
  }

  /** Menus « Candidat » et « Points » en jeu : choisis d'abord, indépendamment des chansons. */
  function afficherEnJeu(app) {
    const P = Paroles;
    const em = app.emission;
    const selectCandidat = document.getElementById('en-jeu-candidat');
    const selectPoints = document.getElementById('en-jeu-points');
    selectCandidat.textContent = '';
    em.candidats.forEach((nom, i) => selectCandidat.add(new Option(nom, String(i + 1))));
    if (!selectPoints.options.length) {
      P.chanson.CATEGORIES.forEach((c) => selectPoints.add(new Option(c.libelle, c.code)));
    }
    const enJeu = P.emission.enJeu(em);
    selectCandidat.value = String(enJeu.candidat);
    selectPoints.value = enJeu.categorie;
    // « Finale » : la valeur se saisit à la main.
    const categorie = P.chanson.categorie(enJeu.categorie);
    const champValeur = document.getElementById('en-jeu-valeur');
    document.getElementById('en-jeu-valeur-champ').hidden = !(categorie && categorie.points === null);
    if (document.activeElement !== champValeur) champValeur.value = enJeu.points ? String(enJeu.points) : '';
  }

  /** Scores de toute l'émission, sous « En jeu », et état du bouton « Afficher les scores ». */
  function afficherScores(app) {
    const P = Paroles;
    const liste = document.getElementById('scores-liste');
    liste.textContent = '';
    // Lot 9 : les 2 candidats de la manche (ceux qui vont à l'écran) sont repérés.
    const duo = P.emission.duo(app.emission);
    P.emission.scores(app.emission).forEach((s) => {
      const el = document.createElement('span');
      el.dataset.candidat = String(s.numero);
      if (app.emission.candidats.length > 2 && duo.indexOf(s.numero) >= 0) {
        el.className = 'a-ecran';
        el.title = 'Candidat de la manche : son score et son nom vont à l\'écran';
      }
      el.append(document.createTextNode(s.nom + ' '));
      const points = document.createElement('strong');
      points.textContent = String(s.points);
      el.appendChild(points);
      liste.appendChild(el);
    });
    afficherDuo(app);
    const bouton = document.getElementById('btn-scores');
    bouton.classList.toggle('actif', !!app.scoresAffiches);
    bouton.textContent = app.scoresAffiches ? 'Retirer les scores' : 'Afficher les scores';
    bouton.title = app.scoresAffiches
      ? 'Les scores sont à l\'antenne : cliquez pour les retirer'
      : 'Afficher les scores : cadres des scores sur l\'incrustation ; sur le prompteur, à la place d\'un écran vide ou du titre';
    const noms = document.getElementById('btn-noms');
    noms.classList.toggle('actif', !!app.nomsAffiches);
    noms.textContent = app.nomsAffiches ? 'Retirer les noms' : 'Afficher les noms';
    noms.title = app.nomsAffiches
      ? 'Les noms des candidats sont à l\'antenne : cliquez pour les retirer'
      : 'Afficher les noms des candidats sur l\'écran d\'incrustation';
    const encart = document.getElementById('btn-encart');
    encart.classList.toggle('actif', !!app.encartAffiche);
    encart.textContent = app.encartAffiche ? 'Retirer l\'encart' : 'Afficher l\'encart';
    encart.title = app.encartAffiche
      ? 'L\'encart des points et des mots manquants est à l\'antenne : cliquez pour le retirer'
      : 'Afficher l\'encart des points en jeu et du nombre de mots manquants sur l\'écran d\'incrustation (touche P)';
  }

  /**
   * Candidats à l'écran (lot 9), visible avec plus de 2 candidats : candidats
   * 1 et 2 (manche 1), 3 et 4 (manche 2), les finalistes. Réglé tout seul par
   * « Manche 1 », « Manche 2 » et « Commencer la finale ».
   */
  function afficherDuo(app) {
    const P = Paroles;
    const em = app.emission;
    const champ = document.getElementById('scores-duo-champ');
    const select = document.getElementById('scores-duo');
    champ.hidden = em.candidats.length <= 2;
    if (champ.hidden) return;
    const nom = (n) => P.emission.nomCandidat(em, n);
    const choix = [[1, 2]];
    if (em.candidats.length >= 4) choix.push([3, 4]);
    if (em.finale) choix.push(em.finale.finalistes.slice());
    const actuel = P.emission.duo(em);
    if (!choix.some((d) => d.join() === actuel.join())) choix.push(actuel);
    select.textContent = '';
    const vus = [];
    choix.forEach((d) => {
      if (vus.indexOf(d.join()) >= 0) return;
      vus.push(d.join());
      const finale = em.finale && d.join() === em.finale.finalistes.join();
      select.add(new Option((finale ? 'Finalistes : ' : '') + nom(d[0]) + ' et ' + nom(d[1]), d.join()));
    });
    select.value = actuel.join();
  }

  /**
   * « Candidats et scores… » : noms (et nombre, de 1 à 4), ajustement des
   * scores à la main, remise à zéro, dans une fenêtre de la page.
   */
  async function modifierCandidats(app) {
    const P = Paroles;
    const em = app.emission;
    const scores = P.emission.scores(em);
    const contenu = document.createElement('div');
    contenu.className = 'liste-candidats';
    const aide = document.createElement('p');
    aide.textContent = 'De 1 à 4 candidats. Laissez un nom vide pour retirer ce candidat (les derniers seulement). ' +
      'L\'ajustement ajoute (ou retire, avec un signe moins) des points à la main.';
    contenu.appendChild(aide);
    const entete = document.createElement('div');
    entete.className = 'ligne-candidat entete';
    ['', 'Nom', 'Score', 'Ajustement', 'Jokers restants'].forEach((t) => {
      const s = document.createElement('span');
      s.textContent = t;
      entete.appendChild(s);
    });
    contenu.appendChild(entete);
    for (let n = 1; n <= 4; n += 1) {
      const ligne = document.createElement('label');
      ligne.className = 'ligne-candidat';
      const numero = document.createElement('span');
      numero.textContent = 'Candidat ' + n;
      const champ = document.createElement('input');
      champ.dataset.candidat = String(n);
      champ.maxLength = 40;
      champ.value = em.candidats[n - 1] || '';
      const score = document.createElement('span');
      score.className = 'score-actuel';
      score.textContent = scores[n - 1] ? String(scores[n - 1].points) : '';
      const ajustement = document.createElement('input');
      ajustement.type = 'number';
      ajustement.step = '1';
      ajustement.dataset.ajustement = String(n);
      ajustement.value = P.emission.ajustement(em, n) ? String(P.emission.ajustement(em, n)) : '';
      ajustement.placeholder = '0';
      const jokers = document.createElement('span');
      jokers.className = 'jokers-candidat';
      if (n <= em.candidats.length) {
        const r = P.emission.jokersRestants(em, n, app.preferences.jokers);
        jokers.textContent = '2 mots : ' + r.deuxMots + ' · 2 prop. : ' + r.troisPropositions;
      }
      ligne.append(numero, champ, score, ajustement, jokers);
      contenu.appendChild(ligne);
    }
    const choix = await P.dialogues.ouvrir({
      titre: 'Candidats et scores',
      message: contenu,
      boutons: [
        { libelle: 'Remettre les scores à zéro', valeur: 'zero', style: 'danger' },
        { libelle: 'Réinitialiser les jokers', valeur: 'jokers' },
        { libelle: 'Annuler', valeur: false },
        { libelle: 'Enregistrer', valeur: true, style: 'principal' }
      ],
      defaut: true,
      annuler: false
    });
    if (choix === 'zero') {
      await remettreAZero(app);
      return;
    }
    if (choix === 'jokers') {
      await reinitialiserJokers(app);
      return;
    }
    if (!choix) return;
    const noms = Array.from(contenu.querySelectorAll('input[data-candidat]')).map((c) => c.value.trim());
    while (noms.length > 1 && !noms[noms.length - 1]) noms.pop(); // les derniers noms vides sont retirés
    P.emission.definirCandidats(em, noms);
    contenu.querySelectorAll('input[data-ajustement]').forEach((c) => {
      const n = Number(c.dataset.ajustement);
      P.emission.definirAjustement(em, n, n <= em.candidats.length ? c.value : 0);
    });
    app.rafraichir();
    P.dialogues.notifier('Candidats et scores enregistrés.');
  }

  /** « Réinitialiser les jokers » (section 10) : chaque candidat retrouve ses jokers de départ. */
  async function reinitialiserJokers(app) {
    const P = Paroles;
    const depart = app.preferences.jokers;
    const ok = await P.dialogues.confirmer(
      'Réinitialiser les jokers ?',
      'Chaque candidat retrouve ses jokers de départ (« 2 mots » : ' + depart.deuxMots + ', « 2 propositions » : ' + depart.troisPropositions +
        '). Les scores et les résultats sont gardés.',
      'Réinitialiser'
    );
    if (!ok) return;
    P.emission.reinitialiserJokers(app.emission);
    app.noter('Jokers réinitialisés');
    app.rafraichir();
    P.dialogues.notifier('Jokers réinitialisés.');
  }

  /** « Remettre les scores à zéro » (avant le tournage, après la générale), avec confirmation. */
  async function remettreAZero(app) {
    const P = Paroles;
    const ok = await P.dialogues.confirmer(
      'Remettre les scores à zéro ?',
      'Tous les scores reviennent à 0 : les résultats et les ajustements sont effacés, toutes les chansons redeviennent « à venir » ' +
        '(la chanson en cours reste en cours) et chaque candidat retrouve ses jokers. Les chansons et les noms des candidats sont gardés.',
      'Remettre à zéro',
      'danger'
    );
    if (!ok) return;
    P.emission.remettreAZero(app.emission);
    app.noter('Scores remis à zéro');
    app.rafraichir();
    P.dialogues.notifier('Scores remis à zéro.');
  }

  /** Active seulement les boutons qui ont un sens pour la sélection. */
  function mettreAJourBoutons(app) {
    afficherEnJeu(app);
    const P = Paroles;
    const em = app.emission;
    normaliserSelection(app);
    const nombre = app.selections.length;
    const une = nombre === 1 && P.emission.index(em, app.selection) >= 0; // une seule chanson
    const plusieurs = 'Une seule chanson à la fois (plusieurs sont sélectionnées)';
    const boutons = {
      modifier: document.getElementById('btn-modifier'),
      charger: document.getElementById('btn-charger'),
      monter: document.getElementById('btn-monter'),
      descendre: document.getElementById('btn-descendre'),
      supprimer: document.getElementById('btn-supprimer'),
      exporter: document.getElementById('btn-exporter')
    };
    boutons.modifier.disabled = !une;
    boutons.charger.disabled = !une || app.selection === app.courante;
    // Monter / Descendre : à l'intérieur du thème de la chanson.
    boutons.monter.disabled = !une || !P.emission.peutDeplacer(em, app.selection, -1);
    boutons.descendre.disabled = !une || !P.emission.peutDeplacer(em, app.selection, 1);
    ['modifier', 'charger', 'monter', 'descendre'].forEach((nom) => { boutons[nom].title = nombre > 1 ? plusieurs : ''; });
    boutons.supprimer.disabled = !nombre;
    boutons.exporter.disabled = !nombre;
    boutons.supprimer.textContent = nombre > 1 ? 'Supprimer (' + nombre + ')' : 'Supprimer';
    boutons.exporter.textContent = nombre > 1 ? 'Exporter les ' + nombre + ' chansons' : 'Exporter la chanson';
    document.getElementById('conduite-compte').textContent =
      em.chansons.length + ' chanson' + (em.chansons.length > 1 ? 's' : '') + (nombre > 1 ? ' · ' + nombre + ' sélectionnées' : '');
  }

  /** Branche les clics de la conduite. */
  function installer(app) {
    const P = Paroles;
    const liste = document.getElementById('liste-conduite');

    // Clic : sélectionner ; double-clic : charger.
    // Le clic ne redessine pas la liste (seulement la surbrillance et les
    // boutons) : sinon le second clic d'un double-clic tomberait sur un
    // élément neuf et le double-clic ne serait pas reconnu.
    liste.addEventListener('click', (e) => {
      const li = e.target.closest('li[data-id]');
      if (!li) return;
      cliquer(app, li.dataset.id, e);
      liste.querySelectorAll('li[data-id]').forEach((el) => el.classList.toggle('selectionnee', app.selections.indexOf(el.dataset.id) >= 0));
      mettreAJourBoutons(app);
    });
    // Maj+clic ne doit pas sélectionner le texte de la liste.
    liste.addEventListener('mousedown', (e) => { if (e.shiftKey) e.preventDefault(); });
    liste.addEventListener('dblclick', (e) => {
      const li = e.target.closest('li[data-id]');
      if (li) app.chargerChanson(li.dataset.id);
    });

    document.getElementById('btn-nouvelle').addEventListener('click', () => P.editeur.ouvrir(app, null));
    document.getElementById('btn-modifier').addEventListener('click', () => {
      const chanson = P.emission.trouver(app.emission, app.selection);
      if (chanson) P.editeur.ouvrir(app, chanson);
    });
    document.getElementById('btn-charger').addEventListener('click', () => app.chargerChanson(app.selection));
    document.getElementById('btn-monter').addEventListener('click', () => {
      if (P.emission.deplacer(app.emission, app.selection, -1)) app.rafraichir();
    });
    document.getElementById('btn-descendre').addEventListener('click', () => {
      if (P.emission.deplacer(app.emission, app.selection, 1)) app.rafraichir();
    });
    document.getElementById('btn-supprimer').addEventListener('click', () => supprimer(app));

    // Candidat et points en jeu : choisis d'abord, pour la chanson qui va être jouée.
    const changerEnJeu = () => {
      P.emission.definirEnJeu(app.emission, {
        candidat: Number(document.getElementById('en-jeu-candidat').value),
        categorie: document.getElementById('en-jeu-points').value,
        points: document.getElementById('en-jeu-valeur').value
      });
      app.rafraichir();
    };
    document.getElementById('en-jeu-candidat').addEventListener('change', changerEnJeu);
    document.getElementById('en-jeu-points').addEventListener('change', changerEnJeu);
    // Valeur de « Finale » : prise en compte à chaque frappe.
    document.getElementById('en-jeu-valeur').addEventListener('input', changerEnJeu);
    document.getElementById('scores-duo').addEventListener('change', (e) => {
      P.emission.definirDuo(app.emission, e.target.value.split(',').map(Number));
      app.noter('Candidats à l\'écran', P.emission.duo(app.emission).map((n) => P.emission.nomCandidat(app.emission, n)).join(' et '));
      app.rafraichir();
    });
    document.getElementById('btn-scores').addEventListener('click', () => app.basculerScores());
    document.getElementById('btn-noms').addEventListener('click', () => app.basculerNoms());
    document.getElementById('btn-encart').addEventListener('click', () => app.basculerEncart());
    document.getElementById('filtre-theme').addEventListener('change', (e) => {
      app.filtreTheme = e.target.value;
      app.rafraichir();
    });
    document.getElementById('btn-candidats').addEventListener('click', () => modifierCandidats(app));
  }

  /** Supprime la ou les chansons sélectionnées, après confirmation dans la page. */
  async function supprimer(app) {
    const P = Paroles;
    const ids = selectionnees(app);
    const chansons = ids.map((id) => P.emission.trouver(app.emission, id)).filter(Boolean);
    if (!chansons.length) return;
    const enCours = ids.indexOf(app.courante) >= 0;
    const titre = (c) => '« ' + (c.titre || 'sans titre') + ' »';
    let message;
    if (chansons.length === 1) {
      message = document.createTextNode(titre(chansons[0]) + ' sera retirée de la conduite.' +
        (enCours ? ' C\'est la chanson chargée : elle sera déchargée.' : '') +
        ' Pensez à l\'exporter avant si vous voulez la garder.');
    } else {
      message = document.createElement('div');
      const p = document.createElement('p');
      p.textContent = 'Ces ' + chansons.length + ' chansons seront retirées de la conduite' +
        (enCours ? ' (dont la chanson chargée, qui sera déchargée)' : '') + '. Pensez à les exporter avant si vous voulez les garder.';
      message.append(p, P.dialogues.liste(chansons.map(titre)));
    }
    const ok = await P.dialogues.ouvrir({
      titre: chansons.length === 1 ? 'Supprimer la chanson ?' : 'Supprimer ' + chansons.length + ' chansons ?',
      message,
      boutons: [{ libelle: 'Annuler', valeur: false }, { libelle: 'Supprimer', valeur: true, style: 'danger' }],
      defaut: true,
      annuler: false
    });
    if (!ok) return;
    // La sélection passe à la chanson qui suivait la première supprimée.
    const ordre = P.emission.ordreAffiche(app.emission, app.filtreTheme);
    const position = Math.min.apply(null, ids.map((id) => ordre.indexOf(id)).filter((i) => i >= 0).concat([ordre.length]));
    ids.forEach((id) => P.emission.supprimerChanson(app.emission, id));
    if (enCours) app.dechargerChanson();
    const restantes = P.emission.ordreAffiche(app.emission, app.filtreTheme);
    app.selection = restantes[Math.min(position, restantes.length - 1)] || null;
    app.selections = app.selection ? [app.selection] : [];
    app.ancre = app.selection;
    app.rafraichir();
    P.dialogues.notifier(chansons.length === 1 ? 'Chanson supprimée.' : chansons.length + ' chansons supprimées.');
  }

  Paroles.conduite = { afficher, afficherScores, installer, pastilleSansTrou, selectionnees, reinitialiserJokers };
})(typeof globalThis !== 'undefined' ? globalThis : window);
