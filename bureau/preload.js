/*
 * Pont entre l'écran d'accueil et l'application de bureau (lot 7).
 * L'accueil n'a pas accès à Node.js : seules ces fonctions lui sont données.
 */
'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('parolesBureau', {
  infos: () => ipcRenderer.invoke('infos'),
  travaillerSeul: () => ipcRenderer.invoke('travaillerSeul'),
  creerSession: () => ipcRenderer.invoke('creerSession'),
  rejoindre: (demande) => ipcRenderer.invoke('rejoindre', demande),
  fermerSortie: (numero) => ipcRenderer.invoke('fermerSortie', numero),
  surSessions: (rappel) => ipcRenderer.on('sessions', (e, liste) => rappel(liste)),
  surSorties: (rappel) => ipcRenderer.on('sorties', (e, liste) => rappel(liste))
});
