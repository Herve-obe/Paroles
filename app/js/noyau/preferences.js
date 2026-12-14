/*
 * Module « preferences » : réglages de l'émission et leurs valeurs par
 * défaut (section 11), modifiables dans la fenêtre « Préférences » (lot 6).
 * Elles sont gardées dans le navigateur, et dans le fichier d'émission.
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  /** Crée un jeu de préférences avec les valeurs par défaut (tableau de la section 11). */
  function creer() {
    return {
      // Éléments affichés, activables ou non (décision 26).
      elements: {
        nomEmission: true,          // nom de l'émission dans le bandeau opérateur
        artisteTitre: true,         // artiste sur l'écran titre
        themeTitre: false,          // thème sur l'écran titre
        candidatTitre: false,       // nom du candidat en jeu sur l'écran titre
        ligneSuivante: true,        // ligne suivante atténuée (prompteur)
        aideMemoire: true,          // aide-mémoire des raccourcis
        apercus: true               // aperçus des écrans de sortie
      },
      jokers: { deuxMots: 1, troisPropositions: 1 }, // jokers de chaque candidat pour l'émission (0 à 5)
      ecrans: [{ mode: 'prompteur' }, { mode: 'incrustation' }], // mode de l'écran de sortie 1 et 2
      // Lignes affichées (1, 2 ou 3) selon le mode de l'écran : le prompteur
      // montre la ligne à chanter et la suivante ; l'incrustation, la ligne
      // à chanter seule (retour d'essai de la 0.3.1).
      nbLignes: { prompteur: 2, incrustation: 1 },
      // Taille du texte des écrans de sortie : automatique (taille de base) ou
      // fixe (50 à 150 % de la taille de base) ; une ligne trop longue est
      // toujours réduite pour tenir, un mot n'est jamais coupé (section 5).
      taille: { mode: 'auto', pourcent: 100 },
      codeFond: 'noir',             // fond de l'incrustation choisi (voir FONDS_INCRUSTATION)
      fondIncrustation: '#000000',  // couleur du fond autour du bandeau
      fondBandeau: '#14213d',       // fond opaque du bandeau d'incrustation (bleu nuit)
      couleurs: { propose: '#ffd60a', bloque: '#3a8dff', juste: '#2fbf5b', faux: '#ef3b36' },
      fonduTitre: 0.6,              // durée du fondu du titre, en secondes (0 à 2)
      defilement: 0.35,             // durée du défilement des lignes, en secondes (0 à 1 ; 0 = affichage sec)
      rejouerJokers: 'rendre',      // choix proposé par défaut à « Rejouer la chanson » : 'rendre' ou 'garder'
      accents: 'tolerant',          // comparaison des accents : 'tolerant' ou 'strict'
      raccourcis: null,             // touches modifiées (null : table par défaut, section 11.1)
      // Habillage de l'incrustation par couches (lot 8) : cadre du bandeau.
      habillage: Paroles.habillage ? Paroles.habillage.creer() : null
    };
  }

  /* Bornes des réglages numériques. */
  function borne(valeur, min, max, defaut) {
    const n = Number(valeur);
    if (!Number.isFinite(n)) return defaut;
    return Math.min(max, Math.max(min, n));
  }
  const entier = (v, min, max, d) => Math.round(borne(v, min, max, d));
  const COULEUR = /^#[0-9a-f]{6}$/i;
  const couleur = (v, d) => (typeof v === 'string' && COULEUR.test(v) ? v.toLowerCase() : d);
  const parmi = (v, liste, d) => (liste.indexOf(v) >= 0 ? v : d);

  /**
   * Préférences sûres à partir de préférences enregistrées (anciennes,
   * partielles ou abîmées) : chaque valeur est vérifiée, ramenée dans ses
   * bornes, et les valeurs manquantes reprennent leur valeur par défaut.
   */
  function normaliser(source) {
    const d = creer();
    const s = source && typeof source === 'object' ? source : {};
    const p = creer();
    // (Le nom de l'émission n'est plus une préférence depuis la 0.6.2 : il
    // appartient à l'émission. Une ancienne valeur est ignorée.)
    Object.keys(d.elements).forEach((cle) => {
      if (s.elements && typeof s.elements[cle] === 'boolean') p.elements[cle] = s.elements[cle];
    });
    if (typeof s.ligneSuivante === 'boolean' && !(s.elements && typeof s.elements.ligneSuivante === 'boolean')) p.elements.ligneSuivante = s.ligneSuivante;
    const j = s.jokers || {};
    p.jokers = { deuxMots: entier(j.deuxMots, 0, 5, 1), troisPropositions: entier(j.troisPropositions, 0, 5, 1) };
    const ecrans = Array.isArray(s.ecrans) ? s.ecrans : [];
    p.ecrans = d.ecrans.map((e, i) => ({ mode: parmi(ecrans[i] && ecrans[i].mode, MODES_ECRAN, e.mode) }));
    const n = s.nbLignes || {};
    p.nbLignes = { prompteur: entier(n.prompteur, 1, 3, 2), incrustation: entier(n.incrustation, 1, 3, 1) };
    const t = s.taille || {};
    p.taille = { mode: parmi(t.mode, ['auto', 'fixe'], 'auto'), pourcent: entier(t.pourcent, 50, 150, 100) };
    choisirFond(p, s.codeFond);
    if (s.fondBandeau !== undefined) p.fondBandeau = couleur(s.fondBandeau, p.fondBandeau);
    const c = s.couleurs || {};
    Object.keys(d.couleurs).forEach((cle) => { p.couleurs[cle] = couleur(c[cle], d.couleurs[cle]); });
    p.fonduTitre = borne(s.fonduTitre, 0, 2, d.fonduTitre);
    p.defilement = borne(s.defilement, 0, 1, d.defilement);
    p.rejouerJokers = parmi(s.rejouerJokers, ['rendre', 'garder'], d.rejouerJokers);
    p.accents = parmi(s.accents, ['tolerant', 'strict'], d.accents);
    p.raccourcis = s.raccourcis && typeof s.raccourcis === 'object' && Paroles.tableRaccourcis
      ? Paroles.tableRaccourcis.normaliser(s.raccourcis)
      : null;
    p.habillage = Paroles.habillage ? Paroles.habillage.normaliser(s.habillage) : null;
    return p;
  }

  const MODES_ECRAN = ['prompteur', 'incrustation'];

  /*
   * Fonds proposés pour l'incrustation. Le bandeau garde son propre fond
   * opaque ; sur un fond bleu, il passe en gris anthracite pour ne pas être
   * découpé avec le fond. Le magenta est une couleur de découpe pour un
   * logiciel qui capture la fenêtre (OBS, vMix) : aucune couleur du jeu ne
   * s'en approche.
   */
  const FONDS_INCRUSTATION = [
    { code: 'noir', libelle: 'Noir', couleur: '#000000', bandeau: '#14213d' },
    { code: 'vert', libelle: 'Vert (chroma key)', couleur: '#00b140', bandeau: '#14213d' },
    { code: 'bleu', libelle: 'Bleu (chroma key)', couleur: '#0047bb', bandeau: '#2b2f36' },
    { code: 'magenta', libelle: 'Magenta (découpe OBS, vMix)', couleur: '#ff00ff', bandeau: '#14213d' }
  ];

  /** Fond d'incrustation à partir de son code (noir par défaut). */
  function fondIncrustation(code) {
    return FONDS_INCRUSTATION.find((f) => f.code === code) || FONDS_INCRUSTATION[0];
  }

  /** Applique un fond d'incrustation aux préférences. */
  function choisirFond(prefs, code) {
    const f = fondIncrustation(code);
    prefs.codeFond = f.code;
    prefs.fondIncrustation = f.couleur;
    prefs.fondBandeau = f.bandeau;
  }

  Paroles.preferences = { creer, normaliser, MODES_ECRAN, FONDS_INCRUSTATION, fondIncrustation, choisirFond };
})(typeof globalThis !== 'undefined' ? globalThis : window);
