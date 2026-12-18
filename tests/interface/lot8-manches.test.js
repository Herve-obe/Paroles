/*
 * Tests de l'interface, lot 8, version 0.8.7 : manches préparées à l'avance
 * (décision du formateur du 17 décembre 2026). Boutons « Manche 1 » et
 * « Manche 2 » du bloc « Choix du thème », choix de la manche et
 * « Enregistrer la manche » dans « Préparer… », commandes manche1 et
 * manche2 (Stream Deck), cases « Manche » et « Points » de l'éditeur.
 *
 * Nécessite Playwright : npm run test:interface
 */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

const PAGE = 'file://' + path.join(__dirname, '..', '..', 'app', 'Paroles-app.html');

/* 16 chansons inventées (aucune parole réelle) : 2 manches de 4 thèmes de 2 chansons. */
function chanson(titre, theme, manche, points) {
  return {
    name: titre + '.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(['# titre: ' + titre, '# theme: ' + theme, '# manche: ' + manche, '# points: ' + points,
      '# faux1: un autre soir', '# faux2: une autre nuit', 'Première ligne', 'Et moi [tous les soirs]', 'Fin'].join('\n'))
  };
}
const THEMES = [['Jazz', 1, 20], ['Soul', 1, 30], ['Pop', 1, 40], ['Rock', 1, 50],
  ['Disco', 2, 20], ['Funk', 2, 30], ['Rap', 2, 40], ['Blues', 2, 50]];
const CHANSONS = [];
THEMES.forEach(([theme, manche, points]) => [1, 2].forEach((n) => CHANSONS.push(chanson(theme + ' ' + n, theme, manche, points))));

let navigateur;
let operateur;
const erreurs = [];

const themesDuChoix = () => operateur.evaluate(() => Paroles.app.choix && Paroles.app.choix.themes.map((t) => t.nom + ' ' + t.points));

before(async () => {
  navigateur = await chromium.launch({ channel: 'chromium' });
  const contexte = await navigateur.newContext({ viewport: { width: 1920, height: 1080 } });
  operateur = await contexte.newPage();
  operateur.on('pageerror', (e) => erreurs.push(e.message));
  await operateur.goto(PAGE);
  await operateur.setInputFiles('#fichier-import', CHANSONS);
  await operateur.waitForFunction(() => document.querySelectorAll('#liste-conduite li[data-id]').length === 16);
});
after(async () => { await navigateur.close(); });

describe('Lot 8 (0.8.7) : manches préparées à l\'avance', () => {
  test('boutons « Manche 1 » et « Manche 2 » dans le bloc « Choix du thème »', async () => {
    assert.equal(await operateur.textContent('#btn-manche-1'), 'Manche 1');
    assert.equal(await operateur.textContent('#btn-manche-2'), 'Manche 2');
  });

  test('« Manche 1 » sans manche enregistrée : la proposition tirée des .txt est préparée', async () => {
    await operateur.click('#btn-manche-1');
    await operateur.waitForFunction(() => Paroles.app.choix && Paroles.app.choix.etape === 'pret');
    assert.deepEqual(await themesDuChoix(), ['Jazz 20', 'Soul 30', 'Pop 40', 'Rock 50']);
    await operateur.waitForFunction(() => /Manche 1 préparée/.test(document.body.textContent));
  });

  test('« Préparer… » : choisir la manche 2, la régler, « Enregistrer la manche » sans toucher au choix en cours', async () => {
    await operateur.click('#btn-preparer-choix');
    await operateur.waitForSelector('#dialogue:not([hidden]) .preparer-choix');
    assert.equal(await operateur.inputValue('#dialogue select[name="manche"]'), '1', 'la manche du choix en cours');
    await operateur.selectOption('#dialogue select[name="manche"]', '2');
    assert.equal(await operateur.inputValue('#dialogue select[name="theme0"]'), 'Disco');
    assert.equal(await operateur.inputValue('#dialogue select[name="theme3"]'), 'Blues');
    assert.equal(await operateur.inputValue('#dialogue select[name="points3"]'), '50');
    await operateur.selectOption('#dialogue select[name="premier"]', '2');
    await operateur.selectOption('#dialogue select[name="theme0"]', 'Funk');
    await operateur.selectOption('#dialogue select[name="theme1"]', 'Disco');
    await operateur.click('#dialogue button:has-text("Enregistrer la manche")');
    await operateur.waitForSelector('#dialogue', { state: 'hidden' });
    const m = await operateur.evaluate(() => Paroles.app.emission.manches[1]);
    assert.deepEqual(m.themes.map((t) => t.theme), ['Funk', 'Disco', 'Rap', 'Blues']);
    assert.equal(m.premier, 2);
    assert.deepEqual(await themesDuChoix(), ['Jazz 20', 'Soul 30', 'Pop 40', 'Rock 50'], 'choix en cours inchangé');
    assert.match(await operateur.getAttribute('#btn-manche-2', 'title'), /enregistrée/);
  });

  test('commande « manche2 » (Stream Deck) : la manche enregistrée est préparée, avec son premier candidat', async () => {
    await operateur.evaluate(() => Paroles.app.executer('manche2'));
    await operateur.waitForFunction(() => Paroles.app.choix.themes[0].nom === 'Funk');
    assert.equal(await operateur.evaluate(() => Paroles.app.choix.premier), 2);
    assert.match(await operateur.textContent('#choix-theme-boutons'), /Au tour de Candidat 2/);
  });

  test('« Préparer » dans la fenêtre avec une manche choisie : préparé et enregistré', async () => {
    await operateur.click('#btn-preparer-choix');
    await operateur.waitForSelector('#dialogue:not([hidden]) .preparer-choix');
    await operateur.selectOption('#dialogue select[name="manche"]', '1');
    await operateur.selectOption('#dialogue select[name="points0"]', '10');
    await operateur.click('#dialogue .actions button.principal');
    await operateur.waitForSelector('#dialogue', { state: 'hidden' });
    assert.deepEqual(await themesDuChoix(), ['Jazz 10', 'Soul 30', 'Pop 40', 'Rock 50']);
    assert.equal(await operateur.evaluate(() => Paroles.app.emission.manches[0].themes[0].points), 10);
  });

  test('manche enregistrée devenue impossible : la fenêtre s\'ouvre avec l\'erreur, rien n\'est préparé', async () => {
    await operateur.evaluate(() => { Paroles.app.emission.manches[0].themes[0].chansons[0] = 'disparue'; });
    await operateur.click('#btn-manche-1');
    await operateur.waitForSelector('#dialogue:not([hidden]) .preparer-choix');
    assert.equal(await operateur.inputValue('#dialogue select[name="manche"]'), '1');
    assert.ok(await operateur.isDisabled('#dialogue .actions button.principal'));
    assert.match(await operateur.textContent('#dialogue .preparer-choix-erreurs'), /choisissez 2 chansons/);
    await operateur.click('#dialogue button:has-text("Annuler")');
    await operateur.waitForSelector('#dialogue', { state: 'hidden' });
    assert.deepEqual(await themesDuChoix(), ['Jazz 10', 'Soul 30', 'Pop 40', 'Rock 50']);
  });

  test('éditeur : cases « Manche » et « Points » lues et enregistrées', async () => {
    await operateur.click('#liste-conduite li[data-id] >> text=Jazz 1');
    await operateur.click('#btn-modifier');
    await operateur.waitForSelector('#editeur select[name="manche"]');
    assert.equal(await operateur.inputValue('#editeur select[name="manche"]'), '1');
    assert.equal(await operateur.inputValue('#editeur select[name="points"]'), '20');
    await operateur.selectOption('#editeur select[name="manche"]', '2');
    await operateur.selectOption('#editeur select[name="points"]', '');
    await operateur.click('#editeur button:has-text("Enregistrer")');
    await operateur.waitForSelector('#editeur', { state: 'hidden' });
    const c = await operateur.evaluate(() => Paroles.app.emission.chansons.find((x) => x.titre === 'Jazz 1'));
    assert.equal(c.manche, '2');
    assert.equal(c.points, '');
  });

  test('aucune erreur dans la page', () => {
    assert.deepEqual(erreurs, []);
  });
});
