/*
 * Tests de l'application de bureau (lot 7, Electron) : deux vraies instances
 * de Paroles, comme deux PC de la régie.
 *   - « Hôte » : crée la session partagée et pilote ;
 *   - « Poste 2 » : trouve la session toute seule, la rejoint comme écran de
 *     sortie 2 (incrustation) et suit l'hôte ;
 *   - « Seul » : travaille seul (mode autonome, comme la page web).
 * Les annonces sont envoyées à 127.0.0.1 sur un port de test (pas de
 * diffusion sur le réseau pendant les tests).
 *
 * Nécessite les dépendances du dossier bureau (npm --prefix bureau install),
 * Playwright, et un écran (sous Linux sans écran : xvfb-run).
 * npm run test:bureau
 */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { _electron: electron } = require('playwright');

const BUREAU = path.join(__dirname, '..', '..', 'bureau');
const EXECUTABLE = require(path.join(BUREAU, 'node_modules', 'electron'));
const PORT_DECOUVERTE = 42000 + Math.floor(Math.random() * 500);
const PORT_SERVEUR = 18500 + Math.floor(Math.random() * 400);
const DOSSIERS = [];

function lancer(nom) {
  const donnees = fs.mkdtempSync(path.join(os.tmpdir(), 'paroles-' + nom + '-'));
  DOSSIERS.push(donnees);
  return electron.launch({
    executablePath: EXECUTABLE,
    args: ['--no-sandbox', BUREAU],
    env: Object.assign({}, process.env, {
      PAROLES_DONNEES: donnees,
      PAROLES_DIFFUSION: '127.0.0.1',
      PAROLES_PORT_DECOUVERTE: String(PORT_DECOUVERTE),
      PAROLES_PORT: String(PORT_SERVEUR)
    })
  });
}

const texteSortie = (page) => page.evaluate(() => Paroles.renduSortie.texteVisible(document.getElementById('scene')));

let hote;
let poste2;
let fenetreHote;
let fenetrePoste2;
let sortie2;
const erreurs = [];
function surveiller(page) {
  page.on('pageerror', (e) => erreurs.push(page.url() + ' : ' + e.message));
}

before(async () => {
  hote = await lancer('hote');
  fenetreHote = await hote.firstWindow();
  surveiller(fenetreHote);
  await fenetreHote.waitForSelector('#btn-creer');
});
after(async () => {
  for (const a of [poste2, hote]) { if (a) await a.close().catch(() => {}); }
  DOSSIERS.forEach((d) => fs.rmSync(d, { recursive: true, force: true }));
});

describe('Application de bureau : accueil', () => {
  test('trois choix : travailler seul, créer une session, rejoindre une session', async () => {
    const titres = await fenetreHote.$$eval('.carte h2', (h) => h.map((x) => x.textContent));
    assert.deepEqual(titres, ['Travailler seul', 'Créer une session partagée', 'Rejoindre une session']);
    assert.match(await fenetreHote.textContent('#version'), /^version \d+\.\d+\.\d+$/);
    assert.match(await fenetreHote.textContent('#poste'), /^Ce poste : /);
  });
});

describe('Application de bureau : session partagée entre deux postes', () => {
  test('l\'hôte crée la session : écran opérateur en mode serveur, qui pilote', async () => {
    await fenetreHote.click('#btn-creer');
    await fenetreHote.waitForURL('http://localhost:' + PORT_SERVEUR + '/Paroles-app.html');
    await fenetreHote.waitForSelector('#mode-serveur:not([hidden])');
    await fenetreHote.waitForFunction(() => Paroles.app.pilote === true);
  });

  test('le poste 2 trouve la session tout seul', async () => {
    poste2 = await lancer('poste2');
    fenetrePoste2 = await poste2.firstWindow();
    surveiller(fenetrePoste2);
    await fenetrePoste2.waitForSelector('#sessions li', { timeout: 10000 });
    assert.match(await fenetrePoste2.textContent('#sessions li'), new RegExp('Session de .+127\\.0\\.0\\.1:' + PORT_SERVEUR));
  });

  test('le poste 2 la rejoint comme écran de sortie 2 (incrustation)', async () => {
    await fenetrePoste2.selectOption('#role', 'sortie2');
    const [fenetre] = await Promise.all([poste2.waitForEvent('window'), fenetrePoste2.click('#sessions li button')]);
    sortie2 = fenetre;
    surveiller(sortie2);
    await sortie2.waitForLoadState();
    assert.equal(sortie2.url(), 'http://127.0.0.1:' + PORT_SERVEUR + '/sortie.html?ecran=2');
    await fenetrePoste2.waitForSelector('#sorties:not([hidden])');
    assert.match(await fenetrePoste2.textContent('#sorties'), /Écran de sortie 2 affiché sur ce poste/);
  });

  test('l\'écran du poste 2 suit l\'hôte', async () => {
    await fenetreHote.setInputFiles('#fichier-import', {
      name: 'Essai.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('# titre: Essai\n# faux1: a b c\n# faux2: d e f\nPremière ligne\nEt moi [tous les soirs]\nLa fin')
    });
    await fenetreHote.waitForFunction(() => document.querySelectorAll('#liste-conduite li[data-id]').length === 1);
    await fenetreHote.dblclick('#liste-conduite li[data-id]');
    await fenetreHote.click('button[data-action="commencer"]');
    await sortie2.waitForFunction(() => /Première ligne/.test(Paroles.renduSortie.texteVisible(document.getElementById('scene'))));
    assert.equal(await sortie2.evaluate(() => document.getElementById('scene').dataset.mode), 'incrustation');
  });

  test('l\'hôte voit l\'écran du poste 2 sur ses voyants', async () => {
    await fenetreHote.waitForFunction(() => /Écran 2 : incrustation/.test(document.getElementById('voyants').textContent));
  });

  test('« Fermer l\'écran 2 » sur le poste 2', async () => {
    await fenetrePoste2.click('#sorties button');
    await fenetrePoste2.waitForSelector('#sorties', { state: 'hidden' });
  });
});

describe('Application de bureau : travailler seul', () => {
  test('« Travailler seul » ouvre l\'application habituelle (mode autonome, sans serveur)', async () => {
    const seul = await lancer('seul');
    const fenetre = await seul.firstWindow();
    surveiller(fenetre);
    await fenetre.waitForSelector('#btn-seul');
    await fenetre.click('#btn-seul');
    await fenetre.waitForURL(/\/app\/Paroles-app\.html$/);
    await fenetre.waitForSelector('#version');
    assert.match(await fenetre.textContent('#version'), /^version /);
    assert.equal(await fenetre.isVisible('#mode-serveur'), false);
    await seul.close();
  });

  test('aucune erreur JavaScript', () => {
    assert.deepEqual(erreurs, []);
  });
});
