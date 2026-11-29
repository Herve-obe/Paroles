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
 * Retours d'essai des 0.4.0 et 0.4.1 : le candidat et les points se
 * choisissent d'abord, pour la chanson qui va être jouée, indépendamment
 * des chansons ; la conduite est classée par thème (ordre choisi à la main
 * dans un thème) et filtrable par thème ; les noms des candidats se modifient.
 */
(function () {
  'use strict';
  const { groupe, test, egal, vrai, faux } = globalThis.Tests;
  const P = globalThis.Paroles;
  const emission = P.emission;

  /** Émission avec des chansons de thèmes mélangés, dans l'ordre d'import. */
  function melangee() {
    const em = emission.creer();
    [['A', 'Rock'], ['B', 'Années 80'], ['C', ''], ['D', 'Rock'], ['E', 'Années 80']]
      .forEach(([titre, theme]) => emission.ajouterChanson(em, P.chanson.creer({ id: titre, titre, theme })));
    return em;
  }

  groupe('Conduite classée par thème', () => {
    test('les thèmes sont rangés par ordre alphabétique, « sans thème » à la fin', () => {
      egal(emission.themes(melangee()), ['Années 80', 'Rock']);
      egal(emission.ordreAffiche(melangee()), ['B', 'E', 'A', 'D', 'C']);
    });

    test('dans un thème, l\'ordre est celui choisi à la main', () => {
      const em = melangee();
      vrai(emission.deplacer(em, 'D', -1), 'D monte au-dessus de A (même thème)');
      egal(emission.ordreAffiche(em), ['B', 'E', 'D', 'A', 'C']);
    });

    test('on ne peut pas monter la première chanson d\'un thème ni descendre la dernière', () => {
      const em = melangee();
      faux(emission.deplacer(em, 'B', -1));
      faux(emission.deplacer(em, 'E', 1));
      faux(emission.deplacer(em, 'C', 1));
    });

    test('filtre par thème ; « » pour tous les thèmes ; « (sans) » pour les chansons sans thème', () => {
      egal(emission.ordreAffiche(melangee(), 'Rock'), ['A', 'D']);
      egal(emission.ordreAffiche(melangee(), ''), ['B', 'E', 'A', 'D', 'C']);
      egal(emission.ordreAffiche(melangee(), emission.SANS_THEME), ['C']);
    });

    test('chanson précédente et suivante dans l\'ordre affiché (et le filtre)', () => {
      egal(emission.voisine(melangee(), 'E', 1), 'A');
      egal(emission.voisine(melangee(), 'A', 1, 'Rock'), 'D');
      egal(emission.voisine(melangee(), 'D', 1, 'Rock'), null);
      egal(emission.voisine(melangee(), null, 1, 'Rock'), 'A');
    });
  });

  groupe('Candidat et points en jeu', () => {
    test('par défaut : candidat 1, 10 points (plus de « Non précisés », retour d\'essai 0.4.3)', () => {
      egal(emission.enJeu(emission.creer()), { candidat: 1, categorie: '10', points: 0 });
    });

    test('on choisit d\'abord le candidat et les points, puis la chanson', () => {
      const em = melangee();
      emission.definirEnJeu(em, { candidat: 2, categorie: '40' });
      egal(emission.enJeu(em), { candidat: 2, categorie: '40', points: 0 });
      emission.noterJeu(em, 'A');
      egal(emission.attribution(em, 'A'), { candidat: 2, categorie: '40', points: 40 }, 'notés avec la chanson jouée');
      egal(emission.attribution(em, 'B'), null, 'rien pour une chanson pas encore jouée');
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

    test('un candidat retiré alors qu\'il était en jeu : le candidat 1 le remplace', () => {
      const em = emission.creer();
      emission.definirEnJeu(em, { candidat: 2, categorie: '20' });
      emission.definirCandidats(em, ['Léa']);
      egal(emission.enJeu(em).candidat, 1);
    });
  });
})();
