/*
 * Tests de l'interface, retours d'essai de la 0.4.2 (version 0.4.3) :
 * - glisser-déposer d'un dossier ;
 * - import d'une chanson sans mots à trouver : alerte et pastille « sans trou » ;
 * - comptage des points par candidat, « Finale » à valeur saisie, ajustement,
 *   remise à zéro ;
 * - scores à l'antenne sur demande (bouton et touche S) ;
 * - les mots ne bougent pas quand la correction remplace les mots faux.
 *
 * Nécessite Playwright : npm run test:interface
 */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

const PAGE = 'file://' + path.join(__dirname, '..', '..', 'app', 'index.html');

/* Chanson d'essai (paroles inventées) : trou de 3 mots, puis une ligne. */
function fichier(titre, avecTrou) {
  return {
    name: titre + '.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from([
      '# titre: ' + titre,
      '# theme: Essais',
      'Première ligne du couplet',
      avecTrou === false ? 'Et moi tous les soirs' : 'Et moi [tous les soirs]',
      'La ligne après'
    ].join('\n'))
  };
}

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

const texteEcran = (fenetre) => fenetre.evaluate(() => Paroles.renduSortie.texteVisible(document.getElementById('scene')));
const scores = () => operateur.$$eval('#scores-liste > span', (s) => s.map((x) => x.textContent));
const etape = () => operateur.textContent('#titre-etape');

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
  surveiller(operateur);
  await operateur.goto(PAGE);
  prompteur = await ouvrirEcran();
  incrustation = await ouvrirEcran();
});
after(async () => { await navigateur.close(); });

describe('Glisser-déposer d\'un dossier (retour d\'essai 0.4.2)', () => {
  test('un dossier déposé donne ses fichiers .txt, sous-dossiers compris ; les autres sont ignorés', async () => {
    const noms = await operateur.evaluate(async () => {
      // Entrées comme celles que donne Chrome pour un dossier déposé.
      const fichier = (nom) => ({ isFile: true, isDirectory: false, name: nom, file: (ok) => ok(new File(['# titre: ' + nom], nom)) });
      const dossier = (nom, contenu) => ({
        isFile: false, isDirectory: true, name: nom,
        createReader: () => {
          let lu = false; // le navigateur rend les entrées par paquets, puis un paquet vide
          return { readEntries: (ok) => { const paquet = lu ? [] : contenu; lu = true; ok(paquet); } };
        }
      });
      const r = await Paroles.fichiers.fichiersDesEntrees([
        dossier('Émission', [fichier('b.txt'), fichier('photo.jpg'), fichier('a.TXT'), dossier('Réserve', [fichier('c.txt')])])
      ]);
      return { noms: r.fichiers.map((f) => f.name), dossiers: r.dossiers };
    });
    assert.deepEqual(noms, { noms: ['a.TXT', 'b.txt', 'c.txt'], dossiers: 1 });
  });

  test('le dépôt du dossier importe ses chansons (sans message d\'erreur)', async () => {
    await operateur.evaluate(() => {
      const contenu = (titre, ligne) => '# titre: ' + titre + '\n# theme: Essais\nPremière ligne du couplet\n' + ligne + '\nLa ligne après';
      const fichier = (nom, texte) => ({ isFile: true, isDirectory: false, name: nom, file: (ok) => ok(new File([texte], nom)) });
      const dossier = {
        isFile: false, isDirectory: true, name: 'Émission',
        createReader: () => {
          let lu = false;
          return { readEntries: (ok) => {
            const paquet = lu ? [] : [
              fichier('1.txt', contenu('Essai A', 'Et moi [tous les soirs]')),
              fichier('2.txt', contenu('Essai B', 'Et moi [tous les soirs]')),
              fichier('notes.docx', 'pas une chanson')
            ];
            lu = true;
            ok(paquet);
          } };
        }
      };
      Paroles.fichiers.importerDepot(Paroles.app, { items: [{ kind: 'file', webkitGetAsEntry: () => dossier }], files: [] });
    });
    await operateur.waitForFunction(() => document.querySelectorAll('#liste-conduite li[data-id]').length === 2);
    // Compte rendu (fausses propositions absentes) : aucun fichier refusé.
    await operateur.waitForSelector('#dialogue:not([hidden])');
    const compteRendu = await operateur.textContent('#dialogue');
    assert.match(compteRendu, /2 chansons importées\./);
    assert.doesNotMatch(compteRendu, /refusé|ce n'est pas un fichier/);
    await operateur.click('#dialogue button:has-text("OK")');
  });
});

describe('Chanson sans mots à trouver (retour d\'essai 0.4.2)', () => {
  test('importée avec une alerte, puis repérée « sans trou » dans la conduite', async () => {
    await operateur.setInputFiles('#fichier-import', [fichier('Sans trou', false)]);
    await operateur.waitForSelector('#dialogue:not([hidden])');
    assert.match(await operateur.textContent('#dialogue'), /aucun mot à trouver/);
    assert.match(await operateur.textContent('#dialogue'), /Sans trou\.txt/);
    await operateur.click('#dialogue button:has-text("OK")');
    assert.equal(await operateur.locator('#liste-conduite li[data-id] .pastille-sans-trou').count(), 1);
    assert.match(await operateur.textContent('#liste-conduite li[data-id] >> nth=2'), /sans trou/);
  });

  test('« Monter » et « Descendre » : actifs dans un thème de plusieurs chansons', async () => {
    await operateur.click('#liste-conduite li[data-id] >> nth=2');
    assert.equal(await operateur.isDisabled('#btn-monter'), false);
    await operateur.click('#btn-monter');
    assert.match(await operateur.textContent('#liste-conduite li[data-id] >> nth=1'), /Sans trou/);
    await operateur.click('#btn-descendre');
    assert.match(await operateur.textContent('#liste-conduite li[data-id] >> nth=2'), /Sans trou/);
  });

  test('elle se charge et se déroule, sans saisie possible', async () => {
    await operateur.click('#btn-charger');
    assert.match(await operateur.textContent('#entete-chanson'), /sans trou/);
    await operateur.click('button[data-action="commencer"]');
    await operateur.click('button[data-action="ligneSuivante"]');
    assert.equal(await operateur.locator('button[data-action="saisir"]').count(), 0);
    await prompteur.waitForFunction(() => /Et moi tous les soirs/.test(Paroles.renduSortie.texteVisible(document.getElementById('scene'))));
  });
});

describe('Scores de l\'émission (retour d\'essai 0.4.2)', () => {
  test('au départ, 0 point pour chaque candidat', async () => {
    assert.deepEqual(await scores(), ['Candidat 1 0', 'Candidat 2 0']);
  });

  test('bonne réponse : le candidat gagne les points en jeu', async () => {
    await operateur.selectOption('#en-jeu-candidat', '1');
    await operateur.selectOption('#en-jeu-points', '20');
    await operateur.dblclick('#liste-conduite li[data-id] >> nth=0');
    await operateur.waitForSelector('#dialogue:not([hidden])'); // « Changer de chanson ? »
    await operateur.click('#dialogue button:has-text("Changer de chanson")');
    await jouerJusquAuResultat(['tous', 'les', 'soirs']);
    assert.deepEqual(await scores(), ['Candidat 1 20', 'Candidat 2 0']);
  });

  test('« Annuler » après le résultat retire les points ; les refaire les rend', async () => {
    await operateur.click('#btn-annuler');
    assert.deepEqual(await scores(), ['Candidat 1 0', 'Candidat 2 0']);
    await operateur.click('button[data-action="reveler"]');
    assert.deepEqual(await scores(), ['Candidat 1 20', 'Candidat 2 0']);
  });

  test('mauvaise réponse : 0 point', async () => {
    await operateur.selectOption('#en-jeu-candidat', '2');
    await operateur.selectOption('#en-jeu-points', '50');
    await operateur.click('button[data-action="chansonSuivante"]');
    await jouerJusquAuResultat(['tous', 'les', 'matins']);
    assert.deepEqual(await scores(), ['Candidat 1 20', 'Candidat 2 0']);
  });

  test('« Finale » : la valeur se saisit à la main', async () => {
    assert.equal(await operateur.isVisible('#en-jeu-valeur'), false, 'champ caché pour 10 à 50 points');
    await operateur.selectOption('#en-jeu-points', 'finale');
    assert.equal(await operateur.isVisible('#en-jeu-valeur'), true);
    await operateur.fill('#en-jeu-valeur', '80');
    assert.match(await operateur.textContent('#entete-chanson'), /Finale \(80 points\)/);
    // Rejouer la chanson B (en attendant « Rejouer la chanson » du lot 5) : la recharger.
    await operateur.click('#liste-conduite li[data-id] >> nth=0');
    await operateur.click('#btn-charger');
    await operateur.click('#liste-conduite li[data-id] >> nth=1');
    await operateur.click('#btn-charger');
    await jouerJusquAuResultat(['tous', 'les', 'soirs']);
    assert.deepEqual(await scores(), ['Candidat 1 20', 'Candidat 2 80']);
    assert.match(await operateur.textContent('#liste-conduite li[data-id] >> nth=1'), /Finale \(80 points\)/);
  });

  test('« Afficher les scores » (S) : les deux écrans montrent les scores à la place des paroles', async () => {
    await operateur.keyboard.press('s');
    await prompteur.waitForFunction(() => /Candidat 1 20 points Candidat 2 80 points/.test(Paroles.renduSortie.texteVisible(document.getElementById('scene'))));
    await incrustation.waitForFunction(() => /Candidat 1 20 points Candidat 2 80 points/.test(Paroles.renduSortie.texteVisible(document.getElementById('scene'))));
    assert.match(await operateur.textContent('#entete-chanson'), /Scores à l'antenne/);
    assert.match(await operateur.textContent('#btn-scores'), /Retirer les scores/);
    // Les scores tiennent dans le bandeau de l'incrustation.
    const deborde = await incrustation.evaluate(() => {
      const b = document.querySelector('.scores-sortie');
      return b.scrollWidth > b.clientWidth + 1;
    });
    assert.equal(deborde, false);
  });

  test('second appui : retour aux paroles ; une action de jeu retire aussi les scores', async () => {
    await operateur.click('#btn-scores');
    await prompteur.waitForFunction(() => !/points/.test(Paroles.renduSortie.texteVisible(document.getElementById('scene'))));
    await operateur.click('#btn-scores');
    await prompteur.waitForFunction(() => /points/.test(Paroles.renduSortie.texteVisible(document.getElementById('scene'))));
    await operateur.click('button[data-action="corriger"]');
    await prompteur.waitForFunction(() => !/points/.test(Paroles.renduSortie.texteVisible(document.getElementById('scene'))));
    assert.match(await operateur.textContent('#btn-scores'), /Afficher les scores/);
  });

  test('« Candidats et scores… » : ajustement à la main', async () => {
    await operateur.click('#btn-candidats');
    await operateur.waitForSelector('#dialogue:not([hidden])');
    await operateur.fill('#dialogue input[data-ajustement="1"]', '-5');
    await operateur.click('#dialogue button:has-text("Enregistrer")');
    assert.deepEqual(await scores(), ['Candidat 1 15', 'Candidat 2 80']);
  });

  test('« Remettre les scores à zéro » : avec confirmation', async () => {
    await operateur.click('#btn-candidats');
    await operateur.click('#dialogue button:has-text("Remettre les scores à zéro")');
    await operateur.waitForSelector('#dialogue:not([hidden]) >> text=Remettre les scores à zéro ?');
    await operateur.click('#dialogue button:has-text("Remettre à zéro")');
    assert.deepEqual(await scores(), ['Candidat 1 0', 'Candidat 2 0']);
    assert.doesNotMatch(await operateur.textContent('#liste-conduite li[data-id] >> nth=0'), /jouée/);
  });
});

describe('Correction sans décalage des mots (retour d\'essai 0.4.2)', () => {
  /** Position horizontale de chaque mot du trou sur un écran de sortie (points de la scène). */
  const positions = (fenetre) => fenetre.evaluate(() => Array.from(document.querySelectorAll('.ligne-sortie.trou .mot'))
    .map((m) => Math.round(m.getBoundingClientRect().left * 10) / 10));

  test('rouge puis vert : chaque mot reste à sa place', async () => {
    await operateur.click('#liste-conduite li[data-id] >> nth=0');
    await operateur.click('#btn-charger');
    await jouerJusquAuResultat(['tous', '', 'matinées']);
    await prompteur.waitForFunction(() => document.querySelectorAll('.ligne-sortie.trou .etat-faux').length === 2);
    await prompteur.waitForTimeout(500); // fin du mouvement des lignes
    const avant = { prompteur: await positions(prompteur), incrustation: await positions(incrustation) };
    await operateur.click('button[data-action="corriger"]');
    await prompteur.waitForFunction(() => document.querySelectorAll('.ligne-sortie.trou .etat-corrige').length === 2);
    await incrustation.waitForFunction(() => document.querySelectorAll('.ligne-sortie.trou .etat-corrige').length === 2);
    assert.deepEqual(await positions(prompteur), avant.prompteur);
    assert.deepEqual(await positions(incrustation), avant.incrustation);
    assert.match(await texteEcran(prompteur), /Et moi tous les soirs/);
    assert.doesNotMatch(await texteEcran(prompteur), /matinées/, 'le mot faux remplacé n\'est plus visible');
    assert.equal(await etape(), 'Étape : Correction affichée');
  });

  test('aucune erreur JavaScript', () => {
    assert.deepEqual(erreurs, []);
  });
});
