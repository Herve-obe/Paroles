/*
 * Tests du lot 8, version 0.8.3 : police des éléments de l'incrustation
 * (bandeau des paroles, scores, noms) : police de l'application, police
 * importée (TTF, OTF, WOFF, WOFF2) ou police installée sur le PC ; gras et
 * italique (demande du formateur du 16 décembre 2026, en attendant la
 * charte de l'équipe des visuels).
 */
if (typeof require === 'function') require('../charger-noyau.js');

(function () {
  'use strict';
  const { groupe, test, egal, vrai, faux } = globalThis.Tests;
  const P = globalThis.Paroles;
  const H = P.habillage;

  const WOFF2 = 'data:font/woff2;base64,d09GMgABAAAAAA==';
  const police = { empreinte: H.empreinte(WOFF2), nom: 'Charte Bold', octets: 10, format: 'woff2' };
  const octets = (texte) => Array.from(texte).map((c) => c.charCodeAt(0));

  groupe('Lot 8 (0.8.3) : police des éléments de l\'incrustation', () => {
    test('par défaut : police de l\'application, en gras, sans italique (l\'aspect des versions précédentes)', () => {
      const h = H.creer();
      ['bandeau', 'scores', 'noms'].forEach((k) => {
        egal(h[k].police, { type: 'application' }, k);
        egal([h[k].gras, h[k].italique], [true, false], k);
      });
      egal(h.polices, [], 'aucune police importée');
    });

    test('préférences de la 0.8.2 (sans police) : rien ne change à l\'écran', () => {
      const ancien = H.creer();
      ['bandeau', 'scores', 'noms'].forEach((k) => { delete ancien[k].police; delete ancien[k].gras; delete ancien[k].italique; });
      delete ancien.polices;
      egal(H.normaliser(ancien), H.creer());
    });

    test('format reconnu par les premiers octets du fichier, pas par son nom', () => {
      egal(H.formatPolice([0, 1, 0, 0, 9]), 'ttf');
      egal(H.formatPolice(octets('true')), 'ttf');
      egal(H.formatPolice(octets('OTTO')), 'otf');
      egal(H.formatPolice(octets('wOFF')), 'woff');
      egal(H.formatPolice(octets('wOF2')), 'woff2');
      egal(H.formatPolice(octets('ttcf')), null, 'collection de polices refusée');
      egal(H.formatPolice([0x89, 0x50, 0x4e, 0x47]), null, 'une image PNG renommée en .ttf');
      egal(H.formatPolice([0, 1]), null, 'fichier trop court');
    });

    test('vérification avant import : format, poids, nombre de polices', () => {
      vrai(H.verifierPolice({ format: 'woff2', octets: 80000, nombre: 0 }).ok);
      const format = H.verifierPolice({ format: null, octets: 80000, nombre: 0 });
      faux(format.ok);
      vrai(/TTF, OTF, WOFF ou WOFF2/.test(format.message), format.message);
      const lourde = H.verifierPolice({ format: 'ttf', octets: 2500000, nombre: 0 });
      faux(lourde.ok);
      vrai(/2,5 Mo/.test(lourde.message) && /2 Mo au plus/.test(lourde.message), lourde.message);
      vrai(H.verifierPolice({ format: 'ttf', octets: 2000000, nombre: 0 }).ok, '2 Mo exactement : accepté');
      const trop = H.verifierPolice({ format: 'ttf', octets: 1000, nombre: H.LIMITES_POLICE.nombre });
      faux(trop.ok);
      vrai(/8 polices/.test(trop.message), trop.message);
    });

    test('nom affiché d\'une police importée : le nom du fichier sans son extension', () => {
      egal(H.nomPolice('Montserrat-Bold.ttf'), 'Montserrat-Bold');
      egal(H.nomPolice('charte.v2.WOFF2'), 'charte.v2');
      egal(H.nomPolice('.otf'), 'Police importée');
    });

    test('police d\'un élément : réglage abîmé ramené à la police de l\'application', () => {
      egal(H.normaliserPolice(null), { type: 'application' });
      egal(H.normaliserPolice({ type: 'importee', empreinte: 'pas une empreinte' }), { type: 'application' });
      egal(H.normaliserPolice({ type: 'importee', empreinte: police.empreinte, nom: 'Charte Bold' }), { type: 'importee', empreinte: police.empreinte, nom: 'Charte Bold' });
      egal(H.normaliserPolice({ type: 'pc', nom: '  Arial Black ' }), { type: 'pc', nom: 'Arial Black' });
      egal(H.normaliserPolice({ type: 'pc', nom: 'Arial"; color: red' }), { type: 'pc', nom: 'Arial color red' }, 'guillemets et signes du CSS retirés');
      egal(H.normaliserPolice({ type: 'pc', nom: '   ' }), { type: 'application' });
      egal(H.normaliserPolice({ type: 'pc', nom: 'x'.repeat(200) }).nom.length, 80);
    });

    test('polices importées : liste gardée (8 au plus, sans doublon) ; un élément dont la police a été retirée revient à celle de l\'application', () => {
      const liste = [police, police, { empreinte: 'abc' }].concat(Array.from({ length: 10 }, (_, i) => ({ empreinte: '0000000' + (i % 10) + '-' + (i + 1), nom: 'P' + i, octets: 1, format: 'ttf' })));
      const h = H.normaliser({ polices: liste, noms: { police: { type: 'importee', empreinte: police.empreinte, nom: 'x' } }, scores: { police: { type: 'importee', empreinte: '12345678-9' } } });
      egal(h.polices.length, 8);
      egal(h.polices[0], police);
      egal(h.noms.police, { type: 'importee', empreinte: police.empreinte, nom: 'Charte Bold' }, 'le nom suit celui de la liste');
      egal(h.scores.police, { type: 'application' }, 'police absente de la liste');
    });

    test('famille CSS : l\'application, une police importée (nom interne sûr) ou une police installée, avec repli', () => {
      vrai(/^"Atkinson Hyperlegible"/.test(H.famillePolice({ type: 'application' })));
      egal(H.famillePolice({ type: 'importee', empreinte: police.empreinte }), '"' + H.nomInternePolice(police.empreinte) + '", "Atkinson Hyperlegible", sans-serif');
      egal(H.nomInternePolice(police.empreinte), 'Paroles-police-' + police.empreinte);
      egal(H.famillePolice({ type: 'pc', nom: 'Arial Black' }), '"Arial Black", "Atkinson Hyperlegible", sans-serif');
    });

    test('styles : police, graisse et italique posés sur le texte du bandeau, des scores et des noms', () => {
      const h = H.normaliser({
        polices: [police],
        bandeau: { police: { type: 'pc', nom: 'Impact' }, gras: false },
        noms: { police: { type: 'importee', empreinte: police.empreinte }, italique: true }
      });
      const b = H.styles(h.bandeau, null, '#000000').texte;
      egal([b.fontFamily, b.fontWeight, b.fontStyle], ['"Impact", "Atkinson Hyperlegible", sans-serif', '400', 'normal']);
      const n = H.stylesElement(h.noms, null, 0).texte;
      egal([n.fontWeight, n.fontStyle], ['700', 'italic']);
      vrai(n.fontFamily.indexOf('Paroles-police-' + police.empreinte) > 0);
      const s = H.stylesElement(h.scores, null, 1).texte;
      vrai(/^"Atkinson Hyperlegible"/.test(s.fontFamily));
    });

    test('fichier d\'émission : les polices importées voyagent avec les images ; une police abîmée est ignorée', () => {
      const S = P.sauvegarde;
      const prefs = P.preferences.creer();
      prefs.habillage.polices = [police];
      const texte = S.versFichier(P.emission.creer('Essai'), prefs, '0.8.3', new Date(2027, 0, 16), { [police.empreinte]: WOFF2, 'abcdef01-3': 'data:font/ttf;base64,AAA=' });
      const lu = S.lireFichier(texte);
      vrai(lu.ok);
      egal(Object.keys(lu.images), [police.empreinte]);
      egal(lu.preferences.habillage.polices, [police]);
    });
  });
})();
