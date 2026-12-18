/*
 * Module « liaison » : messages entre l'écran opérateur et les écrans de
 * sortie (section 3.2).
 *
 * Deux chemins sont utilisés en même temps, pour qu'une panne de l'un ne
 * coupe pas l'affichage :
 *   1. le canal de diffusion du navigateur (BroadcastChannel) ;
 *   2. l'envoi direct de fenêtre à fenêtre (postMessage), qui fonctionne
 *      aussi quand le navigateur isole les pages ouvertes par double-clic
 *      (cas possible avec Firefox).
 * Un même message peut donc arriver deux fois : chaque message porte un
 * identifiant, et les doublons sont ignorés à la réception.
 *
 * Mode serveur local (lot 7, section 2.1) : quand la page est ouverte depuis
 * Paroles-serveur (adresse en http://), un troisième chemin passe par le
 * serveur : flux d'événements pour recevoir, requête POST pour envoyer. Il
 * relie les écrans de sortie des autres postes du réseau, les sources
 * navigateur d'OBS ou de vMix, et apporte les commandes du Stream Deck.
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  const NOM_CANAL = 'paroles-liaison';
  const MARQUE = 'paroles'; // repère nos messages parmi d'éventuels autres

  /**
   * @param {function(object, (Window|null)): void} recevoir
   *   appelée pour chaque message reçu (une seule fois par message), avec la
   *   fenêtre d'origine quand elle est connue.
   */
  function creer(recevoir, options) {
    const o = options || {};
    const prefixe = Math.random().toString(36).slice(2, 8);
    let compteur = 0;
    const recus = new Set();
    const ordreRecus = [];
    let canal = null;

    function traiter(donnees, source) {
      if (!donnees || donnees.marque !== MARQUE || !donnees.id) return;
      if (recus.has(donnees.id)) return; // doublon (arrivé par l'autre chemin)
      recus.add(donnees.id);
      ordreRecus.push(donnees.id);
      if (ordreRecus.length > 500) recus.delete(ordreRecus.shift()); // mémoire bornée (4 h de direct)
      recevoir(donnees, source || null);
    }

    try {
      canal = new BroadcastChannel(NOM_CANAL);
      canal.onmessage = (e) => traiter(e.data, null);
    } catch (e) {
      canal = null; // navigateur sans canal de diffusion : seul l'envoi direct reste
    }
    window.addEventListener('message', (e) => traiter(e.data, e.source));

    /* Troisième chemin : le serveur local, si la page vient de lui. */
    const modeServeur = /^https?:$/.test(location.protocol) && typeof EventSource === 'function';
    let client = null;
    if (modeServeur) {
      // Identifiant gardé par l'onglet : après un rechargement, le pilote est reconnu.
      const cle = 'paroles.client.' + (o.role || 'sortie') + (o.ecran ? '.' + o.ecran : '');
      try { client = sessionStorage.getItem(cle); } catch (e) { client = null; }
      if (!client) {
        client = (o.role === 'operateur' ? 'op-' : 'so-') + Math.random().toString(36).slice(2, 12);
        try { sessionStorage.setItem(cle, client); } catch (e) { /* onglet sans mémoire : nouvel identifiant à chaque fois */ }
      }
      const flux = new EventSource('evenements?role=' + encodeURIComponent(o.role || 'sortie') +
        '&ecran=' + encodeURIComponent(o.ecran || '') + '&client=' + encodeURIComponent(client));
      flux.onmessage = (e) => {
        try { traiter(JSON.parse(e.data), null); } catch (err) { /* message illisible : ignoré */ }
      };
      flux.onerror = () => { if (o.surErreur) o.surErreur(); }; // le navigateur se reconnecte seul
      flux.onopen = () => { if (o.surConnexion) o.surConnexion(); };
    }

    return {
      modeServeur,
      client,
      /**
       * Envoie un message par les deux chemins.
       * @param {object} message
       * @param {Array<Window|null>} [fenetres] fenêtres à joindre directement
       */
      envoyer(message, fenetres) {
        compteur += 1;
        const complet = Object.assign({}, message, { marque: MARQUE, id: prefixe + '-' + compteur });
        if (canal) {
          try { canal.postMessage(complet); } catch (e) { /* canal fermé : l'envoi direct suffit */ }
        }
        (fenetres || []).forEach((fenetre) => {
          try {
            if (fenetre && !fenetre.closed) fenetre.postMessage(complet, '*');
          } catch (e) { /* fenêtre en cours de fermeture */ }
        });
        if (modeServeur) {
          fetch('message?client=' + encodeURIComponent(client), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(complet),
            keepalive: complet.type !== 'etat' // « au revoir » part même si la page se ferme
          }).catch(() => { /* serveur arrêté ou réseau coupé : les canaux locaux restent */ });
        }
      }
    };
  }

  Paroles.liaison = { creer };
})(typeof globalThis !== 'undefined' ? globalThis : window);
