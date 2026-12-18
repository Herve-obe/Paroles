/*
 * Tests de l'interface, lot 8 : plusieurs passages à trou dans une même
 * chanson (décision du 14 décembre 2026, choix « a » : une seule
 * proposition pour l'ensemble des mots cachés).
 *
 * Nécessite Playwright : npm run test:interface
 */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

const PAGE = 'file://' + path.join(__dirname, '..', '..', 'app', 'Paroles-app.html');

/* Chanson d'essai (paroles inventées) : deux passages séparés par une ligne en clair. */
const FICHIER = {
  name: 'Deux passages.txt',
  mimeType: 'text/plain',
  buffer: Buffer.from([
    '# titre: Deux passages',
    '# faux1: tous les matins hiver',
    '# faux2: toutes ces nuits encore',
    'Première ligne du couplet',
    'Et moi [tous les soirs],',
    'Une ligne en clair, au milieu',
    '[été] comme hiver',
    'La ligne de la fin'
  ].join('\n'))
};

let navigateur;
let operateur;
let ecran;
const erreurs = [];

function surveiller(page) {
  page.on('pageerror', (e) => erreurs.push(page.url() + ' : ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(page.url() + ' : ' + m.text()); });
}

const etape = () => operateur.textContent('#titre-etape');
const indexEcran = () => ecran.evaluate(() => Array.from(document.querySelectorAll('.ligne-sortie.trou'))
  .map((l) => Number(l.dataset.index)).sort((a, b) => a - b));

before(async () => {
  navigateur = await chromium.launch({ channel: 'chromium' });
  const contexte = await navigateur.newContext({ viewport: { width: 1920, height: 1080 } });
  operateur = await contexte.newPage();
  surveiller(operateur);
  await operateur.goto(PAGE);
  await operateur.setInputFiles('#fichier-import', [FICHIER]);
  await operateur.waitForFunction(() => document.querySelectorAll('#liste-conduite li[data-id]').length === 1);
  const [fenetre] = await Promise.all([operateur.waitForEvent('popup'), operateur.click('#btn-ouvrir-ecran')]);
  ecran = fenetre;
  surveiller(ecran);
  await ecran.waitForLoadState();
});
after(async () => { await navigateur.close(); });

describe('Lot 8 : plusieurs passages à trou', () => {
  test('l\'import accepte la chanson, sans alerte d\'erreur', async () => {
    assert.equal(await operateur.locator('#liste-conduite li[data-id]').count(), 1);
  });

  test('l\'écran opérateur encadre chaque passage : « Passage à trou 1 sur 2 », « 2 sur 2 »', async () => {
    await operateur.keyboard.press('ArrowDown');
    await operateur.waitForSelector('.cadre-trou');
    const titres = await operateur.locator('.cadre-trou-titre').allTextContents();
    assert.deepEqual(titres, ['Passage à trou 1 sur 2', 'Passage à trou 2 sur 2']);
  });

  test('défilement : « Passage à trou » sur les lignes à trou, « Défilement » sur la ligne en clair', async () => {
    await operateur.keyboard.press('Enter'); // Commencer : ligne 1
    await operateur.keyboard.press('Space'); // ligne 2 : premier passage
    assert.equal(await etape(), 'Étape : Passage à trou');
    await operateur.keyboard.press('Space'); // ligne 3 : en clair
    assert.equal(await etape(), 'Étape : Défilement');
    await ecran.waitForFunction(() => /^Une ligne en clair, au milieu/.test(Paroles.renduSortie.texteVisible(document.getElementById('scene'))));
    await operateur.keyboard.press('Space'); // ligne 4 : second passage
    assert.equal(await etape(), 'Étape : Passage à trou');
  });

  test('saisie : une case par mot caché des deux passages ; l\'écran ne montre que les lignes à trou', async () => {
    await operateur.keyboard.press('Enter');
    assert.equal(await etape(), 'Étape : Saisie de la proposition');
    assert.equal(await operateur.locator('.case-mot').count(), 4);
    await ecran.waitForFunction(() => document.querySelectorAll('.ligne-sortie.trou').length === 2);
    assert.deepEqual(await indexEcran(), [1, 3]);
  });

  test('une seule proposition, révélée en une fois : bonne réponse', async () => {
    await operateur.keyboard.type('tous les soirs ete');
    await operateur.keyboard.press('Control+Enter'); // Bloquer
    assert.equal(await etape(), 'Étape : Proposition bloquée');
    await operateur.keyboard.press('r');
    assert.equal(await etape(), 'Étape : Résultat révélé');
    await ecran.waitForFunction(() => document.querySelectorAll('.ligne-sortie.trou .etat-juste').length === 4);
  });

  test('aucune erreur dans les pages', () => {
    assert.deepEqual(erreurs, []);
  });
});
