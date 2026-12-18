/*
 * Module « sauvegarde » : sauvegarde automatique dans le navigateur et
 * fichier d'émission (section 12, lot 6).
 *
 * - Sauvegarde automatique : à chaque action, un instantané de l'émission et
 *   du déroulé en cours (chanson chargée, étape, cases tapées, historique
 *   pour « Annuler »). Après un rechargement accidentel ou un plantage,
 *   l'application propose « Reprendre là où on en était ».
 * - Fichier d'émission (.json, schéma 1) : chansons, conduite, candidats,
 *   scores, jokers restants et préférences ; « Ouvrir une émission » le recharge.
 * Ce module ne touche ni à la page ni au stockage : il fabrique et relit des
 * textes, que l'écran opérateur range où il faut.
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  const SCHEMA = 1;
  const APPLICATION = 'Paroles';

  /** Copie profonde d'un objet simple (enregistrable en JSON). */
  const copie = (o) => JSON.parse(JSON.stringify(o));

  /**
   * Émission sûre à partir d'une émission relue : champs manquants complétés
   * (fichier d'une version plus ancienne), chansons sans lignes écartées.
   */
  function normaliserEmission(source) {
    const E = Paroles.emission;
    const em = E.creer();
    if (!source || typeof source !== 'object') return em;
    if (typeof source.nom === 'string' && source.nom.trim()) em.nom = source.nom.trim().slice(0, 60);
    if (Array.isArray(source.chansons)) {
      em.chansons = source.chansons
        .filter((c) => c && typeof c === 'object' && Array.isArray(c.lignes))
        .map((c) => Paroles.chanson.creer(c));
    }
    if (Array.isArray(source.candidats)) E.definirCandidats(em, source.candidats);
    em.suivi = source.suivi && typeof source.suivi === 'object' ? copie(source.suivi) : {};
    em.chansons.forEach((c) => { if (!em.suivi[c.id]) em.suivi[c.id] = { etat: 'a_venir', resultat: null }; });
    em.ajustements = source.ajustements && typeof source.ajustements === 'object' ? copie(source.ajustements) : {};
    em.jokersGardes = source.jokersGardes && typeof source.jokersGardes === 'object' ? copie(source.jokersGardes) : {};
    if (source.enJeu) E.definirEnJeu(em, source.enJeu);
    if (Paroles.choixTheme && Array.isArray(source.manches)) {
      em.manches = em.manches.map((m, i) => Paroles.choixTheme.normaliserManche(source.manches[i]));
    }
    // Lot 9 : candidats de la manche à l'écran, finale préparée.
    if (Array.isArray(source.duo)) E.definirDuo(em, source.duo);
    if (Paroles.finale) em.finale = Paroles.finale.normaliser(source.finale, em);
    return em;
  }

  /* ----- Fichier d'émission ----- */

  /**
   * Texte du fichier d'émission (.json).
   * @param {object} [images] images de l'habillage (lot 8) : { empreinte: « data:… » } ;
   *   elles voyagent avec l'émission, pour l'ouvrir sur un autre poste.
   */
  function versFichier(emission, preferences, version, date, images) {
    const donnees = {
      schema: SCHEMA,
      application: APPLICATION,
      version: version || '',
      enregistre: (date || new Date()).toISOString(),
      emission,
      preferences
    };
    if (images && Object.keys(images).length) donnees.images = images;
    return JSON.stringify(donnees, null, 2);
  }

  /**
   * Images et polices importées de l'habillage lues dans un fichier : seules les images dont
   * l'empreinte correspond à leur contenu sont gardées (fichier abîmé ou
   * modifié à la main : l'image est ignorée, le cadre revient à sa couleur).
   */
  function lireImages(source) {
    const images = {};
    if (!source || typeof source !== 'object' || !Paroles.habillage) return images;
    Object.keys(source).forEach((cle) => {
      const d = source[cle];
      if (typeof d === 'string' && /^data:(image\/(png|webp|jpeg)|font\/(ttf|otf|woff2?));base64,/.test(d) && Paroles.habillage.empreinte(d) === cle) images[cle] = d;
    });
    return images;
  }

  /**
   * Relit un fichier d'émission.
   * @returns {{ok: boolean, emission?: object, preferences?: (object|null), images?: object, erreurs: string[]}}
   *   preferences vaut null si le fichier n'en contient pas.
   */
  function lireFichier(texte) {
    let donnees;
    try {
      donnees = JSON.parse(String(texte).replace(/^﻿/, ''));
    } catch (e) {
      return { ok: false, erreurs: ['Ce fichier n\'est pas un fichier d\'émission de Paroles (contenu illisible).'] };
    }
    if (!donnees || donnees.application !== APPLICATION || !donnees.emission) {
      return { ok: false, erreurs: ['Ce fichier n\'est pas un fichier d\'émission de Paroles.'] };
    }
    if (donnees.schema !== SCHEMA) {
      return { ok: false, erreurs: ['Ce fichier utilise le schéma ' + donnees.schema + ', que cette version de Paroles ne sait pas lire (schéma ' + SCHEMA + ').'] };
    }
    return {
      ok: true,
      emission: normaliserEmission(donnees.emission),
      preferences: donnees.preferences ? Paroles.preferences.normaliser(donnees.preferences) : null,
      images: lireImages(donnees.images),
      erreurs: []
    };
  }

  /** Nom de fichier proposé : « Nom de l'émission AAAA-MM-JJ.json », sans caractères interdits par Windows. */
  function nomFichier(nom, date) {
    const d = date || new Date();
    const jour = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const propre = String(nom || 'Paroles')
      .replace(/[/\\]/g, '-')                       // « Émission 16/01 » → « Émission 16-01 »
      .replace(/[<>:"|?*\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim() || 'Paroles';
    return propre.slice(0, 60) + ' ' + jour + '.json';
  }

  /** Empreinte de l'émission : sert à savoir si elle a changé depuis le dernier enregistrement. */
  function empreinte(emission) {
    const texte = JSON.stringify(emission);
    let h = 5381;
    for (let i = 0; i < texte.length; i += 1) h = ((h * 33) ^ texte.charCodeAt(i)) >>> 0;
    return texte.length + ':' + h.toString(36);
  }

  /* ----- Sauvegarde automatique ----- */

  /**
   * Instantané de l'écran opérateur.
   * @param {{emission, courante, jeu, historique, cases, noir, filtreTheme, empreinteEnregistree}} etat
   */
  function versInstantane(etat, date) {
    return JSON.stringify({
      schema: SCHEMA,
      application: APPLICATION,
      date: (date || new Date()).getTime(),
      emission: etat.emission,
      courante: etat.courante || null,
      jeu: etat.jeu || null,
      historique: Array.isArray(etat.historique) ? etat.historique : [],
      cases: Array.isArray(etat.cases) ? etat.cases : null,
      focus: Number.isInteger(etat.focus) ? etat.focus : null, // case où l'on tapait
      noir: !!etat.noir,
      filtreTheme: etat.filtreTheme || '',
      choix: etat.choix || null, // choix du thème préparé ou à l'écran (0.8.4)
      empreinteEnregistree: etat.empreinteEnregistree || null
    });
  }

  /** Relit un instantané ; une sauvegarde abîmée est ignorée. */
  function lireInstantane(texte) {
    if (typeof texte !== 'string' || !texte) return { ok: false };
    let d;
    try { d = JSON.parse(texte); } catch (e) { return { ok: false }; }
    if (!d || d.application !== APPLICATION || d.schema !== SCHEMA || !d.emission) return { ok: false };
    const emission = normaliserEmission(d.emission);
    const courante = d.courante && emission.chansons.some((c) => c.id === d.courante) ? d.courante : null;
    return {
      ok: true,
      date: d.date,
      emission,
      courante,
      jeu: courante && d.jeu && typeof d.jeu === 'object' ? Object.assign(Paroles.jeu.creer(), d.jeu) : null,
      historique: courante && Array.isArray(d.historique) ? d.historique : [],
      cases: courante && Array.isArray(d.cases) ? d.cases : null,
      focus: courante && Number.isInteger(d.focus) ? d.focus : null,
      noir: !!d.noir,
      filtreTheme: typeof d.filtreTheme === 'string' ? d.filtreTheme : '',
      choix: Paroles.choixTheme ? Paroles.choixTheme.normaliser(d.choix) : null,
      empreinteEnregistree: d.empreinteEnregistree || null
    };
  }

  /** Y a-t-il quelque chose à reprendre (des chansons, ou une chanson en cours) ? */
  function aReprendre(r) {
    return !!r && !!r.emission && (r.emission.chansons.length > 0 || !!r.courante);
  }

  Paroles.sauvegarde = {
    SCHEMA, normaliserEmission, versFichier, lireFichier, nomFichier, empreinte,
    versInstantane, lireInstantane, aReprendre
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
