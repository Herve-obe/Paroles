/*
 * Tests de l'interface, lot 9, version 0.9.0 : la finale du conducteur de
 * la production (décisions du formateur des 17 et 18 décembre 2026).
 * 4 candidats (manche 2 avec les candidats 3 et 4), candidats à l'écran,
 * « Finale » à la place de « La même chanson », panneau « Finale » :
 * « Préparer la finale… », « Commencer la finale », « Faire chanter le 2e
 * finaliste », « Terminer la finale », commandes du Stream Deck.
 *
 * Nécessite Playwright : npm run test:interface
 */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

const PAGE = 'file://' + path.join(__dirname, '..', '..', 'app', 'Paroles-app.html');

/* Chansons inventées (aucune parole réelle) : 2 manches de 4 thèmes de 2 chansons, une chanson de finale. */
function chanson(titre, theme, manche, points) {
  const lignes = ['# titre: ' + titre, '# theme: ' + theme];
  if (manche) lignes.push('# manche: ' + manche, '# points: ' + points);
  return {
    name: titre + '.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(lignes.concat(['# faux1: un autre soir', '# faux2: une autre nuit', 'Première ligne', 'Et moi [tous les soirs]', 'Fin']).join('\n'))
  };
}
const THEMES = [['Jazz', 1, 20], ['Soul', 1, 30], ['Pop', 1, 40], ['Rock', 1, 50],
  ['Disco', 2, 20], ['Funk', 2, 30], ['Rap', 2, 40], ['Blues', 2, 50]];
const CHANSONS = [chanson('Grand final', 'Finale')];
THEMES.forEach(([theme, manche, points]) => [1, 2].forEach((n) => CHANSONS.push(chanson(theme + ' ' + n, theme, manche, points))));

let navigateur;
let operateur;
const erreurs = [];

const enJeu = () => operateur.evaluate(() => Paroles.emission.enJeu(Paroles.app.emission));
const aEcran = () => operateur.evaluate(() => Paroles.emission.scoresAEcran(Paroles.app.emission).map((s) => s.nom + ' ' + s.points));

/** Joue la chanson chargée jusqu'au résultat, avec les mots donnés. */
async function jouerJusquAuResultat(mots) {
  await operateur.click('button[data-action="commencer"]');
  await operateur.click('button[data-action="ligneSuivante"]');
  await operateur.click('button[data-action="saisir"]');
  for (let i = 0; i < mots.length; i += 1) await operateur.fill('.case-mot[data-index="' + i + '"]', mots[i]);
  await operateur.click('button[data-action="bloquer"]');
  await operateur.click('button[data-action="reveler"]');
}

before(async () => {
  navigateur = await chromium.launch({ channel: 'chromium' });
  const contexte = await navigateur.newContext({ viewport: { width: 1920, height: 1080 } });
  operateur = await contexte.newPage();
  operateur.on('pageerror', (e) => erreurs.push(e.message));
  await operateur.goto(PAGE);
  await operateur.setInputFiles('#fichier-import', CHANSONS);
  await operateur.waitForFunction(() => document.querySelectorAll('#liste-conduite li[data-id]').length === 17);
  await operateur.evaluate(() => {
    Paroles.emission.definirCandidats(Paroles.app.emission, ['Alice', 'Bruno', 'Chloé', 'David']);
    Paroles.app.rafraichir();
  });
});
after(async () => { await navigateur.close(); });

describe('Lot 9 (0.9.0) : 4 candidats, candidats de la manche à l\'écran', () => {
  test('points en jeu : « Finale » à la place de « La même chanson »', async () => {
    const options = await operateur.$$eval('#en-jeu-points option', (o) => o.map((x) => x.textContent));
    assert.deepEqual(options, ['10 points', '20 points', '30 points', '40 points', '50 points', 'Finale']);
  });

  test('plus de 2 candidats : choix « À l\'écran », candidats 1 et 2 au départ', async () => {
    assert.ok(await operateur.isVisible('#scores-duo'));
    assert.equal(await operateur.inputValue('#scores-duo'), '1,2');
    assert.deepEqual(await aEcran(), ['Alice 0', 'Bruno 0']);
  });

  test('« Manche 2 » : candidats 3 et 4 à l\'écran, et au tour de l\'un d\'eux', async () => {
    await operateur.click('#btn-manche-2');
    await operateur.waitForFunction(() => Paroles.app.choix && Paroles.app.choix.manche === 2);
    assert.equal(await operateur.inputValue('#scores-duo'), '3,4');
    assert.deepEqual(await aEcran(), ['Chloé 0', 'David 0']);
    assert.match(await operateur.textContent('#choix-theme-boutons'), /Au tour de Chloé/);
  });

  test('« Préparer… » sur la manche 2 : « Choisit en premier » propose Chloé et David', async () => {
    await operateur.click('#btn-preparer-choix');
    await operateur.waitForSelector('#dialogue:not([hidden]) .preparer-choix');
    const noms = await operateur.$$eval('#dialogue select[name="premier"] option', (o) => o.map((x) => x.textContent));
    assert.deepEqual(noms, ['Chloé', 'David']);
    await operateur.selectOption('#dialogue select[name="manche"]', '1');
    const noms1 = await operateur.$$eval('#dialogue select[name="premier"] option', (o) => o.map((x) => x.textContent));
    assert.deepEqual(noms1, ['Alice', 'Bruno']);
    await operateur.click('#dialogue button:has-text("Annuler")');
    await operateur.waitForSelector('#dialogue', { state: 'hidden' });
  });

  test('chanson choisie en manche 2 : Chloé est en jeu et marque les points', async () => {
    await operateur.evaluate(async () => {
      const app = Paroles.app;
      await app.actionChoix({ type: 'envoyer' });
      await app.actionChoix({ type: 'designer', theme: 1 }); // Funk, 30 points
      await app.actionChoix({ type: 'valider' });
      await app.actionChoix({ type: 'choisir', chanson: 0 });
    });
    assert.equal((await enJeu()).candidat, 3);
    await jouerJusquAuResultat(['tous', 'les', 'soirs']);
    assert.deepEqual(await aEcran(), ['Chloé 30', 'David 0']);
  });

  test('choix « À l\'écran » à la main : retour aux candidats 1 et 2', async () => {
    await operateur.selectOption('#scores-duo', '1,2');
    assert.deepEqual(await aEcran(), ['Alice 0', 'Bruno 0']);
  });
});

describe('Lot 9 (0.9.0) : panneau « Finale »', () => {
  test('avant la préparation : seul « Préparer la finale… » est actif', async () => {
    assert.ok(await operateur.isEnabled('#btn-preparer-finale'));
    assert.ok(await operateur.isDisabled('#btn-finale-commencer'));
    assert.ok(await operateur.isDisabled('#btn-finale-second'));
    assert.ok(await operateur.isDisabled('#btn-finale-fin'));
  });

  test('« Préparer la finale… » : chanson imposée et finalistes proposés d\'après les scores', async () => {
    await operateur.evaluate(() => { Paroles.emission.definirAjustement(Paroles.app.emission, 1, 10); Paroles.app.rafraichir(); });
    await operateur.click('#btn-preparer-finale');
    await operateur.waitForSelector('#dialogue:not([hidden]) .preparer-finale');
    const id = await operateur.inputValue('#dialogue select[name="chanson"]');
    assert.equal(await operateur.evaluate((x) => Paroles.emission.trouver(Paroles.app.emission, x).titre, id), 'Grand final');
    assert.equal(await operateur.inputValue('#dialogue select[name="finaliste1"]'), '3', 'Chloé (30) avant Alice (10)');
    assert.equal(await operateur.inputValue('#dialogue select[name="finaliste2"]'), '1');
    await operateur.fill('#dialogue input[name="valeur"]', '100');
    await operateur.uncheck('#dialogue input[name="garderPoints"]');
    await operateur.click('#dialogue .actions button.principal');
    await operateur.waitForSelector('#dialogue', { state: 'hidden' });
    const f = await operateur.evaluate(() => Paroles.app.emission.finale);
    assert.deepEqual([f.finalistes, f.valeur, f.garderPoints, f.etape], [[3, 1], 100, false, 'prete']);
    assert.match(await operateur.textContent('#finale-etat'), /Grand final · finalistes : Chloé puis Alice · 100 points/);
  });

  test('« Inverser l\'ordre » et finalistes identiques refusés', async () => {
    await operateur.click('#btn-preparer-finale');
    await operateur.waitForSelector('#dialogue:not([hidden]) .preparer-finale');
    await operateur.click('#dialogue button:has-text("Inverser l\'ordre")');
    assert.equal(await operateur.inputValue('#dialogue select[name="finaliste1"]'), '1');
    await operateur.selectOption('#dialogue select[name="finaliste2"]', '1');
    assert.ok(await operateur.isDisabled('#dialogue .actions button.principal'));
    assert.match(await operateur.textContent('#dialogue .preparer-choix-erreurs'), /différents/);
    await operateur.click('#dialogue button:has-text("Annuler")');
    await operateur.waitForSelector('#dialogue', { state: 'hidden' });
    assert.deepEqual(await operateur.evaluate(() => Paroles.app.emission.finale.finalistes), [3, 1]);
  });

  test('« Commencer la finale » : chanson imposée chargée, Chloé en jeu pour 100 points, finalistes à l\'écran', async () => {
    await operateur.click('#btn-finale-commencer');
    await operateur.waitForFunction(() => Paroles.app.emission.finale.etape === 'premier');
    assert.equal(await operateur.evaluate(() => Paroles.app.chansonCourante().titre), 'Grand final');
    assert.deepEqual(await enJeu(), { candidat: 3, categorie: 'finale', points: 100 });
    assert.equal(await operateur.inputValue('#scores-duo'), '3,1');
    assert.deepEqual(await aEcran(), ['Chloé 0', 'Alice 0'], 'points des manches non gardés : finale seule');
    assert.ok(await operateur.isDisabled('#btn-finale-second'), 'pas avant le résultat');
  });

  test('mauvaise réponse du 1er : « Faire chanter le 2e finaliste », la chanson repart pour Alice', async () => {
    await jouerJusquAuResultat(['un', 'deux', 'trois']);
    assert.ok(await operateur.isEnabled('#btn-finale-second'));
    assert.ok(await operateur.isEnabled('#btn-finale-fin'));
    await operateur.click('#btn-finale-second');
    await operateur.waitForFunction(() => Paroles.app.emission.finale.etape === 'second');
    assert.equal((await enJeu()).candidat, 1);
    assert.equal(await operateur.evaluate(() => Paroles.app.jeu.phase), 'chargee');
    assert.match(await operateur.textContent('#finale-etat'), /Alice chante\. Résultats : Chloé : mauvaise réponse/);
  });

  test('bonne réponse du 2e : 100 points à l\'écran, puis « Terminer la finale » (commande finaleFin)', async () => {
    await jouerJusquAuResultat(['tous', 'les', 'soirs']);
    assert.deepEqual(await aEcran(), ['Chloé 0', 'Alice 100']);
    assert.ok(await operateur.isDisabled('#btn-finale-second'));
    await operateur.evaluate(() => Paroles.app.executer('finaleFin'));
    await operateur.waitForFunction(() => Paroles.app.emission.finale.etape === 'terminee');
    assert.match(await operateur.textContent('#finale-etat'), /Finale terminée\. Résultats : Chloé : mauvaise réponse ; Alice : bonne réponse/);
    const total = await operateur.$$eval('#scores-liste > span', (s) => s.map((x) => x.textContent));
    assert.deepEqual(total, ['Alice 110', 'Bruno 0', 'Chloé 30', 'David 0'], 'les totaux de l\'émission restent justes');
  });

  test('commande « finale » sur une finale commencée : confirmation avant de recommencer', async () => {
    await operateur.evaluate(() => { Paroles.app.executer('finale'); });
    await operateur.waitForSelector('#dialogue:not([hidden])');
    assert.match(await operateur.textContent('#dialogue'), /Recommencer la finale/);
    await operateur.click('#dialogue button:has-text("Annuler")');
    await operateur.waitForSelector('#dialogue', { state: 'hidden' });
    assert.equal(await operateur.evaluate(() => Paroles.app.emission.finale.etape), 'terminee');
  });

  test('aucune erreur dans la page', () => {
    assert.deepEqual(erreurs, []);
  });
});
