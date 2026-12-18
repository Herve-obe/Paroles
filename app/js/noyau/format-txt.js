/*
 * Module « format-txt » : import et export d'une chanson en fichier .txt.
 * Référence : cahier des charges, section 4.2.
 *
 * Format (UTF-8, éditable dans le Bloc-notes) :
 *   # titre: Titre de la chanson        (obligatoire)
 *   # artiste: ...   # annee: ...   # theme: ...   # note: ...   # faux1: ...   (# faux2: ... des anciens fichiers : lue, gardée, ignorée depuis 0.9.1)
 *   # manche: 1   # points: 20      (facultatifs, 0.8.7 : manches préparées à l'avance)
 *
 *   Une ligne de paroles par ligne affichée
 *   Et je chante [ces mots à trouver]
 *
 * Les anciennes lignes « candidat », « categorie » et « mode » sont ignorées
 * sans message : le candidat et les points se choisissent au moment de
 * jouer, et le mode ORCHESTRE / PLAYBACK n'existe plus (retour d'essai 0.4.1).
 *
 * Toute erreur est signalée avec le nom du fichier et le numéro de ligne.
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  /** Clé d'information sans majuscules ni accents : « Catégorie » → « categorie ». */
  function normaliserCle(cle) {
    return String(cle).trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  }

  /* Informations des anciennes versions, ignorées sans message. */
  const ANCIENNES_CLES = ['candidat', 'categorie', 'mode'];

  /**
   * Lit le contenu texte d'un fichier .txt.
   * @param {string} contenu  texte du fichier
   * @param {string} [nomFichier] nom affiché dans les messages
   * @returns {{ok: boolean, chanson: (object|null), erreurs: Array, avertissements: Array}}
   *   chaque erreur ou avertissement : { ligne (numéro ou null), message, texte (message complet) }
   */
  function lire(contenu, nomFichier) {
    const chanson = Paroles.chanson;
    const fichier = nomFichier || '';
    const erreurs = [];
    const avertissements = [];
    const champs = {};
    const lignesParoles = [];
    let titreVu = false;

    const ajouter = (liste, ligne, message) =>
      liste.push({ ligne: ligne || null, message, texte: chanson.formaterMessage(fichier, ligne, message) });

    const lignes = String(contenu == null ? '' : contenu).replace(/^﻿/, '').split(/\r\n|\r|\n/);

    lignes.forEach((brute, index) => {
      const numero = index + 1;
      const ligne = brute.trim();
      if (!ligne) return;

      if (ligne[0] !== '#') {
        lignesParoles.push({ texte: ligne, numero });
        return;
      }

      /* Ligne d'information « # cle: valeur » */
      const corps = ligne.slice(1);
      const deuxPoints = corps.indexOf(':');
      if (deuxPoints < 0) {
        ajouter(erreurs, numero, 'ligne d\'information sans « : » (forme attendue : « # cle: valeur »)');
        return;
      }
      const cle = normaliserCle(corps.slice(0, deuxPoints));
      const valeur = corps.slice(deuxPoints + 1).trim();

      switch (cle) {
        case 'titre':
          titreVu = true;
          if (!valeur) ajouter(erreurs, numero, 'le titre est vide');
          champs.titre = valeur;
          break;
        case 'artiste':
        case 'annee':
        case 'theme':
        case 'note':
        case 'faux1':
        case 'faux2':
          champs[cle] = valeur;
          break;
        case 'manche':
          if (chanson.lireManche(valeur)) champs.manche = valeur;
          else if (valeur) ajouter(avertissements, numero, 'manche « ' + valeur + ' » ignorée (attendu : 1 ou 2)');
          break;
        case 'points':
          if (chanson.lirePointsChanson(valeur)) champs.points = valeur;
          else if (valeur) ajouter(avertissements, numero, 'points « ' + valeur + ' » ignorés (attendu : 10, 20, 30, 40 ou 50)');
          break;
        default:
          if (ANCIENNES_CLES.indexOf(cle) >= 0) break; // ancienne information : ignorée sans message
          ajouter(avertissements, numero, 'information inconnue « ' + corps.slice(0, deuxPoints).trim() + ' », ignorée');
      }
    });

    /* Paroles et passage à trou */
    const analyse = chanson.analyserParoles(lignesParoles);
    analyse.erreurs.forEach((e) => ajouter(erreurs, e.ligne, e.message));

    if (!titreVu) ajouter(erreurs, null, 'titre manquant : ajoutez une ligne « # titre: ... » en haut du fichier');

    champs.lignes = analyse.lignes;
    const resultat = chanson.creer(champs);

    // Un fichier sans crochets est accepté (retour d'essai 0.4.2) : la chanson
    // se complète ensuite dans l'éditeur ; l'avertissement vient de valider().

    /* Avertissements de l'éditeur (fausses propositions, joker « 2 mots ») */
    if (erreurs.length === 0) {
      chanson.valider(resultat).avertissements.forEach((a) => ajouter(avertissements, null, a.charAt(0).toLowerCase() + a.slice(1)));
    }

    /* Erreurs classées par numéro de ligne ; celles sans ligne à la fin. */
    erreurs.sort((a, b) => (a.ligne || Infinity) - (b.ligne || Infinity));

    const ok = erreurs.length === 0;
    return { ok, chanson: ok ? resultat : null, erreurs, avertissements };
  }

  /** Nettoie une valeur d'information pour l'écrire sur une seule ligne. */
  function surUneLigne(valeur) {
    return String(valeur == null ? '' : valeur).replace(/[\r\n]+/g, ' ').trim();
  }

  /**
   * Écrit une chanson au format .txt (fins de ligne Windows, pour le Bloc-notes).
   * @param {object} chanson
   * @returns {string}
   */
  function ecrire(chanson) {
    const lignes = ['# titre: ' + surUneLigne(chanson.titre)];
    const facultatif = (cle, valeur) => { if (surUneLigne(valeur)) lignes.push('# ' + cle + ': ' + surUneLigne(valeur)); };

    facultatif('artiste', chanson.artiste);
    facultatif('annee', chanson.annee);
    facultatif('theme', chanson.theme);
    facultatif('note', chanson.note);
    facultatif('faux1', chanson.faux1);
    facultatif('faux2', chanson.faux2);
    facultatif('manche', chanson.manche);
    facultatif('points', chanson.points);
    lignes.push('');
    chanson.lignes.forEach((ligne) => lignes.push(Paroles.chanson.ecrireLigne(ligne.mots)));

    return lignes.join('\r\n') + '\r\n';
  }

  /**
   * Transforme les octets d'un fichier en texte : UTF-8 (avec ou sans BOM),
   * UTF-16 (avec BOM), sinon ANSI Windows-1252 (ancien Bloc-notes) ou
   * Mac Roman (ancien Mac), au plus vraisemblable.
   * @param {Uint8Array|ArrayBuffer} octets
   * @returns {{texte: string, encodage: string}}
   */
  function decoder(octets) {
    const o = octets instanceof Uint8Array ? octets : new Uint8Array(octets);
    if (o[0] === 0xEF && o[1] === 0xBB && o[2] === 0xBF) {
      return { texte: new TextDecoder('utf-8').decode(o.subarray(3)), encodage: 'utf-8' };
    }
    if (o[0] === 0xFF && o[1] === 0xFE) return { texte: new TextDecoder('utf-16le').decode(o.subarray(2)), encodage: 'utf-16le' };
    if (o[0] === 0xFE && o[1] === 0xFF) return { texte: new TextDecoder('utf-16be').decode(o.subarray(2)), encodage: 'utf-16be' };
    try {
      return { texte: new TextDecoder('utf-8', { fatal: true }).decode(o), encodage: 'utf-8' };
    } catch (e) {
      /* Pas de l'UTF-8 : Windows-1252 (ancien Bloc-notes) ou Mac Roman (ancien
         Mac, TextEdit). Les deux lectures sont comparées : on garde celle qui
         donne le plus de lettres accentuées du français (« é » en Mac Roman se
         lit « Ž » en Windows-1252, et inversement « é » se lit « È »). */
      const ansi = new TextDecoder('windows-1252').decode(o);
      let mac = null;
      try { mac = new TextDecoder('macintosh').decode(o); } catch (e2) { mac = null; }
      if (mac !== null && scoreFrancais(mac) > scoreFrancais(ansi)) return { texte: mac, encodage: 'macintosh' };
      return { texte: ansi, encodage: 'windows-1252' };
    }
  }

  /** Nombre de lettres accentuées courantes en français (et de signes « ’ … » ). */
  function scoreFrancais(texte) {
    const m = texte.match(/[àâäçéèêëîïôöùûüÿœæÀÂÇÉÈÊÎÔÙÛŒ’…«»]/g);
    return m ? m.length : 0;
  }

  /**
   * Lit un fichier à partir de ses octets (glisser-déposer ou bouton « Importer »).
   * Ajoute un avertissement si le fichier n'était pas en UTF-8.
   */
  function lireOctets(octets, nomFichier) {
    const decode = decoder(octets);
    const resultat = lire(decode.texte, nomFichier);
    if (decode.encodage === 'windows-1252' || decode.encodage === 'macintosh') {
      const message = decode.encodage === 'macintosh'
        ? 'fichier enregistré en Mac Roman (ancien format Mac), converti automatiquement ; pensez à le réenregistrer en UTF-8'
        : 'fichier enregistré en ANSI (Windows-1252), converti automatiquement ; pensez à le réenregistrer en UTF-8';
      resultat.avertissements.unshift({ ligne: null, message, texte: Paroles.chanson.formaterMessage(nomFichier || '', null, message) });
    }
    return resultat;
  }

  Paroles.formatTxt = { lire, ecrire, decoder, lireOctets };
})(typeof globalThis !== 'undefined' ? globalThis : window);
