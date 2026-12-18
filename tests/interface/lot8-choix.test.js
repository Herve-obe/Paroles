/*
 * Tests de l'interface, lot 8, version 0.8.4 : choix du thème et de la
 * chanson à l'écran. Fenêtre « Préparer le choix du thème » (vérification
 * en direct), envoi à l'écran (touche T), thème désigné (touche 2), validé
 * (touche V), chanson choisie (bouton) puis chargée, retrait au lancement de
 * la chanson, reprise après rechargement, champ « Année » de l'éditeur,
 * éléments « Thèmes » et « Chansons » de l'onglet « Habillage ».
 *
 * Nécessite Playwright : npm run test:interface
 */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

const PAGE = 'file://' + path.join(__dirname, '..', '..', 'app', 'Paroles-app.html');

/* 8 chansons, 4 thèmes de 2 chansons (aucune parole réelle) ; 3 mots à trouver chacune. */
function chanson(titre, theme, artiste, annee) {
  return {
    name: titre + '.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(['# titre: ' + titre, '# artiste: ' + artiste, annee ? '# année: ' + annee : '', '# theme: ' + theme,
      '# faux1: un autre soir', '# faux2: une autre nuit', 'Première ligne', 'Et moi [tous les soirs]', 'Fin'].filter(Boolean).join('\n'))
  };
}
const CHANSONS = [
  chanson('Essai A1', 'Années 80', 'Groupe A', '1984'), chanson('Essai A2', 'Années 80', 'Groupe B', '1986'),
  chanson('Essai D1', 'Dessins animés', 'Studio', '1994'), chanson('Essai D2', 'Dessins animés', 'Studio', ''),
  chanson('Essai V1', 'Variété', 'Groupe C', '2001'), chanson('Essai V2', 'Variété', 'Groupe D', '1999'),
  chanson('Essai Y1', 'Youtubeurs', 'Vidéaste E', '2016'), chanson('Essai Y2', 'Youtubeurs', 'Vidéaste F', '2019')
];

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

const texte = (page) => page.evaluate(() => Paroles.renduSortie.texteVisible(document.getElementById('scene')));
/** Cartouches visibles de l'incrustation : [{ hab, place, texte, designe, attenue }]. */
function cartouches(page) {
  return page.evaluate(() => Array.from(document.querySelectorAll('#scene .choix-habillage .element-hab.visible')).map((e) => ({
    hab: e.dataset.hab, place: e.dataset.place, texte: e.querySelector('.element-texte').innerText.replace(/\s+/g, ' ').trim(),
    designe: e.classList.contains('designe'), attenue: e.classList.contains('attenue')
  })));
}

before(async () => {
  navigateur = await chromium.launch({ channel: 'chromium' });
  const contexte = await navigateur.newContext({ viewport: { width: 1920, height: 1080 } });
  operateur = await contexte.newPage();
  surveiller(operateur);
  await operateur.goto(PAGE);
  await operateur.setInputFiles('#fichier-import', CHANSONS);
  await operateur.waitForFunction(() => document.querySelectorAll('#liste-conduite li[data-id]').length === 8);
  prompteur = await ouvrirEcran();
  incrustation = await ouvrirEcran();
});
after(async () => { await navigateur.close(); });

describe('Lot 8 (0.8.4, 0.8.5) : choix du thème et de la chanson, 4 thèmes par manche', () => {
  test('au départ : rien de préparé ; T demande de préparer d\'abord', async () => {
    assert.ok(await operateur.isDisabled('#btn-envoyer-choix'));
    assert.match(await operateur.textContent('#choix-theme-boutons'), /Préparez la manche/);
    await operateur.keyboard.press('t');
    await operateur.waitForFunction(() => /Préparez d'abord le choix du thème/.test(document.getElementById('notifications').textContent));
  });

  test('« Préparer… » : 4 thèmes et leurs points proposés ; un thème choisi deux fois est refusé en direct', async () => {
    await operateur.click('#btn-preparer-choix');
    await operateur.waitForSelector('#dialogue:not([hidden]) .preparer-choix');
    assert.deepEqual(await operateur.$$eval('#dialogue select[name^="theme"]', (s) => s.map((x) => x.value)), ['Années 80', 'Dessins animés', 'Variété', 'Youtubeurs']);
    assert.deepEqual(await operateur.$$eval('#dialogue select[name^="points"]', (s) => s.map((x) => x.value)), ['20', '30', '40', '50']);
    assert.equal(await operateur.inputValue('#dialogue select[name="premier"]'), '1');
    // Nombre de mots selon les points (table de la production) : avertissement seulement.
    assert.match(await operateur.textContent('#dialogue .preparer-choix-avertissements'), /Dessins animés \(30 points\) : « Essai D1 » a 3 mots à trouver au lieu de 5\./);
    assert.ok(!(await operateur.isDisabled('#dialogue .actions button.principal')));
    await operateur.selectOption('#dialogue select[name="theme2"]', 'Années 80');
    assert.match(await operateur.textContent('#dialogue .preparer-choix-erreurs'), /« Années 80 » est choisi deux fois/);
    assert.ok(await operateur.isDisabled('#dialogue .actions button.principal'));
    await operateur.selectOption('#dialogue select[name="theme2"]', 'Variété');
    // Les chansons suivent le thème choisi ; l'année est montrée dans la liste.
    assert.match(await operateur.textContent('#dialogue select[name="chanson2-0"] option:checked'), /Essai V1 \(Groupe C - 2001\)/);
    assert.equal(await operateur.textContent('#dialogue .preparer-choix-erreurs'), '');
    await operateur.click('#dialogue .actions button.principal');
    await operateur.waitForSelector('#dialogue', { state: 'hidden' });
    assert.equal(await operateur.$$eval('#choix-theme-boutons [data-choix-theme]', (b) => b.length), 4);
    assert.match(await operateur.textContent('#choix-theme-boutons'), /Au tour de Candidat 1 de choisir/);
    assert.match(await operateur.textContent('#choix-theme-boutons [data-choix-theme="1"]'), /Dessins animés · 30 pts/);
    assert.deepEqual(await cartouches(incrustation), [], 'préparé : rien à l\'écran');
  });

  test('T : les 4 thèmes sur l\'incrustation et sur le prompteur', async () => {
    await operateur.keyboard.press('t');
    await incrustation.waitForFunction(() => document.querySelectorAll('#scene .element-themes.visible').length === 4);
    assert.deepEqual((await cartouches(incrustation)).map((c) => c.texte), ['Années 80', 'Dessins animés', 'Variété', 'Youtubeurs']);
    await prompteur.waitForFunction(() => /Années 80 Dessins animés Variété Youtubeurs/.test(Paroles.renduSortie.texteVisible(document.getElementById('scene'))));
    assert.equal(await operateur.textContent('#btn-envoyer-choix'), 'Retirer de l\'écran');
  });

  test('touche 2 : thème désigné en surbrillance ; V : validé, les 2 chansons arrivent', async () => {
    await operateur.keyboard.press('2');
    await incrustation.waitForFunction(() => document.querySelector('#scene .element-themes[data-place="1"]').classList.contains('designe'));
    const c = await cartouches(incrustation);
    assert.deepEqual(c.map((x) => [x.designe, x.attenue]), [[false, true], [true, false], [false, true], [false, true]]);
    await operateur.keyboard.press('v');
    await incrustation.waitForFunction(() => document.querySelectorAll('#scene .element-chansons.visible').length === 2);
    const v = await cartouches(incrustation);
    assert.deepEqual(v.map((x) => [x.hab, x.place, x.texte]), [
      ['themes', '4', 'Dessins animés'], ['chansons', '0', 'Essai D1 Studio - 1994'], ['chansons', '1', 'Essai D2 Studio']]);
    await prompteur.waitForFunction(() => /Dessins animés Essai D1 \(Studio - 1994\) Essai D2 \(Studio\)/.test(Paroles.renduSortie.texteVisible(document.getElementById('scene'))));
  });

  test('clic sur la chanson 2 : chargée, en surbrillance ; points du thème et candidat du tour « En jeu »', async () => {
    await operateur.click('#choix-theme-boutons [data-choix-chanson="1"]');
    await operateur.waitForFunction(() => Paroles.app.chansonCourante() && Paroles.app.chansonCourante().titre === 'Essai D2');
    await incrustation.waitForFunction(() => document.querySelector('#scene .element-chansons[data-place="1"]').classList.contains('designe'));
    assert.match(await operateur.textContent('#titre-chanson'), /Essai D2/);
    assert.deepEqual(await operateur.evaluate(() => Paroles.emission.enJeu(Paroles.app.emission)), { candidat: 1, categorie: '30', points: 0 });
    await operateur.waitForFunction(() => /« Essai D2 » a 3 mots à trouver ; la production en demande 5 à 30 points/.test(document.getElementById('notifications').textContent));
  });

  test('P : encart « 30 points / 3 mots manquants » sur l\'incrustation ; second appui : retiré', async () => {
    await operateur.keyboard.press('p');
    await incrustation.waitForFunction(() => document.querySelector('#scene .element-encart.visible'));
    assert.equal(await incrustation.$eval('#scene .element-encart .element-texte', (e) => e.innerText.replace(/\s+/g, ' ').trim()), '30 points 3 mots manquants');
    assert.equal(await operateur.textContent('#btn-encart'), 'Retirer l\'encart');
    await operateur.click('#btn-encart');
    await incrustation.waitForFunction(() => !document.querySelector('#scene .element-encart.visible'));
  });

  test('rechargement : le choix est repris là où il en était', async () => {
    await operateur.reload();
    await operateur.waitForSelector('#dialogue:not([hidden]) >> text=Reprendre là où on en était ?');
    await operateur.click('#dialogue button:has-text("Reprendre")');
    await operateur.waitForFunction(() => Paroles.app.choix && Paroles.app.choix.etape === 'chanson' && Paroles.app.choix.chanson === 1);
    assert.equal(await operateur.$$eval('#choix-theme-boutons [data-choix-chanson].actif', (b) => b.length), 1);
  });

  test('« Étape précédente », rechoisir, puis Entrée (commencer) : le choix quitte les écrans, le thème est joué', async () => {
    await operateur.click('#choix-theme-boutons [data-choix-action="retour"]');
    await operateur.waitForFunction(() => Paroles.app.choix.etape === 'valide');
    await operateur.click('#choix-theme-boutons [data-choix-chanson="1"]');
    await operateur.waitForFunction(() => Paroles.app.choix.etape === 'chanson');
    await operateur.keyboard.press('Enter');
    await operateur.waitForFunction(() => Paroles.app.choix.etape === 'pret');
    await incrustation.waitForFunction(() => document.querySelectorAll('#scene .choix-habillage .visible').length === 0);
    assert.doesNotMatch(await texte(prompteur), /Dessins animés/);
    assert.equal(await operateur.textContent('#btn-envoyer-choix'), 'Envoyer à l\'écran');
    assert.deepEqual(await operateur.evaluate(() => Paroles.app.choix.joues), [1]);
    assert.match(await operateur.textContent('#choix-theme-boutons'), /Au tour de Candidat 2 de choisir/);
  });

  test('thème joué : grisé à l\'écran, ne peut plus être désigné ; « Remettre en jeu » le rend', async () => {
    await operateur.click('#btn-envoyer-choix');
    await incrustation.waitForFunction(() => document.querySelectorAll('#scene .element-themes.visible').length === 4);
    await incrustation.waitForFunction(() => document.querySelector('#scene .element-themes[data-place="1"]').classList.contains('joue'));
    assert.equal(await operateur.getAttribute('#choix-theme-boutons [data-choix-theme="1"]', 'aria-disabled'), 'true');
    await operateur.click('#choix-theme-boutons [data-choix-theme="1"]', { force: true });
    await operateur.keyboard.press('2');
    assert.equal(await operateur.evaluate(() => Paroles.app.choix.designe), null, 'clic et touche 2 sans effet');
    await operateur.click('#choix-theme-boutons [data-choix-rendre="1"]');
    await operateur.waitForFunction(() => Paroles.app.choix.joues.length === 0);
    await incrustation.waitForFunction(() => !document.querySelector('#scene .element-themes.joue'));
    await operateur.click('#btn-envoyer-choix');
    await operateur.waitForFunction(() => Paroles.app.choix.etape === 'pret');
  });

  test('thème joué : clic droit pour le remettre en jeu (refaire la prise), refusé pendant un choix en cours', async () => {
    await operateur.evaluate(() => { Paroles.app.choix.joues = [2]; Paroles.app.rafraichir(); });
    const bouton = '#choix-theme-boutons [data-choix-theme="2"]';
    assert.match(await operateur.getAttribute(bouton, 'title'), /Clic droit/);
    // Pendant un choix en cours (thème désigné), le clic droit est refusé avec un message.
    await operateur.click('#btn-envoyer-choix');
    await operateur.waitForFunction(() => Paroles.app.choix.etape === 'themes');
    await operateur.click('#choix-theme-boutons [data-choix-theme="0"]');
    await operateur.waitForFunction(() => Paroles.app.choix.etape === 'designe');
    await operateur.click(bouton, { button: 'right', force: true });
    await operateur.waitForFunction(() => /remettre ce thème en jeu/i.test(document.body.textContent));
    assert.deepEqual(await operateur.evaluate(() => Paroles.app.choix.joues), [2]);
    await operateur.click('#choix-theme-boutons [data-choix-action="retour"]');
    await operateur.waitForFunction(() => Paroles.app.choix.etape === 'themes');
    await operateur.click(bouton, { button: 'right', force: true });
    await operateur.waitForFunction(() => Paroles.app.choix.joues.length === 0);
    assert.equal(await operateur.getAttribute(bouton, 'aria-disabled'), null);
    await operateur.click('#btn-envoyer-choix');
    await operateur.waitForFunction(() => Paroles.app.choix.etape === 'pret');
  });

  test('éditeur : champ « Année » lu et enregistré', async () => {
    await operateur.click('#liste-conduite li[data-id] >> text=Essai D1');
    await operateur.click('#btn-modifier');
    await operateur.waitForSelector('[name="annee"]', { timeout: 5000 });
    assert.equal(await operateur.inputValue('[name="annee"]'), '1994');
    await operateur.fill('[name="annee"]', '1992');
    await operateur.click('.boite-editeur button:has-text("Enregistrer")', { timeout: 5000 });
    await operateur.waitForFunction(() => Paroles.app.emission.chansons.some((c) => c.titre === 'Essai D1' && c.annee === '1992'), null, { timeout: 5000 });
  });

  test('onglet « Habillage » : « Thèmes » et « Chansons » se règlent et se déplacent comme les scores', async () => {
    await operateur.click('#btn-preferences');
    await operateur.click('#preferences .prefs-onglets [data-onglet="habillage"]');
    await operateur.click('#preferences [data-element="themes"]');
    assert.deepEqual(await operateur.$$eval('#preferences .hab-cibles button', (b) => b.map((x) => x.textContent)),
      ['Thème 1', 'Thème 2', 'Thème 3', 'Thème 4', 'Thème choisi', 'Tous']);
    assert.equal(await operateur.$$eval('#preferences .apercu-habillage .element-themes.visible', (e) => e.length), 4);
    await operateur.click('#preferences [data-cible="4"]');
    assert.equal(await operateur.$$eval('#preferences .apercu-habillage .element-chansons.visible', (e) => e.length), 2,
      'thème choisi : l\'aperçu montre aussi les chansons');
    assert.equal(await operateur.$$eval('#preferences .apercu-habillage .element-themes.hab-selection', (e) => e.map((x) => x.dataset.place).join()), '4');
    await operateur.fill('#preferences [name="hab-y"]', '100');
    await operateur.press('#preferences [name="hab-y"]', 'Tab');
    await operateur.click('#preferences [data-element="chansons"]');
    assert.deepEqual(await operateur.$$eval('#preferences .hab-cibles button', (b) => b.map((x) => x.textContent)), ['Chanson 1', 'Chanson 2', 'Les deux']);
    assert.match(await operateur.textContent('#preferences [data-coordonnees]'), /^Chansons, chanson 1 : X \d+/);
    // Encart (0.8.5) : une seule place, pas de bouton « Déplacer » ; exemple dans l'aperçu.
    await operateur.click('#preferences [data-element="encart"]');
    assert.equal(await operateur.$$eval('#preferences .hab-cibles button', (b) => b.length), 0);
    assert.equal(await operateur.$eval('#preferences .apercu-habillage .element-encart.visible .element-texte', (e) => e.innerText.replace(/\s+/g, ' ').trim()), '40 points 6 mots manquants');
    assert.match(await operateur.textContent('#preferences [data-coordonnees]'), /^Encart : X \d+/);
    await operateur.click('#preferences [data-action="enregistrer"]');
    assert.equal(await operateur.evaluate(() => Paroles.app.preferences.habillage.themes.positions[4].y), 100);
  });

  test('aucune erreur dans les pages', () => {
    assert.deepEqual(erreurs, []);
  });
});
