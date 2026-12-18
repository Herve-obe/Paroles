# État d'avancement de l'application « Paroles »

Journal des versions livrées, la plus récente en tête (protocole de livraison, étape 3). Chaque version est construite et testée par la CI ; elle n'est « validée » qu'une fois essayée par Hervé.

## Situation actuelle : 0.9.1

Livrée le 18 décembre 2026. Lot 9, suite : joker « 2 propositions », après la réponse écrite de la production.

**Ce qui change**

- **Joker « 2 propositions »** (ex-« 3 propositions ») : les écrans montrent 2 versions, A et B, la vraie et la fausse proposition du fichier (`faux1`) ; un bouton par version pour l'opérateur, la bonne repérée.
- **Une seule fausse proposition** : l'éditeur n'a plus qu'un champ « Fausse proposition » ; la ligne `faux2` des anciens fichiers est gardée mais ignorée, et l'import ne signale plus « fausse proposition 2 absente ».
- Les émissions et préférences enregistrées restent lisibles (nom interne du joker inchangé).

**Pourquoi** : réponse de la production du 18 décembre 2026 (« une fausse proposition par joker ») et choix d'Hervé : « 2 propositions ». Les chansons de la production ont été remises au format Paroles avec les nouveaux points (hors dépôt).

**Ce qui reste ouvert**

- Nouvelle finale de la production (jusqu'au bout de « Amour plastique », un mot = un point, le plus loin gagne, compteurs à zéro) et chansons de finale sans mots à trouver : choix d'Hervé, attendre le règlement complet de la production.
- Nombre de jokers par candidat : sans réponse de la production.
- 4 chansons à faire corriger par la production (nombre de mots du joker) et 3 à faire confirmer.
- Carton « La finale » de Fred ; qui affiche le fond étoilé et les fenêtres caméra.

## Version 0.9.0

Livrée le 18 décembre 2026. Lot 9 : la finale du conducteur de la production, et les 4 candidats, 2 par manche.

**Ce qui change**

- **Finale** : bloc « Finale » de la conduite. « Préparer la finale… » (chanson imposée, finalistes proposés d'après les scores, valeur de la finale, « Garder les points des manches »), « Commencer la finale », « Faire chanter le 2e finaliste » (décidé par l'opérateur), « Terminer la finale » ; commandes Stream Deck `finale`, `finaleSecond`, `finaleFin`. Le résultat, les points et les jokers du 1er finaliste sont gardés quand le 2e chante la même chanson.
- **« Finale » remplace « La même chanson »** dans les points en jeu ; les anciennes émissions sont relues.
- **4 candidats, 2 par manche** : manche 1 avec les candidats 1 et 2, manche 2 avec les candidats 3 et 4 ; à l'écran, seulement les scores et les noms des 2 candidats de la manche, puis des finalistes ; case « À l'écran » dans le bloc « Scores ».

**Pourquoi** : choix d'Hervé du 18 décembre 2026 (« Préparer la finale ») : 4 candidats, valeur et points des manches réglables, 2e finaliste décidé par l'opérateur, « La même chanson » remplacée, en attendant les réponses de la production.

**Ce qui reste ouvert**

- Réponses de la production : valeur de la finale, points des manches gardés, mots à trouver de la finale, règle exacte du 2e finaliste, affichage des points ; jokers et 2e fausses propositions.
- Carton « La finale » de Fred à l'écran (attend ses maquettes adaptées et sa police).
- Qui affiche le fond étoilé et les fenêtres caméra (régie ou Paroles).

## Version 0.8.7

Livrée le 18 décembre 2026. Lot 8, huitième partie : manches préparées à l'avance.

**Ce qui change**

- **Manches préparées à l'avance** : dans « Préparer… », la case « Manche » remplit la fenêtre avec la manche 1 ou 2, proposée d'après les chansons (thèmes rangés par points) ; « Enregistrer la manche » la garde dans le fichier d'émission. Le jour du tournage, les boutons **« Manche 1 »** et **« Manche 2 »** du bloc « Choix du thème » la préparent d'un clic (commandes Stream Deck `manche1` et `manche2`).
- Chansons : cases **« Manche »** et **« Points »** dans l'éditeur, lignes `# manche:` et `# points:` dans les `.txt` (facultatives).
- Hors dépôt : les 18 chansons de la production régénérées avec ces deux lignes.
- Cahier des charges : décisions du jour sur les images de Fred (4e cartouche plus haut : oubli ; thème choisi de la même taille que les autres ; Fred aligne caméras, noms et scores sur tous ses écrans et fournit le bandeau des paroles et l'encart).

**Pourquoi** : choix d'Hervé du 18 décembre 2026 parmi les pistes « en attendant » les réponses de la production : moins de manipulations le jour du tournage.

**Ce qui reste ouvert**

- Réponses de la production (jokers et 2e fausses propositions, mots exacts, finale).
- Maquettes adaptées de Fred et sa police ; positions définitives de l'habillage.
- Lot 9 : la finale du conducteur.

## Version 0.8.6

Livrée le 17 décembre 2026. Lot 8, septième partie : thème joué remis en jeu par un clic droit.

**Ce qui change**

- Choix du thème : un **clic droit** sur un thème joué, dans le panneau « Choix du thème », le remet en jeu (par exemple pour refaire une prise), en plus du bouton « Remettre en jeu ». Pendant un choix en cours, il est refusé avec un message.
- Le thème joué reste **grisé** à l'écran (décision d'Hervé, la question est retirée du mail à la production).
- Hors dépôt : mail à la production mis à jour, avec la liste précise de ce qu'il faut pour chaque chanson (mots à trouver, 2e fausse proposition, finale).

**Pourquoi** : réponse d'Hervé du 17 décembre 2026 : « on le grise et si besoin, on peut le réactiver avec un clic droit, si on veut refaire la prise ».

**Ce qui reste ouvert**

- Réponses de la production (jokers et 2e fausses propositions, mots exacts, finale).
- Images de Fred reçues le 17 décembre 2026 (fond, cadres des thèmes, des chansons, des joueurs, des scores, finale), police attendue le 18 : à intégrer à l'habillage.
- Lot 9 : la finale du conducteur.

## Version 0.8.5

Livrée le 17 décembre 2026. Lot 8, sixième partie : adaptation au dossier de la production (conducteur, points par thème, chansons).

**Ce qui change**

- Choix du thème : **manche à 4 thèmes**, chacun avec ses points (20, 30, 40, 50 proposés), choisis **à tour de rôle** par les 2 candidats (« Choisit en premier » dans « Préparer… », « Au tour de … » dans le panneau). Un thème joué (choix retiré par « Afficher le titre » ou « Commencer » après le choix de la chanson) ne peut plus être désigné et reste à l'écran **grisé** ; « Remettre en jeu » corrige une erreur ; « Manche terminée » après les 4 thèmes. Touche 4 et commande Stream Deck `choix4`.
- Au choix de la chanson, « En jeu » prend **les points du thème et le candidat du tour**.
- Nombre de mots à trouver selon les points (table de la production : 3, 5, 6, 8) : avertissement dans « Préparer… » et au choix de la chanson, sans bloquer.
- **Encart « points + mots manquants »** demandé par la production : bouton « Afficher l'encart », touche P, commande `encart` ; nouvel élément « Encart points et mots » de l'onglet « Habillage ».
- Import `.txt` : les fichiers en **Mac Roman** (ancien Mac, fins de ligne CR) sont convertis, avec un avertissement (deux fichiers de la production l'étaient).
- Les préférences d'habillage de la 0.8.4 sont reprises (la place « Thème choisi » est gardée, la 4e place de thème ajoutée).
- Hors dépôt (paroles protégées) : les 18 chansons de la production converties au format `.txt` de Paroles, et le mail de questions à la production (ligne « JOKER », jokers, mots à trouver, finale).

**Pourquoi** : décisions d'Hervé du 17 décembre 2026 : le dossier de la production est prioritaire, « Paroles doit correspondre à leur dossier » ; le choix des thèmes se fait dans Paroles avec l'habillage réglable ; l'encart est affiché par Paroles ; la finale du conducteur remplace « La même chanson » (lot 9).

**Ce qui reste ouvert**

- Réponses de la production : sens de la ligne « JOKER » (une seule fausse proposition par passage dans leurs fichiers), jokers du jeu, mots exacts à trouver (plusieurs chansons ont deux passages), finale (valeur, points gardés, affichage), thème joué grisé ou retiré.
- Réponse de Fred sur ses fichiers (police, cartouches) ; positions des éléments selon les cartons.
- Lot 9 : la finale du conducteur.
- À vérifier sur le PC de diffusion : fluidité des animations, lisibilité des cartouches et de l'encart sur les vrais cartons.
- Essais d'endurance : plus tard (décision du 16 décembre 2026).

## Version 0.8.4

Livrée le 17 décembre 2026. Lot 8, cinquième partie : choix du thème et de la chanson à l'écran.

**Ce qui change**

- Conduite, bloc « Choix du thème » : « Préparer… » (3 thèmes, 2 chansons par thème, vérifiés en direct), « Envoyer à l'écran » (T), boutons des 3 thèmes (1, 2, 3), « Valider le thème » (V), boutons des 2 chansons (1, 2 : la chanson choisie est chargée dans le jeu), « Étape précédente ».
- Incrustation : les 3 thèmes apparaissent un par un ; le thème désigné en surbrillance, les autres atténués ; à la validation, le thème clignote, monte en haut, et les 2 chansons arrivent dessous (titre ; artiste et année en plus petit). « Afficher le titre » ou « Commencer » retire le choix. Animations légères (opacité et déplacement).
- Prompteur : le même choix en texte noir et blanc, quand l'écran est vide.
- Année de chaque chanson : case « Année » de l'éditeur, clé `annee` du `.txt`.
- Onglet « Habillage » : éléments « Thèmes » (3 places et « Thème choisi ») et « Chansons » (2 places), réglables et déplaçables comme les scores ; « Même police pour tous les éléments ».
- Stream Deck : commandes `choixTheme`, `choix1`, `choix2`, `choix3`, `validerTheme`, `retourChoix` ; serveur local : 16 fichiers d'habillage gardés.
- Le choix est repris après un rechargement accidentel.

**Pourquoi** : recommandation validée par Hervé le 16 décembre 2026 (« je valide ta recommandation ») et décision « on développe pour le Stream Deck ».

**Ce qui reste ouvert**

- Lot 8, suite, après réception de la charte de Fred : ses fichiers (police, cadres) et les positions communes aux cartons.
- À vérifier sur le PC de diffusion : fluidité des animations du choix, lisibilité des cartouches sur les vrais cartons.
- Lot 9 : « La même chanson » (déroulé proposé par Hervé le 16 décembre 2026, quelques points à confirmer).
- Essais d'endurance : plus tard (décision du 16 décembre 2026).

## Version 0.8.3

Livrée le 16 décembre 2026. Lot 8, quatrième partie : police de l'incrustation au choix, avec import de fichiers de police.

**Ce qui change**

- Onglet « Habillage », groupe « Texte » : police du bandeau des paroles, des scores et des noms : celle de Paroles (par défaut), une police importée (TTF, OTF, WOFF, WOFF2, 2 Mo au plus, 8 au plus) ou une police installée sur le PC ; cases « Gras » et « Italique » ; « Importer une police… », « Retirer cette police », « Même police pour les 3 éléments ».
- Les polices importées sont gardées comme les images (base du navigateur, fichier d'émission) et envoyées une seule fois aux écrans de sortie ; le texte trop long est réduit avec la nouvelle police dès qu'elle est chargée.
- Serveur local : 12 fichiers d'habillage gardés (au lieu de 8) pour les écrans qui arrivent.
- Le prompteur ne change pas.

**Pourquoi** : demande d'Hervé du 16 décembre 2026 : en attendant la réponse de Fred, pouvoir changer la police et importer des fichiers de police, « comme dans Office ou la suite Adobe ».

**Ce qui reste ouvert**

- Lot 8, suite, après réception de la charte de Fred : ses fichiers (police, cadres), cartouches des thèmes et des chansons, choix des thèmes à l'écran.
- À vérifier sur le PC de diffusion : rendu de la police importée sur les deux écrans, bouton « Lister les polices de ce PC » dans l'application installée.
- Lot 9 : « La même chanson ».

## Version 0.8.2

Livrée le 14 décembre 2026. Lot 8, troisième partie : scores et noms des candidats dans leurs propres cadres, réglables et déplaçables.

**Ce qui change**

- Écran d'incrustation : un cadre de score et un cartouche de nom par candidat (2 candidats pour l'instant), par-dessus le reste, sans cacher les paroles.
- Boutons « Afficher les scores » (S) et « Afficher les noms » (N), indépendants ; ils restent à l'antenne jusqu'à ce qu'on les retire. Commande `noms` ajoutée pour le Stream Deck.
- Prompteur : les scores ne remplacent plus qu'un écran vide ou le titre, jamais les paroles ; pas de noms.
- Onglet « Habillage » refait : bandeau des paroles, scores, noms ; style au choix (aucun, couleur de fond et contour, image avec transparence) ; position X et Y, largeur, hauteur ; chaque candidat seul ou les deux ensemble ; aperçu où l'on clique et fait glisser les éléments, flèches du clavier ; grille aimantée ; carton de référence sous l'aperçu (jamais diffusé) ; essai en direct sur les écrans de sortie.

**Pourquoi** : précision d'Hervé du 14 décembre 2026 : Paroles doit s'adapter à la charte de Fred (on ne lui demande que sa charte et ses fichiers avec couche alpha), avec des éléments déplaçables en voyant le rendu, « un peu comme dans DaVinci Resolve ».

**Ce qui reste ouvert**

- Lot 8, suite, après réception de la charte de Fred : police des étudiants, cartouches des thèmes et des chansons, choix des thèmes à l'écran.
- À vérifier sur le PC de diffusion : fluidité avec les images des étudiants, placement sur les vrais cartons (protocole de test).
- Lot 9 : « La même chanson ».

**Depuis la livraison** (15 décembre 2026, sans changement de l'application) : lot 7 validé par Hervé ; suppression, avec son accord, de trois captures d'essai commitées par erreur au lot 5 (`joker2.png`, `joker3.png`, `apres-joker2.png`).

## Version 0.8.1

Livrée le 14 décembre 2026. Lot 8, deuxième partie : habillage de l'incrustation par couches, avec un cadre d'essai.

**Ce qui change**

- Écran d'incrustation en couches : fond, image du cadre (ou couleur unie), bord (aucun, filet, halo, les deux), texte. Le prompteur ne change pas.
- Préférences, nouvel onglet « Habillage » : choisir une image, « Cadre d'essai », retirer l'image ; ajustement (étirer, ajuster, bords préservés) ; bord et arrondi ; position et marge du texte ; aperçu en direct.
- Sobriété pour le PC de diffusion : pas de vidéo, image de 1,5 Mo et 1920 × 1080 px au plus, halo de 40 px au plus ; image décodée une fois par écran, envoyée une fois aux écrans de sortie ; le serveur la garde pour les écrans qui arrivent.
- Les images sont gardées sur le PC (base du navigateur) et dans le fichier d'émission.

**Pourquoi** : proposition d'Hervé du 14 décembre 2026 (cadre fourni en fichier par l'équipe graphique, posé sous le texte), avec la consigne de privilégier fluidité et stabilité sur un PC modeste.

**Ce qui reste ouvert**

- Lot 8, suite, après réception de la charte de Fred : police des étudiants, cadres des scores, des thèmes et des chansons, choix des thèmes à l'écran.
- À vérifier sur le PC de diffusion : fluidité avec l'image des étudiants (protocole de test).
- Lot 7 : essai en régie avec le protocole de test PDF. Lot 9 : « La même chanson ».

## Version 0.8.0

Livrée le 14 décembre 2026. Lot 8 (retours des étudiants après l'essai de la 0.7.2), première partie : plusieurs passages à trou dans une chanson.

**Ce qui change**

- Une chanson peut avoir plusieurs passages à trou, même s'ils ne se suivent pas : une ligne en clair entre deux lignes à crochets n'est plus une erreur.
- Tous les mots cachés forment un seul jeu (choix « a » d'Hervé) : une saisie, un blocage, une révélation, tout ou rien ; jokers et fausses propositions sur l'ensemble.
- Pendant le jeu, les écrans de sortie ne montrent que les lignes qui ont des mots cachés. Pendant le défilement, une ligne en clair entre deux passages s'affiche normalement (étape « Défilement »).
- Écran opérateur : un cadre par passage, « Passage à trou 1 sur 2 »… ; l'éditeur indique le nombre de passages.

**Pourquoi** : retours des étudiants transmis par Hervé le 14 décembre 2026 (décision du même jour, cahier des charges section 16).

**Ce qui reste ouvert**

- Lot 8, suite : habillage de l'incrustation aux couleurs des cartons, scores dans les cadres violets, choix des 3 thèmes puis des 2 chansons à l'écran. En attente de la charte graphique précise demandée à Fred (police et fichier, couleurs exactes, positions communes à tous les cartons).
- Lot 7 : essai en régie avec le protocole de test PDF (installation sur deux postes, pare-feu, session partagée, source vMix ou OBS transparente, Companion).
- Lot 9 : « La même chanson ». Essais Stream Deck à la fin.

## Version 0.7.2

Livrée le 10 décembre 2026. Lot 7 : pack de livraison et liens « latest », sur le modèle de SynthéGen (demande d'Hervé du 10 décembre 2026).

**Ce qui change**

- Pack de livraison, comme celui de SynthéGen : `Paroles-Pack.zip` contient le dossier `Paroles-X.Y.Z` avec l'installeur `Paroles-Setup-X.Y.Z.exe`, le mode d'emploi PDF (25 pages, captures d'écran), le protocole de test PDF à remplir (cases OK / NOK, remarques, synthèse, fiches d'anomalie) et le document de suggestions PDF à remplir (priorités, fiches, retour d'expérience).
- Publication automatique par la CI à chaque version : release GitHub `vX.Y.Z` marquée « latest », avec des liens fixes : `…/releases/latest/download/Paroles-Setup.exe`, `…/Paroles-Pack.zip`, `…/Paroles-Secours-page-web.zip`.
- Les documents sont fabriqués depuis le dépôt (`docs/pack/`, `npm run docs`) : captures prises sur la vraie application avec les chansons d'exemple, version reprise de `package.json`.
- L'installeur s'appelle désormais `Paroles-Setup-X.Y.Z.exe` (artefact `Paroles-Setup-Windows`).
- L'application elle-même ne change pas.

**Pourquoi** : demande d'Hervé du 10 décembre 2026 (mêmes documents que SynthéGen, liens « latest » à chaque livraison).

**Ce qui reste ouvert**

- Essai en régie avec le protocole de test PDF : installation sur deux postes, pare-feu, session partagée, source vMix ou OBS transparente, Companion ; carte probablement DeckLink Duo 2 ; format vidéo du MVS-3000A à relever ; PC hôte à choisir.
- Lot 8 : « La même chanson ». Essais Stream Deck à la fin.

## Version 0.7.1

Livrée le 5 décembre 2026. Lot 7 : application à installer, sessions partagées entre postes.

**Ce qui change**

- Application de bureau (Electron) installée par un seul fichier, le même sur tous les postes : `Paroles-setup-0.7.1.exe` (artefact `Paroles-setup-Windows` de la CI). Pas de Node.js à installer, pas de droits d'administrateur.
- Accueil à trois choix : travailler seul ; créer une session partagée (ce PC devient l'hôte, lance le serveur de la 0.7.0 et pilote) ; rejoindre une session.
- Les postes se reconnaissent sur le réseau : l'hôte annonce sa session (diffusion UDP, port 41234) ; les autres postes la voient apparaître sous le nom du PC hôte et la rejoignent comme écran de sortie 1, écran de sortie 2 (plein écran sur le moniteur choisi) ou écran opérateur de secours. Adresse tapée à la main si besoin.
- La page web et le lanceur `Lancer-Paroles-serveur.cmd` restent livrés, en secours.
- CI : tests de l'application de bureau (deux instances réelles qui se trouvent et se synchronisent), fabrication de l'installeur sur Windows et installation silencieuse vérifiée.

**Pourquoi** : décision d'Hervé du 5 décembre 2026 (« Electron et page web gardée en secours »), à la place du `Paroles-serveur.exe` refusé.

**Ce qui reste ouvert**

- Essai de la 0.7.1 en régie : installation sur deux postes, pare-feu en « Réseaux privés », session trouvée, sorties synchronisées, source vMix ou OBS transparente, Companion ; carte probablement DeckLink Duo 2 ; format vidéo du MVS-3000A à relever ; PC hôte à choisir.
- Lot 8 : « La même chanson ». Essais Stream Deck à la fin.

## Version 0.7.0

Livrée le 5 décembre 2026. Lot 7 : mode serveur local.

**Ce qui change**

- Serveur local (dossier `serveur`, un script Node.js sans dépendance), lancé par `Lancer-Paroles-serveur.cmd` : il sert l'application sur le réseau de la régie, affiche les liens, ouvre l'écran opérateur, et propose la page `/aide-serveur`.
- Écrans de sortie sur d'autres postes, synchronisés (affichage, voyants, touches relayées).
- Sources navigateur OBS ou vMix à fond vraiment transparent (`&fond=transparent`), pour la découpe key et fill par la DeckLink.
- Commandes du Stream Deck par Companion : `GET /action/<nom>` (11 actions).
- Un seul pilote : un second écran opérateur est recouvert d'un message ; « Prendre la main » avec confirmation ; le pilote qui recharge garde la main.
- Le mode autonome (double-clic sur `app/Paroles-app.html`) ne change pas.

**Pourquoi** : lot 7, demande du formateur en technique vidéo (décision du 30 novembre 2026).

**Ce qui reste ouvert**

- `Paroles-serveur.exe` en un seul fichier : fabrication refusée par les garde-fous de l'outil de développement (copie de Node.js modifiée) ; solution à choisir par Hervé. En attendant : `Lancer-Paroles-serveur.cmd` avec Node.js (node.exe à côté, ou installé).
- Essai de la 0.7.0 en régie : deux postes, source vMix ou OBS transparente, Companion ; carte probablement DeckLink Duo 2 ; format vidéo du MVS-3000A à relever ; PC hôte à choisir ; réseau déclaré « Privé » dans Windows.
- Lot 8 : « La même chanson ». Essais Stream Deck à la fin.

## Version 0.6.3 (lot 6 validé le 5 décembre 2026)

Livrée le 5 décembre 2026. Correctif du lot 6 après l'essai complet de la 0.6.2.

**Ce qui change**

- Onglet « Raccourcis » : « Rétablir les touches par défaut » en haut, au-dessus de la ligne des messages.
- Plus d'indication de touche (F1, F2, S) sur les boutons du bandeau et sur « Afficher les scores » : elles ne suivaient pas les raccourcis modifiés. L'aide-mémoire montre les touches actives.
- « Annuler la dernière action » pendant la saisie n'efface plus les cases : la validation est annulée sur les écrans, les mots tapés restent, bordés d'orange.

**Pourquoi** : retours d'Hervé sur le protocole de test complet de la 0.6.2 (tous les autres points validés).

**Ce qui reste ouvert**

- Essai de la 0.6.3 par Hervé, puis validation du lot 6.
- Lot 7 : mode serveur local ; carte probablement DeckLink Duo 2 (5 BNC, 1080 et 2K), vMix 29 recommandé pour la sortie key et fill, OBS en secours ; format vidéo du MVS-3000A à relever ; PC hôte à choisir. Lot 8 : « La même chanson ». Essais Stream Deck à la fin.

## Version 0.6.2

Livrée le 30 novembre 2026. Correctif du lot 6 après l'essai de la 0.6.1.

**Ce qui change**

- Le nom de l'émission appartient à l'émission, plus aux préférences du PC : chaque nouvelle émission (bouton « Nouvelle émission » ou « Nouvelle émission » au rechargement) s'appelle « Émission JJ/MM », jour et mois du PC ; il reste modifiable dans « Préférences » et voyage dans le fichier d'émission.
- Noms de fichiers : la barre oblique du nom devient un tiret (« Émission 16-01 2027-01-16.json »), Windows l'interdisant.

**Pourquoi** : retour d'Hervé après l'essai de la 0.6.1 (le nom restait celui de l'émission précédente).

**Ce qui reste ouvert**

- Essai de la 0.6.2 par Hervé, puis validation du lot 6.
- Lot 7 : mode serveur local ; PC hôte à choisir. Lot 8 : « La même chanson ». Essais Stream Deck à la fin.
- Matériel de capture relevé par Hervé le 30 novembre 2026 : PC sous Windows 10 Pro 22H2, 2 cartes « DeckLink SDI » (modèle exact à confirmer : DeckLink SDI, SDI 4K, Mini Monitor…), Desktop Video 12.4, OBS 32.0.4, vMix 29. À vérifier : la sortie key et fill sur 2 prises SDI (keyer « externe ») n'existe que sur certains modèles ; sinon, découpe par chroma key au mélangeur Sony MVS-3000A sur une seule sortie SDI.

## Version 0.6.1

Livrée le 30 novembre 2026. Correctif du lot 6 après l'essai de la 0.6.0.

**Ce qui change**

- Bouton « Nouvelle émission » dans le bandeau : conduite, candidats, scores et jokers à zéro ; préférences et journal gardés ; « Enregistrer d'abord » proposé si l'émission n'est dans aucun fichier.
- Après « Reprendre », le curseur revient dans la case où l'on tapait : Ctrl+Z annule la frappe, comme avant le rechargement, au lieu de revenir à l'étape « Saisir la proposition ».
- Précision : F13 à F24 n'existent pas sur les claviers ; elles servent au Stream Deck. Au clavier, choisir d'autres touches.

**Pourquoi** : retours d'Hervé après l'essai de la 0.6.0 (les autres points validés ; essais Stream Deck reportés à la fin).

**Ce qui reste ouvert**

- Essai de la 0.6.1 par Hervé, puis validation du lot 6.
- Lot 7 : mode serveur local. À fournir : modèle de la carte DeckLink (Hervé y a accès) et version d'OBS ; PC hôte à choisir.
- Lot 8 : « La même chanson ». Essais Stream Deck à la fin du développement.

## Version 0.6.0

Livrée le 30 novembre 2026. Lot 6 : préférences, raccourcis modifiables, sauvegarde automatique, fichier d'émission, journal.

**Ce qui change**

- « Préférences » (bandeau) : quatre onglets (Émission, Écrans de sortie, Jeu, Raccourcis), appliqués à « Enregistrer », gardés dans le navigateur et dans le fichier d'émission. Nom de l'émission, éléments affichés (dont thème et candidat sur l'écran titre), mode des écrans, lignes, taille du texte fixe 50 à 150 %, couleurs, fondus, jokers par candidat (0 à 5), choix par défaut à « Rejouer », accents.
- Raccourcis modifiables : « Changer », « Ajouter », retrait, conflit signalé avec « Remplacer », touches refusées expliquées, retour aux touches par défaut ; l'aide-mémoire et les boutons montrent les touches actives. F13 à F24 acceptées : Chrome les reçoit (vérifié par un test), pour le Stream Deck.
- Sauvegarde automatique à chaque action (frappe des cases comprise) et « Reprendre là où on en était ? » après un rechargement : chanson en cours, étape, cases, historique d'« Annuler ».
- « Enregistrer l'émission » et « Ouvrir une émission » (.json, schéma 1), point orange quand l'émission n'est pas enregistrée.
- « Journal » : événements horodatés (HH:MM:SS.mmm), export .csv (point-virgule, UTF-8 avec BOM), « Vider le journal ».
- Corrigé : un « 0 » s'affichait devant le message de la conduite vide.

**Pourquoi** : lot 6 du cahier des charges ; critère de validation : « rechargement en pleine chanson sans perte ; raccourci modifié actif et conservé » (vérifié par les tests de l'interface).

**Ce qui reste ouvert**

- Essai de la 0.6.0 par Hervé, puis validation du lot 6.
- Lot 7 : mode serveur local (plusieurs postes, OBS, Stream Deck par Companion). À fournir : modèle de la carte DeckLink et version d'OBS ; PC hôte à choisir.
- Lot 8 : « La même chanson ».
- Non vérifiable hors du PC d'exploitation : fenêtres « Enregistrer sous » de Chrome et Edge pour le .json et le .csv, ouverture du .csv dans Excel, touches F13 à F24 envoyées par le vrai Stream Deck.

## Version 0.5.1 (lot 5 validé le 30 novembre 2026)

Livrée le 29 novembre 2026. Correctif du lot 5 après l'essai de la 0.5.0.

**Ce qui change**

- Joker « 2 mots » : dans la fenêtre de choix, cocher un 3e mot décoche automatiquement le plus ancien des deux ; il n'y a jamais plus de 2 mots cochés.

**Pourquoi** : retour d'Hervé après l'essai de la 0.5.0 (tous les autres points validés).

**Ce qui reste ouvert**

- Essai de la 0.5.1 : tous les points validés par Hervé le 30 novembre 2026 ; reste son « lot validé » et la fusion de la pull request.
- Lot 6 : préférences (dont le nombre de jokers), raccourcis modifiables, sauvegarde automatique, fichier d'émission, journal.
- Lot 7 (décision du 30 novembre 2026) : mode serveur local, avec `Paroles-serveur.exe`, plusieurs postes synchronisés (un pilote, les autres en affichage seul), sources navigateur d'OBS à fond transparent (key et fill par la DeckLink), commandes du Stream Deck par Companion. Réseau : 172.23.0.xxx/24, passerelle 172.23.0.254, même VLAN ; PC hôte à choisir.
- Lot 8 : « La même chanson ».
- Logiciel retenu par le collègue : OBS. À fournir : modèle exact de la carte DeckLink et version d'OBS (sortie keyer).

## Version 0.5.0

Livrée le 29 novembre 2026. Lot 5 : jokers, compteurs par candidat, « Rejouer la chanson », et les demandes d'Hervé à la validation du lot 4.

**Ce qui change**

- Joker « 2 mots » : fenêtre de choix des 2 mots (les 2 premiers vides proposés, sinon les premières cases remplies) ; mots révélés en vert, cases verrouillées, toujours justes.
- Joker « 3 propositions » : 3 versions A, B, C (ordre tiré au hasard puis fixe) à la place du passage à trou sur les écrans ; un bouton par version pour l'opérateur, la bonne repérée ; le choix remplit les cases.
- Compteurs par candidat (1 de chaque par défaut), décomptés au candidat en jeu ; bloc « Jokers de … » ; boutons grisés avec la raison ; « Annuler » rend le joker sans effacer la frappe des autres cases.
- « Rejouer la chanson » : « Rendre les jokers » ou « Garder les jokers consommés » ; simple confirmation si aucun joker n'a servi.
- « Candidats et scores… » : jokers restants et « Réinitialiser les jokers » ; « Remettre les scores à zéro » rend aussi les jokers.
- Fichier à lancer renommé `app/Paroles-app.html` (au lieu de `index.html`).
- Conduite : sélection de plusieurs chansons (Maj+clic, Ctrl+clic) ; « Supprimer » et « Exporter » sur toute la sélection (export dans un dossier, un `.txt` par chanson, remplacement confirmé).
- « Finale » retirée des points en jeu ; « La même chanson » gardée pour l'affrontement du lot 7.

**Pourquoi** : lot 5 du cahier des charges ; décisions d'Hervé à la validation du lot 4.

**Ce qui reste ouvert**

- Essai de la 0.5.0 par Hervé, puis validation du lot 5.
- Lot 6 : préférences (dont le nombre de jokers), raccourcis modifiables, sauvegarde automatique (les scores et les jokers ne survivent pas encore à un rechargement), fichier d'émission, journal. Lot 7 : « La même chanson ».
- Sortie key et fill : réponse du collègue attendue (logiciel OBS ou vMix), puis essai en régie.
- Non vérifiable hors du PC d'exploitation : fenêtre de choix de dossier de Chrome et Edge sous Windows (export de plusieurs chansons), plein écran sur un second moniteur, rendu au mélangeur.

## Version 0.4.4 (lot 4 validé le 29 novembre 2026)

Livrée le 29 novembre 2026. Correctif du lot 4 après l'essai de la 0.4.3.

**Ce qui change**

- Glisser-déposer réparé : dans la 0.4.3, déposer un fichier `.txt` ou un dossier sur la fenêtre n'importait rien, sans message. Cause : sur une page ouverte par double-clic, Chrome et Edge refusent l'ancienne méthode de lecture des éléments déposés (erreur « EncodingError »), et l'erreur n'était pas affichée. Paroles utilise maintenant la méthode récente (poignées de fichiers), qui fonctionne pour les fichiers comme pour les dossiers ; s'il reste un problème de lecture, un message le dit et propose « Importer un dossier ».
- Nouveau test de l'interface avec un vrai dépôt de fichiers et de dossier du disque : il reproduisait la panne de la 0.4.3.
- Menu « Points » d'« En jeu » : « Non précisés » supprimé, il démarre sur 10 points.

**Pourquoi** : retours d'Hervé après l'essai de la 0.4.3 (le comptage des points, signalé d'abord, fonctionne : erreur de manipulation).

**Ce qui reste ouvert**

- Essai de la 0.4.4 par Hervé (glisser-déposer depuis l'Explorateur Windows), puis validation du lot 4.
- Les scores ne survivent pas encore à un rechargement de la page (sauvegarde automatique : lot 6).
- Sortie key et fill : réponse du collègue attendue (logiciel OBS ou vMix), puis essai en régie.
- Lots 5 à 7 : jokers et « Rejouer la chanson » ; préférences, raccourcis modifiables, sauvegarde et journal ; « La même chanson ».

## Version 0.4.3

Livrée le 29 novembre 2026. Correctif du lot 4 après l'essai de la 0.4.2, avec une fonction nouvelle demandée par Hervé : le comptage des points.

**Ce qui change**

- Glisser-déposer d'un dossier entier : ses fichiers `.txt` sont importés (sous-dossiers compris, autres fichiers ignorés), sans message d'erreur.
- Un `.txt` sans mots à trouver est importé pour être complété dans Paroles : alerte dans le compte rendu d'import, pastille « sans trou » dans la conduite et dans la chanson en cours ; la chanson se déroule mais n'ouvre aucune saisie. L'éditeur l'enregistre aussi (avertissement).
- Scores de toute l'émission, tout ou rien : une bonne réponse rapporte les points en jeu, une mauvaise 0. « La même chanson » et « Finale » : valeur saisie à la main dans « En jeu ». Bloc « Scores » sous « En jeu ». « Candidats et scores… » : ajustement à la main, « Remettre les scores à zéro ».
- « Afficher les scores » (touche S) : les deux écrans de sortie montrent les scores à la place des paroles ; second appui, action de jeu ou chargement d'une chanson : retour aux paroles.
- Correction sans décalage : dès la révélation, chaque mot faux occupe la place du plus long des deux (mot proposé ou bon mot) ; le bon mot le remplace sans faire bouger la ligne.
- Corrigé : recharger une chanson déjà jouée effaçait aussitôt son résultat (et ses points) ; elle le garde maintenant tant qu'elle n'a pas recommencé.

**Pourquoi** : retours d'Hervé après l'essai de la 0.4.2.

**Ce qui reste ouvert**

- Essai de la 0.4.3 par Hervé, puis validation du lot 4.
- Les scores ne survivent pas encore à un rechargement de la page (sauvegarde automatique : lot 6).
- Sortie key et fill : réponse du collègue attendue (logiciel OBS ou vMix), puis essai en régie.
- Lots 5 à 7 : jokers et « Rejouer la chanson » ; préférences, raccourcis modifiables, sauvegarde et journal ; « La même chanson ».
- Non vérifiable hors du PC d'exploitation : glisser-déposer d'un vrai dossier de l'Explorateur Windows, plein écran sur un second moniteur, rendu au mélangeur.

## Version 0.4.2

Livrée le 29 novembre 2026. Correctif du lot 4 après l'essai de la 0.4.1.

**Ce qui change**

- Plus aucun statut à l'écran (ni « Bonne réponse », ni « Mauvaise réponse ») : les couleurs des mots suffisent. Le résultat reste noté dans la conduite pour l'opérateur.
- « En jeu » en haut de la conduite : le candidat et les points se choisissent d'abord, indépendamment des chansons ; la chanson jouée garde ceux en jeu au moment où le résultat est révélé.
- Conduite classée automatiquement par thème (ordre alphabétique, sans thème à la fin), ordre choisi à la main à l'intérieur d'un thème, filtre par thème ; flèches haut et bas et « Chanson suivante » suivent cet ordre et le filtre.
- « Importer un dossier » : tous les fichiers `.txt` d'un dossier d'un coup.
- Plus de mode ORCHESTRE / PLAYBACK ; plus de `candidat`, `categorie` ni `mode` dans le `.txt` (les anciennes lignes sont ignorées sans message) ; exemples mis à jour.

**Pourquoi** : retours d'Hervé après l'essai de la 0.4.1.

**Ce qui reste ouvert**

- Essai de la 0.4.2 par Hervé, puis validation du lot 4.
- Sortie key et fill : logiciel retenu (OBS ou vMix), essai de capture et de détourage en régie.
- Lots 5 à 7 : jokers et « Rejouer la chanson » ; préférences, raccourcis modifiables, sauvegarde et journal ; « La même chanson ».
- Non vérifiable hors du PC d'exploitation : plein écran sur un second moniteur, rendu au mélangeur.

## Version 0.4.1

Livrée le 28 novembre 2026. Correctif du lot 4 après l'essai de la 0.4.0.

**Ce qui change**

- Candidat et points choisis dans la conduite, à part de la chanson (menus « Candidat » et « Points » de la chanson sélectionnée) ; « Candidats… » modifie les noms et le nombre de candidats ; l'éditeur n'a plus ces champs ; l'export reprend les choix de la conduite.
- Défilement libre jusqu'à la fin de la chanson, y compris après le passage à trou ; « Saisir la proposition » possible au trou ou après.
- La frappe de la proposition ne s'affiche plus en direct : Entrée la valide et l'affiche en jaune ; une case non validée est bordée d'orange ; Ctrl+Entrée bloque avec les cases telles qu'elles sont.
- Révélation en deux temps : R révèle tout le résultat (justes en vert, faux en rouge) avec le statut ; Maj+R affiche la correction (bons mots en vert). Plus de délai de 1,5 s, plus de révélation mot par mot.
- Fond de l'incrustation au choix sous les aperçus : noir, vert, bleu (bandeau gris anthracite), magenta (découpe pour OBS ou vMix) ; texte d'aide de la fenêtre de sortie masqué après 4 s sans mouvement de la souris.
- Corrigé : à l'étape « Passage à trou », le bouton « Ligne suivante » apparaissait deux fois ; après l'annulation d'un blocage, les cases perdaient ce qui avait été tapé sans être validé.

**Pourquoi** : retours d'Hervé après l'essai de la 0.4.0 ; réponse à la demande key et fill du formateur en technique vidéo.

**Sortie key et fill** : on reste sur une application HTML. La carte DeckLink est pilotée par un logiciel tiers (OBS ou vMix, réponse du collègue attendue) qui capture la fenêtre d'incrustation de Paroles sur fond magenta, la détoure et sort fill et key vers le mélangeur. À essayer en régie.

**Essai d'Hervé** : le reste fonctionne ; retours traités dans la 0.4.2 (plus de statut à l'écran, candidat et points choisis d'abord, thème pour classer la conduite, plus de mode ni de candidat ou catégorie dans le `.txt`).

## Version 0.4.0

Livrée le 28 novembre 2026. Lot 4 : saisie de la proposition, blocage, révélation, correction et statut.

**Ce qui change**

- « Saisir la proposition » (Entrée) au passage à trou : une case par mot à trouver ; Espace, Tab ou Entrée passe à la case suivante, Maj+Tab revient ; chaque lettre part en jaune sur les écrans de sortie.
- De la saisie à la révélation, toutes les lignes du trou ensemble sur les écrans ; dans l'incrustation, le bandeau s'agrandit le temps du jeu (réponse d'Hervé).
- « Bloquer » (Ctrl+Entrée ; Entrée seule ne bloque jamais) : proposition en bleu, cases verrouillées ; « Débloquer » avec confirmation tant que rien n'est révélé.
- Suggestion « Juste » / « Faux » par mot, basculable d'un clic par l'opérateur.
- « Révéler le mot suivant » (R), « Tout révéler » (Maj+R) : juste en vert ; faux ou case vide en rouge, remplacé 1,5 s plus tard par le bon mot en blanc sur rouge ; puis « Bonne réponse » ou « Mauvaise réponse ».
- Résultat inscrit dans la conduite ; « Chanson suivante » ; « Ligne suivante » pour la suite de la chanson après le trou.
- « Annuler la dernière action » couvre les nouvelles actions, case par case pour la saisie.
- CI : outils GitHub mis à jour (fin de l'avertissement sur l'ancienne version de Node.js).

**Pourquoi** : lot 4 du cahier des charges, après validation du lot 3.

**Demande nouvelle, acceptée par Hervé : sortie « découpe et remplissage » (key et fill)**

Demande du formateur en technique vidéo : sortir le bandeau d'incrustation en deux signaux, remplissage (fill) et découpe (key), vers le mélangeur Sony MVS-3000A, idéalement par une carte Blackmagic DeckLink à deux sorties SDI.

- Une page web ne peut pas piloter une carte DeckLink : seul un logiciel qui utilise le pilote Blackmagic (Desktop Video) le peut, et toutes les cartes ne savent pas sortir fill et key (par exemple DeckLink Duo 2, 4K Extreme 12G, 8K Pro, Studio 4K : oui ; Mini Monitor, SDI 4K : non, d'après une liste tierce à vérifier sur la fiche du modèle).
- Piste avec la DeckLink : OBS Studio (gratuit) capture la sortie d'incrustation et l'envoie à la carte avec son « keyer » réglé sur « External » (fill et key sur deux sorties SDI). À vérifier sur le matériel : modèle de carte, installation d'OBS sur le PC d'exploitation, réglage de la capture.
- Piste sans DeckLink : deux écrans de sortie « remplissage » et « découpe » dans Paroles, sur deux sorties de la carte graphique, chacune suivie d'un convertisseur HDMI vers SDI.
- À trancher : la piste retenue (selon le matériel), puis le lot où la faire.

**Essai d'Hervé** : retours traités dans la 0.4.1 (candidat et points dans la conduite, défilement libre après le trou, proposition validée par Entrée, révélation en deux temps R puis Maj+R).

## Version 0.3.2

Livrée le 27 novembre 2026. Correctif du lot 3 après l'essai de la 0.3.1.

**Ce qui change**

- Incrustation : seule la ligne à chanter est affichée (plus de ligne suivante), centrée verticalement dans le bandeau ; le bandeau est moins haut.
- Le nombre de lignes affichées se règle désormais par mode d'écran : prompteur 2, incrustation 1 (réglage dans les préférences au lot 6).

**Pourquoi** : retour d'Hervé après l'essai de la 0.3.1.

**Décisions d'Hervé**

- Prompteur conservé tel quel : la ligne chantée disparaît aussitôt ; l'effet « rouleau » envisagé pour le lot 4 est abandonné.
- Choix de la couleur du fond d'incrustation (noir, vert, bleu) : au lot 6, avec les préférences.

**Essai d'Hervé** : concluant sur tous les points ; **lot 3 validé** le 28 novembre 2026.

## Version 0.3.1

Livrée le 27 novembre 2026. Lot 3 (écrans de sortie) avec les retours du premier essai d'Hervé.

**Ce qui change**

- Voyants des écrans de sortie cliquables : un clic ouvre l'écran fermé, ou ferme l'écran ouvert après confirmation.
- Double-clic sur un écran de sortie sans sélection de texte.
- Après le titre, « Commencer » fait disparaître le titre en fondu vers un écran sans paroles (intro) ; « Afficher la première ligne » lance la ligne 1.
- Défilement du bas vers le haut : la ligne à chanter au milieu du prompteur, la suivante en dessous, plus petite et plus foncée. La ligne qui vient d'être chantée disparaît aussitôt (seules la ligne à chanter et la suivante sont affichées).
- Bouton « Arrêter la chanson ».
- Numéro de version affiché dans le bandeau de l'écran opérateur ; CI GitHub qui lance les tests et fournit l'application à télécharger (artefact `Paroles-app-test`).

**Pourquoi** : retours d'Hervé après l'essai du lot 3, et mise en place du protocole de livraison.

**Essai d'Hervé** : validés : voyants cliquables avec avertissement, fondu du titre, « Arrêter la chanson », fluidité des effets, prompteur tel quel. À corriger : l'incrustation affichait aussi la ligne suivante (corrigé dans la 0.3.2).

## Version 0.3.0

Lot 3, première livraison (pull request n° 3) : écrans de sortie prompteur et incrustation, plein écran au double-clic, « Noir » (F1), « Ouvrir un écran de sortie » (F2), voyants, aperçus, resynchronisation. Essai d'Hervé : F1 et F2 fonctionnent ; retours traités dans la 0.3.1.

## Version 0.2.0

Lot 2 (pull request n° 2) : écran opérateur, conduite, éditeur de chansons, import et export `.txt`, défilement des lignes. Validé par Hervé.

## Version 0.1.0

Lot 1 (pull request n° 1) : noyau (découpage en mots, « _ », comparaison, format `.txt`) et tests des règles 1 à 5 et 8. Validé par Hervé.
