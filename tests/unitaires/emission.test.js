/*
 * Tests de l'émission et de la conduite (sections 3.1 et 10) : ordre des
 * chansons, état (à venir, en cours, jouée), candidats.
 */
if (typeof require === 'function') require('../charger-noyau.js');

(function () {
  'use strict';
  const { groupe, test, egal, vrai, faux } = globalThis.Tests;
  const P = globalThis.Paroles;
  const emission = P.emission;

  /** Émission avec trois chansons A, B, C. */
  function troisChansons() {
    const em = emission.creer();
    ['A', 'B', 'C'].forEach((titre) => emission.ajouterChanson(em, P.chanson.creer({ id: titre, titre })));
    return em;
  }
  const titres = (em) => em.chansons.map((c) => c.titre);

  groupe('Émission (sections 10 et 12)', () => {
    test('une nouvelle émission a le schéma 1, le nom « Paroles » et 2 candidats', () => {
      const em = emission.creer();
      egal(em.schema, 1);
      egal(em.nom, 'Paroles');
      egal(em.candidats, ['Candidat 1', 'Candidat 2']);
      egal(em.chansons, []);
    });

    test('le nom d\'un candidat se retrouve par son numéro', () => {
      const em = emission.creer();
      egal(emission.nomCandidat(em, 2), 'Candidat 2');
      egal(emission.nomCandidat(em, 4), 'Candidat 4');
    });
  });

  groupe('Conduite (section 3.1)', () => {
    test('les chansons sont ajoutées à la fin, à l\'état « à venir »', () => {
      const em = troisChansons();
      egal(titres(em), ['A', 'B', 'C']);
      egal(emission.etat(em, 'B'), 'a_venir');
    });

    test('« Monter » et « Descendre » déplacent une chanson', () => {
      const em = troisChansons();
      vrai(emission.deplacer(em, 'C', -1));
      egal(titres(em), ['A', 'C', 'B']);
      vrai(emission.deplacer(em, 'A', 1));
      egal(titres(em), ['C', 'A', 'B']);
    });

    test('on ne peut pas monter la première ni descendre la dernière', () => {
      const em = troisChansons();
      faux(emission.deplacer(em, 'A', -1));
      faux(emission.deplacer(em, 'C', 1));
      egal(titres(em), ['A', 'B', 'C']);
    });

    test('« Supprimer » retire la chanson et son état', () => {
      const em = troisChansons();
      vrai(emission.supprimerChanson(em, 'B'));
      egal(titres(em), ['A', 'C']);
      egal(em.suivi.B, undefined);
    });

    test('« Modifier » remplace la chanson au même endroit et garde son état', () => {
      const em = troisChansons();
      emission.definirEtat(em, 'B', 'jouee');
      emission.remplacerChanson(em, P.chanson.creer({ id: 'B', titre: 'B modifiée' }));
      egal(titres(em), ['A', 'B modifiée', 'C']);
      egal(emission.etat(em, 'B'), 'jouee');
    });

    test('chanson précédente et suivante dans la conduite', () => {
      const em = troisChansons();
      egal(emission.voisine(em, 'B', 1), 'C');
      egal(emission.voisine(em, 'B', -1), 'A');
      egal(emission.voisine(em, 'C', 1), null);
      egal(emission.voisine(em, 'A', -1), null);
      egal(emission.voisine(em, null, 1), 'A');
    });

    test('les états possibles sont à venir, en cours, jouée', () => {
      const em = troisChansons();
      emission.definirEtat(em, 'A', 'en_cours');
      egal(emission.etat(em, 'A'), 'en_cours');
      egal(emission.LIBELLES_ETAT.en_cours, 'en cours');
      egal(emission.LIBELLES_ETAT.jouee, 'jouée');
    });
  });
})();

/*
 * Retour d'essai de la 0.4.0 : le candidat et les points se choisissent
 * dans la conduite, à part de la chanson ; les noms des candidats se
 * modifient.
 */
(function () {
  'use strict';
  const { groupe, test, egal, vrai } = globalThis.Tests;
  const P = globalThis.Paroles;
  const emission = P.emission;

  groupe('Candidat et points dans la conduite', () => {
    test('à l\'ajout, la chanson reprend le candidat et les points de son fichier', () => {
      const em = emission.creer();
      emission.ajouterChanson(em, P.chanson.creer({ id: 'A', titre: 'A', candidat: 2, categorie: '40' }));
      egal(emission.attribution(em, 'A'), { candidat: 2, categorie: '40' });
    });

    test('le candidat et les points se changent dans la conduite, sans toucher à la chanson', () => {
      const em = emission.creer();
      const chanson = P.chanson.creer({ id: 'A', titre: 'A' });
      emission.ajouterChanson(em, chanson);
      emission.definirAttribution(em, 'A', { candidat: 2, categorie: 'finale' });
      egal(emission.attribution(em, 'A'), { candidat: 2, categorie: 'finale' });
      egal(chanson.candidat, 1);
    });

    test('modifier la chanson dans l\'éditeur garde le candidat et les points choisis', () => {
      const em = emission.creer();
      emission.ajouterChanson(em, P.chanson.creer({ id: 'A', titre: 'A' }));
      emission.definirAttribution(em, 'A', { candidat: 2, categorie: '30' });
      emission.remplacerChanson(em, P.chanson.creer({ id: 'A', titre: 'A modifiée' }));
      egal(emission.attribution(em, 'A'), { candidat: 2, categorie: '30' });
    });

    test('les noms des candidats se modifient (1 à 4 candidats, nom vide = nom par défaut)', () => {
      const em = emission.creer();
      emission.definirCandidats(em, [' Léa ', '', 'Tom']);
      egal(em.candidats, ['Léa', 'Candidat 2', 'Tom']);
      emission.definirCandidats(em, ['a', 'b', 'c', 'd', 'e']);
      egal(em.candidats.length, 4);
      emission.definirCandidats(em, []);
      egal(em.candidats, ['Candidat 1']);
    });

    test('un candidat retiré : ses chansons passent au candidat 1', () => {
      const em = emission.creer();
      emission.ajouterChanson(em, P.chanson.creer({ id: 'A', titre: 'A' }));
      emission.definirAttribution(em, 'A', { candidat: 2, categorie: '20' });
      emission.definirCandidats(em, ['Léa']);
      egal(emission.attribution(em, 'A').candidat, 1);
      vrai(true);
    });
  });
})();
