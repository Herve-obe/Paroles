/*
 * Module « finale » (lot 9, version 0.9.0) : la finale du conducteur de la
 * production, qui remplace « La même chanson ».
 * Référence : cahier des charges, sections 10 et 16 (décisions du formateur
 * des 17 et 18 décembre 2026).
 *
 * Déroulé : une chanson imposée (thème « Finale ») ; les 2 finalistes sont
 * les gagnants des 2 manches ; celui qui a le plus de points commence
 * (égalité : tirage au sort). Le second ne chante que si l'opérateur le
 * décide (la règle exacte attend la réponse de la production). La valeur de
 * la finale et « Garder les points des manches » se règlent en préparant la
 * finale.
 *
 * La finale est gardée dans l'émission (et son fichier) :
 *   em.finale = {
 *     chanson: id,              la chanson imposée
 *     valeur: 0,                points de la finale (bonne réponse)
 *     garderPoints: true,       à l'écran, points des manches + finale ; sinon finale seule
 *     finalistes: [a, b],       numéros des candidats, dans l'ordre de passage
 *     etape: 'prete' | 'premier' | 'second' | 'terminee',
 *     passages: [{ candidat, resultat, points }]  passage du 1er finaliste, gardé
 *                               quand le 2e chante la même chanson
 *   }
 * Les fonctions modifient l'émission qu'on leur donne.
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  const ETAPES = ['prete', 'premier', 'second', 'terminee'];
  const LIBELLES_ETAPE = {
    prete: 'Finale préparée : rien n\'a commencé.',
    premier: 'Le 1er finaliste chante.',
    second: 'Le 2e finaliste chante la même chanson.',
    terminee: 'Finale terminée.'
  };

  /** Thème sans majuscules ni accents ni espaces autour. */
  function cle(texte) {
    return String(texte || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  }

  /** Chansons de la finale : celles du thème « Finale », dans l'ordre de la conduite. */
  function chansonsDeFinale(em) {
    return em.chansons.filter((c) => cle(c.theme) === 'finale').map((c) => c.id);
  }

  /** Candidat qui a strictement le plus de points parmi ces numéros, ou null (égalité). */
  function meilleur(em, numeros) {
    const s = Paroles.emission.scores(em).filter((x) => numeros.indexOf(x.numero) >= 0);
    if (!s.length) return null;
    if (s.length === 1) return s[0].numero;
    s.sort((a, b) => b.points - a.points);
    return s[0].points > s[1].points ? s[0].numero : null;
  }

  /**
   * Proposition pour « Préparer la finale » : chanson imposée, finalistes
   * (gagnant de la manche 1, gagnant de la manche 2 ; avec 2 ou 3 candidats,
   * les candidats 1 et 2), celui qui a le plus de points en premier.
   * Un finaliste inconnu (égalité dans sa manche) vaut null.
   * egalite : les 2 finalistes ont autant de points (tirage au sort).
   */
  function proposer(em) {
    const E = Paroles.emission;
    const n = em.candidats.length;
    let finalistes = n >= 4 ? [meilleur(em, [1, 2]), meilleur(em, [3, 4])] : [1, Math.min(2, n)];
    let egalite = false;
    if (finalistes[0] && finalistes[1] && finalistes[0] !== finalistes[1]) {
      const premier = meilleur(em, finalistes);
      if (premier === null) egalite = true;
      else if (premier !== finalistes[0]) finalistes = [finalistes[1], finalistes[0]];
    }
    const actuelle = em.finale;
    const chansons = chansonsDeFinale(em);
    return {
      chanson: actuelle && E.trouver(em, actuelle.chanson) ? actuelle.chanson : (chansons[0] || ''),
      valeur: actuelle ? actuelle.valeur : 0,
      garderPoints: actuelle ? actuelle.garderPoints : true,
      finalistes,
      egalite
    };
  }

  /** Nombre entier positif ou nul ; sinon NaN. */
  function lireValeur(v) {
    if (v === '' || v == null) return 0;
    const n = Number(v);
    return Number.isInteger(n) && n >= 0 ? n : NaN;
  }

  /** Vérifie une préparation : { ok, erreurs } (textes pour l'opérateur). */
  function verifier(em, p) {
    const erreurs = [];
    const s = p || {};
    if (!s.chanson || !Paroles.emission.trouver(em, s.chanson)) erreurs.push('Choisissez la chanson imposée.');
    const f = Array.isArray(s.finalistes) ? s.finalistes.map(Number) : [];
    const valable = (x) => Number.isInteger(x) && x >= 1 && x <= em.candidats.length;
    if (f.length !== 2 || !valable(f[0]) || !valable(f[1])) erreurs.push('Choisissez les 2 finalistes.');
    else if (f[0] === f[1]) erreurs.push('Les 2 finalistes doivent être différents.');
    if (Number.isNaN(lireValeur(s.valeur))) erreurs.push('La valeur de la finale doit être un nombre entier positif ou nul.');
    return { ok: erreurs.length === 0, erreurs };
  }

  /**
   * Prépare la finale (étape « prete ») ; false si la préparation n'est pas
   * valable. Une finale déjà commencée perd ses résultats : sa chanson
   * imposée repart « à venir ».
   */
  function preparer(em, p) {
    if (!verifier(em, p).ok) return false;
    const ancienne = em.finale;
    if (ancienne && ancienne.etape !== 'prete' && em.suivi[ancienne.chanson]) em.suivi[ancienne.chanson] = { etat: 'a_venir', resultat: null };
    em.finale = {
      chanson: String(p.chanson),
      valeur: lireValeur(p.valeur),
      garderPoints: p.garderPoints !== false,
      finalistes: p.finalistes.map(Number),
      etape: 'prete',
      passages: []
    };
    return true;
  }

  /** Vrai quand la finale a commencé (ou est terminée). */
  function enCours(em) {
    return !!em.finale && em.finale.etape !== 'prete';
  }

  /** Suivi de la chanson imposée. */
  function suiviFinale(em) {
    return em.finale ? em.suivi[em.finale.chanson] || null : null;
  }

  /** Vrai quand le passage en cours a son résultat (chanson jouée). */
  function passageTermine(em) {
    const s = suiviFinale(em);
    return !!s && s.etat === 'jouee' && !!s.resultat;
  }

  /**
   * « Commencer la finale » : 1er finaliste en jeu, catégorie « Finale » à la
   * valeur choisie, finalistes à l'écran. La chanson imposée repart « à
   * venir » (elle a pu être jouée à la générale). Renvoie le 1er finaliste.
   */
  function commencer(em) {
    const E = Paroles.emission;
    if (!em.finale) return null;
    const f = em.finale;
    f.etape = 'premier';
    f.passages = [];
    em.suivi[f.chanson] = { etat: 'a_venir', resultat: null };
    E.definirEnJeu(em, { candidat: f.finalistes[0], categorie: 'finale', points: f.valeur });
    E.definirDuo(em, f.finalistes);
    return f.finalistes[0];
  }

  /** « Faire chanter le 2e finaliste » : seulement après le résultat du 1er. */
  function peutPasserAuSecond(em) {
    return !!em.finale && em.finale.etape === 'premier' && passageTermine(em);
  }

  /**
   * Le 2e finaliste chante la même chanson : le passage du 1er est gardé dans
   * la finale (son résultat, ses points, ses jokers consommés), la chanson
   * repart « à venir ». Renvoie le 2e finaliste.
   */
  function passerAuSecond(em) {
    const E = Paroles.emission;
    if (!peutPasserAuSecond(em)) return null;
    const f = em.finale;
    const s = suiviFinale(em);
    f.passages.push({ candidat: s.candidat, resultat: s.resultat, points: Number(s.points) || 0 });
    E.rejouerJokers(em, f.chanson, 'garder');
    em.suivi[f.chanson] = { etat: 'a_venir', resultat: null };
    f.etape = 'second';
    E.definirEnJeu(em, { candidat: f.finalistes[1], categorie: 'finale', points: f.valeur });
    return f.finalistes[1];
  }

  /** « Terminer la finale » : après un résultat, avec ou sans 2e finaliste. */
  function peutTerminer(em) {
    return !!em.finale && (em.finale.etape === 'premier' || em.finale.etape === 'second') && passageTermine(em);
  }

  function terminer(em) {
    if (!peutTerminer(em)) return false;
    em.finale.etape = 'terminee';
    return true;
  }

  /** Points gagnés en finale par un candidat (passages gardés et passage en cours). */
  function pointsDeFinale(em, numero) {
    if (!enCours(em)) return 0;
    let total = 0;
    em.finale.passages.forEach((p) => { if (p.resultat === 'bonne' && p.candidat === numero) total += Number(p.points) || 0; });
    const s = suiviFinale(em);
    if (s && s.etat === 'jouee' && s.resultat === 'bonne' && s.candidat === numero) total += Number(s.points) || 0;
    return total;
  }

  /** Résultats de la finale, dans l'ordre de passage : [{ candidat, resultat }]. */
  function resultats(em) {
    if (!enCours(em)) return [];
    const liste = em.finale.passages.map((p) => ({ candidat: p.candidat, resultat: p.resultat }));
    const s = suiviFinale(em);
    if (s && s.etat === 'jouee' && s.resultat && s.candidat) liste.push({ candidat: s.candidat, resultat: s.resultat });
    return liste;
  }

  /** Finale relue (fichier, sauvegarde automatique) : sûre, ou null. */
  function normaliser(source, em) {
    if (!source || typeof source !== 'object') return null;
    if (!verifier(em, source).ok) return null;
    const passages = (Array.isArray(source.passages) ? source.passages : [])
      .filter((p) => p && Number.isInteger(p.candidat) && p.candidat >= 1 && p.candidat <= em.candidats.length)
      .slice(0, 1)
      .map((p) => ({ candidat: p.candidat, resultat: p.resultat === 'bonne' ? 'bonne' : 'mauvaise', points: Math.max(0, Math.round(Number(p.points)) || 0) }));
    return {
      chanson: String(source.chanson),
      valeur: lireValeur(source.valeur),
      garderPoints: source.garderPoints !== false,
      finalistes: source.finalistes.map(Number),
      etape: ETAPES.indexOf(source.etape) >= 0 ? source.etape : 'prete',
      passages
    };
  }

  Paroles.finale = {
    ETAPES,
    LIBELLES_ETAPE,
    chansonsDeFinale,
    proposer,
    verifier,
    preparer,
    enCours,
    commencer,
    peutPasserAuSecond,
    passerAuSecond,
    peutTerminer,
    terminer,
    pointsDeFinale,
    resultats,
    normaliser
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
