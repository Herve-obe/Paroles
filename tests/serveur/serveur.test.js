/*
 * Tests du serveur local (lot 7, section 2.1) : un vrai serveur est démarré
 * sur ce PC, puis interrogé comme le feraient les navigateurs, OBS, vMix ou
 * Bitfocus Companion.
 *
 * npm run test:serveur
 */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { creer, ACTIONS } = require('../../serveur/paroles-serveur.js');

const APP = path.join(__dirname, '..', '..', 'app');
let s;
let port;

/** Requête simple : { code, type, corps }. */
function requete(methode, chemin, corps) {
  return new Promise((resoudre, rejeter) => {
    const req = http.request({ host: '127.0.0.1', port, path: chemin, method: methode, headers: { 'Content-Type': 'application/json' } }, (res) => {
      let texte = '';
      res.setEncoding('utf8');
      res.on('data', (m) => { texte += m; });
      res.on('end', () => resoudre({ code: res.statusCode, type: res.headers['content-type'] || '', corps: texte, entetes: res.headers }));
    });
    req.on('error', rejeter);
    if (corps !== undefined) req.write(typeof corps === 'string' ? corps : JSON.stringify(corps));
    req.end();
  });
}

/** Ouvre un flux d'événements, comme un navigateur ; garde les messages reçus. */
function flux(parametres) {
  return new Promise((resoudre) => {
    const recus = [];
    const req = http.get({ host: '127.0.0.1', port, path: '/evenements?' + parametres }, (res) => {
      let tampon = '';
      res.setEncoding('utf8');
      res.on('data', (m) => {
        tampon += m;
        let i;
        while ((i = tampon.indexOf('\n\n')) >= 0) {
          const bloc = tampon.slice(0, i);
          tampon = tampon.slice(i + 2);
          bloc.split('\n').filter((l) => l.indexOf('data: ') === 0).forEach((l) => recus.push(JSON.parse(l.slice(6))));
        }
      });
      resoudre({ recus, fermer: () => req.destroy(), attendre: (condition) => attendre(() => recus.find(condition)) });
    });
  });
}

function attendre(trouver, delai) {
  const fin = Date.now() + (delai || 2000);
  return new Promise((resoudre, rejeter) => {
    const essai = () => {
      const r = trouver();
      if (r) resoudre(r);
      else if (Date.now() > fin) rejeter(new Error('rien reçu à temps'));
      else setTimeout(essai, 15);
    };
    essai();
  });
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

before(async () => {
  s = creer({ dossierApp: APP });
  port = await s.ecouter(0, '127.0.0.1');
});
after(async () => { await s.arreter(); });

describe('Fichiers de l\'application', () => {
  test('« / » mène à l\'écran opérateur', async () => {
    const r = await requete('GET', '/');
    assert.equal(r.code, 302);
    assert.equal(r.entetes.location, '/Paroles-app.html');
  });

  test('les fichiers sont servis avec le bon type, sans cache', async () => {
    const page = await requete('GET', '/Paroles-app.html');
    assert.equal(page.code, 200);
    assert.match(page.type, /text\/html/);
    assert.match(page.corps, /Paroles/);
    assert.equal(page.entetes['cache-control'], 'no-store');
    const script = await requete('GET', '/js/version.js');
    assert.match(script.type, /javascript/);
  });

  test('jamais de fichier en dehors du dossier de l\'application', async () => {
    for (const chemin of ['/../package.json', '/%2e%2e/package.json', '/js/../../CDC_Application_Paroles.md']) {
      const r = await requete('GET', chemin);
      assert.ok(r.code === 403 || r.code === 404, chemin + ' : ' + r.code);
      assert.doesNotMatch(r.corps, /"name": "paroles"|Cahier des charges/);
    }
  });

  test('fichier absent : 404', async () => {
    assert.equal((await requete('GET', '/rien.html')).code, 404);
  });
});

describe('Relais entre l\'écran opérateur et les écrans de sortie', () => {
  let operateur;
  let sortie;

  test('le premier écran opérateur pilote', async () => {
    operateur = await flux('role=operateur&client=op1');
    const m = await operateur.attendre((x) => x.type === 'pilote');
    assert.equal(m.pilote, true);
  });

  test('l\'affichage du pilote part vers les écrans de sortie', async () => {
    sortie = await flux('role=sortie&ecran=2&client=s1');
    const r = await requete('POST', '/message?client=op1', { type: 'etat', marque: 'paroles', id: 'op1-1', seq: 1, affichage: { type: 'vide' } });
    assert.equal(r.code, 204);
    const m = await sortie.attendre((x) => x.type === 'etat');
    assert.equal(m.id, 'op1-1');
  });

  test('un écran qui arrive reçoit tout de suite l\'affichage en cours', async () => {
    const tard = await flux('role=sortie&ecran=1&client=s2');
    const m = await tard.attendre((x) => x.type === 'etat');
    assert.equal(m.id, 'op1-1');
    tard.fermer();
  });

  test('image de l\'habillage (lot 8) : relayée, puis rejouée avant l\'affichage à un écran qui arrive', async () => {
    const donnees = 'data:image/png;base64,' + 'A'.repeat(1500000); // une image de l'ordre de 1,1 Mo
    const r = await requete('POST', '/message?client=op1', { type: 'image', marque: 'paroles', id: 'op1-img', empreinte: '0a1b2c3d-1500022', donnees });
    assert.equal(r.code, 204);
    await sortie.attendre((x) => x.type === 'image');
    const tard = await flux('role=sortie&ecran=1&client=s3');
    await tard.attendre((x) => x.type === 'etat');
    const ordre = tard.recus.map((x) => x.type);
    assert.ok(ordre.indexOf('image') >= 0 && ordre.indexOf('image') < ordre.indexOf('etat'), ordre.join(', '));
    tard.fermer();
  });

  test('message de plus de 3 Mo refusé', async () => {
    const r = await requete('POST', '/message?client=op1', { type: 'image', marque: 'paroles', id: 'op1-gros', empreinte: 'x', donnees: 'A'.repeat(3100000) })
      .catch(() => ({ code: 'coupé' }));
    assert.notEqual(r.code, 204);
  });

  test('les écrans de sortie parlent au pilote (présence, touches)', async () => {
    await requete('POST', '/message?client=s1', { type: 'presence', marque: 'paroles', id: 's1-1', ecran: 2 });
    const m = await operateur.attendre((x) => x.type === 'presence');
    assert.equal(m.ecran, 2);
  });

  test('un second écran opérateur ne pilote pas et ne peut pas envoyer d\'affichage', async () => {
    const second = await flux('role=operateur&client=op2');
    const m = await second.attendre((x) => x.type === 'pilote');
    assert.equal(m.pilote, false);
    assert.equal(m.adressePilote, '127.0.0.1');
    const r = await requete('POST', '/message?client=op2', { type: 'etat', marque: 'paroles', id: 'op2-1', seq: 9 });
    assert.equal(r.code, 409);
    await pause(100);
    assert.equal(sortie.recus.filter((x) => x.id === 'op2-1').length, 0);
    second.fermer();
  });

  test('« Prendre la main » : le second devient pilote, le premier est prévenu', async () => {
    const second = await flux('role=operateur&client=op3');
    await second.attendre((x) => x.type === 'pilote');
    const r = await requete('POST', '/pilote/prendre?client=op3');
    assert.equal(r.code, 200);
    await second.attendre((x) => x.type === 'pilote' && x.pilote === true);
    await operateur.attendre((x) => x.type === 'pilote' && x.pilote === false);
    // Rendre la main au premier pour la suite.
    await requete('POST', '/pilote/prendre?client=op1');
    await operateur.attendre((x) => x.type === 'pilote' && x.pilote === true && x.id !== operateur.recus[0].id);
    second.fermer();
  });

  test('le pilote qui recharge sa page (même identifiant) garde la main', async () => {
    operateur.fermer();
    await pause(50);
    const intrus = await flux('role=operateur&client=op4');
    assert.equal((await intrus.attendre((x) => x.type === 'pilote')).pilote, false, 'pendant le rechargement, un autre ne prend pas la main');
    operateur = await flux('role=operateur&client=op1');
    assert.equal((await operateur.attendre((x) => x.type === 'pilote')).pilote, true);
    intrus.fermer();
  });

  describe('Commandes du Stream Deck (GET /action/<nom>)', () => {
    test('action connue : transmise au pilote', async () => {
      const r = await requete('GET', '/action/reveler');
      assert.equal(r.code, 200);
      const m = await operateur.attendre((x) => x.type === 'action');
      assert.equal(m.action, 'reveler');
    });

    test('action inconnue : 404 avec la liste des actions', async () => {
      const r = await requete('GET', '/action/ouvrirEcran');
      assert.equal(r.code, 404);
      assert.match(r.corps, /ligneSuivante/);
    });

    test('toutes les actions des raccourcis, sauf « Ouvrir un écran de sortie »', () => {
      assert.ok(ACTIONS.indexOf('ligneSuivante') >= 0 && ACTIONS.indexOf('noir') >= 0 && ACTIONS.indexOf('scores') >= 0);
      assert.equal(ACTIONS.indexOf('ouvrirEcran'), -1);
      // Le serveur ne charge pas le noyau : on lit la table des raccourcis à part.
      globalThis.Paroles = globalThis.Paroles || {};
      require('../../app/js/noyau/table-raccourcis.js');
      globalThis.Paroles.tableRaccourcis.ACTIONS.forEach((a) => {
        if (a.action !== 'ouvrirEcran') assert.ok(ACTIONS.indexOf(a.action) >= 0, 'Stream Deck : ' + a.action);
      });
    });
  });

  test('sans pilote, une action répond 503', async () => {
    operateur.fermer();
    sortie.fermer();
    // Après le délai de rechargement, plus de pilote.
    const s2 = creer({ dossierApp: APP });
    const p2 = await s2.ecouter(0, '127.0.0.1');
    const r = await new Promise((resoudre) => http.get({ host: '127.0.0.1', port: p2, path: '/action/noir' }, (res) => { res.resume(); resoudre(res.statusCode); }));
    assert.equal(r, 503);
    await s2.arreter();
  });
});

describe('Informations', () => {
  test('/infos : version, liens des écrans, sources OBS transparentes, actions', async () => {
    const i = JSON.parse((await requete('GET', '/infos')).corps);
    assert.match(i.version, /^\d+\.\d+\.\d+$/);
    assert.match(i.operateur, /^http:\/\/localhost:\d+\/Paroles-app\.html$/);
    assert.match(i.sourcesObs[1], /sortie\.html\?ecran=2&fond=transparent$/);
    assert.match(i.actions[0], /\/action\/ligneSuivante$/);
  });

  test('/aide-serveur : page lisible avec tous les liens', async () => {
    const r = await requete('GET', '/aide-serveur');
    assert.match(r.type, /text\/html/);
    assert.match(r.corps, /Commandes du Stream Deck/);
    assert.match(r.corps, /fond=transparent/);
  });

  test('port déjà pris : le suivant est utilisé', async () => {
    const occupe = creer({ dossierApp: APP });
    const p = await occupe.ecouter(0, '127.0.0.1');
    const autre = creer({ dossierApp: APP });
    const p2 = await autre.ecouter(p, '127.0.0.1');
    assert.equal(p2, p + 1);
    await autre.arreter();
    await occupe.arreter();
  });
});
