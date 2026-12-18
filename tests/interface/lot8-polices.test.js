/*
 * Tests de l'interface, lot 8, version 0.8.3 : police des éléments de
 * l'incrustation (bandeau des paroles, scores, noms) dans l'onglet
 * « Habillage » : police importée (envoyée aux écrans de sortie), refus des
 * fichiers qui ne sont pas des polices, gras et italique, police installée
 * sur le PC, même police pour les 3 éléments, retrait, rechargement.
 *
 * Nécessite Playwright : npm run test:interface
 */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const PAGE = 'file://' + path.join(__dirname, '..', '..', 'app', 'Paroles-app.html');

const CHANSON = {
  name: 'Essai polices.txt',
  mimeType: 'text/plain',
  buffer: Buffer.from(['# titre: Essai polices', '# artiste: Personne', '# faux1: tous ces matins', '# faux2: toutes les nuits', 'Première ligne', 'Et moi [tous les soirs]', 'Fin'].join('\n'))
};

/* Une vraie police (celle livrée avec Paroles, licence SIL OFL), importée sous un autre nom. */
const POLICE = {
  name: 'Charte-Bold.woff2',
  mimeType: 'font/woff2',
  buffer: fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'polices', 'atkinson-hyperlegible-latin-700-normal.woff2'))
};
/* PNG de 4 × 2 px renommé en .ttf, et faux WOFF2 (bon début, contenu abîmé). */
const PNG_RENOMME = { name: 'pas-une-police.ttf', mimeType: 'font/ttf', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAQAAAACCAYAAAB/qH1jAAAAEUlEQVR42mNk+M9Qz0AEYBxVSF8AAP0SBGm0B2v0AAAAAElFTkSuQmCC', 'base64') };
const WOFF2_ABIME = { name: 'abimee.woff2', mimeType: 'font/woff2', buffer: Buffer.concat([Buffer.from('wOF2'), Buffer.alloc(60, 7)]) };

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

async function ouvrirHabillage(element) {
  await operateur.click('#btn-preferences');
  await operateur.click('#preferences .prefs-onglets [data-onglet="habillage"]');
  await operateur.waitForSelector('#preferences .pref-habillage');
  if (element) await operateur.click('#preferences [data-element="' + element + '"]');
}

const notifications = () => operateur.textContent('#notifications');
const empreinteImportee = () => operateur.evaluate(() => Paroles.app.preferences.habillage.polices[0].empreinte);

/** Styles de police sur l'incrustation : bandeau (lignes de paroles) et texte des noms et des scores du candidat 1. */
function polices(page) {
  return page.evaluate(() => {
    const st = (sel) => { const e = document.querySelector(sel); return e ? { famille: e.style.fontFamily, graisse: e.style.fontWeight, style: e.style.fontStyle } : null; };
    return { bandeau: st('#scene .calque-paroles'), noms: st('#scene .element-noms .element-texte'), scores: st('#scene .element-scores .element-texte') };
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
  await operateur.click('#btn-noms');
  await incrustation.waitForFunction(() => document.querySelectorAll('#scene .element-noms.visible').length === 2);
});
after(async () => { await navigateur.close(); });

describe('Lot 8 (0.8.3) : police des éléments de l\'incrustation', () => {
  test('au départ : police de Paroles, en gras, pour les 3 éléments', async () => {
    await ouvrirHabillage('noms');
    assert.equal(await operateur.inputValue('#preferences [name="hab-police"]'), 'application');
    assert.ok(await operateur.isChecked('#preferences [name="hab-gras"]'));
    assert.ok(!(await operateur.isChecked('#preferences [name="hab-italique"]')));
    assert.match(await operateur.textContent('#preferences [data-police-etat]'), /livrée avec Paroles/);
    assert.ok(await operateur.isDisabled('#preferences [data-action="retirerPolice"]'));
    const p = await polices(incrustation);
    assert.match(p.noms.famille, /^"Atkinson Hyperlegible"/);
    assert.equal(p.noms.graisse, '700');
  });

  test('fichier qui n\'est pas une police (image renommée, police abîmée) : refusé, rien n\'est ajouté', async () => {
    await operateur.setInputFiles('#police-fichier', PNG_RENOMME);
    await operateur.waitForFunction(() => /TTF, OTF, WOFF ou WOFF2/.test(document.getElementById('notifications').textContent));
    await operateur.setInputFiles('#police-fichier', WOFF2_ABIME);
    await operateur.waitForFunction(() => /Police illisible : « abimee\.woff2 »/.test(document.getElementById('notifications').textContent));
    assert.deepEqual(await operateur.$$eval('#preferences [name="hab-police"] option', (o) => o.map((x) => x.value)), ['application', 'pc']);
  });

  test('importer une police pour les noms : choisie, montrée dans l\'aperçu, puis sur l\'incrustation après « Enregistrer »', async () => {
    await operateur.setInputFiles('#police-fichier', POLICE);
    await operateur.waitForFunction(() => /Police importée : Charte-Bold \(WOFF2, \d+ ko\)/.test(document.querySelector('#preferences [data-police-etat]').textContent));
    assert.match(await notifications(), /Police « Charte-Bold » importée et choisie pour : noms des candidats/);
    const valeur = await operateur.inputValue('#preferences [name="hab-police"]');
    assert.match(valeur, /^importee:[0-9a-f]{8}-\d+$/);
    assert.match(await operateur.textContent('#preferences [name="hab-police"]'), /Charte-Bold \(importée\)/);
    assert.match(await operateur.evaluate(() => document.querySelector('#preferences .element-noms .element-texte').style.fontFamily), /Paroles-police-/);
    await operateur.click('#preferences [data-action="enregistrer"]');
    const empreinte = await empreinteImportee();
    // L'écran d'incrustation a reçu le fichier et l'a chargé ; le texte des noms l'utilise.
    await incrustation.waitForFunction((e) => Paroles.renduSortie.etatPolice(e) === 'prete', empreinte);
    await incrustation.waitForFunction((e) => document.querySelector('#scene .element-noms .element-texte').style.fontFamily.indexOf('Paroles-police-' + e) >= 0, empreinte);
    const p = await polices(incrustation);
    assert.match(p.scores.famille, /^"Atkinson Hyperlegible"/, 'les scores gardent leur police');
    assert.match(p.bandeau.famille, /^"Atkinson Hyperlegible"/);
    // Le prompteur ne change pas.
    assert.equal(await prompteur.evaluate(() => document.querySelector('#scene .calque-paroles').style.fontFamily), '');
  });

  test('bandeau : police du PC introuvable (repli), sans gras, en italique', async () => {
    await ouvrirHabillage('bandeau');
    await operateur.selectOption('#preferences [name="hab-police"]', 'pc');
    await operateur.fill('#preferences [name="hab-policePc"]', 'Police Inexistante Paroles');
    await operateur.waitForFunction(() => /« Police Inexistante Paroles » introuvable sur ce PC/.test(document.querySelector('#preferences [data-police-etat]').textContent));
    await operateur.uncheck('#preferences [name="hab-gras"]');
    await operateur.check('#preferences [name="hab-italique"]');
    await operateur.click('#preferences [data-action="enregistrer"]');
    await incrustation.waitForFunction(() => document.querySelector('#scene .calque-paroles').style.fontStyle === 'italic');
    const p = await polices(incrustation);
    assert.equal(p.bandeau.famille, '"Police Inexistante Paroles", "Atkinson Hyperlegible", sans-serif');
    assert.equal(p.bandeau.graisse, '400');
    assert.equal(p.noms.style, 'normal', 'les noms gardent leurs réglages');
  });

  test('« Même police pour tous les éléments » depuis les noms', async () => {
    await ouvrirHabillage('noms');
    await operateur.click('#preferences [data-action="policePartout"]');
    await operateur.click('#preferences [data-action="enregistrer"]');
    const e = await empreinteImportee();
    await incrustation.waitForFunction((x) => document.querySelector('#scene .calque-paroles').style.fontFamily.indexOf('Paroles-police-' + x) >= 0, e);
    const p = await polices(incrustation);
    assert.ok(p.scores.famille.indexOf('Paroles-police-' + e) >= 0);
    assert.deepEqual([p.bandeau.graisse, p.bandeau.style], ['700', 'normal'], 'gras et italique copiés aussi');
  });

  test('police gardée au rechargement, et rangée dans le fichier d\'émission', async () => {
    const e = await empreinteImportee();
    await operateur.reload();
    await operateur.waitForFunction((x) => Paroles.app && Paroles.app.imagesChargees && Paroles.images.obtenir(x) !== null, e);
    assert.ok(await operateur.evaluate((x) => Object.keys(Paroles.images.pourFichier(Paroles.app.preferences)).indexOf(x) >= 0, e));
    assert.ok(await operateur.evaluate((x) => /^data:font\/woff2;base64,/.test(Paroles.images.obtenir(x)), e));
    await operateur.waitForSelector('#dialogue:not([hidden]) >> text=Reprendre là où on en était ?');
    await operateur.click('#dialogue button:has-text("Reprendre")');
  });

  test('retirer la police : les éléments qui l\'utilisaient reprennent celle de Paroles', async () => {
    await ouvrirHabillage('scores');
    await operateur.click('#preferences [data-action="retirerPolice"]');
    assert.match(await notifications(), /Police « Charte-Bold » retirée/);
    assert.equal(await operateur.inputValue('#preferences [name="hab-police"]'), 'application');
    await operateur.click('#preferences [data-action="enregistrer"]');
    await incrustation.waitForFunction(() => /^"Atkinson Hyperlegible"/.test(document.querySelector('#scene .calque-paroles').style.fontFamily));
    const p = await polices(incrustation);
    assert.match(p.noms.famille, /^"Atkinson Hyperlegible"/);
    assert.deepEqual(await operateur.evaluate(() => Paroles.app.preferences.habillage.polices), []);
  });

  test('aucune erreur dans les pages', () => {
    assert.deepEqual(erreurs, []);
  });
});
