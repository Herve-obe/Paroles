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
   * Onglet « Habillage » (lot 8) : cadre du bandeau d'incrustation par
   * couches. Un aperçu de l'incrustation suit chaque réglage. Pas de vidéo,
   * pour garder la fluidité sur le PC de diffusion.
   */
  function panneauHabillage(b) {
    const H = Paroles.habillage;
    const c = b.habillage.bandeau;
    const p = el('div', 'pref-panneau pref-habillage');
    p.appendChild(el('p', 'pref-aide',
      'Cadre du bandeau d\'incrustation (paroles, titre, scores), par couches : fond de l\'incrustation, image du cadre, bord, puis le texte. ' +
      'Le prompteur ne change pas.'));

    const apercu = el('div', 'apercu-cadre apercu-habillage');
    const scene = el('div', 'scene');
    apercu.appendChild(scene);
    p.appendChild(apercu);

    const gImage = el('fieldset', 'pref-groupe');
    gImage.appendChild(el('legend', null, 'Image du cadre'));
    const etat = el('p', 'pref-image-etat');
    etat.dataset.imageEtat = '';
    gImage.appendChild(etat);
    const boutons = el('div', 'groupe');
    [['choisirImage', 'Choisir une image…'], ['cadreEssai', 'Cadre d\'essai'], ['retirerImage', 'Retirer l\'image']].forEach(([action, texte]) => {
      const bouton = el('button', null, texte);
      bouton.type = 'button';
      bouton.dataset.action = action;
      boutons.appendChild(bouton);
    });
    const champ = el('input');
    champ.type = 'file';
    champ.accept = H.LIMITES.types.join(',');
    champ.hidden = true;
    champ.id = 'habillage-fichier';
    champ.addEventListener('change', () => {
      if (champ.files.length) choisirImage(champ.files[0]);
      champ.value = '';
    });
    boutons.appendChild(champ);
    gImage.appendChild(boutons);
    gImage.appendChild(el('p', 'pref-aide',
      'PNG avec transparence (ou WebP, JPEG), 1,5 Mo et 1920 × 1080 px au plus. Sans image, le cadre prend la couleur unie du bandeau ' +
      '(onglet « Écrans de sortie »). Les vidéos ne sont pas proposées, pour garder la fluidité sur un PC modeste.'));
    gImage.appendChild(ligne('Ajustement de l\'image', choix('hab-ajustement', [['etirer', 'Étirer (remplit le cadre)'],
      ['ajuster', 'Ajuster (garde les proportions)'], ['bords', 'Bords préservés (coins intacts)']], c.ajustement),
    'Bords préservés : seuls les côtés et le centre s\'étirent, les coins arrondis ne se déforment pas quand le bandeau grandit.'));
    gImage.appendChild(ligne('Taille des coins préservés (px de l\'image)', nombre('hab-coins', c.coins, 1, 400, 1)));
    p.appendChild(gImage);

    const gBord = el('fieldset', 'pref-groupe');
    gBord.appendChild(el('legend', null, 'Bord du cadre'));
    gBord.appendChild(ligne('Bord', choix('hab-bord', [['aucun', 'Aucun (déjà dans l\'image)'], ['filet', 'Filet de couleur'],
      ['halo', 'Halo'], ['filet-halo', 'Filet et halo']], c.bord)));
    gBord.appendChild(ligne('Couleur du filet', couleur('hab-couleurFilet', c.couleurFilet)));
    gBord.appendChild(ligne('Épaisseur du filet (px)', nombre('hab-epaisseurFilet', c.epaisseurFilet, 1, 12, 1), '1 à 12 px.'));
    gBord.appendChild(ligne('Couleur du halo', couleur('hab-couleurHalo', c.couleurHalo)));
    gBord.appendChild(ligne('Taille du halo (px)', nombre('hab-tailleHalo', c.tailleHalo, 2, 40, 1),
      '2 à 40 px. Un halo n\'est propre qu\'en source transparente (OBS, vMix, fill et key) : avec un fond vert ou magenta détouré, préférez le filet.'));
    gBord.appendChild(ligne('Arrondi des coins du cadre (px)', nombre('hab-rayon', c.rayon, 0, 80, 1), '0 à 80 px ; le même que celui de l\'image.'));
    p.appendChild(gBord);

    const gPos = el('fieldset', 'pref-groupe');
    gPos.appendChild(el('legend', null, 'Position dans l\'image 1920 × 1080 (en pixels)'));
    gPos.appendChild(ligne('Distance au bord gauche', nombre('hab-gauche', c.gauche, 0, 1800, 1)));
    gPos.appendChild(ligne('Distance au bas de l\'image', nombre('hab-bas', c.bas, 0, 900, 1)));
    gPos.appendChild(ligne('Largeur', nombre('hab-largeur', c.largeur, 120, 1920, 1)));
    gPos.appendChild(ligne('Hauteur pour 1 ligne', nombre('hab-hauteur', c.hauteur, 60, 400, 1), 'Le bandeau grandit vers le haut pendant le jeu.'));
    gPos.appendChild(ligne('Marge du texte, à gauche et à droite', nombre('hab-marge', c.marge, 0, 300, 1)));
    p.appendChild(gPos);
    return p;
  }

  /** Grise les réglages inutiles et redessine l'aperçu de l'onglet « Habillage ». */
  function majHabillage() {
    const s = session;
    const corps = s && s.voile.querySelector('.pref-habillage');
    if (!corps) return;
    const P = Paroles;
    const c = s.brouillon.habillage.bandeau;
    const champ = (n) => corps.querySelector('[name="' + n + '"]');
    champ('hab-coins').disabled = c.ajustement !== 'bords';
    const filet = c.bord === 'filet' || c.bord === 'filet-halo';
    const halo = c.bord === 'halo' || c.bord === 'filet-halo';
    champ('hab-couleurFilet').disabled = !filet;
    champ('hab-epaisseurFilet').disabled = !filet;
    champ('hab-couleurHalo').disabled = !halo;
    champ('hab-tailleHalo').disabled = !halo;
    const etat = corps.querySelector('[data-image-etat]');
    etat.textContent = c.image
      ? 'Image : ' + c.image.nom + ' (' + c.image.largeur + ' × ' + c.image.hauteur + ' px, ' + P.habillage.tailleLisible(c.image.octets) + ')'
      : 'Aucune image : cadre de couleur unie.';
    corps.querySelector('[data-action="retirerImage"]').disabled = !c.image;
    const b = P.preferences.normaliser(s.brouillon);
    const scene = corps.querySelector('.apercu-habillage .scene');
    const exemple = 'Exemple de ligne de paroles à l\'écran'.split(' ').map((t) => ({ texte: t, masque: false }));
    P.renduSortie.dessiner(scene, {
      affichage: { noir: false, type: 'paroles', lignes: [{ index: 0, role: 'courante', masquer: false, mots: exemple }] },
      preferences: {
        ecrans: [{ mode: 'incrustation' }], nbLignes: { incrustation: 1 }, fondIncrustation: b.fondIncrustation,
        fondBandeau: b.fondBandeau, fonduTitre: 0, defilement: 0, couleurs: b.couleurs, taille: b.taille, habillage: b.habillage
      }
    }, 1);
    const cadre = scene.parentElement;
    P.renduSortie.mettreALEchelle(scene, cadre.clientWidth, cadre.clientHeight);
  }

  /** Une image choisie par l'opérateur : vérifiée, gardée, posée dans le brouillon. */
  async function choisirImage(fichier) {
    const P = Paroles;
    const lu = await P.images.lireFichier(fichier);
    if (!session) return;
    if (!lu.ok) {
      P.dialogues.notifier(lu.message, 'erreur');
      return;
    }
    await P.images.ajouter(lu.donnees);
    poserImage(lu.image);
  }

  function poserImage(image, reglages) {
    const s = session;
    if (!s) return;
    Object.assign(s.brouillon.habillage.bandeau, reglages || {}, { image });
    s.modifie = true;
    dessiner();
  }

  function panneauJeu(b) {
    const p = el('div', 'pref-panneau');
    p.appendChild(ligne('Jokers « 2 mots » par candidat', nombre('jokers2', b.jokers.deuxMots, 0, 5, 1), '0 à 5, pour toute l\'émission.'));
    p.appendChild(ligne('Jokers « 3 propositions » par candidat', nombre('jokers3', b.jokers.troisPropositions, 0, 5, 1), '0 à 5, pour toute l\'émission.'));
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
    else if (n.indexOf('hab-') === 0) {
      const cle = n.slice(4);
      b.habillage.bandeau[cle] = champ.type === 'number' ? Number(v) : v;
    } else return;
    session.modifie = true;
    if (n.indexOf('hab-') === 0) majHabillage();
    // Le fond du bandeau suit le fond de l'incrustation : on redessine pour le montrer.
    if (n === 'codeFond' || n === 'tailleMode') dessiner();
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
    session = { app, brouillon, onglet: onglet || 'emission', modifie: false, capture: null, voile };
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
        s.voile.querySelector('#habillage-fichier').click();
        break;
      case 'cadreEssai': {
        // Cadre d'essai : cartouche violet à contour clair, coins préservés, léger halo.
        const E = P.CADRE_ESSAI;
        const cle = await P.images.ajouter(E.donnees);
        poserImage({ empreinte: cle, nom: E.nom, octets: E.octets, largeur: E.largeur, hauteur: E.hauteur },
          { ajustement: 'bords', coins: E.coins, bord: 'halo', couleurHalo: '#d9c2ff', tailleHalo: 14, rayon: 44 });
        break;
      }
      case 'retirerImage':
        poserImage(null);
        break;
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
