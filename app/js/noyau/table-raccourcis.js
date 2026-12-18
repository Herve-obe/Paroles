/*
 * Module « tableRaccourcis » : table des raccourcis clavier, modifiable dans
 * les préférences (section 11.1, lot 6).
 *
 * Une table est un objet simple { action: [touches] }, par exemple
 * { reveler: ['R'], ligneSuivante: ['Espace', 'Flèche droite'] }.
 * Les touches sont nommées comme le fait le module « raccourcis » de l'écran
 * opérateur : « Espace », « Ctrl+Z », « Maj+R », « F13 »…
 * Une même touche ne sert qu'à une seule action. Les combinaisons que le
 * navigateur ou Windows gardent pour eux sont refusées, avec la raison.
 * Les touches F13 à F24, absentes des claviers, conviennent bien à un
 * Stream Deck (aucun conflit possible).
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  /* Actions et touches par défaut (section 11.1), dans l'ordre de l'aide-mémoire. */
  const ACTIONS = [
    { action: 'ligneSuivante', libelle: 'Ligne suivante', touches: ['Espace', 'Flèche droite'] },
    { action: 'lignePrecedente', libelle: 'Ligne précédente', touches: ['Flèche gauche'] },
    { action: 'etapeSuivante', libelle: 'Étape suivante (commencer, première ligne, saisir)', touches: ['Entrée'] },
    { action: 'bloquer', libelle: 'Bloquer la proposition', touches: ['Ctrl+Entrée'] },
    { action: 'reveler', libelle: 'Révéler le résultat (justes en vert, faux en rouge)', touches: ['R'] },
    { action: 'corriger', libelle: 'Afficher la correction', touches: ['Maj+R'] },
    { action: 'chansonPrecedente', libelle: 'Chanson précédente', touches: ['Flèche haut'] },
    { action: 'chansonSuivante', libelle: 'Chanson suivante', touches: ['Flèche bas'] },
    { action: 'annuler', libelle: 'Annuler la dernière action', touches: ['Ctrl+Z'] },
    { action: 'noir', libelle: 'Noir (second appui : réaffiche)', touches: ['F1'] },
    { action: 'scores', libelle: 'Afficher les scores à l\'antenne (second appui : les retire)', touches: ['S'] },
    { action: 'noms', libelle: 'Afficher les noms des candidats à l\'antenne (second appui : les retire)', touches: ['N'] },
    { action: 'encart', libelle: 'Afficher l\'encart points et mots manquants (second appui : le retire)', touches: ['P'] },
    { action: 'choixTheme', libelle: 'Choix du thème : envoyer les 4 thèmes à l\'écran (second appui : retirer)', touches: ['T'] },
    { action: 'choix1', libelle: 'Choix du thème : thème 1, puis chanson 1 une fois le thème validé', touches: ['1', '&'] },
    { action: 'choix2', libelle: 'Choix du thème : thème 2, puis chanson 2 une fois le thème validé', touches: ['2', 'É'] },
    { action: 'choix3', libelle: 'Choix du thème : thème 3', touches: ['3', '"'] },
    { action: 'choix4', libelle: 'Choix du thème : thème 4', touches: ['4', "'"] },
    { action: 'validerTheme', libelle: 'Choix du thème : valider le thème désigné', touches: ['V'] },
    { action: 'retourChoix', libelle: 'Choix du thème : étape précédente', touches: [] },
    { action: 'manche1', libelle: 'Choix du thème : préparer la manche 1 (préparée à l\'avance)', touches: [] },
    { action: 'manche2', libelle: 'Choix du thème : préparer la manche 2 (préparée à l\'avance)', touches: [] },
    { action: 'finale', libelle: 'Finale : commencer (1er finaliste)', touches: [] },
    { action: 'finaleSecond', libelle: 'Finale : faire chanter le 2e finaliste', touches: [] },
    { action: 'finaleFin', libelle: 'Finale : terminer', touches: [] },
    { action: 'ouvrirEcran', libelle: 'Ouvrir un écran de sortie', touches: ['F2'] }
  ];

  /*
   * Touches refusées, avec la raison : le navigateur ou Windows ne les
   * laissent pas à la page, ou elles servent déjà partout dans l'application.
   */
  const REFUSEES = {
    'Ctrl+W': 'ferme l\'onglet du navigateur',
    'Ctrl+Maj+W': 'ferme la fenêtre du navigateur',
    'Ctrl+T': 'ouvre un onglet du navigateur',
    'Ctrl+Maj+T': 'rouvre un onglet du navigateur',
    'Ctrl+N': 'ouvre une fenêtre du navigateur',
    'Ctrl+Maj+N': 'ouvre une fenêtre de navigation privée',
    'Ctrl+Tab': 'change d\'onglet',
    'Ctrl+Maj+Tab': 'change d\'onglet',
    'Alt+F4': 'ferme la fenêtre (Windows)',
    'Alt+Tab': 'change de fenêtre (Windows)',
    F11: 'plein écran du navigateur',
    F12: 'outils de développement du navigateur',
    'Ctrl+Maj+I': 'outils de développement du navigateur',
    'Ctrl+Maj+J': 'outils de développement du navigateur',
    'Échap': 'ferme les fenêtres de l\'application et quitte le plein écran',
    Tab: 'passe d\'un bouton ou d\'une case à l\'autre',
    'Maj+Tab': 'passe d\'un bouton ou d\'une case à l\'autre'
  };

  /** La touche peut-elle servir de raccourci ? */
  function verifier(touche) {
    if (!touche || typeof touche !== 'string') return { ok: false, raison: 'aucune touche' };
    if (REFUSEES[touche]) return { ok: false, raison: touche + ' ' + REFUSEES[touche] + ' : elle ne peut pas servir de raccourci.' };
    return { ok: true, raison: '' };
  }

  /** Table par défaut. */
  function creer() {
    const t = {};
    ACTIONS.forEach((a) => { t[a.action] = a.touches.slice(); });
    return t;
  }

  function copier(table) {
    const t = {};
    ACTIONS.forEach((a) => { t[a.action] = (table[a.action] || []).slice(); });
    return t;
  }

  /**
   * Table sûre à partir d'une table enregistrée : actions inconnues retirées,
   * actions manquantes remises par défaut, touches refusées et doublons ôtés
   * (une touche ne sert qu'à la première action qui la porte).
   */
  function normaliser(source) {
    const s = source && typeof source === 'object' ? source : {};
    const deja = {};
    const t = {};
    ACTIONS.forEach((a) => {
      const liste = Array.isArray(s[a.action]) ? s[a.action] : a.touches;
      t[a.action] = [];
      liste.forEach((touche) => {
        if (typeof touche !== 'string' || !verifier(touche).ok || deja[touche]) return;
        deja[touche] = true;
        t[a.action].push(touche);
      });
    });
    return t;
  }

  /** L'action d'une touche, ou null. */
  function actionDe(table, touche) {
    const a = ACTIONS.find((x) => (table[x.action] || []).indexOf(touche) >= 0);
    return a ? a.action : null;
  }

  /**
   * Donne une touche à une action.
   * @param {object} options  remplacer : la touche remplace celles de l'action
   *   (sinon elle s'ajoute) ; forcer : si la touche sert à une autre action,
   *   elle lui est retirée (« Remplacer ») au lieu d'être refusée.
   * @returns {{ok: boolean, table: object, conflit: (string|null), raison: string}}
   *   la table d'origine n'est jamais modifiée.
   */
  function attribuer(table, action, touche, options) {
    const o = options || {};
    const v = verifier(touche);
    if (!v.ok) return { ok: false, table, conflit: null, raison: v.raison };
    const autre = actionDe(table, touche);
    if (autre && autre !== action && !o.forcer) {
      return { ok: false, table, conflit: autre, raison: touche + ' sert déjà à « ' + libelle(autre) + ' ».' };
    }
    const t = copier(table);
    if (autre && autre !== action) t[autre] = t[autre].filter((x) => x !== touche);
    if (o.remplacer) t[action] = [touche];
    else if (t[action].indexOf(touche) < 0) t[action].push(touche);
    return { ok: true, table: t, conflit: null, raison: '' };
  }

  /** Retire une touche d'une action (nouvelle table). */
  function retirer(table, action, touche) {
    const t = copier(table);
    t[action] = t[action].filter((x) => x !== touche);
    return t;
  }

  /** Libellé d'une action. */
  function libelle(action) {
    const a = ACTIONS.find((x) => x.action === action);
    return a ? a.libelle : action;
  }

  Paroles.tableRaccourcis = { ACTIONS, REFUSEES, creer, normaliser, verifier, actionDe, attribuer, retirer, libelle };
})(typeof globalThis !== 'undefined' ? globalThis : window);
