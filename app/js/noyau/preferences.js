/*
 * Module « preferences » : réglages de l'émission et leurs valeurs par
 * défaut (section 11). La fenêtre « Préférences » qui permet de les
 * modifier arrive au lot 6 ; les écrans de sortie s'en servent déjà.
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  /** Crée un jeu de préférences avec les valeurs par défaut. */
  function creer() {
    return {
      ecrans: [{ mode: 'prompteur' }, { mode: 'incrustation' }], // mode de l'écran de sortie 1 et 2
      // Lignes affichées (1, 2 ou 3) selon le mode de l'écran : le prompteur
      // montre la ligne à chanter et la suivante ; l'incrustation, la ligne
      // à chanter seule (retour d'essai de la 0.3.1).
      nbLignes: { prompteur: 2, incrustation: 1 },
      ligneSuivante: true,          // ligne suivante atténuée affichée
      codeFond: 'noir',             // fond de l'incrustation choisi (voir FONDS_INCRUSTATION)
      fondIncrustation: '#000000',  // couleur du fond autour du bandeau
      fondBandeau: '#14213d',       // fond opaque du bandeau d'incrustation (bleu nuit)
      accents: 'tolerant',          // comparaison des accents : 'tolerant' ou 'strict'
      jokers: { deuxMots: 1, troisPropositions: 1 }, // jokers de chaque candidat pour l'émission (0 à 5)
      rejouerJokers: 'rendre',      // choix proposé par défaut à « Rejouer la chanson » : 'rendre' ou 'garder'
      fonduTitre: 0.6,              // durée du fondu du titre, en secondes
      defilement: 0.35              // durée du défilement des lignes, en secondes (0 = affichage sec)
    };
  }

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

  Paroles.preferences = { creer, MODES_ECRAN: ['prompteur', 'incrustation'], FONDS_INCRUSTATION, fondIncrustation, choisirFond };
})(typeof globalThis !== 'undefined' ? globalThis : window);
