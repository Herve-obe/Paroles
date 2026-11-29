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
 *                                pour « La même chanson » et « Finale »)
 *     suivi: { idChanson: { etat: 'a_venir' | 'en_cours' | 'jouee', resultat: null,
 *              candidat, categorie, points (notés quand le résultat est révélé) } },
 *     ajustements: { numeroCandidat: points ajoutés ou retirés à la main }
 *   }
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
      ajustements: {}
    };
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
    if (!Paroles.chanson.categorie(e.categorie)) e.categorie = CATEGORIE_DEFAUT;
    return e;
  }

  function definirEnJeu(em, valeurs) {
    const actuel = enJeu(em);
    em.enJeu = {
      candidat: valeurs.candidat !== undefined ? Number(valeurs.candidat) || 1 : actuel.candidat,
      categorie: valeurs.categorie !== undefined && Paroles.chanson.categorie(valeurs.categorie) ? valeurs.categorie : actuel.categorie,
      points: valeurs.points !== undefined ? nombrePositif(valeurs.points) : actuel.points
    };
  }

  /**
   * Points de la chanson à jouer : ceux de la catégorie (10 à 50), ou la
   * valeur saisie à la main pour « La même chanson » et « Finale » (vide : 0).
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
   * l'ajustement à la main.
   * @returns {Array<{numero: number, nom: string, points: number}>}
   */
  function scores(em) {
    return em.candidats.map((nom, i) => {
      const numero = i + 1;
      let total = ajustement(em, numero);
      em.chansons.forEach((c) => {
        const s = em.suivi[c.id];
        if (s && s.etat === 'jouee' && s.resultat === 'bonne' && s.candidat === numero) total += nombrePositif(s.points);
      });
      return { numero, nom, points: total };
    });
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
    remettreAZero,
    definirCandidats,
    nomCandidat
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
