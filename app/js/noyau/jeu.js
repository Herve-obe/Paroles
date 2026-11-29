/*
 * Module « jeu » : déroulé d'une chanson, étape par étape.
 * Référence : cahier des charges, sections 3.3 et 5.
 *
 * L'état du déroulé est un petit objet :
 *   { phase, titre: true/false, ligne: index ou null,
 *     proposition: [mots validés] ou null, bascules: { index: juste/faux },
 *     trouAffiche: true tant que les écrans montrent le passage à trou du jeu }
 * Phases : 'chargee', 'intro' (écran sans paroles entre le titre et la
 * ligne 1), 'jeu' (défilement), 'saisie', 'bloque', 'revele' (résultat :
 * justes en vert, faux en rouge), 'corrige' (correction affichée).
 *
 * Une action est un nom (« ligneSuivante ») ou un objet quand elle a besoin
 * de précisions : { type: 'validerProposition', mots }, { type: 'bloquer', mots },
 * { type: 'basculer', index, accents }.
 *
 * « appliquer » ne modifie jamais l'état reçu : il en renvoie un nouveau.
 * On peut donc garder les états précédents pour « Annuler la dernière action ».
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  /** État d'une chanson qu'on vient de charger. */
  function creer() {
    return { phase: 'chargee', titre: false, ligne: null, proposition: null, bascules: {}, trouAffiche: false };
  }

  /** Nombre de mots à trouver de la chanson. */
  function nbMots(chanson) {
    return Paroles.chanson.motsATrouver(chanson).length;
  }

  /** Vrai si la ligne en cours est dans le passage à trou. */
  function dansLeTrou(etat, chanson) {
    const trou = Paroles.chanson.passage(chanson);
    return !!trou && etat.ligne != null && etat.ligne >= trou.debut && etat.ligne <= trou.fin;
  }

  /**
   * Évaluation de la proposition, mot par mot (module comparaison) :
   * bascules de l'opérateur comprises.
   */
  function evaluation(etat, chanson, accents) {
    return Paroles.comparaison.evaluer({
      attendus: Paroles.chanson.motsATrouver(chanson).map((m) => m.texte),
      proposes: etat.proposition || [],
      bascules: etat.bascules || {},
      joker: etat.joker || [],
      accents
    });
  }

  /** « bonne » ou « mauvaise » une fois le résultat révélé, sinon null. */
  function statut(etat, chanson, accents) {
    if (!estRevele(etat)) return null;
    return evaluation(etat, chanson, accents).statut;
  }

  /**
   * Index de la dernière ligne qu'on peut afficher : le défilement va
   * jusqu'au bout de la chanson, y compris après le trou (retour d'essai 0.4.0).
   */
  function derniereLigneAccessible(etat, chanson) {
    return chanson.lignes.length - 1;
  }

  /** Vrai une fois le résultat révélé (avec ou sans la correction). */
  function estRevele(etat) {
    return etat.phase === 'revele' || etat.phase === 'corrige';
  }

  /** Mots d'une proposition, nettoyés, un par mot à trouver. */
  function motsPropres(mots, nombre) {
    const resultat = [];
    for (let k = 0; k < nombre; k += 1) resultat.push(mots && mots[k] != null ? String(mots[k]).trim() : '');
    return resultat;
  }

  /**
   * Étape affichée à l'opérateur (section 3.3) :
   * 'chargee', 'intro', 'defilement' ou 'trou'.
   */
  function etape(etat, chanson) {
    if (etat.phase !== 'jeu') return etat.phase; // chargee, intro, saisie, bloque, revele, corrige
    return dansLeTrou(etat, chanson) ? 'trou' : 'defilement';
  }

  /** Vrai si la ligne en cours est dans le passage à trou ou après. */
  function auTrouOuApres(etat, chanson) {
    const trou = Paroles.chanson.passage(chanson);
    return !!trou && etat.ligne != null && etat.ligne >= trou.debut;
  }

  /**
   * Effet de « Commencer » : si le titre est à l'écran, on passe d'abord par
   * un écran sans paroles (intro) ; sinon, la ligne 1 s'affiche directement.
   */
  function demarrer(etat) {
    if (etat.phase === 'chargee' && etat.titre) return { phase: 'intro', titre: false, ligne: null };
    return { phase: 'jeu', titre: false, ligne: 0 };
  }

  /* Chaque action : condition pour être possible, et effet. */
  const ACTIONS = {
    afficherTitre: {
      possible: (etat) => etat.phase === 'chargee',
      effet: (etat) => ({ titre: !etat.titre })
    },
    commencer: {
      possible: (etat, chanson) => (etat.phase === 'chargee' || etat.phase === 'intro') && chanson.lignes.length > 0,
      effet: demarrer
    },
    ligneSuivante: {
      possible: (etat, chanson) => {
        if (etat.phase === 'chargee' || etat.phase === 'intro') return chanson.lignes.length > 0;
        if (etat.phase === 'jeu') return etat.ligne < derniereLigneAccessible(etat, chanson);
        if (estRevele(etat)) return ligneApresRevelation(etat, chanson) < chanson.lignes.length;
        return false; // saisie et blocage : défilement arrêté
      },
      effet: (etat, chanson) => {
        if (etat.phase === 'jeu') return { ligne: etat.ligne + 1 };
        if (estRevele(etat)) return { ligne: ligneApresRevelation(etat, chanson), trouAffiche: false };
        return demarrer(etat);
      }
    },
    lignePrecedente: {
      possible: (etat) => {
        if (etat.phase === 'jeu') return etat.ligne > 0;
        // Après la révélation, une fois les paroles reprises : défilement libre.
        if (estRevele(etat)) return !etat.trouAffiche && etat.ligne > 0;
        return false;
      },
      effet: (etat) => ({ ligne: etat.ligne - 1 })
    },

    /* ----- Lot 4 : saisie, blocage, révélation ----- */
    saisir: {
      // Dès qu'une ligne du trou est à l'antenne, ou plus tard (défilement libre).
      possible: (etat, chanson) => etat.phase === 'jeu' && auTrouOuApres(etat, chanson),
      effet: (etat, chanson) => ({
        phase: 'saisie',
        trouAffiche: true,
        proposition: etat.proposition || motsPropres([], nbMots(chanson))
      })
    },
    validerProposition: {
      // Entrée : la proposition tapée part sur les écrans (rien ne s'affiche pendant la frappe).
      possible: (etat) => etat.phase === 'saisie',
      effet: (etat, chanson, a) => ({ proposition: motsPropres(a.mots, nbMots(chanson)) })
    },
    bloquer: {
      // Ctrl+Entrée : les cases sont retenues telles qu'elles sont, puis verrouillées.
      possible: (etat) => etat.phase === 'saisie',
      effet: (etat, chanson, a) => ({
        phase: 'bloque',
        proposition: a.mots ? motsPropres(a.mots, nbMots(chanson)) : etat.proposition
      })
    },
    debloquer: {
      possible: (etat) => etat.phase === 'bloque',
      effet: () => ({ phase: 'saisie' })
    },
    reveler: {
      // R : tout le résultat d'un coup (justes en vert, faux en rouge).
      possible: (etat) => etat.phase === 'bloque',
      effet: () => ({ phase: 'revele' })
    },
    corriger: {
      // Maj+R : les mots faux sont remplacés par le bon mot.
      possible: (etat) => etat.phase === 'revele',
      effet: () => ({ phase: 'corrige' })
    },
    basculer: {
      possible: (etat, chanson, a) =>
        (etat.phase === 'bloque' || estRevele(etat)) &&
        a.index >= 0 && a.index < nbMots(chanson) && (etat.joker || []).indexOf(a.index) < 0,
      effet: (etat, chanson, a) => {
        const juste = evaluation(etat, chanson, a.accents).mots[a.index].juste;
        const bascules = Object.assign({}, etat.bascules);
        bascules[a.index] = !juste;
        return { bascules };
      }
    }
  };

  /**
   * Après la révélation, « Ligne suivante » saute directement à la première
   * ligne qui suit le trou (les lignes du trou étaient affichées ensemble).
   */
  function ligneApresRevelation(etat, chanson) {
    if (!etat.trouAffiche) return etat.ligne + 1;
    return Math.max(etat.ligne + 1, Paroles.chanson.passage(chanson).fin + 1);
  }

  /** Une action sous forme d'objet { type, ... } (un simple nom est accepté). */
  function normaliser(action) {
    return typeof action === 'string' ? { type: action } : action || {};
  }

  /** Indique si une action est possible maintenant. */
  function possible(etat, chanson, action) {
    const a = normaliser(action);
    const definition = ACTIONS[a.type];
    return !!definition && definition.possible(etat, chanson, a);
  }

  /** Applique une action ; renvoie le même état si elle est impossible. */
  function appliquer(etat, chanson, action) {
    if (!possible(etat, chanson, action)) return etat;
    const a = normaliser(action);
    return Object.assign({}, etat, ACTIONS[a.type].effet(etat, chanson, a));
  }

  /**
   * Lignes à montrer sur les écrans de sortie : la ligne en cours puis les
   * suivantes (réglage 1, 2 ou 3 lignes), sans dépasser l'arrêt au trou.
   */
  function lignesVisibles(etat, chanson, nombre) {
    if (etat.ligne == null) return [];
    const fin = Math.min(etat.ligne + nombre - 1, derniereLigneAccessible(etat, chanson));
    const lignes = [];
    for (let i = etat.ligne; i <= fin; i += 1) lignes.push(i);
    return lignes;
  }

  /** Ligne repérée comme « suivante » sur l'écran opérateur, ou null. */
  function ligneSuivanteIndex(etat, chanson) {
    if (etat.ligne == null) return chanson.lignes.length ? 0 : null;
    return etat.ligne < derniereLigneAccessible(etat, chanson) ? etat.ligne + 1 : null;
  }

  /**
   * Historique pour « Annuler la dernière action », limité en taille
   * (fonctionnement continu sans ralentissement, section 12).
   */
  function creerHistorique(tailleMax) {
    const max = tailleMax || 200;
    let pile = [];
    return {
      memoriser(etat) {
        pile.push(etat);
        if (pile.length > max) pile = pile.slice(pile.length - max);
      },
      annuler() { return pile.length ? pile.pop() : null; },
      peutAnnuler() { return pile.length > 0; },
      taille() { return pile.length; },
      vider() { pile = []; }
    };
  }

  Paroles.jeu = {
    creer,
    etape,
    possible,
    appliquer,
    lignesVisibles,
    ligneSuivanteIndex,
    derniereLigneAccessible,
    dansLeTrou,
    estRevele,
    evaluation,
    statut,
    creerHistorique
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
