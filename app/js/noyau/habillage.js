/*
 * Module « habillage » : cadre du bandeau d'incrustation par couches
 * (décision du 14 décembre 2026, lot 8, section 3.2).
 *
 * Couches de l'écran d'incrustation, de bas en haut :
 *   1. le fond (noir, vert, bleu, magenta, ou transparent pour OBS et vMix) ;
 *   2. le cadre : une image (PNG, WebP ou JPEG) ou, sans image, une couleur unie ;
 *   3. le bord : aucun, filet, halo, ou filet et halo ;
 *   4. le texte (paroles, titre, scores).
 *
 * Choix d'efficacité (le PC de diffusion est modeste) : pas de vidéo, une
 * image de 1,5 Mo au plus et de 1920 × 1080 au plus, un halo de 40 px au
 * plus. L'image est décodée une seule fois par écran ; seules les couches de
 * cadre et de texte sont redessinées.
 *
 * Ce module ne touche pas à la page : il vérifie les réglages et calcule
 * les styles. Les écrans de sortie le chargent aussi.
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  /** Limites des images acceptées. */
  const LIMITES = {
    octets: 1500000,            // 1,5 Mo (1 Mo = 1 000 000 octets)
    largeur: 1920,
    hauteur: 1080,
    types: ['image/png', 'image/webp', 'image/jpeg']
  };

  const AJUSTEMENTS = ['etirer', 'ajuster', 'bords'];
  const BORDS = ['aucun', 'filet', 'halo', 'filet-halo'];

  /** Réglages par défaut du cadre du bandeau : l'aspect des versions 0.3 à 0.8.0. */
  function creerCadre() {
    return {
      image: null,              // { empreinte, nom, octets, largeur, hauteur } ou null : couleur unie
      ajustement: 'etirer',     // 'etirer', 'ajuster' ou 'bords' (coins préservés, « 9 tranches »)
      coins: 40,                // taille des coins préservés, en pixels de l'image (mode 'bords')
      bord: 'aucun',            // 'aucun', 'filet', 'halo' ou 'filet-halo'
      couleurFilet: '#ffffff',
      epaisseurFilet: 4,        // 1 à 12 px
      couleurHalo: '#ffffff',
      tailleHalo: 16,           // 2 à 40 px
      rayon: 22,                // arrondi des coins du cadre, 0 à 80 px
      gauche: 90,               // position du cadre dans l'image 1920 × 1080, en pixels
      bas: 70,
      largeur: 1740,
      hauteur: 140,             // hauteur pour 1 ligne ; le bandeau grandit pendant le jeu
      marge: 56                 // marge intérieure du texte, à gauche et à droite
    };
  }

  function borne(valeur, min, max, defaut) {
    const n = Number(valeur);
    if (!Number.isFinite(n)) return defaut;
    return Math.round(Math.min(max, Math.max(min, n)));
  }
  const COULEUR = /^#[0-9a-f]{6}$/i;
  const couleur = (v, d) => (typeof v === 'string' && COULEUR.test(v) ? v.toLowerCase() : d);
  const parmi = (v, liste, d) => (liste.indexOf(v) >= 0 ? v : d);
  const EMPREINTE = /^[0-9a-f]{8}-[0-9]+$/;

  /** Référence d'image sûre, ou null. */
  function normaliserImage(s) {
    if (!s || typeof s !== 'object' || typeof s.empreinte !== 'string' || !EMPREINTE.test(s.empreinte)) return null;
    return {
      empreinte: s.empreinte,
      nom: String(s.nom == null ? 'image' : s.nom).slice(0, 120),
      octets: borne(s.octets, 0, LIMITES.octets, 0),
      largeur: borne(s.largeur, 1, LIMITES.largeur, 1),
      hauteur: borne(s.hauteur, 1, LIMITES.hauteur, 1)
    };
  }

  /** Réglages sûrs du cadre à partir de réglages enregistrés (anciens, partiels ou abîmés). */
  function normaliserCadre(source) {
    const d = creerCadre();
    const s = source && typeof source === 'object' ? source : {};
    const c = {
      image: normaliserImage(s.image),
      ajustement: parmi(s.ajustement, AJUSTEMENTS, d.ajustement),
      coins: borne(s.coins, 1, 400, d.coins),
      bord: parmi(s.bord, BORDS, d.bord),
      couleurFilet: couleur(s.couleurFilet, d.couleurFilet),
      epaisseurFilet: borne(s.epaisseurFilet, 1, 12, d.epaisseurFilet),
      couleurHalo: couleur(s.couleurHalo, d.couleurHalo),
      tailleHalo: borne(s.tailleHalo, 2, 40, d.tailleHalo),
      rayon: borne(s.rayon, 0, 80, d.rayon),
      gauche: borne(s.gauche, 0, 1800, d.gauche),
      bas: borne(s.bas, 0, 900, d.bas),
      largeur: borne(s.largeur, 120, 1920, d.largeur),
      hauteur: borne(s.hauteur, 60, 400, d.hauteur),
      marge: borne(s.marge, 0, 300, d.marge)
    };
    // Le cadre reste dans l'image : on réduit la largeur si besoin.
    if (c.gauche + c.largeur > 1920) c.largeur = Math.max(120, 1920 - c.gauche);
    if (c.gauche + c.largeur > 1920) c.gauche = 1920 - c.largeur;
    return c;
  }

  /** Habillage complet (un seul cadre pour l'instant : le bandeau d'incrustation). */
  function creer() {
    return { bandeau: creerCadre() };
  }
  function normaliser(source) {
    const s = source && typeof source === 'object' ? source : {};
    return { bandeau: normaliserCadre(s.bandeau) };
  }

  /**
   * Empreinte d'une image (texte « data:… ») : sert d'identifiant, pour
   * n'envoyer et ne décoder une image qu'une fois.
   */
  function empreinte(donnees) {
    const t = String(donnees);
    let h = 0x811c9dc5;
    for (let i = 0; i < t.length; i += 1) {
      h ^= t.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return ('0000000' + h.toString(16)).slice(-8) + '-' + t.length;
  }

  /** Taille lisible : « 230 ko », « 1,2 Mo » (1 ko = 1 000 octets). */
  function tailleLisible(octets) {
    if (octets >= 1000000) return (Math.round(octets / 100000) / 10).toString().replace('.', ',') + ' Mo';
    return Math.max(1, Math.round(octets / 1000)) + ' ko';
  }

  /**
   * Vérifie une image avant de l'accepter.
   * @param {{type: string, octets: number, largeur: number, hauteur: number}} i
   * @returns {{ok: boolean, message: string}}
   */
  function verifierImage(i) {
    if (LIMITES.types.indexOf(i.type) < 0) {
      return { ok: false, message: 'Format refusé : choisissez une image PNG (avec transparence), WebP ou JPEG. Les vidéos ne sont pas proposées, pour garder la fluidité.' };
    }
    if (i.octets > LIMITES.octets) {
      return { ok: false, message: 'Image trop lourde (' + tailleLisible(i.octets) + ') : 1,5 Mo au plus. Enregistrez-la en PNG optimisé ou réduisez-la.' };
    }
    if (i.largeur > LIMITES.largeur || i.hauteur > LIMITES.hauteur) {
      return { ok: false, message: 'Image trop grande (' + i.largeur + ' × ' + i.hauteur + ' px) : 1920 × 1080 px au plus.' };
    }
    if (!(i.largeur > 0 && i.hauteur > 0)) return { ok: false, message: 'Image illisible.' };
    return { ok: true, message: '' };
  }

  /**
   * Styles des couches du cadre, prêts à poser sur les éléments.
   * Chaque propriété est toujours présente (vide si inutile), pour qu'un
   * changement de réglage efface proprement le précédent.
   * @param {object} c       réglages du cadre (normalisés)
   * @param {string|null} url adresse de l'image décodée, ou null (couleur unie)
   * @param {string} fond     couleur unie du bandeau sans image
   */
  function styles(c, url, fond) {
    const avecImage = !!url && !!c.image;
    const halo = c.bord === 'halo' || c.bord === 'filet-halo';
    const filet = c.bord === 'filet' || c.bord === 'filet-halo';
    const cadre = {
      left: c.gauche + 'px',
      right: 'auto',
      bottom: c.bas + 'px',
      width: c.largeur + 'px',
      borderRadius: c.rayon + 'px',
      background: avecImage ? 'transparent' : fond,
      boxShadow: halo ? '0 0 ' + c.tailleHalo + 'px ' + Math.round(c.tailleHalo / 3) + 'px ' + c.couleurHalo : 'none'
    };
    const image = {
      display: avecImage ? 'block' : 'none',
      backgroundImage: '',
      backgroundSize: '',
      backgroundPosition: '',
      backgroundRepeat: '',
      borderStyle: '',
      borderWidth: '',
      borderImage: ''
    };
    if (avecImage) {
      const u = 'url("' + url + '")';
      if (c.ajustement === 'bords') {
        // Coins préservés : jamais plus de la moitié de l'image ni du cadre.
        const k = Math.max(1, Math.min(c.coins, Math.floor((Math.min(c.image.largeur, c.image.hauteur) - 1) / 2),
          Math.floor(c.hauteur / 2), Math.floor(c.largeur / 2)));
        image.borderStyle = 'solid';
        image.borderWidth = k + 'px';
        image.borderImage = u + ' ' + k + ' fill / ' + k + 'px / 0 stretch';
      } else {
        image.backgroundImage = u;
        image.backgroundSize = c.ajustement === 'ajuster' ? 'contain' : '100% 100%';
        image.backgroundPosition = 'center';
        image.backgroundRepeat = 'no-repeat';
      }
    }
    const bord = {
      display: filet ? 'block' : 'none',
      border: filet ? c.epaisseurFilet + 'px solid ' + c.couleurFilet : '',
      borderRadius: c.rayon + 'px'
    };
    const texte = { left: c.marge + 'px', right: c.marge + 'px' };
    return { cadre, image, bord, texte };
  }

  Paroles.habillage = {
    LIMITES, AJUSTEMENTS, BORDS,
    creer, normaliser, creerCadre, normaliserCadre, normaliserImage,
    empreinte, tailleLisible, verifierImage, styles
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
