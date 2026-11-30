/*
 * Tests du lot 6 : préférences (section 11), raccourcis modifiables (11.1),
 * sauvegarde automatique et fichier d'émission (12), journal .csv (12, décision 23).
 */
if (typeof require === 'function') require('../charger-noyau.js');

(function () {
  'use strict';
  const { groupe, test, egal, vrai, faux } = globalThis.Tests;
  const P = globalThis.Paroles;

  groupe('Préférences (section 11)', () => {
    const prefs = P.preferences.creer();

    test('valeurs par défaut du tableau de la section 11', () => {
      egal(prefs.nomEmission, undefined, 'le nom appartient à l\'émission, pas aux préférences (retour d\'essai 0.6.1)');
      egal(prefs.elements, {
        nomEmission: true, artisteTitre: true, themeTitre: false, candidatTitre: false,
        ligneSuivante: true, aideMemoire: true, apercus: true
      });
      egal(prefs.jokers, { deuxMots: 1, troisPropositions: 1 });
      egal(prefs.ecrans, [{ mode: 'prompteur' }, { mode: 'incrustation' }]);
      egal(prefs.nbLignes, { prompteur: 2, incrustation: 1 });
      egal(prefs.taille, { mode: 'auto', pourcent: 100 });
      egal(prefs.codeFond, 'noir');
      egal(prefs.fondBandeau, '#14213d');
      egal(prefs.couleurs, { propose: '#ffd60a', bloque: '#3a8dff', juste: '#2fbf5b', faux: '#ef3b36' });
      egal(prefs.fonduTitre, 0.6);
      egal(prefs.defilement, 0.35);
      egal(prefs.rejouerJokers, 'rendre');
      egal(prefs.accents, 'tolerant');
    });

    test('valeurs hors limites ramenées dans les bornes', () => {
      const p = P.preferences.normaliser({
        jokers: { deuxMots: 9, troisPropositions: -2 },
        nbLignes: { prompteur: 7, incrustation: 0 },
        fonduTitre: 5, defilement: -1,
        taille: { mode: 'fixe', pourcent: 400 },
        accents: 'n\'importe', rejouerJokers: 'x',
        ecrans: [{ mode: 'incrustation' }, { mode: 'bizarre' }]
      });
      egal(p.jokers, { deuxMots: 5, troisPropositions: 0 });
      egal(p.nbLignes, { prompteur: 3, incrustation: 1 });
      egal(p.fonduTitre, 2);
      egal(p.defilement, 0);
      egal(p.taille, { mode: 'fixe', pourcent: 150 });
      egal(p.accents, 'tolerant');
      egal(p.rejouerJokers, 'rendre');
      egal(p.ecrans, [{ mode: 'incrustation' }, { mode: 'incrustation' }], 'mode inconnu : celui par défaut de l\'écran 2');
    });

    test('préférences anciennes ou partielles : complétées par les valeurs par défaut', () => {
      const p = P.preferences.normaliser({ accents: 'strict', elements: { aideMemoire: false } });
      egal(p.accents, 'strict');
      egal(p.elements.aideMemoire, false);
      egal(p.elements.nomEmission, true);
      egal(p.jokers, { deuxMots: 1, troisPropositions: 1 });
    });

    test('couleurs : seules les couleurs #rrggbb sont gardées ; le fond d\'incrustation suit son code', () => {
      const p = P.preferences.normaliser({ couleurs: { juste: '#00FF00', faux: 'rouge' }, codeFond: 'magenta', fondBandeau: '#123456' });
      egal(p.couleurs.juste, '#00ff00');
      egal(p.couleurs.faux, '#ef3b36');
      egal(p.fondIncrustation, '#ff00ff');
      egal(p.fondBandeau, '#123456', 'le fond du bandeau réglé à la main est gardé');
      egal(P.preferences.normaliser({ fondBandeau: 'pas une couleur' }).fondBandeau, '#14213d');
    });

    test('ancienne préférence « nom de l\'émission » : ignorée', () => {
      egal(P.preferences.normaliser({ nomEmission: 'Ancien nom' }).nomEmission, undefined);
    });

    test('nom d\'une nouvelle émission : « Émission JJ/MM » (retour d\'essai 0.6.1)', () => {
      egal(P.emission.nomParDefaut(new Date(2027, 0, 16)), 'Émission 16/01');
      egal(P.emission.nomParDefaut(new Date(2026, 11, 3)), 'Émission 03/12');
    });

    test('nom de l\'émission : vide = nom par défaut du jour, 60 caractères au plus', () => {
      const em = P.emission.creer();
      P.emission.renommer(em, '   ', new Date(2027, 0, 16));
      egal(em.nom, 'Émission 16/01');
      P.emission.renommer(em, 'x'.repeat(80));
      egal(em.nom.length, 60);
    });
  });

  groupe('Écran titre : éléments affichés (section 11, décision 26)', () => {
    const chanson = P.chanson.creer({ titre: 'Le café du port', artiste: 'Les Marées', theme: 'Mer', lignes: P.chanson.analyserTexte('a [b]').lignes });
    const jeu = P.jeu.appliquer(P.jeu.creer(), chanson, 'afficherTitre');
    const titre = (elements) => P.affichage.calculer({ chanson, jeu, nbLignes: 2, noir: false, elements, candidat: 'Léa' });

    test('par défaut : titre et artiste, sans thème ni candidat', () => {
      egal(titre(P.preferences.creer().elements), { noir: false, type: 'titre', titre: 'Le café du port', artiste: 'Les Marées', theme: '', candidat: '' });
    });

    test('thème et nom du candidat activés ; artiste désactivé', () => {
      const a = titre({ artisteTitre: false, themeTitre: true, candidatTitre: true });
      egal([a.artiste, a.theme, a.candidat], ['', 'Mer', 'Léa']);
    });
  });

  groupe('Raccourcis modifiables (section 11.1)', () => {
    const R = P.tableRaccourcis;

    test('table par défaut : celle de la section 11.1', () => {
      const t = R.creer();
      egal(t.ligneSuivante, ['Espace', 'Flèche droite']);
      egal(t.reveler, ['R']);
      egal(t.corriger, ['Maj+R']);
      egal(t.noir, ['F1']);
      egal(R.actionDe(t, 'Ctrl+Z'), 'annuler');
      egal(R.actionDe(t, 'F13'), null);
    });

    test('changer la touche d\'une action', () => {
      const r = R.attribuer(R.creer(), 'reveler', 'F13', { remplacer: true });
      egal(r.ok, true);
      egal(r.table.reveler, ['F13']);
      egal(R.actionDe(r.table, 'R'), null, 'l\'ancienne touche est libérée');
    });

    test('ajouter une seconde touche à une action', () => {
      const r = R.attribuer(R.creer(), 'noir', 'F14', { remplacer: false });
      egal(r.table.noir, ['F1', 'F14']);
    });

    test('touche déjà utilisée : signalée, sans rien changer', () => {
      const t = R.creer();
      const r = R.attribuer(t, 'reveler', 'F1', { remplacer: true });
      egal(r.ok, false);
      egal(r.conflit, 'noir');
      egal(t.reveler, ['R'], 'table d\'origine intacte');
    });

    test('touche déjà utilisée : « Remplacer » la retire de l\'autre action', () => {
      const r = R.attribuer(R.creer(), 'reveler', 'F1', { remplacer: true, forcer: true });
      egal(r.ok, true);
      egal(r.table.reveler, ['F1']);
      egal(r.table.noir, []);
    });

    test('combinaisons que le navigateur ou Windows ne laissent pas intercepter : refusées', () => {
      ['Ctrl+W', 'Ctrl+T', 'Ctrl+N', 'Ctrl+Tab', 'Alt+F4', 'F11', 'Ctrl+Maj+T', 'Échap', 'Tab'].forEach((t) => {
        const v = R.verifier(t);
        faux(v.ok, t);
        vrai(v.raison.length > 0, t);
      });
      vrai(R.verifier('F13').ok);
      vrai(R.verifier('Ctrl+Maj+F5').ok);
    });

    test('retirer une touche ; rétablir les touches par défaut', () => {
      const t = R.retirer(R.creer(), 'ligneSuivante', 'Espace');
      egal(t.ligneSuivante, ['Flèche droite']);
      egal(R.creer().ligneSuivante, ['Espace', 'Flèche droite']);
    });

    test('table enregistrée abîmée ou ancienne : complétée, doublons et touches refusées retirés', () => {
      const t = R.normaliser({ reveler: ['F13', 'F13'], noir: ['Ctrl+W'], inconnue: ['X'], corriger: 'pas une liste' });
      egal(t.reveler, ['F13']);
      egal(t.noir, []);
      egal(t.corriger, ['Maj+R']);
      egal(t.inconnue, undefined);
    });

    test('une même touche ne peut servir qu\'à une action', () => {
      const t = R.normaliser({ reveler: ['F13'], corriger: ['F13'] });
      egal(t.reveler, ['F13']);
      egal(t.corriger, []);
    });
  });

  groupe('Journal (section 12, décision 23)', () => {
    const J = P.journal;
    const date = new Date(2027, 0, 16, 14, 3, 7, 45);

    test('heure au format HH:MM:SS.mmm, date au format JJ/MM/AAAA', () => {
      egal(J.heure(date), '14:03:07.045');
      egal(J.date(date), '16/01/2027');
    });

    test('export .csv : point-virgule, UTF-8 avec BOM, en-tête', () => {
      let j = J.creer();
      j = J.ajouter(j, { evenement: 'Chanson lancée', chanson: 'Le café ; du port', candidat: 'Léa', detail: 'dit "oui"' }, date);
      const csv = J.versCsv(j);
      egal(csv.charAt(0), '﻿');
      const lignes = csv.slice(1).split('\r\n');
      egal(lignes[0], 'Date;Heure;Chanson;Candidat;Événement;Détail');
      egal(lignes[1], '16/01/2027;14:03:07.045;"Le café ; du port";Léa;Chanson lancée;"dit ""oui"""');
    });

    test('le journal garde les 5000 derniers événements', () => {
      let j = J.creer();
      for (let i = 0; i < 5003; i += 1) j = J.ajouter(j, { evenement: 'E' + i }, date);
      egal(j.length, 5000);
      egal(j[0].evenement, 'E3');
    });

    const chanson = P.chanson.creer({
      titre: 'Essai',
      faux1: 'a b c d', faux2: 'e f g h',
      lignes: P.chanson.analyserTexte('ligne un\nmoi [tous les soirs],\n[été] comme hiver').lignes
    });
    const etat = (actions) => actions.reduce((e, a) => P.jeu.appliquer(e, chanson, a), P.jeu.creer());
    const evts = (avant, action) => J.evenementsDeLAction(etat(avant), etat(avant.concat([action])), action, chanson, { accents: 'tolerant', points: 20 })
      .map((e) => e.evenement + (e.detail ? ' : ' + e.detail : ''));

    test('chanson lancée, passage à trou, joker, proposition bloquée, résultat', () => {
      egal(evts([], 'commencer'), ['Chanson lancée']);
      egal(evts(['commencer'], 'ligneSuivante'), ['Passage à trou']);
      egal(evts(['commencer', 'ligneSuivante'], 'ligneSuivante'), []);
      egal(evts(['commencer', 'ligneSuivante'], 'saisir'), ['Saisie de la proposition']);
      egal(evts(['commencer', 'ligneSuivante', 'saisir'], { type: 'jokerDeuxMots', mots: [], candidat: 1 }), ['Joker « 2 mots » : tous les']);
      egal(evts(['commencer', 'ligneSuivante', 'saisir'], { type: 'jokerTroisPropositions', ordre: [1, 0, 2], candidat: 1 }), ['Joker « 3 propositions »']);
      egal(evts(['commencer', 'ligneSuivante', 'saisir'], { type: 'bloquer', mots: ['tous', 'les', 'soirs', 'ete'] }), ['Proposition bloquée : tous les soirs ete']);
      egal(evts(['commencer', 'ligneSuivante', 'saisir', { type: 'bloquer', mots: ['tous', 'les', 'soirs', 'ete'] }], 'reveler'), ['Résultat révélé : bonne réponse (20 points)']);
      egal(evts(['commencer', 'ligneSuivante', 'saisir', { type: 'bloquer', mots: ['x', '', '', ''] }], 'reveler'), ['Résultat révélé : mauvaise réponse']);
    });

    test('un passage à trou atteint en sautant la ligne d\'avant est aussi noté', () => {
      egal(evts(['commencer', 'ligneSuivante', 'lignePrecedente'], 'ligneSuivante'), ['Passage à trou']);
    });

    test('les simples lignes ne sont pas notées (le journal reste lisible)', () => {
      egal(evts(['commencer', 'ligneSuivante', 'ligneSuivante'], 'ligneSuivante'), []);
    });
  });

  groupe('Sauvegarde et fichier d\'émission (section 12)', () => {
    const S = P.sauvegarde;
    function emission() {
      const em = P.emission.creer();
      P.emission.ajouterChanson(em, P.chanson.creer({ id: 'A', titre: 'Essai', lignes: P.chanson.analyserTexte('moi [ici]').lignes }));
      P.emission.definirCandidats(em, ['Léa', 'Tom']);
      return em;
    }

    test('fichier d\'émission : schéma 1, chansons, conduite, candidats, jokers, préférences', () => {
      const em = emission();
      P.emission.noterJokers(em, 'A', { jokers: { deuxMots: { candidat: 2 } } });
      const prefs = P.preferences.creer();
      prefs.accents = 'strict';
      const texte = S.versFichier(em, prefs, '0.6.0', new Date(2027, 0, 16));
      const lu = S.lireFichier(texte);
      vrai(lu.ok, JSON.stringify(lu.erreurs));
      egal(JSON.parse(texte).schema, 1);
      egal(lu.emission.chansons[0].titre, 'Essai');
      egal(lu.emission.candidats, ['Léa', 'Tom']);
      egal(P.emission.jokersRestants(lu.emission, 2, lu.preferences.jokers).deuxMots, 0);
      egal(lu.preferences.accents, 'strict');
    });

    test('fichier illisible, d\'une autre application ou d\'un schéma inconnu : refusé avec un message', () => {
      faux(S.lireFichier('pas du json').ok);
      faux(S.lireFichier('{"schema":1,"application":"Autre"}').ok);
      const futur = S.lireFichier(JSON.stringify({ schema: 99, application: 'Paroles', emission: {} }));
      faux(futur.ok);
      vrai(futur.erreurs[0].indexOf('schéma') >= 0);
    });

    test('fichier sans préférences : préférences par défaut', () => {
      const lu = S.lireFichier(JSON.stringify({ schema: 1, application: 'Paroles', emission: emission() }));
      vrai(lu.ok);
      egal(lu.preferences, null, 'les préférences en cours sont gardées');
    });

    test('sauvegarde automatique : chanson en cours, déroulé, cases tapées, historique', () => {
      const em = emission();
      const c = em.chansons[0];
      const jeu = ['commencer', 'saisir'].reduce((e, a) => P.jeu.appliquer(e, c, a), P.jeu.creer());
      const texte = S.versInstantane({ emission: em, courante: 'A', jeu, historique: [P.jeu.creer()], cases: ['ic'], focus: 0, noir: true, filtreTheme: '' }, new Date(2027, 0, 16, 14, 0));
      const r = S.lireInstantane(texte);
      vrai(r.ok);
      egal(r.courante, 'A');
      egal(r.jeu.phase, 'saisie');
      egal(r.cases, ['ic']);
      egal(r.focus, 0, 'la case où l\'on tapait (retour d\'essai 0.6.0 : Ctrl+Z après la reprise)');
      egal(r.historique.length, 1);
      egal(r.noir, true);
      egal(r.emission.chansons[0].titre, 'Essai');
    });

    test('sauvegarde abîmée : ignorée sans planter', () => {
      faux(S.lireInstantane('{').ok);
      faux(S.lireInstantane(null).ok);
    });

    test('une sauvegarde vaut la peine d\'être reprise s\'il y a des chansons ou une chanson en cours', () => {
      vrai(S.aReprendre({ emission: emission(), courante: null }));
      faux(S.aReprendre({ emission: P.emission.creer(), courante: null }));
    });

    test('empreinte : change quand l\'émission change (rappel « non enregistrée »)', () => {
      const em = emission();
      const avant = S.empreinte(em);
      egal(S.empreinte(em), avant);
      P.emission.definirCandidats(em, ['Léa', 'Théo']);
      vrai(S.empreinte(em) !== avant);
    });

    test('nom de fichier proposé : nom de l\'émission et date', () => {
      egal(S.nomFichier('Paroles', new Date(2027, 0, 16)), 'Paroles 2027-01-16.json');
      egal(S.nomFichier('Émission : finale ?', new Date(2027, 0, 16)), 'Émission finale 2027-01-16.json');
      egal(S.nomFichier('Émission 16/01', new Date(2027, 0, 16)), 'Émission 16-01 2027-01-16.json', 'la barre oblique est interdite par Windows');
    });
  });
})();
