/*
 * Tests de l'interface, lot 6 : préférences, raccourcis modifiables,
 * sauvegarde automatique, fichier d'émission, journal (sections 11, 11.1, 12).
 *
 * Critère de validation du lot 6 : « Rechargement en pleine chanson sans
 * perte ; raccourci modifié actif et conservé ».
 *
 * Nécessite Playwright : npm run test:interface
 */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

const PAGE = 'file://' + path.join(__dirname, '..', '..', 'app', 'Paroles-app.html');

function fichier(titre, theme) {
  return {
    name: titre + '.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from([
      '# titre: ' + titre,
      '# artiste: Les Essais',
      '# theme: ' + (theme || 'Essais'),
      '# faux1: tous les matins hiver',
      '# faux2: toutes ces nuits encore',
      'Première ligne du couplet',
      'Et moi [tous les soirs],',
      '[été] comme hiver',
      'La ligne après le trou'
    ].join('\n'))
  };
}

let navigateur;
let operateur;
let prompteur;
const erreurs = [];

function surveiller(page) {
  page.on('pageerror', (e) => erreurs.push(page.url() + ' : ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(page.url() + ' : ' + m.text()); });
}

const etape = () => operateur.textContent('#titre-etape');
const aideMemoire = () => operateur.textContent('#aide-memoire');
const texteEcran = () => prompteur.evaluate(() => Paroles.renduSortie.texteVisible(document.getElementById('scene')));

/** Simule la fenêtre « Enregistrer sous » de Chrome : le texte écrit est gardé dans window.ecrits. */
async function fauxEnregistrerSous() {
  await operateur.evaluate(() => {
    window.ecrits = {};
    window.showSaveFilePicker = async (o) => ({
      name: o.suggestedName,
      // Décodage qui garde le BOM éventuel (Blob.text() le retirerait).
      createWritable: async () => ({
        write: async (b) => { window.ecrits[o.suggestedName] = new TextDecoder('utf-8', { ignoreBOM: true }).decode(await b.arrayBuffer()); },
        close: async () => {}
      })
    });
  });
}

/*
 * Touche F13 (absente des claviers, envoyée par exemple par un Stream Deck) :
 * Playwright ne la connaît pas, on l'envoie comme un vrai clavier à Chrome.
 */
async function toucheF13() {
  const cdp = await operateur.context().newCDPSession(operateur);
  for (const type of ['rawKeyDown', 'keyUp']) {
    await cdp.send('Input.dispatchKeyEvent', { type, key: 'F13', code: 'F13', windowsVirtualKeyCode: 124, nativeVirtualKeyCode: 124 });
  }
  await cdp.detach();
}

async function ouvrirPreferences(onglet) {
  await operateur.click('#btn-preferences');
  await operateur.waitForSelector('#preferences:not([hidden])');
  if (onglet) await operateur.click('#preferences [data-onglet="' + onglet + '"]');
}

before(async () => {
  navigateur = await chromium.launch({ channel: 'chromium' });
  const contexte = await navigateur.newContext({ viewport: { width: 1920, height: 1080 } });
  operateur = await contexte.newPage();
  surveiller(operateur);
  await operateur.goto(PAGE);
  await operateur.setInputFiles('#fichier-import', [fichier('Essai A', 'Mer'), fichier('Essai B')]);
  await operateur.waitForFunction(() => document.querySelectorAll('#liste-conduite li[data-id]').length === 2);
  const [fenetre] = await Promise.all([operateur.waitForEvent('popup'), operateur.click('#btn-ouvrir-ecran')]);
  prompteur = fenetre;
  surveiller(prompteur);
  await prompteur.waitForLoadState();
  await prompteur.setViewportSize({ width: 960, height: 540 });
});
after(async () => { await navigateur.close(); });

describe('Préférences (section 11)', () => {
  test('« Préférences » ouvre une fenêtre à 5 onglets (« Habillage » depuis le lot 8)', async () => {
    await ouvrirPreferences();
    assert.deepEqual(await operateur.$$eval('#preferences .prefs-onglets button', (b) => b.map((x) => x.textContent)),
      ['Émission', 'Écrans de sortie', 'Habillage', 'Jeu', 'Raccourcis']);
  });

  test('nom de l\'émission et éléments affichés : appliqués à l\'enregistrement', async () => {
    await operateur.fill('#preferences [name="nomEmission"]', 'Paroles BTS 2027');
    await operateur.uncheck('#preferences [name="element-aideMemoire"]');
    await operateur.check('#preferences [name="element-themeTitre"]');
    await operateur.check('#preferences [name="element-candidatTitre"]');
    // Une nouvelle émission s'appelle « Émission JJ/MM » (retour d'essai 0.6.1) ; rien ne change avant « Enregistrer ».
    assert.match(await operateur.textContent('#nom-emission'), /^Émission \d{2}\/\d{2}$/, 'rien ne change avant « Enregistrer »');
    await operateur.click('#preferences button:has-text("Enregistrer")');
    assert.equal(await operateur.isVisible('#preferences'), false);
    assert.equal(await operateur.textContent('#nom-emission'), 'Paroles BTS 2027');
    assert.equal(await operateur.isVisible('.aide-memoire'), false);
  });

  test('écran titre : thème et nom du candidat', async () => {
    await operateur.dblclick('#liste-conduite li[data-id] >> nth=1'); // Essai A (thème Mer)
    await operateur.click('button[data-action="afficherTitre"]');
    await prompteur.waitForFunction(() => Array.from(document.querySelectorAll('.titre-sortie > div')).map((d) => d.textContent).join(' | ') === 'Essai A | Les Essais | Mer | Candidat 1');
  });

  test('« Annuler » avec des changements : confirmation, rien n\'est appliqué', async () => {
    await ouvrirPreferences('jeu');
    await operateur.fill('#preferences [name="jokers2"]', '3');
    await operateur.click('#preferences button:has-text("Annuler")');
    await operateur.waitForSelector('#dialogue:not([hidden]) >> text=Abandonner les changements ?');
    await operateur.click('#dialogue button:has-text("Abandonner")');
    assert.match(await operateur.textContent('#jokers-restants'), /« 2 mots » : 1/);
  });

  test('jokers par candidat, écrans de sortie, taille du texte, couleurs', async () => {
    await ouvrirPreferences('jeu');
    await operateur.fill('#preferences [name="jokers2"]', '2');
    await operateur.click('#preferences [data-onglet="ecrans"]');
    await operateur.selectOption('#preferences [name="tailleMode"]', 'fixe');
    await operateur.fill('#preferences [name="taillePourcent"]', '120');
    await operateur.fill('#preferences [name="couleur-propose"]', '#ff8800');
    await operateur.click('#preferences button:has-text("Enregistrer")');
    assert.match(await operateur.textContent('#jokers-restants'), /« 2 mots » : 2/);
    await prompteur.waitForFunction(() => getComputedStyle(document.getElementById('scene')).getPropertyValue('--echelle-texte').trim() === '1.2');
    await prompteur.waitForFunction(() => getComputedStyle(document.getElementById('scene')).getPropertyValue('--propose').trim() === '#ff8800');
  });
});

describe('Raccourcis modifiables (section 11.1)', () => {
  test('« Changer » puis F13 : la touche remplace R pour « Révéler le résultat »', async () => {
    await ouvrirPreferences('raccourcis');
    await operateur.click('#preferences .rangee-raccourci[data-action="reveler"] button:has-text("Changer")');
    assert.match(await operateur.textContent('#message-raccourci'), /appuyez sur la nouvelle touche/);
    await toucheF13();
    assert.equal(await operateur.textContent('#preferences .rangee-raccourci[data-action="reveler"] .raccourci-touches'), 'F13×');
  });

  test('touche refusée (Tab) : message, on peut réessayer ou Échap', async () => {
    await operateur.click('#preferences .rangee-raccourci[data-action="corriger"] button:has-text("Ajouter")');
    await operateur.keyboard.press('Tab');
    assert.match(await operateur.textContent('#message-raccourci'), /ne peut pas servir de raccourci/);
    await operateur.keyboard.press('Escape');
    assert.equal(await operateur.textContent('#message-raccourci'), '');
    assert.equal(await operateur.isVisible('#preferences'), true, 'Échap annule la saisie de la touche, pas la fenêtre');
  });

  test('touche déjà utilisée : signalée ; « Remplacer » la retire de l\'autre action', async () => {
    await operateur.click('#preferences .rangee-raccourci[data-action="corriger"] button:has-text("Changer")');
    await operateur.keyboard.press('F1');
    assert.match(await operateur.textContent('#message-raccourci'), /F1 sert déjà à « Noir/);
    await operateur.click('#message-raccourci button:has-text("Remplacer")');
    assert.equal(await operateur.textContent('#preferences .rangee-raccourci[data-action="corriger"] .raccourci-touches'), 'F1×');
    assert.equal(await operateur.textContent('#preferences .rangee-raccourci[data-action="noir"] .raccourci-touches'), 'aucune touche');
    await operateur.click('#preferences button:has-text("Rétablir les touches par défaut")');
    assert.equal(await operateur.textContent('#preferences .rangee-raccourci[data-action="noir"] .raccourci-touches'), 'F1×');
    // On garde F13 pour « Révéler » (le test suivant s'en sert).
    await operateur.click('#preferences .rangee-raccourci[data-action="reveler"] button:has-text("Changer")');
    await toucheF13();
    await operateur.click('#preferences [data-onglet="emission"]');
    await operateur.check('#preferences [name="element-aideMemoire"]');
    await operateur.click('#preferences button:has-text("Enregistrer")');
  });

  test('« Rétablir les touches par défaut » est en haut, avant la ligne des messages et la liste (retour d\'essai 0.6.2)', async () => {
    await ouvrirPreferences('raccourcis');
    const ordre = await operateur.$$eval('#preferences .pref-raccourcis > *', (e) => e.map((x) => x.className || x.tagName));
    assert.deepEqual(ordre, ['pref-aide', 'outils-raccourcis', 'message-raccourci', 'liste-raccourcis']);
    await operateur.click('#preferences button:has-text("Annuler")');
  });

  test('les boutons du bandeau ne portent plus de touche figée (retour d\'essai 0.6.2)', async () => {
    assert.equal(await operateur.locator('.bandeau-boutons kbd, #btn-scores kbd').count(), 0);
  });

  test('le raccourci modifié est actif et l\'aide-mémoire le montre', async () => {
    assert.match(await aideMemoire(), /F13Révéler le résultat/);
    assert.doesNotMatch(await aideMemoire(), /^RRévéler/m);
    await operateur.click('button[data-action="commencer"]'); // le titre était affiché : intro
    await operateur.click('button[data-action="ligneSuivante"]'); // ligne 1
    await operateur.click('button[data-action="ligneSuivante"]'); // ligne 2 : passage à trou
    await operateur.click('button[data-action="saisir"]');
    await operateur.fill('.case-mot[data-index="0"]', 'tous');
    await operateur.click('button[data-action="bloquer"]');
    await operateur.keyboard.press('r');
    assert.equal(await etape(), 'Étape : Proposition bloquée', 'R ne révèle plus');
    await toucheF13();
    assert.equal(await etape(), 'Étape : Résultat révélé');
    assert.equal((await operateur.textContent('button[data-action="corriger"] kbd')), 'Maj+R');
  });
});

describe('Sauvegarde automatique : rechargement en pleine chanson sans perte (section 12)', () => {
  test('en pleine saisie, cases tapées non validées comprises', async () => {
    await operateur.dblclick('#liste-conduite li[data-id] >> nth=0'); // Essai B (thème Essais, avant Mer)
    await operateur.click('button[data-action="commencer"]');
    await operateur.click('button[data-action="ligneSuivante"]');
    await operateur.click('button[data-action="saisir"]');
    await operateur.fill('.case-mot[data-index="0"]', 'tous');
    await operateur.keyboard.press('Enter'); // « tous » validé, en jaune
    await operateur.fill('.case-mot[data-index="1"]', 'le'); // tapé, pas validé
    await operateur.click('#liste-conduite li[data-id] >> nth=0'); // une action quelconque : sauvegarde
    await operateur.reload();
    await operateur.waitForSelector('#dialogue:not([hidden]) >> text=Reprendre là où on en était ?');
    assert.match(await operateur.textContent('#dialogue'), /2 chansons, « Essai B » en cours/);
    await operateur.click('#dialogue button:has-text("Reprendre")');
    assert.equal(await etape(), 'Étape : Saisie de la proposition');
    assert.deepEqual(await operateur.$$eval('.case-mot', (c) => c.map((x) => x.value)), ['tous', 'le', '', '']);
    // Retour d'essai 0.6.0 : le curseur revient dans la case où l'on tapait ;
    // Ctrl+Z y agit sur la frappe et ne fait pas revenir à une étape précédente.
    assert.equal(await operateur.evaluate(() => document.activeElement.dataset.index), '1');
    await operateur.keyboard.press('Control+z');
    assert.equal(await etape(), 'Étape : Saisie de la proposition');
    assert.match(await operateur.textContent('#liste-conduite'), /jouée · mauvaise réponse/, 'résultat d\'Essai A gardé');
    assert.equal(await operateur.textContent('#nom-emission'), 'Paroles BTS 2027', 'nom de l\'émission repris');
    assert.match(await aideMemoire(), /F13Révéler le résultat/, 'raccourci modifié conservé');
  });

  test('l\'écran de sortie retrouve l\'affichage en cours', async () => {
    await prompteur.waitForFunction(() => /Et moi tous/.test(Paroles.renduSortie.texteVisible(document.getElementById('scene'))));
  });

  test('« Annuler la dernière action » marche encore après la reprise, sans effacer ce qui est tapé', async () => {
    await operateur.click('#btn-annuler');
    assert.equal(await etape(), 'Étape : Saisie de la proposition');
    // Retour d'essai 0.6.2 : la validation de « tous » est annulée sur les écrans,
    // mais les cases gardent la frappe, repérée comme non validée (bordure orange).
    await prompteur.waitForFunction(() => !/Et moi tous/.test(Paroles.renduSortie.texteVisible(document.getElementById('scene'))));
    assert.deepEqual(await operateur.$$eval('.case-mot', (c) => c.map((x) => x.value)), ['tous', 'le', '', '']);
    assert.deepEqual(await operateur.$$eval('.case-mot', (c) => c.map((x) => x.classList.contains('non-valide'))), [true, true, false, false]);
  });
});

describe('Fichier d\'émission (section 12)', () => {
  test('« Enregistrer l\'émission » : fichier .json au schéma 1 ; le rappel disparaît', async () => {
    assert.match(await operateur.getAttribute('#btn-enregistrer', 'class') || '', /a-enregistrer/, 'rappel : jamais enregistrée');
    await fauxEnregistrerSous();
    await operateur.click('#btn-enregistrer');
    await operateur.waitForFunction(() => Object.keys(window.ecrits).length === 1);
    const ecrits = await operateur.evaluate(() => window.ecrits);
    const nom = Object.keys(ecrits)[0];
    assert.match(nom, /^Paroles BTS 2027 \d{4}-\d{2}-\d{2}\.json$/);
    const donnees = JSON.parse(ecrits[nom].replace(/^﻿/, ''));
    assert.equal(donnees.schema, 1);
    assert.equal(donnees.emission.chansons.length, 2);
    assert.equal(donnees.emission.nom, 'Paroles BTS 2027', 'le nom est enregistré avec l\'émission');
    assert.doesNotMatch(await operateur.getAttribute('#btn-enregistrer', 'class') || '', /a-enregistrer/);
    // Une modification fait revenir le rappel.
    await operateur.selectOption('#en-jeu-points', '30');
    assert.match(await operateur.getAttribute('#btn-enregistrer', 'class') || '', /a-enregistrer/);
  });

  test('« Ouvrir une émission » : confirmation, puis l\'émission du fichier remplace la conduite', async () => {
    const em = await operateur.evaluate(() => {
      const e = Paroles.emission.creer();
      e.nom = 'Émission du fichier';
      Paroles.emission.ajouterChanson(e, Paroles.chanson.creer({ titre: 'Chanson du fichier', lignes: Paroles.chanson.analyserTexte('a [b]').lignes }));
      return Paroles.sauvegarde.versFichier(e, null, 'test');
    });
    await operateur.setInputFiles('#emission-import', { name: 'Autre.json', mimeType: 'application/json', buffer: Buffer.from(em) });
    await operateur.waitForSelector('#dialogue:not([hidden]) >> text=Remplacer l\'émission en cours ?');
    await operateur.click('#dialogue button:has-text("Ouvrir")');
    assert.deepEqual(await operateur.$$eval('#liste-conduite li[data-id] .conduite-titre', (l) => l.map((x) => x.textContent)), ['Chanson du fichier']);
    assert.equal(await etape(), 'Étape : Aucune chanson chargée');
    assert.equal(await operateur.textContent('#nom-emission'), 'Émission du fichier', 'le nom vient du fichier');
    assert.match(await aideMemoire(), /F13Révéler le résultat/, 'fichier sans préférences : les préférences restent');
  });

  test('fichier refusé : message clair', async () => {
    await operateur.setInputFiles('#emission-import', { name: 'Mauvais.json', mimeType: 'application/json', buffer: Buffer.from('{"schema":1}') });
    await operateur.waitForSelector('#dialogue:not([hidden]) >> text=Fichier refusé');
    await operateur.click('#dialogue button:has-text("OK")');
  });
});

describe('Nouvelle émission (retour d\'essai 0.6.0)', () => {
  test('émission non enregistrée : « Enregistrer d\'abord » proposé ; sans enregistrer, la conduite se vide', async () => {
    await operateur.selectOption('#en-jeu-points', '40'); // une modification non enregistrée
    await operateur.click('#btn-nouvelle-emission');
    await operateur.waitForSelector('#dialogue:not([hidden]) >> text=Nouvelle émission ?');
    assert.equal(await operateur.locator('#dialogue button:has-text("Enregistrer d\'abord")').count(), 1);
    await operateur.click('#dialogue button:has-text("Nouvelle émission sans enregistrer")');
    assert.equal(await operateur.locator('#liste-conduite li[data-id]').count(), 0);
    // Retour d'essai 0.6.1 : le nom repart à « Émission JJ/MM » (jour du PC) ; les préférences restent.
    assert.match(await operateur.textContent('#nom-emission'), /^Émission \d{2}\/\d{2}$/);
    assert.match(await aideMemoire(), /F13Révéler le résultat/, 'préférences gardées');
    assert.deepEqual(await operateur.$$eval('#scores-liste > span', (s) => s.map((x) => x.textContent)), ['Candidat 1 0', 'Candidat 2 0']);
  });
});

describe('Journal (section 12, décision 23)', () => {
  test('les moments clés sont notés et s\'exportent en .csv (point-virgule, UTF-8 avec BOM)', async () => {
    await fauxEnregistrerSous();
    await operateur.click('#btn-journal');
    await operateur.waitForSelector('#dialogue:not([hidden]) >> text=Journal');
    const fenetre = await operateur.textContent('#dialogue');
    assert.match(fenetre, /Résultat révélé/);
    assert.match(fenetre, /Reprise après rechargement/);
    await operateur.click('#dialogue button:has-text("Exporter le journal (.csv)")');
    await operateur.waitForFunction(() => Object.keys(window.ecrits).length === 1);
    const ecrits = await operateur.evaluate(() => window.ecrits);
    const nom = Object.keys(ecrits)[0];
    assert.match(nom, /^Journal Émission \d{2}-\d{2} \d{4}-\d{2}-\d{2}\.csv$/);
    const csv = ecrits[nom];
    assert.equal(csv.charAt(0), '﻿');
    assert.notEqual(csv.charAt(1), '﻿', 'un seul BOM');
    const lignes = csv.slice(1).split('\r\n');
    assert.equal(lignes[0], 'Date;Heure;Chanson;Candidat;Événement;Détail');
    assert.ok(lignes.some((l) => /^\d{2}\/\d{2}\/\d{4};\d{2}:\d{2}:\d{2}\.\d{3};Essai A;Candidat 1;Chanson lancée;$/.test(l)), 'chanson lancée');
    assert.ok(lignes.some((l) => /;Essai A;Candidat 1;Passage à trou;/.test(l)), 'passage à trou');
    assert.ok(lignes.some((l) => /;Essai A;Candidat 1;Proposition bloquée;tous _ _ _$/.test(l)), 'proposition bloquée');
    assert.ok(lignes.some((l) => /;Essai A;Candidat 1;Résultat révélé;mauvaise réponse$/.test(l)), 'résultat');
  });

  test('« Vider le journal » : après confirmation', async () => {
    await operateur.click('#btn-journal');
    await operateur.click('#dialogue button:has-text("Vider le journal")');
    await operateur.click('#dialogue button:has-text("Vider")');
    await operateur.click('#btn-journal');
    assert.match(await operateur.textContent('#dialogue'), /Aucun événement/);
    await operateur.click('#dialogue button:has-text("Fermer")');
  });

  test('aucune erreur JavaScript', () => {
    assert.deepEqual(erreurs, []);
  });
});
