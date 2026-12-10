/*
 * Paroles, application de bureau (lot 7, Electron).
 *
 * Installée sur tous les postes par un seul fichier (Paroles-Setup.exe), elle
 * ouvre un écran d'accueil à trois choix :
 *   - Travailler seul : l'application habituelle, sur ce PC (mode autonome) ;
 *   - Créer une session partagée : ce PC devient l'hôte ; il lance le serveur
 *     local (serveur/paroles-serveur.js), annonce la session sur le réseau et
 *     pilote l'émission ;
 *   - Rejoindre une session : les sessions annoncées sur le réseau
 *     s'affichent ; ce poste devient un écran de sortie (prompteur ou
 *     incrustation, en plein écran sur le moniteur choisi) ou un écran
 *     opérateur de secours (qui ne pilote pas).
 * La page web (double-clic sur app/Paroles-app.html) reste le secours.
 *
 * Sécurité : les pages n'ont pas accès à Node.js (contextIsolation) ; seul
 * l'écran d'accueil reçoit quelques fonctions par preload.js.
 */
'use strict';

const { app, BrowserWindow, ipcMain, screen, Menu } = require('electron');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const decouverte = require('./decouverte.js');

// Dossier des données (essais automatiques : un dossier par instance).
if (process.env.PAROLES_DONNEES) app.setPath('userData', process.env.PAROLES_DONNEES);

/* Ressources : à côté de l'application installée, ou dans le dépôt en développement. */
const RESSOURCES = app.isPackaged ? process.resourcesPath : path.join(__dirname, '..');
const DOSSIER_APP = path.join(RESSOURCES, 'app');
const { creer: creerServeur, adressesLocales } = require(path.join(RESSOURCES, 'serveur', 'paroles-serveur.js'));

/** Numéro de version de l'application web (le même partout). */
function version() {
  try {
    const m = fs.readFileSync(path.join(DOSSIER_APP, 'js', 'version.js'), 'utf8').match(/VERSION\s*=\s*'([^']+)'/);
    return m ? m[1] : app.getVersion();
  } catch (e) {
    return app.getVersion();
  }
}

const etat = {
  fenetre: null,     // fenêtre principale (accueil, puis écran opérateur)
  serveur: null,     // serveur local (poste hôte)
  annonce: null,     // annonce de la session sur le réseau (poste hôte)
  ecoute: null,      // écoute des sessions (écran d'accueil)
  sorties: new Map(), // fenêtres d'écrans de sortie de ce poste (rejoindre)
  mode: 'accueil'
};

/* Annonces envoyées à une adresse précise (essais automatiques) au lieu de la diffusion. */
const destinationsTest = process.env.PAROLES_DIFFUSION ? process.env.PAROLES_DIFFUSION.split(',') : null;
const portDecouverte = Number(process.env.PAROLES_PORT_DECOUVERTE) || decouverte.PORT_DECOUVERTE;

/* ----- Fenêtres ----- */

function optionsFenetre(supplement) {
  return Object.assign({
    width: 1600,
    height: 900,
    autoHideMenuBar: true,
    backgroundColor: '#11161c',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  }, supplement || {});
}

/** Les fenêtres ouvertes par l'application (écrans de sortie, page des liens) restent des fenêtres Paroles. */
function reglerOuvertures(fenetre) {
  fenetre.webContents.setWindowOpenHandler(() => ({
    action: 'allow',
    overrideBrowserWindowOptions: { width: 960, height: 540, autoHideMenuBar: true, backgroundColor: '#000000' }
  }));
  fenetre.webContents.on('did-create-window', (enfant) => reglerPleinEcran(enfant));
}

/** Échap quitte le plein écran ; F11 l'active ou le quitte. */
function reglerPleinEcran(fenetre) {
  fenetre.webContents.on('before-input-event', (evenement, entree) => {
    if (entree.type !== 'keyDown') return;
    if (entree.key === 'F11') { fenetre.setFullScreen(!fenetre.isFullScreen()); evenement.preventDefault(); }
    if (entree.key === 'Escape' && fenetre.isFullScreen()) fenetre.setFullScreen(false);
  });
}

function ouvrirAccueil() {
  arreterTout();
  etat.mode = 'accueil';
  if (!etat.fenetre || etat.fenetre.isDestroyed()) {
    etat.fenetre = new BrowserWindow(optionsFenetre({
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: false, preload: path.join(__dirname, 'preload.js') }
    }));
    reglerOuvertures(etat.fenetre);
    reglerPleinEcran(etat.fenetre);
    etat.fenetre.on('closed', () => { etat.fenetre = null; });
  }
  etat.fenetre.setTitle('Paroles ' + version());
  etat.fenetre.loadFile(path.join(__dirname, 'accueil.html'));
  // L'accueil écoute les sessions du réseau et tient sa liste à jour.
  etat.ecoute = decouverte.ecouter({
    portDecouverte,
    surChangement: (liste) => { if (etat.fenetre && !etat.fenetre.isDestroyed()) etat.fenetre.webContents.send('sessions', liste); }
  });
}

/** Arrête le serveur, l'annonce, l'écoute et ferme les écrans de sortie de ce poste. */
function arreterTout() {
  if (etat.ecoute) { etat.ecoute.arreter(); etat.ecoute = null; }
  if (etat.annonce) { etat.annonce.arreter(); etat.annonce = null; }
  if (etat.serveur) { etat.serveur.arreter(); etat.serveur = null; }
  etat.sorties.forEach((f) => { if (!f.isDestroyed()) f.close(); });
  etat.sorties.clear();
}

/* ----- Les trois choix de l'accueil ----- */

ipcMain.handle('infos', () => {
  const principal = screen.getPrimaryDisplay().id;
  return {
    version: version(),
    nomPoste: os.hostname(),
    adresses: adressesLocales(),
    ecrans: screen.getAllDisplays().map((d, i) => ({
      id: d.id,
      nom: 'Moniteur ' + (i + 1) + ' (' + d.size.width + ' × ' + d.size.height + ')' + (d.id === principal ? ', principal' : '')
    })),
    sessions: etat.ecoute ? etat.ecoute.sessions() : []
  };
});

ipcMain.handle('travaillerSeul', () => {
  if (etat.ecoute) { etat.ecoute.arreter(); etat.ecoute = null; }
  etat.mode = 'seul';
  etat.fenetre.loadFile(path.join(DOSSIER_APP, 'Paroles-app.html'));
  return true;
});

ipcMain.handle('creerSession', async () => {
  if (etat.ecoute) { etat.ecoute.arreter(); etat.ecoute = null; }
  const serveur = creerServeur({ dossierApp: DOSSIER_APP });
  let port;
  try {
    port = await serveur.ecouter(Number(process.env.PAROLES_PORT) || 8080);
  } catch (e) {
    return { ok: false, erreur: 'Le serveur n\'a pas pu démarrer (' + e.message + ').' };
  }
  etat.serveur = serveur;
  etat.mode = 'hote';
  etat.annonce = decouverte.annoncer({ nom: os.hostname(), port, version: version(), destinations: destinationsTest, portDecouverte });
  const adresses = adressesLocales();
  etat.fenetre.setTitle('Paroles ' + version() + ' : session partagée, ' + (adresses[0] ? 'http://' + adresses[0] + ':' + port : 'ce PC seulement'));
  etat.fenetre.loadURL('http://localhost:' + port + '/Paroles-app.html');
  return { ok: true, port, adresses };
});

/**
 * Rejoindre une session : écran opérateur de secours (dans cette fenêtre)
 * ou écran de sortie 1 ou 2 (fenêtre en plein écran sur le moniteur choisi).
 */
ipcMain.handle('rejoindre', (evenement, demande) => {
  const adresse = String(demande.adresse || '').trim();
  const port = Number(demande.port) || 8080;
  if (!/^[\w.-]+$/.test(adresse)) return { ok: false, erreur: 'Adresse invalide.' };
  const base = 'http://' + adresse + ':' + port;
  if (demande.role === 'operateur') {
    if (etat.ecoute) { etat.ecoute.arreter(); etat.ecoute = null; }
    etat.mode = 'invite';
    etat.fenetre.loadURL(base + '/Paroles-app.html');
    return { ok: true };
  }
  const numero = demande.role === 'sortie2' ? 2 : 1;
  const ancienne = etat.sorties.get(numero);
  if (ancienne && !ancienne.isDestroyed()) ancienne.close();
  const moniteur = screen.getAllDisplays().find((d) => d.id === Number(demande.ecranId)) || screen.getPrimaryDisplay();
  const fenetre = new BrowserWindow(optionsFenetre({
    x: moniteur.bounds.x, y: moniteur.bounds.y, width: 960, height: 540,
    backgroundColor: '#000000',
    fullscreen: demande.pleinEcran !== false,
    title: 'Paroles : écran de sortie ' + numero
  }));
  reglerPleinEcran(fenetre);
  fenetre.loadURL(base + '/sortie.html?ecran=' + numero);
  fenetre.on('closed', () => {
    if (etat.sorties.get(numero) === fenetre) etat.sorties.delete(numero);
    if (etat.fenetre && !etat.fenetre.isDestroyed()) etat.fenetre.webContents.send('sorties', Array.from(etat.sorties.keys()));
  });
  etat.sorties.set(numero, fenetre);
  if (etat.fenetre && !etat.fenetre.isDestroyed()) etat.fenetre.webContents.send('sorties', Array.from(etat.sorties.keys()));
  return { ok: true };
});

ipcMain.handle('fermerSortie', (evenement, numero) => {
  const f = etat.sorties.get(Number(numero));
  if (f && !f.isDestroyed()) f.close();
  return true;
});

/* ----- Démarrage ----- */

// Une seule fois Paroles par poste : un second lancement ramène la fenêtre ouverte.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (etat.fenetre) {
      if (etat.fenetre.isMinimized()) etat.fenetre.restore();
      etat.fenetre.focus();
    }
  });

  app.whenReady().then(() => {
    Menu.setApplicationMenu(Menu.buildFromTemplate([{
      label: 'Paroles',
      submenu: [
        { label: 'Revenir à l\'accueil', click: () => ouvrirAccueil() },
        { label: 'Plein écran', accelerator: 'F11', click: (item, f) => { if (f) f.setFullScreen(!f.isFullScreen()); } },
        { type: 'separator' },
        { label: 'Quitter', role: 'quit' }
      ]
    }]));
    ouvrirAccueil();
  });

  app.on('window-all-closed', () => {
    arreterTout();
    app.quit();
  });
}
