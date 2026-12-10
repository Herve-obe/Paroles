# Paroles : consignes pour les sessions Claude Code

Application web locale et hors ligne qui pilote l'affichage des paroles du jeu « N'oubliez pas les paroles » recréé par les BTS Audiovisuel (tournage le 16 janvier 2027). Interlocuteur : Hervé Obejero, formateur, non développeur : expliquer pas à pas, sans jargon, en français.

## Références

- **Cahier des charges** : `CDC_Application_Paroles.md`, référence unique. Toute règle changée par Hervé y est reportée dans le même commit (section 16 pour l'historique des décisions).
- **Protocole de livraison** : `protocole-de-livraison.md`. Rédigé pour un autre projet d'Hervé (AV Diagram) ; il s'applique à Paroles avec les correspondances ci-dessous.
- **État d'avancement** : `docs/etat-avancement.md` (section « Situation actuelle » en tête).

## Application du protocole de livraison à Paroles

| Protocole (AV Diagram) | Paroles |
|---|---|
| Dépôt `Herve-obe/AV-DIAGRAM_Claude-Code` | `Herve-obe/Paroles` |
| Branche de travail | celle indiquée par la session (jusqu'ici `claude/elegant-noether-eg3nlh`) |
| Pull request n° 1 unique | une pull request par lot (décision 27 du cahier des charges) ; la fusion est la décision d'Hervé |
| Règles métier `src/model/` + tests `*.test.ts` | `app/js/noyau/` + tests `tests/unitaires/*.test.js` ; interface : `tests/interface/*.test.js` |
| Textes `src/i18n/` | interface entièrement en français, textes dans le code |
| Version : 6 endroits | 4 endroits, vérifiés par `tests/unitaires/version.test.js` : `app/js/version.js`, `package.json`, `LISEZMOI.md` (ligne « Version … · Édition du … »), `docs/etat-avancement.md` (« Situation actuelle : X.Y.Z ») |
| Manuel PDF | `LISEZMOI.md` (mis à jour à chaque changement visible) |
| `npm run lint && typecheck && test && build` | `npm run verifier` (tests des règles, du serveur local, de l'interface, puis de l'application de bureau ; celle-ci demande `npm --prefix bureau ci` et, sans écran, `xvfb-run -a`) |
| Workflow `CI`, jobs check / native / windows-installer / macos | workflow `CI` : job `check` (Ubuntu : règles, serveur, interface dans Chromium, application de bureau sous xvfb, artefact `Paroles-app-test`) ; job `installeur` (windows-latest : fabrication de l'installeur, installation silencieuse vérifiée, artefact `Paroles-Setup-Windows`) ; job `publication` (branches `main` et `claude/*` : release `vX.Y.Z` latest avec `Paroles-Setup.exe`, `Paroles-Pack.zip`, `Paroles-Secours-page-web.zip`) ; le job `check` fabrique aussi les PDF (artefact `Paroles-docs`) |
| Remise : lien du run et nom de l'artefact | **à chaque livraison, les deux liens « latest »** (décision du 10 décembre 2026) : installeur https://github.com/Herve-obe/Paroles/releases/latest/download/Paroles-Setup.exe et pack https://github.com/Herve-obe/Paroles/releases/latest/download/Paroles-Pack.zip (secours : …/Paroles-Secours-page-web.zip). Publiés par le job `publication` (release `vX.Y.Z` marquée latest) une fois `check` et `installeur` verts ; vérifier la release avant de donner les liens |
| Manuel PDF (pack) | pack sur le modèle de SynthéGen : `docs/pack/` (`captures.js` puis `construire_docs.py`, `npm run docs`) fabrique le mode d'emploi, le protocole de test à remplir et les suggestions à remplir ; à mettre à jour à chaque changement visible, comme le LISEZMOI |
| Artefact `AV-Diagram-Windows-test` | artefact `Paroles-Setup-Windows` : `Paroles-Setup-X.Y.Z.exe`, à installer sur chaque poste (application de bureau, dossier `bureau/`, Electron) ; secours : artefact `Paroles-app-test` : dossier `Paroles` (`app/`, `serveur/`, `Lancer-Paroles-serveur.cmd`, `LISEZMOI.md`), à extraire puis double-cliquer sur `app/Paroles-app.html` (mode autonome) ou `Lancer-Paroles-serveur.cmd` (mode serveur) ; pas d'installation |
| Vérifier la version dans le logiciel | version affichée en haut à gauche de l'écran opérateur (« version X.Y.Z ») |
| Ce qui ne se vérifie que sur le poste | Windows, Chrome et Edge réels, deux moniteurs, plein écran sur le second écran, touche F1, mise à l'échelle Windows, SmartScreen et pare-feu, découverte des sessions entre deux vrais PC du VLAN |

## Règles du projet

- Dossier statique ouvert par double-clic : pas de CDN, aucun appel à Internet, scripts classiques (pas de modules JavaScript, bloqués en `file://`). Mode serveur local (lot 7) : `serveur/paroles-serveur.js`, Node.js sans dépendance, réseau local seulement ; le mode autonome doit toujours marcher. Application de bureau (lot 7, décision du 5 décembre 2026) : `bureau/` (Electron), qui embarque `app/` et `serveur/` sans les modifier ; la page web reste le secours. Ne jamais fabriquer d'exécutable en injectant du code dans une copie de `node.exe` (refusé par les garde-fous).
- Chaque action a un bouton visible ; les raccourcis sont un plus.
- Aucune fenêtre bloquante du navigateur (`alert`, `confirm`) : confirmations dans la page.
- Aucune parole de chanson protégée dans le dépôt ; ne pas reproduire le logo ni l'habillage du programme télévisé.
- Développement par lots (section 14 du cahier des charges) ; tests d'abord ; arrêt après chaque lot jusqu'à « lot validé ».
- Ne jamais réécrire l'historique poussé ni supprimer sans accord d'Hervé.
