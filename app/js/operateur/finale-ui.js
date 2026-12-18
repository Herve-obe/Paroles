/*
 * Module « finaleUI » (écran opérateur, lot 9) : panneau « Finale » de la
 * conduite et fenêtre « Préparer la finale ».
 *
 * Chaque étape a son bouton visible ; le Stream Deck fait la même chose
 * (commandes finale, finaleSecond, finaleFin). Les règles sont dans le
 * module du noyau « finale ».
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  function el(balise, classe, texte) {
    const e = document.createElement(balise);
    if (classe) e.className = classe;
    if (texte != null) e.textContent = texte;
    return e;
  }

  /** Libellé d'une chanson : « Titre (Artiste) ». */
  function libelleChanson(c) {
    if (!c) return '(chanson retirée de la conduite)';
    return c.titre + (c.artiste ? ' (' + c.artiste + ')' : '');
  }

  /** Redessine le panneau « Finale » d'après la finale de l'émission. */
  function afficher(app) {
    const P = Paroles;
    const F = P.finale;
    const em = app.emission;
    const f = em.finale;
    const nom = (n) => P.emission.nomCandidat(em, n);
    document.getElementById('btn-finale-commencer').disabled = !f;
    document.getElementById('btn-finale-commencer').textContent = f && F.enCours(em) ? 'Recommencer la finale' : 'Commencer la finale';
    document.getElementById('btn-finale-second').disabled = !F.peutPasserAuSecond(em);
    document.getElementById('btn-finale-fin').disabled = !F.peutTerminer(em);
    const etat = document.getElementById('finale-etat');
    if (!f) {
      etat.textContent = 'Préparez la finale : chanson imposée (thème « Finale »), les 2 finalistes, la valeur de la finale.';
      return;
    }
    const chanson = P.emission.trouver(em, f.chanson);
    const morceaux = [
      libelleChanson(chanson),
      'finalistes : ' + nom(f.finalistes[0]) + ' puis ' + nom(f.finalistes[1]),
      f.valeur + ' points',
      f.garderPoints ? 'points des manches gardés' : 'à l\'écran : points de la finale seulement'
    ];
    const resultats = F.resultats(em).map((r) => nom(r.candidat) + ' : ' + (r.resultat === 'bonne' ? 'bonne réponse' : 'mauvaise réponse'));
    let suite = F.LIBELLES_ETAPE[f.etape];
    if (f.etape === 'premier' || f.etape === 'second') {
      const enJeu = nom(f.finalistes[f.etape === 'premier' ? 0 : 1]);
      suite = F.peutTerminer(em)
        ? (F.peutPasserAuSecond(em) ? 'Résultat révélé : « Faire chanter le 2e finaliste » ou « Terminer la finale ».' : 'Résultat révélé : « Terminer la finale ».')
        : enJeu + ' chante.';
    }
    etat.textContent = morceaux.join(' · ') + '. ' + suite + (resultats.length ? ' Résultats : ' + resultats.join(' ; ') + '.' : '');
  }

  /**
   * Fenêtre « Préparer la finale » : chanson imposée, finalistes dans l'ordre
   * de passage (proposés d'après les scores), valeur, points des manches.
   */
  async function preparer(app) {
    const P = Paroles;
    const F = P.finale;
    const em = app.emission;
    if (em.candidats.length < 2) {
      P.dialogues.notifier('La finale demande au moins 2 candidats (« Candidats et scores… »).', 'erreur');
      return false;
    }
    const prop = F.proposer(em);
    const contenu = el('div', 'preparer-choix preparer-finale');
    contenu.appendChild(el('p', null, 'La finale se joue sur une chanson imposée (thème « Finale » des .txt). ' +
      'Les finalistes sont proposés d\'après les scores : le gagnant de chaque manche, celui qui a le plus de points en premier. ' +
      'Le 2e finaliste ne chante que si vous cliquez « Faire chanter le 2e finaliste ».'));
    if (F.enCours(em)) contenu.appendChild(el('p', 'preparer-choix-erreurs', 'La finale a déjà commencé : la préparer à nouveau efface ses résultats.'));
    if (prop.egalite) contenu.appendChild(el('p', 'preparer-choix-avertissements', 'Les 2 finalistes ont autant de points : tirage au sort pour savoir qui commence.'));
    if (prop.finalistes.some((x) => !x)) {
      contenu.appendChild(el('p', 'preparer-choix-avertissements', 'Égalité dans une manche : choisissez le finaliste.'));
    }
    const grille = el('div', 'preparer-choix-grille preparer-finale-grille');
    const chanson = el('select');
    chanson.name = 'chanson';
    chanson.add(new Option('(choisir)', ''));
    const ids = F.chansonsDeFinale(em);
    // Toutes les chansons, celles du thème « Finale » d'abord.
    ids.concat(em.chansons.map((c) => c.id).filter((id) => ids.indexOf(id) < 0)).forEach((id) => {
      const c = P.emission.trouver(em, id);
      chanson.add(new Option(libelleChanson(c) + (ids.indexOf(id) < 0 && c.theme ? ' · ' + c.theme : ''), id));
    });
    chanson.value = prop.chanson || '';
    const finaliste = (i) => {
      const s = el('select');
      s.name = 'finaliste' + (i + 1);
      s.add(new Option('(choisir)', ''));
      em.candidats.forEach((nom, j) => s.add(new Option(nom, String(j + 1))));
      s.value = prop.finalistes[i] ? String(prop.finalistes[i]) : '';
      return s;
    };
    const f1 = finaliste(0);
    const f2 = finaliste(1);
    const inverser = el('button', null, 'Inverser l\'ordre');
    inverser.type = 'button';
    inverser.title = 'Le 2e finaliste passe en premier (tirage au sort)';
    inverser.addEventListener('click', () => { const v = f1.value; f1.value = f2.value; f2.value = v; verifier(); });
    const valeur = el('input');
    valeur.type = 'number';
    valeur.name = 'valeur';
    valeur.min = '0';
    valeur.step = '1';
    valeur.inputMode = 'numeric';
    valeur.value = String(prop.valeur || 0);
    const garder = el('input');
    garder.type = 'checkbox';
    garder.name = 'garderPoints';
    garder.checked = prop.garderPoints !== false;
    const garderLabel = el('label', null);
    garderLabel.append(garder, document.createTextNode(' Garder les points des manches (sinon, à l\'écran : points de la finale seulement)'));
    grille.append(
      el('span', 'pref-libelle', 'Chanson imposée'), chanson,
      el('span', 'pref-libelle', 'Chante en premier'), f1,
      el('span', 'pref-libelle', 'Chante ensuite (si besoin)'), f2,
      el('span', 'pref-libelle', ''), inverser,
      el('span', 'pref-libelle', 'Valeur de la finale (points)'), valeur,
      el('span', 'pref-libelle', ''), garderLabel
    );
    contenu.appendChild(grille);
    const erreurs = el('p', 'preparer-choix-erreurs');
    contenu.appendChild(erreurs);
    const lire = () => ({
      chanson: chanson.value,
      finalistes: [Number(f1.value) || null, Number(f2.value) || null],
      valeur: valeur.value,
      garderPoints: garder.checked
    });
    let confirmer = null;
    function verifier() {
      const v = F.verifier(em, lire());
      erreurs.textContent = v.ok ? '' : v.erreurs.join(' ');
      if (confirmer) confirmer.disabled = !v.ok;
      return v.ok;
    }
    contenu.addEventListener('change', verifier);
    valeur.addEventListener('input', verifier);
    const attente = P.dialogues.ouvrir({
      titre: 'Préparer la finale',
      message: contenu,
      boutons: [
        { libelle: 'Annuler', valeur: false },
        { libelle: 'Préparer la finale', valeur: true, style: 'principal' }
      ],
      defaut: true,
      annuler: false
    });
    confirmer = document.querySelector('#dialogue .actions button.principal');
    verifier();
    const reponse = await attente;
    if (!reponse) return false;
    if (!verifier()) {
      P.dialogues.notifier('Finale non préparée : ' + erreurs.textContent, 'erreur');
      return false;
    }
    const etaitCommencee = F.enCours(em);
    const ancienne = em.finale && em.finale.chanson;
    // Finale commencée : sa chanson imposée, si elle est chargée, est fermée (ses résultats sont effacés).
    if (etaitCommencee && app.courante === ancienne) app.dechargerChanson();
    F.preparer(em, lire());
    const f = em.finale;
    const nom = (n) => P.emission.nomCandidat(em, n);
    app.noter('Finale préparée', libelleChanson(P.emission.trouver(em, f.chanson)) + ' ; ' + nom(f.finalistes[0]) + ' puis ' +
      nom(f.finalistes[1]) + ' ; ' + f.valeur + ' points' + (f.garderPoints ? '' : ' ; points des manches non gardés'));
    app.rafraichir();
    P.dialogues.notifier('Finale préparée' + (etaitCommencee ? ' (ses anciens résultats sont effacés)' : '') + ' : « Commencer la finale » le moment venu. Pensez à enregistrer l\'émission.');
    return true;
  }

  function installer(app) {
    document.getElementById('btn-preparer-finale').addEventListener('click', () => preparer(app));
    document.getElementById('btn-finale-commencer').addEventListener('click', () => app.finaleCommencer());
    document.getElementById('btn-finale-second').addEventListener('click', () => app.finaleSecond());
    document.getElementById('btn-finale-fin').addEventListener('click', () => app.finaleTerminer());
  }

  Paroles.finaleUI = { afficher, installer, preparer };
})(typeof globalThis !== 'undefined' ? globalThis : window);
