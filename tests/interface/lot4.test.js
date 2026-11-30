/*
 * Tests de l'interface, lot 4 : saisie de la proposition, blocage,
 * révélation, correction, statut.
 *
 * Critère de validation du lot 4 : « Scénarios tout juste, partiellement
 * faux et cases vides conformes ».
 *
 * Nécessite Playwright : npm run test:interface
 */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

const PAGE = 'file://' + path.join(__dirname, '..', '..', 'app', 'Paroles-app.html');

/* Chanson d'essai (paroles inventées) : trou de 4 mots sur 2 lignes, puis une ligne. */
function fichier(titre) {
  return {
    name: titre + '.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from([
      '# titre: ' + titre,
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

/** Mots du trou sur un écran de sortie : texte visible et état (classe etat-…), dans l'ordre. */
function motsEcran(fenetre) {
  return fenetre.evaluate(() => Array.from(document.querySelectorAll('.ligne-sortie'))
    .sort((a, b) => Number(a.dataset.index) - Number(b.dataset.index))
    .flatMap((l) => Array.from(l.querySelectorAll('.mot')))
    .filter((m) => !m.classList.contains('etat-normal'))
    // Le mot invisible qui réserve la place (mot faux, bon mot) n'est pas lu.
    .map((m) => ({ texte: (m.querySelector('.mot-texte') || m).textContent, etat: (m.className.match(/etat-(\w+)/) || [])[1] || '' })));
}

/** Attend que les mots du trou d'un écran correspondent à ce qui est attendu. */
async function attendreMots(fenetre, attendu) {
  const debut = Date.now();
  let dernier;
  while (Date.now() - debut < 6000) {
    dernier = await motsEcran(fenetre);
    if (JSON.stringify(dernier) === JSON.stringify(attendu)) return;
    await fenetre.waitForTimeout(50);
  }
  assert.deepEqual(dernier, attendu);
}

/** Statut affiché sur un écran de sortie (texte), ou '' s'il n'est pas visible. */
function statutEcran(fenetre) {
  return fenetre.evaluate(() => {
    const s = document.querySelector('.statut-sortie.visible');
    return s ? s.textContent : '';
  });
}

const etape = () => operateur.textContent('#titre-etape');

before(async () => {
  navigateur = await chromium.launch({ channel: 'chromium' });
  const contexte = await navigateur.newContext({ viewport: { width: 1920, height: 1080 } });
  operateur = await contexte.newPage();
  surveiller(operateur);
  await operateur.goto(PAGE);
  await operateur.setInputFiles('#fichier-import', [fichier('Essai A'), fichier('Essai B')]);
  await operateur.waitForFunction(() => document.querySelectorAll('#liste-conduite li[data-id]').length === 2);
  prompteur = await ouvrirEcran();
  incrustation = await ouvrirEcran();
});
after(async () => { await navigateur.close(); });

describe('Lot 4, scénario « tout juste » (au clavier)', () => {
  test('le défilement continue après le passage à trou (retour d\'essai 0.4.0)', async () => {
    await operateur.keyboard.press('ArrowDown');
    await operateur.keyboard.press('Enter'); // Commencer
    await operateur.keyboard.press('Space'); // ligne 2 : passage à trou
    await operateur.keyboard.press('Space'); // ligne 3 : passage à trou
    await operateur.keyboard.press('Space'); // ligne 4 : après le trou
    assert.equal(await operateur.evaluate(() => document.querySelector('.ligne-op.antenne').dataset.ligne), '3');
    await prompteur.waitForFunction(() => /^La ligne après le trou/.test(Paroles.renduSortie.texteVisible(document.getElementById('scene'))));
    await operateur.keyboard.press('ArrowLeft');
    await operateur.keyboard.press('ArrowLeft');
    assert.equal(await etape(), 'Étape : Passage à trou');
  });

  test('« Saisir la proposition » (Entrée) : une case par mot, le curseur dans la première', async () => {
    await operateur.keyboard.press('Enter');
    assert.equal(await etape(), 'Étape : Saisie de la proposition');
    assert.equal(await operateur.locator('.case-mot').count(), 4);
    assert.equal(await operateur.evaluate(() => document.activeElement.dataset.index), '0');
  });

  test('toutes les lignes du trou ensemble ; dans l\'incrustation, le bandeau s\'agrandit', async () => {
    await attendreMots(prompteur, [
      { texte: '____', etat: 'vide' }, { texte: '___', etat: 'vide' }, { texte: '_____', etat: 'vide' }, { texte: '___', etat: 'vide' }
    ]);
    assert.equal(await incrustation.locator('.ligne-sortie.trou').count(), 2);
    const hauteur = await incrustation.evaluate(() => parseFloat(document.querySelector('.bandeau-incrustation').style.height));
    assert.ok(hauteur > 140, 'bandeau agrandi : ' + hauteur);
  });

  test('la frappe ne s\'affiche pas en direct ; Entrée valide la proposition (jaune)', async () => {
    await operateur.keyboard.type('Tous');
    await operateur.keyboard.press('Space');
    await operateur.keyboard.type('les');
    await operateur.keyboard.press('Tab');
    await operateur.keyboard.type('soirs');
    await operateur.keyboard.press('Space');
    await operateur.keyboard.type('ete');
    await operateur.waitForTimeout(200);
    assert.deepEqual((await motsEcran(prompteur)).map((m) => m.etat), ['vide', 'vide', 'vide', 'vide'], 'rien avant la validation');
    await operateur.keyboard.press('Enter');
    assert.equal(await etape(), 'Étape : Saisie de la proposition', 'Entrée ne bloque pas');
    await attendreMots(incrustation, [
      { texte: 'Tous', etat: 'propose' }, { texte: 'les', etat: 'propose' }, { texte: 'soirs', etat: 'propose' }, { texte: 'ete', etat: 'propose' }
    ]);
  });

  test('Ctrl+Entrée bloque : la proposition passe en bleu', async () => {
    await operateur.keyboard.press('Control+Enter');
    assert.equal(await etape(), 'Étape : Proposition bloquée');
    assert.equal(await operateur.isDisabled('.case-mot[data-index="0"]'), true, 'cases non modifiables');
    await attendreMots(prompteur, [
      { texte: 'Tous', etat: 'bloque' }, { texte: 'les', etat: 'bloque' }, { texte: 'soirs', etat: 'bloque' }, { texte: 'ete', etat: 'bloque' }
    ]);
  });

  test('R révèle tout le résultat : tout en vert, sans statut à l\'écran', async () => {
    await operateur.keyboard.press('r');
    assert.equal(await etape(), 'Étape : Résultat révélé');
    await attendreMots(incrustation, [
      { texte: 'tous', etat: 'juste' }, { texte: 'les', etat: 'juste' }, { texte: 'soirs', etat: 'juste' }, { texte: 'été', etat: 'juste' }
    ]);
    assert.equal(await statutEcran(prompteur), '', 'jamais de « Bonne réponse » à l\'écran (retour d\'essai 0.4.1)');
    assert.equal(await statutEcran(incrustation), '');
    assert.match(await operateur.textContent('#liste-conduite li[data-id] >> nth=0'), /jouée · bonne réponse/, 'le résultat reste noté pour l\'opérateur');
  });

  test('Maj+R : correction (rien à corriger, tout reste vert)', async () => {
    await operateur.keyboard.press('Shift+R');
    assert.equal(await etape(), 'Étape : Correction affichée');
    await attendreMots(prompteur, [
      { texte: 'tous', etat: 'juste' }, { texte: 'les', etat: 'juste' }, { texte: 'soirs', etat: 'juste' }, { texte: 'été', etat: 'juste' }
    ]);
  });

  test('« Ligne suivante » après la révélation : la ligne qui suit le trou', async () => {
    await operateur.keyboard.press('Space');
    await prompteur.waitForFunction(() => /La ligne après le trou/.test(Paroles.renduSortie.texteVisible(document.getElementById('scene'))));
    assert.equal(await statutEcran(prompteur), '');
  });
});

describe('Lot 4, scénario « partiellement faux, case vide » (à la souris)', () => {
  test('« Chanson suivante » charge la chanson B', async () => {
    await operateur.click('button[data-action="chansonSuivante"]');
    assert.match(await operateur.textContent('#titre-chanson'), /Essai B/);
    await operateur.click('button[data-action="commencer"]');
    await operateur.click('button[data-action="ligneSuivante"]');
    await operateur.click('button[data-action="saisir"]');
  });

  test('« Valider la proposition » (bouton) : la proposition part en jaune ; la frappe suivante reste cachée', async () => {
    await operateur.fill('.case-mot[data-index="0"]', 'tous');
    await operateur.fill('.case-mot[data-index="2"]', 'matins');
    await operateur.click('button[data-action="validerProposition"]');
    await attendreMots(prompteur, [
      { texte: 'tous', etat: 'propose' }, { texte: '___', etat: 'vide' }, { texte: 'matins', etat: 'propose' }, { texte: '___', etat: 'vide' }
    ]);
    await operateur.fill('.case-mot[data-index="3"]', 'été');
    await operateur.waitForTimeout(200);
    assert.equal((await motsEcran(prompteur))[3].etat, 'vide', 'pas encore validé');
    assert.match(await operateur.getAttribute('.case-mot[data-index="3"]', 'class'), /non-valide/, 'case repérée comme non validée');
  });

  test('« Bloquer » retient les cases telles qu\'elles sont (bleu)', async () => {
    await operateur.click('button[data-action="bloquer"]');
    assert.equal(await etape(), 'Étape : Proposition bloquée');
    await attendreMots(prompteur, [
      { texte: 'tous', etat: 'bloque' }, { texte: '___', etat: 'vide' }, { texte: 'matins', etat: 'bloque' }, { texte: 'été', etat: 'bloque' }
    ]);
  });

  test('« Annuler la dernière action » revient à la saisie ; « Débloquer » demande confirmation', async () => {
    await operateur.click('#btn-annuler');
    assert.equal(await etape(), 'Étape : Saisie de la proposition');
    await operateur.click('button[data-action="bloquer"]');
    await operateur.click('button[data-action="debloquer"]');
    await operateur.waitForSelector('#dialogue:not([hidden])');
    await operateur.click('#dialogue button:has-text("Débloquer")');
    assert.equal(await etape(), 'Étape : Saisie de la proposition');
    assert.equal(await operateur.inputValue('.case-mot[data-index="2"]'), 'matins', 'rien n\'est perdu');
    await operateur.click('button[data-action="bloquer"]');
  });

  test('l\'opérateur voit la suggestion juste / faux de chaque mot', async () => {
    const suggestions = await operateur.$$eval('.bascule-mot', (b) => b.map((x) => x.textContent));
    assert.deepEqual(suggestions, ['Juste', 'Faux', 'Faux', 'Juste']);
  });

  test('« Révéler le résultat » : justes en vert, faux en rouge, sans délai', async () => {
    await operateur.click('button[data-action="reveler"]');
    await attendreMots(prompteur, [
      { texte: 'tous', etat: 'juste' }, { texte: '___', etat: 'faux' }, { texte: 'matins', etat: 'faux' }, { texte: 'été', etat: 'juste' }
    ]);
    await operateur.waitForTimeout(2000);
    assert.equal((await motsEcran(prompteur))[2].etat, 'faux', 'pas de correction automatique');
    assert.equal(await statutEcran(prompteur), '', 'jamais de « Mauvaise réponse » : les mots en rouge suffisent');
  });

  test('« Afficher la correction » : les faux sont remplacés par le bon mot, en vert', async () => {
    await operateur.click('button[data-action="corriger"]');
    await attendreMots(prompteur, [
      { texte: 'tous', etat: 'juste' }, { texte: 'les', etat: 'corrige' }, { texte: 'soirs', etat: 'corrige' }, { texte: 'été', etat: 'juste' }
    ]);
    const couleurs = await prompteur.evaluate(() => {
      const c = (sel) => getComputedStyle(document.querySelector(sel)).color;
      return { juste: c('.mot.etat-juste'), corrige: c('.mot.etat-corrige') };
    });
    assert.equal(couleurs.corrige, couleurs.juste, 'la correction est verte, comme les mots justes');
    assert.equal(await statutEcran(incrustation), '');
  });

  test('une bascule manuelle (faute de frappe) passe le mot en juste', async () => {
    await operateur.click('.bascule-mot[data-index="2"]');
    await attendreMots(prompteur, [
      { texte: 'tous', etat: 'juste' }, { texte: 'les', etat: 'corrige' }, { texte: 'soirs', etat: 'juste' }, { texte: 'été', etat: 'juste' }
    ]);
    assert.match(await operateur.textContent('#liste-conduite li[data-id] >> nth=1'), /jouée · mauvaise réponse/);
  });

  test('« Rejouer la chanson » est visible (il arrive au lot 5)', async () => {
    assert.equal(await operateur.isVisible('button[data-action="rejouer"]'), true);
  });
});

describe('Candidat et points en jeu, choisis d\'abord (retour d\'essai 0.4.1)', () => {
  test('les chansons jouées gardent le candidat et les points avec lesquels elles ont été jouées', async () => {
    assert.match(await operateur.textContent('#liste-conduite li[data-id] >> nth=0'), /Candidat 1/);
  });

  test('en haut de la conduite : « Candidat » et « Points » en jeu, indépendants des chansons', async () => {
    await operateur.selectOption('#en-jeu-candidat', '2');
    await operateur.selectOption('#en-jeu-points', '40');
    assert.match(await operateur.textContent('#entete-chanson'), /En jeu : Candidat 2 · 40 points/);
    assert.match(await operateur.textContent('#liste-conduite li[data-id] >> nth=0'), /Candidat 1/, 'les chansons déjà jouées ne changent pas');
  });

  test('la chanson jouée ensuite est notée avec le candidat et les points en jeu', async () => {
    await operateur.click('#liste-conduite li[data-id] >> nth=0');
    await operateur.click('#btn-charger');
    await operateur.click('button[data-action="commencer"]');
    await operateur.click('button[data-action="ligneSuivante"]');
    await operateur.click('button[data-action="saisir"]');
    await operateur.click('button[data-action="bloquer"]');
    await operateur.click('button[data-action="reveler"]');
    assert.match(await operateur.textContent('#liste-conduite li[data-id] >> nth=0'), /Candidat 2 · 40 points/);
  });

  test('« Candidats » : les noms se modifient', async () => {
    await operateur.click('#btn-candidats');
    await operateur.waitForSelector('#dialogue:not([hidden])');
    await operateur.fill('#dialogue input[data-candidat="1"]', 'Léa');
    await operateur.fill('#dialogue input[data-candidat="2"]', 'Tom');
    await operateur.click('#dialogue button:has-text("Enregistrer")');
    assert.match(await operateur.textContent('#liste-conduite li[data-id] >> nth=0'), /Tom · 40 points/);
    assert.match(await operateur.textContent('#en-jeu-candidat'), /Léa/);
    assert.match(await operateur.textContent('#entete-chanson'), /En jeu : Tom · 40 points/);
  });

  test('l\'éditeur de chanson n\'a plus les champs candidat, catégorie ni mode', async () => {
    await operateur.click('#btn-modifier');
    assert.equal(await operateur.locator('#editeur select[name="candidat"]').count(), 0);
    assert.equal(await operateur.locator('#editeur select[name="categorie"]').count(), 0);
    assert.equal(await operateur.locator('#editeur input[name="mode"]').count(), 0);
    await operateur.keyboard.press('Escape');
  });
});

describe('Fond de l\'incrustation (OBS, vMix, chroma key)', () => {
  test('fond magenta pour la découpe par OBS ou vMix', async () => {
    await operateur.selectOption('#choix-fond', 'magenta');
    await incrustation.waitForFunction(() => getComputedStyle(document.getElementById('scene')).backgroundColor === 'rgb(255, 0, 255)');
  });

  test('fond bleu : le bandeau passe en gris anthracite', async () => {
    await operateur.selectOption('#choix-fond', 'bleu');
    await incrustation.waitForFunction(() => getComputedStyle(document.getElementById('scene')).backgroundColor === 'rgb(0, 71, 187)');
    const bandeau = await incrustation.evaluate(() => getComputedStyle(document.querySelector('.bandeau-incrustation')).backgroundColor);
    assert.equal(bandeau, 'rgb(43, 47, 54)');
  });

  test('le texte d\'aide de l\'écran de sortie disparaît seul (pour la capture)', async () => {
    await incrustation.mouse.move(100, 100);
    assert.equal(await incrustation.isVisible('#aide-sortie'), true);
    await incrustation.waitForFunction(() => document.getElementById('aide-sortie').hidden, null, { timeout: 6000 });
  });

  test('aucune erreur JavaScript', () => {
    assert.deepEqual(erreurs, []);
  });
});
