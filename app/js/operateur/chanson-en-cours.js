/*
 * Module « chanson-en-cours » : zone centrale de l'écran opérateur
 * (section 3.1). Toutes les lignes, la ligne à l'antenne surlignée, la
 * ligne suivante repérée, le passage à trou encadré. Les mots à trouver
 * restent lisibles en clair pour l'opérateur (soulignés en violet).
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  function afficher(app) {
    const P = Paroles;
    const entete = document.getElementById('entete-chanson');
    const zone = document.getElementById('lignes-chanson');
    const chanson = app.chansonCourante();
    entete.textContent = '';
    zone.textContent = '';

    // Candidat et points en jeu (choisis dans la conduite, indépendamment des chansons).
    const enJeu = P.emission.enJeu(app.emission);
    const pointsEnJeu = P.chanson.categorie(enJeu.categorie);
    const badgeJeu = document.createElement('span');
    badgeJeu.className = 'badge-en-jeu';
    badgeJeu.textContent = 'En jeu : ' + [P.emission.nomCandidat(app.emission, enJeu.candidat), pointsEnJeu && pointsEnJeu.libelle].filter(Boolean).join(' · ') +
      (pointsEnJeu && pointsEnJeu.points === null ? ' (' + P.emission.pointsEnJeu(app.emission) + ' points)' : '');
    // Rappel quand les scores ou les noms des candidats sont à l'antenne.
    const badges = [badgeJeu];
    [[app.encartAffiche, 'Encart à l\'antenne'], [app.nomsAffiches, 'Noms à l\'antenne'], [app.scoresAffiches, 'Scores à l\'antenne']].forEach(([actif, texte]) => {
      if (!actif) return;
      const badge = document.createElement('span');
      badge.className = 'badge-scores';
      badge.textContent = texte;
      badges.unshift(badge);
    });

    if (!chanson) {
      const h2 = document.createElement('h2');
      h2.id = 'titre-chanson';
      h2.textContent = 'Aucune chanson chargée';
      entete.append(h2, ...badges);
      const message = document.createElement('p');
      message.className = 'message-centre';
      message.textContent = 'Sélectionnez une chanson dans la conduite puis cliquez sur « Charger » (ou double-cliquez dessus).';
      zone.appendChild(message);
      return;
    }

    // En-tête : titre, artiste, thème ; à droite, le candidat et les points en jeu.
    const infos = document.createElement('div');
    infos.className = 'entete-infos';
    const h2 = document.createElement('h2');
    h2.id = 'titre-chanson';
    h2.textContent = chanson.titre;
    const details = document.createElement('div');
    details.className = 'discret';
    [chanson.artiste, chanson.theme]
      .filter(Boolean)
      .forEach((texte) => {
        const s = document.createElement('span');
        s.textContent = texte;
        details.appendChild(s);
      });
    // Chanson sans mots à trouver : signalée (elle se déroule, sans saisie possible).
    if (P.chanson.sansTrou(chanson)) details.prepend(P.conduite.pastilleSansTrou());
    infos.append(h2, details);
    entete.append(infos, ...badges);

    // Titre affiché à l'antenne (étape « Chanson chargée »).
    if (app.jeu.titre) {
      const titre = document.createElement('div');
      titre.className = 'titre-antenne';
      const strong = document.createElement('strong');
      strong.textContent = 'Titre à l\'antenne';
      titre.append(strong, document.createTextNode(chanson.titre + (chanson.artiste ? ' : ' + chanson.artiste : '')));
      zone.appendChild(titre);
    }

    // Intro : écran sans paroles entre le titre et la première ligne.
    if (app.jeu.phase === 'intro') {
      const intro = document.createElement('div');
      intro.className = 'titre-antenne';
      const strong = document.createElement('strong');
      strong.textContent = 'Intro : écran sans paroles';
      intro.append(strong, document.createTextNode('La première ligne est prête : « Afficher la première ligne » ou Espace.'));
      zone.appendChild(intro);
    }

    // Lignes, avec chaque passage à trou dans un cadre (plusieurs passages
    // possibles depuis le lot 8 : « Passage à trou 1 sur 2 »…).
    const trou = P.chanson.passage(chanson);
    const groupes = P.chanson.passages(chanson);
    const suivante = P.jeu.ligneSuivanteIndex(app.jeu, chanson);
    let cadre = null;
    let elementAntenne = null;

    chanson.lignes.forEach((ligne, i) => {
      const rang = groupes.findIndex((g) => i >= g.debut && i <= g.fin);
      const dansTrou = rang >= 0;
      if (dansTrou && i === groupes[rang].debut) {
        cadre = document.createElement('div');
        cadre.className = 'cadre-trou';
        const t = document.createElement('div');
        t.className = 'cadre-trou-titre';
        t.textContent = groupes.length > 1 ? 'Passage à trou ' + (rang + 1) + ' sur ' + groupes.length : 'Passage à trou';
        cadre.appendChild(t);
        zone.appendChild(cadre);
      }

      const rangee = document.createElement('div');
      rangee.className = 'ligne-op';
      rangee.dataset.ligne = String(i);
      const numero = document.createElement('span');
      numero.className = 'numero';
      numero.textContent = String(i + 1);
      const repere = document.createElement('span');
      repere.className = 'repere';

      if (i === app.jeu.ligne) {
        rangee.classList.add('antenne');
        repere.textContent = 'À l\'antenne';
        elementAntenne = rangee;
      } else if (i === suivante && app.jeu.phase !== 'chargee') {
        rangee.classList.add('suivante');
        repere.textContent = 'Suivante';
      } else if (app.jeu.ligne != null && i < app.jeu.ligne) {
        rangee.classList.add('passee');
      }
      if (trou && i > trou.fin) rangee.classList.add('apres-trou');

      rangee.append(numero, P.rendu.ligne(ligne, { signalerTrou: true }), repere);
      (dansTrou ? cadre : zone).appendChild(rangee);
    });

    // La ligne à l'antenne reste visible (sans animation : affichage immédiat).
    if (elementAntenne) elementAntenne.scrollIntoView({ block: 'center' });
  }

  Paroles.chansonEnCours = { afficher };
})(typeof globalThis !== 'undefined' ? globalThis : window);
