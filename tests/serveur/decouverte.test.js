/*
 * Tests de la découverte des sessions sur le réseau local (lot 7,
 * application de bureau). Les annonces sont envoyées à 127.0.0.1 sur un
 * port de test, pour ne rien diffuser pendant les tests.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { annoncer, ecouter, adressesDiffusion } = require('../../bureau/decouverte.js');

const PORT_TEST = 41000 + Math.floor(Math.random() * 500);

function attendre(condition, delai) {
  const fin = Date.now() + (delai || 3000);
  return new Promise((resoudre, rejeter) => {
    const essai = () => {
      if (condition()) resoudre();
      else if (Date.now() > fin) rejeter(new Error('délai dépassé'));
      else setTimeout(essai, 20);
    };
    essai();
  });
}

test('une session annoncée est trouvée, puis disparaît quand l\'hôte s\'arrête', async () => {
  const changements = [];
  const ecoute = ecouter({ portDecouverte: PORT_TEST, expiration: 600, surChangement: (l) => changements.push(l) });
  await new Promise((r) => setTimeout(r, 100));
  const annonce = annoncer({ nom: 'PC-REGIE', port: 8080, version: '0.7.1', destinations: ['127.0.0.1'], portDecouverte: PORT_TEST, intervalle: 100 });
  await attendre(() => ecoute.sessions().length === 1);
  const s = ecoute.sessions()[0];
  assert.equal(s.nom, 'PC-REGIE');
  assert.equal(s.adresse, '127.0.0.1');
  assert.equal(s.port, 8080);
  assert.equal(s.version, '0.7.1');
  annonce.arreter();
  await attendre(() => ecoute.sessions().length === 0, 3000);
  assert.ok(changements.length >= 2, 'apparition puis disparition signalées');
  ecoute.arreter();
});

test('les messages d\'autres programmes sont ignorés', async () => {
  const dgram = require('node:dgram');
  const ecoute = ecouter({ portDecouverte: PORT_TEST + 1 });
  await new Promise((r) => setTimeout(r, 100));
  const s = dgram.createSocket('udp4');
  for (const texte of ['bonjour', '{"app":"autre","type":"session","id":"x","port":1}', '{"app":"paroles","type":"session","id":"y","port":"pas un nombre"}']) {
    await new Promise((r) => s.send(Buffer.from(texte), PORT_TEST + 1, '127.0.0.1', r));
  }
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(ecoute.sessions().length, 0);
  s.close();
  ecoute.arreter();
});

test('adresses de diffusion : celle de chaque réseau du PC, plus 255.255.255.255', () => {
  const liste = adressesDiffusion();
  assert.ok(liste.indexOf('255.255.255.255') >= 0);
  liste.forEach((a) => assert.match(a, /^\d+\.\d+\.\d+\.\d+$/));
});
