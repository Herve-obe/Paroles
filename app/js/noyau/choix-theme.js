/*
 * Module « choixTheme » : choix du thème et de la chanson à l'écran
 * (lot 8, 0.8.4 ; décision du formateur du 14 décembre 2026, section 3.2.2).
 *
 * En régie, l'opérateur prépare 3 thèmes et 2 chansons par thème. Étapes :
 *   'pret'     préparé, rien à l'écran ;
 *   'themes'   les 3 thèmes s'affichent, un par un ;
 *   'designe'  le thème désigné par le candidat est en surbrillance, les
 *              deux autres atténués (on peut changer d'avis) ;
 *   'valide'   le candidat a validé : le thème clignote, les deux autres
 *              disparaissent, il monte en haut, les 2 cartouches de chanson
 *              (titre, « Artiste - année ») arrivent dessous ;
 *   'chanson'  l'opérateur a cliqué la chanson choisie : elle est chargée,
 *              prête pour « Afficher le titre » (qui retire le choix).
 *
 * Un état est un objet simple :
 *   { themes: [{ nom, chansons: [id, id] }] × 3, etape, designe, chanson }
 * Ce module ne touche pas à la page.
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  const NOMBRE_THEMES = 3;
  const NOMBRE_CHANSONS = 2;

  /** Thèmes de la conduite, avec leurs chansons dans l'ordre de la conduite. */
  function themesDisponibles(em) {
    const E = Paroles.emission;
    return E.themes(em).map((nom) => ({
      nom,
      chansons: E.ordreAffiche(em, nom)
    }));
  }

  /** Préparation proposée : les 3 premiers thèmes qui ont au moins 2 chansons, leurs 2 premières chansons. */
  function proposer(em) {
    return themesDisponibles(em)
      .filter((t) => t.chansons.length >= NOMBRE_CHANSONS)
      .slice(0, NOMBRE_THEMES)
      .map((t) => ({ theme: t.nom, chansons: t.chansons.slice(0, NOMBRE_CHANSONS) }));
  }

  /**
   * Vérifie une préparation.
   * @param {{theme: string, chansons: string[]}[]} prep
   * @returns {{ok: boolean, erreurs: string[]}}
   */
  function verifier(prep, em) {
    const erreurs = [];
    const liste = Array.isArray(prep) ? prep : [];
    if (liste.length !== NOMBRE_THEMES) erreurs.push('Il faut 3 thèmes, avec 2 chansons chacun.');
    const vus = [];
    liste.forEach((t, i) => {
      const nom = String((t && t.theme) || '').trim();
      const n = 'Thème ' + (i + 1) + ' : ';
      if (!nom) erreurs.push(n + 'choisissez un thème.');
      else if (vus.indexOf(nom) >= 0) erreurs.push('« ' + nom + ' » est choisi deux fois : choisissez 3 thèmes différents.');
      else vus.push(nom);
      const ids = Array.isArray(t && t.chansons) ? t.chansons.filter(Boolean) : [];
      if (ids.length !== NOMBRE_CHANSONS || ids[0] === ids[1]) erreurs.push(n + 'choisissez 2 chansons différentes.');
      else if (ids.some((id) => !Paroles.emission.trouver(em, id))) erreurs.push(n + 'une chanson n\'est plus dans la conduite.');
    });
    return { ok: erreurs.length === 0, erreurs };
  }

  /** Choix préparé (étape « pret »), à partir d'une préparation vérifiée. */
  function creer(prep) {
    return {
      themes: prep.map((t) => ({ nom: String(t.theme).trim(), chansons: t.chansons.slice(0, NOMBRE_CHANSONS) })),
      etape: 'pret',
      designe: null,
      chanson: null
    };
  }

  /* Actions : condition pour être possible, et nouvel état. */
  const ACTIONS = {
    envoyer: {
      possible: (e) => e.etape === 'pret',
      effet: (e) => ({ etape: 'themes', designe: null, chanson: null })
    },
    retirer: {
      possible: (e) => e.etape !== 'pret',
      effet: () => ({ etape: 'pret', designe: null, chanson: null })
    },
    designer: {
      possible: (e, a) => (e.etape === 'themes' || e.etape === 'designe') && a.theme >= 0 && a.theme < e.themes.length,
      effet: (e, a) => ({ etape: 'designe', designe: a.theme })
    },
    valider: {
      possible: (e) => e.etape === 'designe',
      effet: () => ({ etape: 'valide', chanson: null })
    },
    choisir: {
      possible: (e, a) => (e.etape === 'valide' || e.etape === 'chanson') && a.chanson >= 0 && a.chanson < NOMBRE_CHANSONS,
      effet: (e, a) => ({ etape: 'chanson', chanson: a.chanson })
    },
    retour: {
      possible: (e) => e.etape === 'designe' || e.etape === 'valide' || e.etape === 'chanson',
      effet: (e) => (e.etape === 'chanson' ? { etape: 'valide', chanson: null }
        : e.etape === 'valide' ? { etape: 'designe' } : { etape: 'themes', designe: null })
    }
  };

  function possible(etat, action) {
    const a = action && ACTIONS[action.type];
    return !!(etat && a && a.possible(etat, action));
  }

  /** Nouvel état après l'action, ou le même état si elle est impossible. */
  function appliquer(etat, action) {
    if (!possible(etat, action)) return etat;
    return Object.assign({}, etat, ACTIONS[action.type].effet(etat, action));
  }

  /** Touches 1, 2, 3 (et Stream Deck) : désigner un thème, ou, thème validé, choisir une chanson. */
  function actionDuNumero(etat, n) {
    if (!etat) return null;
    const action = etat.etape === 'valide' || etat.etape === 'chanson'
      ? { type: 'choisir', chanson: n - 1 }
      : { type: 'designer', theme: n - 1 };
    return possible(etat, action) ? action : null;
  }

  /** Identifiant de la chanson choisie, ou null. */
  function chansonChoisie(etat) {
    if (!etat || etat.etape !== 'chanson' || etat.designe === null) return null;
    return etat.themes[etat.designe].chansons[etat.chanson] || null;
  }

  /**
   * Ce que montrent les écrans de sortie, ou null (rien à l'écran).
   * Les cartouches de chanson n'apparaissent qu'une fois le thème validé.
   */
  function pourEcran(etat, em) {
    if (!etat || etat.etape === 'pret') return null;
    const avecChansons = etat.etape === 'valide' || etat.etape === 'chanson';
    const chansons = avecChansons ? etat.themes[etat.designe].chansons.map((id) => {
      const c = Paroles.emission.trouver(em, id);
      return c ? { titre: c.titre, artiste: c.artiste, annee: c.annee || '' } : { titre: '', artiste: '', annee: '' };
    }) : [];
    return {
      etape: etat.etape,
      themes: etat.themes.map((t) => t.nom),
      designe: etat.designe,
      chansons,
      chanson: etat.chanson
    };
  }

  /** Choix relu (sauvegarde automatique) : sûr, ou null. */
  function normaliser(s) {
    if (!s || typeof s !== 'object' || !Array.isArray(s.themes) || s.themes.length !== NOMBRE_THEMES) return null;
    const themes = s.themes.map((t) => ({
      nom: String((t && t.nom) || '').slice(0, 200),
      chansons: (Array.isArray(t && t.chansons) ? t.chansons : []).slice(0, NOMBRE_CHANSONS).map(String)
    }));
    if (themes.some((t) => !t.nom || t.chansons.length !== NOMBRE_CHANSONS)) return null;
    const ETAPES = ['pret', 'themes', 'designe', 'valide', 'chanson'];
    let etape = ETAPES.indexOf(s.etape) >= 0 ? s.etape : 'pret';
    const designe = Number.isInteger(s.designe) && s.designe >= 0 && s.designe < NOMBRE_THEMES ? s.designe : null;
    const chanson = Number.isInteger(s.chanson) && s.chanson >= 0 && s.chanson < NOMBRE_CHANSONS ? s.chanson : null;
    if (designe === null && ETAPES.indexOf(etape) >= 2) etape = 'themes';
    if (chanson === null && etape === 'chanson') etape = 'valide';
    return { themes, etape, designe: etape === 'pret' || etape === 'themes' ? null : designe, chanson: etape === 'chanson' ? chanson : null };
  }

  /** Deuxième ligne d'un cartouche de chanson : « Artiste - année ». */
  function sousTitre(c) {
    return [c.artiste, c.annee].map((x) => String(x || '').trim()).filter(Boolean).join(' - ');
  }

  Paroles.choixTheme = {
    NOMBRE_THEMES, NOMBRE_CHANSONS,
    themesDisponibles, proposer, verifier, creer, normaliser, possible, appliquer, actionDuNumero, chansonChoisie, pourEcran, sousTitre
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
