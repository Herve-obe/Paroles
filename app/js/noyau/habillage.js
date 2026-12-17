/*
 * Module « habillage » : éléments de l'incrustation par couches
 * (décisions du 14 décembre 2026, lot 8, section 3.2.1).
 *
 * Trois éléments : le bandeau des paroles, les cadres des scores (un par
 * candidat) et les cartouches des noms (un par candidat). Chacun a un style
 * (aucun, couleur de fond et contour, ou image avec transparence) et une
 * position en pixels sur l'image 1920 × 1080 ; les scores et les noms
 * partagent leur aspect et leur taille, mais chaque candidat a sa position.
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
  const STYLES = ['aucun', 'couleur', 'image']; // rien (texte seul), couleur de fond et contour, image
  const ELEMENTS = ['bandeau', 'scores', 'noms', 'themes', 'chansons', 'encart'];
  /* Place du thème choisi dans les positions des thèmes (après les 4 places de thème, 0.8.5). */
  const PLACE_THEME_CHOISI = 4;
  const PAS_GRILLE = [10, 20, 40, 60, 80, 120];
  const LARGEUR = 1920;
  const HAUTEUR = 1080;

  /*
   * Polices (0.8.3) : chaque élément (bandeau, scores, noms) a sa police :
   *   { type: 'application' }                      Atkinson Hyperlegible, livrée avec Paroles ;
   *   { type: 'importee', empreinte, nom }         fichier importé, envoyé aux écrans de sortie ;
   *   { type: 'pc', nom }                          police installée sur le PC (absente : repli).
   * Les polices importées forment une liste commune (8 au plus), gardée avec
   * les images dans la base du navigateur et dans le fichier d'émission.
   */
  const LIMITES_POLICE = { octets: 2000000, nombre: 8 }; // 2 Mo (1 Mo = 1 000 000 octets)
  const FORMATS_POLICE = ['ttf', 'otf', 'woff', 'woff2'];
  const POLICE_APPLICATION = '"Atkinson Hyperlegible", "Segoe UI", system-ui, sans-serif';

  /** Réglages par défaut du cadre du bandeau : l'aspect des versions 0.3 à 0.8.0. */
  function creerCadre() {
    return {
      style: 'couleur',         // 'aucun' (texte seul), 'couleur' (fond du bandeau) ou 'image'
      image: null,              // { empreinte, nom, octets, largeur, hauteur } ou null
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
      marge: 56,                // marge intérieure du texte, à gauche et à droite
      police: { type: 'application' },
      gras: true,
      italique: false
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

  /** Police d'un élément, sûre (réglage abîmé : la police de l'application). */
  function normaliserPolice(s) {
    if (!s || typeof s !== 'object') return { type: 'application' };
    if (s.type === 'importee' && typeof s.empreinte === 'string' && EMPREINTE.test(s.empreinte)) {
      return { type: 'importee', empreinte: s.empreinte, nom: String(s.nom == null ? 'Police importée' : s.nom).slice(0, 80) };
    }
    if (s.type === 'pc') {
      // Nom d'une police installée : lettres, chiffres, espaces et . _ - seulement (il entre dans le CSS).
      const nom = String(s.nom == null ? '' : s.nom).replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 80).trim();
      if (nom) return { type: 'pc', nom };
    }
    return { type: 'application' };
  }

  /** Police importée de la liste commune, sûre, ou null. */
  function normaliserPoliceImportee(s) {
    if (!s || typeof s !== 'object' || typeof s.empreinte !== 'string' || !EMPREINTE.test(s.empreinte)) return null;
    return {
      empreinte: s.empreinte,
      nom: String(s.nom == null ? 'Police importée' : s.nom).slice(0, 80),
      octets: borne(s.octets, 0, LIMITES_POLICE.octets, 0),
      format: parmi(s.format, FORMATS_POLICE, 'ttf')
    };
  }

  /** Format d'une police d'après ses premiers octets (pas d'après le nom du fichier), ou null. */
  function formatPolice(o) {
    if (!o || o.length < 4) return null;
    const t = String.fromCharCode(o[0], o[1], o[2], o[3]);
    if ((o[0] === 0 && o[1] === 1 && o[2] === 0 && o[3] === 0) || t === 'true') return 'ttf';
    if (t === 'OTTO') return 'otf';
    if (t === 'wOFF') return 'woff';
    if (t === 'wOF2') return 'woff2';
    return null; // collection (ttcf), image renommée, autre fichier
  }

  /**
   * Vérifie une police avant de l'importer.
   * @param {{format: (string|null), octets: number, nombre: number}} i  nombre : polices déjà importées
   */
  function verifierPolice(i) {
    if (FORMATS_POLICE.indexOf(i.format) < 0) {
      return { ok: false, message: 'Ce fichier n\'est pas une police utilisable : choisissez un fichier TTF, OTF, WOFF ou WOFF2 (une police par fichier).' };
    }
    if (i.octets > LIMITES_POLICE.octets) {
      return { ok: false, message: 'Police trop lourde (' + tailleLisible(i.octets) + ') : 2 Mo au plus. Préférez la version WOFF2 de la police, ou une version limitée à l\'alphabet latin.' };
    }
    if (i.nombre >= LIMITES_POLICE.nombre) {
      return { ok: false, message: 'Déjà 8 polices importées : retirez-en une avant d\'en importer une autre.' };
    }
    return { ok: true, message: '' };
  }

  /** Nom affiché d'une police importée : le nom du fichier, sans son extension. */
  function nomPolice(fichier) {
    const nom = String(fichier || '').replace(/\.(ttf|otf|woff2?)$/i, '').trim();
    return (nom || 'Police importée').slice(0, 80);
  }

  /** Nom interne d'une police importée dans les pages (sûr, sans collision avec une police du PC). */
  function nomInternePolice(empreinte) {
    return 'Paroles-police-' + empreinte;
  }

  /** Famille CSS d'une police d'élément, avec repli sur la police de l'application. */
  function famillePolice(p) {
    if (p && p.type === 'importee') return '"' + nomInternePolice(p.empreinte) + '", "Atkinson Hyperlegible", sans-serif';
    if (p && p.type === 'pc') return '"' + p.nom + '", "Atkinson Hyperlegible", sans-serif';
    return POLICE_APPLICATION;
  }

  /** Styles de police d'un texte (famille, graisse, italique). */
  function stylesPolice(e) {
    return { fontFamily: famillePolice(e.police), fontWeight: e.gras ? '700' : '400', fontStyle: e.italique ? 'italic' : 'normal' };
  }

  /** Réglages sûrs du cadre à partir de réglages enregistrés (anciens, partiels ou abîmés). */
  function normaliserCadre(source) {
    const d = creerCadre();
    const s = source && typeof source === 'object' ? source : {};
    const image = normaliserImage(s.image);
    const c = {
      // Réglages d'avant la 0.8.2 (sans style) : une image choisie, sinon la couleur unie.
      style: parmi(s.style, STYLES, image ? 'image' : 'couleur'),
      image,
      ajustement: parmi(s.ajustement, AJUSTEMENTS, d.ajustement),
      coins: borne(s.coins, 1, 400, d.coins),
      bord: parmi(s.bord, BORDS, d.bord),
      couleurFilet: couleur(s.couleurFilet, d.couleurFilet),
      epaisseurFilet: borne(s.epaisseurFilet, 1, 12, d.epaisseurFilet),
      couleurHalo: couleur(s.couleurHalo, d.couleurHalo),
      tailleHalo: borne(s.tailleHalo, 2, 40, d.tailleHalo),
      rayon: borne(s.rayon, 0, 80, d.rayon),
      gauche: borne(s.gauche, 0, 1800, d.gauche),
      largeur: borne(s.largeur, 120, LARGEUR, d.largeur),
      hauteur: borne(s.hauteur, 60, 400, d.hauteur),
      marge: borne(s.marge, 0, 300, d.marge),
      police: normaliserPolice(s.police),
      gras: s.gras !== false,
      italique: s.italique === true
    };
    c.bas = borne(s.bas, 0, HAUTEUR - c.hauteur, d.bas);
    // Le cadre reste dans l'image : on réduit la largeur si besoin.
    if (c.gauche + c.largeur > LARGEUR) c.largeur = Math.max(120, LARGEUR - c.gauche);
    if (c.gauche + c.largeur > LARGEUR) c.gauche = LARGEUR - c.largeur;
    return c;
  }

  /*
   * Cadres des scores et cartouches des noms (0.8.2) : un aspect et une
   * taille communs aux deux candidats, une position par candidat
   * (coin en haut à gauche, en pixels). Le chiffre du score et le nom sont
   * centrés, réduits automatiquement s'ils sont trop longs.
   */
  const DEFAUTS_ELEMENT = {
    scores: { largeur: 200, hauteur: 120, tailleTexte: 72, positions: [{ x: 90, y: 60 }, { x: 1630, y: 60 }] },
    noms: { largeur: 360, hauteur: 64, tailleTexte: 38, positions: [{ x: 90, y: 196 }, { x: 1470, y: 196 }] },
    // Choix du thème : 4 places de thème (0.8.5), puis la place du thème choisi (en haut).
    themes: {
      largeur: 900, hauteur: 120, tailleTexte: 60,
      positions: [{ x: 510, y: 300 }, { x: 510, y: 440 }, { x: 510, y: 580 }, { x: 510, y: 720 }, { x: 510, y: 140 }]
    },
    // Cartouches des chansons du thème choisi : titre, et « Artiste - année » dessous.
    chansons: { largeur: 1100, hauteur: 160, tailleTexte: 56, positions: [{ x: 410, y: 380 }, { x: 410, y: 590 }] },
    // Encart « points + mots manquants » (0.8.5, demandé par la production), en haut au centre.
    encart: { largeur: 520, hauteur: 120, tailleTexte: 48, positions: [{ x: 700, y: 10 }] }
  };

  function creerElement(type) {
    const d = DEFAUTS_ELEMENT[type] || DEFAUTS_ELEMENT.scores;
    return {
      style: 'couleur',
      image: null,
      ajustement: 'etirer',
      coins: 40,
      couleurFond: '#14213d',
      bord: 'filet',
      couleurFilet: '#ffffff',
      epaisseurFilet: 3,
      couleurHalo: '#ffffff',
      tailleHalo: 12,
      rayon: 16,
      largeur: d.largeur,
      hauteur: d.hauteur,
      marge: 12,                // marge intérieure du texte, à gauche et à droite
      couleurTexte: '#ffffff',
      tailleTexte: d.tailleTexte,
      police: { type: 'application' },
      gras: true,
      italique: false,
      positions: d.positions.map((p) => ({ x: p.x, y: p.y }))
    };
  }

  function normaliserElement(type, source) {
    const d = creerElement(type);
    const s = source && typeof source === 'object' ? source : {};
    const e = {
      style: parmi(s.style, STYLES, d.style),
      image: normaliserImage(s.image),
      ajustement: parmi(s.ajustement, AJUSTEMENTS, d.ajustement),
      coins: borne(s.coins, 1, 400, d.coins),
      couleurFond: couleur(s.couleurFond, d.couleurFond),
      bord: parmi(s.bord, BORDS, d.bord),
      couleurFilet: couleur(s.couleurFilet, d.couleurFilet),
      epaisseurFilet: borne(s.epaisseurFilet, 1, 12, d.epaisseurFilet),
      couleurHalo: couleur(s.couleurHalo, d.couleurHalo),
      tailleHalo: borne(s.tailleHalo, 2, 40, d.tailleHalo),
      rayon: borne(s.rayon, 0, 80, d.rayon),
      largeur: borne(s.largeur, 40, LARGEUR, d.largeur),
      hauteur: borne(s.hauteur, 30, HAUTEUR, d.hauteur),
      marge: borne(s.marge, 0, 200, d.marge),
      couleurTexte: couleur(s.couleurTexte, d.couleurTexte),
      tailleTexte: borne(s.tailleTexte, 12, 300, d.tailleTexte),
      police: normaliserPolice(s.police),
      gras: s.gras !== false,
      italique: s.italique === true,
      positions: []
    };
    let positions = Array.isArray(s.positions) ? s.positions : [];
    // Préférences de la 0.8.4 : 3 places de thème puis le thème choisi ; la 4e place de thème est ajoutée.
    if (type === 'themes' && positions.length === 4) positions = positions.slice(0, 3).concat([null, positions[3]]);
    e.positions = d.positions.map((p, i) => {
      const q = positions[i] && typeof positions[i] === 'object' ? positions[i] : {};
      const maxX = LARGEUR - e.largeur;
      const maxY = HAUTEUR - e.hauteur;
      return { x: borne(q.x, 0, maxX, Math.min(p.x, maxX)), y: borne(q.y, 0, maxY, Math.min(p.y, maxY)) };
    });
    return e;
  }

  /** Grille de placement de l'aperçu (et de l'essai en direct). */
  function normaliserGrille(source) {
    const s = source && typeof source === 'object' ? source : {};
    return {
      visible: s.visible === true,
      pas: parmi(Number(s.pas), PAS_GRILLE, 40),
      aimanter: s.aimanter !== false
    };
  }

  /** Carton de référence : image montrée sous l'aperçu pour caler les éléments, jamais diffusée. */
  function normaliserReference(source) {
    const s = source && typeof source === 'object' ? source : {};
    return { image: normaliserImage(s.image), opacite: borne(s.opacite, 10, 100, 50) };
  }

  /** Habillage complet : bandeau, scores, noms, grille, carton de référence. */
  function creer() {
    return {
      bandeau: creerCadre(),
      scores: creerElement('scores'),
      noms: creerElement('noms'),
      themes: creerElement('themes'),
      chansons: creerElement('chansons'),
      encart: creerElement('encart'),
      grille: normaliserGrille(null),
      reference: normaliserReference(null),
      polices: []
    };
  }
  function normaliser(source) {
    const s = source && typeof source === 'object' ? source : {};
    const polices = [];
    (Array.isArray(s.polices) ? s.polices : []).forEach((x) => {
      const p = normaliserPoliceImportee(x);
      if (p && polices.length < LIMITES_POLICE.nombre && !polices.some((q) => q.empreinte === p.empreinte)) polices.push(p);
    });
    const h = {
      bandeau: normaliserCadre(s.bandeau),
      scores: normaliserElement('scores', s.scores),
      noms: normaliserElement('noms', s.noms),
      themes: normaliserElement('themes', s.themes),
      chansons: normaliserElement('chansons', s.chansons),
      encart: normaliserElement('encart', s.encart),
      grille: normaliserGrille(s.grille),
      reference: normaliserReference(s.reference),
      polices
    };
    // Police importée retirée de la liste : l'élément revient à la police de l'application.
    ELEMENTS.forEach((k) => {
      const p = h[k].police;
      if (p.type !== 'importee') return;
      const trouvee = polices.find((q) => q.empreinte === p.empreinte);
      h[k].police = trouvee ? { type: 'importee', empreinte: p.empreinte, nom: trouvee.nom } : { type: 'application' };
    });
    return h;
  }

  /* ----- Placement (aperçu de l'onglet « Habillage ») -----
   * Une cible désigne ce qu'on déplace :
   *   { element: 'bandeau' }
   *   { element: 'scores' | 'noms', candidat: 0 | 1 }           un seul candidat
   *   { element: 'scores' | 'noms', candidat: 'deux', ref: 0|1 } les deux ensemble
   *   { element: 'themes', candidat: 0 à 4 } (4 : thème choisi), 'chansons' : 0 ou 1,
   *   'encart' : 0 ;
   *   'deux' : toutes les places de l'élément ensemble (0.8.4)
   * Les positions sont celles du coin en haut à gauche, en pixels de
   * l'image 1920 × 1080 ; pour le bandeau, à sa hauteur pour 1 ligne
   * (il grandit vers le haut pendant le jeu).
   */

  /** Numéro de place (candidat, thème, chanson) ramené dans la liste des positions. */
  function place(n, nombre) {
    const i = Number(n);
    return Number.isInteger(i) && i >= 0 && i < nombre ? i : 0;
  }

  /** Valeur ramenée sur la grille. */
  function aimanter(v, pas) {
    return pas > 0 ? Math.round(v / pas) * pas : v;
  }

  /** Position (x, y) de la cible. */
  function positionDe(h, cible) {
    if (cible.element === 'bandeau') {
      const b = h.bandeau;
      return { x: b.gauche, y: HAUTEUR - b.bas - b.hauteur };
    }
    const e = h[cible.element];
    const i = place(cible.candidat === 'deux' ? cible.ref : cible.candidat, e.positions.length);
    return { x: e.positions[i].x, y: e.positions[i].y };
  }

  /**
   * Place la cible en (x, y), dans les limites de l'image. Pour « les deux »,
   * le candidat de référence va en (x, y) et l'autre suit du même
   * déplacement ; si l'un des deux sortirait de l'image, ils s'arrêtent
   * ensemble (leur écart ne change jamais). Modifie h et le rend.
   */
  function placer(h, cible, x, y) {
    if (cible.element === 'bandeau') {
      const b = h.bandeau;
      b.gauche = borne(x, 0, LARGEUR - b.largeur, b.gauche);
      b.bas = borne(HAUTEUR - b.hauteur - y, 0, HAUTEUR - b.hauteur, b.bas);
      return h;
    }
    const e = h[cible.element];
    const maxX = LARGEUR - e.largeur;
    const maxY = HAUTEUR - e.hauteur;
    if (cible.candidat !== 'deux') {
      const p = e.positions[place(cible.candidat, e.positions.length)];
      p.x = borne(x, 0, maxX, p.x);
      p.y = borne(y, 0, maxY, p.y);
      return h;
    }
    const ref = e.positions[place(cible.ref, e.positions.length)];
    let dx = Math.round(Number(x) - ref.x);
    let dy = Math.round(Number(y) - ref.y);
    if (!Number.isFinite(dx)) dx = 0;
    if (!Number.isFinite(dy)) dy = 0;
    // Déplacement permis pour que les deux restent dans l'image.
    e.positions.forEach((p) => {
      dx = Math.min(Math.max(dx, -p.x), maxX - p.x);
      dy = Math.min(Math.max(dy, -p.y), maxY - p.y);
    });
    e.positions.forEach((p) => { p.x += dx; p.y += dy; });
    return h;
  }

  /** Déplace la cible de (dx, dy) pixels. */
  function deplacer(h, cible, dx, dy) {
    const p = positionDe(h, cible);
    return placer(h, cible, p.x + dx, p.y + dy);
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
   * Styles des couches d'un cadre (fond, image, bord, halo), communs au
   * bandeau et aux éléments. Chaque propriété est toujours présente (vide si
   * inutile), pour qu'un changement de réglage efface proprement le précédent.
   * @param {object} c        réglages (normalisés)
   * @param {string|null} url adresse de l'image décodée, ou null
   * @param {string} fond     couleur de fond du style « couleur »
   * @param {number} hauteur  hauteur du cadre (pour borner les coins préservés)
   */
  function couches(c, url, fond, hauteur) {
    const avecImage = c.style === 'image' && !!url && !!c.image;
    const avecBord = c.style !== 'aucun';
    const halo = avecBord && (c.bord === 'halo' || c.bord === 'filet-halo');
    const filet = avecBord && (c.bord === 'filet' || c.bord === 'filet-halo');
    const cadre = {
      borderRadius: c.rayon + 'px',
      // Image pas encore reçue par l'écran (ou pas encore choisie) : la couleur en attendant.
      background: c.style === 'couleur' || (c.style === 'image' && !avecImage) ? fond : 'transparent',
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
        // Coins préservés : la découpe prend au plus la moitié de l'image ; à
        // l'écran, un coin prend au plus la moitié du cadre (un cadre bas,
        // comme un nom, réduit ses coins au lieu de les rogner).
        const decoupe = Math.max(1, Math.min(c.coins, Math.floor((Math.min(c.image.largeur, c.image.hauteur) - 1) / 2)));
        const k = Math.max(1, Math.min(decoupe, Math.floor(hauteur / 2), Math.floor(c.largeur / 2)));
        image.borderStyle = 'solid';
        image.borderWidth = k + 'px';
        image.borderImage = u + ' ' + decoupe + ' fill / ' + k + 'px / 0 stretch';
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
    return { cadre, image, bord };
  }

  /**
   * Styles du bandeau des paroles, prêts à poser sur ses couches.
   * @param {object} c       réglages du bandeau (normalisés)
   * @param {string|null} url adresse de l'image décodée, ou null
   * @param {string} fond     couleur du bandeau (onglet « Écrans de sortie »)
   */
  function styles(c, url, fond) {
    const st = couches(c, url, fond, c.hauteur);
    Object.assign(st.cadre, { left: c.gauche + 'px', right: 'auto', bottom: c.bas + 'px', width: c.largeur + 'px' });
    st.texte = Object.assign({ left: c.marge + 'px', right: c.marge + 'px' }, stylesPolice(c));
    return st;
  }

  /**
   * Styles d'un cadre de score ou d'un cartouche de nom, pour un candidat.
   * @param {object} e        réglages de l'élément (normalisés)
   * @param {string|null} url adresse de l'image décodée, ou null
   * @param {number} i        0 (candidat 1) ou 1 (candidat 2)
   */
  function stylesElement(e, url, i) {
    const p = e.positions[i] || e.positions[0];
    const st = couches(e, url, e.couleurFond, e.hauteur);
    Object.assign(st.cadre, { left: p.x + 'px', top: p.y + 'px', width: e.largeur + 'px', height: e.hauteur + 'px' });
    st.texte = Object.assign({ left: e.marge + 'px', right: e.marge + 'px', color: e.couleurTexte, fontSize: e.tailleTexte + 'px' }, stylesPolice(e));
    return st;
  }

  /** Texte de l'encart : [« 20 points », « 3 mots manquants »] ; sans mot à trouver, la 2e ligne est vide. */
  function texteEncart(points, mots) {
    const n = Math.max(0, Math.round(Number(mots) || 0));
    return [Math.round(Number(points) || 0) + ' points', n === 0 ? '' : n + (n > 1 ? ' mots manquants' : ' mot manquant')];
  }

  Paroles.habillage = {
    LIMITES, AJUSTEMENTS, BORDS, STYLES, ELEMENTS, PLACE_THEME_CHOISI, PAS_GRILLE, LIMITES_POLICE, FORMATS_POLICE, texteEncart,
    creer, normaliser, creerCadre, normaliserCadre, creerElement, normaliserElement, normaliserImage,
    normaliserGrille, normaliserReference,
    normaliserPolice, formatPolice, verifierPolice, nomPolice, nomInternePolice, famillePolice,
    aimanter, positionDe, placer, deplacer,
    empreinte, tailleLisible, verifierImage, styles, stylesElement
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
