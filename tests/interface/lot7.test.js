/*
 * Tests de l'interface, lot 7 : mode serveur local (section 2.1).
 *
 * Le serveur est démarré ici, puis chaque « poste » est un contexte de
 * navigateur séparé (rien de commun entre eux, comme deux PC du réseau) :
 *   - régie : l'écran opérateur qui pilote ;
 *   - poste 2 : un écran de sortie ouvert par son lien ;
 *   - OBS : la source navigateur à fond transparent ;
 *   - poste 3 : un second écran opérateur (il ne doit pas pouvoir piloter).
 * Le Stream Deck est simulé par des requêtes GET /action/<nom>.
 *
 * Critère de validation du lot 7 : deux postes synchronisés ; une source OBS
 * transparente ; une action déclenchée depuis le Stream Deck.
 *
 * Nécessite Playwright : npm run test:interface
 */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const { creer } = require('../../serveur/paroles-serveur.js');

const APP = path.join(__dirname, '..', '..', 'app');

function fichier(titre) {
  return {
    name: titre + '.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(['# titre: ' + titre, '# faux1: a b c d', '# faux2: e f g h',
      'Première ligne du couplet', 'Et moi [tous les soirs],', '[été] comme hiver', 'La ligne après le trou'].join('\n'))
  };
}

let serveur;
let base;
let navigateur;
let regie;
let poste2;
let obs;
const erreurs = [];

function surveiller(page) {
  page.on('pageerror', (e) => erreurs.push(page.url() + ' : ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(page.url() + ' : ' + m.text()); });
}

async function nouveauPoste(chemin) {
  const contexte = await navigateur.newContext({ viewport: { width: 1600, height: 900 } });
  const page = await contexte.newPage();
  surveiller(page);
  await page.goto(base + chemin);
  return page;
}

const texteEcran = (page) => page.evaluate(() => Paroles.renduSortie.texteVisible(document.getElementById('scene')));
async function attendreTexte(page, motif) {
  await page.waitForFunction((m) => new RegExp(m).test(Paroles.renduSortie.texteVisible(document.getElementById('scene'))), motif.source);
}

/** Bouton du Stream Deck : requête GET, comme Bitfocus Companion. */
function streamDeck(action) {
  return new Promise((resoudre) => http.get(base + '/action/' + action, (res) => {
    let t = '';
    res.on('data', (m) => { t += m; });
    res.on('end', () => resoudre({ code: res.statusCode, texte: t }));
  }));
}

before(async () => {
  serveur = creer({ dossierApp: APP });
  const port = await serveur.ecouter(0, '127.0.0.1');
  base = 'http://127.0.0.1:' + port;
  navigateur = await chromium.launch({ channel: 'chromium' });
});
after(async () => {
  await navigateur.close();
  await serveur.arreter();
});

describe('Lot 7 : deux postes synchronisés par le serveur local', () => {
  test('régie : l\'écran opérateur s\'ouvre en mode serveur et pilote', async () => {
    regie = await nouveauPoste('/Paroles-app.html');
    await regie.waitForSelector('#mode-serveur:not([hidden])');
    await regie.waitForFunction(() => Paroles.app.pilote === true);
    assert.equal(await regie.isVisible('#non-pilote'), false);
    await regie.setInputFiles('#fichier-import', [fichier('Essai A'), fichier('Essai B')]);
    await regie.waitForFunction(() => document.querySelectorAll('#liste-conduite li[data-id]').length === 2);
  });

  test('poste 2 : l\'écran de sortie ouvert par son lien suit la régie', async () => {
    poste2 = await nouveauPoste('/sortie.html?ecran=1');
    await regie.dblclick('#liste-conduite li[data-id] >> nth=0');
    await regie.click('button[data-action="commencer"]');
    await attendreTexte(poste2, /^Première ligne du couplet/);
  });

  test('la régie voit l\'écran du poste 2 comme ouvert (voyant)', async () => {
    await regie.waitForFunction(() => /Écran 1 : prompteur/.test(document.getElementById('voyants').textContent));
  });

  test('une touche frappée sur le poste 2 agit sur la régie', async () => {
    await poste2.click('body');
    await poste2.keyboard.press('Space');
    await regie.waitForFunction(() => document.querySelector('.ligne-op.antenne') && document.querySelector('.ligne-op.antenne').dataset.ligne === '1');
  });
});

describe('Lot 7 : source navigateur OBS ou vMix à fond transparent', () => {
  test('« &fond=transparent » : page et scène transparentes, bandeau opaque, aucun texte d\'aide', async () => {
    obs = await nouveauPoste('/sortie.html?ecran=2&fond=transparent');
    await attendreTexte(obs, /Et moi/);
    const fonds = await obs.evaluate(() => [document.documentElement, document.body, document.getElementById('scene')]
      .map((e) => getComputedStyle(e).backgroundColor));
    assert.deepEqual(fonds, ['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0)']);
    assert.equal(await obs.evaluate(() => getComputedStyle(document.querySelector('.bandeau-incrustation')).backgroundColor), 'rgb(20, 33, 61)');
    assert.equal(await obs.isVisible('#aide-sortie'), false);
  });

  test('capture d\'écran : les pixels hors du bandeau sont vraiment transparents', async () => {
    await obs.setViewportSize({ width: 960, height: 540 });
    const image = await obs.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: 50, height: 50 } });
    // PNG avec canal alpha : le pixel (0, 0) a une opacité nulle.
    const alpha = await obs.evaluate(async (b64) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + b64;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      return ctx.getImageData(5, 5, 1, 1).data[3];
    }, image.toString('base64'));
    assert.equal(alpha, 0);
  });
});

describe('Lot 7 : commandes du Stream Deck', () => {
  test('GET /action/ligneSuivante : la régie passe à la ligne suivante, les écrans suivent', async () => {
    const r = await streamDeck('ligneSuivante');
    assert.equal(r.code, 200);
    await regie.waitForFunction(() => document.querySelector('.ligne-op.antenne').dataset.ligne === '2');
    await attendreTexte(poste2, /comme hiver/); // 3e ligne de la chanson, masquée par des « _ »
  });

  test('« Noir » puis « Noir » : tous les écrans se vident puis réaffichent', async () => {
    await streamDeck('noir');
    await poste2.waitForFunction(() => document.getElementById('scene').classList.contains('noir'));
    await streamDeck('noir');
    await poste2.waitForFunction(() => !document.getElementById('scene').classList.contains('noir'));
  });

  test('une commande n\'agit pas pendant qu\'une fenêtre est ouverte à la régie', async () => {
    await regie.click('#btn-preferences');
    await streamDeck('lignePrecedente');
    await regie.waitForTimeout(200);
    assert.equal(await regie.evaluate(() => document.querySelector('.ligne-op.antenne').dataset.ligne), '2');
    await regie.keyboard.press('Escape');
  });
});

describe('Lot 7 : un seul pilote', () => {
  let poste3;

  test('un second écran opérateur ne pilote pas et le dit clairement', async () => {
    poste3 = await nouveauPoste('/Paroles-app.html');
    await poste3.waitForSelector('#non-pilote:not([hidden])');
    assert.match(await poste3.textContent('#non-pilote-texte'), /du poste 127\.0\.0\.1 pilote déjà/);
    // Ses touches n'agissent sur rien.
    await poste3.keyboard.press('Space');
    await regie.waitForTimeout(200);
    assert.equal(await regie.evaluate(() => document.querySelector('.ligne-op.antenne').dataset.ligne), '2');
  });

  test('« Prendre la main » : après confirmation, le poste 3 pilote et la régie est prévenue', async () => {
    await poste3.click('#btn-prendre-main');
    await poste3.waitForSelector('#dialogue:not([hidden]) >> text=Prendre la main ?');
    await poste3.click('#dialogue button:has-text("Prendre la main")');
    await poste3.waitForSelector('#non-pilote', { state: 'hidden' });
    await regie.waitForSelector('#non-pilote:not([hidden])');
    // Le poste 3 (conduite vide) envoie son affichage : les écrans se vident.
    await poste2.waitForFunction(() => Paroles.renduSortie.texteVisible(document.getElementById('scene')) === '');
  });

  test('la régie reprend la main ; les écrans retrouvent son affichage', async () => {
    await regie.click('#btn-prendre-main');
    await regie.click('#dialogue button:has-text("Prendre la main")');
    await regie.waitForSelector('#non-pilote', { state: 'hidden' });
    await attendreTexte(poste2, /comme hiver/);
    await poste3.waitForSelector('#non-pilote:not([hidden])');
  });

  test('aucune erreur JavaScript', () => {
    assert.deepEqual(erreurs, []);
  });
});
