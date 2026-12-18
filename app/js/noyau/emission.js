/*
 * Module « emission » : l'émission complète et sa conduite.
 * Référence : cahier des charges, sections 3.1, 10 et 12.
 *
 * Une émission est un objet simple, enregistrable en JSON :
 *   {
 *     schema: 1,                 numéro du format de fichier
 *     nom: 'Paroles',            nom de l'émission
 *     candidats: ['Candidat 1', 'Candidat 2'],
 *     chansons: [ ... ],         la conduite, dans l'ordre
 *     enJeu: { candidat, categorie, points },  candidat et points choisis pour la
 *                                chanson à jouer (points : valeur saisie à la main
 *                                pour « Finale »)
 *     duo: [a, b]                les 2 candidats de la manche, ceux dont les scores
 *                                et les noms vont à l'écran (lot 9) : manche 1 :
 *                                candidats 1 et 2, manche 2 : 3 et 4, finale : les
 *                                finalistes
 *     finale: null | { ... }     la finale préparée (module « finale », lot 9)
 *     suivi: { idChanson: { etat: 'a_venir' | 'en_cours' | 'jouee', resultat: null,
 *              candidat, categorie, points (notés quand le résultat est révélé) } },
 *     ajustements: { numeroCandidat: points ajoutés ou retirés à la main },
 *     manches: [manche 1, manche 2]  manches préparées à l'avance (0.8.7) :
 *              { themes: [{ theme, points, chansons: [id, id] }] × 4, premier } ou null
 *     jokersGardes: { numeroCandidat: { deuxMots, troisPropositions } }  jokers
 *                   consommés sur des chansons rejouées avec « Garder les jokers »
 *   }
 * Jokers (lot 5) : le suivi de chaque chanson note quel candidat a utilisé
 * quel joker (suivi[id].jokers). Les jokers restants d'un candidat se
 * recalculent : départ (préférences) moins les jokers utilisés. « Annuler »
 * un joker le rend donc de lui-même.
 * Scores (retour d'essai 0.4.2) : tout ou rien. Une bonne réponse rapporte
 * les points en jeu au candidat, une mauvaise 0. Le total se recalcule à
 * partir de la conduite : « Annuler » ou une chanson rejouée le corrigent
 * d'eux-mêmes.
 * La conduite est classée par thème (ordre alphabétique, chansons sans
 * thème à la fin) ; dans un thème, l'ordre est choisi à la main.
 * Le candidat et les points se choisissent d'abord, indépendamment des
 * chansons, puis la chanson à jouer (retour d'essai 0.4.1).
 * Les fonctions modifient l'émission qu'on leur donne.
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  const SCHEMA = 1;
  const CATEGORIE_DEFAUT = '10'; // points en jeu au départ
  const LIBELLES_ETAT = { a_venir: 'à venir', en_cours: 'en cours', jouee: 'jouée' };

  /** Crée une émission vide. */
  function creer() {
    return {
      schema: SCHEMA,
      nom: 'Paroles',
      candidats: ['Candidat 1', 'Candidat 2'],
      enJeu: { candidat: 1, categorie: CATEGORIE_DEFAUT, points: 0 },
      chansons: [],
      suivi: {},
      ajustements: {},
      jokersGardes: {},
      manches: [null, null], // manches préparées à l'avance (0.8.7) : { themes, premier } ou null
      duo: [1, 2],           // candidats de la manche, à l'écran (lot 9)
      finale: null           // finale préparée (lot 9)
    };
  }

  /**
   * Nom d'une nouvelle émission : « Émission JJ/MM », jour et mois du PC
   * (retour d'essai 0.6.1 : le nom appartient à l'émission, pas aux préférences).
   */
  function nomParDefaut(date) {
    const d = date || new Date();
    return 'Émission ' + String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
  }

  /** Renomme l'émission (60 caractères au plus ; vide : nom par défaut du jour). */
  function renommer(em, nom, date) {
    const propre = String(nom == null ? '' : nom).trim().slice(0, 60);
    em.nom = propre || nomParDefaut(date);
  }

  /** Valeur du filtre pour les chansons sans thème. */
  const SANS_THEME = '(sans)';

  function themeDe(chanson) {
    return (chanson.theme || '').trim();
  }

  /** Thèmes présents dans la conduite, par ordre alphabétique. */
  function themes(em) {
    const liste = [];
    em.chansons.forEach((c) => { const t = themeDe(c); if (t && liste.indexOf(t) < 0) liste.push(t); });
    return liste.sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' }));
  }

  /**
   * Ordre d'affichage de la conduite : thème par thème (alphabétique, sans
   * thème à la fin), et dans un thème l'ordre choisi à la main.
   * @param {string} [filtre] un thème, SANS_THEME, ou vide pour tous
   * @returns {string[]} identifiants des chansons
   */
  function ordreAffiche(em, filtre) {
    const groupes = themes(em).concat(['']);
    const ids = [];
    groupes.forEach((t) => {
      if (filtre && filtre !== (t || SANS_THEME)) return;
      em.chansons.forEach((c) => { if (themeDe(c) === t) ids.push(c.id); });
    });
    return ids;
  }

  /** Position d'une chanson dans la conduite (-1 si absente). */
  function index(em, id) {
    return em.chansons.findIndex((c) => c.id === id);
  }

  /** La chanson qui porte cet identifiant, ou null. */
  function trouver(em, id) {
    return em.chansons[index(em, id)] || null;
  }

  /** Ajoute une chanson à la fin de la conduite, à l'état « à venir ». */
  function ajouterChanson(em, chanson) {
    em.chansons.push(chanson);
    em.suivi[chanson.id] = { etat: 'a_venir', resultat: null };
    return chanson;
  }

  /** Nombre de points positif ou nul ; une valeur vide ou invalide vaut 0. */
  function nombrePositif(valeur) {
    const n = Math.round(Number(valeur));
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  /** Nombre entier, positif ou négatif (ajustement) ; invalide : 0. */
  function nombreEntier(valeur) {
    const n = Math.round(Number(valeur));
    return Number.isFinite(n) ? n : 0;
  }

  /** Candidat et points choisis pour la chanson qui va être jouée. */
  function enJeu(em) {
    const e = Object.assign({ candidat: 1, categorie: CATEGORIE_DEFAUT, points: 0 }, em.enJeu || {});
    // Toujours des points en jeu (retour d'essai 0.4.3 : plus de « Non précisés »).
    const c = Paroles.chanson.categorie(e.categorie);
    e.categorie = c ? c.code : CATEGORIE_DEFAUT; // « meme » (avant le lot 9) devient « finale »
    return e;
  }

  function definirEnJeu(em, valeurs) {
    const actuel = enJeu(em);
    em.enJeu = {
      candidat: valeurs.candidat !== undefined ? Number(valeurs.candidat) || 1 : actuel.candidat,
      categorie: valeurs.categorie !== undefined && Paroles.chanson.categorie(valeurs.categorie) ? Paroles.chanson.categorie(valeurs.categorie).code : actuel.categorie,
      points: valeurs.points !== undefined ? nombrePositif(valeurs.points) : actuel.points
    };
  }

  /**
   * Points de la chanson à jouer : ceux de la catégorie (10 à 50), ou la
   * valeur saisie à la main pour « Finale » (vide : 0).
   * Il y a toujours des points en jeu : « Non précisés » n'existe plus
   * (retour d'essai 0.4.3), pour ne jamais jouer pour 0 point par oubli.
   */
  function pointsEnJeu(em) {
    const e = enJeu(em);
    const c = Paroles.chanson.categorie(e.categorie);
    if (!c) return 0;
    return c.points === null ? nombrePositif(e.points) : c.points;
  }

  /** Note le candidat et les points en jeu avec la chanson jouée (au moment du résultat). */
  function noterJeu(em, id) {
    em.suivi[id] = em.suivi[id] || { etat: 'a_venir', resultat: null };
    const e = enJeu(em);
    em.suivi[id].candidat = e.candidat;
    em.suivi[id].categorie = e.categorie;
    em.suivi[id].points = pointsEnJeu(em);
  }

  /** Points ajoutés ou retirés à la main pour un candidat. */
  function ajustement(em, numero) {
    return nombreEntier((em.ajustements || {})[numero]);
  }

  function definirAjustement(em, numero, valeur) {
    em.ajustements = em.ajustements || {};
    const n = nombreEntier(valeur);
    if (n) em.ajustements[numero] = n;
    else delete em.ajustements[numero];
  }

  /**
   * Scores de toute l'émission, un par candidat, dans l'ordre des candidats :
   * somme des points des chansons jouées avec une bonne réponse, plus
   * l'ajustement à la main. En finale (lot 9), la chanson imposée est chantée
   * par les deux finalistes : le passage du premier, gardé dans la finale,
   * compte aussi.
   * @returns {Array<{numero: number, nom: string, points: number}>}
   */
  function scores(em) {
    const passages = em.finale && Array.isArray(em.finale.passages) ? em.finale.passages : [];
    return em.candidats.map((nom, i) => {
      const numero = i + 1;
      let total = ajustement(em, numero);
      em.chansons.forEach((c) => {
        const s = em.suivi[c.id];
        if (s && s.etat === 'jouee' && s.resultat === 'bonne' && s.candidat === numero) total += nombrePositif(s.points);
      });
      passages.forEach((p) => { if (p && p.resultat === 'bonne' && p.candidat === numero) total += nombrePositif(p.points); });
      return { numero, nom, points: total };
    });
  }

  /* ----- Candidats de la manche, à l'écran (lot 9) ----- */

  /**
   * Les 2 candidats de la manche (ceux dont les scores et les noms vont à
   * l'écran, à gauche puis à droite). Duo absent ou non valable : candidats
   * 1 et 2 (un seul candidat : lui seul).
   */
  function duo(em) {
    const n = em.candidats.length;
    const d = (Array.isArray(em.duo) ? em.duo : []).map(Number).filter((x) => Number.isInteger(x) && x >= 1 && x <= n);
    if (d.length === 2 && d[0] !== d[1]) return d;
    return n >= 2 ? [1, 2] : [1];
  }

  function definirDuo(em, liste) {
    em.duo = Array.isArray(liste) ? liste.slice(0, 2).map(Number) : null;
    em.duo = duo(em);
  }

  /** Candidats d'une manche : manche 2 avec les candidats 3 et 4 quand il y en a 4 (conducteur de la production). */
  function duoDeManche(em, n) {
    if (Number(n) === 2 && em.candidats.length >= 4) return [3, 4];
    return em.candidats.length >= 2 ? [1, 2] : [1];
  }

  /** Numéro du 1er (rang 1) ou du 2e (rang 2) candidat de la manche à l'écran. */
  function candidatDuRang(em, rang) {
    const d = duo(em);
    return d[rang - 1] || d[0];
  }

  /**
   * Scores à l'écran : les 2 candidats de la manche, à gauche puis à droite.
   * En finale, « Garder les points des manches » décoché : seulement les
   * points de la finale.
   */
  function scoresAEcran(em) {
    const tous = scores(em);
    const F = Paroles.finale;
    const finaleSeule = !!(F && F.enCours(em) && !em.finale.garderPoints);
    return duo(em).map((numero) => ({
      numero,
      nom: tous[numero - 1].nom,
      points: finaleSeule ? F.pointsDeFinale(em, numero) : tous[numero - 1].points
    }));
  }

  /**
   * « Remettre les scores à zéro » (avant le tournage, après la générale) :
   * toutes les chansons redeviennent « à venir », sans résultat ni
   * attribution, et les ajustements sont effacés. La chanson en cours reste
   * en cours.
   */
  function remettreAZero(em) {
    em.chansons.forEach((c) => {
      const enCours = etat(em, c.id) === 'en_cours';
      em.suivi[c.id] = { etat: enCours ? 'en_cours' : 'a_venir', resultat: null };
    });
    em.ajustements = {};
    em.jokersGardes = {};
    // Finale (lot 9) : elle reste préparée, sans passage.
    if (em.finale) {
      em.finale.etape = 'prete';
      em.finale.passages = [];
    }
  }

  /* ----- Jokers par candidat (lot 5, sections 7.3 et 10) ----- */

  const TYPES_JOKER = ['deuxMots', 'troisPropositions'];

  /** Note sur la chanson les jokers utilisés pendant son déroulé (état du module jeu). */
  function noterJokers(em, id, jeu) {
    em.suivi[id] = em.suivi[id] || { etat: 'a_venir', resultat: null };
    const j = (jeu && jeu.jokers) || {};
    const note = {};
    TYPES_JOKER.forEach((type) => { note[type] = j[type] && j[type].candidat ? j[type].candidat : null; });
    em.suivi[id].jokers = note;
  }

  /** Jokers utilisés par un candidat : sur toutes les chansons, plus ceux gardés au « Rejouer ». */
  function jokersUtilises(em, numero) {
    const gardes = (em.jokersGardes || {})[numero] || {};
    const total = {};
    TYPES_JOKER.forEach((type) => { total[type] = gardes[type] || 0; });
    em.chansons.forEach((c) => {
      const j = em.suivi[c.id] && em.suivi[c.id].jokers;
      if (j) TYPES_JOKER.forEach((type) => { if (j[type] === numero) total[type] += 1; });
    });
    return total;
  }

  /**
   * Jokers restants d'un candidat.
   * @param {{deuxMots: number, troisPropositions: number}} depart  jokers par candidat (préférences)
   */
  function jokersRestants(em, numero, depart) {
    const utilises = jokersUtilises(em, numero);
    const restants = {};
    TYPES_JOKER.forEach((type) => { restants[type] = Math.max(0, (depart[type] || 0) - utilises[type]); });
    return restants;
  }

  /**
   * « Rejouer la chanson » : « rendre » efface les jokers de la chanson ;
   * « garder » les compte comme consommés, puis la chanson repart sans joker.
   */
  function rejouerJokers(em, id, choix) {
    const s = em.suivi[id];
    const j = s && s.jokers;
    if (j && choix === 'garder') {
      em.jokersGardes = em.jokersGardes || {};
      TYPES_JOKER.forEach((type) => {
        if (!j[type]) return;
        const g = (em.jokersGardes[j[type]] = em.jokersGardes[j[type]] || {});
        g[type] = (g[type] || 0) + 1;
      });
    }
    if (s) s.jokers = null;
  }

  /** « Réinitialiser les jokers » : tous les candidats retrouvent leurs jokers de départ. */
  function reinitialiserJokers(em) {
    Object.keys(em.suivi).forEach((id) => { em.suivi[id].jokers = null; });
    em.jokersGardes = {};
  }

  /** Candidat et points notés pour une chanson jouée, ou null. */
  function attribution(em, id) {
    const s = em.suivi[id];
    return s && s.candidat ? { candidat: s.candidat, categorie: s.categorie || '', points: nombrePositif(s.points) } : null;
  }

  /**
   * Noms des candidats (1 à 4) ; un nom vide reprend le nom par défaut.
   * Si le candidat en jeu est retiré, le candidat 1 le remplace.
   */
  function definirCandidats(em, noms) {
    const liste = (noms || []).slice(0, 4).map((nom, i) => String(nom || '').trim() || 'Candidat ' + (i + 1));
    em.candidats = liste.length ? liste : ['Candidat 1'];
    if (enJeu(em).candidat > em.candidats.length) definirEnJeu(em, { candidat: 1 });
    em.duo = duo(em);
  }

  /** Remplace une chanson modifiée dans l'éditeur, au même endroit, en gardant son état. */
  function remplacerChanson(em, chanson) {
    const i = index(em, chanson.id);
    if (i < 0) return ajouterChanson(em, chanson);
    em.chansons[i] = chanson;
    return chanson;
  }

  /** Retire une chanson de la conduite. */
  function supprimerChanson(em, id) {
    const i = index(em, id);
    if (i < 0) return false;
    em.chansons.splice(i, 1);
    delete em.suivi[id];
    return true;
  }

  /**
   * Monte (delta = -1) ou descend (delta = +1) une chanson dans son thème.
   * Renvoie false si elle est déjà la première (ou la dernière) de son thème.
   */
  function voisinDansLeTheme(em, id, delta) {
    const i = index(em, id);
    if (i < 0) return -1;
    const theme = themeDe(em.chansons[i]);
    let j = i + delta;
    while (j >= 0 && j < em.chansons.length && themeDe(em.chansons[j]) !== theme) j += delta;
    return j >= 0 && j < em.chansons.length ? j : -1;
  }

  /** Vrai si la chanson peut monter (-1) ou descendre (+1) dans son thème. */
  function peutDeplacer(em, id, delta) {
    return voisinDansLeTheme(em, id, delta) >= 0;
  }

  function deplacer(em, id, delta) {
    const i = index(em, id);
    const j = voisinDansLeTheme(em, id, delta);
    if (i < 0 || j < 0) return false;
    const echange = em.chansons[i];
    em.chansons[i] = em.chansons[j];
    em.chansons[j] = echange;
    return true;
  }

  /**
   * Chanson précédente (delta = -1) ou suivante (delta = +1) dans l'ordre
   * affiché (et le filtre de thème). Sans chanson de départ : la première.
   */
  function voisine(em, id, delta, filtre) {
    const ordre = ordreAffiche(em, filtre);
    if (id == null || ordre.indexOf(id) < 0) return ordre.length ? ordre[delta > 0 ? 0 : ordre.length - 1] : null;
    const j = ordre.indexOf(id) + delta;
    return j >= 0 && j < ordre.length ? ordre[j] : null;
  }

  /**
   * Maj+clic dans la conduite (lot 5) : toutes les chansons entre deux
   * chansons, bornes comprises, dans l'ordre affiché (et le filtre de thème).
   * Si l'une des deux n'est pas affichée, seule l'autre est retenue.
   * @returns {string[]} identifiants, dans l'ordre affiché
   */
  function plage(em, de, a, filtre) {
    const ordre = ordreAffiche(em, filtre);
    const i = ordre.indexOf(de);
    const j = ordre.indexOf(a);
    if (i < 0 || j < 0) return j >= 0 ? [a] : (i >= 0 ? [de] : []);
    return ordre.slice(Math.min(i, j), Math.max(i, j) + 1);
  }

  /** État d'une chanson : 'a_venir', 'en_cours' ou 'jouee'. */
  function etat(em, id) {
    return em.suivi[id] ? em.suivi[id].etat : 'a_venir';
  }

  function definirEtat(em, id, nouvelEtat) {
    em.suivi[id] = em.suivi[id] || { etat: 'a_venir', resultat: null };
    em.suivi[id].etat = nouvelEtat;
  }

  /** Résultat d'une chanson jouée : 'bonne', 'mauvaise' ou null. */
  function definirResultat(em, id, resultat) {
    em.suivi[id] = em.suivi[id] || { etat: 'a_venir', resultat: null };
    em.suivi[id].resultat = resultat || null;
  }

  function resultat(em, id) {
    return em.suivi[id] ? em.suivi[id].resultat : null;
  }

  /** Nom d'un candidat à partir de son numéro (1 à 4). */
  function nomCandidat(em, numero) {
    return em.candidats[numero - 1] || 'Candidat ' + numero;
  }

  Paroles.emission = {
    SCHEMA,
    SANS_THEME,
    LIBELLES_ETAT,
    creer,
    nomParDefaut,
    renommer,
    index,
    trouver,
    themes,
    ordreAffiche,
    ajouterChanson,
    remplacerChanson,
    supprimerChanson,
    deplacer,
    peutDeplacer,
    voisine,
    plage,
    etat,
    definirEtat,
    definirResultat,
    resultat,
    enJeu,
    definirEnJeu,
    pointsEnJeu,
    noterJeu,
    attribution,
    ajustement,
    definirAjustement,
    scores,
    duo,
    definirDuo,
    duoDeManche,
    candidatDuRang,
    scoresAEcran,
    remettreAZero,
    noterJokers,
    jokersUtilises,
    jokersRestants,
    rejouerJokers,
    reinitialiserJokers,
    definirCandidats,
    nomCandidat
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
