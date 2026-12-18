# Paroles

Application locale qui pilote l'affichage des paroles et du jeu depuis la régie, pour le tournage pédagogique « N'oubliez pas les paroles » (BTS Audiovisuel, Saint-Genès La Salle).

La référence est le cahier des charges : [CDC_Application_Paroles.md](CDC_Application_Paroles.md).

Version 0.9.1 · Édition du 18 décembre 2026. Le numéro de version est affiché en haut à gauche de l'écran opérateur ; l'historique est dans [docs/etat-avancement.md](docs/etat-avancement.md).

> **Version provisoire (lots 8 et 9 en cours ; lots 1 à 7 validés).** Disponible : la conduite, l'éditeur de chansons, l'import et l'export `.txt`, le défilement des lignes, les 2 écrans de sortie (prompteur et incrustation), « Noir », la saisie de la proposition, le blocage, la révélation, la correction, les scores des candidats, les jokers, « Rejouer la chanson », les préférences, les raccourcis modifiables, la sauvegarde automatique, le fichier d'émission, le journal, le mode serveur local (plusieurs postes, OBS, vMix, Stream Deck) et l'application à installer, avec les sessions partagées entre postes, l'habillage de l'incrustation (cadres, scores et noms des candidats, polices), le choix du thème et de la chanson à l'écran (manche à 4 thèmes) et l'encart des points et des mots manquants. Nouveau : la finale du conducteur de la production (lot 9, à la place de « La même chanson ») et les 4 candidats, 2 par manche ; ses réglages attendent les réponses de la production. À venir : la charte des étudiants (lot 8).

## Télécharger la dernière version

Liens fixes, toujours vers la dernière version publiée :

| Fichier | Lien |
|:---|:---|
| Installeur (le même sur tous les postes) | https://github.com/Herve-obe/Paroles/releases/latest/download/Paroles-Setup.exe |
| Pack complet : installeur, mode d'emploi, protocole de test et suggestions (PDF) | https://github.com/Herve-obe/Paroles/releases/latest/download/Paroles-Pack.zip |
| Page web de secours (sans installation) | https://github.com/Herve-obe/Paroles/releases/latest/download/Paroles-Secours-page-web.zip |

Le **mode d'emploi** (PDF) détaille tout ce qui suit, avec des captures d'écran. Le **protocole de test** et le document de **suggestions** se remplissent directement dans un lecteur PDF (cases à cocher, zones de texte).

## Installer Paroles (application de bureau, recommandé)

Un seul fichier, le même sur tous les postes : `Paroles-Setup.exe` (dans le pack : `Paroles-Setup-X.Y.Z.exe`). Node.js n'est pas nécessaire.

**Installer (sur chaque poste)**

1. Double-cliquez sur `Paroles-Setup.exe`. Windows peut afficher « Windows a protégé votre ordinateur » (le fichier n'est pas signé) : « Informations complémentaires », puis « Exécuter quand même ».
2. Suivez l'installation (pas besoin d'être administrateur). Un raccourci « Paroles » est créé sur le bureau et dans le menu Démarrer.
3. Au premier lancement, Windows demande d'autoriser Paroles sur le réseau : cochez **Réseaux privés**, puis « Autoriser ». Le réseau de la régie doit être déclaré « Privé » dans Windows (Paramètres, Réseau et Internet), sinon les postes ne se voient pas.
4. Pour désinstaller : Paramètres de Windows, Applications, « Paroles ».

**L'accueil : trois choix**

- **Travailler seul** : tout sur ce PC, comme la page web (écran opérateur, écrans de sortie en fenêtres à glisser sur les moniteurs).
- **Créer une session partagée** (sur le PC hôte, un seul) : ce PC pilote l'émission. La barre de titre affiche l'adresse de la session, par exemple `http://172.23.0.12:8080`, à donner à OBS, vMix et Companion.
- **Rejoindre une session** (sur les autres postes) : la session de l'hôte apparaît toute seule dans la liste (« Session de » suivi du nom du PC hôte, son adresse et sa version). Choisissez le rôle du poste et le moniteur, puis « Rejoindre » :
  - **Écran de sortie 1 (prompteur)** ou **Écran de sortie 2 (incrustation)** : l'écran s'ouvre en plein écran sur le moniteur choisi et suit l'hôte. Un même poste peut afficher les deux. « Fermer l'écran » sur l'accueil le ferme ; Échap quitte le plein écran, F11 y revient.
  - **Écran opérateur de secours** : il ne pilote pas ; « Prendre la main » sert si le PC hôte tombe en panne pendant que le serveur tourne encore (sinon, créez une nouvelle session sur ce poste).
- Si la session n'apparaît pas (pare-feu, réseau « Public ») : ouvrez « Aucune session trouvée ? », tapez l'adresse de l'hôte (par exemple `172.23.0.12`) et le port (8080).

**À savoir**

- Menu « Paroles » (touche Alt) : revenir à l'accueil (sur l'hôte, cela arrête la session ; sur un autre poste, cela ferme ses écrans de sortie), plein écran, quitter.
- Paroles ne s'ouvre qu'une fois par poste : un second lancement ramène la fenêtre ouverte.
- Les postes se reconnaissent par des annonces sur le réseau local (port 41234) ; l'hôte reçoit les connexions sur le port 8080. Rien ne passe par Internet.
- OBS, vMix et le Stream Deck se règlent comme dans la section « Mode serveur local » ci-dessous, avec l'adresse de l'hôte.

## Lancer la page web (sans installation, secours)

1. Copiez le dossier `app` où vous voulez (clé USB, bureau). Aucune installation, aucun réseau.
2. Double-cliquez sur `app/Paroles-app.html`. Il s'ouvre dans le navigateur par défaut ; s'il ne s'agit pas de Chrome ou d'Edge : clic droit sur `Paroles-app.html`, « Ouvrir avec », « Google Chrome » ou « Microsoft Edge ». (Jusqu'à la version 0.4.4, ce fichier s'appelait `index.html` : un ancien raccourci vers lui ne fonctionne plus.)
3. Mettez la fenêtre en plein écran avec F11 si vous le souhaitez.

## Ouvrir les écrans de sortie

1. Cliquez sur « Ouvrir un écran de sortie » (ou F2) : l'écran 1 s'ouvre dans une fenêtre. Cliquez une seconde fois pour l'écran 2.
2. Glissez chaque fenêtre sur l'écran voulu (prompteur du candidat, entrée de la régie vidéo).
3. Double-cliquez dans la fenêtre : elle passe en plein écran, sans curseur ni texte. Un second double-clic (ou Échap) en sort.
4. Les voyants du bandeau indiquent l'état de chaque écran : gris = fermé, orange = ouvert en fenêtre, vert = ouvert en plein écran. **Un clic sur un voyant** ouvre cet écran s'il est fermé, ou le ferme (après confirmation) s'il est ouvert.

Par défaut, l'écran 1 est le **prompteur** (fond noir, gros caractères, la ligne à chanter au milieu et la suivante en dessous) et l'écran 2 l'**incrustation** (bandeau en bas de l'image sur fond noir, avec la ligne à chanter seule, centrée dans le bandeau ; le bandeau a son propre fond opaque, donc les mots verts ne sont jamais découpés par une incrustation sur fond vert). Le **fond de l'incrustation** se choisit sous les aperçus : noir, vert, bleu (le bandeau passe alors en gris anthracite) ou magenta, couleur de découpe prévue pour une capture de la fenêtre par OBS ou vMix, qui la détourent et sortent fill et key par une carte DeckLink. Le texte d'aide de la fenêtre de sortie disparaît seul après 4 secondes sans mouvement de la souris. Le mode de chaque écran, le nombre de lignes, la taille du texte et les couleurs se règlent dans « Préférences ».

- **Noir** (ou F1) vide tous les écrans de sortie : le prompteur passe au noir, l'incrustation ne garde que son fond. Un second appui réaffiche.
- Les aperçus en bas de la zone centrale montrent en temps réel ce qu'affiche chaque écran.
- Un écran de sortie fermé ou rechargé (F5) retrouve tout seul l'affichage en cours ; il faut seulement refaire le double-clic pour le plein écran.
- Si l'écran de sortie a le focus (après le double-clic), ses touches agissent quand même sur l'écran opérateur : Espace fait passer à la ligne suivante.
- Si le navigateur bloque l'ouverture de la fenêtre, autorisez les fenêtres pop-up pour cette page (icône à droite de la barre d'adresse).

## Préparer les chansons

- **Importer** : « Importer un dossier » charge d'un coup tous les fichiers `.txt` d'un dossier (toutes les chansons de l'émission) ; « Importer .txt » charge un ou plusieurs fichiers ; on peut aussi glisser-déposer des fichiers `.txt`, **ou le dossier entier**, n'importe où sur la fenêtre (dans un dossier, seuls les `.txt` sont pris, sous-dossiers compris). Si le navigateur ne peut pas lire ce qui est déposé, un message le dit : utilisez alors « Importer un dossier ». Deux exemples sont fournis dans `app/exemples`.
- **Chanson sans mots à trouver** : un `.txt` sans crochets est importé quand même, pour marquer les mots à trouver dans Paroles (« Modifier »). Le compte rendu d'import le signale, et la conduite le repère par une pastille orange **« sans trou »**. Elle se déroule normalement mais n'ouvre aucune saisie tant que les mots ne sont pas marqués.
- **Nouvelle chanson** : remplir le formulaire (titre, artiste, **année**, facultative, montrée au choix du thème, thème), taper ou coller les paroles (une ligne de texte = une ligne à l'écran), sélectionner à la souris les mots à trouver puis cliquer sur « Marquer comme mots à trouver ». Les mots marqués apparaissent entre crochets et surlignés. « Démarquer » retire le marquage des mots sélectionnés.
- **Fausse proposition** (une seule depuis la 0.9.1) : l'éditeur indique le nombre de mots attendu et refuse un nombre différent.
- **Aperçu** : montre la chanson avec les `_` à la place des mots à trouver.
- **Exporter la chanson** : enregistre le `.txt` de la chanson sélectionnée (Chrome et Edge ouvrent une fenêtre « Enregistrer sous »).
- **Conduite** : les chansons sont classées automatiquement par **thème** (le `# theme:` du fichier), thèmes par ordre alphabétique, chansons sans thème à la fin. Le menu « Thème » filtre l'affichage. Un clic sélectionne une chanson ; « Modifier », « Supprimer » agissent sur elle ; « Monter » et « Descendre » changent son ordre à l'intérieur de son thème.
- **Sélection de plusieurs chansons** : comme dans l'Explorateur Windows, un clic sélectionne une chanson, **Maj+clic** ajoute toutes les chansons entre la dernière cliquée et celle-ci, **Ctrl+clic** ajoute ou retire une chanson. « Supprimer (n) » les retire toutes (après confirmation) ; « Exporter les n chansons » écrit un `.txt` par chanson dans le dossier que vous choisissez (un fichier déjà présent n'est remplacé qu'après confirmation). « Modifier », « Charger », « Monter » et « Descendre » ne marchent que sur une seule chanson.
- **En jeu : candidat et points** : en haut de la conduite, choisissez d'abord le candidat et les points (10 à 50 ou Finale ; 10 points au départ), puis chargez la chanson à jouer. Pour « Finale », tapez la valeur dans la case **« Valeur »** qui apparaît (« La même chanson » n'existe plus depuis la 0.9.0 : la finale la remplace). Quand le résultat est révélé, la chanson garde ce candidat et ces points (affichés dans la conduite).

## Scores

- **Comptage, tout ou rien** : une bonne réponse rapporte au candidat les points en jeu, une mauvaise réponse (même partielle) 0. Le total de chaque candidat pour toute l'émission s'affiche dans le bloc **« Scores »**, sous « En jeu ». « Annuler la dernière action » après le résultat retire les points ; une chanson rejouée ne compte qu'une fois, avec son dernier résultat.
- **Scores et noms à l'antenne** (0.8.2) : « Afficher les scores » (ou S) et « Afficher les noms » (ou N), sous les scores de la conduite, montrent chacun de leur côté les cadres des scores et les cartouches des noms des candidats sur l'écran d'incrustation, par-dessus le reste, sans cacher les paroles. Un second appui les retire ; ils restent à l'antenne tant que vous ne les retirez pas. Sur le prompteur, les scores (un candidat par ligne, avec ses points) ne remplacent qu'un écran vide ou le titre, jamais les paroles du candidat. Pendant ce temps, l'écran opérateur affiche « Scores à l'antenne », « Noms à l'antenne ». Leur aspect et leur place se règlent dans Préférences, onglet « Habillage ».
- **« Candidats et scores… »** : noms et nombre de candidats (1 à 4), score de chacun, **ajustement** à la main (par exemple `-5` ou `10`), jokers restants, **« Réinitialiser les jokers »** (scores gardés) et **« Remettre les scores à zéro »** (après la générale, par exemple : avec confirmation, tous les résultats sont effacés, les chansons redeviennent « à venir » et les jokers sont rendus).
- Recharger une chanson déjà jouée ne change pas son résultat tant qu'elle n'a pas recommencé.
- **4 candidats, 2 par manche** (0.9.0, conducteur de la production) : manche 1 avec les candidats 1 et 2, manche 2 avec les candidats 3 et 4. À l'écran, seuls les scores et les noms des **2 candidats de la manche** apparaissent (à gauche, puis à droite) ; ils choisissent les thèmes à tour de rôle. « Manche 1 », « Manche 2 » et « Commencer la finale » les règlent tout seuls ; avec plus de 2 candidats, la case **« À l'écran »** du bloc « Scores » les montre et permet de les changer à la main (leurs noms sont soulignés dans les scores).

## Finale (0.9.0)

Comme dans le conducteur : une **chanson imposée** ; les 2 finalistes sont les gagnants des 2 manches ; celui qui a le plus de points commence (égalité : tirage au sort) ; le second ne chante que si le premier n'a pas assez de points pour gagner. En attendant la règle exacte de la production, **c'est vous qui décidez** si le second chante. Bloc **« Finale »** de la conduite, sous « Choix du thème » :

1. **« Préparer la finale… »** : la chanson imposée (Paroles propose la première du thème « Finale »), les 2 finalistes dans l'ordre de passage (proposés d'après les scores ; « Inverser l'ordre » après un tirage au sort), la **valeur de la finale** (points d'une bonne réponse) et la case **« Garder les points des manches »** (décochée : à l'écran, seulement les points de la finale ; les totaux de la conduite restent complets). La valeur et cette case attendent la réponse de la production : réglez-les ici, sans nouvelle version. La finale est gardée dans le fichier d'émission.
2. **« Commencer la finale »** (Stream Deck `finale`) : la chanson imposée est chargée, le 1er finaliste est « En jeu » avec « Finale » à la valeur choisie, et les finalistes passent à l'écran. Déroulez ensuite la chanson comme d'habitude.
3. Après le résultat du 1er : **« Faire chanter le 2e finaliste »** (Stream Deck `finaleSecond`) : le résultat du 1er est gardé (points et jokers consommés), la même chanson repart du début, sans sa proposition, pour le 2e finaliste. Ou directement :
4. **« Terminer la finale »** (Stream Deck `finaleFin`) : les résultats sont notés au journal.

Une ligne sous les boutons résume la finale (chanson, finalistes, valeur, étape, résultats). « Recommencer la finale » demande confirmation et efface ses résultats.

## Choix du thème et de la chanson (manche à 4 thèmes, 0.8.5)

Comme dans le conducteur de la production : à chaque manche, 2 candidats choisissent **à tour de rôle** parmi **4 thèmes**, chacun avec ses points (20, 30, 40, 50), puis leur chanson parmi 2, à l'écran. Un thème joué ne peut plus être choisi. Bloc **« Choix du thème »** de la conduite, sous les scores :

1. **« Préparer… »** : pour chacun des 4 thèmes, choisissez le thème, ses **points** et ses 2 chansons, dans l'ordre de l'écran, puis le candidat qui **choisit en premier** (tirage au sort). Paroles propose les 4 premiers thèmes de la conduite qui ont au moins 2 chansons, à 20, 30, 40 et 50 points. Les erreurs s'affichent tout de suite (thème choisi deux fois, chanson en double) ; « Préparer » reste grisé tant qu'il y en a. Un avertissement, qui ne bloque pas, signale une chanson dont le nombre de mots à trouver ne correspond pas aux points (table de la production : 20 points = 3 mots, 30 = 5, 40 = 6, 50 = 8). Rien ne passe encore à l'écran. Pour la manche suivante, préparez à nouveau : les 4 thèmes repartent en jeu.
2. **« Envoyer à l'écran »** (T) : les 4 thèmes apparaissent un par un sur l'incrustation, et en texte sur le prompteur ; les thèmes déjà joués sont **grisés**. Un second appui (« Retirer de l'écran ») les retire, à tout moment.
3. **Bouton du thème** désigné par le candidat (1, 2, 3 ou 4) : il passe en surbrillance, les autres deviennent légèrement transparents. On peut changer d'avis. Un thème joué ne peut pas être désigné.
4. **« Valider le thème »** (V) quand le candidat confirme : le thème clignote, monte en haut, les autres disparaissent et les 2 chansons arrivent dessous (titre ; artiste et année en plus petit).
5. **Bouton de la chanson** choisie (1 ou 2) : elle passe en surbrillance à l'écran et elle est **chargée dans le jeu** ; « En jeu » prend **les points du thème et le candidat dont c'est le tour** (vous pouvez les changer à la main). « Afficher le titre » ou « Commencer » retire le choix de l'écran et **marque le thème comme joué**.

Le panneau indique à qui c'est le tour (« Au tour de … de choisir un thème »), puis « Manche terminée » quand les 4 thèmes sont joués. « Remettre en jeu », à côté d'un thème joué, ou un **clic droit** sur ce thème le remet en jeu (erreur, ou prise à refaire ; pendant un choix en cours, revenir d'abord à l'étape des thèmes). « Étape précédente » revient d'une étape (sans touche par défaut : à mettre sur le Stream Deck ou sur une touche de votre choix). Le choix est repris après un rechargement accidentel. L'aspect et la place des cartouches se règlent dans Préférences, onglet « Habillage », éléments « Thèmes » et « Chansons ».

**Manches préparées à l'avance (0.8.7).** Avant le tournage, préparez les 2 manches du conducteur : dans « Préparer… », choisissez « Manche 1 » (ou « Manche 2 ») en haut de la fenêtre. Paroles la remplit avec les chansons dont la case « Manche » (ligne `# manche:` du `.txt`) porte ce numéro, thèmes rangés par points (case « Points », ligne `# points:`). Vérifiez, corrigez si besoin, puis « Enregistrer la manche » : elle est gardée dans le fichier d'émission (pensez à « Enregistrer l'émission »). Le jour du tournage, un clic sur **« Manche 1 »** ou **« Manche 2 »** (bloc « Choix du thème », commandes Stream Deck `manche1` et `manche2`) la prépare, rien n'apparaît à l'écran avant « Envoyer à l'écran ». Si une chanson de la manche a été supprimée, la fenêtre « Préparer… » s'ouvre avec l'erreur.

**Encart points et mots manquants** (demandé par la production) : « Afficher l'encart » (ou P), sous les scores, montre sur l'incrustation les points en jeu et, dessous, le nombre de mots à trouver de la chanson chargée (par exemple « 30 points / 5 mots manquants »). Un second appui le retire. Son aspect et sa place se règlent dans l'onglet « Habillage », élément « Encart points et mots ».

## Dérouler une chanson

1. Sélectionnez la chanson et cliquez sur « Charger » (ou double-cliquez dessus). Étape : « Chanson chargée ».
2. « Afficher le titre » (facultatif, apparaît en fondu), puis « Commencer » :
   - si le titre était affiché, il disparaît en fondu et l'écran reste sans paroles pendant l'intro ; « Afficher la première ligne » (ou Espace) lance la ligne 1 ;
   - sinon, la ligne 1 s'affiche directement.
   La ligne à l'antenne est surlignée en jaune, la suivante repérée en pointillés. Sur le prompteur, les lignes défilent du bas vers le haut : la ligne à chanter au milieu, la suivante en dessous, plus petite et plus foncée.
3. « Ligne suivante » / « Ligne précédente » en suivant le chant. Chaque passage à trou est encadré en violet (« Passage à trou 1 sur 2 »… s'il y en a plusieurs), les mots à trouver restent lisibles pour l'opérateur.
4. Le défilement est libre jusqu'à la fin de la chanson, y compris après le passage à trou (ses mots restent masqués par des `_`). « Saisir la proposition » (ou Entrée), au passage à trou ou plus tard, ouvre une case par mot à trouver, et toutes les lignes du trou s'affichent ensemble sur les écrans de sortie (dans l'incrustation, le bandeau s'agrandit le temps du jeu). Avec plusieurs passages, toutes les cases de tous les passages s'ouvrent ensemble, et les écrans ne montrent que les lignes qui ont des mots cachés : c'est une seule proposition, révélée en une fois, tout ou rien.
   - Tapez un mot par case : Espace ou Tab passe à la case suivante, Maj+Tab revient à la précédente. **La frappe ne s'affiche pas sur les écrans** : **Entrée valide** la proposition, qui apparaît alors en jaune. Le candidat peut changer d'avis : corrigez, puis Entrée à nouveau. Une case modifiée mais pas encore validée a une bordure orange.
   - « Bloquer » (Ctrl+Entrée ; Entrée seule ne bloque jamais) : les cases sont retenues telles qu'elles sont et la proposition passe en bleu. Les cases vides sont permises (elles compteront fausses). À côté de chaque case, la suggestion « Juste » ou « Faux » : un clic la bascule (faute de frappe, mot mal orthographié mais bien chanté). « Débloquer » (avec confirmation) est réservé aux erreurs.
   - « Révéler le résultat » (R) : d'un coup, les mots justes passent en vert, les faux en rouge (case vide : `_` rouges). Aucun « Bonne réponse » / « Mauvaise réponse » ne s'affiche : les couleurs suffisent. Le résultat est inscrit dans la conduite, pour l'opérateur (« jouée · bonne réponse »).
   - « Afficher la correction » (Maj+R) : les mots faux sont remplacés par le bon mot, en vert. Rien n'est automatique : c'est vous qui déclenchez la correction. Les mots ne bougent pas : dès la révélation, chaque mot faux garde la place du plus long des deux (mot proposé ou bon mot).
   - Ensuite : « Ligne suivante » affiche la suite de la chanson s'il y en a, « Chanson suivante » charge la chanson suivante de la conduite, « Rejouer la chanson » la remet au début (voir « Jokers »).
5. « Annuler la dernière action » revient en arrière à tout moment. Pendant la saisie, annuler une validation remet les écrans à la proposition d'avant sans effacer les cases : les mots tapés restent, bordés d'orange (non validés).
6. « Arrêter la chanson » ferme la chanson en cours et vide les écrans (confirmation si elle a commencé).

Changer de chanson pendant qu'une chanson est en cours demande une confirmation.

## Jokers

Chaque candidat a, pour toute l'émission, 1 joker « 2 mots » et 1 joker « 2 propositions » (réglable au lot 6). Le bloc **« Jokers de … »**, à droite, montre ce qui reste au candidat en jeu. Les boutons des jokers apparaissent à l'étape « Saisie de la proposition », avec le nombre restant ; ils sont grisés quand il ne reste rien, quand le joker a déjà servi sur la chanson, ou quand il est indisponible (l'info-bulle dit pourquoi). Les deux jokers peuvent servir sur la même chanson.

- **Joker « 2 mots »** : une fenêtre propose les 2 premiers mots encore vides, déjà cochés ; cliquez sur d'autres mots si besoin (il n'y en a jamais plus de 2 : cocher un 3e mot décoche le plus ancien), puis « Révéler ces 2 mots ». Ils s'affichent en vert sur les écrans, leurs cases sont verrouillées, et ils comptent toujours justes. Indisponible si le passage à trou compte 2 mots ou moins.
- **Joker « 2 propositions »** (appelé « 3 propositions » jusqu'à la 0.9.0 ; la production veut la vraie phrase et une seule fausse) : les écrans montrent 2 versions A et B (la bonne et la fausse proposition du fichier, dans un ordre tiré au hasard). Sous « Proposition du candidat », un bouton par version (la bonne est repérée « bonne », pour vous seulement) : cliquez sur celle que choisit le candidat. Les cases se remplissent (en jaune) et les versions disparaissent ; vous pouvez encore corriger avant de bloquer. Indisponible si la chanson n'a pas sa fausse proposition (`faux1`) avec le bon nombre de mots.
- **Erreur de clic** : « Annuler la dernière action » rend le joker (la frappe des autres cases reste).
- **« Rejouer la chanson »** (après le résultat) : la chanson repart au début, sans proposition, et son résultat s'efface. Si elle a utilisé des jokers, choisissez **« Rendre les jokers »** (le candidat les récupère) ou **« Garder les jokers consommés »**.

## Préférences

Bouton **« Préférences »** du bandeau, cinq onglets. Les changements s'appliquent quand vous cliquez sur « Enregistrer » ; « Annuler » (ou Échap) les abandonne. Les préférences sont gardées sur ce PC, même pour une nouvelle émission, et voyagent dans le fichier d'émission.

- **Émission** : nom de l'émission (bandeau ; il est propre à l'émission et enregistré avec elle : chaque nouvelle émission s'appelle « Émission JJ/MM », jour et mois du PC) ; éléments affichés : nom de l'émission, artiste, thème et nom du candidat sur l'écran titre, ligne suivante atténuée, aide-mémoire des raccourcis, aperçus des écrans de sortie.
- **Écrans de sortie** : mode de chaque écran (prompteur ou incrustation), nombre de lignes, taille du texte (automatique, ou fixe de 50 à 150 %), fond de l'incrustation et du bandeau, couleurs du jeu (proposé, bloqué, juste, faux), durées du fondu du titre et du défilement.
- **Habillage** (écran d'incrustation seulement, le prompteur ne change pas) : six éléments, chacun fait de couches (le cadre, le contour, puis le texte) : le **bandeau des paroles**, les **scores** (un cadre par candidat), les **noms des candidats** (un cartouche par candidat), les **thèmes** et les **chansons** du choix du thème (0.8.4), l'**encart** des points et des mots manquants (0.8.5). Paroles s'adapte ainsi à la charte de l'équipe des visuels : si les cartons changent, il suffit de déplacer les éléments.
  - **Aperçu, à gauche** : l'incrustation avec le bandeau, les scores et les noms. Cliquez un élément pour le choisir, faites-le glisser ; dans l'aperçu, les flèches du clavier le déplacent de 1 px (avec Maj, d'un pas de grille). Sa position s'affiche dessous.
  - **Grille** : case « Grille », pas de 10 à 120 px (les axes du milieu sont en jaune), « Aimanter à la grille » pour le glisser.
  - **Carton de référence** : l'image d'un carton des étudiants, montrée sous l'aperçu (opacité réglable) pour caler les éléments dessus ; elle n'est jamais diffusée.
  - **Essai en direct** : la case montre les réglages en cours sur les écrans de sortie, scores, noms et grille visibles, avant « Enregistrer ». À utiliser hors antenne ; l'essai s'arrête à la fermeture de la fenêtre.
  - **À droite, l'élément choisi** (boutons « Bandeau des paroles », « Scores », « Noms des candidats », « Thèmes », « Chansons », « Encart points et mots » ; pour les thèmes et les chansons, l'aperçu montre un exemple de choix, pour l'encart un exemple de points et de mots) :
    - **Style** : « Aucun » (texte seul), « Couleur de fond et contour », ou « Image avec transparence » : « Choisir une image… » (PNG avec transparence, ou WebP, JPEG ; sans texte ; 1,5 Mo et 1920 × 1080 px au plus), « Cadre d'essai » (cartouche violet livré avec Paroles, pour essayer), « Retirer l'image ». Pas de vidéo : c'est un choix, pour garder la fluidité sur un PC modeste.
    - **Ajustement de l'image** : « Étirer » (remplit le cadre), « Ajuster » (garde les proportions), « Bords préservés » (les coins restent intacts quand le cadre s'étire ; indiquez la taille des coins de l'image, en pixels).
    - **Contour** : aucun (il est déjà dans l'image), filet (couleur, épaisseur), halo (couleur, taille), ou les deux ; arrondi des coins. Un halo n'est propre qu'en source transparente (OBS, vMix, fill et key) : avec un fond vert ou magenta détouré, préférez le filet.
    - **Texte** : police, gras, italique ; couleur et taille (scores et noms ; un texte trop long est réduit), marge à gauche et à droite.
    - **Police** (0.8.3), comme dans Word :
      - « Atkinson Hyperlegible (police de Paroles) », par défaut, la plus lisible ;
      - une **police importée** : « Importer une police… », fichier TTF, OTF, WOFF ou WOFF2, 2 Mo au plus, 8 polices au plus. Elle est gardée sur ce PC, dans le fichier d'émission, et envoyée aux écrans de sortie : elle s'affiche sur tous les postes. Elle apparaît ensuite dans la liste « Police » de tous les éléments. Un fichier par graisse : avec un fichier « Bold », décochez « Gras ». Vérifiez que la licence de la police permet cet usage ;
      - une **police installée sur ce PC** : « Police installée sur ce PC… », puis tapez son nom (ex. Arial Black ; « Lister les polices de ce PC » propose celles du PC quand le navigateur le permet). L'onglet dit si elle est trouvée. Elle ne s'affiche que sur les PC où elle est installée : sinon, le texte reprend la police de Paroles. Pour un autre poste, préférez une police importée ;
      - « Même police pour tous les éléments » copie la police, le gras et l'italique de l'élément choisi ; « Retirer cette police » enlève une police importée (les éléments qui l'utilisaient reprennent la police de Paroles).
    - **Position**, en pixels de l'image 1920 × 1080 : X (bord gauche), Y (bord haut ; pour le bandeau, le haut du bandeau pour 1 ligne, il grandit vers le haut pendant le jeu), largeur, hauteur. Pour les scores et les noms, « Déplacer » : « Candidat 1 », « Candidat 2 » ou « Les deux » (ils gardent leur écart) ; les flèches à l'écran déplacent de 1 px (Maj+clic : un pas de grille). Les deux cadres de score ont le même aspect et la même taille, de même pour les deux noms. Pour les thèmes : « Thème 1 », « Thème 2 », « Thème 3 », « Thème choisi » (la place où monte le thème validé) ou « Tous » ; pour les chansons : « Chanson 1 », « Chanson 2 » ou « Les deux ».
  - Les images et les polices importées sont gardées sur ce PC et dans le fichier d'émission : une émission ouverte sur un autre poste retrouve son habillage.
- **Jeu** : nombre de jokers « 2 mots » et « 2 propositions » par candidat (0 à 5), choix proposé à « Rejouer la chanson », accents tolérants ou stricts, « Réinitialiser les jokers ».
- **Raccourcis** : voir ci-dessous.

« Valeurs par défaut (hors raccourcis) » remet tout à sa valeur de départ, sauf les touches.

## Sauvegarde, fichier d'émission et journal

- **Sauvegarde automatique** : à chaque action, l'émission et la chanson en cours (étape, cases tapées, historique de « Annuler ») sont gardées dans le navigateur. Après un rechargement (F5) ou un plantage, Paroles demande **« Reprendre là où on en était ? »** : « Reprendre » retrouve tout (pendant la saisie, le curseur revient dans la case où vous tapiez), « Nouvelle émission » repart à vide. Les écrans de sortie retrouvent seuls l'affichage.
- **« Nouvelle émission »** (bandeau) : repart d'une conduite vide, avec des candidats, des scores et des jokers remis à zéro, sous le nom « Émission JJ/MM » ; les préférences et le journal sont gardés. Si l'émission en cours n'a pas été enregistrée, Paroles propose « Enregistrer d'abord ».
- **« Enregistrer l'émission »** : crée un fichier `.json` (chansons, conduite, candidats, scores, jokers restants, préférences), nommé « nom de l'émission AAAA-MM-JJ.json ». Quand l'émission a changé depuis le dernier enregistrement, le bouton porte un **point orange**. Enregistrez avant de changer de PC ou de vider le navigateur : la sauvegarde automatique ne vaut que pour ce navigateur, sur ce PC.
- **« Ouvrir une émission »** : recharge un fichier `.json` (avec confirmation si une émission est déjà là).
- **« Journal »** : les moments clés horodatés à l'heure du PC (chanson lancée, passage à trou, jokers, proposition bloquée, résultat, correction, « Noir »…). « Exporter le journal (.csv) » donne un fichier lisible dans Excel (colonnes Date, Heure au format HH:MM:SS.mmm, Chanson, Candidat, Événement, Détail). Conseil de tournage : calez le timecode des caméras sur l'heure du PC, le journal donne alors directement les points d'entrée au montage. « Vider le journal » l'efface (après confirmation).

## Raccourcis clavier

Chaque raccourci a son bouton à l'écran. Les touches actives sont rappelées en bas à droite de l'écran opérateur. Elles se modifient dans « Préférences », onglet « Raccourcis » : « Changer » ou « Ajouter » sur une action, puis appuyez sur la touche voulue ; × retire une touche ; une touche déjà utilisée est signalée (« Remplacer » ou « Annuler ») ; « Rétablir les touches par défaut » est en haut de l'onglet. Les boutons du bandeau ne portent pas de touche : regardez l'aide-mémoire. **Stream Deck** : attribuez aux actions les touches F13 à F24 (elles n'existent pas sur les claviers, qui s'arrêtent à F12 : seul le Stream Deck sait les envoyer, donc aucun conflit possible), puis réglez sur le Stream Deck une action « Raccourci » avec ces touches ; au clavier, choisissez d'autres touches ; la fenêtre de Paroles doit être au premier plan. En session partagée, Companion pilote Paroles même quand sa fenêtre n'est pas au premier plan (section « Mode serveur local »). Touches par défaut :

| Action | Touche |
|:---|:---|
| Ligne suivante | Espace ou flèche droite |
| Ligne précédente | Flèche gauche |
| Commencer, puis première ligne après l'intro, puis « Saisir la proposition » au passage à trou | Entrée |
| Case suivante / précédente pendant la saisie | Espace ou Tab / Maj+Tab |
| Valider la proposition (l'afficher en jaune) | Entrée, dans une case |
| Bloquer la proposition | Ctrl+Entrée |
| Révéler le résultat / afficher la correction | R / Maj+R |
| Chanson précédente / suivante (hors chanson en cours) | Flèche haut / bas |
| Annuler la dernière action | Ctrl+Z |
| Noir (second appui : réaffiche) | F1 |
| Afficher les scores à l'antenne (second appui : les retire) | S |
| Afficher les noms des candidats à l'antenne (second appui : les retire) | N |
| Afficher l'encart points et mots manquants (second appui : le retire) | P |
| Choix du thème : envoyer à l'écran (second appui : retirer) | T |
| Choix du thème : thème 1 à 4, puis (thème validé) chanson 1, 2 | 1, 2, 3, 4 (rangée du haut, avec ou sans Maj, ou pavé numérique) |
| Choix du thème : valider le thème | V |
| Choix du thème : étape précédente | aucune (Stream Deck ou touche à choisir) |
| Choix du thème : préparer la manche 1 / la manche 2 | aucune (Stream Deck ou touche à choisir) |
| Finale : commencer, faire chanter le 2e finaliste, terminer | aucune (Stream Deck ou touche à choisir) |
| Ouvrir un écran de sortie | F2 |

Les raccourcis ne fonctionnent pas quand on tape dans un champ (l'éditeur par exemple). Une touche maintenue enfoncée ne répète pas l'action. Dans les cases de la proposition, les touches restent fixes (Entrée, Ctrl+Entrée, Espace, Tab).

## Mode serveur local (plusieurs postes, OBS, vMix, Stream Deck)

Sans serveur, Paroles fonctionne sur un seul PC (double-clic sur `app/Paroles-app.html`). Le mode serveur relie plusieurs postes du réseau de la régie : un seul écran opérateur pilote, les autres postes affichent les écrans de sortie, OBS ou vMix reçoivent l'incrustation sur fond transparent, et un Stream Deck pilote Paroles même quand sa fenêtre n'est pas au premier plan. Rien ne passe par Internet.

**Démarrer**

Avec l'application installée, « Créer une session partagée » fait tout cela (section précédente). Sans installation, le lanceur sert de secours :

1. Sur le PC hôte, double-cliquez sur `Lancer-Paroles-serveur.cmd` (dans le dossier Paroles). Il faut Node.js : un `node.exe` posé à côté de ce fichier, ou Node.js installé sur le PC.
2. Une fenêtre noire s'ouvre et affiche les liens ; **gardez-la ouverte** pendant toute l'émission (la fermer arrête le serveur). L'écran opérateur s'ouvre dans le navigateur (`http://localhost:8080/Paroles-app.html`) ; le bandeau affiche « Mode serveur » (un clic ouvre la page de tous les liens).
3. Au premier lancement, Windows demande d'autoriser le programme sur le réseau : acceptez pour les **réseaux privés**. Le réseau de la régie doit être déclaré « Privé » dans Windows (Paramètres, Réseau et Internet), sinon les autres postes ne verront pas le serveur.

**Écrans de sortie sur d'autres postes**

- Ouvrez dans Chrome ou Edge le lien affiché, par exemple `http://172.23.0.12:8080/sortie.html?ecran=1` (prompteur) ou `…?ecran=2` (incrustation), puis double-cliquez pour le plein écran. L'écran affiche aussitôt l'état en cours ; ses touches agissent sur l'écran opérateur.

**OBS ou vMix (incrustation avec découpe)**

- Ajoutez une source **navigateur** (OBS : « Navigateur » ; vMix : « Web Browser ») avec l'adresse `http://…:8080/sortie.html?ecran=2&fond=transparent`, en 1920 × 1080. Le fond est vraiment transparent : pas de couleur de découpe, le bandeau garde son fond. Il reste à sortir découpe et remplissage (key et fill) par la carte DeckLink (vMix : sortie externe, « Alpha Channel » sur « Straight » ; ports SDI 1 et 2 regroupés dans Blackmagic Desktop Video Setup), au format du mélangeur.

**Stream Deck (Bitfocus Companion)**

- Dans Companion, module « Generic HTTP », une requête **GET** par bouton : `http://…:8080/action/ligneSuivante`, `…/action/reveler`, etc. Actions : ligneSuivante, lignePrecedente, etapeSuivante, bloquer, reveler, corriger, chansonPrecedente, chansonSuivante, annuler, noir, scores, noms, encart (points et mots manquants) ; choix du thème : choixTheme (envoyer ou retirer), choix1, choix2, choix3, choix4 (thème, puis chanson), validerTheme, retourChoix (étape précédente), manche1 et manche2 (manches préparées à l'avance) ; finale : finale (commencer), finaleSecond (2e finaliste), finaleFin (terminer). La liste complète des adresses est sur la page `http://localhost:8080/aide-serveur`.
- Une commande n'agit pas pendant qu'une fenêtre de Paroles est ouverte (confirmation, éditeur, préférences), comme une touche du clavier.

**Un seul pilote**

- Un second écran opérateur ouvert en même temps (autre onglet, autre poste) est recouvert d'un message : il ne peut pas piloter. « Prendre la main » (avec confirmation) ne sert que si l'écran qui pilote est fermé ou son PC en panne. Le pilote qui recharge sa page (F5) garde la main.

**À savoir**

- Les préférences et la sauvegarde automatique dépendent du lien ouvert : sur le PC hôte, ouvrez toujours le même lien (`http://localhost:8080/Paroles-app.html`). Pour passer une émission du mode autonome au mode serveur : « Enregistrer l'émission », puis « Ouvrir une émission » (le fichier contient aussi les préférences).

## Format des fichiers `.txt`

Un fichier par chanson, en UTF-8, modifiable dans le Bloc-notes (un fichier enregistré en ANSI par un ancien Bloc-notes, ou en Mac Roman par un ancien Mac, est converti automatiquement, avec un avertissement) :

```
# titre: Le café du port
# artiste: Les Marées Basses
# annee: 1987
# theme: Chansons de bord de mer
# note: remarque libre
# faux1: tous les matins d'hiver que le premier bateau
# manche: 1
# points: 40

Sur le quai, les mouettes se disputent le matin
Moi j'attends sur le banc [tous les soirs d'été]
[Que le dernier ferry] me ramène à toi
Mais le ferry s'en va, et je reste là
```

- Seul `titre` est obligatoire. `theme` classe la chanson dans la conduite. `annee` (facultative) s'affiche sous le titre au choix du thème. `manche` (1 ou 2) et `points` (10 à 50), facultatives, servent aux manches préparées à l'avance (0.8.7). Le candidat et les points en jeu se choisissent au moment de jouer. Les anciennes lignes `candidat`, `categorie` et `mode` sont ignorées.
- Les mots à trouver sont entre crochets. Une chanson peut avoir plusieurs passages à trou, séparés par des lignes en clair : tous les mots cachés forment une seule proposition. Un crochet se ferme sur la même ligne et entoure des mots entiers.
- `faux1` (la fausse proposition du joker « 2 propositions ») doit avoir exactement le même nombre de mots que l'ensemble des mots à trouver (tous passages compris). Une apostrophe ou un trait d'union ne coupe pas le mot : « j'vous », « qu'à », « Qu'est-ce » comptent pour 1 mot. La ligne `faux2` des anciens fichiers est ignorée depuis la 0.9.1.
- Le détail complet est dans la section 4.2 du cahier des charges.

## Contenu du dossier

| Dossier ou fichier | Rôle |
|:---|:---|
| `app/` | L'application, à copier sur la clé USB |
| `app/Paroles-app.html` | Écran opérateur (le fichier à lancer) |
| `app/sortie.html` | Écran de sortie (ouvert par l'écran opérateur ; en mode serveur, par son lien sur un autre poste ou dans OBS / vMix) |
| `app/exemples/` | 2 chansons d'exemple aux paroles inventées |
| `app/polices/` | Police Atkinson Hyperlegible et sa licence (SIL OFL 1.1) |
| `Lancer-Paroles-serveur.cmd` | Lance le mode serveur local (double-clic sur le PC hôte) |
| `serveur/` | Le serveur local (un script Node.js, sans dépendance) |
| `docs/pack/` | Fabrication des documents PDF du pack (captures d'écran, mode d'emploi, protocole de test, suggestions) |
| `tests/` | Tests automatiques |
| `CDC_Application_Paroles.md` | Cahier des charges |

## Lancer les tests

**Sans rien installer (Chrome ou Edge) :** ouvrez le dossier `tests` et double-cliquez sur `tests.html`. Le bandeau du haut doit être vert : « Tous les tests passent ».

**Avec Node.js** (développement, version 22 ou plus), dans un terminal ouvert à la racine du dossier :

```bash
npm test
```

Cette commande lance les tests des règles (et celui des chansons d'exemple, que `tests.html` ne peut pas faire). Les tests de l'interface, qui pilotent un vrai navigateur, demandent en plus Playwright :

```bash
npm run test:interface
```
