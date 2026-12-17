/*
 * Tests de l'interface, lot 8, version 0.8.2 : scores et noms des
 * candidats dans leurs propres cadres sur l'incrustation (boutons
 * « Afficher les scores », « Afficher les noms », touches S et N), réglage
 * de leur style et de leur position dans l'onglet « Habillage » (un
 * candidat ou les deux, glisser dans l'aperçu, flèches), grille, carton de
 * référence jamais diffusé, essai en direct.
 *
 * Nécessite Playwright : npm run test:interface
 */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

const PAGE = 'file://' + path.join(__dirname, '..', '..', 'app', 'Paroles-app.html');

const CHANSON = {
  name: 'Essai cadres.txt',
  mimeType: 'text/plain',
  buffer: Buffer.from(['# titre: Essai cadres', '# artiste: Personne', '# faux1: tous ces matins', '# faux2: toutes les nuits', 'Première ligne', 'Et moi [tous les soirs]', 'Fin'].join('\n'))
};

/* PNG de 4 × 2 px (transparent), fabriqué à la main. */
const PETIT_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAQAAAACCAYAAAB/qH1jAAAAEUlEQVR42mNk+M9Qz0AEYBxVSF8AAP0SBGm0B2v0AAAAAElFTkSuQmCC', 'base64');

let navigateur;
let operateur;
let prompteur;
let incrustation;
const erreurs = [];

function surveiller(page) {
  page.on('pageerror', (e) => erreurs.push(page.url() + ' : ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(page.url() + ' : ' + m.text()); });
}

async function ouvrirEcran() {
  const [fenetre] = await Promise.all([operateur.waitForEvent('popup'), operateur.click('#btn-ouvrir-ecran')]);
  surveiller(fenetre);
  await fenetre.waitForLoadState();
  await fenetre.setViewportSize({ width: 960, height: 540 });
  return fenetre;
}

async function ouvrirHabillage() {
  await operateur.click('#btn-preferences');
  await operateur.click('#preferences .prefs-onglets [data-onglet="habillage"]');
  await operateur.waitForSelector('#preferences .pref-habillage');
}

const texte = (page) => page.evaluate(() => Paroles.renduSortie.texteVisible(document.getElementById('scene')));

/** Cadres visibles de l'incrustation : { 'scores1': {left, top, texte}, … }. */
function cadres(page) {
  return page.evaluate(() => {
    const r = {};
    // Scores et noms seulement (les cartouches du choix du thème, 0.8.4, ont leurs propres tests).
    document.querySelectorAll('#scene .element-scores, #scene .element-noms').forEach((e) => {
      r[e.dataset.hab + e.dataset.candidat] = { visible: e.classList.contains('visible'), left: e.style.left, top: e.style.top, texte: e.textContent };
    });
    return r;
  });
}

before(async () => {
  navigateur = await chromium.launch({ channel: 'chromium' });
  const contexte = await navigateur.newContext({ viewport: { width: 1920, height: 1080 } });
  operateur = await contexte.newPage();
  surveiller(operateur);
  await operateur.goto(PAGE);
  await operateur.setInputFiles('#fichier-import', [CHANSON]);
  await operateur.waitForFunction(() => document.querySelectorAll('#liste-conduite li[data-id]').length === 1);
  prompteur = await ouvrirEcran();
  incrustation = await ouvrirEcran();
});
after(async () => { await navigateur.close(); });

describe('Lot 8 (0.8.2) : scores et noms des candidats dans leurs cadres', () => {
  test('au départ : cadres présents sur l\'incrustation mais pas affichés ; rien sur le prompteur', async () => {
    await incrustation.waitForSelector('#scene .element-hab');
    const c = await cadres(incrustation);
    assert.deepEqual(Object.keys(c).sort(), ['noms1', 'noms2', 'scores1', 'scores2']);
    assert.ok(Object.values(c).every((x) => !x.visible));
    assert.equal(await prompteur.$('#scene .element-hab'), null);
    assert.equal(await operateur.textContent('#btn-noms'), 'Afficher les noms');
  });

  test('« Afficher les noms » (bouton) : les deux noms sur l\'incrustation, rien sur le prompteur', async () => {
    await operateur.click('#btn-noms');
    await incrustation.waitForFunction(() => document.querySelectorAll('#scene .element-noms.visible').length === 2);
    assert.equal(await texte(incrustation), 'Candidat 1 Candidat 2');
    assert.equal(await texte(prompteur), '');
    assert.match(await operateur.textContent('#entete-chanson'), /Noms à l'antenne/);
    assert.equal(await operateur.textContent('#btn-noms'), 'Retirer les noms');
  });

  test('« Afficher les scores » (touche S) : le chiffre dans chaque cadre ; prompteur vide : les scores en plein écran', async () => {
    await operateur.keyboard.press('s');
    await incrustation.waitForFunction(() => document.querySelectorAll('#scene .element-scores.visible').length === 2);
    assert.equal(await texte(incrustation), 'Candidat 1 0 Candidat 2 0');
    await prompteur.waitForFunction(() => /Candidat 1 0 point Candidat 2 0 point/.test(Paroles.renduSortie.texteVisible(document.getElementById('scene'))));
  });

  test('pendant la chanson : scores et noms restent, le prompteur garde ses paroles', async () => {
    await operateur.keyboard.press('ArrowDown');
    await operateur.click('button[data-action="commencer"]');
    await operateur.click('button[data-action="ligneSuivante"]');
    await prompteur.waitForFunction(() => /Et moi/.test(Paroles.renduSortie.texteVisible(document.getElementById('scene'))));
    assert.doesNotMatch(await texte(prompteur), /point/);
    assert.match(await texte(incrustation), /Et moi.*Candidat 1 0 Candidat 2 0$/);
  });

  test('« Noir » coupe aussi les cadres ; N retire les noms', async () => {
    await operateur.click('#btn-noir');
    await incrustation.waitForFunction(() => getComputedStyle(document.querySelector('#scene .elements-habillage')).visibility === 'hidden');
    await operateur.click('#btn-noir');
    await operateur.keyboard.press('n');
    await incrustation.waitForFunction(() => document.querySelectorAll('#scene .element-noms.visible').length === 0);
    assert.match(await texte(incrustation), /Candidat 1 0 Candidat 2 0$|0 0$/);
  });

  test('onglet « Habillage » : choisir « Scores », candidat 2, X et Y : seul le candidat 2 bouge', async () => {
    const avant = await cadres(incrustation);
    await ouvrirHabillage();
    await operateur.click('#preferences [data-element="scores"]');
    await operateur.click('#preferences [data-cible="1"]');
    await operateur.fill('#preferences [name="hab-x"]', '1500');
    await operateur.fill('#preferences [name="hab-y"]', '300');
    assert.match(await operateur.textContent('#preferences [data-coordonnees]'), /Score du candidat 2 : X 1500, Y 300/);
    await operateur.click('#preferences [data-action="enregistrer"]');
    await incrustation.waitForFunction(() => document.querySelector('#scene .element-scores[data-candidat="2"]').style.left === '1500px');
    const apres = await cadres(incrustation);
    assert.equal(apres.scores2.top, '300px');
    assert.equal(apres.scores1.left, avant.scores1.left, 'le candidat 1 n\'a pas bougé');
  });

  test('« Les deux » : la flèche déplace les deux scores ensemble', async () => {
    await ouvrirHabillage();
    await operateur.click('#preferences [data-element="scores"]');
    await operateur.click('#preferences [data-cible="deux"]');
    await operateur.click('#preferences [data-deplacer="0,1"]');
    await operateur.click('#preferences [data-deplacer="0,1"]');
    await operateur.click('#preferences [data-action="enregistrer"]');
    await incrustation.waitForFunction(() => document.querySelector('#scene .element-scores[data-candidat="2"]').style.top === '302px');
    assert.equal((await cadres(incrustation)).scores1.top, '62px');
  });

  test('glisser dans l\'aperçu, aimanté à la grille', async () => {
    await ouvrirHabillage();
    await operateur.check('#preferences [name="grille-visible"]');
    assert.equal(await operateur.evaluate(() => getComputedStyle(document.querySelector('#preferences .grille-habillage')).display), 'block');
    const nom = operateur.locator('#preferences .apercu-habillage [data-hab="noms"][data-candidat="1"]');
    const b = await nom.boundingBox();
    await operateur.mouse.move(b.x + 20, b.y + 10);
    await operateur.mouse.down();
    await operateur.mouse.move(b.x + 80, b.y + 90, { steps: 6 });
    await operateur.mouse.up();
    await operateur.waitForFunction(() => /^Nom du candidat 1 : X \d+, Y \d+/.test(document.querySelector('#preferences [data-coordonnees]').textContent));
    const [x, y] = (await operateur.textContent('#preferences [data-coordonnees]')).match(/X (\d+), Y (\d+)/).slice(1).map(Number);
    assert.equal(x % 40, 0, 'X sur la grille');
    assert.equal(y % 40, 0, 'Y sur la grille');
    assert.ok(x > 90 && y > 196, 'déplacé vers la droite et vers le bas');
    assert.equal(await operateur.inputValue('#preferences [name="hab-x"]'), String(x));
    // Flèches du clavier dans l'aperçu : 1 px.
    await operateur.focus('#preferences .apercu-habillage');
    await operateur.keyboard.press('ArrowLeft');
    await operateur.waitForFunction((v) => document.querySelector('#preferences [name="hab-x"]').value === String(v), x - 1);
  });

  test('carton de référence : sous l\'aperçu seulement, jamais sur l\'écran de sortie', async () => {
    await operateur.click('#preferences [data-action="choisirReference"]').catch(() => {});
    await operateur.setInputFiles('#habillage-fichier', { name: 'carton.png', mimeType: 'image/png', buffer: PETIT_PNG });
    await operateur.waitForFunction(() => /carton\.png/.test(document.querySelector('#preferences [data-reference-etat]').textContent));
    assert.equal(await operateur.evaluate(() => getComputedStyle(document.querySelector('#preferences .reference-habillage')).display), 'block');
    await operateur.click('#preferences [data-action="enregistrer"]');
    await operateur.waitForFunction(() => Paroles.app.preferences.habillage.reference.image !== null);
    assert.equal(await incrustation.evaluate(() => getComputedStyle(document.querySelector('#scene .reference-habillage')).display), 'none');
    assert.equal(await incrustation.evaluate(() => getComputedStyle(document.querySelector('#scene .grille-habillage')).display), 'none', 'grille de l\'aperçu seulement');
  });

  test('essai en direct : l\'incrustation montre les réglages en cours, la grille, scores et noms ; tout s\'arrête à « Annuler »', async () => {
    await ouvrirHabillage();
    await operateur.check('#preferences [name="essai-direct"]');
    await incrustation.waitForFunction(() => getComputedStyle(document.querySelector('#scene .grille-habillage')).display === 'block');
    await incrustation.waitForFunction(() => document.querySelectorAll('#scene .element-scores.visible, #scene .element-noms.visible').length === 4);
    await operateur.click('#preferences [data-element="noms"]');
    await operateur.selectOption('#preferences [name="hab-style"]', 'aucun');
    await incrustation.waitForFunction(() => getComputedStyle(document.querySelector('#scene .element-noms')).backgroundColor === 'rgba(0, 0, 0, 0)');
    await operateur.click('#preferences [data-action="annuler"]');
    await operateur.click('#dialogue button:has-text("Abandonner")');
    await incrustation.waitForFunction(() => getComputedStyle(document.querySelector('#scene .grille-habillage')).display === 'none');
    await incrustation.waitForFunction(() => document.querySelectorAll('#scene .element-noms.visible').length === 0);
    assert.notEqual(await incrustation.evaluate(() => getComputedStyle(document.querySelector('#scene .element-noms')).backgroundColor), 'rgba(0, 0, 0, 0)');
  });

  test('image pour les scores, gardée au rechargement', async () => {
    await ouvrirHabillage();
    await operateur.click('#preferences [data-element="scores"]');
    await operateur.setInputFiles('#habillage-fichier', { name: 'score.png', mimeType: 'image/png', buffer: PETIT_PNG });
    await operateur.waitForFunction(() => /score\.png/.test(document.querySelector('#preferences [data-image-etat]').textContent));
    assert.equal(await operateur.inputValue('#preferences [name="hab-style"]'), 'image');
    await operateur.click('#preferences [data-action="enregistrer"]');
    await incrustation.waitForFunction(() => /blob:/.test(document.querySelector('#scene .element-scores .cadre-image').style.backgroundImage));
    await operateur.reload();
    await operateur.waitForFunction(() => Paroles.app && Paroles.app.preferences.habillage.scores.style === 'image' &&
      Paroles.app.preferences.habillage.scores.positions[1].x === 1500);
  });

  test('aucune erreur dans les pages', () => {
    assert.deepEqual(erreurs, []);
  });
});
