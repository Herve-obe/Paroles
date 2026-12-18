/*
 * Module « choixThemeUI » (écran opérateur, 0.8.4) : panneau « Choix du
 * thème » de la conduite et fenêtre « Préparer le choix du thème ».
 * 0.8.5 : 4 thèmes par manche avec leurs points, thèmes joués, tour des
 * candidats (dossier de la production).
 *
 * Chaque étape a son bouton visible ; les raccourcis (T, 1 à 4, V) et le
 * Stream Deck font la même chose. Les règles sont dans le module du noyau
 * « choixTheme ».
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  const ETAPES = {
    pret: 'Préparé : rien à l\'écran.',
    themes: 'À l\'écran : les 4 thèmes. Cliquez le thème que désigne le candidat.',
    designe: 'Thème désigné en surbrillance : « Valider le thème » quand le candidat confirme.',
    valide: 'Thème validé : les 2 chansons sont à l\'écran. Cliquez la chanson choisie.',
    chanson: 'Chanson choisie et chargée (points et candidat mis « En jeu ») : « Afficher le titre » retire le choix de l\'écran et marque le thème comme joué.'
  };

  function el(balise, classe, texte) {
    const e = document.createElement(balise);
    if (classe) e.className = classe;
    if (texte != null) e.textContent = texte;
    return e;
  }

  function bouton(texte, attributs, actif) {
    const b = el('button', null, texte);
    b.type = 'button';
    Object.keys(attributs).forEach((k) => { b.dataset[k] = attributs[k]; });
    b.disabled = !actif;
    return b;
  }

  /** Libellé d'une chanson : « Titre (Artiste - année) ». */
  function libelleChanson(c) {
    if (!c) return '(chanson retirée de la conduite)';
    const sous = Paroles.choixTheme.sousTitre(c);
    return c.titre + (sous ? ' (' + sous + ')' : '');
  }

  /** Redessine le panneau « Choix du thème » d'après app.choix. */
  function afficher(app) {
    const C = Paroles.choixTheme;
    const e = app.choix;
    const envoyer = document.getElementById('btn-envoyer-choix');
    envoyer.disabled = !e;
    envoyer.textContent = e && e.etape !== 'pret' ? 'Retirer de l\'écran' : 'Envoyer à l\'écran';
    envoyer.classList.toggle('actif', !!e && e.etape !== 'pret');
    // Manches préparées à l'avance (0.8.7) : enregistrée dans l'émission, ou proposée d'après les .txt.
    for (let n = 1; n <= C.NOMBRE_MANCHES; n += 1) {
      const b = document.getElementById('btn-manche-' + n);
      if (!b) continue;
      const enregistree = !!(app.emission.manches || [])[n - 1];
      b.title = 'Préparer la manche ' + n + (enregistree ? ' enregistrée dans l\'émission' : ' proposée d\'après la manche et les points des chansons (rien d\'enregistré)') +
        ' ; Stream Deck : manche' + n;
      b.classList.toggle('actif', !!e && e.manche === n);
    }
    const zone = document.getElementById('choix-theme-boutons');
    zone.textContent = '';
    if (!e) {
      zone.appendChild(el('p', 'discret', 'Préparez la manche (4 thèmes, leurs points, 2 chansons par thème), puis envoyez-la à l\'écran.'));
      return;
    }
    // Candidat dont c'est le tour de choisir (ils choisissent à tour de rôle).
    const tour = el('p', 'choix-tour');
    tour.textContent = C.mancheTerminee(e)
      ? 'Manche terminée : les 4 thèmes ont été joués. « Préparer… » pour la manche suivante.'
      : 'Au tour de ' + Paroles.emission.nomCandidat(app.emission, Paroles.emission.candidatDuRang(app.emission, C.candidatDuTour(e))) + ' de choisir un thème.';
    zone.appendChild(tour);
    const themes = el('div', 'choix-theme-ligne');
    e.themes.forEach((t, i) => {
      const joue = (e.joues || []).indexOf(i) >= 0;
      // Un thème joué reste cliquable (sans effet) pour recevoir le clic droit « remettre en jeu ».
      const b = bouton((i + 1) + ' · ' + t.nom + ' · ' + t.points + ' pts' + (joue ? ' (joué)' : ''), { choixTheme: String(i) },
        joue || C.possible(e, { type: 'designer', theme: i }));
      b.classList.toggle('actif', e.designe === i);
      b.classList.toggle('joue', joue);
      if (joue) b.setAttribute('aria-disabled', 'true');
      b.title = joue ? 'Thème déjà joué dans cette manche (grisé à l\'écran). Clic droit : le remettre en jeu (refaire la prise).'
        : 'Thème désigné par le candidat (touche ' + (i + 1) + ')';
      themes.appendChild(b);
      if (joue && C.possible(e, { type: 'rendre', theme: i })) {
        const r = bouton('Remettre en jeu', { choixRendre: String(i) }, true);
        r.className = 'discret-bouton';
        r.title = 'Thème marqué joué par erreur : le remettre en jeu';
        themes.appendChild(r);
      }
    });
    themes.appendChild(bouton('Valider le thème', { choixAction: 'valider' }, C.possible(e, { type: 'valider' })));
    zone.appendChild(themes);
    if (e.etape === 'valide' || e.etape === 'chanson') {
      const chansons = el('div', 'choix-theme-ligne');
      e.themes[e.designe].chansons.forEach((id, j) => {
        const b = bouton((j + 1) + ' · ' + libelleChanson(Paroles.emission.trouver(app.emission, id)), { choixChanson: String(j) },
          !!Paroles.emission.trouver(app.emission, id));
        b.classList.toggle('actif', e.chanson === j);
        b.title = 'Chanson choisie par le candidat : elle est chargée (touche ' + (j + 1) + ')';
        chansons.appendChild(b);
      });
      zone.appendChild(chansons);
    }
    const bas = el('div', 'choix-theme-ligne');
    bas.appendChild(bouton('Étape précédente', { choixAction: 'retour' }, C.possible(e, { type: 'retour' })));
    bas.appendChild(el('span', 'discret', ETAPES[e.etape]));
    zone.appendChild(bas);
  }

  /**
   * Met une préparation vérifiée en place (étape « pret », rien à l'écran).
   * manche : numéro de la manche préparée d'où elle vient, ou null.
   */
  function mettreEnPlace(app, prep, premier, manche) {
    const P = Paroles;
    const C = P.choixTheme;
    const etaitAffiche = app.choix && app.choix.etape !== 'pret';
    app.choix = C.creer(prep, { premier, manche });
    // Lot 9 : manche 1 avec les candidats 1 et 2, manche 2 avec les candidats 3 et 4 (s'il y en a 4).
    if (manche) P.emission.definirDuo(app.emission, P.emission.duoDeManche(app.emission, manche));
    const quoi = manche ? 'Manche ' + manche + ' préparée' : 'Choix du thème préparé';
    app.noter(quoi, app.choix.themes.map((t) => t.nom + ' (' + t.points + ')').join(', '));
    app.rafraichir();
    P.dialogues.notifier(quoi + (etaitAffiche ? ' ; l\'ancien choix est retiré de l\'écran.' : ' : « Envoyer à l\'écran » (ou T) pour la montrer.'));
  }

  /**
   * Boutons « Manche 1 » et « Manche 2 », commandes manche1 et manche2 (0.8.7) :
   * prépare la manche enregistrée (sinon celle proposée d'après les .txt) ;
   * si elle n'est pas complète, ouvre « Préparer… » sur cette manche.
   */
  function chargerManche(app, n) {
    const C = Paroles.choixTheme;
    const m = C.prepManche(app.emission, n);
    if (m.themes.length === C.NOMBRE_THEMES && C.verifier(m.themes, app.emission).ok) mettreEnPlace(app, m.themes, m.premier, n);
    else preparer(app, { manche: n });
  }

  /**
   * Fenêtre « Préparer le choix du thème » : la manche, 4 thèmes avec leurs
   * points, 2 chansons par thème, le candidat qui choisit en premier.
   * options.manche : manche à ouvrir (0.8.7).
   */
  async function preparer(app, options) {
    const P = Paroles;
    const C = P.choixTheme;
    const o = options || {};
    const disponibles = C.themesDisponibles(app.emission);
    const complet = (liste) => {
      const l = liste.map((t) => ({ theme: t.theme, points: t.points, chansons: (t.chansons || []).slice() }));
      while (l.length < C.NOMBRE_THEMES) l.push({ theme: '', points: C.POINTS_DEFAUT[l.length], chansons: [] });
      return l.slice(0, C.NOMBRE_THEMES);
    };
    const mancheDepart = o.manche || (app.choix && app.choix.manche) || '';
    let depart;
    let premierDepart = app.choix && app.choix.premier === 2 ? 2 : 1;
    if (o.manche) {
      const m = C.prepManche(app.emission, o.manche);
      depart = complet(m.themes);
      premierDepart = m.premier;
    } else {
      depart = complet(app.choix
        ? app.choix.themes.map((t) => ({ theme: t.nom, points: t.points, chansons: t.chansons }))
        : C.proposer(app.emission));
    }

    const contenu = el('div', 'preparer-choix');
    contenu.appendChild(el('p', null, 'Préparez la manche : 4 thèmes, leurs points et 2 chansons par thème, dans l\'ordre où ils apparaîtront à l\'écran. ' +
      'Le thème d\'une chanson se règle avec « Modifier » ; l\'année, la manche et les points aussi. ' +
      'Préparer remet les 4 thèmes en jeu. Une manche enregistrée se prépare ensuite d\'un clic (« Manche 1 », « Manche 2 »).'));
    // Manche du conducteur (0.8.7) : remplit la fenêtre avec la manche enregistrée, ou proposée d'après les .txt.
    const entete = el('div', 'preparer-choix-premier');
    const mancheLigne = el('label', null, 'Manche : ');
    const manche = el('select');
    manche.name = 'manche';
    manche.add(new Option('sans manche', ''));
    for (let n = 1; n <= C.NOMBRE_MANCHES; n += 1) {
      manche.add(new Option('Manche ' + n + ((app.emission.manches || [])[n - 1] ? ' (enregistrée)' : ''), String(n)));
    }
    manche.value = String(mancheDepart);
    mancheLigne.appendChild(manche);
    // Candidat qui choisit en premier (tirage au sort), puis à tour de rôle.
    const premierLigne = el('label', null, 'Choisit en premier : ');
    const premier = el('select');
    premier.name = 'premier';
    // Les 2 candidats de la manche choisie (lot 9 : manche 2 avec les candidats 3 et 4).
    const nommerPremier = () => {
      const duo = manche.value ? P.emission.duoDeManche(app.emission, Number(manche.value)) : P.emission.duo(app.emission);
      const valeur = premier.value || String(premierDepart);
      premier.textContent = '';
      [1, 2].forEach((n) => premier.add(new Option(P.emission.nomCandidat(app.emission, duo[n - 1] || n), String(n))));
      premier.value = valeur;
    };
    nommerPremier();
    premier.value = String(premierDepart);
    premierLigne.appendChild(premier);
    entete.append(mancheLigne, premierLigne);
    contenu.appendChild(entete);
    const grille = el('div', 'preparer-choix-grille');
    const options_ = (select, liste, valeur) => {
      select.textContent = '';
      select.add(new Option('(choisir)', ''));
      liste.forEach(([v, l]) => select.add(new Option(l, v)));
      select.value = liste.some(([v]) => v === valeur) ? valeur : '';
    };
    const rangs = depart.map((t, i) => {
      const theme = el('select');
      theme.name = 'theme' + i;
      options_(theme, disponibles.map((d) => [d.nom, d.nom + ' (' + d.chansons.length + ' chanson' + (d.chansons.length > 1 ? 's' : '') + ')']), '');
      const chansons = [0, 1].map((j) => {
        const s = el('select');
        s.name = 'chanson' + i + '-' + j;
        return s;
      });
      const remplirChansons = (ids) => {
        const d = disponibles.find((x) => x.nom === theme.value);
        const liste = (d ? d.chansons : []).map((id) => [id, libelleChanson(P.emission.trouver(app.emission, id))]);
        chansons.forEach((s, j) => options_(s, liste, ids ? (ids[j] || '') : (liste[j] ? liste[j][0] : '')));
      };
      const points = el('select');
      points.name = 'points' + i;
      C.POINTS_PERMIS.forEach((n) => points.add(new Option(n + ' pts', String(n))));
      const remplir = (v) => {
        theme.value = disponibles.some((d) => d.nom === v.theme) ? v.theme : '';
        points.value = String(v.points || C.POINTS_DEFAUT[i]);
        remplirChansons(v.chansons || []);
      };
      remplir(t);
      theme.addEventListener('change', () => { remplirChansons(null); verifier(); });
      grille.append(el('span', 'pref-libelle', 'Thème ' + (i + 1)), theme, points, chansons[0], chansons[1]);
      return { theme, points, chansons, remplir };
    });
    contenu.appendChild(grille);
    const erreurs = el('p', 'preparer-choix-erreurs');
    contenu.appendChild(erreurs);
    // Nombre de mots à trouver selon les points (table de la production) : avertissement seulement.
    const avertissements = el('p', 'preparer-choix-avertissements');
    contenu.appendChild(avertissements);

    const lire = () => rangs.map((r) => ({ theme: r.theme.value, points: Number(r.points.value), chansons: r.chansons.map((s) => s.value) }));
    let confirmer = null;
    let enregistrer = null;
    function verifier() {
      const v = C.verifier(lire(), app.emission);
      erreurs.textContent = v.ok ? '' : v.erreurs.join(' ');
      avertissements.textContent = C.controlerMots(lire(), app.emission).join(' ');
      if (confirmer) confirmer.disabled = !v.ok;
      if (enregistrer) enregistrer.disabled = !v.ok || !manche.value;
      return v.ok;
    }
    grille.addEventListener('change', verifier);
    manche.addEventListener('change', () => {
      if (manche.value) {
        const m = C.prepManche(app.emission, Number(manche.value));
        complet(m.themes).forEach((t, i) => rangs[i].remplir(t));
        premier.value = String(m.premier);
      }
      nommerPremier();
      verifier();
    });

    const attente = P.dialogues.ouvrir({
      titre: 'Préparer le choix du thème',
      message: contenu,
      boutons: [
        { libelle: 'Annuler', valeur: false },
        { libelle: 'Enregistrer la manche', valeur: 'enregistrer' },
        { libelle: 'Préparer', valeur: true, style: 'principal' }
      ],
      defaut: true,
      annuler: false
    });
    confirmer = document.querySelector('#dialogue .actions button.principal');
    enregistrer = Array.from(document.querySelectorAll('#dialogue .actions button')).find((b) => b.textContent === 'Enregistrer la manche');
    if (enregistrer) enregistrer.title = 'Garder cette manche dans l\'émission, sans toucher au choix en cours';
    verifier();
    const reponse = await attente;
    if (!reponse) return;
    if (!verifier()) { // Entrée avec une erreur : rien n'est préparé, on le dit
      P.dialogues.notifier('Choix du thème non préparé : ' + erreurs.textContent, 'erreur');
      return;
    }
    const n = Number(manche.value) || null;
    if (n) {
      C.enregistrerManche(app.emission, n, lire(), Number(premier.value));
      app.noter('Manche ' + n + ' enregistrée', lire().map((t) => t.theme + ' (' + t.points + ')').join(', '));
    }
    if (reponse === 'enregistrer') {
      app.rafraichir();
      P.dialogues.notifier('Manche ' + n + ' enregistrée dans l\'émission : « Manche ' + n + ' » la prépare d\'un clic. Pensez à enregistrer l\'émission.');
      return;
    }
    mettreEnPlace(app, lire(), Number(premier.value), n);
  }

  function installer(app) {
    const P = Paroles;
    const C = P.choixTheme;
    document.getElementById('btn-preparer-choix').addEventListener('click', () => preparer(app));
    ['btn-manche-1', 'btn-manche-2'].forEach((id) => {
      const b = document.getElementById(id);
      b.addEventListener('click', () => chargerManche(app, Number(b.dataset.manche)));
    });
    document.getElementById('btn-envoyer-choix').addEventListener('click', () => app.basculerChoix());
    document.getElementById('choix-theme').addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
      if (b.dataset.choixTheme !== undefined) app.actionChoix({ type: 'designer', theme: Number(b.dataset.choixTheme) });
      else if (b.dataset.choixChanson !== undefined) app.actionChoix({ type: 'choisir', chanson: Number(b.dataset.choixChanson) });
      else if (b.dataset.choixRendre !== undefined) app.actionChoix({ type: 'rendre', theme: Number(b.dataset.choixRendre) });
      else if (b.dataset.choixAction) app.actionChoix({ type: b.dataset.choixAction });
    });
    // Clic droit sur un thème joué : le remettre en jeu (refaire la prise, décision du 17 décembre 2026).
    document.getElementById('choix-theme').addEventListener('contextmenu', (ev) => {
      const b = ev.target.closest('button.joue[data-choix-theme]');
      if (!b || !app.choix) return;
      ev.preventDefault();
      const action = { type: 'rendre', theme: Number(b.dataset.choixTheme) };
      if (C.possible(app.choix, action)) app.actionChoix(action);
      else P.dialogues.notifier('Pour remettre ce thème en jeu, revenez d\'abord à l\'étape des thèmes (« Étape précédente ») ou retirez le choix de l\'écran.', 'erreur');
    });
  }

  Paroles.choixThemeUI = { afficher, installer, preparer, chargerManche };
})(typeof globalThis !== 'undefined' ? globalThis : window);
