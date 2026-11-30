/*
 * Module « journal » : événements horodatés du tournage (section 12,
 * décision 23), pour retrouver les moments clés au montage.
 *
 * Le journal est une liste d'événements { date (ms), evenement, chanson,
 * candidat, detail }, limitée aux 5000 derniers. Export en .csv :
 * séparateur point-virgule, UTF-8 avec BOM (accents corrects dans Excel en
 * français), heure au format HH:MM:SS.mmm (heure du PC).
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  const MAXIMUM = 5000;

  function creer() {
    return [];
  }

  /** Ajoute un événement (nouvelle liste, la liste reçue n'est pas modifiée). */
  function ajouter(journal, e, date) {
    const quand = date instanceof Date ? date.getTime() : (typeof date === 'number' ? date : Date.now());
    const suite = journal.concat([{
      date: quand,
      evenement: String(e.evenement || ''),
      chanson: String(e.chanson || ''),
      candidat: String(e.candidat || ''),
      detail: String(e.detail || '')
    }]);
    return suite.length > MAXIMUM ? suite.slice(suite.length - MAXIMUM) : suite;
  }

  const deux = (n) => String(n).padStart(2, '0');

  /** Heure du PC au format HH:MM:SS.mmm. */
  function heure(date) {
    const d = new Date(date);
    return deux(d.getHours()) + ':' + deux(d.getMinutes()) + ':' + deux(d.getSeconds()) + '.' + String(d.getMilliseconds()).padStart(3, '0');
  }

  /** Date au format JJ/MM/AAAA. */
  function date(valeur) {
    const d = new Date(valeur);
    return deux(d.getDate()) + '/' + deux(d.getMonth() + 1) + '/' + d.getFullYear();
  }

  /** Champ .csv : entre guillemets s'il contient ; " ou un retour à la ligne. */
  function champ(texte) {
    const t = String(texte == null ? '' : texte);
    return /[;"\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  }

  /** Texte .csv du journal, BOM compris (à enregistrer tel quel). */
  function versCsv(journal) {
    const lignes = [['Date', 'Heure', 'Chanson', 'Candidat', 'Événement', 'Détail'].join(';')];
    journal.forEach((e) => {
      lignes.push([date(e.date), heure(e.date), e.chanson, e.candidat, e.evenement, e.detail].map(champ).join(';'));
    });
    return '﻿' + lignes.join('\r\n') + '\r\n';
  }

  /**
   * Événements à noter après une action de jeu : chanson lancée, passage à
   * trou, saisie, jokers, blocage, résultat, correction. Les simples
   * changements de ligne ne sont pas notés (le journal reste lisible).
   * @param {object} avant, apres  états du module jeu
   * @param {object|string} action
   * @param {object} chanson
   * @param {{accents: string, points: number}} contexte  points en jeu (pour le résultat)
   * @returns {Array<{evenement: string, detail: string}>}
   */
  function evenementsDeLAction(avant, apres, action, chanson, contexte) {
    const J = Paroles.jeu;
    const c = contexte || {};
    const type = typeof action === 'string' ? action : action.type;
    const liste = [];
    const noter = (evenement, detail) => liste.push({ evenement, detail: detail || '' });

    const commence = (avant.phase === 'chargee' || avant.phase === 'intro') && apres.phase === 'jeu';
    if (avant.phase === 'chargee' && apres.phase !== 'chargee') noter('Chanson lancée');
    else if (commence && avant.phase === 'intro') noter('Première ligne');
    if (!J.dansLeTrou(avant, chanson) && J.dansLeTrou(apres, chanson) && apres.phase === 'jeu') noter('Passage à trou');
    if (avant.phase !== 'saisie' && apres.phase === 'saisie' && type === 'saisir') noter('Saisie de la proposition');

    const ja = J.jokersDe(avant);
    const jb = J.jokersDe(apres);
    if (!ja.deuxMots && jb.deuxMots) {
      const bons = Paroles.chanson.motsATrouver(chanson);
      noter('Joker « 2 mots »', (apres.joker || []).filter((k) => (avant.joker || []).indexOf(k) < 0).map((k) => bons[k].mot).join(' '));
    }
    if (!ja.troisPropositions && jb.troisPropositions) noter('Joker « 3 propositions »');
    if (type === 'choisirVersion' && action.version != null) noter('Version choisie', 'ABC'.charAt(action.version));
    if (avant.phase === 'saisie' && apres.phase === 'bloque') noter('Proposition bloquée', (apres.proposition || []).map((m) => m || '_').join(' '));
    if (avant.phase === 'bloque' && apres.phase === 'saisie') noter('Proposition débloquée');
    if (!J.estRevele(avant) && J.estRevele(apres)) {
      const bonne = J.statut(apres, chanson, c.accents) === 'bonne';
      noter('Résultat révélé', bonne ? 'bonne réponse' + (c.points ? ' (' + c.points + ' points)' : '') : 'mauvaise réponse');
    }
    if (avant.phase === 'revele' && apres.phase === 'corrige') noter('Correction affichée');
    return liste;
  }

  Paroles.journal = { MAXIMUM, creer, ajouter, heure, date, versCsv, evenementsDeLAction };
})(typeof globalThis !== 'undefined' ? globalThis : window);
