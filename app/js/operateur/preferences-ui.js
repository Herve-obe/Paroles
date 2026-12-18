/*
 * Module « preferencesUI » : fenêtre « Préférences » de l'écran opérateur
 * (sections 11 et 11.1, lot 6).
 *
 * Cinq onglets : Émission, Écrans de sortie, Habillage (lot 8), Jeu, Raccourcis. On travaille
 * sur une copie des préférences : rien ne change tant qu'on n'a pas cliqué
 * sur « Enregistrer » ; « Annuler » (ou Échap) abandonne les changements,
 * après confirmation s'il y en a.
 *
 * Onglet « Raccourcis » : « Changer » ou « Ajouter » sur une action, puis
 * appui sur la nouvelle touche ou combinaison (Ctrl, Maj, Alt acceptés).
 * Une touche déjà utilisée est signalée : « Remplacer » ou « Annuler ».
 * Les touches F13 à F24 conviennent bien à un Stream Deck.
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  const ONGLETS = [
    { cle: 'emission', libelle: 'Émission' },
    { cle: 'ecrans', libelle: 'Écrans de sortie' },
    { cle: 'habillage', libelle: 'Habillage' },
    { cle: 'jeu', libelle: 'Jeu' },
    { cle: 'raccourcis', libelle: 'Raccourcis' }
  ];

  const ELEMENTS = [
    { cle: 'nomEmission', libelle: 'Nom de l\'émission (bandeau de l\'écran opérateur)' },
    { cle: 'artisteTitre', libelle: 'Artiste sur l\'écran titre' },
    { cle: 'themeTitre', libelle: 'Thème sur l\'écran titre' },
    { cle: 'candidatTitre', libelle: 'Nom du candidat en jeu sur l\'écran titre' },
    { cle: 'ligneSuivante', libelle: 'Ligne suivante atténuée (prompteur)' },
    { cle: 'aideMemoire', libelle: 'Aide-mémoire des raccourcis' },
    { cle: 'apercus', libelle: 'Aperçus des écrans de sortie' }
  ];

  const COULEURS = [
    { cle: 'propose', libelle: 'Proposé (jaune)' },
    { cle: 'bloque', libelle: 'Bloqué (bleu)' },
    { cle: 'juste', libelle: 'Juste et correction (vert)' },
    { cle: 'faux', libelle: 'Faux (rouge)' }
  ];

  let session = null; // { app, brouillon, onglet, modifie, capture, voile }

  /* ----- Petits constructeurs de champs ----- */

  function el(balise, classe, texte) {
    const e = document.createElement(balise);
    if (classe) e.className = classe;
    if (texte != null) e.textContent = texte;
    return e;
  }

  /** Ligne « libellé + champ » d'un formulaire. */
  function ligne(libelle, champ, aide) {
    const label = el('label', 'pref-ligne');
    label.appendChild(el('span', 'pref-libelle', libelle));
    label.appendChild(champ);
    if (aide) label.appendChild(el('span', 'pref-aide', aide));
    return label;
  }

  function choix(nom, options, valeur) {
    const s = el('select');
    s.name = nom;
    options.forEach(([v, l]) => s.add(new Option(l, String(v))));
    s.value = String(valeur);
    return s;
  }

  function nombre(nom, valeur, min, max, pas) {
    const i = el('input');
    i.type = 'number';
    i.name = nom;
    i.min = String(min);
    i.max = String(max);
    i.step = String(pas);
    i.value = String(valeur);
    return i;
  }

  function couleur(nom, valeur) {
    const i = el('input');
    i.type = 'color';
    i.name = nom;
    i.value = valeur;
    return i;
  }

  /* ----- Onglets ----- */

  function panneauEmission(b) {
    const p = el('div', 'pref-panneau');
    const nom = el('input');
    nom.type = 'text';
    nom.name = 'nomEmission';
    nom.maxLength = 60;
    nom.value = b.nomEmission;
    p.appendChild(ligne('Nom de l\'émission', nom, 'Propre à cette émission (il est enregistré avec elle) et affiché dans le bandeau. ' +
      'Une nouvelle émission s\'appelle « Émission JJ/MM » ; vide : ce nom-là.'));
    const g = el('fieldset', 'pref-groupe');
    g.appendChild(el('legend', null, 'Éléments affichés'));
    ELEMENTS.forEach((e) => {
      const label = el('label', 'pref-case');
      const c = el('input');
      c.type = 'checkbox';
      c.name = 'element-' + e.cle;
      c.checked = !!b.elements[e.cle];
      label.append(c, document.createTextNode(' ' + e.libelle));
      g.appendChild(label);
    });
    p.appendChild(g);
    p.appendChild(el('p', 'pref-aide', 'Noms et nombre des candidats : bouton « Candidats et scores… » de la conduite.'));
    return p;
  }

  function panneauEcrans(b) {
    const P = Paroles;
    const p = el('div', 'pref-panneau');
    const modes = [['prompteur', 'Prompteur'], ['incrustation', 'Incrustation']];
    p.appendChild(ligne('Écran de sortie 1', choix('ecran1', modes, b.ecrans[0].mode)));
    p.appendChild(ligne('Écran de sortie 2', choix('ecran2', modes, b.ecrans[1].mode)));
    const lignes = [[1, '1 ligne'], [2, '2 lignes'], [3, '3 lignes']];
    p.appendChild(ligne('Lignes affichées, prompteur', choix('lignesPrompteur', lignes, b.nbLignes.prompteur)));
    p.appendChild(ligne('Lignes affichées, incrustation', choix('lignesIncrustation', lignes, b.nbLignes.incrustation)));
    p.appendChild(ligne('Taille du texte', choix('tailleMode', [['auto', 'Automatique'], ['fixe', 'Fixe']], b.taille.mode)));
    p.appendChild(ligne('Taille fixe (en % de la taille normale)', nombre('taillePourcent', b.taille.pourcent, 50, 150, 5),
      '50 à 150 %. Une ligne trop longue est toujours réduite pour tenir ; un mot n\'est jamais coupé.'));
    p.appendChild(ligne('Fond de l\'incrustation', choix('codeFond', P.preferences.FONDS_INCRUSTATION.map((f) => [f.code, f.libelle]), b.codeFond)));
    p.appendChild(ligne('Fond du bandeau d\'incrustation', couleur('fondBandeau', b.fondBandeau), 'Couleur opaque ; le fond bleu de l\'incrustation propose un gris anthracite.'));
    const g = el('fieldset', 'pref-groupe');
    g.appendChild(el('legend', null, 'Couleurs du jeu'));
    COULEURS.forEach((c) => g.appendChild(ligne(c.libelle, couleur('couleur-' + c.cle, b.couleurs[c.cle]))));
    p.appendChild(g);
    p.appendChild(ligne('Durée du fondu du titre (s)', nombre('fonduTitre', b.fonduTitre, 0, 2, 0.1), '0 à 2 s.'));
    p.appendChild(ligne('Durée du défilement des lignes (s)', nombre('defilement', b.defilement, 0, 1, 0.05), '0 à 1 s ; 0 = affichage sec.'));
    return p;
  }

  /*
   * Onglet « Habillage » (lot 8, 0.8.2) : bandeau des paroles, cadres des
   * scores et cartouches des noms de l'incrustation. À gauche, l'aperçu de
   * l'incrustation (on y clique un élément pour le choisir, on le fait
   * glisser, les flèches du clavier le déplacent), avec la grille et le
   * carton de référence ; à droite, les réglages de l'élément choisi.
   * Pas de vidéo, pour garder la fluidité sur le PC de diffusion.
   */
  const ELEMENTS_HAB = [['bandeau', 'Bandeau des paroles'], ['scores', 'Scores'], ['noms', 'Noms des candidats'],
    ['themes', 'Thèmes'], ['chansons', 'Chansons'], ['encart', 'Encart points et mots']];
  const NOMS_ELEMENTS = {
    bandeau: 'bandeau des paroles', scores: 'scores', noms: 'noms des candidats', themes: 'thèmes', chansons: 'chansons',
    encart: 'encart des points et des mots'
  };
  /* Ce qu'on peut déplacer, élément par élément (« deux » : toutes les places ensemble). */
  const CIBLES_HAB = {
    scores: [['0', 'Candidat 1'], ['1', 'Candidat 2'], ['deux', 'Les deux']],
    noms: [['0', 'Candidat 1'], ['1', 'Candidat 2'], ['deux', 'Les deux']],
    themes: [['0', 'Thème 1'], ['1', 'Thème 2'], ['2', 'Thème 3'], ['3', 'Thème 4'], ['4', 'Thème choisi'], ['deux', 'Tous']],
    chansons: [['0', 'Chanson 1'], ['1', 'Chanson 2'], ['deux', 'Les deux']],
    encart: [['0', 'Encart']]
  };
  const AIDES_HAB = {
    scores: 'Cadres des scores : le chiffre, centré. Même aspect et même taille pour les deux candidats ; chacun a sa position.',
    noms: 'Cartouches des noms des candidats, centrés. Même aspect et même taille pour les deux candidats ; chacun a sa position.',
    themes: 'Cartouches des 4 thèmes de la manche. « Thème choisi » : la place où monte le thème validé. Un thème déjà joué est grisé. Même aspect pour tous.',
    chansons: 'Cartouches des 2 chansons du thème validé : titre, puis artiste et année en plus petit. Même aspect pour les deux.',
    encart: 'Encart demandé par la production : les points en jeu, et dessous, en plus petit, le nombre de mots manquants de la chanson chargée.'
  };

  /** Exemple d'encart pour l'aperçu et l'essai en direct. */
  const ENCART_APERCU = { points: 40, mots: 6 };

  /** Exemple de choix du thème pour l'aperçu (éléments « Thèmes » et « Chansons »). */
  function choixApercu() {
    const s = session;
    if (s.element !== 'themes' && s.element !== 'chansons') return null;
    const valide = s.element === 'chansons' || s.cible === Paroles.habillage.PLACE_THEME_CHOISI;
    return {
      etape: valide ? 'valide' : 'themes',
      themes: ['Années 80', 'Dessins animés', 'Variété française', 'Musiques de film'],
      joues: [],
      designe: valide ? 0 : null,
      chansons: valide ? [{ titre: 'Titre de la première chanson', artiste: 'Artiste', annee: '1985' },
        { titre: 'Titre de la seconde chanson', artiste: 'Artiste', annee: '1989' }] : [],
      chanson: null,
      apercu: true
    };
  }

  function bouton(texte, attributs) {
    const b = el('button', null, texte);
    b.type = 'button';
    Object.keys(attributs || {}).forEach((k) => { b.dataset[k] = attributs[k]; });
    return b;
  }

  function caseACocher(nom, libelle, coche) {
    const label = el('label', 'pref-case');
    const c = el('input');
    c.type = 'checkbox';
    c.name = nom;
    c.checked = !!coche;
    label.append(c, document.createTextNode(' ' + libelle));
    return label;
  }

  /** Libellé d'une place : « Candidat 1 », « Thème choisi », « Chanson 2 »… */
  function libelleCible(element, i) {
    const t = (CIBLES_HAB[element] || []).find(([v]) => v === String(i));
    return t ? t[1] : '';
  }

  /** Ce qu'on déplace : l'élément choisi, et pour les autres éléments, une place ou toutes. */
  function cibleCourante() {
    const s = session;
    if (s.element === 'bandeau') return { element: 'bandeau' };
    return { element: s.element, candidat: s.cible, ref: s.ref };
  }

  function panneauHabillage(b) {
    const H = Paroles.habillage;
    const h = b.habillage;
    const p = el('div', 'pref-panneau pref-habillage');

    // Colonne de gauche : aperçu et aides de placement (restent visibles quand on fait défiler les réglages).
    const gauche = el('div', 'hab-gauche');
    const apercu = el('div', 'apercu-cadre apercu-habillage');
    apercu.tabIndex = 0;
    apercu.title = 'Cliquez un élément pour le choisir, faites-le glisser. Flèches du clavier : 1 px ; avec Maj : un pas de grille.';
    apercu.appendChild(el('div', 'scene'));
    installerApercu(apercu);
    gauche.appendChild(apercu);
    const coordonnees = el('p', 'pref-aide hab-coordonnees');
    coordonnees.dataset.coordonnees = '';
    gauche.appendChild(coordonnees);

    const outils = el('div', 'hab-outils');
    const lGrille = el('div', 'hab-outils-ligne');
    lGrille.append(caseACocher('grille-visible', 'Grille', h.grille.visible),
      el('span', 'pref-aide', 'pas'), choix('grille-pas', H.PAS_GRILLE.map((v) => [v, v + ' px']), h.grille.pas),
      caseACocher('grille-aimanter', 'Aimanter à la grille', h.grille.aimanter));
    outils.appendChild(lGrille);
    const lRef = el('div', 'hab-outils-ligne');
    lRef.append(el('span', null, 'Carton de référence'), bouton('Choisir…', { action: 'choisirReference' }),
      bouton('Retirer', { action: 'retirerReference' }), el('span', 'pref-aide', 'opacité'),
      choix('reference-opacite', [[25, '25 %'], [50, '50 %'], [75, '75 %'], [100, '100 %']], h.reference.opacite));
    outils.appendChild(lRef);
    const etatRef = el('p', 'pref-aide');
    etatRef.dataset.referenceEtat = '';
    outils.appendChild(etatRef);
    outils.appendChild(caseACocher('essai-direct', 'Essai en direct sur l\'écran d\'incrustation (scores, noms et grille visibles)', session.essai));
    outils.appendChild(el('p', 'pref-aide',
      'Le carton de référence (image d\'un carton des étudiants) est montré sous l\'aperçu pour caler les éléments : il n\'est jamais diffusé. ' +
      'L\'essai en direct montre les réglages sur les écrans de sortie avant « Enregistrer » : à utiliser hors antenne ; il s\'arrête à la fermeture de cette fenêtre.'));
    gauche.appendChild(outils);
    p.appendChild(gauche);

    // Colonne de droite : réglages de l'élément choisi.
    const droite = el('div', 'hab-droite');
    p.appendChild(droite);
    remplirDroite(droite, b);

    // Champ de fichier caché, commun aux images des éléments et au carton de référence.
    const champ = el('input');
    champ.type = 'file';
    champ.accept = H.LIMITES.types.join(',');
    champ.hidden = true;
    champ.id = 'habillage-fichier';
    champ.addEventListener('change', () => {
      if (champ.files.length) choisirImage(champ.files[0]);
      champ.value = '';
    });
    p.appendChild(champ);

    // Champ de fichier caché des polices (0.8.3).
    const champPolice = el('input');
    champPolice.type = 'file';
    champPolice.accept = '.ttf,.otf,.woff,.woff2';
    champPolice.hidden = true;
    champPolice.id = 'police-fichier';
    champPolice.addEventListener('change', () => {
      if (champPolice.files.length) choisirPolice(champPolice.files[0]);
      champPolice.value = '';
    });
    p.appendChild(champPolice);
    return p;
  }

  /** Valeur du choix « Police » pour la police d'un élément. */
  function valeurPolice(police) {
    if (police.type === 'importee') return 'importee:' + police.empreinte;
    return police.type === 'pc' ? 'pc' : 'application';
  }

  /** Réglages de police de l'élément choisi (0.8.3), en tête du groupe « Texte ». */
  function reglagesPolice(groupe, b, e) {
    const s = session;
    const options = [['application', 'Atkinson Hyperlegible (police de Paroles)']];
    b.habillage.polices.forEach((p) => options.push(['importee:' + p.empreinte, p.nom + ' (importée)']));
    options.push(['pc', 'Police installée sur ce PC…']);
    groupe.appendChild(ligne('Police', choix('hab-police', options, valeurPolice(e.police))));
    if (e.police.type === 'pc') {
      const saisie = el('input');
      saisie.type = 'text';
      saisie.name = 'hab-policePc';
      saisie.value = e.police.nom;
      saisie.autocomplete = 'off';
      saisie.spellcheck = false;
      saisie.setAttribute('list', 'polices-pc');
      const liste = el('datalist');
      liste.id = 'polices-pc';
      (s.policesPc && s.policesPc.length ? s.policesPc : Paroles.polices.SUGGESTIONS).forEach((nom) => liste.appendChild(new Option(nom)));
      groupe.appendChild(ligne('Nom de la police installée', saisie,
        'Tapez son nom comme dans Word (ex. Arial Black). Elle ne s\'affiche que sur les PC où elle est installée : sur un autre PC, préférez une police importée.'));
      groupe.appendChild(liste);
      if (Paroles.polices.listeDisponible()) {
        const lister = el('div', 'groupe');
        lister.appendChild(bouton('Lister les polices de ce PC', { action: 'listerPolices' }));
        groupe.appendChild(lister);
      }
    }
    const etat = el('p', 'pref-image-etat');
    etat.dataset.policeEtat = '';
    groupe.appendChild(etat);
    const cases = el('div', 'groupe');
    cases.append(caseACocher('hab-gras', 'Gras', e.gras), caseACocher('hab-italique', 'Italique', e.italique));
    groupe.appendChild(cases);
    const boutons = el('div', 'groupe');
    boutons.append(bouton('Importer une police…', { action: 'importerPolice' }), bouton('Retirer cette police', { action: 'retirerPolice' }),
      bouton('Même police pour tous les éléments', { action: 'policePartout' }));
    groupe.appendChild(boutons);
    groupe.appendChild(el('p', 'pref-aide',
      'Police importée : fichier TTF, OTF, WOFF ou WOFF2, 2 Mo au plus, 8 polices au plus. Elle est gardée avec les préférences et dans le fichier d\'émission, ' +
      'et envoyée aux écrans de sortie : elle s\'affiche partout. Un fichier par graisse (Regular, Bold…) : avec un fichier « Bold », décochez « Gras ». ' +
      'Vérifiez que la licence de la police permet cet usage.'));
  }

  /** Réglages de l'élément choisi (colonne de droite de l'onglet « Habillage »). */
  function remplirDroite(droite, b) {
    const s = session;
    const H = Paroles.habillage;
    const bandeau = s.element === 'bandeau';
    const e = b.habillage[s.element];
    droite.textContent = '';

    const choixElement = el('div', 'hab-elements');
    choixElement.setAttribute('role', 'tablist');
    ELEMENTS_HAB.forEach(([cle, libelle]) => {
      const bt = bouton(libelle, { element: cle });
      bt.setAttribute('role', 'tab');
      bt.classList.toggle('actif', cle === s.element);
      bt.setAttribute('aria-selected', cle === s.element ? 'true' : 'false');
      choixElement.appendChild(bt);
    });
    droite.appendChild(choixElement);
    droite.appendChild(el('p', 'pref-aide', bandeau
      ? 'Bandeau des paroles, du titre et des 2 versions du joker. Le prompteur ne change pas.'
      : AIDES_HAB[s.element]));

    const gStyle = el('fieldset', 'pref-groupe');
    gStyle.appendChild(el('legend', null, 'Style'));
    gStyle.appendChild(ligne('Style', choix('hab-style', [['aucun', 'Aucun : texte seul'], ['couleur', 'Couleur de fond et contour'],
      ['image', 'Image avec transparence']], e.style)));
    gStyle.appendChild(bandeau
      ? ligne('Couleur de fond', couleur('fondBandeau', b.fondBandeau),
        'La même que dans l\'onglet « Écrans de sortie ». Sur un fond vert ou bleu détouré, gardez un fond : sans fond, les mots verts seraient découpés.')
      : ligne('Couleur de fond', couleur('hab-couleurFond', e.couleurFond)));
    const etat = el('p', 'pref-image-etat');
    etat.dataset.imageEtat = '';
    gStyle.appendChild(etat);
    const boutons = el('div', 'groupe');
    boutons.append(bouton('Choisir une image…', { action: 'choisirImage' }), bouton('Cadre d\'essai', { action: 'cadreEssai' }),
      bouton('Retirer l\'image', { action: 'retirerImage' }));
    gStyle.appendChild(boutons);
    gStyle.appendChild(el('p', 'pref-aide',
      'PNG avec transparence (ou WebP, JPEG), sans texte, 1,5 Mo et 1920 × 1080 px au plus. Pas de vidéo, pour garder la fluidité sur un PC modeste.'));
    gStyle.appendChild(ligne('Ajustement de l\'image', choix('hab-ajustement', [['etirer', 'Étirer (remplit le cadre)'],
      ['ajuster', 'Ajuster (garde les proportions)'], ['bords', 'Bords préservés (coins intacts)']], e.ajustement),
    'Bords préservés : seuls les côtés et le centre s\'étirent, les coins arrondis ne se déforment pas.'));
    gStyle.appendChild(ligne('Taille des coins préservés (px de l\'image)', nombre('hab-coins', e.coins, 1, 400, 1)));
    droite.appendChild(gStyle);

    const gBord = el('fieldset', 'pref-groupe');
    gBord.appendChild(el('legend', null, 'Contour'));
    gBord.appendChild(ligne('Contour', choix('hab-bord', [['aucun', 'Aucun (déjà dans l\'image)'], ['filet', 'Filet de couleur'],
      ['halo', 'Halo'], ['filet-halo', 'Filet et halo']], e.bord)));
    gBord.appendChild(ligne('Couleur du filet', couleur('hab-couleurFilet', e.couleurFilet)));
    gBord.appendChild(ligne('Épaisseur du filet (px)', nombre('hab-epaisseurFilet', e.epaisseurFilet, 1, 12, 1), '1 à 12 px.'));
    gBord.appendChild(ligne('Couleur du halo', couleur('hab-couleurHalo', e.couleurHalo)));
    gBord.appendChild(ligne('Taille du halo (px)', nombre('hab-tailleHalo', e.tailleHalo, 2, 40, 1),
      '2 à 40 px. Un halo n\'est propre qu\'en source transparente (OBS, vMix, fill et key) : avec un fond vert ou magenta détouré, préférez le filet.'));
    gBord.appendChild(ligne('Arrondi des coins (px)', nombre('hab-rayon', e.rayon, 0, 80, 1), '0 à 80 px ; le même que celui de l\'image.'));
    droite.appendChild(gBord);

    const gTexte = el('fieldset', 'pref-groupe');
    gTexte.appendChild(el('legend', null, 'Texte'));
    reglagesPolice(gTexte, b, e);
    if (!bandeau) {
      gTexte.appendChild(ligne('Couleur du texte', couleur('hab-couleurTexte', e.couleurTexte)));
      gTexte.appendChild(ligne('Taille du texte (px)', nombre('hab-tailleTexte', e.tailleTexte, 12, 300, 1),
        '12 à 300 px ; un texte trop long est réduit pour tenir dans le cadre.'));
    } else {
      gTexte.appendChild(el('p', 'pref-aide', 'Taille du texte : onglet « Écrans de sortie ».'));
    }
    gTexte.appendChild(ligne('Marge du texte, à gauche et à droite (px)', nombre('hab-marge', e.marge, 0, bandeau ? 300 : 200, 1)));
    droite.appendChild(gTexte);

    const gPos = el('fieldset', 'pref-groupe');
    gPos.appendChild(el('legend', null, 'Position dans l\'image 1920 × 1080 (en pixels)'));
    if (!bandeau && CIBLES_HAB[s.element].length > 1) {
      const cibles = el('div', 'hab-cibles');
      cibles.appendChild(el('span', 'pref-libelle', 'Déplacer'));
      CIBLES_HAB[s.element].forEach(([v, libelle]) => {
        const bt = bouton(libelle, { cible: v });
        bt.classList.toggle('actif', String(s.cible) === v);
        bt.setAttribute('aria-pressed', String(s.cible) === v ? 'true' : 'false');
        cibles.appendChild(bt);
      });
      gPos.appendChild(cibles);
    }
    const pos = H.positionDe(b.habillage, cibleCourante());
    gPos.appendChild(ligne('X (bord gauche)', nombre('hab-x', pos.x, 0, 1920, 1)));
    gPos.appendChild(ligne('Y (bord haut)', nombre('hab-y', pos.y, 0, 1080, 1), bandeau
      ? 'Haut du bandeau pour 1 ligne : il grandit vers le haut pendant le jeu.'
      : (s.cible === 'deux' ? 'Position de « ' + libelleCible(s.element, s.ref) + ' » ; les autres suivent du même déplacement.' : '')));
    const pave = el('div', 'hab-pave');
    [['←', '-1,0', 'Vers la gauche'], ['↑', '0,-1', 'Vers le haut'], ['↓', '0,1', 'Vers le bas'], ['→', '1,0', 'Vers la droite']].forEach(([t, d, titre]) => {
      const bt = bouton(t, { deplacer: d });
      bt.title = titre + ' : 1 px (Maj+clic : un pas de grille)';
      pave.appendChild(bt);
    });
    // Une ligne sans <label> : un clic sur le libellé ne doit pas actionner une flèche.
    const lignePave = el('div', 'pref-ligne');
    lignePave.append(el('span', 'pref-libelle', 'Déplacer pas à pas'), pave,
      el('span', 'pref-aide', 'Ou faites glisser l\'élément dans l\'aperçu, ou utilisez les flèches du clavier dans l\'aperçu.'));
    gPos.appendChild(lignePave);
    gPos.appendChild(ligne('Largeur', nombre('hab-largeur', e.largeur, bandeau ? 120 : 40, 1920, 1)));
    gPos.appendChild(ligne(bandeau ? 'Hauteur pour 1 ligne' : 'Hauteur', nombre('hab-hauteur', e.hauteur, bandeau ? 60 : 30, bandeau ? 400 : 1080, 1)));
    droite.appendChild(gPos);
  }

  function redessinerDroite() {
    const s = session;
    const droite = s && s.voile.querySelector('.hab-droite');
    if (!droite) return;
    remplirDroite(droite, s.brouillon);
    majHabillage();
  }

  /** Candidats montrés dans l'aperçu : ceux de l'émission, toujours au moins deux. */
  function candidatsApercu() {
    const liste = Paroles.emission.scoresAEcran(session.app.emission).map((c) => ({ nom: c.nom, points: c.points }));
    while (liste.length < 2) liste.push({ nom: 'Candidat ' + (liste.length + 1), points: 0 });
    return liste;
  }

  /** Grise les réglages inutiles, met à jour les positions et redessine l'aperçu de l'onglet « Habillage ». */
  function majHabillage() {
    const s = session;
    const corps = s && s.voile.querySelector('.pref-habillage');
    if (!corps) return;
    const P = Paroles;
    const H = P.habillage;
    const h = s.brouillon.habillage;
    const e = h[s.element];
    const champ = (n) => corps.querySelector('[name="' + n + '"]');
    const image = e.style === 'image';
    champ('hab-ajustement').disabled = !image;
    champ('hab-coins').disabled = !image || e.ajustement !== 'bords';
    const fond = champ('hab-couleurFond') || champ('fondBandeau');
    fond.disabled = e.style !== 'couleur';
    const filet = e.style !== 'aucun' && (e.bord === 'filet' || e.bord === 'filet-halo');
    const halo = e.style !== 'aucun' && (e.bord === 'halo' || e.bord === 'filet-halo');
    champ('hab-bord').disabled = e.style === 'aucun';
    champ('hab-rayon').disabled = e.style === 'aucun';
    champ('hab-couleurFilet').disabled = !filet;
    champ('hab-epaisseurFilet').disabled = !filet;
    champ('hab-couleurHalo').disabled = !halo;
    champ('hab-tailleHalo').disabled = !halo;
    const etat = corps.querySelector('[data-image-etat]');
    etat.textContent = e.image
      ? 'Image : ' + e.image.nom + ' (' + e.image.largeur + ' × ' + e.image.hauteur + ' px, ' + H.tailleLisible(e.image.octets) + ')' +
        (image ? '' : ' : pas utilisée avec ce style')
      : (image ? 'Aucune image choisie : choisissez une image.' : 'Aucune image.');
    corps.querySelector('[data-action="retirerImage"]').disabled = !e.image;
    // Police (0.8.3) : importée, installée (trouvée ou non sur ce PC) ou celle de Paroles.
    const etatPolice = corps.querySelector('[data-police-etat]');
    const police = e.police;
    if (police.type === 'importee') {
      const p = h.polices.find((q) => q.empreinte === police.empreinte);
      etatPolice.textContent = 'Police importée : ' + police.nom + (p ? ' (' + p.format.toUpperCase() + ', ' + H.tailleLisible(p.octets) + ')' : '') +
        (P.images.obtenir(police.empreinte) ? '' : ' : fichier absent, importez-la à nouveau');
    } else if (police.type === 'pc') {
      etatPolice.textContent = P.polices.installee(police.nom)
        ? 'Police « ' + police.nom + ' » trouvée sur ce PC.'
        : 'Police « ' + police.nom + ' » introuvable sur ce PC : le texte s\'affiche avec la police de Paroles.';
    } else {
      etatPolice.textContent = 'Police livrée avec Paroles, la plus lisible.';
    }
    corps.querySelector('[data-action="retirerPolice"]').disabled = police.type !== 'importee';
    const ref = h.reference;
    corps.querySelector('[data-reference-etat]').textContent = ref.image
      ? 'Carton : ' + ref.image.nom + ' (' + ref.image.largeur + ' × ' + ref.image.hauteur + ' px)'
      : 'Aucun carton de référence.';
    corps.querySelector('[data-action="retirerReference"]').disabled = !ref.image;
    champ('grille-pas').disabled = !h.grille.visible;
    champ('grille-aimanter').disabled = !h.grille.visible;
    champ('reference-opacite').disabled = !ref.image;

    // Positions : les champs X et Y suivent les déplacements (sauf celui qu'on est en train de taper).
    const pos = H.positionDe(h, cibleCourante());
    [['hab-x', pos.x], ['hab-y', pos.y], ['hab-largeur', e.largeur], ['hab-hauteur', e.hauteur]].forEach(([n, v]) => {
      const c = champ(n);
      if (c && document.activeElement !== c && c.value !== String(v)) c.value = String(v);
    });
    const nom = { bandeau: 'Bandeau des paroles', scores: 'Score', noms: 'Nom', themes: 'Thèmes', chansons: 'Chansons', encart: 'Encart' }[s.element];
    const candidats = s.element === 'scores' || s.element === 'noms';
    const qui = s.element === 'bandeau' || s.element === 'encart' ? ''
      : candidats ? (s.cible === 'deux' ? ' (les deux candidats)' : ' du candidat ' + (s.cible + 1))
        : (s.cible === 'deux' ? ' (toutes les places, ensemble)' : ', ' + libelleCible(s.element, s.cible).toLowerCase());
    corps.querySelector('[data-coordonnees]').textContent = nom + qui + ' : X ' + pos.x + ', Y ' + pos.y +
      ', ' + e.largeur + ' × ' + e.hauteur + ' px';

    // Aperçu : une ligne d'exemple, les scores et les noms toujours visibles.
    const b = P.preferences.normaliser(s.brouillon);
    const scene = corps.querySelector('.apercu-habillage .scene');
    const exemple = 'Exemple de ligne de paroles à l\'écran'.split(' ').map((t) => ({ texte: t, masque: false }));
    P.renduSortie.dessiner(scene, {
      affichage: { noir: false, type: 'paroles', lignes: [{ index: 0, role: 'courante', masquer: false, mots: exemple }] },
      surimpression: { candidats: candidatsApercu(), scores: true, noms: true, essai: true, choix: choixApercu(), encart: ENCART_APERCU },
      aides: {
        grille: h.grille.visible ? h.grille.pas : 0,
        reference: ref.image ? P.renduSortie.urlImage(ref.image.empreinte) : null,
        opacite: ref.opacite
      },
      preferences: {
        ecrans: [{ mode: 'incrustation' }], nbLignes: { incrustation: 1 }, fondIncrustation: b.fondIncrustation,
        fondBandeau: b.fondBandeau, fonduTitre: 0, defilement: 0, couleurs: b.couleurs, taille: b.taille, habillage: b.habillage
      }
    }, 1);
    const cadre = scene.parentElement;
    P.renduSortie.mettreALEchelle(scene, cadre.clientWidth, cadre.clientHeight);
    // L'élément choisi est entouré dans l'aperçu.
    scene.querySelectorAll('.hab-selection').forEach((x) => x.classList.remove('hab-selection'));
    scene.querySelectorAll('[data-hab="' + s.element + '"]').forEach((x) => {
      const place = x.dataset.place !== undefined ? Number(x.dataset.place) : Number(x.dataset.candidat) - 1;
      if (s.element === 'bandeau' || s.cible === 'deux' || place === s.cible) x.classList.add('hab-selection');
    });

    // Essai en direct : les écrans de sortie montrent les réglages en cours.
    if (s.essai) {
      b.choix = choixApercu(); // exemple de choix du thème, seulement pour « Thèmes » et « Chansons »
      b.encart = ENCART_APERCU; // exemple d'encart (0.8.5)
      s.app.essai = b;
      P.sorties.diffuser(s.app);
    }
  }

  /** Une seule mise à jour par image affichée pendant un glisser (fluidité). */
  function planifierMaj() {
    const s = session;
    if (!s || s.majPrevue) return;
    s.majPrevue = true;
    requestAnimationFrame(() => {
      if (!session) return;
      session.majPrevue = false;
      majHabillage();
    });
  }

  /**
   * Aperçu de l'onglet « Habillage » : un clic choisit un élément (et le
   * candidat), un glisser le déplace (aimanté à la grille si elle est
   * visible et aimantée) ; les flèches du clavier le déplacent de 1 px,
   * avec Maj d'un pas de grille.
   */
  function installerApercu(apercu) {
    const H = Paroles.habillage;
    apercu.addEventListener('pointerdown', (e) => {
      const s = session;
      const cible = s && e.target.closest('[data-hab]');
      if (!cible || !apercu.contains(cible) || e.button !== 0) return;
      e.preventDefault();
      apercu.focus();
      const element = cible.dataset.hab;
      // Place cliquée : candidat (scores, noms) ou place du choix du thème (le thème choisi est à la place 4).
      const i = cible.dataset.place !== undefined ? Number(cible.dataset.place) : Number(cible.dataset.candidat || 1) - 1;
      const change = s.element !== element || (element !== 'bandeau' && s.cible !== 'deux' && s.cible !== i);
      s.element = element;
      if (element !== 'bandeau') {
        s.ref = i;
        if (s.cible !== 'deux') s.cible = i;
      }
      if (change) redessinerDroite();
      const scene = apercu.querySelector('.scene');
      const echelle = scene.getBoundingClientRect().width / 1920 || 1;
      const depart = H.positionDe(s.brouillon.habillage, cibleCourante());
      const x0 = e.clientX;
      const y0 = e.clientY;
      try { apercu.setPointerCapture(e.pointerId); } catch (err) { /* pointeur déjà relâché */ }
      const bouger = (ev) => {
        if (!session) return;
        const h = session.brouillon.habillage;
        let x = depart.x + (ev.clientX - x0) / echelle;
        let y = depart.y + (ev.clientY - y0) / echelle;
        if (h.grille.visible && h.grille.aimanter) {
          x = H.aimanter(x, h.grille.pas);
          y = H.aimanter(y, h.grille.pas);
        }
        H.placer(h, cibleCourante(), Math.round(x), Math.round(y));
        session.modifie = true;
        planifierMaj();
      };
      const lacher = () => {
        apercu.removeEventListener('pointermove', bouger);
        apercu.removeEventListener('pointerup', lacher);
        apercu.removeEventListener('pointercancel', lacher);
      };
      apercu.addEventListener('pointermove', bouger);
      apercu.addEventListener('pointerup', lacher);
      apercu.addEventListener('pointercancel', lacher);
      planifierMaj();
    });
    apercu.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d || !session) return;
      e.preventDefault();
      e.stopPropagation(); // les flèches ne pilotent pas le jeu ici
      deplacerCible(d[0], d[1], e.shiftKey);
    });
  }

  /** Déplace l'élément choisi de (dx, dy) : 1 px, ou un pas de grille avec Maj. */
  function deplacerCible(dx, dy, grand) {
    const s = session;
    const h = s.brouillon.habillage;
    const pas = grand ? h.grille.pas : 1;
    Paroles.habillage.deplacer(h, cibleCourante(), dx * pas, dy * pas);
    s.modifie = true;
    planifierMaj();
  }

  /** Une image choisie par l'opérateur : vérifiée, gardée, posée dans le brouillon (élément ou carton de référence). */
  async function choisirImage(fichier) {
    const P = Paroles;
    const pour = session ? session.fichierPour : 'element';
    if (session) session.fichierPour = 'element';
    const lu = await P.images.lireFichier(fichier);
    if (!session) return;
    if (!lu.ok) {
      P.dialogues.notifier(lu.message, 'erreur');
      return;
    }
    await P.images.ajouter(lu.donnees);
    if (pour === 'reference') {
      session.brouillon.habillage.reference.image = lu.image;
      session.modifie = true;
      majHabillage();
    } else {
      poserImage(lu.image);
    }
  }

  /** Une police choisie par l'opérateur : vérifiée, ajoutée aux polices importées, choisie pour l'élément en cours. */
  async function choisirPolice(fichier) {
    const P = Paroles;
    if (!session) return;
    const lu = await P.polices.lireFichier(fichier, session.brouillon.habillage.polices.length);
    if (!session) return;
    if (!lu.ok) {
      P.dialogues.notifier(lu.message, 'erreur');
      return;
    }
    const b = session.brouillon;
    if (!b.habillage.polices.some((p) => p.empreinte === lu.police.empreinte)) {
      await P.images.ajouter(lu.donnees);
      b.habillage.polices.push(lu.police);
    }
    b.habillage[session.element].police = { type: 'importee', empreinte: lu.police.empreinte };
    b.habillage = P.habillage.normaliser(b.habillage);
    session.modifie = true;
    redessinerDroite();
    P.dialogues.notifier('Police « ' + lu.police.nom + ' » importée et choisie pour : ' + NOMS_ELEMENTS[session.element] + '.');
  }

  /** Pose (ou retire) l'image de l'élément choisi ; avec une image, le style passe à « Image ». */
  function poserImage(image, reglages) {
    const s = session;
    if (!s) return;
    const e = s.brouillon.habillage[s.element];
    Object.assign(e, reglages || {}, { image, style: image ? 'image' : (e.style === 'image' ? 'couleur' : e.style) });
    s.modifie = true;
    redessinerDroite();
  }

  function panneauJeu(b) {
    const p = el('div', 'pref-panneau');
    p.appendChild(ligne('Jokers « 2 mots » par candidat', nombre('jokers2', b.jokers.deuxMots, 0, 5, 1), '0 à 5, pour toute l\'émission.'));
    p.appendChild(ligne('Jokers « 2 propositions » par candidat', nombre('jokers3', b.jokers.troisPropositions, 0, 5, 1), '0 à 5, pour toute l\'émission.'));
    p.appendChild(ligne('Choix proposé à « Rejouer la chanson »', choix('rejouerJokers', [['rendre', 'Rendre les jokers'], ['garder', 'Garder les jokers consommés']], b.rejouerJokers)));
    p.appendChild(ligne('Accents à la comparaison', choix('accents', [['tolerant', 'Tolérant (ete = été)'], ['strict', 'Strict']], b.accents)));
    const reinit = el('button', null, 'Réinitialiser les jokers…');
    reinit.type = 'button';
    reinit.dataset.action = 'reinitialiserJokers';
    p.appendChild(ligne('Jokers des candidats', reinit, 'Chaque candidat retrouve ses jokers de départ (scores gardés). Agit tout de suite.'));
    return p;
  }

  function panneauRaccourcis(b) {
    const T = Paroles.tableRaccourcis;
    const p = el('div', 'pref-panneau pref-raccourcis');
    p.appendChild(el('p', 'pref-aide',
      'Cliquez sur « Changer » ou « Ajouter », puis appuyez sur la touche voulue (Ctrl, Maj, Alt acceptés). ' +
      'Les touches F13 à F24, absentes des claviers, conviennent bien à un Stream Deck. ' +
      'N\'essayez pas Ctrl+W ni Alt+F4 : le navigateur ou Windows les exécutent directement.'));
    const table = b.raccourcis || T.creer();
    // « Rétablir les touches par défaut » en haut de la liste (retour d'essai 0.6.2),
    // puis la ligne réservée aux messages (touche attendue, déjà prise, refusée).
    const outils = el('div', 'outils-raccourcis');
    const defaut = el('button', null, 'Rétablir les touches par défaut');
    defaut.type = 'button';
    defaut.dataset.action = 'raccourcisParDefaut';
    outils.appendChild(defaut);
    p.appendChild(outils);
    // Message de saisie de touche, au-dessus de la liste pour rester visible.
    const message = el('div', 'message-raccourci');
    message.id = 'message-raccourci';
    message.setAttribute('aria-live', 'polite');
    p.appendChild(message);
    const liste = el('div', 'liste-raccourcis');
    T.ACTIONS.forEach((a) => {
      const rangee = el('div', 'rangee-raccourci');
      rangee.dataset.action = a.action;
      rangee.appendChild(el('span', 'raccourci-libelle', a.libelle));
      const touches = el('span', 'raccourci-touches');
      (table[a.action] || []).forEach((t) => {
        const puce = el('span', 'puce-touche');
        puce.appendChild(el('kbd', null, t));
        const retirer = el('button', 'retirer-touche', '×');
        retirer.type = 'button';
        retirer.title = 'Retirer ' + t;
        retirer.dataset.touche = t;
        puce.appendChild(retirer);
        touches.appendChild(puce);
      });
      if (!(table[a.action] || []).length) touches.appendChild(el('span', 'discret', 'aucune touche'));
      rangee.appendChild(touches);
      const changer = el('button', null, 'Changer');
      changer.type = 'button';
      changer.dataset.capture = 'remplacer';
      const ajouter = el('button', null, 'Ajouter');
      ajouter.type = 'button';
      ajouter.dataset.capture = 'ajouter';
      rangee.append(changer, ajouter);
      liste.appendChild(rangee);
    });
    p.appendChild(liste);
    return p;
  }

  /* ----- Fenêtre ----- */

  function dessiner() {
    const s = session;
    const b = s.brouillon;
    const corps = s.voile.querySelector('.prefs-corps');
    corps.textContent = '';
    const fabriques = { emission: panneauEmission, ecrans: panneauEcrans, habillage: panneauHabillage, jeu: panneauJeu, raccourcis: panneauRaccourcis };
    corps.appendChild(fabriques[s.onglet](b));
    s.voile.querySelectorAll('.prefs-onglets button').forEach((bouton) => {
      const actif = bouton.dataset.onglet === s.onglet;
      bouton.classList.toggle('actif', actif);
      bouton.setAttribute('aria-selected', actif ? 'true' : 'false');
    });
    const champTaille = corps.querySelector('[name="taillePourcent"]');
    if (champTaille) champTaille.disabled = b.taille.mode !== 'fixe';
    majHabillage();
    afficherCapture();
  }

  /** Lit un champ modifié dans le brouillon. */
  function lireChamp(champ) {
    const b = session.brouillon;
    const v = champ.type === 'checkbox' ? champ.checked : champ.value;
    const n = champ.name;
    if (n === 'nomEmission') b.nomEmission = v;
    else if (n.indexOf('element-') === 0) b.elements[n.slice(8)] = v;
    else if (n === 'ecran1') b.ecrans[0].mode = v;
    else if (n === 'ecran2') b.ecrans[1].mode = v;
    else if (n === 'lignesPrompteur') b.nbLignes.prompteur = Number(v);
    else if (n === 'lignesIncrustation') b.nbLignes.incrustation = Number(v);
    else if (n === 'tailleMode') b.taille.mode = v;
    else if (n === 'taillePourcent') b.taille.pourcent = Number(v);
    else if (n === 'codeFond') Paroles.preferences.choisirFond(b, v); // le bandeau suit le fond choisi
    else if (n === 'fondBandeau') b.fondBandeau = v;
    else if (n.indexOf('couleur-') === 0) b.couleurs[n.slice(8)] = v;
    else if (n === 'fonduTitre') b.fonduTitre = Number(v);
    else if (n === 'defilement') b.defilement = Number(v);
    else if (n === 'jokers2') b.jokers.deuxMots = Number(v);
    else if (n === 'jokers3') b.jokers.troisPropositions = Number(v);
    else if (n === 'rejouerJokers') b.rejouerJokers = v;
    else if (n === 'accents') b.accents = v;
    else if (n === 'hab-x' || n === 'hab-y') {
      const H = Paroles.habillage;
      const pos = H.positionDe(b.habillage, cibleCourante());
      if (champ.value === '') return; // on attend la suite de la frappe
      H.placer(b.habillage, cibleCourante(), n === 'hab-x' ? Number(v) : pos.x, n === 'hab-y' ? Number(v) : pos.y);
    } else if (n === 'hab-police') {
      const e = b.habillage[session.element];
      if (v === 'pc') e.police = { type: 'pc', nom: e.police.type === 'pc' ? e.police.nom : 'Arial' };
      else if (v.indexOf('importee:') === 0) e.police = { type: 'importee', empreinte: v.slice(9) };
      else e.police = { type: 'application' };
      b.habillage = Paroles.habillage.normaliser(b.habillage);
      session.modifie = true;
      redessinerDroite();
      return;
    } else if (n === 'hab-policePc') {
      if (v.trim() === '') return; // on attend la suite de la frappe
      b.habillage[session.element].police = { type: 'pc', nom: v };
      b.habillage = Paroles.habillage.normaliser(b.habillage);
    } else if (n.indexOf('hab-') === 0) {
      if (champ.type === 'number' && champ.value === '') return;
      b.habillage[session.element][n.slice(4)] = champ.type === 'number' ? Number(v) : v;
      b.habillage = Paroles.habillage.normaliser(b.habillage); // bornes, éléments gardés dans l'image
    } else if (n === 'grille-visible' || n === 'grille-aimanter') b.habillage.grille[n === 'grille-visible' ? 'visible' : 'aimanter'] = v;
    else if (n === 'grille-pas') b.habillage.grille.pas = Number(v);
    else if (n === 'reference-opacite') b.habillage.reference.opacite = Number(v);
    else if (n === 'essai-direct') {
      // Essai en direct : pas une préférence, il s'arrête à la fermeture de la fenêtre.
      session.essai = v;
      if (!v) arreterEssai();
      majHabillage();
      return;
    } else return;
    session.modifie = true;
    if (n.indexOf('hab-') === 0 || n.indexOf('grille-') === 0 || n.indexOf('reference-') === 0 || n === 'fondBandeau') majHabillage();
    // Le fond du bandeau suit le fond de l'incrustation : on redessine pour le montrer.
    if (n === 'codeFond' || n === 'tailleMode') dessiner();
  }

  /** Fin de l'essai en direct : les écrans de sortie reprennent les préférences enregistrées. */
  function arreterEssai() {
    const app = session && session.app;
    if (!app || !app.essai) return;
    app.essai = null;
    Paroles.sorties.diffuser(app);
  }

  /* ----- Raccourcis : capture d'une touche ----- */

  function afficherCapture() {
    const s = session;
    const message = s.voile.querySelector('#message-raccourci');
    s.voile.querySelectorAll('.rangee-raccourci').forEach((r) => r.classList.toggle('en-capture', !!s.capture && r.dataset.action === s.capture.action));
    if (!message) return;
    message.textContent = '';
    message.className = 'message-raccourci';
    if (!s.capture) return;
    const T = Paroles.tableRaccourcis;
    if (s.capture.conflit) {
      message.classList.add('conflit');
      message.appendChild(el('span', null, s.capture.touche + ' sert déjà à « ' + T.libelle(s.capture.conflit) + ' ». '));
      const remplacer = el('button', 'principal', 'Remplacer');
      remplacer.type = 'button';
      remplacer.dataset.action = 'remplacerConflit';
      const annuler = el('button', null, 'Annuler');
      annuler.type = 'button';
      annuler.dataset.action = 'annulerCapture';
      message.append(remplacer, annuler);
    } else if (s.capture.erreur) {
      message.classList.add('erreur');
      message.textContent = s.capture.erreur + ' Appuyez sur une autre touche, ou Échap pour annuler.';
    } else {
      message.classList.add('attente');
      message.textContent = '« ' + T.libelle(s.capture.action) + ' » : appuyez sur la nouvelle touche (Échap pour annuler).';
    }
  }

  /** Une touche frappée pendant la capture. */
  function toucheCapturee(nom) {
    const s = session;
    const T = Paroles.tableRaccourcis;
    const r = T.attribuer(s.brouillon.raccourcis || T.creer(), s.capture.action, nom, { remplacer: s.capture.remplacer });
    if (r.ok) {
      s.brouillon.raccourcis = r.table;
      s.capture = null;
      s.modifie = true;
      dessiner();
    } else if (r.conflit) {
      s.capture = Object.assign({}, s.capture, { conflit: r.conflit, touche: nom, erreur: null });
      afficherCapture();
    } else {
      s.capture = Object.assign({}, s.capture, { erreur: r.raison, conflit: null });
      afficherCapture();
    }
  }

  /* ----- Ouverture, enregistrement, fermeture ----- */

  const GABARIT =
    '<div class="boite boite-preferences" role="dialog" aria-modal="true" aria-labelledby="prefs-titre">' +
    '  <div class="editeur-entete"><h2 id="prefs-titre">Préférences</h2>' +
    '    <span class="discret">Les changements s\'appliquent quand vous cliquez sur « Enregistrer ».</span></div>' +
    '  <div class="prefs-onglets" role="tablist"></div>' +
    '  <div class="prefs-corps"></div>' +
    '  <div class="editeur-pied">' +
    '    <button type="button" data-action="defaut" title="Toutes les préférences reviennent à leur valeur de départ, sauf les raccourcis">Valeurs par défaut (hors raccourcis)</button>' +
    '    <div class="groupe"><button type="button" data-action="annuler">Annuler</button>' +
    '    <button type="button" class="principal" data-action="enregistrer">Enregistrer</button></div>' +
    '  </div>' +
    '</div>';

  function ouvrir(app, onglet) {
    const P = Paroles;
    const voile = document.getElementById('preferences');
    voile.innerHTML = GABARIT;
    const brouillon = P.preferences.normaliser(JSON.parse(JSON.stringify(app.preferences)));
    if (!brouillon.raccourcis) brouillon.raccourcis = P.tableRaccourcis.creer();
    brouillon.nomEmission = app.emission.nom; // modifié ici, mais rangé dans l'émission
    session = {
      app, brouillon, onglet: onglet || 'emission', modifie: false, capture: null, voile,
      // Onglet « Habillage » : élément choisi, candidat déplacé (0, 1 ou 'deux'), essai en direct.
      element: 'bandeau', cible: 0, ref: 0, essai: false, fichierPour: 'element', majPrevue: false
    };
    const barre = voile.querySelector('.prefs-onglets');
    ONGLETS.forEach((o) => {
      const b = el('button', null, o.libelle);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.dataset.onglet = o.cle;
      barre.appendChild(b);
    });
    // Écouteurs posés sur la boîte, recréée à chaque ouverture (et non sur le
    // voile, qui reste : sinon chaque ouverture en ajouterait de nouveaux).
    const boite = voile.firstElementChild;
    boite.addEventListener('change', (e) => { if (e.target.name) lireChamp(e.target); });
    boite.addEventListener('input', (e) => { if (e.target.name && e.target.type !== 'checkbox') lireChamp(e.target); });
    boite.addEventListener('click', (e) => cliquer(e));
    voile.hidden = false;
    dessiner();
    const premier = voile.querySelector('.prefs-onglets button.actif');
    if (premier) premier.focus();
  }

  async function cliquer(e) {
    const s = session;
    if (!s) return;
    const P = Paroles;
    const onglet = e.target.closest('[data-onglet]');
    if (onglet) {
      s.onglet = onglet.dataset.onglet;
      s.capture = null;
      dessiner();
      return;
    }
    const capture = e.target.closest('[data-capture]');
    if (capture) {
      s.capture = { action: capture.closest('.rangee-raccourci').dataset.action, remplacer: capture.dataset.capture === 'remplacer' };
      afficherCapture();
      capture.blur();
      return;
    }
    const retirer = e.target.closest('.retirer-touche');
    if (retirer) {
      const action = retirer.closest('.rangee-raccourci').dataset.action;
      s.brouillon.raccourcis = P.tableRaccourcis.retirer(s.brouillon.raccourcis, action, retirer.dataset.touche);
      s.modifie = true;
      dessiner();
      return;
    }
    // Onglet « Habillage » : élément choisi, candidat à déplacer, flèches pas à pas.
    const element = e.target.closest('[data-element]');
    if (element) {
      s.element = element.dataset.element;
      // La place choisie doit exister pour cet élément (« Thème choisi » n'existe que pour les thèmes).
      if (s.element !== 'bandeau' && !CIBLES_HAB[s.element].some(([v]) => v === String(s.cible))) s.cible = 0;
      if (s.element !== 'bandeau' && !CIBLES_HAB[s.element].some(([v]) => v === String(s.ref))) s.ref = 0;
      redessinerDroite();
      return;
    }
    const cible = e.target.closest('[data-cible]');
    if (cible) {
      const v = cible.dataset.cible;
      s.cible = v === 'deux' ? 'deux' : Number(v);
      if (v !== 'deux') s.ref = Number(v);
      redessinerDroite();
      return;
    }
    const fleche = e.target.closest('[data-deplacer]');
    if (fleche) {
      const d = fleche.dataset.deplacer.split(',').map(Number);
      deplacerCible(d[0], d[1], e.shiftKey);
      return;
    }
    const bouton = e.target.closest('[data-action]');
    if (!bouton) return;
    switch (bouton.dataset.action) {
      case 'enregistrer':
        enregistrer();
        break;
      case 'annuler':
        fermer(false);
        break;
      case 'defaut': {
        const raccourcis = s.brouillon.raccourcis;
        const nom = s.brouillon.nomEmission;
        s.brouillon = P.preferences.creer();
        s.brouillon.raccourcis = raccourcis;
        s.brouillon.nomEmission = nom; // le nom de l'émission n'est pas une préférence
        s.modifie = true;
        dessiner();
        P.dialogues.notifier('Valeurs par défaut remises (raccourcis gardés) : « Enregistrer » pour les appliquer.');
        break;
      }
      case 'raccourcisParDefaut':
        s.brouillon.raccourcis = P.tableRaccourcis.creer();
        s.capture = null;
        s.modifie = true;
        dessiner();
        break;
      case 'remplacerConflit': {
        const r = P.tableRaccourcis.attribuer(s.brouillon.raccourcis, s.capture.action, s.capture.touche, { remplacer: s.capture.remplacer, forcer: true });
        if (r.ok) {
          s.brouillon.raccourcis = r.table;
          s.modifie = true;
        }
        s.capture = null;
        dessiner();
        break;
      }
      case 'annulerCapture':
        s.capture = null;
        afficherCapture();
        break;
      case 'reinitialiserJokers':
        await P.conduite.reinitialiserJokers(s.app);
        break;
      case 'choisirImage':
        s.fichierPour = 'element';
        s.voile.querySelector('#habillage-fichier').click();
        break;
      case 'choisirReference':
        s.fichierPour = 'reference';
        s.voile.querySelector('#habillage-fichier').click();
        break;
      case 'retirerReference':
        s.brouillon.habillage.reference.image = null;
        s.modifie = true;
        majHabillage();
        break;
      case 'cadreEssai': {
        // Cadre d'essai : cartouche violet à contour clair, coins préservés, léger halo.
        // L'arrondi suit la taille des coins, réduite pour un cadre bas (scores, noms).
        const E = P.CADRE_ESSAI;
        const cle = await P.images.ajouter(E.donnees);
        const hauteur = s.brouillon.habillage[s.element].hauteur;
        const rayon = Math.round(44 * Math.min(E.coins, Math.floor(hauteur / 2)) / E.coins);
        poserImage({ empreinte: cle, nom: E.nom, octets: E.octets, largeur: E.largeur, hauteur: E.hauteur },
          { ajustement: 'bords', coins: E.coins, bord: 'halo', couleurHalo: '#d9c2ff', tailleHalo: s.element === 'bandeau' ? 14 : 10, rayon });
        break;
      }
      case 'retirerImage':
        poserImage(null);
        break;
      case 'importerPolice':
        s.voile.querySelector('#police-fichier').click();
        break;
      case 'retirerPolice': {
        // La police quitte la liste ; les éléments qui l'utilisaient reprennent celle de Paroles.
        const h = s.brouillon.habillage;
        const police = h[s.element].police;
        if (police.type !== 'importee') break;
        h.polices = h.polices.filter((p) => p.empreinte !== police.empreinte);
        s.brouillon.habillage = P.habillage.normaliser(h);
        s.modifie = true;
        redessinerDroite();
        P.dialogues.notifier('Police « ' + police.nom + ' » retirée : les éléments qui l\'utilisaient reprennent la police de Paroles.');
        break;
      }
      case 'policePartout': {
        const h = s.brouillon.habillage;
        const e = h[s.element];
        Paroles.habillage.ELEMENTS.forEach((k) => { Object.assign(h[k], { police: Object.assign({}, e.police), gras: e.gras, italique: e.italique }); });
        s.modifie = true;
        majHabillage();
        P.dialogues.notifier('Même police pour tous les éléments : bandeau des paroles, scores, noms, thèmes et chansons.');
        break;
      }
      case 'listerPolices': {
        const liste = await P.polices.listerPc();
        if (!session) break;
        if (!liste.length) {
          P.dialogues.notifier('Liste des polices de ce PC indisponible (refusée ou non prise en charge) : tapez le nom de la police.', 'erreur');
          break;
        }
        s.policesPc = liste;
        redessinerDroite();
        P.dialogues.notifier(liste.length + ' polices trouvées sur ce PC : choisissez-en une dans la liste du champ « Nom de la police installée ».');
        break;
      }
      default:
        break;
    }
  }

  function enregistrer() {
    const s = session;
    const P = Paroles;
    P.emission.renommer(s.app.emission, s.brouillon.nomEmission);
    s.app.appliquerPreferences(P.preferences.normaliser(s.brouillon));
    fermer(true);
    P.dialogues.notifier('Préférences enregistrées.');
  }

  /** Ferme la fenêtre ; demande confirmation si des changements n'ont pas été enregistrés. */
  async function fermer(apresEnregistrement) {
    if (!session) return;
    if (!apresEnregistrement && session.modifie) {
      const ok = await Paroles.dialogues.confirmer('Abandonner les changements ?', 'Les préférences modifiées ne seront pas appliquées.', 'Abandonner', 'danger');
      if (!ok || !session) return;
    }
    arreterEssai();
    session.voile.hidden = true;
    session.voile.textContent = '';
    session = null;
  }

  /**
   * Clavier quand la fenêtre est ouverte : capture d'une touche pour un
   * raccourci, Échap ferme ; les raccourcis du jeu sont inactifs.
   */
  function gererClavier(e) {
    if (!session) return false;
    if (session.capture && !session.capture.conflit) {
      if (['Control', 'Shift', 'Alt', 'Meta', 'AltGraph'].indexOf(e.key) >= 0) return true; // on attend la touche elle-même
      e.preventDefault();
      if (e.repeat) return true;
      if (e.key === 'Escape') {
        session.capture = null;
        afficherCapture();
        return true;
      }
      toucheCapturee(Paroles.raccourcis.nommer(e));
      return true;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      if (session.capture) {
        session.capture = null;
        afficherCapture();
      } else {
        fermer(false);
      }
    }
    return true;
  }

  Paroles.preferencesUI = { ouvrir, fermer, gererClavier, estOuvert: () => !!session };
})(typeof globalThis !== 'undefined' ? globalThis : window);
