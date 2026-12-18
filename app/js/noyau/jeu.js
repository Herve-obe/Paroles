/*
 * Module « jeu » : déroulé d'une chanson, étape par étape.
 * Référence : cahier des charges, sections 3.3 et 5.
 *
 * L'état du déroulé est un petit objet :
 *   { phase, titre: true/false, ligne: index ou null,
 *     proposition: [mots validés] ou null, bascules: { index: juste/faux },
 *     trouAffiche: true tant que les écrans montrent le passage à trou du jeu,
 *     joker: [index des mots révélés par le joker « 2 mots »],
 *     jokers: { deuxMots: { candidat } ou null,
 *               troisPropositions: { candidat, ordre: [3 sources], visible } ou null } }
 * Phases : 'chargee', 'intro' (écran sans paroles entre le titre et la
 * ligne 1), 'jeu' (défilement), 'saisie', 'bloque', 'revele' (résultat :
 * justes en vert, faux en rouge), 'corrige' (correction affichée).
 *
 * Une action est un nom (« ligneSuivante ») ou un objet quand elle a besoin
 * de précisions : { type: 'validerProposition', mots }, { type: 'bloquer', mots },
 * { type: 'basculer', index, accents }, { type: 'jokerDeuxMots', mots, cases, candidat },
 * { type: 'jokerTroisPropositions', ordre, candidat }, { type: 'choisirVersion', version }.
 *
 * Jokers (lot 5, section 7) : chacun une fois par chanson, seulement pendant
 * la saisie. Le compteur de chaque candidat est tenu par le module émission ;
 * ici, on note seulement quel candidat a utilisé quel joker.
 *
 * « appliquer » ne modifie jamais l'état reçu : il en renvoie un nouveau.
 * On peut donc garder les états précédents pour « Annuler la dernière action ».
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  /** État d'une chanson qu'on vient de charger. */
  function creer() {
    return {
      phase: 'chargee', titre: false, ligne: null, proposition: null, bascules: {}, trouAffiche: false,
      joker: [], jokers: { deuxMots: null, troisPropositions: null }
    };
  }

  /** Jokers de l'état (un état plus ancien n'en a pas). */
  function jokersDe(etat) {
    return Object.assign({ deuxMots: null, troisPropositions: null }, etat.jokers || {});
  }

  /* ----- Joker « 2 mots » (section 7.1) ----- */

  /**
   * Mots révélés par défaut : les 2 premiers encore vides dans les cases ;
   * s'il en reste moins de 2, les premières cases remplies (décision 11).
   * @param {string[]} mots  contenu actuel des cases
   */
  function casesDeuxMots(etat, chanson, mots) {
    const n = nbMots(chanson);
    const libres = [];
    for (let k = 0; k < n; k += 1) if ((etat.joker || []).indexOf(k) < 0) libres.push(k);
    const vide = (k) => !(mots && mots[k] != null && String(mots[k]).trim());
    const choix = libres.filter(vide).concat(libres.filter((k) => !vide(k)));
    return choix.slice(0, 2).sort((a, b) => a - b);
  }

  /**
   * Choix des 2 mots dans la fenêtre du joker (retour d'essai 0.5.0) :
   * cocher un 3e mot décoche le plus ancien, pour qu'il n'y en ait jamais
   * plus de 2 ; décocher un mot le retire.
   * @param {number[]} choix  mots cochés, du plus ancien au plus récent
   * @param {number} k        mot cliqué
   * @returns {number[]} nouveau choix, du plus ancien au plus récent
   */
  function cocherDeuxMots(choix, k) {
    if (choix.indexOf(k) >= 0) return choix.filter((x) => x !== k);
    return choix.concat([k]).slice(-2);
  }

  /** Les 2 cases choisies par l'opérateur, si elles sont valables ; sinon le choix par défaut. */
  function casesChoisies(etat, chanson, a) {
    const n = nbMots(chanson);
    const c = Array.isArray(a.cases) ? a.cases.map(Number) : null;
    const valable = c && c.length === 2 && c[0] !== c[1] &&
      c.every((k) => Number.isInteger(k) && k >= 0 && k < n && (etat.joker || []).indexOf(k) < 0);
    return valable ? c.slice().sort((x, y) => x - y) : casesDeuxMots(etat, chanson, a.mots);
  }

  /** Les mots du joker « 2 mots » gardent toujours le bon mot. */
  function avecMotsDuJoker(etat, chanson, mots) {
    const bons = Paroles.chanson.motsATrouver(chanson);
    const resultat = mots.slice();
    (etat.joker || []).forEach((k) => { resultat[k] = bons[k].mot; });
    return resultat;
  }

  /*
   * ----- Joker « 2 propositions » (section 7.2) -----
   * Décision du 18 décembre 2026 (réponse de la prod) : la vraie phrase et une
   * seule fausse. Le joker s'appelait « 3 propositions » : son nom interne
   * (troisPropositions, jokerTroisPropositions) est gardé pour que les émissions
   * déjà enregistrées et les préférences restent lisibles.
   */

  /** Mots d'une fausse proposition, sans ponctuation, un par mot à trouver. */
  function motsDe(texte) {
    const M = Paroles.mots;
    return M.decouper(texte).filter(M.estMot).map(M.nettoyer);
  }

  /** Les 2 sources : 0 = la bonne réponse, 1 = la fausse proposition (« # faux1: »). */
  function sources(chanson) {
    return [Paroles.chanson.motsATrouver(chanson).map((m) => m.mot), motsDe(chanson.faux1)];
  }

  /** Nombre de versions montrées par le joker. */
  const NB_VERSIONS = 2;

  /** Ordre tiré au hasard au déclenchement du joker (puis fixe). */
  function tirerOrdre(hasard) {
    const tirage = hasard || Math.random;
    const ordre = [0, 1];
    for (let i = ordre.length - 1; i > 0; i -= 1) {
      const j = Math.floor(tirage() * (i + 1));
      const t = ordre[i]; ordre[i] = ordre[j]; ordre[j] = t;
    }
    return ordre;
  }

  function ordreValable(ordre) {
    return Array.isArray(ordre) && ordre.length === NB_VERSIONS && ordre.slice().sort().join() === '0,1';
  }

  /**
   * Les 2 versions repérées A, B, dans l'ordre tiré. Les mots révélés par
   * le joker « 2 mots » sont le vrai mot, identique dans les 2 versions.
   * Un état enregistré par une ancienne version (ordre à 3) perd la source 2.
   * @returns {Array<{lettre: string, mots: Array<{texte: string, joker: boolean}>}>}
   */
  function versions(etat, chanson) {
    const t = jokersDe(etat).troisPropositions;
    if (!t) return [];
    const s = sources(chanson);
    const joker = etat.joker || [];
    return t.ordre.filter((source) => source < s.length).map((source, i) => ({
      lettre: 'AB'.charAt(i),
      mots: s[0].map((bon, k) => (joker.indexOf(k) >= 0 ? { texte: bon, joker: true } : { texte: s[source][k] || '', joker: false }))
    }));
  }

  /** Les versions ne restent à l'écran que jusqu'au choix (ou à la validation). */
  function sansVersions(etat) {
    const j = jokersDe(etat);
    if (!j.troisPropositions || !j.troisPropositions.visible) return {};
    return { jokers: Object.assign({}, j, { troisPropositions: Object.assign({}, j.troisPropositions, { visible: false }) }) };
  }

  /** Nombre de mots à trouver de la chanson. */
  function nbMots(chanson) {
    return Paroles.chanson.motsATrouver(chanson).length;
  }

  /**
   * Vrai si la ligne en cours contient des mots à trouver. Une ligne en clair
   * entre deux passages (lot 8) n'est pas dans le trou.
   */
  function dansLeTrou(etat, chanson) {
    return etat.ligne != null && Paroles.chanson.ligneATrou(chanson, etat.ligne);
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
      effet: (etat, chanson, a) => Object.assign(sansVersions(etat), {
        proposition: avecMotsDuJoker(etat, chanson, motsPropres(a.mots, nbMots(chanson)))
      })
    },
    bloquer: {
      // Ctrl+Entrée : les cases sont retenues telles qu'elles sont, puis verrouillées.
      possible: (etat) => etat.phase === 'saisie',
      effet: (etat, chanson, a) => Object.assign(sansVersions(etat), {
        phase: 'bloque',
        proposition: a.mots ? avecMotsDuJoker(etat, chanson, motsPropres(a.mots, nbMots(chanson))) : etat.proposition
      })
    },

    /* ----- Lot 5 : jokers ----- */
    jokerDeuxMots: {
      possible: (etat, chanson) => etat.phase === 'saisie' && !jokersDe(etat).deuxMots && Paroles.chanson.deuxMotsDisponible(chanson),
      effet: (etat, chanson, a) => {
        const cases = casesChoisies(etat, chanson, a);
        const joker = (etat.joker || []).concat(cases).sort((x, y) => x - y);
        const suivant = Object.assign({}, etat, { joker });
        return {
          joker,
          // Seuls les mots révélés s'ajoutent à ce qui est déjà affiché.
          proposition: avecMotsDuJoker(suivant, chanson, etat.proposition || motsPropres([], nbMots(chanson))),
          jokers: Object.assign({}, jokersDe(etat), { deuxMots: { candidat: a.candidat || null } })
        };
      }
    },
    jokerTroisPropositions: {
      possible: (etat, chanson) => etat.phase === 'saisie' && !jokersDe(etat).troisPropositions &&
        Paroles.chanson.troisPropositionsDisponible(chanson),
      effet: (etat, chanson, a) => ({
        jokers: Object.assign({}, jokersDe(etat), {
          troisPropositions: { candidat: a.candidat || null, ordre: ordreValable(a.ordre) ? a.ordre.slice() : [0, 1], visible: true }
        })
      })
    },
    choisirVersion: {
      // Le candidat choisit A ou B : les cases non verrouillées en reprennent les mots.
      possible: (etat, chanson, a) => {
        const t = jokersDe(etat).troisPropositions;
        return etat.phase === 'saisie' && !!t && t.visible && a.version >= 0 && a.version < versions(etat, chanson).length;
      },
      effet: (etat, chanson, a) => Object.assign(sansVersions(etat), {
        proposition: avecMotsDuJoker(etat, chanson, versions(etat, chanson)[a.version].mots.map((m) => m.texte))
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
      // (un mot révélé par le joker « 2 mots » est toujours juste)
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
      vider() { pile = []; },
      // Sauvegarde automatique (lot 6) : l'historique se range et se relit.
      liste() { return pile.slice(); },
      remplacer(etats) { pile = Array.isArray(etats) ? etats.slice(-max) : []; }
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
    creerHistorique,
    jokersDe,
    casesDeuxMots,
    cocherDeuxMots,
    versions,
    tirerOrdre
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
