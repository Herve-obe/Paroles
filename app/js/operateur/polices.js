/*
 * Module « polices » (côté opérateur, 0.8.3) : polices de l'habillage.
 *
 * - Police importée (TTF, OTF, WOFF, WOFF2) : lue, vérifiée (format reconnu
 *   par ses premiers octets, 2 Mo au plus, chargée pour de bon), puis gardée
 *   comme une image (module images) : base du navigateur, fichier
 *   d'émission, envoi unique aux écrans de sortie.
 * - Police installée sur le PC : on vérifie seulement qu'elle existe sur ce
 *   PC (en comparant la largeur d'un texte avec et sans elle). Elle ne
 *   s'affiche que sur les PC où elle est installée.
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  /** Polices livrées avec Windows 10 et 11, proposées à la saisie. */
  const SUGGESTIONS = ['Arial', 'Arial Black', 'Bahnschrift', 'Calibri', 'Cambria', 'Candara', 'Comic Sans MS', 'Consolas',
    'Constantia', 'Corbel', 'Courier New', 'Franklin Gothic Medium', 'Georgia', 'Impact', 'Segoe UI', 'Tahoma',
    'Times New Roman', 'Trebuchet MS', 'Verdana'];

  const TYPES = { ttf: 'font/ttf', otf: 'font/otf', woff: 'font/woff', woff2: 'font/woff2' };

  /** Octets → texte « data:font/…;base64,… ». */
  function versDonnees(octets, format) {
    let binaire = '';
    const pas = 0x8000;
    for (let i = 0; i < octets.length; i += pas) binaire += String.fromCharCode.apply(null, octets.subarray(i, i + pas));
    return 'data:' + TYPES[format] + ';base64,' + btoa(binaire);
  }

  /**
   * Lit un fichier de police choisi par l'opérateur et le vérifie.
   * @param {File} fichier
   * @param {number} nombre  polices déjà importées
   * @returns {Promise<{ok: boolean, message?: string, donnees?: string, police?: object}>}
   */
  async function lireFichier(fichier, nombre) {
    const H = Paroles.habillage;
    if (fichier.size > H.LIMITES_POLICE.octets) return H.verifierPolice({ format: 'ttf', octets: fichier.size, nombre });
    let octets;
    try {
      octets = new Uint8Array(await fichier.arrayBuffer());
    } catch (e) {
      return { ok: false, message: 'Le fichier « ' + fichier.name + ' » n\'a pas pu être lu.' };
    }
    const format = H.formatPolice(octets);
    const v = H.verifierPolice({ format, octets: octets.length, nombre });
    if (!v.ok) return v;
    // Chargement d'essai : un fichier abîmé est refusé ici, pas à l'antenne.
    try {
      await new FontFace('paroles-essai-police', octets.slice().buffer).load();
    } catch (e) {
      return { ok: false, message: 'Police illisible : « ' + fichier.name + ' ». Le fichier est peut-être abîmé.' };
    }
    const donnees = versDonnees(octets, format);
    return {
      ok: true,
      donnees,
      police: { empreinte: H.empreinte(donnees), nom: H.nomPolice(fichier.name), octets: octets.length, format }
    };
  }

  /**
   * Vrai si la police est installée sur ce PC : un texte écrit avec elle n'a
   * pas la même largeur qu'avec les polices génériques de repli.
   */
  function installee(nom) {
    const propre = Paroles.habillage.normaliserPolice({ type: 'pc', nom });
    if (propre.type !== 'pc') return false;
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx) return false;
    const essai = 'mmmmmmmmmmlli WQ@#0123456789';
    return ['monospace', 'serif', 'sans-serif'].some((repli) => {
      ctx.font = '72px ' + repli;
      const sans = ctx.measureText(essai).width;
      ctx.font = '72px "' + propre.nom + '", ' + repli;
      return ctx.measureText(essai).width !== sans;
    });
  }

  /** Vrai si le navigateur sait donner la liste des polices du PC (Chrome, Edge, application de bureau). */
  function listeDisponible() {
    return typeof racine.queryLocalFonts === 'function';
  }

  /**
   * Noms des polices installées sur ce PC (le navigateur peut demander
   * l'autorisation). Liste vide si c'est refusé ou impossible.
   */
  async function listerPc() {
    if (!listeDisponible()) return [];
    try {
      const polices = await racine.queryLocalFonts();
      return Array.from(new Set(polices.map((p) => p.family))).sort((a, b) => a.localeCompare(b, 'fr'));
    } catch (e) {
      return [];
    }
  }

  Paroles.polices = { SUGGESTIONS, lireFichier, installee, listeDisponible, listerPc };
})(typeof globalThis !== 'undefined' ? globalThis : window);
