/*
 * Tests de l'interface, lot 5 : jokers « 2 mots » et « 2 propositions » (ex-« 3 propositions »),
 * compteurs par candidat, « Rejouer la chanson » ; demandes du formateur :
 * fichier à lancer « Paroles-app.html », sélection de plusieurs chansons
 * (Maj+clic, Ctrl+clic), suppression et export de plusieurs chansons.
 *
 * Critère de validation du lot 5 : « Jokers conformes aux sections 7 et 10 ».
 *
 * Nécessite Playwright : npm run test:interface
 */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright');

const APP = path.join(__dirname, '..', '..', 'app');
const PAGE = 'file://' + path.join(APP, 'Paroles-app.html');

/* Chansons d'essai (paroles inventées) : trou de 4 mots ; la fausse proposition 2 d'un ancien fichier est ignorée. */
function fichier(titre, options) {
  const o = options || {};
  return {
    name: titre + '.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from([
      '# titre: ' + titre,
      '# theme: ' + (o.theme || 'Essais'),
      o.sansFaux ? '' : '# faux1: tous les matins hiver',
      o.sansFaux ? '' : '# faux2: toutes ces nuits encore',
      'Première ligne du couplet',
      'Et moi [tous les soirs],',
      '[été] comme hiver',
      'La ligne après le trou'
    ].join('\n'))
  };
}

let navigateur;
let operateur;
let prompteur;
const erreurs = [];

function surveiller(page) {
  page.on('pageerror', (e) => erreurs.push(page.url() + ' : ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(page.url() + ' : ' + m.text()); });
}

const texteEcran = (fenetre) => fenetre.evaluate(() => Paroles.renduSortie.texteVisible(document.getElementById('scene')));
async function attendreTexte(fenetre, motif) {
  await fenetre.waitForFunction((m) => new RegExp(m).test(Paroles.renduSortie.texteVisible(document.getElementById('scene'))), motif.source);
}
const jokers = () => operateur.textContent('#jokers-restants');
const etape = () => operateur.textContent('#titre-etape');
const titres = () => operateur.$$eval('#liste-conduite li[data-id] .conduite-titre', (l) => l.map((x) => x.textContent));
const selection = () => operateur.$$eval('#liste-conduite li.selectionnee .conduite-titre', (l) => l.map((x) => x.textContent));

/** Charge la chanson n (ordre affiché) et va jusqu'à la saisie. */
async function jusquALaSaisie(n) {
  await operateur.click('#liste-conduite li[data-id] >> nth=' + n);
  await operateur.click('#btn-charger');
  if (await operateur.isVisible('#dialogue')) await operateur.click('#dialogue button:has-text("Changer de chanson")');
  await operateur.click('button[data-action="commencer"]');
  await operateur.click('button[data-action="ligneSuivante"]');
  await operateur.click('button[data-action="saisir"]');
}

before(async () => {
  navigateur = await chromium.launch({ channel: 'chromium' });
  const contexte = await navigateur.newContext({ viewport: { width: 1920, height: 1080 } });
  operateur = await contexte.newPage();
  surveiller(operateur);
  await operateur.goto(PAGE);
  await operateur.setInputFiles('#fichier-import', [fichier('Essai A'), fichier('Essai B'), fichier('Sans fausses', { sansFaux: true })]);
  await operateur.waitForSelector('#dialogue:not([hidden])'); // avertissement : fausse proposition absente
  await operateur.click('#dialogue button:has-text("OK")');
  const [fenetre] = await Promise.all([operateur.waitForEvent('popup'), operateur.click('#btn-ouvrir-ecran')]);
  prompteur = fenetre;
  surveiller(prompteur);
  await prompteur.waitForLoadState();
  await prompteur.setViewportSize({ width: 960, height: 540 });
});
after(async () => { await navigateur.close(); });

describe('Fichier à lancer (demande du formateur, lot 5)', () => {
  test('l\'écran opérateur s\'appelle Paroles-app.html ; index.html n\'existe plus', () => {
    assert.ok(fs.existsSync(path.join(APP, 'Paroles-app.html')));
    assert.equal(fs.existsSync(path.join(APP, 'index.html')), false);
  });
});

describe('Joker « 2 mots » (section 7.1)', () => {
  test('à la saisie : boutons de jokers avec le nombre restant du candidat en jeu', async () => {
    assert.equal(await jokers(), '« 2 mots » : 1 · « 2 propositions » : 1');
    await jusquALaSaisie(0);
    assert.equal((await operateur.textContent('button[data-action="jokerDeuxMots"]')).trim(), 'Joker 2 mots (1)');
    assert.equal(await operateur.isDisabled('button[data-action="jokerDeuxMots"]'), false);
  });

  test('les 2 premiers mots vides sont proposés ; l\'opérateur peut en choisir d\'autres', async () => {
    await operateur.fill('.case-mot[data-index="0"]', 'tous');
    await operateur.click('button[data-action="jokerDeuxMots"]');
    await operateur.waitForSelector('#dialogue:not([hidden])');
    const coches = () => operateur.$$eval('#dialogue input[type="checkbox"]', (c) => c.filter((x) => x.checked).map((x) => Number(x.dataset.index)));
    assert.deepEqual(await coches(), [1, 2], 'la case 1 est remplie : mots 2 et 3');
    await operateur.uncheck('#dialogue input[data-index="2"]');
    assert.equal(await operateur.isDisabled('#dialogue button:has-text("Révéler ces 2 mots")'), true, 'exactement 2 mots');
    await operateur.check('#dialogue input[data-index="3"]');
    assert.deepEqual(await coches(), [1, 3]);
    // Retour d'essai 0.5.0 : un 3e mot coché décoche le plus ancien.
    await operateur.click('#dialogue input[data-index="0"]');
    assert.deepEqual(await coches(), [0, 3], 'le mot 2, coché en premier, est décoché');
    await operateur.click('#dialogue input[data-index="2"]');
    assert.deepEqual(await coches(), [0, 2], 'puis le mot 4');
    await operateur.click('#dialogue input[data-index="3"]');
    assert.deepEqual(await coches(), [2, 3], 'puis le mot 1');
    assert.equal(await operateur.isDisabled('#dialogue button:has-text("Révéler ces 2 mots")'), false);
    await operateur.click('#dialogue input[data-index="1"]');
    assert.deepEqual(await coches(), [1, 3], 'le mot 3 est décoché : mots 2 et 4, attendus par la suite du test');
    await operateur.click('#dialogue button:has-text("Révéler ces 2 mots")');
  });

  test('les mots révélés s\'affichent en vert ; leurs cases sont verrouillées ; le compteur baisse', async () => {
    await prompteur.waitForFunction(() => Array.from(document.querySelectorAll('.ligne-sortie .etat-joker')).map((m) => m.textContent).join(' ') === 'les été');
    assert.equal(await operateur.isDisabled('.case-mot[data-index="1"]'), true);
    assert.equal(await operateur.inputValue('.case-mot[data-index="3"]'), 'été');
    assert.equal(await jokers(), '« 2 mots » : 0 · « 2 propositions » : 1');
    assert.equal(await operateur.isDisabled('button[data-action="jokerDeuxMots"]'), true, 'une fois par chanson');
  });

  test('« Annuler la dernière action » rend le joker', async () => {
    await operateur.click('#btn-annuler');
    assert.equal(await jokers(), '« 2 mots » : 1 · « 2 propositions » : 1');
    assert.equal(await operateur.isDisabled('.case-mot[data-index="1"]'), false);
    assert.deepEqual(await operateur.$$eval('.case-mot', (c) => c.map((x) => x.value)), ['tous', '', '', ''], 'la frappe de la case 1 reste');
    await operateur.click('button[data-action="jokerDeuxMots"]');
    await operateur.click('#dialogue button:has-text("Révéler ces 2 mots")'); // mots 2 et 3
    assert.equal(await jokers(), '« 2 mots » : 0 · « 2 propositions » : 1');
  });
});

describe('Joker « 2 propositions » (section 7.2, décision du 18 décembre 2026)', () => {
  test('les écrans montrent 2 versions A, B ; les mots du joker « 2 mots » y sont identiques', async () => {
    await operateur.click('button[data-action="jokerTroisPropositions"]');
    assert.match(await operateur.textContent('button[data-action="jokerTroisPropositions"] >> nth=0'), /Joker 2 propositions/);
    await attendreTexte(prompteur, /^A .+ B .+$/);
    assert.doesNotMatch(await texteEcran(prompteur), / C /, 'pas de 3e version');
    const texte = await texteEcran(prompteur);
    assert.match(texte, /les soirs/);
    assert.equal((texte.match(/les soirs/g) || []).length, 2, 'les 2 mots révélés dans chaque version');
    assert.equal(await operateur.locator('#choix-versions button.version').count(), 2);
    assert.match(await operateur.textContent('#choix-versions'), /Joker 2 propositions/);
    assert.equal(await operateur.locator('#choix-versions .version-bonne').count(), 1, 'la bonne version repérée pour l\'opérateur');
    assert.equal(await jokers(), '« 2 mots » : 0 · « 2 propositions » : 0');
  });

  test('le choix remplit les cases (en jaune) et les 2 versions disparaissent', async () => {
    await operateur.click('#choix-versions button.version:has(.version-bonne)');
    assert.deepEqual(await operateur.$$eval('.case-mot', (c) => c.map((x) => x.value)), ['tous', 'les', 'soirs', 'été']);
    await attendreTexte(prompteur, /^Et moi tous les soirs été/);
    assert.equal(await operateur.isVisible('#choix-versions'), false);
  });

  test('bloquer puis révéler : tout juste, les mots du joker comptent justes', async () => {
    await operateur.click('button[data-action="bloquer"]');
    await operateur.click('button[data-action="reveler"]');
    assert.match(await operateur.textContent('#liste-conduite li[data-id] >> nth=0'), /bonne réponse/);
  });
});

describe('« Rejouer la chanson » (section 10, règle 9)', () => {
  test('« Rendre les jokers » : les compteurs reviennent à leur valeur d\'avant la chanson', async () => {
    await operateur.click('button[data-action="rejouer"]');
    await operateur.waitForSelector('#dialogue:not([hidden])');
    assert.match(await operateur.textContent('#dialogue'), /« 2 mots » et « 2 propositions »/);
    await operateur.click('#dialogue button:has-text("Rendre les jokers")');
    assert.equal(await etape(), 'Étape : Chanson chargée');
    assert.equal(await jokers(), '« 2 mots » : 1 · « 2 propositions » : 1');
    assert.doesNotMatch(await operateur.textContent('#liste-conduite li[data-id] >> nth=0'), /bonne réponse/, 'le résultat s\'efface');
  });

  test('« Garder les jokers consommés » : les compteurs ne changent pas', async () => {
    await operateur.click('button[data-action="commencer"]');
    await operateur.click('button[data-action="ligneSuivante"]');
    await operateur.click('button[data-action="saisir"]');
    await operateur.click('button[data-action="jokerDeuxMots"]');
    await operateur.click('#dialogue button:has-text("Révéler ces 2 mots")');
    await operateur.click('button[data-action="bloquer"]');
    await operateur.click('button[data-action="reveler"]');
    await operateur.click('button[data-action="rejouer"]');
    await operateur.click('#dialogue button:has-text("Garder les jokers consommés")');
    assert.equal(await jokers(), '« 2 mots » : 0 · « 2 propositions » : 1');
  });

  test('sans joker utilisé : une simple confirmation', async () => {
    await operateur.click('button[data-action="commencer"]');
    await operateur.click('button[data-action="ligneSuivante"]');
    await operateur.click('button[data-action="saisir"]');
    await operateur.click('button[data-action="bloquer"]');
    await operateur.click('button[data-action="reveler"]');
    await operateur.click('button[data-action="rejouer"]');
    assert.match(await operateur.textContent('#dialogue'), /Aucun joker/);
    await operateur.click('#dialogue button:has-text("Rejouer")');
    assert.equal(await etape(), 'Étape : Chanson chargée');
  });

  test('les jokers sont ceux du candidat en jeu', async () => {
    await operateur.selectOption('#en-jeu-candidat', '2');
    assert.equal(await jokers(), '« 2 mots » : 1 · « 2 propositions » : 1');
    assert.match(await operateur.textContent('#titre-jokers'), /Candidat 2/);
    await operateur.selectOption('#en-jeu-candidat', '1');
  });

  test('joker indisponible pour la chanson : grisé, avec la raison', async () => {
    await jusquALaSaisie(2); // « Sans fausses »
    const bouton = 'button[data-action="jokerTroisPropositions"]';
    assert.equal(await operateur.isDisabled(bouton), true);
    assert.match(await operateur.getAttribute(bouton, 'title'), /il manque la fausse proposition/);
  });

  test('« Candidats et scores… » : jokers restants et « Réinitialiser les jokers »', async () => {
    await operateur.click('#btn-candidats');
    await operateur.waitForSelector('#dialogue:not([hidden])');
    assert.match(await operateur.textContent('#dialogue .ligne-candidat >> nth=1'), /2 mots : 0 · 2 prop\. : 1/);
    await operateur.click('#dialogue button:has-text("Réinitialiser les jokers")');
    await operateur.click('#dialogue button:has-text("Réinitialiser")');
    assert.equal(await jokers(), '« 2 mots » : 1 · « 2 propositions » : 1');
  });
});

describe('Sélection de plusieurs chansons (demande du formateur, lot 5)', () => {
  test('Ctrl+clic ajoute ou retire une chanson ; les boutons d\'une seule chanson se grisent', async () => {
    await operateur.click('#btn-arreter');
    if (await operateur.isVisible('#dialogue')) await operateur.click('#dialogue button:has-text("Arrêter la chanson")');
    await operateur.click('#liste-conduite li[data-id] >> nth=0');
    await operateur.click('#liste-conduite li[data-id] >> nth=2', { modifiers: ['Control'] });
    assert.deepEqual(await selection(), ['Essai A', 'Sans fausses']);
    for (const b of ['#btn-modifier', '#btn-charger', '#btn-monter', '#btn-descendre']) assert.equal(await operateur.isDisabled(b), true, b);
    assert.equal((await operateur.textContent('#btn-supprimer')).trim(), 'Supprimer (2)');
    await operateur.click('#liste-conduite li[data-id] >> nth=2', { modifiers: ['Control'] });
    assert.deepEqual(await selection(), ['Essai A']);
    assert.equal(await operateur.isDisabled('#btn-modifier'), false);
  });

  test('Maj+clic ajoute toutes les chansons entre les deux', async () => {
    await operateur.click('#liste-conduite li[data-id] >> nth=0'); // point de départ (comme dans l'Explorateur Windows)
    await operateur.click('#liste-conduite li[data-id] >> nth=2', { modifiers: ['Shift'] });
    assert.deepEqual(await selection(), ['Essai A', 'Essai B', 'Sans fausses']);
    assert.match(await operateur.textContent('#conduite-compte'), /3 sélectionnées/);
  });

  test('« Exporter » plusieurs chansons : un .txt par chanson dans le dossier choisi', async () => {
    // Dossier simulé : la fenêtre de choix de dossier de Chrome ne se pilote pas.
    await operateur.evaluate(() => {
      window.ecrits = {};
      window.showDirectoryPicker = async () => ({
        name: 'Export',
        getFileHandle: async (nom, o) => {
          if (!(o && o.create) && !(nom in window.ecrits)) throw new DOMException('absent', 'NotFoundError');
          return { createWritable: async () => ({ write: async (b) => { window.ecrits[nom] = await b.text(); }, close: async () => {} }) };
        }
      });
    });
    await operateur.click('#btn-exporter');
    await operateur.waitForFunction(() => Object.keys(window.ecrits).length === 3);
    const ecrits = await operateur.evaluate(() => window.ecrits);
    assert.deepEqual(Object.keys(ecrits).sort(), ['Essai A.txt', 'Essai B.txt', 'Sans fausses.txt']);
    assert.match(ecrits['Essai B.txt'], /# titre: Essai B/);
  });

  test('un fichier déjà présent dans le dossier n\'est remplacé qu\'après confirmation', async () => {
    await operateur.click('#btn-exporter');
    await operateur.waitForSelector('#dialogue:not([hidden]) >> text=Remplacer des fichiers ?');
    await operateur.click('#dialogue button:has-text("Annuler")');
  });

  test('« Supprimer (3) » : toutes les chansons sélectionnées, après confirmation', async () => {
    await operateur.click('#liste-conduite li[data-id] >> nth=1', { modifiers: ['Control'] }); // retire Essai B
    await operateur.click('#btn-supprimer');
    await operateur.waitForSelector('#dialogue:not([hidden]) >> text=Supprimer 2 chansons ?');
    await operateur.click('#dialogue button:has-text("Supprimer")');
    assert.deepEqual(await titres(), ['Essai B']);
    assert.deepEqual(await selection(), ['Essai B']);
  });

  test('aucune erreur JavaScript', () => {
    assert.deepEqual(erreurs, []);
  });
});
