/*
 * Module « pilotage » : gros boutons de l'étape en cours, à droite de
 * l'écran opérateur (section 3.3). Seuls les boutons utiles à l'étape
 * sont montrés en grand, pour éviter les erreurs.
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  const NOMS_ETAPES = {
    aucune: 'Aucune chanson chargée',
    chargee: 'Chanson chargée',
    intro: 'Intro (écran sans paroles)',
    defilement: 'Défilement',
    trou: 'Passage à trou',
    saisie: 'Saisie de la proposition',
    bloque: 'Proposition bloquée',
    revele: 'Résultat révélé',
    corrige: 'Correction affichée'
  };

  /**
   * Bouton de joker (section 7.3) : le nombre restant du candidat en jeu ;
   * grisé quand il ne reste rien, ou que le joker est indisponible pour la
   * chanson (avec la raison en info-bulle).
   */
  function boutonJoker(app, action, libelle) {
    const P = Paroles;
    const chanson = app.chansonCourante();
    const type = action === 'jokerDeuxMots' ? 'deuxMots' : 'troisPropositions';
    const restant = app.jokersRestants()[type];
    const b = { action, libelle: libelle + ' (' + restant + ')', style: 'secondaire joker', raccourci: 'aucun' };
    if (P.jeu.jokersDe(app.jeu)[type]) b.indisponible = 'Déjà utilisé sur cette chanson';
    else if (type === 'deuxMots' && !P.chanson.deuxMotsDisponible(chanson)) b.indisponible = 'Indisponible : le passage à trou compte 2 mots ou moins';
    else if (type === 'troisPropositions' && !P.chanson.troisPropositionsDisponible(chanson)) b.indisponible = 'Indisponible : il manque les deux fausses propositions (ou elles n\'ont pas le bon nombre de mots)';
    else if (restant <= 0) b.indisponible = 'Plus de joker de ce type pour ' + P.emission.nomCandidat(app.emission, P.emission.enJeu(app.emission).candidat);
    return b;
  }

  /** Boutons de chaque étape : action, libellé, style, raccourci affiché. */
  function boutonsDeLEtape(app, etape) {
    const P = Paroles;
    const titreAffiche = app.jeu && app.jeu.titre;
    switch (etape) {
      case 'chargee':
        return [
          { action: 'afficherTitre', libelle: titreAffiche ? 'Masquer le titre' : 'Afficher le titre' },
          { action: 'commencer', libelle: 'Commencer', style: 'principal', raccourci: 'etapeSuivante' }
        ];
      case 'intro':
        return [
          { action: 'ligneSuivante', libelle: 'Afficher la première ligne', style: 'principal' }
        ];
      case 'defilement':
        return [
          { action: 'ligneSuivante', libelle: 'Ligne suivante', style: 'principal' },
          { action: 'lignePrecedente', libelle: 'Ligne précédente', style: 'secondaire' }
        ].concat(app.jeu && P.jeu.possible(app.jeu, app.chansonCourante(), 'saisir')
          // Après le trou (défilement libre), la saisie reste possible.
          ? [{ action: 'saisir', libelle: 'Saisir la proposition', raccourci: 'etapeSuivante' }]
          : []);
      case 'trou':
        return [
          { action: 'saisir', libelle: 'Saisir la proposition', style: 'principal', raccourci: 'etapeSuivante' },
          { action: 'ligneSuivante', libelle: 'Ligne suivante' },
          { action: 'lignePrecedente', libelle: 'Ligne précédente', style: 'secondaire' }
        ];
      case 'saisie':
        return [
          { action: 'validerProposition', libelle: 'Valider la proposition', raccourci: 'aucun', touche: 'Entrée' },
          { action: 'bloquer', libelle: 'Bloquer', style: 'principal' },
          boutonJoker(app, 'jokerDeuxMots', 'Joker 2 mots'),
          boutonJoker(app, 'jokerTroisPropositions', 'Joker 3 propositions')
        ];
      case 'bloque':
        return [
          { action: 'reveler', libelle: 'Révéler le résultat', style: 'principal' },
          { action: 'debloquer', libelle: 'Débloquer', style: 'secondaire', raccourci: 'aucun' }
        ];
      case 'revele':
        return [
          { action: 'corriger', libelle: 'Afficher la correction', style: 'principal' },
          { action: 'chansonSuivante', libelle: 'Chanson suivante', raccourci: 'aucun', toujours: true },
          { action: 'rejouer', libelle: 'Rejouer la chanson', style: 'secondaire', raccourci: 'aucun', toujours: true },
          { action: 'ligneSuivante', libelle: 'Ligne suivante', style: 'secondaire' },
          { action: 'lignePrecedente', libelle: 'Ligne précédente', style: 'secondaire' }
        ];
      case 'corrige':
        return [
          { action: 'chansonSuivante', libelle: 'Chanson suivante', style: 'principal', raccourci: 'aucun', toujours: true },
          { action: 'rejouer', libelle: 'Rejouer la chanson', style: 'secondaire', raccourci: 'aucun', toujours: true },
          { action: 'ligneSuivante', libelle: 'Ligne suivante', style: 'secondaire' },
          { action: 'lignePrecedente', libelle: 'Ligne précédente', style: 'secondaire' }
        ];
      default:
        return [];
    }
  }

  function afficher(app) {
    const P = Paroles;
    const chanson = app.chansonCourante();
    const etape = chanson ? P.jeu.etape(app.jeu, chanson) : 'aucune';
    document.getElementById('titre-etape').textContent = 'Étape : ' + (NOMS_ETAPES[etape] || etape);

    const zone = document.getElementById('boutons-etape');
    zone.textContent = '';

    if (!chanson) {
      const p = document.createElement('p');
      p.className = 'etape-message';
      p.textContent = 'Chargez une chanson depuis la conduite.';
      zone.appendChild(p);
    }

    boutonsDeLEtape(app, etape).forEach((b) => {
      const bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.className = 'bouton-etape' + (b.style ? ' ' + b.style : '');
      bouton.dataset.action = b.action;
      const libelle = document.createElement('span');
      libelle.textContent = b.libelle;
      bouton.appendChild(libelle);

      const touches = b.touche ? [b.touche] : P.raccourcis.touchesDe(b.raccourci || b.action);
      if (touches.length) {
        const kbd = document.createElement('kbd');
        kbd.textContent = touches[0];
        bouton.appendChild(kbd);
      }

      if (b.indisponible) {
        bouton.disabled = true;
        bouton.title = b.indisponible;
      } else if (b.toujours) {
        bouton.disabled = false;
      } else {
        bouton.disabled = !P.jeu.possible(app.jeu, chanson, b.action);
      }
      zone.appendChild(bouton);
    });

    document.getElementById('btn-annuler').disabled = !app.historique.peutAnnuler();
    document.getElementById('btn-arreter').disabled = !chanson;
  }

  function installer(app) {
    document.getElementById('boutons-etape').addEventListener('click', (e) => {
      const bouton = e.target.closest('button[data-action]');
      if (!bouton || bouton.disabled) return;
      const action = bouton.dataset.action;
      if (action === 'debloquer') app.debloquer();
      else if (action === 'chansonSuivante') app.chansonSuivante();
      else if (action === 'rejouer') app.rejouer();
      else if (action === 'jokerDeuxMots') app.jokerDeuxMots();
      else app.action(action);
    });
    document.getElementById('btn-annuler').addEventListener('click', () => app.annuler());
    document.getElementById('btn-arreter').addEventListener('click', () => app.arreterChanson());
  }

  Paroles.pilotage = { afficher, installer };
})(typeof globalThis !== 'undefined' ? globalThis : window);
