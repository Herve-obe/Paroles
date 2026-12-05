/*
 * Avant de fabriquer l'installeur : la version de l'application de bureau
 * reprend celle de l'application (package.json à la racine du dépôt), pour
 * que « Paroles-setup-X.Y.Z.exe » porte le bon numéro.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const racine = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
const fichier = path.join(__dirname, 'package.json');
const bureau = JSON.parse(fs.readFileSync(fichier, 'utf8'));
bureau.version = racine.version;
fs.writeFileSync(fichier, JSON.stringify(bureau, null, 2) + '\n');
console.log('Version de l\'application de bureau : ' + bureau.version);
