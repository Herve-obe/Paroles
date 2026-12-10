/*
 * Découverte des sessions Paroles sur le réseau local (lot 7, application de
 * bureau).
 *
 * Le poste hôte annonce sa session chaque seconde par un petit message UDP
 * diffusé sur le réseau local (port 41234) ; les autres postes écoutent et
 * affichent les sessions trouvées. Une session qui ne s'annonce plus depuis
 * 4 secondes disparaît de la liste. Rien ne sort du réseau local : la
 * diffusion ne traverse pas les routeurs.
 *
 * Message : {"app":"paroles","type":"session","v":1,"id","nom","port","version"}
 */
'use strict';

const dgram = require('node:dgram');
const os = require('node:os');

const PORT_DECOUVERTE = 41234;

/** Adresses de diffusion des réseaux du PC (ex. 172.23.0.255 pour 172.23.0.12/24). */
function adressesDiffusion() {
  const liste = new Set();
  Object.values(os.networkInterfaces()).forEach((cartes) => {
    (cartes || []).forEach((c) => {
      if (!(c.family === 'IPv4' || c.family === 4) || c.internal || !c.netmask) return;
      const ip = c.address.split('.').map(Number);
      const masque = c.netmask.split('.').map(Number);
      liste.add(ip.map((octet, i) => (octet | (~masque[i] & 255))).join('.'));
    });
  });
  liste.add('255.255.255.255');
  return Array.from(liste);
}

/**
 * Annonce une session.
 * @param {{nom: string, port: number, version: string, destinations?: string[],
 *          portDecouverte?: number, intervalle?: number}} o
 * @returns {{arreter: function(): void}}
 */
function annoncer(o) {
  const socket = dgram.createSocket({ type: 'udp4', reuseAddr: true });
  const id = Math.random().toString(36).slice(2, 10);
  const portDecouverte = o.portDecouverte || PORT_DECOUVERTE;
  let minuteur = null;
  const envoyer = () => {
    const message = Buffer.from(JSON.stringify({ app: 'paroles', type: 'session', v: 1, id, nom: o.nom, port: o.port, version: o.version }));
    (o.destinations || adressesDiffusion()).forEach((adresse) => {
      socket.send(message, portDecouverte, adresse, () => { /* réseau absent : on réessaie à la seconde suivante */ });
    });
  };
  socket.on('error', () => { /* carte réseau débranchée : l'annonce reprend quand elle revient */ });
  socket.bind(() => {
    try { socket.setBroadcast(true); } catch (e) { /* sans diffusion : seules les destinations directes */ }
    envoyer();
    minuteur = setInterval(envoyer, o.intervalle || 1000);
  });
  return {
    arreter() {
      clearInterval(minuteur);
      try { socket.close(); } catch (e) { /* déjà fermé */ }
    }
  };
}

/**
 * Écoute les sessions annoncées.
 * @param {{surChangement?: function(Array): void, portDecouverte?: number, expiration?: number}} o
 * @returns {{sessions: function(): Array<{id, nom, adresse, port, version}>, arreter: function(): void}}
 */
function ecouter(o) {
  const options = o || {};
  const expiration = options.expiration || 4000;
  const connues = new Map(); // id → session
  const socket = dgram.createSocket({ type: 'udp4', reuseAddr: true });

  const liste = () => Array.from(connues.values())
    .map((s) => ({ id: s.id, nom: s.nom, adresse: s.adresse, port: s.port, version: s.version }))
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  const signaler = () => { if (options.surChangement) options.surChangement(liste()); };

  socket.on('message', (tampon, info) => {
    let m;
    try { m = JSON.parse(tampon.toString('utf8')); } catch (e) { return; }
    if (!m || m.app !== 'paroles' || m.type !== 'session' || !m.id || !Number.isInteger(m.port)) return;
    const nouvelle = !connues.has(m.id);
    connues.set(m.id, { id: m.id, nom: String(m.nom || 'Paroles').slice(0, 80), adresse: info.address, port: m.port, version: String(m.version || ''), vu: Date.now() });
    if (nouvelle) signaler();
  });
  socket.on('error', () => { /* port déjà pris par un autre programme : pas de découverte, l'adresse se tape à la main */ });
  socket.bind(options.portDecouverte || PORT_DECOUVERTE);

  const menage = setInterval(() => {
    let change = false;
    connues.forEach((s, id) => { if (Date.now() - s.vu > expiration) { connues.delete(id); change = true; } });
    if (change) signaler();
  }, 500);

  return {
    sessions: liste,
    arreter() {
      clearInterval(menage);
      try { socket.close(); } catch (e) { /* déjà fermé */ }
    }
  };
}

module.exports = { PORT_DECOUVERTE, adressesDiffusion, annoncer, ecouter };
