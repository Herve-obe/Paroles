/*
 * Paroles-serveur : mode serveur local (cahier des charges, section 2.1, lot 7).
 *
 * Lancé sur le PC qui héberge l'application (double-clic sur
 * Lancer-Paroles-serveur.cmd, dans le dossier Paroles, à côté de « app »), il :
 *   - sert l'application sur le réseau local (http://adresse:8080/) ;
 *   - relaie les messages entre l'écran opérateur qui pilote et les écrans
 *     de sortie, où qu'ils soient (autre PC, source navigateur d'OBS ou de vMix) ;
 *   - reçoit les commandes d'un Stream Deck (Bitfocus Companion) :
 *     GET /action/<nom>, par exemple /action/ligneSuivante ;
 *   - garantit un seul pilote : un second écran opérateur ne peut pas piloter,
 *     sauf s'il « prend la main » (par exemple si le PC du pilote est tombé).
 * Aucun appel à Internet. Aucune dépendance : seulement les modules de Node.js.
 *
 * Échanges (le navigateur garde aussi ses canaux locaux, les doublons sont
 * ignorés grâce à l'identifiant de chaque message) :
 *   GET  /evenements?role=operateur|sortie&ecran=1|2&client=<id>
 *        flux d'événements (Server-Sent Events) vers la page ;
 *   POST /message?client=<id>   message d'une page (JSON) ;
 *   POST /pilote/prendre?client=<id>   un écran opérateur prend la main ;
 *   GET  /action/<nom>          commande d'un Stream Deck ;
 *   GET  /infos                 adresses, liens et actions (JSON) ;
 *   GET  /aide-serveur          les mêmes informations, en page lisible.
 */
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

/* Actions qu'un Stream Deck peut déclencher (celles des raccourcis clavier,
   sauf « Ouvrir un écran de sortie » : le navigateur exige un vrai clic). */
const ACTIONS = [
  'ligneSuivante', 'lignePrecedente', 'etapeSuivante', 'bloquer', 'reveler', 'corriger',
  'chansonPrecedente', 'chansonSuivante', 'annuler', 'noir', 'scores', 'noms', 'encart',
  'choixTheme', 'choix1', 'choix2', 'choix3', 'choix4', 'validerTheme', 'retourChoix', 'manche1', 'manche2', 'finale', 'finaleSecond', 'finaleFin'
];

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf'
};

const DELAI_PILOTE = 10000;  // ms : le pilote qui recharge sa page retrouve la main
const TAILLE_MAX = 3 * 1000 * 1000; // un message ne dépasse pas 3 Mo (image de 1,5 Mo ou police de 2 Mo au plus, en base64, lot 8)
const IMAGES_MAX = 16;              // images et polices d'habillage gardées pour les écrans qui arrivent (5 éléments, 0.8.4)

/** Adresses IPv4 du PC sur le réseau local (ex. 172.23.0.12). */
function adressesLocales() {
  const liste = [];
  Object.values(os.networkInterfaces()).forEach((cartes) => {
    (cartes || []).forEach((c) => {
      if ((c.family === 'IPv4' || c.family === 4) && !c.internal) liste.push(c.address);
    });
  });
  return liste;
}

/** Numéro de version de l'application (lu dans app/js/version.js). */
function versionApp(dossierApp) {
  try {
    const texte = fs.readFileSync(path.join(dossierApp, 'js', 'version.js'), 'utf8');
    const m = texte.match(/VERSION\s*=\s*'([^']+)'/);
    return m ? m[1] : '?';
  } catch (e) {
    return '?';
  }
}

/**
 * Crée le serveur (sans le démarrer).
 * @param {{dossierApp: string}} options
 */
function creer(options) {
  const dossierApp = path.resolve(options.dossierApp);
  const clients = new Map(); // id → { id, role, ecran, res, adresse, depuis }
  let pilote = null;         // id du client opérateur qui pilote
  let piloteParti = 0;       // heure où le pilote s'est déconnecté (pour le délai)
  let dernierEtat = null;    // dernier affichage envoyé par le pilote (pour les nouveaux écrans)
  const images = new Map();  // images d'habillage envoyées par le pilote (lot 8), par empreinte
  let port = 0;

  function envoyerA(client, message) {
    try { client.res.write('data: ' + JSON.stringify(message) + '\n\n'); } catch (e) { /* connexion fermée */ }
  }

  function diffuser(role, message, saufId) {
    clients.forEach((c) => { if (c.role === role && c.id !== saufId) envoyerA(c, message); });
  }

  /** Dit à chaque écran opérateur s'il pilote, et depuis quelle adresse pilote l'autre. */
  function annoncerPilote() {
    const p = pilote && clients.get(pilote);
    clients.forEach((c) => {
      if (c.role !== 'operateur') return;
      envoyerA(c, { type: 'pilote', marque: 'paroles', id: 'pilote-' + Date.now() + '-' + c.id, pilote: c.id === pilote, adressePilote: p ? p.adresse : null });
    });
  }

  /** Un pilote est-il présent (ou vient-il de partir, le temps d'un rechargement) ? */
  function piloteActif() {
    if (!pilote) return false;
    if (clients.has(pilote)) return true;
    return Date.now() - piloteParti < DELAI_PILOTE;
  }

  function adresseDe(req) {
    return String(req.socket.remoteAddress || '').replace(/^::ffff:/, '');
  }

  function lireCorps(req) {
    return new Promise((resoudre, rejeter) => {
      let taille = 0;
      const morceaux = [];
      req.on('data', (m) => {
        taille += m.length;
        if (taille > TAILLE_MAX) { rejeter(new Error('message trop gros')); req.destroy(); return; }
        morceaux.push(m);
      });
      req.on('end', () => resoudre(Buffer.concat(morceaux).toString('utf8')));
      req.on('error', rejeter);
    });
  }

  function repondre(res, code, texte, type) {
    res.writeHead(code, { 'Content-Type': type || 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(texte);
  }

  /* ----- Flux d'événements vers les pages ----- */

  function ouvrirFlux(req, res, params) {
    const role = params.get('role') === 'operateur' ? 'operateur' : 'sortie';
    const id = String(params.get('client') || '').slice(0, 40) || 'c' + Math.random().toString(36).slice(2, 10);
    const ancien = clients.get(id);
    if (ancien) { try { ancien.res.end(); } catch (e) { /* déjà fermé */ } }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    res.write('retry: 1000\n\n'); // reconnexion rapide si le réseau saute
    const client = { id, role, ecran: Number(params.get('ecran')) === 2 ? 2 : 1, res, adresse: adresseDe(req), depuis: Date.now() };
    clients.set(id, client);

    if (role === 'operateur') {
      // Le premier écran opérateur pilote ; le pilote qui recharge sa page garde la main.
      if (!piloteActif() || pilote === id) pilote = id;
      annoncerPilote();
    } else {
      // Un écran qui arrive reçoit les images de l'habillage, puis l'état en cours.
      images.forEach((m) => envoyerA(client, m));
      if (dernierEtat) envoyerA(client, dernierEtat);
    }

    const veille = setInterval(() => { try { res.write(': veille\n\n'); } catch (e) { /* fermé */ } }, 15000);
    req.on('close', () => {
      clearInterval(veille);
      if (clients.get(id) === client) clients.delete(id);
      if (id === pilote) piloteParti = Date.now();
    });
  }

  /* ----- Messages reçus des pages ----- */

  async function recevoirMessage(req, res, params) {
    let message;
    try {
      message = JSON.parse(await lireCorps(req));
    } catch (e) {
      repondre(res, 400, 'Message illisible.');
      return;
    }
    const id = String(params.get('client') || '');
    const client = clients.get(id);
    const role = client ? client.role : (params.get('role') === 'operateur' ? 'operateur' : 'sortie');
    if (role === 'operateur') {
      // Seul le pilote parle aux écrans de sortie.
      if (id !== pilote) { repondre(res, 409, 'Cet écran opérateur ne pilote pas.'); return; }
      if (message && message.type === 'etat') dernierEtat = message;
      if (message && message.type === 'image' && typeof message.empreinte === 'string') {
        images.delete(message.empreinte);
        images.set(message.empreinte, message);
        if (images.size > IMAGES_MAX) images.delete(images.keys().next().value);
      }
      diffuser('sortie', message, id);
      // Les autres onglets du même PC n'en ont pas besoin ; les écrans opérateur ne reçoivent rien de lui.
    } else {
      // Présence, touches : pour le pilote.
      const p = pilote && clients.get(pilote);
      if (p) envoyerA(p, message);
    }
    repondre(res, 204, '');
  }

  function prendreLaMain(req, res, params) {
    const id = String(params.get('client') || '');
    const client = clients.get(id);
    if (!client || client.role !== 'operateur') { repondre(res, 409, 'Écran opérateur inconnu : rechargez la page.'); return; }
    pilote = id;
    annoncerPilote();
    repondre(res, 200, 'Cet écran opérateur pilote.');
  }

  /* ----- Commandes du Stream Deck ----- */

  function action(res, nom) {
    if (ACTIONS.indexOf(nom) < 0) {
      repondre(res, 404, 'Action inconnue : « ' + nom + ' ». Actions possibles : ' + ACTIONS.join(', ') + '.');
      return;
    }
    const p = pilote && clients.get(pilote);
    if (!p) { repondre(res, 503, 'Aucun écran opérateur ne pilote : ouvrez Paroles-app.html sur le serveur.'); return; }
    envoyerA(p, { type: 'action', marque: 'paroles', id: 'action-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), action: nom });
    repondre(res, 200, 'Action transmise : ' + nom);
  }

  /* ----- Informations ----- */

  function infos(req) {
    const hote = req && req.headers.host ? req.headers.host.replace(/:\d+$/, '') : null;
    const adresses = adressesLocales();
    const base = (a) => 'http://' + a + ':' + port;
    const principale = adresses[0] || hote || 'localhost';
    return {
      version: versionApp(dossierApp),
      port,
      adresses,
      operateur: base('localhost') + '/Paroles-app.html',
      operateurReseau: adresses.map((a) => base(a) + '/Paroles-app.html'),
      sorties: [1, 2].map((n) => base(principale) + '/sortie.html?ecran=' + n),
      sourcesObs: [1, 2].map((n) => base(principale) + '/sortie.html?ecran=' + n + '&fond=transparent'),
      actions: ACTIONS.map((a) => base(principale) + '/action/' + a),
      pilote: !!(pilote && clients.get(pilote)),
      ecrans: Array.from(clients.values()).filter((c) => c.role === 'sortie').map((c) => ({ ecran: c.ecran, adresse: c.adresse }))
    };
  }

  function pageAide(req) {
    const i = infos(req);
    const lien = (u) => '<li><a href="' + u + '">' + u + '</a></li>';
    return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Paroles-serveur</title>' +
      '<style>body{font:16px/1.5 system-ui,sans-serif;margin:24px;max-width:960px;background:#11161c;color:#e9eef3}a{color:#7cc4ff}code{color:#ffd60a}</style></head><body>' +
      '<h1>Paroles-serveur ' + i.version + '</h1>' +
      '<h2>Écran opérateur (un seul pilote)</h2><ul>' + lien(i.operateur) + i.operateurReseau.map(lien).join('') + '</ul>' +
      '<h2>Écrans de sortie (sur n\'importe quel poste du réseau)</h2><ul>' + i.sorties.map(lien).join('') + '</ul>' +
      '<h2>Sources navigateur d\'OBS ou de vMix (fond transparent)</h2><ul>' + i.sourcesObs.map(lien).join('') + '</ul>' +
      '<p>Taille de la source : 1920 × 1080.</p>' +
      '<h2>Commandes du Stream Deck (Companion, module « Generic HTTP », requête GET)</h2><ul>' + i.actions.map((u) => '<li><code>' + u + '</code></li>').join('') + '</ul>' +
      '</body></html>';
  }

  /* ----- Fichiers de l'application ----- */

  function fichier(req, res, chemin) {
    let relatif;
    try { relatif = decodeURIComponent(chemin); } catch (e) { repondre(res, 400, 'Adresse invalide.'); return; }
    if (relatif === '/' || relatif === '') { res.writeHead(302, { Location: '/Paroles-app.html' }); res.end(); return; }
    const complet = path.resolve(dossierApp, '.' + relatif);
    // Jamais en dehors du dossier de l'application.
    if (complet !== dossierApp && !complet.startsWith(dossierApp + path.sep)) { repondre(res, 403, 'Accès refusé.'); return; }
    fs.stat(complet, (err, st) => {
      if (err || !st.isFile()) { repondre(res, 404, 'Introuvable : ' + relatif); return; }
      res.writeHead(200, {
        'Content-Type': TYPES[path.extname(complet).toLowerCase()] || 'application/octet-stream',
        'Content-Length': st.size,
        'Cache-Control': 'no-store' // toujours la version en place (mise à jour du dossier)
      });
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(complet).pipe(res);
    });
  }

  const serveur = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://local');
    const chemin = url.pathname;
    if (req.method === 'GET' && chemin === '/evenements') return ouvrirFlux(req, res, url.searchParams);
    if (req.method === 'POST' && chemin === '/message') return recevoirMessage(req, res, url.searchParams);
    if (req.method === 'POST' && chemin === '/pilote/prendre') return prendreLaMain(req, res, url.searchParams);
    if ((req.method === 'GET' || req.method === 'POST') && chemin.indexOf('/action/') === 0) return action(res, chemin.slice(8));
    if (req.method === 'GET' && chemin === '/infos') return repondre(res, 200, JSON.stringify(infos(req)), TYPES['.json']);
    if (req.method === 'GET' && chemin === '/aide-serveur') return repondre(res, 200, pageAide(req), TYPES['.html']);
    if (chemin === '/favicon.ico') { res.writeHead(204); res.end(); return; } // pas d'icône : pas d'erreur dans le navigateur
    if (req.method === 'GET' || req.method === 'HEAD') return fichier(req, res, chemin);
    repondre(res, 405, 'Méthode non permise.');
  });

  return {
    serveur,
    infos,
    /** Démarre sur le port demandé ; si il est pris, essaie les suivants (jusqu'à +9). */
    ecouter(portDemande, hote) {
      return new Promise((resoudre, rejeter) => {
        let essai = portDemande;
        const tenter = () => {
          serveur.once('error', (e) => {
            if (e.code === 'EADDRINUSE' && portDemande !== 0 && essai < portDemande + 9) { essai += 1; tenter(); } else rejeter(e);
          });
          serveur.listen(essai, hote || '0.0.0.0', () => {
            port = serveur.address().port;
            resoudre(port);
          });
        };
        tenter();
      });
    },
    arreter() {
      clients.forEach((c) => { try { c.res.end(); } catch (e) { /* fermé */ } });
      clients.clear();
      return new Promise((resoudre) => serveur.close(() => resoudre()));
    }
  };
}

/* ----- Lancement par double-clic (Paroles-serveur.exe) ou par « node » ----- */

function estExecutable() {
  try { return require('node:sea').isSea(); } catch (e) { return false; }
}

async function lancer(argv) {
  const args = argv || process.argv.slice(2);
  const val = (nom) => { const i = args.indexOf(nom); return i >= 0 ? args[i + 1] : null; };
  const dossierApp = val('--app') || (estExecutable()
    ? path.join(path.dirname(process.execPath), 'app')
    : path.join(__dirname, '..', 'app'));
  const portDemande = Number(val('--port')) || 8080;

  if (!fs.existsSync(path.join(dossierApp, 'Paroles-app.html'))) {
    console.error('Paroles-serveur : dossier « app » introuvable (' + dossierApp + ').');
    console.error('Le dossier « serveur » doit rester à côté du dossier « app » (dossier Paroles complet).');
    attendreAvantDeFermer();
    return;
  }
  const s = creer({ dossierApp });
  let port;
  try {
    port = await s.ecouter(portDemande);
  } catch (e) {
    console.error('Paroles-serveur : impossible d\'ouvrir le port ' + portDemande + ' (' + e.message + ').');
    attendreAvantDeFermer();
    return;
  }
  const i = s.infos(null);
  const lignes = [
    '',
    '  Paroles-serveur ' + i.version + ' : en marche (gardez cette fenêtre ouverte ; la fermer arrête le serveur).',
    '',
    '  Écran opérateur, sur ce PC :  ' + i.operateur,
    i.operateurReseau.length ? '  Écran opérateur, depuis un autre poste :  ' + i.operateurReseau.join('   ') : '  Aucune carte réseau active : seul ce PC peut se connecter.',
    '',
    '  Écrans de sortie (n\'importe quel poste du réseau) :',
    '    ' + i.sorties.join('\n    '),
    '  Sources navigateur OBS ou vMix (fond transparent, 1920 x 1080) :',
    '    ' + i.sourcesObs.join('\n    '),
    '',
    '  Commandes du Stream Deck et tous les liens :  http://localhost:' + port + '/aide-serveur',
    ''
  ];
  console.log(lignes.join('\n'));
  if (port !== portDemande) console.log('  (le port ' + portDemande + ' était pris : port ' + port + ' utilisé)\n');
  if (args.indexOf('--sans-navigateur') < 0) ouvrirNavigateur(i.operateur);
}

/** Ouvre l'écran opérateur dans le navigateur par défaut (Windows). */
function ouvrirNavigateur(adresse) {
  if (process.platform !== 'win32') return;
  try {
    require('node:child_process').exec('start "" "' + adresse + '"');
  } catch (e) { /* le lien reste affiché dans la fenêtre */ }
}

/** En cas d'erreur au double-clic, la fenêtre reste ouverte pour qu'on lise le message. */
function attendreAvantDeFermer() {
  if (!process.stdin.isTTY) { process.exitCode = 1; return; }
  console.error('\nAppuyez sur Entrée pour fermer.');
  process.stdin.resume();
  process.stdin.once('data', () => process.exit(1));
}

module.exports = { creer, lancer, ACTIONS, adressesLocales };

if (require.main === module) lancer();
