/*
 * Captures d'écran du mode d'emploi (pack de livraison).
 *
 * Pilote la vraie application dans Chromium (Playwright), sur les deux
 * chansons d'exemple aux paroles inventées, et enregistre les images dans
 * le dossier donné (par défaut docs/pack/captures, non suivi par git).
 * Utilisé par la CI avant la fabrication des PDF :
 *   node docs/pack/captures.js [dossier]
 */
'use strict';

const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright');

const RACINE = path.join(__dirname, '..', '..');
const APP = path.join(RACINE, 'app');
const SORTIE = path.resolve(process.argv[2] || path.join(__dirname, 'captures'));
const VUE = { width: 1600, height: 900 };
const ECHELLE = 1.25;

const fichierExemple = (nom) => ({
  name: nom,
  mimeType: 'text/plain',
  buffer: fs.readFileSync(path.join(APP, 'exemples', nom))
});

async function capturer(page, nom, options) {
  // Sans les messages passagers (« 2 chansons importées ») ni l'aide de l'écran de sortie.
  await page.evaluate(() => document.querySelectorAll('#notifications, #aide-sortie').forEach((e) => { e.style.display = 'none'; }));
  await page.waitForTimeout(400); // fin des fondus
  await page.screenshot(Object.assign({ path: path.join(SORTIE, nom + '.png') }, options || {}));
  console.log('Capture : ' + nom + '.png');
}

async function principal() {
  fs.mkdirSync(SORTIE, { recursive: true });
  const navigateur = await chromium.launch({ channel: 'chromium' });
  const contexte = await navigateur.newContext({ viewport: VUE, deviceScaleFactor: ECHELLE, locale: 'fr-FR' });
  const op = await contexte.newPage();
  const erreurs = [];
  op.on('pageerror', (e) => erreurs.push(e.message));
  await op.goto('file://' + path.join(APP, 'Paroles-app.html'));
  await op.waitForSelector('#version');

  // Les deux chansons d'exemple, puis deux écrans de sortie.
  await op.setInputFiles('#fichier-import', [fichierExemple('exemple-1-le-cafe-du-port.txt'), fichierExemple('exemple-2-neons-de-minuit.txt')]);
  await op.waitForFunction(() => document.querySelectorAll('#liste-conduite li[data-id]').length === 2);
  if (await op.isVisible('#dialogue')) await op.click('#dialogue button:has-text("OK")');
  const ecrans = [];
  for (let i = 0; i < 2; i++) {
    const [f] = await Promise.all([op.waitForEvent('popup'), op.click('#btn-ouvrir-ecran')]);
    await f.waitForLoadState();
    await f.setViewportSize({ width: 960, height: 540 });
    ecrans.push(f);
  }
  await op.bringToFront();

  // 1. Chanson chargée, titre affiché.
  await op.click('#liste-conduite li[data-id] >> nth=0');
  await op.click('#btn-charger');
  await op.click('button[data-action="afficherTitre"]');
  await capturer(op, 'operateur-chargee');

  // 2. Défilement : lignes à l'antenne.
  await op.click('button[data-action="commencer"]');
  await op.click('button[data-action="ligneSuivante"]'); // première ligne après l'intro
  await op.click('button[data-action="ligneSuivante"]');
  await op.click('button[data-action="ligneSuivante"]');
  await capturer(op, 'operateur-defilement');
  await capturer(ecrans[0], 'sortie-prompteur-ligne');

  // 3. Saisie de la proposition : deux mots validés, un mot faux.
  await op.click('button[data-action="ligneSuivante"]');
  await op.click('button[data-action="ligneSuivante"]');
  await capturer(op, 'operateur-trou');
  await op.click('button[data-action="saisir"]');
  // Les bons mots, sauf le 3e (« matins » au lieu de « soirs »).
  const attendus = await op.evaluate(() => Paroles.chanson.motsATrouver(Paroles.app.chansonCourante()).map((m) => m.mot));
  const cases = await op.locator('.case-mot').count();
  for (let i = 0; i < cases; i++) await op.fill('.case-mot[data-index="' + i + '"]', i === 2 ? 'matins' : attendus[i]);
  await op.press('.case-mot[data-index="' + (cases - 1) + '"]', 'Enter');
  await capturer(op, 'operateur-saisie');
  await capturer(ecrans[0], 'sortie-prompteur-saisie');

  // 4. Bloquer, révéler, correction.
  await op.click('button[data-action="bloquer"]');
  await capturer(op, 'operateur-bloque');
  await op.click('button[data-action="reveler"]');
  await capturer(op, 'operateur-revele');
  await capturer(ecrans[0], 'sortie-prompteur-revele');
  await capturer(ecrans[1], 'sortie-incrustation-revele');
  await op.click('button[data-action="corriger"]');
  await capturer(ecrans[0], 'sortie-prompteur-correction');

  // 5. Joker « 2 propositions » sur la seconde chanson.
  await op.click('#liste-conduite li[data-id] >> nth=1');
  await op.click('#btn-charger');
  if (await op.isVisible('#dialogue')) await op.click('#dialogue button:has-text("Changer de chanson")');
  await op.click('button[data-action="commencer"]');
  for (let i = 0; i < 4; i++) await op.click('button[data-action="ligneSuivante"]');
  await op.click('button[data-action="saisir"]');
  await op.click('button[data-action="jokerTroisPropositions"]');
  await capturer(op, 'operateur-joker3');
  await capturer(ecrans[0], 'sortie-prompteur-joker3');
  await op.click('#btn-annuler');

  // 6. Scores et noms à l'antenne (0.8.2) : leurs cadres sur l'incrustation, par-dessus les paroles.
  await op.click('#btn-scores');
  await op.click('#btn-noms');
  await capturer(ecrans[1], 'sortie-incrustation-scores');
  await op.click('#btn-scores');
  await op.click('#btn-noms');

  // 7. Fenêtres : éditeur, préférences, candidats et scores, journal.
  await op.click('#btn-arreter');
  if (await op.isVisible('#dialogue')) await op.click('#dialogue button.danger, #dialogue button:has-text("Arrêter")');
  await op.click('#liste-conduite li[data-id] >> nth=0');
  await op.click('#btn-modifier');
  await op.waitForSelector('#editeur:not([hidden])');
  await capturer(op, 'editeur');
  await op.keyboard.press('Escape');
  if (await op.isVisible('#editeur')) await op.click('#editeur button:has-text("Annuler")').catch(() => {});
  for (const onglet of ['emission', 'ecrans', 'jeu', 'raccourcis']) {
    await op.click('#btn-preferences');
    await op.waitForSelector('#preferences:not([hidden])');
    const bouton = op.locator('#preferences [data-onglet="' + onglet + '"]');
    if (await bouton.count()) await bouton.click();
    await capturer(op, 'preferences-' + onglet);
    await op.keyboard.press('Escape');
    await op.waitForSelector('#preferences', { state: 'hidden' });
  }
  // Habillage (lot 8, 0.8.2 et 0.8.3) : cadre d'essai sur le bandeau, les scores et les noms ;
  // l'onglet avec la grille et le score du candidat 2 choisi, puis l'incrustation habillée.
  await op.click('#btn-preferences');
  await op.click('#preferences [data-onglet="habillage"]');
  for (const element of ['bandeau', 'scores', 'noms', 'themes', 'chansons', 'encart']) {
    await op.click('#preferences [data-element="' + element + '"]');
    await op.click('#preferences [data-action="cadreEssai"]');
    await op.waitForFunction(() => /Cadre d'essai/.test(document.querySelector('#preferences [data-image-etat]').textContent));
  }
  await op.click('#preferences [data-element="scores"]');
  await op.click('#preferences [data-cible="1"]');
  await op.check('#preferences [name="grille-visible"]');
  await capturer(op, 'preferences-habillage');
  await op.uncheck('#preferences [name="grille-visible"]');
  // Police (0.8.3) : groupe « Texte » des noms, en italique pour la capture.
  await op.click('#preferences [data-element="noms"]');
  await op.check('#preferences [name="hab-italique"]');
  await op.locator('#preferences fieldset:has(legend:text("Texte"))').scrollIntoViewIfNeeded();
  await capturer(op, 'preferences-habillage-police');
  await op.uncheck('#preferences [name="hab-italique"]');
  await op.click('#preferences [data-action="enregistrer"]');
  await op.click('#liste-conduite li[data-id] >> nth=0');
  await op.click('#btn-charger');
  await op.click('button[data-action="commencer"]');
  await op.click('button[data-action="ligneSuivante"]');
  await op.click('#btn-scores');
  await op.click('#btn-noms');
  await capturer(ecrans[1], 'sortie-incrustation-habillage');
  await op.click('#btn-scores');
  await op.click('#btn-noms');
  await op.click('#btn-arreter');
  if (await op.isVisible('#dialogue')) await op.click('#dialogue button.danger, #dialogue button:has-text("Arrêter")');

  // Choix du thème (0.8.5) : 8 chansons inventées (titres seuls, sans paroles), 4 thèmes avec leurs points.
  await op.evaluate(() => {
    [['Années 80', 'Nuit de néon', 'Les Synthés', '1984'], ['Années 80', 'Cassette bleue', 'Duo Minuit', '1987'],
      ['Dessins animés', 'Le petit robot', 'Chorale du mercredi', '1992'], ['Dessins animés', 'Au pays des nuages', 'Studio Arc-en-ciel', '1996'],
      ['Variété', 'Le café du port', 'Les Marées Basses', '1987'], ['Variété', 'Néons de minuit', 'Clara Vence', '2003'],
      ['Musiques de film', 'Le grand départ', 'Orchestre du Phare', '1979'], ['Musiques de film', 'Sous la pluie d\'été', 'Lune Rousse', '2001']]
      .forEach(([theme, titre, artiste, annee]) => Paroles.emission.ajouterChanson(Paroles.app.emission,
        Paroles.chanson.creer({ titre, artiste, annee, theme, lignes: [] })));
    Paroles.app.rafraichir();
  });
  await op.click('#btn-preparer-choix');
  await op.waitForSelector('#dialogue:not([hidden]) .preparer-choix');
  await op.selectOption('#dialogue select[name="theme0"]', 'Années 80');
  await op.selectOption('#dialogue select[name="theme1"]', 'Dessins animés');
  await op.selectOption('#dialogue select[name="theme2"]', 'Variété');
  await op.selectOption('#dialogue select[name="theme3"]', 'Musiques de film');
  await capturer(op, 'preparer-choix');
  await op.click('#dialogue .actions button.principal');
  await op.keyboard.press('t');
  await op.waitForTimeout(2000);
  await op.keyboard.press('2');
  await capturer(ecrans[1], 'sortie-incrustation-choix-themes');
  await op.keyboard.press('v');
  await op.waitForTimeout(2600);
  await capturer(op, 'operateur-choix');
  await capturer(ecrans[1], 'sortie-incrustation-choix');
  await capturer(ecrans[0], 'sortie-prompteur-choix');
  // Choisir la chanson 1 (le thème passe « En jeu », 30 points), retirer le choix, puis charger
  // une chanson de démonstration avec des mots à trouver et afficher l'encart (P).
  await op.keyboard.press('1');
  await op.waitForTimeout(800);
  await op.keyboard.press('t');
  await op.waitForTimeout(800);
  await op.click('#liste-conduite li[data-id] >> nth=0');
  await op.click('#btn-charger');
  await op.keyboard.press('p');
  await op.waitForTimeout(800);
  await capturer(ecrans[1], 'sortie-incrustation-encart');
  await op.keyboard.press('p');

  // Finale (lot 9) : fenêtre « Préparer la finale », avec une chanson inventée du thème « Finale ».
  await op.evaluate(() => {
    Paroles.emission.ajouterChanson(Paroles.app.emission,
      Paroles.chanson.creer({ titre: 'Le dernier refrain', artiste: 'Les Marées Basses', annee: '1991', theme: 'Finale', lignes: [] }));
    Paroles.app.rafraichir();
  });
  await op.click('#btn-preparer-finale');
  await op.waitForSelector('#dialogue:not([hidden]) .preparer-finale');
  await op.fill('#dialogue input[name="valeur"]', '100');
  await capturer(op, 'preparer-finale');
  await op.click('#dialogue button:has-text("Annuler")');
  await op.waitForSelector('#dialogue', { state: 'hidden' });

  await op.click('#btn-candidats');
  await op.waitForSelector('#dialogue:not([hidden])');
  await capturer(op, 'candidats-scores');
  await op.keyboard.press('Escape');
  await op.click('#btn-journal');
  await op.waitForSelector('#dialogue:not([hidden])');
  await capturer(op, 'journal');
  await op.keyboard.press('Escape');

  // 8. Accueil de l'application de bureau (fonctions du poste simulées).
  const accueil = await contexte.newPage();
  await accueil.addInitScript(() => {
    window.parolesBureau = {
      infos: async () => ({
        version: '', nomPoste: 'REGIE-PC2', adresses: ['172.23.0.21'],
        ecrans: [{ id: 1, nom: 'Moniteur 1 (1920 × 1080), principal' }, { id: 2, nom: 'Moniteur 2 (1920 × 1080)' }],
        sessions: [{ nom: 'REGIE-PC1', adresse: '172.23.0.12', port: 8080, version: '' }]
      }),
      travaillerSeul: async () => true, creerSession: async () => ({ ok: true }), rejoindre: async () => ({ ok: true }),
      fermerSortie: async () => true, surSessions: () => {}, surSorties: () => {}
    };
  });
  await accueil.goto('file://' + path.join(RACINE, 'bureau', 'accueil.html'));
  await accueil.waitForSelector('#sessions li');
  const version = await op.evaluate(() => Paroles.VERSION);
  await accueil.evaluate((v) => {
    document.getElementById('version').textContent = 'version ' + v;
    document.querySelector('#sessions .adresse').textContent = '172.23.0.12:8080 · version ' + v;
  }, version);
  await capturer(accueil, 'bureau-accueil');

  // 9. Mode serveur : page des liens et écran opérateur qui ne pilote pas.
  const { creer } = require(path.join(RACINE, 'serveur', 'paroles-serveur.js'));
  const serveur = creer({ dossierApp: APP });
  const port = await serveur.ecouter(18900 + Math.floor(Math.random() * 90), '127.0.0.1');
  const pilote = await contexte.newPage();
  await pilote.goto('http://127.0.0.1:' + port + '/Paroles-app.html');
  await pilote.waitForFunction(() => Paroles.app.pilote === true);
  const aide = await contexte.newPage();
  await aide.goto('http://127.0.0.1:' + port + '/aide-serveur');
  await capturer(aide, 'aide-serveur', { fullPage: true });
  const second = await (await navigateur.newContext({ viewport: VUE, deviceScaleFactor: ECHELLE })).newPage();
  await second.goto('http://127.0.0.1:' + port + '/Paroles-app.html');
  await second.waitForSelector('#non-pilote:not([hidden])');
  await capturer(second, 'non-pilote');
  await serveur.arreter();

  await navigateur.close();
  if (erreurs.length) { console.error('Erreurs JavaScript :\n' + erreurs.join('\n')); process.exit(1); }
}

principal().catch((e) => { console.error(e); process.exit(1); });
