/*
 * Module « affichage » : calcule ce que montrent les écrans de sortie.
 * Référence : cahier des charges, sections 3.2 et 5.
 *
 * L'écran opérateur calcule ce contenu et l'envoie tel quel aux écrans de
 * sortie, qui n'ont plus qu'à le dessiner. Les mots à trouver sont déjà
 * remplacés par leurs « _ » : leur texte n'est jamais envoyé avant la
 * révélation (impossible de le voir, même en fouillant l'écran de sortie).
 *
 * Contenu envoyé :
 *   { noir: bool, type: 'vide' }
 *   { noir: bool, type: 'titre', titre, artiste, theme, candidat }
 *     (artiste, thème et nom du candidat selon les « éléments affichés » des
 *     préférences, lot 6 ; une information masquée est envoyée vide)
 *   { noir: bool, type: 'paroles', lignes: [ { index, role: 'courante' | 'suivante',
 *       masquer: bool, mots: [ { texte, masque: bool } ] } ] }
 * « index » est le numéro de la ligne dans la chanson : il permet aux écrans
 * de sortie de faire défiler les lignes au lieu de les redessiner.
 *
 * De la saisie à la révélation (lot 4), les lignes du trou sont envoyées
 * ensemble (rôle 'trou') ; avec plusieurs passages (lot 8), seulement les
 * lignes qui ont des mots cachés, et chaque mot porte un « etat » :
 *   'normal' (hors trou), 'vide' (case vide : « _ »), 'propose' (jaune,
 *   proposition validée), 'bloque' (bleu), 'juste' (vert, le bon mot),
 *   'faux' (rouge, le mot proposé), 'corrige' (vert, le bon mot à la place
 *   d'un mot faux). Aucun statut « Bonne / Mauvaise réponse » n'est affiché :
 *   les couleurs des mots suffisent (retour d'essai 0.4.1).
 * Au résultat et à la correction, un mot faux porte aussi « reserve » :
 *   { texte, masque } du mot qui le remplacera (ou qu'il remplace). L'écran
 *   de sortie lui garde la place de ce mot, invisible : rien ne bouge quand
 *   la correction s'affiche (retour d'essai 0.4.2).
 *
 * Scores et noms des candidats (0.8.2) : ils ne remplacent plus les
 * paroles. Le message de l'opérateur porte à part une « surimpression »
 *   { candidats: [ { nom, points } ], scores: bool, noms: bool, essai: bool }
 * L'incrustation les montre dans leurs cadres, par-dessus le reste ; le
 * prompteur montre les scores en plein écran, mais seulement quand il n'a
 * pas de paroles à montrer (écran vide ou titre) : voir pourEcran().
 *
 * Jokers (lot 5) : les mots révélés par « 2 mots » ont l'état 'joker'
 * (vert) pendant la saisie et le blocage. Pendant « 3 propositions », les
 * écrans montrent les 3 versions à la place du trou :
 *   { noir: bool, type: 'propositions', versions: [ { lettre, mots: [ { texte, joker } ] } ] }
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  /** Mots d'une ligne prêts à afficher, masqués si besoin. */
  function motsAffiches(ligne, masquer) {
    const mots = Paroles.mots;
    return ligne.mots.map((m) => {
      const aTrouver = m.aTrouver && mots.estMot(m.texte);
      if (masquer && aTrouver) return { texte: mots.masquer(m.texte), masque: true };
      return { texte: m.texte, masque: false };
    });
  }

  /**
   * Lignes du trou pendant la saisie, le blocage et la révélation.
   * Le bon mot n'est envoyé qu'une fois révélé.
   */
  function lignesDuTrou(chanson, jeu, p) {
    const C = Paroles.chanson;
    const aTrouver = C.motsATrouver(chanson);
    const evaluation = Paroles.jeu.evaluation(jeu, chanson, p.accents);
    const revele = Paroles.jeu.estRevele(jeu);
    const numero = {}; // « ligne:position » → rang du mot à trouver
    aTrouver.forEach((m, k) => { numero[m.ligne + ':' + m.position] = k; });

    // Seules les lignes qui ont des mots cachés : les lignes en clair entre
    // deux passages (lot 8) ne s'affichent pas pendant le jeu.
    const lignes = [];
    C.lignesAvecTrou(chanson).forEach((index) => {
      const mots = [];
      chanson.lignes[index].mots.forEach((m, position) => {
        const k = numero[index + ':' + position];
        if (k === undefined) {
          if (!m.aTrouver) mots.push({ texte: m.texte, masque: false, etat: 'normal' });
          return; // ponctuation du trou : non affichée
        }
        const propose = jeu.proposition && jeu.proposition[k] ? jeu.proposition[k] : '';
        const masque = Paroles.mots.masquer(aTrouver[k].texte);
        if (!revele && (jeu.joker || []).indexOf(k) >= 0) {
          mots.push({ texte: aTrouver[k].mot, masque: false, etat: 'joker' }); // joker « 2 mots » : en vert
        } else if (revele) {
          // Le mot faux et son bon mot occupent la même place (la plus large des deux).
          const faux = { texte: propose || masque, masque: !propose };
          const bon = { texte: aTrouver[k].mot, masque: false };
          if (evaluation.mots[k].juste) mots.push({ texte: bon.texte, masque: false, etat: 'juste' });
          else if (jeu.phase === 'corrige') mots.push({ texte: bon.texte, masque: false, etat: 'corrige', reserve: faux });
          else mots.push({ texte: faux.texte, masque: faux.masque, etat: 'faux', reserve: bon });
        } else if (propose) {
          mots.push({ texte: propose, masque: false, etat: jeu.phase === 'saisie' ? 'propose' : 'bloque' });
        } else {
          mots.push({ texte: masque, masque: true, etat: 'vide' });
        }
      });
      lignes.push({ index, role: 'trou', masquer: true, mots });
    });

    return lignes;
  }

  /**
   * @param {object} p
   * @param {object|null} p.chanson   chanson chargée
   * @param {object|null} p.jeu       état du déroulé (module jeu)
   * @param {number} p.nbLignes       1, 2 ou 3
   * @param {boolean} p.noir          bouton « Noir » enfoncé
   * @param {boolean} [p.ligneSuivante] false pour ne pas montrer la ligne suivante
   * @param {string} [p.accents]       'tolerant' ou 'strict' (lot 4)
   * @param {object} [p.elements]      éléments affichés (préférences) : artisteTitre, themeTitre, candidatTitre
   * @param {string} [p.candidat]      nom du candidat en jeu (écran titre)
   */
  function calculer(p) {
    const noir = !!p.noir;
    const chanson = p.chanson;
    const jeu = p.jeu;
    if (!chanson || !jeu) return { noir, type: 'vide' };

    if (jeu.phase === 'chargee') {
      if (!jeu.titre) return { noir, type: 'vide' };
      const el = Object.assign({ artisteTitre: true, themeTitre: false, candidatTitre: false }, p.elements || {});
      return {
        noir,
        type: 'titre',
        titre: chanson.titre,
        artiste: el.artisteTitre ? chanson.artiste || '' : '',
        theme: el.themeTitre ? chanson.theme || '' : '',
        candidat: el.candidatTitre ? p.candidat || '' : ''
      };
    }
    if (jeu.phase === 'intro') return { noir, type: 'vide' }; // écran sans paroles entre titre et ligne 1

    // Joker « 3 propositions » : les 3 versions à la place du trou, jusqu'au choix.
    const trois = Paroles.jeu.jokersDe(jeu).troisPropositions;
    if (jeu.phase === 'saisie' && trois && trois.visible) {
      return { noir, type: 'propositions', versions: Paroles.jeu.versions(jeu, chanson) };
    }

    // De la saisie à la révélation : toutes les lignes du trou ensemble (décision 4).
    const surLeTrou = jeu.phase === 'saisie' || jeu.phase === 'bloque' ||
      (Paroles.jeu.estRevele(jeu) && jeu.trouAffiche);
    if (surLeTrou) {
      return { noir, type: 'paroles', lignes: lignesDuTrou(chanson, jeu, p) };
    }

    const nombre = p.ligneSuivante === false ? 1 : p.nbLignes || 2;
    const lignes = Paroles.jeu.lignesVisibles(jeu, chanson, nombre).map((index, rang) => {
      const masquer = Paroles.chanson.ligneATrou(chanson, index) && !Paroles.jeu.estRevele(jeu);
      return { index, role: rang === 0 ? 'courante' : 'suivante', masquer, mots: motsAffiches(chanson.lignes[index], masquer) };
    });
    return { noir, type: 'paroles', lignes };
  }

  /**
   * Contenu montré par un écran selon son mode (0.8.2). Sur le prompteur,
   * « Afficher les scores » montre les scores en plein écran (un candidat par
   * ligne) à la place d'un écran vide ou du titre, jamais à la place des
   * paroles : le candidat ne perd jamais sa ligne. L'incrustation garde son
   * contenu (les scores y sont dans leurs cadres).
   * @param {object} a   contenu calculé (calculer)
   * @param {string} mode 'prompteur' ou 'incrustation'
   * @param {object} [s]  surimpression { candidats, scores, noms, essai }
   */
  function pourEcran(a, mode, s) {
    // Choix du thème (0.8.4) : sur le prompteur, à la place d'un écran vide.
    if (mode === 'prompteur' && s && s.choix && a.type === 'vide') return { noir: a.noir, type: 'choix', choix: s.choix };
    if (mode !== 'prompteur' || !s || !s.scores || !(a.type === 'vide' || a.type === 'titre')) return a;
    return { noir: a.noir, type: 'scores', scores: (s.candidats || []).map((c) => ({ nom: c.nom, points: c.points })) };
  }

  Paroles.affichage = { calculer, pourEcran };
})(typeof globalThis !== 'undefined' ? globalThis : window);
