/*
 * Module « rendu-sortie » : dessine un écran de sortie (section 3.2).
 * Utilisé par les fenêtres de sortie et par les aperçus de l'écran
 * opérateur : ils montrent exactement la même chose.
 *
 * Tout est dessiné sur une « scène » de 1920 × 1080 points, ensuite mise à
 * l'échelle de la fenêtre ou de l'aperçu.
 *
 * Transitions (section 5) :
 * - le titre apparaît et disparaît en fondu ;
 * - les paroles défilent du bas vers le haut : la ligne à chanter est au
 *   milieu de l'écran, la suivante en dessous, plus petite et plus foncée.
 *   Chaque ligne garde son élément d'un affichage à l'autre et glisse vers
 *   sa nouvelle place (le mouvement démarre immédiatement) ; la ligne qui
 *   vient d'être chantée disparaît aussitôt ;
 * - « Noir » coupe tout, sans fondu ;
 * - les scores (sur demande de l'opérateur) apparaissent en fondu, comme le titre ;
 *   dans l'incrustation (0.8.2), scores et noms des candidats sont dans leurs
 *   propres cadres, par-dessus le reste, chacun à sa position ;
 * - de même pour les 2 versions du joker « 2 propositions » (lot 5, 0.9.1).
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  const LARGEUR = 1920;
  const HAUTEUR = 1080;

  /*
   * Places des lignes, en points, pour chaque mode :
   *   pas[r]     : décalage vertical de la ligne de rang r (0 = ligne à chanter)
   *   echelle[r] : taille relative (la ligne suivante est plus petite)
   *   opacite[r] : la ligne suivante est plus foncée
   *   sortie     : position de départ d'une ligne qui revient par le haut (retour en arrière)
   *   entree     : distance sous la dernière place d'où arrive une nouvelle ligne
   */
  const GEOMETRIE = {
    prompteur: { pas: [0, 140, 245, 345], echelle: [1, 0.72, 0.62, 0.55], opacite: [1, 0.5, 0.38, 0.3], sortie: -150, entree: 110 },
    incrustation: { pas: [0, 84, 148, 210], echelle: [1, 0.74, 0.64, 0.58], opacite: [1, 0.58, 0.45, 0.38], sortie: -95, entree: 70 }
  };

  /** Nombre de lignes montrées par un écran, selon son mode (préférences). */
  function nombreDeLignes(prefs, mode) {
    const n = prefs.nbLignes;
    if (typeof n === 'number') return n;
    if (n && n[mode]) return n[mode];
    return mode === 'incrustation' ? 1 : 2;
  }

  /* Hauteur du bandeau d'incrustation selon le nombre de lignes affichées. */
  const HAUTEUR_BANDEAU = { 1: 140, 2: 210, 3: 270 };
  /* Hauteur du bandeau pour les versions du joker « 2 propositions ». */
  const HAUTEUR_VERSIONS = 230; // 2 versions depuis la 0.9.1 (300 pour les 3 versions d'avant)

  /*
   * Taille du texte fixe (préférences, lot 6) : toutes les tailles et les
   * écarts entre lignes suivent le même facteur (0,5 à 1,5), pour que les
   * lignes ne se chevauchent jamais.
   */
  function geometrie(mode, e) {
    const g = GEOMETRIE[mode];
    return { pas: g.pas.map((x) => x * e), echelle: g.echelle, opacite: g.opacite, sortie: g.sortie * e, entree: g.entree * e };
  }

  /*
   * Passage à trou, de la saisie à la révélation (lot 4) : toutes les lignes
   * du trou ensemble, à la même taille, centrées ; le statut en dessous.
   * PAS_TROU : écart entre deux lignes du trou ; RANG_STATUT : place du statut.
   */
  const PAS_TROU = { prompteur: 130, incrustation: 84 };
  const RANG_STATUT = { prompteur: 140, incrustation: 84 };

  function div(classe) {
    const d = document.createElement('div');
    d.className = classe;
    return d;
  }

  /** Signature d'une ligne : sert à ne la redessiner que si elle change. */
  function signature(ligneAffichee) {
    return JSON.stringify(ligneAffichee.mots.map((m) => [m.texte, m.masque, m.etat || '', m.reserve || null]));
  }

  function span(classe, texte) {
    const s = document.createElement('span');
    s.className = classe;
    s.textContent = texte;
    return s;
  }

  /**
   * Remplit l'élément d'une ligne avec ses mots (masqués ou non, colorés selon leur état).
   * Un mot qui porte une « reserve » (mot faux au résultat, bon mot à la
   * correction) est superposé à ce mot invisible : il prend la place du plus
   * large des deux, et rien ne bouge quand la correction remplace le mot faux.
   */
  function remplirLigne(element, ligneAffichee) {
    element.textContent = '';
    ligneAffichee.mots.forEach((mot) => {
      if (element.firstChild) element.appendChild(document.createTextNode(' '));
      const etat = mot.etat ? ' etat-' + mot.etat : '';
      if (mot.reserve) {
        const bloc = span('mot avec-reserve' + etat, '');
        bloc.append(
          span('mot-texte' + (mot.masque ? ' masque' : ''), mot.texte),
          span('mot-reserve' + (mot.reserve.masque ? ' masque' : ''), mot.reserve.texte)
        );
        bloc.lastChild.setAttribute('aria-hidden', 'true');
        element.appendChild(bloc);
      } else {
        element.appendChild(span('mot' + (mot.masque ? ' masque' : '') + etat, mot.texte));
      }
    });
    element.dataset.signature = signature(ligneAffichee);
  }

  /** Texte visible d'un élément, sans les mots invisibles qui réservent une place. */
  function texteSansReserve(element) {
    const copie = element.cloneNode(true);
    copie.querySelectorAll('.mot-reserve').forEach((r) => r.remove());
    return copie.textContent;
  }

  /**
   * Taille automatique (section 5) : une ligne trop longue voit sa taille
   * de texte diminuer pour tenir sur une seule ligne ; un mot n'est jamais coupé.
   */
  function ajusterTaille(element) {
    element.style.fontSize = '';
    const disponible = element.clientWidth;
    const necessaire = element.scrollWidth;
    if (disponible > 0 && necessaire > disponible) {
      const taille = parseFloat(getComputedStyle(element).fontSize);
      element.style.fontSize = Math.floor(taille * (disponible / necessaire) * 0.98) + 'px';
    }
  }

  function ajusterTailles(scene) {
    scene.querySelectorAll('.ajustable').forEach(ajusterTaille);
  }

  /** Place une ligne, avec ou sans mouvement. */
  function placer(element, y, echelle, opacite, duree) {
    element.style.transition = duree > 0 ? 'transform ' + duree + 's ease-out, opacity ' + duree + 's ease-out' : 'none';
    element.style.transform = 'translateY(' + y + 'px) scale(' + echelle + ')';
    element.style.opacity = String(opacite);
  }

  /** Crée (une seule fois par scène et par mode) les éléments fixes de la scène. */
  function structure(scene, mode) {
    if (scene.etatRendu && scene.etatRendu.mode === mode) return scene.etatRendu;
    if (scene.etatRendu) {
      clearTimeout(scene.etatRendu.minuteurTitre);
      clearTimeout(scene.etatRendu.minuteurParoles);
    }
    scene.textContent = '';
    const cadre = div(mode === 'incrustation' ? 'cadre bandeau-incrustation' : 'cadre');
    const titre = div('calque calque-titre');
    const paroles = div('calque calque-paroles');
    const statut = div('statut-sortie');
    paroles.appendChild(statut);
    // Incrustation (lot 8) : couches du cadre sous le texte : image, puis filet.
    const image = mode === 'incrustation' ? div('cadre-image') : null;
    const bord = mode === 'incrustation' ? div('cadre-bord') : null;
    if (image) cadre.append(image, bord);
    cadre.append(titre, paroles);
    cadre.dataset.hab = 'bandeau';
    // Incrustation (0.8.2) : carton de référence (aperçu seulement), bandeau,
    // cadres des scores et des noms, puis la grille de placement.
    const reference = mode === 'incrustation' ? div('reference-habillage') : null;
    if (reference) scene.appendChild(reference);
    scene.appendChild(cadre);
    const elements = [];
    const choix = [];
    let encart = null;
    let grille = null;
    if (mode === 'incrustation') {
      const calque = div('elements-habillage');
      [['scores', 0], ['scores', 1], ['noms', 0], ['noms', 1]].forEach(([type, i]) => {
        const e = div('element-hab element-' + type);
        e.dataset.hab = type;
        e.dataset.candidat = String(i + 1);
        const texte = div('element-texte');
        e.append(div('cadre-image'), div('cadre-bord'), texte);
        calque.appendChild(e);
        elements.push({ type, i, el: e, image: e.children[0], bord: e.children[1], texte, cle: null, cleTexte: null });
      });
      // Encart « points + mots manquants » (0.8.5) : deux lignes dans un cartouche.
      const el = div('element-hab element-encart');
      el.dataset.hab = 'encart';
      el.dataset.place = '0';
      const texteEncart = div('element-texte');
      el.append(div('cadre-image'), div('cadre-bord'), texteEncart);
      calque.appendChild(el);
      encart = { type: 'encart', i: 0, el, image: el.children[0], bord: el.children[1], texte: texteEncart, cle: null, cleTexte: null };
      scene.appendChild(calque);
      // Choix du thème : 4 cartouches de thème (0.8.5), 2 cartouches de chanson.
      const calqueChoix = div('choix-habillage');
      [['themes', 4], ['chansons', 2]].forEach(([type, nombre]) => {
        for (let i = 0; i < nombre; i += 1) {
          const e = div('element-hab element-' + type);
          e.dataset.hab = type;
          e.dataset.candidat = String(i + 1);
          e.dataset.place = String(i);
          const texte = div('element-texte');
          e.append(div('cadre-image'), div('cadre-bord'), texte);
          calqueChoix.appendChild(e);
          choix.push({ type, i, el: e, image: e.children[0], bord: e.children[1], texte, cle: null, cleTexte: null });
        }
      });
      scene.appendChild(calqueChoix);
      choix.calque = calqueChoix;
      grille = div('grille-habillage');
      scene.appendChild(grille);
    }
    scene.etatRendu = {
      mode, cadre, titre, paroles, statut, image, bord, reference, elements, choix, encart, grille, cleHabillage: null, cleReference: null,
      lignes: new Map(), cleTitre: null, cleStatut: null,
      minuteurTitre: null, minuteurParoles: null, minuteurStatut: null, dernierCourant: null
    };
    return scene.etatRendu;
  }

  /*
   * Images de l'habillage (lot 8), décodées une seule fois par fenêtre :
   * empreinte → adresse locale (blob:). L'écran opérateur les envoie une
   * fois ; les messages « etat » ne portent que l'empreinte.
   */
  const IMAGES = new Map();
  const POLICES = new Map();  // empreinte → 'chargement' | 'prete' | 'erreur' (0.8.3)
  const SCENES = new Set();   // scènes dessinées : redessinées quand une police est prête

  /**
   * Police importée (0.8.3) : déclarée dans la page sous un nom interne,
   * puis chargée ; une fois prête, les scènes sont redessinées pour que les
   * textes trop longs soient réduits avec la bonne police.
   */
  function definirPolice(empreinte, octets) {
    if (typeof FontFace !== 'function' || !document.fonts) return false;
    POLICES.set(empreinte, 'chargement');
    const H = racine.Paroles.habillage;
    const face = new FontFace(H.nomInternePolice(empreinte), octets.buffer);
    document.fonts.add(face);
    face.load().then(() => {
      POLICES.set(empreinte, 'prete');
      rafraichirScenes();
    }, () => { POLICES.set(empreinte, 'erreur'); }); // police abîmée : le texte garde la police de repli
    return true;
  }

  /** Redessine les scènes affichées (une police vient d'être prête). */
  function rafraichirScenes() {
    SCENES.forEach((scene) => {
      if (!scene.isConnected || !scene.dernierRendu) { SCENES.delete(scene); return; }
      const r = scene.etatRendu;
      if (r) {
        r.cleHabillage = null;
        (r.elements || []).concat(r.choix || [], r.encart ? [r.encart] : []).forEach((x) => { x.cle = null; });
      }
      dessiner(scene, scene.dernierRendu.message, scene.dernierRendu.numero);
    });
  }

  /** Enregistre une image ou une police (texte « data:… ») sous son empreinte ; vrai si elle est nouvelle. */
  function definirImage(empreinte, donnees) {
    if (IMAGES.has(empreinte) || POLICES.has(empreinte)) return false;
    try {
      const virgule = donnees.indexOf(',');
      const type = /^data:([^;,]+)/.exec(donnees)[1];
      const binaire = atob(donnees.slice(virgule + 1));
      const octets = new Uint8Array(binaire.length);
      for (let i = 0; i < binaire.length; i += 1) octets[i] = binaire.charCodeAt(i);
      if (type.indexOf('font/') === 0) return definirPolice(empreinte, octets);
      const url = URL.createObjectURL(new Blob([octets], { type }));
      IMAGES.set(empreinte, url);
      // Décodage d'avance : le premier affichage ne saccade pas.
      const img = new Image();
      img.src = url;
      if (img.decode) img.decode().catch(() => {});
      return true;
    } catch (e) {
      return false; // image abîmée : le cadre garde sa couleur unie
    }
  }

  /**
   * Habillage du bandeau d'incrustation : position, image, bord, marges du
   * texte. Rien n'est touché si les réglages n'ont pas changé.
   */
  function appliquerHabillage(r, prefs) {
    const H = racine.Paroles && racine.Paroles.habillage;
    if (!H || !r.image) return null;
    const c = H.normaliserCadre(prefs.habillage && prefs.habillage.bandeau);
    const url = c.image ? IMAGES.get(c.image.empreinte) || null : null;
    const fond = prefs.fondBandeau || '#14213d';
    const cle = JSON.stringify([c, url, fond]);
    if (r.cleHabillage === cle) return c;
    if (r.cleHabillage !== null) {
      // Police ou marges changées : le titre et les lignes sont réajustés (réduction recalculée).
      r.cleTitre = null;
      r.lignes.forEach((el) => { el.dataset.signature = ''; });
    }
    r.cleHabillage = cle;
    const st = H.styles(c, url, fond);
    Object.assign(r.cadre.style, st.cadre);
    Object.assign(r.image.style, st.image);
    Object.assign(r.bord.style, st.bord);
    Object.assign(r.titre.style, st.texte);
    Object.assign(r.paroles.style, st.texte);
    r.cadre.classList.toggle('avec-image', !!url);
    return c;
  }

  /**
   * Cadres des scores et cartouches des noms (0.8.2) : aspect, position et
   * texte de chaque candidat ; visibles sur demande de l'opérateur (boutons
   * « Afficher les scores » et « Afficher les noms »), ou toujours pendant
   * l'essai des réglages. Rien n'est touché si rien n'a changé.
   */
  function appliquerElements(r, prefs, s) {
    const H = racine.Paroles && racine.Paroles.habillage;
    if (!H || !r.elements.length) return;
    const h = prefs.habillage || {};
    const sur = s || {};
    const candidats = Array.isArray(sur.candidats) ? sur.candidats : [];
    const reglages = { scores: H.normaliserElement('scores', h.scores), noms: H.normaliserElement('noms', h.noms) };
    r.elements.forEach((x) => {
      const e = reglages[x.type];
      const url = e.image ? IMAGES.get(e.image.empreinte) || null : null;
      const cle = JSON.stringify([e, url, x.i]);
      if (x.cle !== cle) {
        x.cle = cle;
        const st = H.stylesElement(e, url, x.i);
        Object.assign(x.el.style, st.cadre);
        Object.assign(x.image.style, st.image);
        Object.assign(x.bord.style, st.bord);
        Object.assign(x.texte.style, st.texte);
        x.cleTexte = null; // taille ou largeur changées : le texte est réajusté
      }
      const c = candidats[x.i];
      const texte = c ? (x.type === 'scores' ? String(c.points) : String(c.nom)) : '';
      if (x.cleTexte !== texte) {
        x.cleTexte = texte;
        x.texte.textContent = texte;
        // Trop long : le texte est réduit pour tenir dans le cadre (jamais coupé).
        x.texte.style.fontSize = e.tailleTexte + 'px';
        const disponible = x.texte.clientWidth;
        const necessaire = x.texte.scrollWidth;
        if (disponible > 0 && necessaire > disponible) {
          x.texte.style.fontSize = Math.floor(e.tailleTexte * (disponible / necessaire) * 0.98) + 'px';
        }
      }
      const demande = x.type === 'scores' ? sur.scores : sur.noms;
      x.el.classList.toggle('visible', !!c && !!(demande || sur.essai));
    });
  }

  /** Pose les styles d'un cartouche (cadre, image, bord, texte) s'ils ont changé ; vrai si le texte doit être réajusté. */
  function poserStyles(x, e, url, place) {
    const H = racine.Paroles.habillage;
    const cle = JSON.stringify([e, url, place]);
    if (x.cle === cle) return false;
    x.cle = cle;
    const st = H.stylesElement(e, url, place);
    Object.assign(x.el.style, st.cadre);
    Object.assign(x.image.style, st.image);
    Object.assign(x.bord.style, st.bord);
    Object.assign(x.texte.style, st.texte);
    return true;
  }

  /** Réduit une ligne de texte trop longue pour tenir dans son cartouche (jamais coupée). */
  function reduire(ligne, taille, disponible) {
    ligne.style.fontSize = taille + 'px';
    const necessaire = ligne.scrollWidth;
    if (disponible > 0 && necessaire > disponible) ligne.style.fontSize = Math.floor(taille * (disponible / necessaire) * 0.98) + 'px';
  }

  /*
   * Choix du thème et de la chanson (0.8.4) : les 3 thèmes apparaissent un
   * par un ; le thème désigné est en surbrillance, les autres atténués ; à
   * la validation, il clignote, les autres disparaissent, il monte à sa place
   * « thème choisi » et les 2 cartouches de chanson arrivent dessous. Seuls
   * l'opacité et le déplacement (transform) sont animés : fluide sur un PC
   * modeste. Dans l'aperçu de l'onglet « Habillage » : sans animation.
   */
  const APPARITION_THEME = 0.5;   // s entre deux thèmes
  const ARRIVEE_CHANSONS = 1.6;   // s après la validation (clignotement puis montée du thème)
  const ECART_CHANSONS = 0.35;    // s entre les deux cartouches de chanson

  function appliquerChoix(r, prefs, c) {
    const H = racine.Paroles && racine.Paroles.habillage;
    if (!H || !r.choix.length) return;
    const h = prefs.habillage || {};
    const reglages = { themes: H.normaliserElement('themes', h.themes), chansons: H.normaliserElement('chansons', h.chansons) };
    const etape = c ? c.etape : null;
    const valide = etape === 'valide' || etape === 'chanson';
    r.choix.calque.classList.toggle('sans-animation', !!(c && c.apercu));
    r.choix.forEach((x) => {
      const e = reglages[x.type];
      const url = e.image ? IMAGES.get(e.image.empreinte) || null : null;
      let visible = false;
      let texte = '';
      let delai = 0;
      let transform = '';
      const classes = { designe: false, attenue: false, clignote: false, joue: false };
      if (x.type === 'themes') {
        const choisi = valide && x.i === c.designe;
        visible = !!c && x.i < c.themes.length && (!valide || choisi);
        texte = c && c.themes[x.i] ? c.themes[x.i] : '';
        if (etape === 'themes') delai = x.i * APPARITION_THEME;
        // Thème déjà joué dans la manche : grisé (0.8.5).
        classes.joue = !!c && !choisi && (c.joues || []).indexOf(x.i) >= 0;
        classes.designe = etape === 'designe' && x.i === c.designe;
        classes.attenue = etape === 'designe' && x.i !== c.designe && !classes.joue;
        classes.clignote = choisi && etape === 'valide';
        if (choisi) {
          // Le thème choisi monte à la place « thème choisi » (après les 4 places de thème).
          const de = e.positions[x.i];
          const vers = e.positions[H.PLACE_THEME_CHOISI];
          transform = 'translate(' + (vers.x - de.x) + 'px, ' + (vers.y - de.y) + 'px)';
        }
      } else {
        visible = valide && !!c.chansons[x.i];
        const ch = visible ? c.chansons[x.i] : null;
        texte = ch ? ch.titre + '\n' + racine.Paroles.choixTheme.sousTitre(ch) : '';
        if (etape === 'valide') delai = ARRIVEE_CHANSONS + x.i * ECART_CHANSONS;
        classes.designe = etape === 'chanson' && x.i === c.chanson;
        classes.attenue = etape === 'chanson' && x.i !== c.chanson;
      }
      if (poserStyles(x, e, url, x.i)) x.cleTexte = null;
      if (x.cleTexte !== texte) {
        x.cleTexte = texte;
        x.texte.textContent = '';
        const disponible = e.largeur - 2 * e.marge;
        texte.split('\n').forEach((t, k) => {
          const ligne = div(k === 0 ? 'choix-ligne' : 'choix-ligne choix-sous-titre');
          ligne.textContent = t;
          x.texte.appendChild(ligne);
          reduire(ligne, k === 0 ? e.tailleTexte : Math.round(e.tailleTexte * 0.6), disponible);
        });
      }
      x.el.style.transitionDelay = delai ? delai + 's' : '';
      x.el.style.transform = transform;
      x.el.dataset.place = String(transform ? H.PLACE_THEME_CHOISI : x.i);
      Object.keys(classes).forEach((k) => x.el.classList.toggle(k, classes[k]));
      x.el.classList.toggle('visible', visible);
    });
  }

  /**
   * Encart « points + mots manquants » (0.8.5, demandé par la production) :
   * points en jeu et nombre de mots à trouver de la chanson chargée, sur
   * demande de l'opérateur (bouton « Afficher l'encart », touche P), ou
   * toujours pendant l'essai des réglages.
   */
  function appliquerEncart(r, prefs, s) {
    const H = racine.Paroles && racine.Paroles.habillage;
    if (!H || !r.encart) return;
    const sur = s || {};
    const x = r.encart;
    const e = H.normaliserElement('encart', (prefs.habillage || {}).encart);
    const url = e.image ? IMAGES.get(e.image.empreinte) || null : null;
    const donnees = sur.encart || null;
    if (poserStyles(x, e, url, 0)) x.cleTexte = null;
    const lignes = donnees ? H.texteEncart(donnees.points, donnees.mots).filter(Boolean) : [];
    const texte = lignes.join('\n');
    if (x.cleTexte !== texte) {
      x.cleTexte = texte;
      x.texte.textContent = '';
      const disponible = e.largeur - 2 * e.marge;
      lignes.forEach((t, k) => {
        const ligne = div(k === 0 ? 'choix-ligne' : 'choix-ligne choix-sous-titre');
        ligne.textContent = t;
        x.texte.appendChild(ligne);
        reduire(ligne, k === 0 ? e.tailleTexte : Math.round(e.tailleTexte * 0.6), disponible);
      });
    }
    x.el.classList.toggle('visible', !!donnees);
  }

  /**
   * Aides de placement : la grille (aperçu de l'onglet « Habillage », ou
   * essai en direct) et le carton de référence (aperçu seulement, jamais
   * diffusé sur un écran de sortie).
   */
  function appliquerAides(r, aides) {
    const a = aides || {};
    const pas = Number(a.grille) || 0;
    r.grille.style.display = pas > 0 ? 'block' : 'none';
    if (pas > 0) r.grille.style.backgroundSize = pas + 'px ' + pas + 'px';
    const cle = a.reference ? a.reference + '|' + a.opacite : '';
    if (r.cleReference === cle) return;
    r.cleReference = cle;
    r.reference.style.display = a.reference ? 'block' : 'none';
    r.reference.style.backgroundImage = a.reference ? 'url("' + a.reference + '")' : '';
    r.reference.style.opacity = a.reference ? String((Number(a.opacite) || 50) / 100) : '';
  }

  /** Texte des points : « 1 point », « 120 points ». */
  function libellePoints(n) {
    return n + (Math.abs(n) > 1 ? ' points' : ' point');
  }

  /**
   * Scores (sur demande de l'opérateur) : sur le prompteur, un candidat par
   * ligne ; dans l'incrustation, tous les candidats sur une ligne du bandeau.
   */
  function blocScores(a) {
    const bloc = div('scores-sortie');
    a.scores.forEach((s) => {
      if (bloc.firstChild) bloc.appendChild(document.createTextNode(' ')); // sans effet sur la mise en page
      const ligne = div('score-ligne');
      ligne.append(span('score-nom', s.nom), document.createTextNode(' '), span('score-points', libellePoints(s.points)));
      bloc.appendChild(ligne);
    });
    return bloc;
  }

  /**
   * Choix du thème sur le prompteur (0.8.4) : en texte, sans habillage ni
   * animation : les 3 thèmes (le désigné en jaune, les autres atténués), puis
   * le thème choisi et ses 2 chansons.
   */
  function blocChoix(c) {
    const bloc = div('choix-sortie');
    const valide = c.etape === 'valide' || c.etape === 'chanson';
    const ligne = (classe, texte) => {
      if (bloc.firstChild) bloc.appendChild(document.createTextNode(' '));
      const d = div('choix-prompteur ajustable ' + classe);
      d.textContent = texte;
      bloc.appendChild(d);
      return d;
    };
    if (!valide) {
      c.themes.forEach((t, i) => {
        const joue = (c.joues || []).indexOf(i) >= 0;
        ligne(joue ? 'attenue joue' : c.designe === null ? '' : (i === c.designe ? 'designe' : 'attenue'), t);
      });
    } else {
      ligne('designe choix-theme-choisi', c.themes[c.designe]);
      c.chansons.forEach((ch, j) => {
        const sous = racine.Paroles.choixTheme.sousTitre(ch);
        ligne(c.etape === 'chanson' ? (j === c.chanson ? 'designe' : 'attenue') : '', ch.titre + (sous ? ' (' + sous + ')' : ''));
      });
    }
    return bloc;
  }

  /**
   * Joker « 2 propositions » (lot 5, 0.9.1) : les 2 versions A, B, une par ligne.
   * Les mots révélés par le joker « 2 mots » sont en vert.
   */
  function blocVersions(a) {
    const bloc = div('versions-sortie');
    a.versions.forEach((v) => {
      if (bloc.firstChild) bloc.appendChild(document.createTextNode(' ')); // sans effet sur la mise en page
      const ligne = div('version-ligne ajustable');
      ligne.appendChild(span('version-lettre', v.lettre));
      v.mots.forEach((m) => {
        ligne.appendChild(document.createTextNode(' '));
        ligne.appendChild(span('mot' + (m.joker ? ' etat-joker' : ''), m.texte));
      });
      bloc.appendChild(ligne);
    });
    return bloc;
  }

  /** Titre et artiste (ou scores, ou versions du joker « 2 propositions »), en fondu. */
  function dessinerTitre(r, a, fondu) {
    if (a.type === 'titre' || a.type === 'scores' || a.type === 'propositions' || a.type === 'choix') {
      clearTimeout(r.minuteurTitre);
      const cle = a.type === 'choix' ? 'choix\n' + JSON.stringify(a.choix)
        : a.type === 'scores' ? 'scores\n' + JSON.stringify(a.scores)
        : a.type === 'propositions' ? 'versions\n' + JSON.stringify(a.versions)
          : [a.titre, a.artiste, a.theme, a.candidat].map((x) => x || '').join('\n');
      if (r.cleTitre !== cle) {
        r.titre.textContent = '';
        if (a.type === 'choix') {
          r.titre.appendChild(blocChoix(a.choix));
          ajusterTailles(r.titre);
        } else if (a.type === 'propositions') {
          r.titre.appendChild(blocVersions(a));
        } else if (a.type === 'scores') {
          const bloc = blocScores(a);
          r.titre.appendChild(bloc);
          if (r.mode === 'incrustation') bloc.classList.add('ajustable');
        } else {
          const bloc = div('titre-sortie');
          const titre = div('titre ajustable');
          titre.textContent = a.titre;
          bloc.appendChild(titre);
          if (a.artiste) {
            const artiste = div('artiste ajustable');
            artiste.textContent = a.artiste;
            bloc.appendChild(artiste);
          }
          // Thème et candidat (éléments affichés, lot 6) : sous l'artiste, plus discrets.
          [['theme', a.theme], ['candidat', a.candidat]].forEach(([classe, texte]) => {
            if (!texte) return;
            const d = div('info-titre info-' + classe + ' ajustable');
            d.textContent = texte;
            bloc.appendChild(d);
          });
          r.titre.appendChild(bloc);
        }
        r.cleTitre = cle;
        ajusterTailles(r.titre);
        // Les 2 versions gardent la même taille : celle de la plus longue, réduite.
        if (a.type === 'propositions') {
          const lignes = Array.from(r.titre.querySelectorAll('.version-ligne'));
          const taille = Math.min.apply(null, lignes.map((l) => parseFloat(getComputedStyle(l).fontSize)));
          if (Number.isFinite(taille)) lignes.forEach((l) => { l.style.fontSize = taille + 'px'; });
        }
      }
      r.titre.classList.add('visible');
    } else if (r.cleTitre !== null) {
      r.titre.classList.remove('visible');
      clearTimeout(r.minuteurTitre);
      // Le contenu est retiré une fois le fondu terminé.
      r.minuteurTitre = setTimeout(() => { r.titre.textContent = ''; r.cleTitre = null; }, fondu * 1000 + 60);
    }
  }

  /** Lignes de paroles : défilement du bas vers le haut. */
  function dessinerParoles(r, a, mode, duree, nombre) {
    if (a.type !== 'paroles') {
      if (r.lignes.size || r.paroles.classList.contains('visible')) {
        r.paroles.classList.remove('visible');
        clearTimeout(r.minuteurParoles);
        r.minuteurParoles = setTimeout(() => {
          r.lignes.forEach((el) => el.remove());
          r.lignes.clear();
          r.dernierCourant = null;
        }, duree * 1000 + 60);
      }
      dessinerStatut(r, undefined, mode, 0);
      return;
    }
    if (a.lignes.length && a.lignes[0].role === 'trou') {
      dessinerTrou(r, a, mode, duree);
      return;
    }
    dessinerStatut(r, undefined, mode, 0);

    clearTimeout(r.minuteurParoles);
    r.paroles.classList.add('visible');
    const g = geometrie(mode, r.echelleTexte || 1);
    const dernierRang = g.pas.length - 1;
    // Seules les lignes de ce mode d'écran (l'incrustation : la ligne à chanter seule).
    const lignes = a.lignes.slice(0, Math.max(1, nombre));
    // Incrustation : le bloc de lignes est centré verticalement dans le bandeau.
    const decalage = mode === 'incrustation' ? -g.pas[lignes.length - 1] / 2 : 0;
    const courant = lignes.length ? lignes[0].index : 0;
    const monte = r.dernierCourant === null || courant >= r.dernierCourant;
    r.dernierCourant = courant;
    const affichees = new Set(lignes.map((l) => l.index));

    // Lignes qui quittent l'écran : elles disparaissent aussitôt (demande du
    // formateur : la ligne qui vient d'être chantée n'est plus affichée, seules
    // la ligne à chanter et la suivante restent visibles, même pendant le mouvement).
    r.lignes.forEach((element, index) => {
      if (affichees.has(index)) return;
      element.remove();
      r.lignes.delete(index);
    });

    // Lignes affichées : nouvelles (elles arrivent par le bas) ou déplacées.
    lignes.forEach((ligne, rang) => {
      const place = Math.min(rang, dernierRang);
      let element = r.lignes.get(ligne.index);
      if (!element) {
        element = div('ligne-paroles ligne-sortie ajustable');
        element.dataset.index = String(ligne.index);
        remplirLigne(element, ligne);
        r.paroles.appendChild(element);
        r.lignes.set(ligne.index, element);
        ajusterTaille(element);
        const depart = (monte ? g.pas[Math.min(rang + 1, dernierRang)] + g.entree : g.sortie) + decalage;
        placer(element, depart, g.echelle[place], 0, 0);
        void element.offsetWidth; // position de départ prise en compte avant le mouvement
      } else if (element.dataset.signature !== signature(ligne)) {
        remplirLigne(element, ligne);
        ajusterTaille(element);
      }
      element.classList.remove('courante', 'suivante', 'trou');
      element.classList.add(rang === 0 ? 'courante' : 'suivante');
      placer(element, g.pas[place] + decalage, g.echelle[place], g.opacite[place], duree);
    });
  }

  /**
   * Passage à trou de la saisie à la révélation : toutes les lignes du trou
   * ensemble, à la même taille, centrées (le bloc remonte s'il y a un statut).
   */
  function dessinerTrou(r, a, mode, duree) {
    clearTimeout(r.minuteurParoles);
    r.paroles.classList.add('visible');
    const k = a.lignes.length;
    const pas = PAS_TROU[mode] * (r.echelleTexte || 1);
    const avecStatut = !!a.statut;
    const decalage = avecStatut ? -RANG_STATUT[mode] * (r.echelleTexte || 1) / 2 : 0;
    const affichees = new Set(a.lignes.map((l) => l.index));

    r.lignes.forEach((element, index) => {
      if (affichees.has(index)) return;
      element.remove();
      r.lignes.delete(index);
    });

    a.lignes.forEach((ligne, rang) => {
      let element = r.lignes.get(ligne.index);
      const y = (rang - (k - 1) / 2) * pas + decalage;
      if (!element) {
        element = div('ligne-paroles ligne-sortie ajustable');
        element.dataset.index = String(ligne.index);
        remplirLigne(element, ligne);
        r.paroles.appendChild(element);
        r.lignes.set(ligne.index, element);
        ajusterTaille(element);
        placer(element, y + GEOMETRIE[mode].entree * (r.echelleTexte || 1), 1, 0, 0);
        void element.offsetWidth;
      } else if (element.dataset.signature !== signature(ligne)) {
        remplirLigne(element, ligne);
        ajusterTaille(element);
      }
      element.classList.remove('courante', 'suivante');
      element.classList.add('trou');
      placer(element, y, 1, 1, duree);
    });
    r.dernierCourant = a.lignes[0].index;

    dessinerStatut(r, a.statut, mode, (k - 1) / 2 * pas + decalage + RANG_STATUT[mode] * (r.echelleTexte || 1));
  }

  /** Statut « Bonne réponse » / « Mauvaise réponse » (section 9.3), affiché avec le résultat. */
  function dessinerStatut(r, statut, mode, y) {
    if (!statut) {
      clearTimeout(r.minuteurStatut);
      r.statut.classList.remove('visible');
      r.cleStatut = null;
      return;
    }
    r.statut.style.transform = 'translateY(' + y + 'px)';
    const cle = statut.type + '|' + statut.texte;
    if (r.cleStatut === cle) return; // déjà affiché ou déjà programmé
    r.cleStatut = cle;
    clearTimeout(r.minuteurStatut);
    r.statut.classList.remove('visible', 'bonne', 'mauvaise');
    r.statut.classList.add(statut.type);
    r.statut.textContent = statut.texte;
    r.statut.classList.add('visible');
  }

  /**
   * Dessine le contenu d'un message « etat » de l'opérateur.
   * @param {HTMLElement} scene   élément de 1920 × 1080
   * @param {object} message      { affichage, preferences }
   * @param {number} numeroEcran  1 ou 2
   */
  function dessiner(scene, message, numeroEcran) {
    const prefs = message.preferences;
    const reglage = prefs.ecrans[numeroEcran - 1] || { mode: 'prompteur' };
    const mode = reglage.mode === 'incrustation' ? 'incrustation' : 'prompteur';
    // Prompteur : les scores demandés remplacent un écran vide ou le titre, jamais les paroles.
    const a = racine.Paroles.affichage.pourEcran(message.affichage, mode, message.surimpression);
    const fondu = typeof prefs.fonduTitre === 'number' ? prefs.fonduTitre : 0.6;
    const duree = typeof prefs.defilement === 'number' ? prefs.defilement : 0.35;

    const r = structure(scene, mode);
    scene.dernierRendu = { message, numero: numeroEcran };
    SCENES.add(scene);
    // Taille du texte (préférences, lot 6) : automatique = taille normale ; fixe = 50 à 150 %.
    const taille = prefs.taille || {};
    const echelleTexte = taille.mode === 'fixe' ? Math.min(1.5, Math.max(0.5, (Number(taille.pourcent) || 100) / 100)) : 1;
    if (r.echelleTexte !== echelleTexte) {
      r.echelleTexte = echelleTexte;
      r.cleTitre = null; // le titre se redessine à la nouvelle taille
      r.lignes.forEach((el) => { el.dataset.signature = ''; }); // les lignes aussi (réduction recalculée)
    }
    scene.style.setProperty('--echelle-texte', String(echelleTexte));
    scene.dataset.mode = mode;
    scene.style.setProperty('--fond-incrustation', prefs.fondIncrustation);
    scene.style.setProperty('--fond-bandeau', prefs.fondBandeau);
    scene.style.setProperty('--fondu-titre', fondu + 's');
    scene.style.setProperty('--fondu-paroles', duree + 's');
    const nombre = nombreDeLignes(prefs, mode);
    if (mode === 'incrustation') {
      // Habillage par couches (lot 8) : la hauteur pour 1 ligne est réglable.
      const habillage = appliquerHabillage(r, prefs);
      const base = (habillage ? habillage.hauteur : HAUTEUR_BANDEAU[1]) * echelleTexte;
      // Le bandeau s'agrandit le temps du jeu pour montrer toutes les lignes du trou (et le statut).
      const surLeTrou = a.type === 'paroles' && a.lignes.length && a.lignes[0].role === 'trou';
      const hauteur = surLeTrou
        ? base + ((a.lignes.length - 1) * PAS_TROU.incrustation + (a.statut ? RANG_STATUT.incrustation : 0)) * echelleTexte
        : a.type === 'propositions' ? base + (HAUTEUR_VERSIONS - HAUTEUR_BANDEAU[1]) * echelleTexte // le bandeau s'agrandit pour les 2 versions
          : base + ((HAUTEUR_BANDEAU[nombre] || HAUTEUR_BANDEAU[1]) - HAUTEUR_BANDEAU[1]) * echelleTexte;
      r.cadre.style.height = hauteur + 'px';
      // Scores et noms dans leurs cadres (0.8.2), aides de placement.
      appliquerElements(r, prefs, message.surimpression);
      appliquerChoix(r, prefs, message.surimpression && message.surimpression.choix);
      appliquerEncart(r, prefs, message.surimpression);
      appliquerAides(r, message.aides);
    }
    // Couleurs du jeu (réglables au lot 6).
    if (prefs.couleurs) {
      Object.keys(prefs.couleurs).forEach((nom) => scene.style.setProperty('--' + nom, prefs.couleurs[nom]));
    }

    // « Noir » : coupure franche, sans fondu.
    scene.classList.toggle('noir', !!a.noir);
    // Le bandeau d'incrustation disparaît en fondu quand il n'y a rien à montrer.
    r.cadre.classList.toggle('visible', a.type === 'titre' || a.type === 'paroles' || a.type === 'scores' || a.type === 'propositions' || a.type === 'choix');

    dessinerTitre(r, a, fondu);
    dessinerParoles(r, a, mode, duree, nombre);
  }

  /** Texte réellement visible, dans l'ordre de la chanson : sert aux tests. */
  function texteVisible(scene) {
    const r = scene.etatRendu;
    if (!r || scene.classList.contains('noir')) return '';
    const morceaux = [];
    if (r.titre.classList.contains('visible')) morceaux.push(r.titre.textContent);
    if (r.paroles.classList.contains('visible')) {
      // Ordre de la chanson (l'ordre dans la page peut différer après un retour en arrière).
      Array.from(r.paroles.querySelectorAll('.ligne-sortie'))
        .sort((x, y) => Number(x.dataset.index) - Number(y.dataset.index))
        .forEach((l) => morceaux.push(texteSansReserve(l)));
      if (r.statut.classList.contains('visible')) morceaux.push(r.statut.textContent);
    }
    // Incrustation : noms et scores visibles, candidat par candidat (0.8.2).
    [0, 1].forEach((i) => ['noms', 'scores'].forEach((type) => {
      const x = (r.elements || []).find((e) => e.i === i && e.type === type);
      if (x && x.el.classList.contains('visible')) morceaux.push(x.texte.textContent);
    }));
    // Choix du thème (0.8.4) : cartouches visibles, thèmes puis chansons ; encart (0.8.5).
    (r.choix || []).concat(r.encart ? [r.encart] : []).forEach((x) => { if (x.el.classList.contains('visible')) morceaux.push(x.texte.textContent ? Array.from(x.texte.children).map((l) => l.textContent).join(' ') : ''); });
    return morceaux.join(' ').replace(/\s+/g, ' ').trim();
  }

  /**
   * Met la scène de 1920 × 1080 à l'échelle de son conteneur, centrée.
   * @param {HTMLElement} scene
   * @param {number} largeur  largeur disponible
   * @param {number} hauteur  hauteur disponible
   */
  function mettreALEchelle(scene, largeur, hauteur) {
    const echelle = Math.min(largeur / LARGEUR, hauteur / HAUTEUR);
    const decalageX = (largeur - LARGEUR * echelle) / 2;
    const decalageY = (hauteur - HAUTEUR * echelle) / 2;
    scene.style.transform = 'translate(' + decalageX + 'px, ' + decalageY + 'px) scale(' + echelle + ')';
  }

  Paroles.renduSortie = { LARGEUR, HAUTEUR, dessiner, mettreALEchelle, ajusterTailles, texteVisible, definirImage,
    imageDisponible: (e) => IMAGES.has(e), urlImage: (e) => IMAGES.get(e) || null,
    etatPolice: (e) => POLICES.get(e) || null };
})(typeof globalThis !== 'undefined' ? globalThis : window);
