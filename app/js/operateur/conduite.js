/*
 * Module « conduite » : liste des chansons de l'émission, à gauche de
 * l'écran opérateur (section 3.1), et ses boutons.
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  /** Libellé des points : « 20 points », « Finale (80 points) »… ou '' si non précisés. */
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
  function afficher(app) {
    const P = Paroles;
    const em = app.emission;
    const liste = document.getElementById('liste-conduite');
    liste.textContent = '';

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
      if (chanson.id === app.selection) li.classList.add('selectionnee');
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
      selectPoints.add(new Option('Non précisés', ''));
      P.chanson.CATEGORIES.forEach((c) => selectPoints.add(new Option(c.libelle, c.code)));
    }
    const enJeu = P.emission.enJeu(em);
    selectCandidat.value = String(enJeu.candidat);
    selectPoints.value = enJeu.categorie;
    // « La même chanson » et « Finale » : la valeur se saisit à la main.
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
    P.emission.scores(app.emission).forEach((s) => {
      const el = document.createElement('span');
      el.dataset.candidat = String(s.numero);
      el.append(document.createTextNode(s.nom + ' '));
      const points = document.createElement('strong');
      points.textContent = String(s.points);
      el.appendChild(points);
      liste.appendChild(el);
    });
    const bouton = document.getElementById('btn-scores');
    bouton.classList.toggle('actif', !!app.scoresAffiches);
    bouton.firstChild.textContent = app.scoresAffiches ? 'Retirer les scores ' : 'Afficher les scores ';
    bouton.title = app.scoresAffiches
      ? 'Les scores sont à l\'antenne : cliquez pour revenir aux paroles'
      : 'Afficher les scores sur les écrans de sortie';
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
    ['', 'Nom', 'Score', 'Ajustement'].forEach((t) => {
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
      ligne.append(numero, champ, score, ajustement);
      contenu.appendChild(ligne);
    }
    const choix = await P.dialogues.ouvrir({
      titre: 'Candidats et scores',
      message: contenu,
      boutons: [
        { libelle: 'Remettre les scores à zéro', valeur: 'zero', style: 'danger' },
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

  /** « Remettre les scores à zéro » (avant le tournage, après la générale), avec confirmation. */
  async function remettreAZero(app) {
    const P = Paroles;
    const ok = await P.dialogues.confirmer(
      'Remettre les scores à zéro ?',
      'Tous les scores reviennent à 0 : les résultats et les ajustements sont effacés, et toutes les chansons redeviennent « à venir » ' +
        '(la chanson en cours reste en cours). Les chansons et les noms des candidats sont gardés.',
      'Remettre à zéro',
      'danger'
    );
    if (!ok) return;
    P.emission.remettreAZero(app.emission);
    app.rafraichir();
    P.dialogues.notifier('Scores remis à zéro.');
  }

  /** Active seulement les boutons qui ont un sens pour la chanson sélectionnée. */
  function mettreAJourBoutons(app) {
    afficherEnJeu(app);
    const P = Paroles;
    const em = app.emission;
    const aSelection = P.emission.index(em, app.selection) >= 0;
    document.getElementById('btn-modifier').disabled = !aSelection;
    document.getElementById('btn-charger').disabled = !aSelection || app.selection === app.courante;
    document.getElementById('btn-supprimer').disabled = !aSelection;
    document.getElementById('btn-exporter').disabled = !aSelection;
    // Monter / Descendre : à l'intérieur du thème de la chanson.
    document.getElementById('btn-monter').disabled = !aSelection || !P.emission.peutDeplacer(em, app.selection, -1);
    document.getElementById('btn-descendre').disabled = !aSelection || !P.emission.peutDeplacer(em, app.selection, 1);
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
      app.selection = li.dataset.id;
      liste.querySelectorAll('li.selectionnee').forEach((el) => el.classList.remove('selectionnee'));
      li.classList.add('selectionnee');
      mettreAJourBoutons(app);
    });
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
    // Valeur de « La même chanson » ou « Finale » : prise en compte à chaque frappe.
    document.getElementById('en-jeu-valeur').addEventListener('input', changerEnJeu);
    document.getElementById('btn-scores').addEventListener('click', () => app.basculerScores());
    document.getElementById('filtre-theme').addEventListener('change', (e) => {
      app.filtreTheme = e.target.value;
      app.rafraichir();
    });
    document.getElementById('btn-candidats').addEventListener('click', () => modifierCandidats(app));
  }

  /** Supprime la chanson sélectionnée, après confirmation dans la page. */
  async function supprimer(app) {
    const P = Paroles;
    const chanson = P.emission.trouver(app.emission, app.selection);
    if (!chanson) return;
    const enCours = chanson.id === app.courante;
    const ok = await P.dialogues.confirmer(
      'Supprimer la chanson ?',
      '« ' + (chanson.titre || 'sans titre') + ' » sera retirée de la conduite.' +
        (enCours ? ' C\'est la chanson chargée : elle sera déchargée.' : '') +
        ' Pensez à l\'exporter avant si vous voulez la garder.',
      'Supprimer',
      'danger'
    );
    if (!ok) return;
    const index = P.emission.index(app.emission, chanson.id);
    P.emission.supprimerChanson(app.emission, chanson.id);
    if (enCours) app.dechargerChanson();
    const voisine = app.emission.chansons[Math.min(index, app.emission.chansons.length - 1)];
    app.selection = voisine ? voisine.id : null;
    app.rafraichir();
    P.dialogues.notifier('Chanson supprimée.');
  }

  Paroles.conduite = { afficher, afficherScores, installer, pastilleSansTrou };
})(typeof globalThis !== 'undefined' ? globalThis : window);
