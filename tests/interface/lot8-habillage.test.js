/*
 * Tests de l'interface, lot 8 : habillage de l'incrustation par couches
 * (décision du 14 décembre 2026). Onglet « Habillage » des préférences,
 * cadre d'essai, image choisie, image refusée, retrait, écran de sortie
 * rouvert qui retrouve l'image, prompteur inchangé.
 *
 * Nécessite Playwright : npm run test:interface
 */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

const PAGE = 'file://' + path.join(__dirname, '..', '..', 'app', 'Paroles-app.html');

const CHANSON = {
  name: 'Essai habillage.txt',
  mimeType: 'text/plain',
  buffer: Buffer.from(['# titre: Essai habillage', '# artiste: Personne', '# faux1: tous ces matins', '# faux2: toutes les nuits', 'Première ligne', 'Et moi [tous les soirs]', 'Fin'].join('\n'))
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

/** Styles posés sur les couches du bandeau d'un écran. */
function couches(page) {
  return page.evaluate(() => {
    const cadre = document.querySelector('#scene .bandeau-incrustation');
    if (!cadre) return null;
    const image = cadre.querySelector('.cadre-image');
    const bord = cadre.querySelector('.cadre-bord');
    return {
      image: getComputedStyle(image).display,
      borderImage: image.style.borderImage,
      fond: getComputedStyle(cadre).backgroundColor,
      halo: getComputedStyle(cadre).boxShadow,
      bord: getComputedStyle(bord).display,
      gauche: cadre.style.left
    };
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
  await operateur.keyboard.press('ArrowDown');
  await operateur.click('[data-action="afficherTitre"]');
});
after(async () => { await navigateur.close(); });

describe('Lot 8 : habillage de l\'incrustation par couches', () => {
  test('par défaut : bandeau de couleur unie, sans image ni bord', async () => {
    await incrustation.waitForSelector('#scene .bandeau-incrustation.visible');
    const c = await couches(incrustation);
    assert.equal(c.image, 'none');
    assert.equal(c.bord, 'none');
    assert.equal(c.halo, 'none');
  });

  test('onglet « Habillage » : réglages et aperçu de l\'incrustation', async () => {
    await ouvrirHabillage();
    assert.match(await operateur.textContent('#preferences [data-image-etat]'), /Aucune image/);
    assert.ok(await operateur.$('#preferences .apercu-habillage .bandeau-incrustation.visible'), 'aperçu dessiné');
    assert.equal(await operateur.isDisabled('#preferences [name="hab-coins"]'), true, 'coins grisés hors « Bords préservés »');
  });

  test('image refusée (format) : message clair, rien ne change', async () => {
    await operateur.setInputFiles('#habillage-fichier', { name: 'cadre.mov', mimeType: 'video/quicktime', buffer: Buffer.from('xxxx') });
    await operateur.waitForFunction(() => /Format refusé/.test(document.getElementById('notifications').textContent));
    assert.match(await operateur.textContent('#preferences [data-image-etat]'), /Aucune image/);
  });

  test('« Cadre d\'essai » puis « Enregistrer » : l\'incrustation montre l\'image, coins préservés, halo', async () => {
    await operateur.click('#preferences [data-action="cadreEssai"]');
    await operateur.waitForFunction(() => /Cadre d'essai/.test(document.querySelector('#preferences [data-image-etat]').textContent));
    await operateur.click('#preferences [data-action="enregistrer"]');
    await incrustation.waitForFunction(() => /blob:/.test(document.querySelector('#scene .cadre-image').style.borderImage));
    const c = await couches(incrustation);
    assert.equal(c.image, 'block');
    assert.match(c.borderImage, /50 fill/);
    assert.equal(c.fond, 'rgba(0, 0, 0, 0)', 'pas de couleur derrière l\'image');
    assert.notEqual(c.halo, 'none');
  });

  test('le prompteur ne change pas', async () => {
    assert.equal(await prompteur.$('#scene .cadre-image'), null);
    assert.equal(await prompteur.evaluate(() => document.getElementById('scene').dataset.mode), 'prompteur');
  });

  test('écran d\'incrustation rechargé : il retrouve l\'image', async () => {
    await incrustation.reload();
    await incrustation.waitForFunction(() => {
      const i = document.querySelector('#scene .cadre-image');
      return i && /blob:/.test(i.style.borderImage);
    });
  });

  test('image choisie, filet, position : appliqués à l\'enregistrement', async () => {
    await ouvrirHabillage();
    await operateur.setInputFiles('#habillage-fichier', { name: 'mon-cadre.png', mimeType: 'image/png', buffer: PETIT_PNG });
    await operateur.waitForFunction(() => /mon-cadre\.png \(4 × 2 px/.test(document.querySelector('#preferences [data-image-etat]').textContent));
    await operateur.selectOption('#preferences [name="hab-ajustement"]', 'etirer');
    await operateur.selectOption('#preferences [name="hab-bord"]', 'filet');
    await operateur.fill('#preferences [name="hab-gauche"]', '120');
    await operateur.click('#preferences [data-action="enregistrer"]');
    await incrustation.waitForFunction(() => document.querySelector('#scene .bandeau-incrustation').style.left === '120px');
    await incrustation.waitForFunction(() => /blob:/.test(document.querySelector('#scene .cadre-image').style.backgroundImage));
    const c = await couches(incrustation);
    assert.equal(c.bord, 'block');
    assert.equal(c.halo, 'none');
  });

  test('« Retirer l\'image » : retour à la couleur unie', async () => {
    await ouvrirHabillage();
    await operateur.click('#preferences [data-action="retirerImage"]');
    await operateur.click('#preferences [data-action="enregistrer"]');
    await incrustation.waitForFunction(() => getComputedStyle(document.querySelector('#scene .cadre-image')).display === 'none');
    const c = await couches(incrustation);
    assert.notEqual(c.fond, 'rgba(0, 0, 0, 0)');
  });

  test('les réglages sont gardés au rechargement de l\'écran opérateur', async () => {
    await operateur.reload();
    await operateur.waitForFunction(() => Paroles.app && Paroles.app.preferences.habillage.bandeau.gauche === 120);
  });

  test('aucune erreur dans les pages', () => {
    assert.deepEqual(erreurs, []);
  });
});
