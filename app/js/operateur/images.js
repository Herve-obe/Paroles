/*
 * Module « images » (côté opérateur) : images de l'habillage (lot 8), et
 * polices importées (0.8.3), rangées et envoyées de la même façon.
 *
 * Les images sont rangées dans la base du navigateur (IndexedDB), pas avec
 * les préférences : celles-ci partent vers les écrans de sortie à chaque
 * action, l'image une seule fois. Une image est repérée par son empreinte
 * (module habillage). Elle voyage aussi dans le fichier d'émission.
 *
 * Si la base est indisponible, les images restent en mémoire le temps de
 * la séance (un message le dit) ; le fichier d'émission les garde.
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  const BASE = 'paroles-habillage';
  const MAGASIN = 'images';
  const memoire = new Map(); // empreinte → « data:… »
  let base = null;

  function ouvrirBase() {
    return new Promise((resoudre) => {
      let demande;
      try { demande = indexedDB.open(BASE, 1); } catch (e) { resoudre(null); return; }
      demande.onupgradeneeded = () => demande.result.createObjectStore(MAGASIN);
      demande.onsuccess = () => resoudre(demande.result);
      demande.onerror = () => resoudre(null);
      demande.onblocked = () => resoudre(null);
    });
  }

  function transaction(mode, travail) {
    return new Promise((resoudre) => {
      if (!base) { resoudre(false); return; }
      try {
        const t = base.transaction(MAGASIN, mode);
        const resultat = travail(t.objectStore(MAGASIN));
        t.oncomplete = () => resoudre(resultat === undefined ? true : resultat);
        t.onerror = () => resoudre(false);
        t.onabort = () => resoudre(false);
      } catch (e) { resoudre(false); }
    });
  }

  /** Charge les images gardées ; appelée une fois au démarrage. */
  async function charger() {
    base = await ouvrirBase();
    if (!base) return 0;
    const lues = await new Promise((resoudre) => {
      const liste = [];
      try {
        const t = base.transaction(MAGASIN, 'readonly');
        const curseur = t.objectStore(MAGASIN).openCursor();
        curseur.onsuccess = () => {
          const c = curseur.result;
          if (!c) return;
          liste.push([c.key, c.value]);
          c.continue();
        };
        t.oncomplete = () => resoudre(liste);
        t.onerror = () => resoudre(liste);
      } catch (e) { resoudre(liste); }
    });
    lues.forEach(([cle, donnees]) => {
      if (typeof donnees === 'string' && Paroles.habillage.empreinte(donnees) === cle) {
        memoire.set(cle, donnees);
        Paroles.renduSortie.definirImage(cle, donnees);
      }
    });
    return lues.length;
  }

  /** Ajoute une image (texte « data:… ») et rend son empreinte. */
  async function ajouter(donnees) {
    const cle = Paroles.habillage.empreinte(donnees);
    if (!memoire.has(cle)) {
      memoire.set(cle, donnees);
      Paroles.renduSortie.definirImage(cle, donnees);
      await transaction('readwrite', (m) => { m.put(donnees, cle); });
    }
    return cle;
  }

  function obtenir(cle) {
    return memoire.get(cle) || null;
  }

  /**
   * Empreintes des images et des polices utilisées par des préférences :
   * images et polices de tous les éléments (bandeau, scores, noms, thèmes,
   * chansons) ; en plus, sauf
   * pour les écrans de sortie, le carton de référence (il ne sert qu'à
   * l'aperçu, jamais diffusé) et toutes les polices importées (0.8.3).
   */
  function utilisees(prefs, diffusees) {
    const h = prefs && prefs.habillage;
    if (!h) return [];
    const cles = [];
    Paroles.habillage.ELEMENTS.forEach((k) => {
      const e = h[k];
      if (!e) return;
      if (e.image && e.image.empreinte) cles.push(e.image.empreinte);
      if (e.police && e.police.type === 'importee' && e.police.empreinte) cles.push(e.police.empreinte);
    });
    if (!diffusees) {
      if (h.reference && h.reference.image && h.reference.image.empreinte) cles.push(h.reference.image.empreinte);
      (Array.isArray(h.polices) ? h.polices : []).forEach((p) => { if (p && p.empreinte) cles.push(p.empreinte); });
    }
    return Array.from(new Set(cles));
  }

  /** Images utilisées, prêtes à ranger dans le fichier d'émission. */
  function pourFichier(prefs) {
    const images = {};
    utilisees(prefs).forEach((cle) => { if (memoire.has(cle)) images[cle] = memoire.get(cle); });
    return images;
  }

  /** Oublie les images qui ne servent plus (après un changement de préférences). */
  async function nettoyer(prefs) {
    const garder = new Set(utilisees(prefs));
    const retirer = Array.from(memoire.keys()).filter((cle) => !garder.has(cle));
    retirer.forEach((cle) => memoire.delete(cle));
    if (retirer.length) await transaction('readwrite', (m) => { retirer.forEach((cle) => m.delete(cle)); });
  }

  /**
   * Lit un fichier image choisi par l'opérateur et le vérifie.
   * @returns {Promise<{ok: boolean, message?: string, donnees?: string, image?: object}>}
   */
  function lireFichier(fichier) {
    const H = Paroles.habillage;
    const avant = H.verifierImage({ type: fichier.type, octets: fichier.size, largeur: 1, hauteur: 1 });
    if (!avant.ok) return Promise.resolve(avant);
    return new Promise((resoudre) => {
      const lecteur = new FileReader();
      lecteur.onerror = () => resoudre({ ok: false, message: 'Le fichier « ' + fichier.name + ' » n\'a pas pu être lu.' });
      lecteur.onload = () => {
        const donnees = String(lecteur.result);
        const img = new Image();
        img.onerror = () => resoudre({ ok: false, message: 'Image illisible : « ' + fichier.name + ' ».' });
        img.onload = () => {
          const infos = { type: fichier.type, octets: fichier.size, largeur: img.naturalWidth, hauteur: img.naturalHeight };
          const v = H.verifierImage(infos);
          if (!v.ok) { resoudre(v); return; }
          resoudre({
            ok: true,
            donnees,
            image: { empreinte: H.empreinte(donnees), nom: fichier.name, octets: fichier.size, largeur: infos.largeur, hauteur: infos.hauteur }
          });
        };
        img.src = donnees;
      };
      lecteur.readAsDataURL(fichier);
    });
  }

  Paroles.images = { charger, ajouter, obtenir, utilisees, pourFichier, nettoyer, lireFichier, disponible: () => !!base };
})(typeof globalThis !== 'undefined' ? globalThis : window);
