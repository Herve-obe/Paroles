/*
 * Module « choixTheme » : choix du thème et de la chanson à l'écran
 * (lot 8, 0.8.4 ; décision du formateur du 14 décembre 2026, section 3.2.2).
 * 0.8.5 (dossier de la production, 17 décembre 2026) : 4 thèmes par manche,
 * chacun avec ses points (20, 30, 40, 50) ; un thème joué ne peut plus être
 * choisi (il reste à l'écran, grisé) ; les deux candidats choisissent à tour
 * de rôle.
 *
 * En régie, l'opérateur prépare la manche : 4 thèmes, leurs points et 2
 * chansons par thème, et le candidat qui choisit en premier. Étapes :
 *   'pret'     préparé, rien à l'écran ;
 *   'themes'   les 4 thèmes s'affichent, un par un (les thèmes joués grisés) ;
 *   'designe'  le thème désigné par le candidat est en surbrillance, les
 *              autres atténués (on peut changer d'avis) ;
 *   'valide'   le candidat a validé : le thème clignote, les autres
 *              disparaissent, il monte en haut, les 2 cartouches de chanson
 *              (titre, « Artiste - année ») arrivent dessous ;
 *   'chanson'  l'opérateur a cliqué la chanson choisie : elle est chargée,
 *              prête pour « Afficher le titre » (qui retire le choix et
 *              marque le thème comme joué).
 *
 * Un état est un objet simple :
 *   { themes: [{ nom, points, chansons: [id, id] }] × 4, premier: 1 | 2,
 *     joues: [numéros de thème], etape, designe, chanson }
 * Ce module ne touche pas à la page.
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  const NOMBRE_THEMES = 4;
  const NOMBRE_CHANSONS = 2;
  /* Manches préparées à l'avance (conducteur de la production, 0.8.7). */
  const NOMBRE_MANCHES = 2;
  /* Points proposés par défaut, dans l'ordre des thèmes (dossier de la production). */
  const POINTS_DEFAUT = [20, 30, 40, 50];
  const POINTS_PERMIS = [10, 20, 30, 40, 50];
  /* Nombre de mots à trouver demandé par la production selon les points (« POINTS THEME »). */
  const MOTS_PAR_POINTS = { 20: 3, 30: 5, 40: 6, 50: 8 };

  /** Points lus (nombre ou texte), ou null s'ils ne sont pas permis. */
  function lirePoints(v) {
    const n = Number(v);
    return POINTS_PERMIS.indexOf(n) >= 0 ? n : null;
  }

  /** Numéro de manche (1 ou 2), ou null. */
  function lireNumeroManche(v) {
    const n = Number(v);
    return Number.isInteger(n) && n >= 1 && n <= NOMBRE_MANCHES ? n : null;
  }

  /** Thèmes de la conduite, avec leurs chansons dans l'ordre de la conduite. */
  function themesDisponibles(em) {
    const E = Paroles.emission;
    return E.themes(em).map((nom) => ({
      nom,
      chansons: E.ordreAffiche(em, nom)
    }));
  }

  /** Préparation proposée : les 4 premiers thèmes qui ont au moins 2 chansons, leurs 2 premières chansons, 20 à 50 points. */
  function proposer(em) {
    return themesDisponibles(em)
      .filter((t) => t.chansons.length >= NOMBRE_CHANSONS)
      .slice(0, NOMBRE_THEMES)
      .map((t, i) => ({ theme: t.nom, points: POINTS_DEFAUT[i], chansons: t.chansons.slice(0, NOMBRE_CHANSONS) }));
  }

  /**
   * Préparation proposée pour une manche (0.8.7) : les thèmes des chansons
   * de cette manche (clé « manche » du .txt), rangés par points croissants
   * (points des chansons, sinon selon leur place), avec leurs 2 premières
   * chansons dans l'ordre de la conduite ; 4 thèmes au plus.
   */
  function proposerManche(em, n) {
    const manche = String(n);
    const E = Paroles.emission;
    const themes = E.themes(em).map((nom) => {
      const ids = E.ordreAffiche(em, nom).filter((id) => E.trouver(em, id).manche === manche);
      const points = ids.map((id) => lirePoints(E.trouver(em, id).points)).find((p) => p !== null);
      return { theme: nom, points: points === undefined ? null : points, chansons: ids.slice(0, NOMBRE_CHANSONS) };
    }).filter((t) => t.chansons.length > 0);
    // Ordre : par points (les thèmes sans points après), puis ordre alphabétique (stable).
    themes.sort((a, b) => (a.points === null ? 99 : a.points) - (b.points === null ? 99 : b.points));
    return themes.slice(0, NOMBRE_THEMES).map((t, i) => ({ theme: t.theme, points: t.points === null ? POINTS_DEFAUT[i] : t.points, chansons: t.chansons }));
  }

  /** Préparation d'une manche relue (fichier, mémoire), ou null si elle est abîmée. */
  function normaliserManche(source) {
    if (!source || typeof source !== 'object' || !Array.isArray(source.themes) || source.themes.length !== NOMBRE_THEMES) return null;
    const themes = source.themes.map((t) => (t && typeof t === 'object' ? {
      theme: String(t.theme == null ? '' : t.theme).trim(),
      points: lirePoints(t.points),
      chansons: Array.isArray(t.chansons) ? t.chansons.slice(0, NOMBRE_CHANSONS).map((id) => String(id || '')) : []
    } : null));
    if (themes.some((t) => !t || !t.theme || t.points === null || t.chansons.length !== NOMBRE_CHANSONS)) return null;
    if (source.premier !== 1 && source.premier !== 2) return null;
    return { themes, premier: source.premier };
  }

  /**
   * Préparation d'une manche (1 ou 2) : celle enregistrée dans l'émission,
   * sinon la proposition. Rend une copie : { themes, premier, enregistree }.
   */
  function prepManche(em, n) {
    const enregistree = (em.manches || [])[n - 1];
    if (enregistree) return { themes: JSON.parse(JSON.stringify(enregistree.themes)), premier: enregistree.premier, enregistree: true };
    return { themes: proposerManche(em, n), premier: 1, enregistree: false };
  }

  /** Enregistre la préparation d'une manche dans l'émission (copie). */
  function enregistrerManche(em, n, prep, premier) {
    if (!Array.isArray(em.manches)) em.manches = [null, null];
    em.manches[n - 1] = normaliserManche({ themes: JSON.parse(JSON.stringify(prep)), premier: Number(premier) === 2 ? 2 : 1 });
    return em.manches[n - 1];
  }

  /**
   * Vérifie une préparation.
   * @param {{theme: string, chansons: string[]}[]} prep
   * @returns {{ok: boolean, erreurs: string[]}}
   */
  function verifier(prep, em) {
    const erreurs = [];
    const liste = Array.isArray(prep) ? prep : [];
    if (liste.length !== NOMBRE_THEMES) erreurs.push('Il faut 4 thèmes, avec 2 chansons chacun.');
    const vus = [];
    liste.forEach((t, i) => {
      const nom = String((t && t.theme) || '').trim();
      const n = 'Thème ' + (i + 1) + ' : ';
      if (!nom) erreurs.push(n + 'choisissez un thème.');
      else if (vus.indexOf(nom) >= 0) erreurs.push('« ' + nom + ' » est choisi deux fois : choisissez 4 thèmes différents.');
      else vus.push(nom);
      if (t && t.points !== undefined && lirePoints(t.points) === null) erreurs.push(n + 'choisissez les points (10, 20, 30, 40 ou 50).');
      const ids = Array.isArray(t && t.chansons) ? t.chansons.filter(Boolean) : [];
      if (ids.length !== NOMBRE_CHANSONS || ids[0] === ids[1]) erreurs.push(n + 'choisissez 2 chansons différentes.');
      else if (ids.some((id) => !Paroles.emission.trouver(em, id))) erreurs.push(n + 'une chanson n\'est plus dans la conduite.');
    });
    return { ok: erreurs.length === 0, erreurs };
  }

  /**
   * Avertissements, sans bloquer : chansons dont le nombre de mots à trouver
   * ne correspond pas aux points du thème (table de la production).
   */
  function controlerMots(prep, em) {
    const avertissements = [];
    (Array.isArray(prep) ? prep : []).forEach((t) => {
      const points = lirePoints(t && t.points);
      const attendus = points ? MOTS_PAR_POINTS[points] : undefined;
      if (!attendus) return;
      (Array.isArray(t.chansons) ? t.chansons : []).forEach((id) => {
        const c = id && Paroles.emission.trouver(em, id);
        if (!c) return;
        const n = Paroles.chanson.motsATrouver(c).length;
        const debut = String(t.theme).trim() + ' (' + points + ' points) : « ' + c.titre + ' » ';
        if (n === 0) avertissements.push(debut + 'n\'a pas de mots à trouver (' + attendus + ' attendus).');
        else if (n !== attendus) avertissements.push(debut + 'a ' + n + ' mot' + (n > 1 ? 's' : '') + ' à trouver au lieu de ' + attendus + '.');
      });
    });
    return avertissements;
  }

  /**
   * Choix préparé (étape « pret »), à partir d'une préparation vérifiée.
   * options.premier : candidat qui choisit en premier (1 ou 2, tirage au sort).
   */
  function creer(prep, options) {
    const o = options || {};
    return {
      themes: prep.map((t, i) => ({
        nom: String(t.theme).trim(),
        points: lirePoints(t.points) || POINTS_DEFAUT[i] || 20,
        chansons: t.chansons.slice(0, NOMBRE_CHANSONS)
      })),
      premier: o.premier === 2 || o.premier === '2' ? 2 : 1,
      manche: lireNumeroManche(o.manche), // manche préparée d'où vient le choix (0.8.7), ou null
      joues: [],
      etape: 'pret',
      designe: null,
      chanson: null
    };
  }

  const estJoue = (e, i) => (e.joues || []).indexOf(i) >= 0;

  /* Actions : condition pour être possible, et nouvel état. */
  const ACTIONS = {
    envoyer: {
      possible: (e) => e.etape === 'pret',
      effet: (e) => ({ etape: 'themes', designe: null, chanson: null })
    },
    // Retiré après le choix de la chanson (« Afficher le titre ») : le thème est joué.
    retirer: {
      possible: (e) => e.etape !== 'pret',
      effet: (e) => ({
        etape: 'pret', designe: null, chanson: null,
        joues: e.etape === 'chanson' && !estJoue(e, e.designe) ? (e.joues || []).concat([e.designe]) : (e.joues || [])
      })
    },
    designer: {
      possible: (e, a) => (e.etape === 'themes' || e.etape === 'designe') && a.theme >= 0 && a.theme < e.themes.length && !estJoue(e, a.theme),
      effet: (e, a) => ({ etape: 'designe', designe: a.theme })
    },
    // « Remettre en jeu » un thème marqué joué par erreur.
    rendre: {
      possible: (e, a) => (e.etape === 'pret' || e.etape === 'themes') && estJoue(e, a.theme),
      effet: (e, a) => ({ joues: e.joues.filter((i) => i !== a.theme) })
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

  /** Touches 1 à 4 (et Stream Deck) : désigner un thème, ou, thème validé, choisir une chanson. */
  function actionDuNumero(etat, n) {
    if (!etat) return null;
    const action = etat.etape === 'valide' || etat.etape === 'chanson'
      ? { type: 'choisir', chanson: n - 1 }
      : { type: 'designer', theme: n - 1 };
    return possible(etat, action) ? action : null;
  }

  /** Points du thème désigné (ou validé), ou null. */
  function pointsDuTheme(etat) {
    if (!etat || etat.designe === null || !etat.themes[etat.designe]) return null;
    return etat.themes[etat.designe].points;
  }

  /** Candidat qui choisit maintenant : celui qui commence, puis l'autre, à tour de rôle. */
  function candidatDuTour(etat) {
    if (!etat) return 1;
    const premier = etat.premier === 2 ? 2 : 1;
    return (etat.joues || []).length % 2 === 0 ? premier : 3 - premier;
  }

  /** Vrai quand les 4 thèmes ont été joués. */
  function mancheTerminee(etat) {
    return !!etat && etat.themes.every((t, i) => estJoue(etat, i));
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
      joues: (etat.joues || []).slice(),
      designe: etat.designe,
      chansons,
      chanson: etat.chanson
    };
  }

  /** Choix relu (sauvegarde automatique) : sûr, ou null. */
  function normaliser(s) {
    if (!s || typeof s !== 'object' || !Array.isArray(s.themes) || s.themes.length !== NOMBRE_THEMES) return null;
    const themes = s.themes.map((t, i) => ({
      nom: String((t && t.nom) || '').slice(0, 200),
      points: lirePoints(t && t.points) || POINTS_DEFAUT[i],
      chansons: (Array.isArray(t && t.chansons) ? t.chansons : []).slice(0, NOMBRE_CHANSONS).map(String)
    }));
    const joues = [];
    (Array.isArray(s.joues) ? s.joues : []).forEach((i) => {
      if (Number.isInteger(i) && i >= 0 && i < NOMBRE_THEMES && joues.indexOf(i) < 0) joues.push(i);
    });
    if (themes.some((t) => !t.nom || t.chansons.length !== NOMBRE_CHANSONS)) return null;
    const ETAPES = ['pret', 'themes', 'designe', 'valide', 'chanson'];
    let etape = ETAPES.indexOf(s.etape) >= 0 ? s.etape : 'pret';
    const designe = Number.isInteger(s.designe) && s.designe >= 0 && s.designe < NOMBRE_THEMES ? s.designe : null;
    const chanson = Number.isInteger(s.chanson) && s.chanson >= 0 && s.chanson < NOMBRE_CHANSONS ? s.chanson : null;
    if (designe === null && ETAPES.indexOf(etape) >= 2) etape = 'themes';
    if (chanson === null && etape === 'chanson') etape = 'valide';
    return {
      themes, premier: s.premier === 2 ? 2 : 1, manche: lireNumeroManche(s.manche), joues, etape,
      designe: etape === 'pret' || etape === 'themes' ? null : designe, chanson: etape === 'chanson' ? chanson : null
    };
  }

  /** Deuxième ligne d'un cartouche de chanson : « Artiste - année ». */
  function sousTitre(c) {
    return [c.artiste, c.annee].map((x) => String(x || '').trim()).filter(Boolean).join(' - ');
  }

  Paroles.choixTheme = {
    NOMBRE_THEMES, NOMBRE_CHANSONS, NOMBRE_MANCHES, POINTS_DEFAUT, POINTS_PERMIS, MOTS_PAR_POINTS,
    themesDisponibles, proposer, proposerManche, normaliserManche, prepManche, enregistrerManche, verifier, controlerMots, creer, normaliser, possible, appliquer, actionDuNumero,
    pointsDuTheme, candidatDuTour, mancheTerminee, chansonChoisie, pourEcran, sousTitre
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
