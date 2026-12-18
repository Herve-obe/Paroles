# Cahier des charges : application « Paroles »

Émission « N'oubliez pas les paroles », édition BTS Audiovisuel, Saint-Genès La Salle (Bordeaux)
Tournage pédagogique en condition du direct le samedi 16 janvier 2027, sans public ni diffusion.
Rédaction : Hervé Obejero, formateur. Date : 27 novembre 2026. Mise à jour du 27 novembre 2026 : décisions de l'étape 1 intégrées (voir section 16).

---

## 0. Consignes pour le développement (à lire en premier)

- Tu développes une application web **100 % locale et hors ligne**, livrée comme un dossier statique qui s'ouvre par double-clic sur `Paroles-app.html` (nom demandé par le formateur au lot 5, à la place de `index.html`) : pas d'installation, pas de CDN, aucun accès à Internet. Depuis le lot 7, une application à installer s'y ajoute (section 2.2) ; le dossier statique reste le secours.
- **Deux modes de fonctionnement** (décision du formateur du 30 novembre 2026, à la demande du formateur en technique vidéo) :
  - **mode autonome** : double-clic sur `Paroles-app.html`, un seul PC, sans serveur ni réseau (fonctionnement des lots 1 à 6, qui reste toujours possible) ;
  - **mode serveur local** (lot 7, section 2.1) : un petit programme lancé sur un PC de la régie sert l'application sur le réseau local, pour synchroniser plusieurs postes, alimenter OBS et recevoir les commandes d'un Stream Deck. Réseau local seulement : jamais d'accès à Internet.
- **Application à installer** (décision du formateur du 5 décembre 2026, lot 7, section 2.2) : un seul fichier d'installation, le même sur tous les postes, installe Paroles ; au lancement, chaque poste choisit de travailler seul, de créer une session partagée (il devient l'hôte) ou de rejoindre une session trouvée sur le réseau. Le dossier statique (page web ouverte par double-clic) reste livré et sert de secours.
- Stack conseillée : HTML, CSS et JavaScript (ou TypeScript compilé) sans framework lourd. Une étape de build est acceptée pendant le développement si le livrable final reste un dossier statique autonome.
- Code commenté en français, structuré en modules (paroles et éditeur, déroulé du jeu, comparaison, écran opérateur, écrans de sortie, sauvegarde).
- **Chaque action de l'opérateur a un bouton visible à l'écran.** Les raccourcis clavier sont un plus, jamais le seul moyen d'agir.
- Avance par lots (section 14) et fais valider chaque lot avant de passer au suivant. Chaque lot fait l'objet d'une pull request sur GitHub : le formateur la fusionne, télécharge la dernière version sur son PC, la teste, puis répond « lot validé ».
- Si une exigence te paraît ambiguë ou contradictoire, pose la question au lieu de deviner. Signale toute exigence que tu ne peux pas tenir avec les API du navigateur.
- Écris des tests automatisés pour les règles de la section 13.

---

## 1. Ce que fait l'application

Les étudiants recréent le jeu télévisé « N'oubliez pas les paroles ». Un candidat chante sur un orchestre ou sur un playback en lisant les paroles à l'écran. Sur un passage de la chanson, les mots disparaissent et sont remplacés par des `_` : la musique continue et le candidat doit chanter les mots exacts. Ensuite, il donne sa proposition au présentateur, peut demander un joker, la bloque, et la réponse est révélée.

Un opérateur pilote l'application depuis la régie. Elle remplit **six fonctions**, dans cet ordre :

| N° | Fonction | Ce que fait l'opérateur | Ce que voit le candidat |
|:---|:---|:---|:---|
| 1 | Préparer les paroles | Avant l'émission, tape les paroles dans l'application ou importe un `.txt`, et marque les mots à trouver | Rien |
| 2 | Faire défiler | Pendant la chanson, passe à la ligne suivante en suivant le chant | Les paroles ligne par ligne, puis des `_` à la place des mots à trouver |
| 3 | Saisir la proposition | Tape les mots que le candidat propose, et les corrige s'il change d'avis | Ses mots en **jaune** à la place des `_` |
| 4 | Donner un joker | Sur demande du candidat, déclenche un joker « 2 mots » ou « 2 propositions » | L'aide du joker |
| 5 | Bloquer | Quand le candidat dit « je bloque », verrouille la proposition | Sa proposition en **bleu** |
| 6 | Révéler | Révèle la réponse mot par mot | Chaque mot en **vert** (juste) ou **rouge** (faux), puis les mots faux remplacés par les bons (aucun statut à l'écran, section 9.3) |

**Hors périmètre :** aucune lecture audio, aucune synchronisation automatique (MIDI, timecode), aucun gain d'argent ou palier. Les **points** gagnés par chaque candidat sont en revanche comptés pour toute l'émission et affichables à l'antenne (section 10.1, retour d'essai 0.4.2).

---

## 2. Environnement

| Élément | Exigence |
|:---|:---|
| Poste d'exploitation | PC sous Windows 10 ou 11 |
| Navigateur | Google Chrome ou Microsoft Edge à jour ; Firefox en secours |
| Écrans | 1 écran opérateur + 1 ou 2 écrans de sortie (prompteur candidat, régie vidéo), en 1920 × 1080 ; l'écran opérateur reste utilisable dès 1366 × 768 (cas d'une mise à l'échelle Windows à 125 %) |
| Régie vidéo | Mélangeur Sony MVS-3000A |
| Réseau | Mode autonome : aucun ; l'application fonctionne câble débranché. Mode serveur local : réseau local de la régie (section 2.1) |
| Polices | Embarquées dans le dossier : Atkinson Hyperlegible (licence SIL OFL 1.1) ; depuis la 0.8.3, polices importées par l'opérateur pour l'incrustation (3.2.1) |

### 2.1 Mode serveur local (décision du 30 novembre 2026, lot 7)

Demande du formateur en technique vidéo, validée par le formateur : synchroniser plusieurs postes, utiliser Paroles dans OBS, piloter Paroles depuis un Stream Deck. Le canal qui relie aujourd'hui l'écran opérateur à ses écrans de sortie ne fonctionne qu'à l'intérieur d'un même navigateur, sur un même PC : ces trois besoins demandent un serveur sur le réseau local.

- **Programme serveur** : le serveur (dossier `serveur`, un seul script Node.js, sans aucune dépendance) se lance par double-clic sur `Lancer-Paroles-serveur.cmd`, dans le dossier Paroles, sur le PC qui héberge l'application. Il utilise un `node.exe` placé à côté de ce fichier, ou Node.js installé sur le PC. Le `Paroles-serveur.exe` en un seul fichier prévu au départ est abandonné : sa fabrication (copie de Node.js dans laquelle on injecte le script) a été refusée par les garde-fous de l'outil de développement ; le formateur a choisi à la place l'application à installer (section 2.2), qui contient ce serveur et n'a pas besoin de Node.js. Le lanceur `.cmd` reste le secours. Le PC hôte n'est pas encore choisi : le serveur affiche lui-même, au démarrage, son adresse sur le réseau et les liens à ouvrir sur les autres postes (par exemple `http://172.23.0.xxx:8080/`), et ouvre l'écran opérateur dans le navigateur. Le port est réglable (`--port`, 8080 par défaut ; s'il est pris, le suivant est utilisé). La page `/aide-serveur` regroupe tous les liens.
- **Rôle du serveur** : il sert le dossier de l'application sur le réseau local, relaie l'état de l'affichage de l'écran opérateur vers tous les écrans de sortie (sur ce PC ou sur un autre poste), et reçoit les commandes du Stream Deck. Il ne fait aucun appel à Internet.
- **Un seul pilote** : un seul écran opérateur pilote l'émission. Les autres postes n'ouvrent que des écrans de sortie (affichage seul), chacun avec son mode : par exemple, un poste envoie le prompteur, un autre l'incrustation, tous synchronisés. Un second écran opérateur ouvert en même temps ne peut pas piloter : il est recouvert d'un message qui donne l'adresse du poste qui pilote, ses touches n'agissent sur rien et il n'envoie rien aux écrans. « Prendre la main » (avec confirmation) le fait piloter, par exemple si le PC du pilote est en panne ; l'autre est alors prévenu de la même façon. Le pilote qui recharge sa page (F5) garde la main (10 secondes de délai).
- **Écrans de sortie sur un autre poste** : chacun ouvre son lien (`…/sortie.html?ecran=1` ou `ecran=2`) et reçoit aussitôt l'affichage en cours ; ses touches agissent sur l'écran opérateur qui pilote, et il apparaît sur les voyants du bandeau.
- **Repère « Mode serveur »** dans le bandeau de l'écran opérateur ; un clic ouvre la page des liens.
- **Mémoire du navigateur** : les préférences et la sauvegarde automatique dépendent de l'adresse ouverte. Sur le PC hôte, toujours ouvrir le même lien (`http://localhost:8080/…`) ; pour passer du mode autonome au mode serveur, enregistrer l'émission dans un fichier puis l'ouvrir (le fichier contient aussi les préférences).
- **OBS ou vMix** : chaque écran de sortie s'ouvre aussi comme **source navigateur d'OBS ou de vMix** (`…/sortie.html?ecran=2&fond=transparent`, 1920 × 1080), avec un **fond vraiment transparent** (pas de couleur de découpe ; le bandeau garde son fond opaque ; aucun texte d'aide). OBS sort alors la découpe et le remplissage (key et fill) vers la carte DeckLink (Outils, « Decklink Output », Keyer « External »), ou le signal par NDI. La capture de fenêtre avec le fond magenta reste possible en mode autonome. À vérifier en régie : le modèle de la carte DeckLink (toutes n'ont pas de sortie keyer) et la version d'OBS.
- **Stream Deck** : chaque action de Paroles a une adresse sur le serveur (`…/action/<nom>`, requête GET), déclenchée par **Bitfocus Companion** (module « Generic HTTP ») ou par l'action « Site web » du logiciel Elgato : la commande arrive même si la fenêtre de Paroles n'est pas au premier plan. Actions : ligneSuivante, lignePrecedente, etapeSuivante, bloquer, reveler, corriger, chansonPrecedente, chansonSuivante, annuler, noir, scores, noms, et depuis la 0.8.4 choixTheme, choix1, choix2, choix3, validerTheme, retourChoix (choix du thème, 3.2.2), depuis la 0.8.5 choix4 et encart, depuis la 0.8.7 manche1 et manche2, depuis la 0.9.0 finale, finaleSecond et finaleFin (finale, section 10) ; toute nouvelle action de l'écran opérateur reçoit sa commande (décision du formateur du 16 décembre 2026 : « on développe pour le Stream Deck ») (« Ouvrir un écran de sortie » est exclue : le navigateur exige un vrai clic). Une commande n'agit pas pendant qu'une fenêtre de l'écran opérateur est ouverte (dialogue, éditeur, préférences), comme un raccourci ; sans écran opérateur qui pilote, le serveur répond par une erreur explicite. Les raccourcis clavier restent utilisables (en mode autonome, avec la fenêtre au premier plan ; les touches F13 à F24, réglables au lot 6, évitent les conflits).
- **Réseau de la régie** (communiqué par le formateur) : tous les postes ont une adresse IP fixe en `172.23.0.xxx`, masque `255.255.255.0`, passerelle `172.23.0.254`, sur un même VLAN. Le pare-feu de Windows du PC hôte doit autoriser le programme ; le réseau doit être déclaré « privé » dans Windows pour que l'autorisation s'applique.
- **Sécurité** : le serveur n'est joignable que depuis le réseau local ; toute personne sur le VLAN peut ouvrir un écran de sortie ou déclencher une action. Le VLAN de la régie est réservé à l'émission.
- **Windows** : le programme n'est pas signé ; au premier lancement, SmartScreen affiche « Windows a protégé votre ordinateur » (« Informations complémentaires », puis « Exécuter quand même »).

### 2.2 Application à installer et sessions partagées (décision du 5 décembre 2026, lot 7)

Demande du formateur : « tout s'installe avec un seul et même fichier sur tous les postes ; ensuite, on décide le poste qui devient l'hôte ; les autres PC ouvrent aussi le logiciel et lancent la session partagée ; les postes d'un même réseau se reconnaissent entre eux ». Solution choisie par le formateur : application de bureau (Electron), page web gardée en secours.

- **Installation** : un seul fichier, `Paroles-Setup-X.Y.Z.exe`, le même sur tous les postes. Installation pour l'utilisateur Windows en cours (sans droits d'administrateur), raccourcis sur le bureau et dans le menu Démarrer, désinstallation par les Paramètres de Windows. Node.js n'est pas nécessaire. Le fichier n'est pas signé : SmartScreen l'annonce au premier lancement (2.1).
- **Accueil** : trois choix.
  - **Travailler seul** : l'application habituelle, sur ce PC (mode autonome), écrans de sortie en fenêtres comme dans la page web.
  - **Créer une session partagée** : ce PC devient l'hôte ; il lance le serveur local de la section 2.1 (port 8080, ou le suivant s'il est pris), annonce la session sur le réseau sous le nom du PC, et ouvre l'écran opérateur qui pilote. La barre de titre donne l'adresse de la session.
  - **Rejoindre une session** : les sessions annoncées sur le réseau apparaissent toutes seules (nom du PC hôte, adresse, version). Le poste choisit son rôle (écran de sortie 1 prompteur, écran de sortie 2 incrustation, ou écran opérateur de secours qui ne pilote pas), puis le moniteur ; l'écran de sortie s'ouvre en plein écran sur ce moniteur. Un même poste peut afficher les deux écrans de sortie. Si aucune session n'apparaît, l'adresse de l'hôte se tape à la main.
- **Reconnaissance des postes** : l'hôte annonce sa session chaque seconde par diffusion UDP sur le réseau local (port 41234) ; une session qui ne s'annonce plus disparaît de la liste après 4 secondes. Les annonces ne quittent pas le sous-réseau (172.23.0.xxx) ; rien ne passe par Internet.
- **Pare-feu** : au premier lancement, Windows demande d'autoriser Paroles ; cocher « Réseaux privés » sur chaque poste (l'hôte reçoit les connexions sur le port 8080, chaque poste reçoit les annonces sur le port 41234). Le réseau doit être déclaré « privé » dans Windows.
- **Une seule fois Paroles par poste** : un second lancement ramène la fenêtre déjà ouverte. Menu « Paroles » (touche Alt) : revenir à l'accueil (ce qui arrête la session ou ferme les écrans de sortie du poste), plein écran (F11), quitter.
- **OBS, vMix et Stream Deck** : inchangés (2.1) ; ils se relient à l'adresse de l'hôte, qu'il s'agisse de l'application installée ou du lanceur `.cmd`.
- **Secours** : la page web (double-clic sur `app/Paroles-app.html`) et le lanceur `Lancer-Paroles-serveur.cmd` restent livrés et fonctionnent sans installation.

---

## 3. Les écrans

### 3.1 Écran opérateur

Une seule fenêtre en 1920 × 1080, en trois zones :

- **À gauche, la conduite :** toutes les chansons de l'émission, classées automatiquement par **thème** (thèmes par ordre alphabétique, chansons sans thème à la fin ; dans un thème, l'ordre est choisi à la main avec « Monter » et « Descendre »), avec un **filtre par thème**. Pour chaque chanson : le titre, l'artiste, l'état (à venir, en cours, jouée) et, une fois jouée, le résultat, le candidat et les points. En haut, **« En jeu »** : le candidat et les points choisis d'abord, indépendamment des chansons, pour la chanson qui va être jouée (une case « Valeur » apparaît pour « La même chanson ») ; bouton « Candidats et scores… » (noms, ajustement des scores, remise à zéro, jokers restants et « Réinitialiser les jokers »). Dessous, **« Scores »** : le total de chaque candidat et le bouton « Afficher les scores » (section 10.1). Dessous, **« Choix du thème »** (0.8.4, section 3.2.2) : « Préparer… », « Envoyer à l'écran », le candidat dont c'est le tour et les boutons de chaque étape. Le bouton **« Afficher l'encart »** (0.8.5) montre les points en jeu et le nombre de mots manquants sur l'incrustation. Une chanson sans mots à trouver porte la pastille **« sans trou »**. Boutons : « Nouvelle chanson », « Modifier », « Charger », « Monter », « Descendre », « Supprimer », « Importer .txt », « Importer un dossier » (tous les `.txt` d'un dossier), « Exporter la chanson ». Un clic sélectionne une chanson ; « Charger » (ou un double-clic) la prépare pour le direct.
  - **Sélection de plusieurs chansons (lot 5) :** Maj+clic ajoute toutes les chansons entre la dernière cliquée et celle-ci (dans l'ordre affiché, filtre de thème compris) ; Ctrl+clic ajoute ou retire une chanson. « Supprimer » retire toute la sélection après une confirmation qui donne le nombre et les titres ; « Exporter » écrit un `.txt` par chanson dans un dossier choisi (un fichier du même nom déjà présent n'est remplacé qu'après confirmation ; deux chansons de même titre donnent « Titre.txt » et « Titre (2).txt »). « Modifier », « Charger », « Monter » et « Descendre » sont grisés quand plusieurs chansons sont sélectionnées.
- **Au centre, la chanson en cours :** toutes les lignes, la ligne affichée à l'antenne surlignée, la ligne suivante repérée, chaque passage à trou encadré (« Passage à trou 1 sur 2 »… quand il y en a plusieurs, lot 8). Les mots à trouver restent lisibles en clair pour l'opérateur. En bas de cette zone, côte à côte, l'aperçu de chaque écran de sortie, en temps réel.
- **À droite, le pilotage :**
  - les gros boutons de l'étape en cours (section 3.3) ;
  - la zone de saisie de la proposition (section 6) ;
  - les boutons de jokers avec le nombre restant pour le candidat (section 7) : à l'étape « Saisie » ; en dessous, le bloc « Jokers de [candidat en jeu] » rappelle toujours ce qui reste.
- **Bandeau du haut :** nom de l'émission (réglable, affichage activable ou non), voyant par écran de sortie (fermé, ouvert en fenêtre, ouvert en plein écran ; un clic sur le voyant ouvre cet écran s'il est fermé, ou le ferme après confirmation s'il est ouvert), boutons « Ouvrir un écran de sortie », « Noir », « Journal », « Préférences », « Nouvelle émission », « Ouvrir une émission », « Enregistrer l'émission » (repéré d'un point orange quand l'émission a changé depuis le dernier enregistrement).

### 3.2 Écrans de sortie

- Ouverts par le bouton « Ouvrir un écran de sortie », glissés sur l'écran voulu, puis mis en plein écran par un double-clic (le navigateur exige un geste de l'utilisateur) ; un second double-clic, ou Échap, quitte le plein écran. Le bouton est grisé quand les 2 écrans sont ouverts.
- Une touche frappée sur un écran de sortie (qui a gardé le focus après le double-clic) agit comme sur l'écran opérateur.
- Un double-clic sur un écran de sortie ne sélectionne jamais de texte.
- Jusqu'à **2 écrans de sortie**, chacun avec son mode :
  - **Prompteur :** fond sombre, gros caractères, pour le candidat ;
  - **Incrustation :** paroles dans un bandeau en bas de l'image, sur un fond uni noir ou vert, pour l'incrustation à la régie vidéo. Le bandeau a toujours son propre fond opaque (couleur réglable) : le fond noir ou vert ne sert qu'autour du bandeau, pour que les mots verts ne soient jamais découpés par le chroma key.
- Les deux modes affichent le même contenu (titre, paroles, versions A, B et C) ; seule la mise en page change.
- **Scores et noms des candidats (sur demande de l'opérateur, 0.8.2) :** dans l'incrustation, chaque candidat a un cadre de score (le chiffre) et un cartouche de nom, à leur place, par-dessus le reste ; ils apparaissent en fondu et ne cachent jamais les paroles. Sur le prompteur, les scores s'affichent en plein écran (un candidat par ligne, avec ses points), seulement à la place d'un écran vide ou du titre, jamais à la place des paroles ; les noms n'y apparaissent pas (section 10.1).
- « Noir » : le prompteur passe en noir ; l'incrustation n'affiche plus que son fond, sans bandeau ni cadres de scores et de noms, pour ne rien incruster.
- **Fond de l'incrustation :** noir, vert, bleu ou magenta, choisi sous les aperçus. Le magenta est prévu pour une capture de la fenêtre par un logiciel de production (OBS, vMix) qui la détoure et sort fill et key par une carte DeckLink. Le texte d'aide de la fenêtre de sortie disparaît seul après 4 secondes sans mouvement de la souris, pour que la fenêtre puisse être capturée telle quelle.
- Rien d'autre ne s'affiche sur un écran de sortie : pas de curseur, pas de bouton une fois en plein écran.
- Si un écran de sortie est fermé ou rechargé, il retrouve automatiquement l'affichage en cours à sa réouverture.

#### 3.2.1 Habillage de l'incrustation par couches (décision du 14 décembre 2026, lot 8)

- L'écran d'incrustation est composé de couches, de bas en haut : le fond (noir, vert, bleu, magenta, ou transparent pour OBS et vMix) ; le cadre de chaque élément, une image fournie par l'équipe graphique, une couleur de fond, ou rien ; le bord (aucun, filet de couleur, halo, filet et halo) ; le texte. Le prompteur ne change pas.
- **Éléments réglables** (décision du formateur du 14 décembre 2026, 0.8.2 ; thèmes et chansons depuis la 0.8.4, section 3.2.2) : le bandeau des paroles ; les cadres des scores (un par candidat, le chiffre centré) ; les cartouches des noms des candidats (un par candidat, le nom centré). Pour l'instant, 2 candidats à l'antenne : candidat 1 à gauche, candidat 2 à droite par défaut. Les deux cadres de score partagent leur aspect et leur taille, de même pour les deux noms ; chaque candidat a sa propre position. Ainsi, Paroles s'adapte à la charte graphique de l'équipe des visuels, quels que soient les cartons : il suffit de déplacer les éléments. Depuis la 0.8.4, deux éléments de plus pour le choix du thème : les cartouches des **thèmes** (4 places depuis la 0.8.5, et la place du « thème choisi ») et des **chansons** (2 places) ; « Déplacer : Thème 1 / Thème 2 / Thème 3 / Thème 4 / Thème choisi / Tous » et « Chanson 1 / Chanson 2 / Les deux ». Depuis la 0.8.5, l'**encart** demandé par la production : les points en jeu, et dessous, en plus petit, le nombre de mots manquants (« 30 points / 5 mots manquants ») ; une seule place.
- **Style de chaque élément :** « Aucun » (texte seul, sans fond ni contour), « Couleur de fond et contour » (fond, filet et halo réglables), ou « Image avec transparence » (PNG, sans texte). Couleur et taille du texte réglables pour les scores et les noms ; un texte trop long est réduit pour tenir dans son cadre.
- **Position :** X (bord gauche) et Y (bord haut) en pixels de l'image 1920 × 1080, largeur et hauteur ; pour le bandeau, Y est le haut du bandeau pour 1 ligne (il grandit vers le haut pendant le jeu). Pour les scores et les noms, « Déplacer : Candidat 1 / Candidat 2 / Les deux » : les deux ensemble gardent leur écart, et s'arrêtent ensemble au bord de l'image.
- **Onglet « Habillage » des préférences :** à gauche, l'aperçu de l'incrustation (bandeau, scores et noms toujours visibles) ; un clic choisit un élément et le candidat, un glisser le déplace, les flèches du clavier le déplacent de 1 px (avec Maj, d'un pas de grille), de même que les flèches à l'écran ; la position s'affiche sous l'aperçu. À droite, les réglages de l'élément choisi : « Choisir une image… », « Cadre d'essai » (cartouche violet générique livré avec l'application, pour essayer sans attendre les fichiers), « Retirer l'image » ; ajustement, contour, arrondi, texte, position.
- **Aides de placement :** une **grille** au choix (pas de 10, 20, 40, 60, 80 ou 120 px, axes du milieu en jaune), avec « Aimanter à la grille » pour le glisser ; un **carton de référence** (image d'un carton des étudiants, opacité 25 à 100 %) montré sous l'aperçu pour caler les éléments, jamais diffusé ; un **essai en direct** qui montre sur les écrans de sortie les réglages en cours, scores, noms et grille visibles, avant « Enregistrer » (à utiliser hors antenne ; il s'arrête à la fermeture de la fenêtre). La grille, son pas et le carton de référence sont gardés avec les préférences.
- **Ajustement :** « Étirer » remplit le cadre ; « Ajuster » garde les proportions ; « Bords préservés » garde les coins intacts et n'étire que les côtés et le centre (le bandeau grandit pendant le jeu sans déformer les coins arrondis).
- **Sobriété, pour un PC de diffusion modeste** (demande du formateur) : pas de vidéo ; une image de 1,5 Mo et de 1920 × 1080 px au plus ; halo de 40 px au plus ; l'image est décodée une seule fois par écran et envoyée une seule fois aux écrans de sortie (les messages d'affichage ne portent que son empreinte) ; en mode serveur, le serveur la garde pour les écrans qui arrivent.
- Les images sont gardées dans la base du navigateur (IndexedDB) de l'écran opérateur et dans le fichier d'émission, pour ouvrir l'émission sur un autre poste avec son habillage.
- Un halo ou des bords adoucis ne sont propres qu'en source transparente (OBS, vMix, sortie fill et key) ; avec un fond vert ou magenta détouré par chroma key, préférer le filet.
- **Police de chaque élément** (demande du formateur du 16 décembre 2026, 0.8.3, sans attendre la charte) : le bandeau des paroles, les scores et les noms ont chacun leur police, comme dans Word ou la suite Adobe :
  - « Atkinson Hyperlegible (police de Paroles) », par défaut ;
  - une **police importée** : fichier TTF, OTF, WOFF ou WOFF2 (le format est reconnu par le contenu du fichier, pas par son nom), 2 Mo au plus, 8 polices importées au plus, une graisse par fichier ; la police est essayée à l'import (fichier abîmé refusé), gardée avec les images (base du navigateur, fichier d'émission) et envoyée une seule fois aux écrans de sortie : elle s'affiche sur tous les postes ;
  - une **police installée sur le PC**, tapée par son nom (liste des polices de Windows proposée, et bouton « Lister les polices de ce PC » quand le navigateur le permet) ; l'onglet dit si elle est trouvée sur ce PC ; elle ne s'affiche que sur les PC où elle est installée, sinon le texte reprend la police de Paroles ;
  - cases « Gras » et « Italique » ; boutons « Importer une police… », « Retirer cette police » (les éléments qui l'utilisaient reprennent la police de Paroles) et « Même police pour tous les éléments » ;
  - le texte trop long est réduit avec la nouvelle police dès qu'elle est chargée ; la licence de la police doit permettre cet usage ; le prompteur garde sa police.
- Reste à venir au lot 8 avec la charte des étudiants : leurs fichiers (police, cadres) et les positions communes à tous les cartons.

#### 3.2.2 Choix du thème et de la chanson à l'écran (décision du 14 décembre 2026, validée le 16 décembre, 0.8.4 ; manche à 4 thèmes du dossier de la production, 0.8.5)

- **Manche** (dossier de la production, décision du 17 décembre 2026) : chaque manche oppose 2 candidats sur **4 thèmes**, chacun avec ses **points** (20, 30, 40, 50 dans le dossier). Les candidats choisissent **à tour de rôle** (le candidat tiré au sort, puis l'autre, et ainsi de suite) ; un thème joué ne peut plus être choisi.
- **Préparer** : « Préparer… » (bloc « Choix du thème » de la conduite) ouvre une fenêtre avec 4 lignes : un thème, ses points (10 à 50) et 2 chansons de ce thème par ligne, dans l'ordre de l'écran, et le candidat qui **choisit en premier**. Paroles propose les 4 premiers thèmes de la conduite qui ont au moins 2 chansons, avec leurs 2 premières chansons, à 20, 30, 40 et 50 points. La fenêtre vérifie en direct : 4 thèmes différents, des points permis, 2 chansons différentes par thème, encore dans la conduite ; « Préparer » reste grisé tant qu'il y a une erreur. Elle **avertit, sans bloquer**, quand le nombre de mots à trouver d'une chanson ne correspond pas aux points selon la table de la production (20 points = 3 mots, 30 = 5, 40 = 6, 50 = 8). Préparer à nouveau remplace le choix (et le retire de l'écran) et remet les 4 thèmes en jeu : c'est ainsi qu'on passe à la manche suivante.
- **Étapes**, chacune avec son bouton, son raccourci et sa commande Stream Deck :
  1. « Envoyer à l'écran » (T, `choixTheme`) : les 4 thèmes apparaissent un par un sur l'incrustation (0,5 s d'écart), les thèmes déjà joués **grisés** ; un second appui (« Retirer de l'écran ») les retire, à toute étape ;
  2. bouton du thème désigné par le candidat (1 à 4 ; `choix1` à `choix4`) : il passe en surbrillance, les autres deviennent légèrement transparents ; on peut changer d'avis ; un thème joué ne peut pas être désigné ;
  3. « Valider le thème » (V, `validerTheme`) : le thème choisi clignote un court instant, les autres disparaissent, il monte à la place « thème choisi » et les 2 cartouches de chanson arrivent dessous (titre ; artiste et année en plus petit) ;
  4. bouton de la chanson choisie (1, 2) : elle passe en surbrillance à l'écran et elle est **chargée dans le jeu**, prête pour « Afficher le titre » (si une chanson est en cours, la confirmation habituelle est demandée ; « Annuler » ne change rien) ; on peut changer de chanson. « En jeu » prend alors **les points du thème et le candidat dont c'est le tour** (modifiables à la main) ; si le nombre de mots à trouver ne correspond pas aux points, un message le signale ;
  5. « Afficher le titre » ou « Commencer » retire le choix de l'écran et **marque le thème comme joué** ; le panneau annonce le candidat suivant (« Au tour de … »), puis « Manche terminée » quand les 4 thèmes sont joués.
- « Étape précédente » (sans touche par défaut, commande `retourChoix`) revient d'une étape : chanson, thème validé, thème désigné, 4 thèmes. « Remettre en jeu » (à côté d'un thème joué, choix retiré ou thèmes à l'écran) ou un **clic droit** sur le thème joué (0.8.6) le remet en jeu : thème marqué joué par erreur, ou prise à refaire. Pendant un choix en cours (thème désigné, validé ou chanson choisie), le clic droit est refusé avec un message : revenir d'abord à l'étape des thèmes.
- **Prompteur** : le même choix en texte noir et blanc (thèmes, puis thème choisi et chansons « Titre (Artiste - année) »), le thème ou la chanson désignés en surbrillance ; il ne remplace qu'un écran vide.
- **Année** : une par chanson, facultative (case « Année » de l'éditeur, clé `annee` du `.txt`, 4.1, 4.2) ; sans année, le cartouche ne montre que l'artiste.
- Le choix est gardé par la sauvegarde automatique (reprise après rechargement, à son étape) ; il n'est pas dans le fichier d'émission. « Noir » le cache comme le reste. Les cartouches suivent l'habillage (style, police, position, 3.2.1) ; animations en opacité et déplacement seulement, légères pour le PC de diffusion.
- Journal : choix préparé, envoyé, retiré (avec le thème joué), thème désigné, thème validé, chanson choisie, thème remis en jeu.
- **Manches préparées à l'avance** (décision du formateur du 17 décembre 2026, 0.8.7) : les 2 manches du conducteur se préparent avant le tournage et sont gardées dans le fichier d'émission. Dans « Préparer… », la case « Manche » (sans manche, Manche 1, Manche 2) remplit la fenêtre avec la manche enregistrée, sinon avec la manche **proposée** d'après les chansons : celles dont la clé `manche` (4.2, case « Manche » de l'éditeur) vaut ce numéro, groupées par thème, les thèmes rangés par points croissants (clé `points`, sinon 20, 30, 40, 50 selon leur place), leurs 2 premières chansons dans l'ordre de la conduite, 4 thèmes au plus. « Enregistrer la manche » la garde dans l'émission sans toucher au choix en cours ; « Préparer » avec une manche choisie la prépare et l'enregistre. Le jour du tournage, les boutons **« Manche 1 »** et **« Manche 2 »** du bloc « Choix du thème » (commandes `manche1` et `manche2`, sans touche par défaut) préparent la manche d'un clic (étape « pret », rien à l'écran, thèmes remis en jeu, candidat qui choisit en premier enregistré) ; le bouton de la manche en cours est en surbrillance, son infobulle dit si la manche est enregistrée ou seulement proposée. Une manche incomplète ou devenue impossible (chanson supprimée) ouvre « Préparer… » sur cette manche, avec l'erreur ; rien n'est préparé.
- **Encart « points + mots manquants »** (demande de la production, 0.8.5) : « Afficher l'encart » (P, commande `encart`) montre sur l'incrustation les points en jeu et le nombre de mots à trouver de la chanson chargée (« 1 mot manquant », « 5 mots manquants » ; sans mot à trouver, les points seuls) ; un second appui le retire. Il suit l'habillage (élément « Encart », 3.2.1) et « Noir ».

### 3.3 Boutons d'étape

L'écran opérateur ne montre en grand que les boutons utiles à l'étape en cours, pour éviter les erreurs :

| Étape | Boutons principaux |
|:---|:---|
| Chanson chargée | « Afficher le titre », « Commencer » |
| Intro (écran sans paroles, après le titre) | « Afficher la première ligne » |
| Défilement | « Ligne suivante », « Ligne précédente » ; après le trou, aussi « Saisir la proposition » |
| Passage à trou | « Saisir la proposition », « Ligne suivante », « Ligne précédente » |
| Saisie | Champs de saisie, « Valider la proposition » (Entrée), « Bloquer » (Ctrl+Entrée), « Joker 2 mots », « Joker 2 propositions » |
| Bloqué | « Révéler le résultat » (R), « Débloquer » |
| Résultat révélé | « Afficher la correction » (Maj+R), « Chanson suivante », « Rejouer la chanson », « Ligne suivante » |
| Correction affichée | « Chanson suivante », « Rejouer la chanson », « Ligne suivante » |

« Noir » (vide tous les écrans de sortie, un second clic réaffiche) et « Annuler la dernière action » restent toujours accessibles, ainsi que « Arrêter la chanson » dès qu'une chanson est chargée : elle ferme la chanson et vide les écrans (confirmation dans la page si la chanson a commencé) ; la chanson redevient « à venir » dans la conduite.

**« Annuler la dernière action »** couvre toutes les actions de jeu : changement de ligne, case validée, joker, blocage, mot révélé, bascule juste ou faux. Elle ne revient pas lettre par lettre sur la frappe. L'historique est limité à la chanson en cours. Pendant la saisie, annuler une validation remet les écrans de sortie à la proposition d'avant, mais n'efface jamais ce qui est tapé dans les cases : les mots restent, repérés comme non validés (retour d'essai 0.6.2).

Les boutons du bandeau ne portent pas de touche : les raccourcis sont modifiables, et l'aide-mémoire montre toujours les touches réellement actives (retour d'essai 0.6.2).

---

## 4. Fonction 1 : préparer les paroles

### 4.1 Éditeur intégré

- **Nouvelle chanson :** formulaire avec titre (obligatoire), artiste, année (facultative, montrée au choix du thème, 3.2.2), thème (texte libre, par exemple « Années 80 » : il classe la chanson dans la conduite), note libre. Le candidat et les points ne sont pas dans l'éditeur : ils se choisissent au moment de jouer (section 10). Il n'y a pas de mode ORCHESTRE / PLAYBACK.
- **Paroles :** grande zone de texte où l'opérateur tape ou colle les paroles, **une ligne de texte = une ligne affichée à l'écran**. Les lignes vides sont ignorées. Des paroles peuvent suivre le passage à trou, ou non, au choix de l'opérateur.
- **Mots à trouver :** l'opérateur sélectionne les mots à la souris puis clique sur « Marquer comme mots à trouver » ; ils apparaissent surlignés. « Démarquer » annule. Une chanson peut avoir **plusieurs passages à trou**, même s'ils ne se suivent pas (décision du 14 décembre 2026, lot 8) : une ligne sans mot marqué entre deux lignes marquées sépare deux passages, et reste affichée en clair. Tous les mots marqués de la chanson forment **un seul jeu** : une seule saisie, un seul blocage, une seule révélation, tout ou rien sur l'ensemble ; les jokers et les fausses propositions portent sur l'ensemble des mots marqués. Des mots non marqués peuvent aussi se trouver au milieu d'un passage (par exemple `Et [je] chante [ces mots]`) : ils restent affichés en clair et n'ont pas de case. L'éditeur indique le nombre de passages.
- **Fausse proposition** (pour le joker « 2 propositions », section 7.2), rédigée en amont par les étudiants : un champ « Fausse proposition », avec **exactement le même nombre de mots** que le passage à trou. L'éditeur affiche le nombre de mots attendu et refuse un nombre différent : la fausse proposition est alors marquée invalide (le texte est conservé pour être corrigé) et le joker « 2 propositions » est indisponible pour cette chanson tant qu'elle n'est pas corrigée. Depuis la 0.9.1 (décision du 18 décembre 2026), il n'y a plus de 2e fausse proposition : celle d'un ancien fichier (`faux2`) est lue et gardée, mais ne sert plus et ne déclenche plus d'avertissement.
- **Aperçu :** un bouton montre la chanson telle qu'elle s'affichera, `_` compris.
- **Contrôles à l'enregistrement**, avec un message clair : titre manquant (erreur) ; aucun mot à trouver, fausse proposition absente ou du mauvais nombre de mots (avertissements seulement). Une chanson **sans mot à trouver** s'enregistre pour être complétée plus tard ; elle est repérée « sans trou » dans la conduite, se déroule normalement mais n'ouvre aucune saisie (retour d'essai 0.4.2).

### 4.2 Import et export d'un fichier texte

Un fichier `.txt` en UTF-8 par chanson, éditable aussi dans le Bloc-notes :

```
# titre: Titre de la chanson
# artiste: Nom de l'artiste
# annee: 1985
# theme: Années 80
# note: remarque libre pour l'opérateur
# faux1: ces notes à chanter et la fin du refrain
# manche: 1
# points: 20

Première ligne de l'extrait
Deuxième ligne de l'extrait
Et je chante [ces mots à trouver]
[et la suite du trou] jusqu'ici
Une ligne après le trou (facultative)
```

- Les lignes commençant par `#` sont des informations ; `titre` est obligatoire. Les clés s'écrivent sans tenir compte des majuscules ni des accents (`Catégorie` = `categorie`). Une clé inconnue est signalée par un avertissement et ignorée.
- `theme` classe la chanson dans la conduite.
- `annee` (ou `année`, facultative, texte libre) s'affiche sous le titre au choix du thème (3.2.2).
- `manche` (1 ou 2) et `points` (10, 20, 30, 40 ou 50), facultatives (0.8.7) : manche du conducteur et points du thème de la chanson, pour les manches préparées à l'avance (3.2.2) ; une autre valeur est signalée par un avertissement et ignorée. Cases « Manche » et « Points » de l'éditeur.
- Les anciennes lignes `candidat`, `categorie` et `mode` ne servent plus : elles sont ignorées sans message (le candidat et les points se choisissent au moment de jouer ; le mode ORCHESTRE / PLAYBACK n'existe plus).
- `theme` et `note` sont du texte libre ; ils permettent à l'export de ne rien perdre.
- Les mots à trouver sont entre crochets `[ ]` ; plusieurs groupes entre crochets sur des lignes qui se suivent forment un passage à trou ; une ligne sans crochet entre deux lignes à crochets sépare deux passages (permis depuis le lot 8, section 4.1). Des mots hors crochets peuvent se trouver entre deux groupes (affichés en clair, sans case).
- Un crochet doit se fermer sur la même ligne. Un crochet au milieu d'un mot (`chan[tons]`, `l'[amour]`) est refusé, de même que des crochets vides.
- Le fichier est normalement en UTF-8 ; un fichier enregistré en ANSI (Windows-1252) par un ancien Bloc-notes, ou en Mac Roman par un ancien Mac (fins de ligne CR seules, cas de deux fichiers de la production ; 0.8.5), est converti automatiquement, avec un avertissement. Entre les deux, Paroles garde la lecture qui donne le plus de lettres accentuées du français.
- Import : glisser-déposer d'un ou plusieurs `.txt`, **ou d'un dossier entier** (ses `.txt`, sous-dossiers compris ; les autres fichiers du dossier sont ignorés), sur l'écran opérateur, ou boutons « Importer .txt » et « Importer un dossier ». Une erreur indique le fichier et le numéro de ligne. Un fichier qui contient une erreur est refusé ; un avertissement (par exemple fausse proposition absente) n'empêche pas l'import. Si le navigateur ne peut pas lire un dépôt, un message le dit et propose les boutons d'import : jamais d'échec silencieux (retour d'essai 0.4.3).
- Un fichier **sans crochets** (aucun mot à trouver) est importé, pour être complété dans l'éditeur : le compte rendu d'import l'annonce par une alerte, et la conduite le repère par la pastille « sans trou » (retour d'essai 0.4.2).
- Export : « Exporter la chanson » crée le `.txt` correspondant. Sous Chrome et Edge, une fenêtre « Enregistrer sous » propose le nom du fichier (titre de la chanson) ; sous Firefox, le fichier part dans Téléchargements. (Une page ouverte par double-clic ne peut pas imposer le nom d'un simple téléchargement : Chrome l'appellerait « download ».)

### 4.3 Découpage en mots

- Un mot est une suite de caractères séparée par des espaces.
- Une apostrophe reste dans le mot : `j'ai` et `aujourd'hui` comptent chacun pour un mot.
- Un trait d'union reste dans le mot : `peut-être` compte pour un mot.
- La ponctuation collée au mot (`, . ! ? ; :`, guillemets, parenthèses, points de suspension) est affichée dans les lignes normales mais ignorée dans le passage à trou et dans la comparaison.
- Un signe de ponctuation isolé entre deux espaces (typographie française : `Quoi ?`, `« oui »`) n'est pas un mot : il est affiché dans les lignes normales mais ne compte pas dans le nombre de mots et n'a pas de case.

---

## 5. Fonction 2 : faire défiler les paroles

- « Afficher le titre » montre le titre et l'artiste, en fondu ; un second clic (« Masquer le titre ») le retire.
- « Commencer » : si le titre est à l'écran, il disparaît en fondu vers un écran sans paroles (intro musicale), puis « Afficher la première ligne » (ou Espace, ou Entrée) affiche la ligne 1 ; si le titre n'est pas à l'écran, la ligne 1 s'affiche directement.
- **Défilement :** les paroles montent du bas vers le haut. Sur le prompteur, la ligne à chanter est au milieu de l'écran, la ligne suivante en dessous, plus petite et plus foncée ; dans le bandeau d'incrustation, seule la ligne à chanter est affichée, centrée verticalement dans le bandeau, et la nouvelle ligne arrive par le bas. La ligne qui vient d'être chantée n'est pas affichée, même pendant le mouvement : seules la ligne à chanter et (sur le prompteur) la ligne suivante sont visibles. Le mouvement démarre immédiatement et dure 0,35 s par défaut (réglable, 0 = affichage sec).
- « Ligne suivante » (ou Espace) lance le passage à la ligne suivante immédiatement (moins de 50 ms entre le clic et le début du mouvement). Sur une chanson chargée, « Ligne suivante » équivaut à « Commencer ». Une touche maintenue enfoncée ne répète pas l'action.
- Le défilement est libre jusqu'à la dernière ligne de la chanson, y compris après le passage à trou (les lignes du trou restent masquées par des `_`). « Saisir la proposition » est possible dès qu'une ligne du trou est à l'antenne, ou plus tard. Après la révélation, « Ligne suivante » reprend les paroles après le trou.
- De la saisie à la révélation, les écrans de sortie montrent toutes les lignes du passage à trou ensemble (avec plusieurs passages, seulement les lignes qui contiennent des mots à trouver, dans l'ordre ; les lignes en clair entre deux passages ne sont pas montrées), même si le réglage est sur 1 ligne, et ne montrent plus de ligne suivante. Dans l'incrustation, le bandeau s'agrandit le temps du jeu pour les contenir (avec le statut), puis reprend sa taille.
- Le prompteur montre 2 lignes par défaut : la ligne en cours bien visible, la suivante atténuée (réglable à 1 ou 3 lignes). L'incrustation montre la ligne en cours seule (réglable aussi).
- « Ligne précédente » permet de corriger une erreur à tout moment.
- Quand une ligne du passage à trou arrive, les mots à trouver sont remplacés par des `_` :
  - **un `_` par lettre** (accentuée ou non) ou par chiffre ;
  - l'apostrophe et le trait d'union restent visibles : `j'ai` devient `_'__`, `peut-être` devient `____-____` ;
  - la ponctuation n'est pas affichée ;
  - un léger espacement sépare les `_` d'un même mot pour qu'on puisse compter les lettres, et un espace nettement plus large sépare deux mots ;
  - les mots hors crochets de la même ligne restent affichés normalement ;
  - si une ligne est trop longue, sa taille de texte diminue automatiquement ; un mot n'est jamais coupé.

---

## 6. Fonction 3 : saisir la proposition du candidat

- « Saisir la proposition » affiche une **case par mot à trouver**, dans l'ordre (s'il y a 5 mots à trouver, il y a 5 cases).
- L'opérateur tape un mot par case ; Espace ou Tab passe à la case suivante, Maj+Tab revient à la précédente.
- La frappe ne s'affiche pas sur les écrans de sortie (une faute de frappe ne se voit pas) : **Entrée valide la proposition**, qui s'affiche alors ; on peut corriger et valider à nouveau. Une case modifiée mais pas encore validée est repérée pour l'opérateur. Entrée ne bloque jamais : on bloque avec le bouton « Bloquer » ou Ctrl+Entrée, qui retient les cases telles qu'elles sont.
- Dans une case, Ctrl+Z annule la frappe, comme dans tout champ de texte ; le bouton « Annuler la dernière action » reste utilisable.
- Chaque mot validé remplace ses `_` en **jaune** sur les écrans de sortie.
- Une case vide laisse ses `_` affichés ; à la révélation, elle comptera comme fausse.
- Tant que la proposition n'est pas bloquée, l'opérateur peut tout corriger : le candidat a le droit de changer d'avis.

---

## 7. Fonction 4 : les jokers

### 7.1 Joker « 2 mots »

- Révèle **2 mots** du passage à trou : ils s'affichent en **vert** à la place de leurs `_` et leurs cases de saisie sont remplies et verrouillées.
- Par défaut, ce sont les 2 premiers mots encore vides ; s'il reste moins de 2 cases vides, le joker complète avec les premières cases remplies non verrouillées, en écrasant le mot du candidat. L'opérateur peut en choisir d'autres avant de confirmer : le bouton ouvre une fenêtre dans la page qui liste les mots, les 2 proposés déjà cochés. Il n'y a jamais plus de 2 mots cochés : cocher un autre mot décoche le plus ancien des deux (retour d'essai 0.5.0) ; la confirmation demande exactement 2 mots.
- Les autres cases gardent ce qui y est tapé : seuls les 2 mots révélés s'ajoutent à l'affichage. Annuler le joker rend ses 2 cases sans effacer la frappe des autres.
- Si le passage à trou compte 2 mots ou moins, le joker est indisponible pour cette chanson.

### 7.2 Joker « 2 propositions »

Appelé « 3 propositions » jusqu'à la 0.9.0. Décision du 18 décembre 2026 (réponse de la production) : la vraie phrase et **une seule** fausse proposition.

- Affiche sur les écrans de sortie **2 versions du passage à trou**, repérées A et B : la bonne et la fausse proposition préparée dans l'éditeur (`faux1`). Chaque version ne montre que la suite des mots à trouver (par exemple « A : tous les soirs d'été »), pas les lignes complètes.
- Si le joker « 2 mots » a déjà été utilisé, les mots qu'il a révélés apparaissent avec le vrai mot, identique dans les 2 versions.
- L'ordre est tiré au hasard au déclenchement du joker, puis reste fixe.
- Sur les écrans de sortie, les 2 versions remplacent le passage à trou, à la même taille, l'une sous l'autre (dans l'incrustation, le bandeau s'agrandit).
- Le candidat choisit ; l'opérateur clique sur la version choisie (un bouton par version, la bonne repérée « bonne » pour l'opérateur seulement), qui remplit les cases de saisie non verrouillées (en jaune). Les 2 versions disparaissent alors de l'écran. L'opérateur peut encore corriger les cases avant le blocage. Valider ou bloquer une proposition tapée sans choisir retire aussi les 2 versions.
- Le joker est indisponible si la chanson n'a pas sa fausse proposition avec le bon nombre de mots.
- Le nom interne du joker (`troisPropositions`) ne change pas, pour que les émissions et préférences déjà enregistrées restent lisibles ; un ancien état enregistré avec 3 versions n'en montre que 2.

### 7.3 Règles communes

- Le **nombre de jokers de chaque type par candidat** se règle dans les préférences, pour toute l'émission (par défaut : 1 de chaque ; réglage modifiable au lot 6).
- Un joker est décompté au candidat en jeu au moment où il est utilisé. Les jokers restants se recalculent à partir de la conduite : annuler un joker, ou « Rejouer la chanson » avec « Rendre les jokers », le rend de lui-même.
- Chaque joker ne s'utilise qu'une fois par chanson.
- L'écran opérateur affiche le nombre restant ; un bouton de joker est grisé quand il ne reste rien ou que le joker est indisponible pour la chanson.
- Un joker peut être annulé par « Annuler la dernière action » (erreur de clic) : il est alors rendu au candidat.
- Un joker n'est utilisable qu'avant le blocage.
- Les deux jokers peuvent être utilisés sur la même chanson, dans la limite des compteurs du candidat.

---

## 8. Fonction 5 : bloquer

- « Bloquer » est possible même si des cases sont vides (le candidat peut bloquer sans tout trouver ; les cases vides compteront fausses).
- La proposition passe en **bleu** sur les écrans de sortie et les cases ne sont plus modifiables.
- « Débloquer » (avec confirmation) est réservé aux erreurs de manipulation.

---

## 9. Fonction 6 : révéler, afficher le statut et la correction

### 9.1 Comparaison des mots

L'application compare chaque case au mot attendu à la même place, après avoir ignoré :

- les majuscules ;
- la ponctuation ;
- la différence entre apostrophe droite `'` et typographique `’` ;
- les espaces en trop ;
- les accents, **selon le réglage** « tolérant » (par défaut) ou « strict ». Les ligatures `œ` et `æ` suivent la même règle que les accents (`coeur` = `cœur` en tolérant seulement).
- en mode tolérant seulement : l'apostrophe ou le trait d'union manquant (`jai` = `j'ai`, `peutetre` = `peut-être`).

Le résultat calculé est **une suggestion** : avant et pendant la révélation, l'opérateur peut basculer un mot de juste à faux ou l'inverse d'un clic sur l'écran opérateur (par exemple pour une faute de frappe, ou un mot mal orthographié mais bien chanté). Un mot révélé par le joker « 2 mots » est toujours juste.

### 9.2 Révélation

- **« Révéler le résultat » (R)** révèle toute la proposition d'un coup : chaque mot juste passe du bleu au **vert** (le bon mot), chaque mot faux passe en **rouge** ; une case vide montre ses `_` en rouge.
- **« Afficher la correction » (Maj+R)** : les mots justes restent verts, les mots faux sont remplacés par le bon mot, en **vert** lui aussi. Pas de délai automatique : c'est l'opérateur qui déclenche la correction.
- **Aucun mot ne bouge à la correction :** dès la révélation, chaque mot faux occupe la place du plus long des deux (le mot proposé ou le bon mot, ce dernier invisible). Le bon mot remplace donc le mot faux sans décaler la ligne (retour d'essai 0.4.2). Le bon mot n'est jamais envoyé aux écrans de sortie avant la révélation.
- La révélation mot par mot n'existe pas (retour d'essai 0.4.0).

### 9.3 Statut de la réponse

- **Aucun statut n'est affiché à l'écran** (ni « Bonne réponse », ni « Mauvaise réponse ») : les couleurs des mots suffisent (décision du formateur après l'essai de la 0.4.1). Le résultat est noté dans la conduite, pour l'opérateur.
- Le résultat est enregistré dans la conduite et dans le journal (section 12).

---

## 10. Conduite et candidats

- Le nombre de candidats (1 à 4, 2 par défaut) et leurs noms se modifient par le bouton « Candidats… » de la conduite (par défaut « Candidat 1 » et « Candidat 2 »).
- **Le candidat et les points se choisissent d'abord, indépendamment des chansons :** en haut de la conduite, « En jeu : Candidat, Points » (10 à 50 points, « Finale » à valeur saisie ; « Finale » est retirée au lot 5, puis revient au lot 9 à la place de « La même chanson » ; une émission plus ancienne qui utilisait « La même chanson » est lue comme « Finale »), puis l'opérateur charge la chanson à jouer. Quand le résultat est révélé, la chanson garde le candidat et les points en jeu à ce moment-là (affichés dans la conduite) ; les changer ensuite prépare la chanson suivante.
- Chaque chanson est attribuée à un candidat ; c'est ce candidat dont les jokers sont décomptés.
- **4 candidats, 2 par manche (lot 9, décision du 18 décembre 2026, d'après le conducteur de la production) :** la manche 1 se joue avec les candidats 1 et 2, la manche 2 avec les candidats 3 et 4 ; chaque manche désigne un finaliste. Les **candidats de la manche** sont ceux dont les scores et les noms vont à l'écran (à gauche puis à droite, 3.2) et qui choisissent les thèmes à tour de rôle (3.2.2) : « Manche 1 » les règle sur les candidats 1 et 2, « Manche 2 » sur les candidats 3 et 4 (s'il y en a 4 ; sinon 1 et 2), « Commencer la finale » sur les finalistes. Avec plus de 2 candidats, la case **« À l'écran »** du bloc « Scores » les montre et permet de les changer à la main ; leurs noms sont soulignés dans les scores. Avec 2 candidats, rien ne change.
- **Finale (lot 9, décisions des 17 et 18 décembre 2026) :** la **finale du conducteur de la production remplace « La même chanson »** : chanson imposée ; le finaliste qui a le plus de points commence (sinon tirage au sort) ; le second ne chante que si le premier n'a pas assez de points pour gagner. En attendant la règle exacte de la production, **c'est l'opérateur qui décide** que le second chante. Bloc **« Finale »** de la conduite :
  - **« Préparer la finale… »** : chanson imposée (proposée : la première du thème « Finale »), les 2 finalistes dans l'ordre de passage (proposés : le gagnant de chaque manche, celui qui a le plus de points en premier ; égalité dans une manche : finaliste à choisir ; égalité entre finalistes : signalée, tirage au sort, bouton « Inverser l'ordre »), **valeur de la finale** (points d'une bonne réponse, 0 par défaut) et case **« Garder les points des manches »** (cochée par défaut ; décochée, les scores à l'écran ne montrent que les points de la finale, les totaux de la conduite restent complets). Ces réglages attendent les réponses de la production : ils se changent sans nouvelle version. La finale est gardée dans le fichier d'émission ; la préparer à nouveau après son début efface ses résultats (avec un avertissement) ;
  - **« Commencer la finale »** (commande `finale`) : charge la chanson imposée (remise « à venir » si elle a été jouée à la générale), met le 1er finaliste « En jeu » avec « Finale » à la valeur choisie, met les finalistes à l'écran ; une finale déjà commencée demande confirmation avant de recommencer ;
  - **« Faire chanter le 2e finaliste »** (commande `finaleSecond`), actif après le résultat du 1er : le résultat, les points et les jokers consommés du 1er sont gardés ; la même chanson repart du début, sans la proposition du 1er, avec le 2e finaliste en jeu ;
  - **« Terminer la finale »** (commande `finaleFin`), actif après un résultat : la finale est close, les résultats sont notés au journal ;
  - sous les boutons, une ligne résume la finale (chanson, finalistes, valeur, points gardés, étape, résultats). Les jokers sont permis en finale ; le nombre de mots à trouver de la finale n'est pas contrôlé (en attente de la production).
- « Rejouer la chanson » remet la chanson au début et efface la proposition, pour refaire une prise. Une boîte de dialogue demande, avant de relancer, quoi faire des jokers utilisés sur cette chanson :
  - **« Rendre les jokers »** : le compteur du candidat revient à sa valeur d'avant la chanson ;
  - **« Garder les jokers consommés »** : le compteur reste tel quel ;
  - le choix par défaut proposé dans la boîte est réglable dans les préférences ; « Annuler » ferme la boîte sans rien relancer.
- Un bouton « Réinitialiser les jokers » remet les compteurs de tous les candidats à leur valeur de départ (avec confirmation ; scores gardés), par exemple avant la générale ou le tournage. Il est dans « Candidats et scores… » (lot 5), avec les jokers restants de chaque candidat ; il rejoindra aussi les préférences au lot 6. « Remettre les scores à zéro » rend aussi les jokers.
- « Rejouer la chanson » ne pose la question des jokers que si la chanson en a utilisé ; sinon, une simple confirmation. La chanson repart à l'étape « Chanson chargée », son résultat (et ses points) s'efface jusqu'à la nouvelle révélation.
- Recharger depuis la conduite une chanson déjà jouée puis la recommencer revient à la rejouer en rendant ses jokers ; pour les garder, utiliser « Rejouer la chanson ».
- Une chanson déjà jouée et seulement rechargée garde son résultat (et ses points) tant qu'elle n'a pas recommencé.

### 10.1 Scores de l'émission (retour d'essai 0.4.2)

- **Tout ou rien :** une bonne réponse rapporte au candidat les points en jeu ; une mauvaise réponse, même partielle, rapporte 0.
- **Points en jeu :** 10 à 50 selon la catégorie ; pour « Finale » (« La même chanson » avant le lot 9), la valeur saisie à la main dans la case « Valeur » d'« En jeu » (vide = 0). Il y a toujours des points en jeu : le menu démarre sur 10 points et n'a pas de choix « Non précisés », pour ne jamais jouer pour 0 point par oubli (retour d'essai 0.4.3). Les points sont notés avec la chanson au moment où le résultat est révélé.
- **Total pour toute l'émission**, recalculé à partir de la conduite : « Annuler la dernière action » après le résultat retire les points, une chanson rejouée ne compte qu'une fois, avec son dernier résultat.
- **« Candidats et scores… »** : noms des candidats, score de chacun, **ajustement** à la main (positif ou négatif) ajouté au total ; bouton **« Remettre les scores à zéro »** (avec confirmation : résultats et ajustements effacés, toutes les chansons redeviennent « à venir », la chanson en cours reste en cours), par exemple après la générale.
- **« Afficher les scores »** (touche S) et **« Afficher les noms »** (touche N), sous les scores de la conduite (0.8.2) : chacun montre ou retire indépendamment les cadres des scores et les cartouches des noms de l'incrustation (3.2, 3.2.1) ; un second appui les retire. Comme ils ne cachent plus les paroles, ils restent à l'antenne jusqu'à ce que l'opérateur les retire (avant la 0.8.2, les scores remplaçaient les paroles et toute action de jeu les retirait). Sur le prompteur, les scores ne remplacent qu'un écran vide ou le titre. Un rappel « Scores à l'antenne », « Noms à l'antenne » s'affiche au-dessus de la chanson en cours. « Noir » reste prioritaire. Commandes du Stream Deck : `scores` et `noms`.
- Les scores sont gardés en mémoire pendant la séance ; ils survivront à un rechargement de la page avec la sauvegarde automatique du lot 6.

---

## 11. Préférences

| Réglage | Valeurs | Défaut |
|:---|:---|:---|
| Nom de l'émission | Texte libre, modifiable dans « Préférences » mais propre à chaque émission (enregistré avec elle, pas dans les préférences du PC) | « Émission JJ/MM » (jour et mois de la création de l'émission) |
| Nombre et noms des candidats | 1 à 4, texte libre | 2 : Candidat 1, Candidat 2 |
| Éléments affichés | Activer ou désactiver chaque élément : nom de l'émission (bandeau opérateur), artiste sur l'écran titre, thème sur l'écran titre, nom du candidat sur l'écran titre, ligne suivante atténuée, aide-mémoire des raccourcis, aperçus des écrans de sortie | Tout activé, sauf thème et nom du candidat sur l'écran titre |
| Jokers par candidat | Nombre de « 2 mots » et de « 2 propositions », de 0 à 5 | 1 et 1 |
| Mode de chaque écran de sortie | Prompteur / Incrustation | Écran 1 prompteur, écran 2 incrustation |
| Nombre de lignes affichées, par mode d'écran | 1, 2, 3 | Prompteur : 2 ; incrustation : 1 |
| Taille du texte | Automatique ou fixe (50 à 150 % de la taille normale ; une ligne trop longue est toujours réduite pour tenir) | Automatique |
| Fond de l'incrustation | Noir, vert, bleu, magenta (couleur de découpe pour une capture par OBS ou vMix) ; sur fond bleu, le bandeau passe en gris anthracite. Choix disponible dès la version 0.4.1, sous les aperçus | Noir |
| Fond du bandeau d'incrustation | Couleur libre (opaque) ; sert quand le cadre n'a pas d'image (habillage) | Bleu nuit |
| Habillage de l'incrustation (lot 8, section 3.2.1) | Pour le bandeau des paroles, les scores, les noms des candidats, les thèmes et les chansons du choix du thème (0.8.4) : style (aucun, couleur de fond et contour, image PNG, WebP ou JPEG de 1,5 Mo et 1920 × 1080 px au plus, pas de vidéo) ; ajustement de l'image : étirer, ajuster, bords préservés (taille des coins) ; contour : aucun, filet (couleur, 1 à 12 px), halo (couleur, 2 à 40 px), filet et halo ; arrondi des coins (0 à 80 px) ; position X et Y, largeur, hauteur, en pixels de l'image 1920 × 1080 (scores et noms : une position par candidat) ; police (celle de Paroles, importée ou installée sur le PC), gras, italique ; marge, couleur et taille du texte (scores et noms) ; grille (pas de 10 à 120 px, aimantée ou non) ; carton de référence de l'aperçu (opacité 25 à 100 %) | Bandeau : couleur unie, sans contour, arrondi 22 px, X 90, Y 870, 1740 × 140, marge 56 (aspect des versions précédentes) ; scores : couleur bleu nuit, filet blanc 3 px, 200 × 120, chiffre de 72 px, X 90 et 1630, Y 60 ; noms : 360 × 64, texte de 38 px, X 90 et 1470, Y 196 ; thèmes : 900 × 120, texte de 60 px, X 510, Y 330, 490 et 650, thème choisi Y 170 ; chansons : 1100 × 160, texte de 56 px, X 410, Y 380 et 590 ; police de Paroles en gras pour tous les éléments, aucune police importée ; grille masquée, pas de 40 px, aimantée |
| Couleurs | Proposé, bloqué, juste, faux (la correction prend la couleur « juste ») | Jaune, bleu, vert, rouge |
| Durée du fondu du titre | 0 à 2 s | 0,6 s |
| Durée du défilement des lignes | 0 à 1 s (0 = affichage sec) | 0,35 s |
| Jokers à « Rejouer la chanson » | Choix proposé par défaut : rendre / garder | Rendre |
| Accents à la comparaison | Tolérant / strict | Tolérant |
| Raccourcis clavier | Modifiables (section 11.1) | Table de la section 11.1 |

Les couleurs et la typographie forment un thème propre à l'émission de l'école : **ne pas reproduire l'habillage ni le logo du programme télévisé**.

Fenêtre « Préférences » (lot 6) : cinq onglets (Émission, Écrans de sortie, Habillage depuis le lot 8, Jeu, Raccourcis). Les changements s'appliquent à « Enregistrer » ; « Annuler » ou Échap les abandonne (confirmation s'il y en a) ; « Valeurs par défaut (hors raccourcis) » remet tout à sa valeur de départ sauf les touches. L'onglet « Jeu » a aussi le bouton « Réinitialiser les jokers ». Les préférences sont gardées dans le navigateur (elles valent pour toutes les émissions de ce PC) et dans le fichier d'émission. Les noms et le nombre de candidats restent dans « Candidats et scores… » de la conduite.

### 11.1 Raccourcis clavier

Configuration par défaut (pendant la saisie d'une proposition, les touches de lettres servent à taper et ne déclenchent aucun raccourci) :

| Action | Touche par défaut |
|:---|:---|
| Ligne suivante | Espace ou flèche droite (hors saisie) |
| Ligne précédente | Flèche gauche (hors saisie) |
| Étape suivante (commencer, première ligne, saisir) | Entrée (hors saisie) |
| Valider la proposition (pendant la saisie) | Entrée |
| Bloquer | Ctrl+Entrée |
| Case suivante / précédente pendant la saisie | Espace ou Tab / Maj+Tab |
| Révéler le résultat | R (hors saisie) |
| Afficher la correction | Maj+R (hors saisie) |
| Chanson précédente / suivante dans la conduite | Flèche haut / bas, actives seulement aux étapes « Chanson chargée » et « Révélé » |
| Annuler la dernière action | Ctrl+Z (hors saisie ; dans une case, Ctrl+Z annule la frappe) |
| Noir | F1 |
| Afficher / retirer les scores à l'antenne | S (hors saisie) |
| Afficher / retirer les noms des candidats à l'antenne | N (hors saisie) |
| Afficher / retirer l'encart points et mots manquants (3.2.2, 0.8.5) | P (hors saisie) |
| Préparer la manche 1 / la manche 2 enregistrée (3.2.2, 0.8.7) | aucune par défaut (à choisir, ou Stream Deck) |
| Finale : commencer, faire chanter le 2e finaliste, terminer (10, 0.9.0) | aucune par défaut (à choisir, ou Stream Deck) |
| Choix du thème : envoyer à l'écran / retirer (3.2.2) | T (hors saisie) |
| Choix du thème : thème 1 à 4 ; une fois le thème validé, chanson 1, 2 | 1, 2, 3, 4 (rangée du haut, avec ou sans Maj, ou pavé numérique ; hors saisie) |
| Choix du thème : valider le thème désigné | V (hors saisie) |
| Choix du thème : étape précédente | Aucune (Stream Deck, ou touche à choisir) |
| Ouvrir un écran de sortie | F2 |

Changer de chanson pendant qu'une chanson est en cours (entre « Commencer » et la révélation) demande une confirmation dans la page.

Dans les préférences, un onglet « Raccourcis » permet de les modifier :

- « Changer » (la touche remplace celles de l'action) ou « Ajouter » (une touche de plus) sur une action, puis appui sur la nouvelle touche ou combinaison (Ctrl, Maj, Alt acceptés) ; × retire une touche ; Échap annule la saisie de la touche ;
- les touches F13 à F24, absentes des claviers (qui s'arrêtent à F12), conviennent à un Stream Deck, qui sait les envoyer (Chrome les reçoit ; vérifié au lot 6) ; au clavier, on choisit d'autres touches ;
- dans les cases de la proposition, les touches restent fixes : Entrée valide, Ctrl+Entrée bloque, Espace et Tab passent à la case suivante ;
- si la touche est déjà utilisée, l'application le signale et propose de remplacer ou d'annuler ;
- les combinaisons que le navigateur ou Windows ne laissent pas intercepter (par exemple Ctrl+W, Alt+F4, F11, F12), ainsi qu'Échap et Tab (fermeture des fenêtres, passage d'une case à l'autre), sont refusées avec un message ;
- un bouton « Rétablir les touches par défaut », en haut de l'onglet, au-dessus de la ligne des messages et de la liste ;
- l'aide-mémoire affiché à l'écran opérateur montre toujours les touches réellement actives.

---

## 12. Sauvegarde, sécurité et journal

- **Fichier d'émission :** « Enregistrer l'émission » crée un fichier `.json` qui contient toutes les chansons, la conduite, les candidats, les scores, les jokers restants et les préférences ; nom proposé : « nom de l'émission AAAA-MM-JJ.json ». « Ouvrir une émission » le recharge, après confirmation si une émission est déjà là (la chanson en cours est déchargée). Le format comporte un numéro de schéma (`"schema": 1`) ; un fichier d'une autre application ou d'un schéma inconnu est refusé avec un message.
- **Sauvegarde automatique** dans le navigateur à chaque action, y compris la frappe pas encore validée dans les cases : après un rechargement accidentel ou un plantage, l'application propose « Reprendre là où on en était ? » (émission, chanson en cours à son étape, cases, historique de « Annuler », « Noir »). « Nouvelle émission » repart à vide (l'ancienne sauvegarde est gardée de côté dans le navigateur). Les écrans de sortie retrouvent seuls l'affichage en cours. Pendant la saisie, le curseur revient dans la case où l'on tapait : Ctrl+Z y agit sur la frappe, comme avant le rechargement (retour d'essai 0.6.0).
- **« Nouvelle émission »** (bandeau, retour d'essai 0.6.0) : la conduite, les candidats, les scores et les jokers repartent à zéro ; les préférences et le journal sont gardés. Si l'émission en cours n'est dans aucun fichier, la confirmation propose « Enregistrer d'abord ».
- Un rappel s'affiche si l'émission a été modifiée depuis le dernier enregistrement du fichier : point orange sur « Enregistrer l'émission ».
- Aucune fenêtre bloquante du navigateur (`alert`, `confirm`) : les confirmations s'affichent dans la page.
- Fonctionnement continu pendant 4 heures sans ralentissement.
- **Journal :** chaque événement est horodaté avec l'heure du PC (chanson lancée, passage à trou, joker utilisé, proposition bloquée, résultat). Export en `.csv` pour retrouver les moments clés au montage : séparateur point-virgule, encodage UTF-8 avec BOM (accents corrects dans Excel en français), heure au format `HH:MM:SS.mmm`. Conseil de tournage : caler le timecode des caméras sur l'heure du jour du PC pour que le journal donne directement les points d'entrée.
  - Événements notés (lot 6) : chanson chargée, chanson lancée, première ligne (après l'intro), passage à trou, saisie de la proposition, joker « 2 mots » (mots révélés), joker « 2 propositions », version choisie, proposition bloquée (mots), débloquée, résultat révélé (bonne réponse et points, ou mauvaise réponse), correction affichée, annulation, chanson rejouée, chanson arrêtée, « Noir », scores à l'antenne, scores remis à zéro, jokers réinitialisés, étapes du choix du thème (3.2.2), émission enregistrée ou ouverte, reprise après rechargement. Les simples changements de ligne ne sont pas notés.
  - Colonnes du `.csv` : Date ; Heure ; Chanson ; Candidat (en jeu) ; Événement ; Détail.
  - Bouton « Journal » du bandeau : les 15 derniers événements, « Exporter le journal (.csv) », « Vider le journal » (avec confirmation). Le journal est gardé dans le navigateur (5000 derniers événements), il ne fait pas partie du fichier d'émission.

---

## 13. Règles à tester automatiquement

1. Import `.txt` : bonnes lignes, bons mots, bon passage à trou, fausses propositions lues ; fichiers invalides refusés avec un message qui donne la ligne.
2. Affichage des `_` : `soir` → `____` ; `j'ai` → `_'__` ; `peut-être,` → `____-____` ; `été` → `___`.
3. Comparaison : `J'AI` = `j’ai` ; `toi,` = `toi` ; `coeur` = `cœur`, `ete` = `été`, `jai` = `j'ai` et `peutetre` = `peut-être` en mode tolérant, mais pas en mode strict.
4. Case vide = mot faux ; tous les mots justes = « Bonne réponse » ; un seul faux = « Mauvaise réponse ».
5. Une bascule manuelle juste ou faux l'emporte sur le calcul.
6. Joker « 2 mots » : révèle les 2 premiers mots vides, décrémente le compteur, indisponible à 0 ou si le trou compte 2 mots ou moins ; annulation = joker rendu.
7. Joker « 2 propositions » : 2 versions dont la bonne, ordre fixe après tirage, indisponible sans fausse proposition ; le choix remplit les cases.
8. Une fausse proposition qui n'a pas le même nombre de mots que le passage à trou est refusée par l'éditeur.
9. « Rejouer la chanson » : avec « Rendre les jokers », le compteur revient à sa valeur d'avant la chanson ; avec « Garder les jokers consommés », il ne change pas.
10. Scores : tout ou rien, valeur saisie pour « La même chanson », points retirés par « Annuler », chanson rejouée comptée une fois, ajustement, remise à zéro (10.1).
11. Sélection dans la conduite : Maj+clic donne toutes les chansons entre deux, dans l'ordre affiché et avec le filtre de thème (3.1).
12. Plusieurs passages à trou (lot 8) : acceptés à l'import et dans l'éditeur ; un seul jeu pour tous les mots cachés (tout ou rien) ; pendant le jeu, seules les lignes qui ont des mots cachés s'affichent ; une ligne en clair entre deux passages garde sa ponctuation et l'étape « Défilement » (4.1, 5).
13. Habillage (lot 8) : réglages du cadre ramenés dans leurs bornes ; images refusées (vidéo, plus de 1,5 Mo, plus de 1920 × 1080) ; styles des couches (couleur unie, étirer, ajuster, bords préservés, filet, halo) ; images dans le fichier d'émission ; image rejouée par le serveur aux écrans qui arrivent (3.2.1).
14. Scores et noms des candidats (lot 8, 0.8.2) : deux cadres de score et deux cartouches de nom ; anciennes préférences reprises ; positions gardées dans l'image ; déplacement d'un candidat seul ou des deux ensemble (écart gardé, arrêt commun au bord) ; aimantation à la grille ; styles aucun, couleur, image (coins réduits pour un cadre bas) ; prompteur : les scores ne remplacent qu'un écran vide ou le titre ; touche N par défaut (3.2, 3.2.1, 10.1).
15. Polices de l'incrustation (lot 8, 0.8.3) : police de Paroles en gras par défaut (anciennes préférences inchangées) ; format reconnu par les premiers octets (TTF, OTF, WOFF, WOFF2 ; collection et image renommée refusées) ; 2 Mo et 8 polices au plus ; nom d'une police installée nettoyé avant d'entrer dans le style ; police retirée de la liste : retour à celle de Paroles ; polices importées dans le fichier d'émission (3.2.1).
16. Choix du thème (lot 8, 0.8.4 à 0.8.7) : manches préparées (clés `manche` et `points`, proposition d'une manche, enregistrement dans l'émission et son fichier, manche abîmée oubliée, commandes `manche1` et `manche2`) ; année lue et écrite dans le `.txt` ; proposition par défaut (4 thèmes, 20 à 50 points) ; vérification de la préparation (4 thèmes différents, points permis, 2 chansons différentes et connues) ; avertissement sur le nombre de mots selon les points ; étapes possibles et impossibles, « Étape précédente », touches 1 à 4 selon l'étape ; thème joué au retrait après le choix de la chanson, plus désignable, grisé, « Remettre en jeu » et clic droit ; tour des candidats ; points et candidat mis « En jeu » ; chanson choisie chargée ; état repris après rechargement (ancien choix à 3 thèmes oublié) ; places des thèmes (préférences de la 0.8.4 reprises) et des chansons dans l'habillage ; encart (texte, place, bouton, touche P) ; fichiers Mac Roman ; commandes du Stream Deck pour toutes les actions des raccourcis (3.2.2).
17. Finale et candidats de la manche (lot 9, 0.9.0) : candidats à l'écran (1 et 2 par défaut, 3 et 4 en manche 2 s'il y en a 4, retour aux candidats 1 et 2 si le choix n'est plus valable, gardés dans le fichier) ; candidat du tour de la manche ; scores à l'écran des 2 candidats de la manche ; « Finale » à la place de « La même chanson », ancien code relu ; chansons du thème « Finale » ; finalistes proposés (gagnant de chaque manche, ordre par points, égalités signalées ; 2 ou 3 candidats : candidats 1 et 2) ; vérification (chanson, 2 finalistes différents, valeur positive ou nulle) ; commencer (1er finaliste en jeu, valeur, finalistes à l'écran, chanson remise « à venir ») ; 2e finaliste seulement après le résultat du 1er, son résultat et ses jokers gardés ; scores avec les points de la finale ; « Garder les points des manches » décoché ; terminer ; préparer à nouveau et « Remettre les scores à zéro » ; finale gardée dans le fichier, finale abîmée oubliée ; commandes `finale`, `finaleSecond`, `finaleFin`.

---

## 14. Lots de développement et recette

| Lot | Contenu | Validation |
|:---|:---|:---|
| 1 | Modèle de données, import/export `.txt`, découpage en mots, `_`, comparaison, tests de la section 13 (règles 1 à 5 et 8) | Tous les tests passent |
| 2 | Écran opérateur : conduite, éditeur de chansons, défilement des lignes | Une chanson tapée dans l'éditeur se déroule à l'écran opérateur, à la souris et au clavier |
| 3 | Écrans de sortie prompteur et incrustation, plein écran, « Noir », resynchronisation | 2 écrans de sortie suivent l'opérateur sans décalage visible |
| 4 | Saisie, blocage, révélation, correction, statut | Scénarios tout juste, partiellement faux et cases vides conformes |
| 5 | Jokers « 2 mots » et « 3 propositions », compteurs par candidat, « Rejouer la chanson » avec choix sur les jokers, tests 6, 7 et 9 ; demandes du formateur : fichier à lancer `Paroles-app.html`, sélection, suppression et export de plusieurs chansons, « Finale » retirée | Jokers conformes aux sections 7 et 10 |
| 6 | Préférences, raccourcis modifiables, sauvegarde automatique, fichier d'émission, journal | Rechargement en pleine chanson sans perte ; raccourci modifié actif et conservé |
| 7 | Mode serveur local (section 2.1) et application à installer (section 2.2) : `Paroles-Setup.exe`, sessions partagées qui se reconnaissent sur le réseau, écrans de sortie sur d'autres postes, sources navigateur d'OBS à fond transparent, adresses d'action pour le Stream Deck (Companion) | Deux postes du réseau de la régie synchronisés ; une source OBS transparente ; une action déclenchée depuis le Stream Deck |
| 8 | Retours des étudiants après l'essai de la 0.7.2 (décision du 14 décembre 2026) : plusieurs passages à trou dans une chanson ; habillage de l'incrustation aux couleurs des cartons des étudiants (violet, contour blanc, halo, leur police) ; scores en blanc dans les cadres violets ; choix des thèmes (4 par manche depuis le dossier de la production, 0.8.5) puis des 2 chansons à l'écran, avec animation ; encart points et mots manquants | Chanson à deux passages jouée de bout en bout ; incrustation conforme à la charte des étudiants ; choix d'un thème et d'une chanson à l'écran |
| 9 | Finale du conducteur de la production (chanson imposée, second finaliste seulement si besoin), qui remplace « La même chanson » (décision du 17 décembre 2026) ; 4 candidats, 2 par manche, et candidats de la manche à l'écran (décision du 18 décembre 2026) ; réalisé dans la 0.9.0, réglages de la finale en attente des réponses de la production ; joker « 2 propositions » (réponse de la production du 18 décembre 2026) dans la 0.9.1 | Selon le temps disponible |

**Recette finale sur le PC d'exploitation :**

- le dossier copié depuis une clé USB fonctionne hors ligne ;
- 8 chansons saisies ou importées, une émission complète jouée de bout en bout avec les deux jokers, sur 2 écrans de sortie en plein écran ;
- test de panne : fermeture d'un écran de sortie, rechargement de l'écran opérateur ;
- 4 heures de fonctionnement continu.

---

## 15. Livrables

- Le dossier de l'application (`Paroles-app.html` et ses ressources), prêt à copier.
- Un fichier `LISEZMOI.md` : lancement, ouverture des écrans de sortie, déroulé d'une chanson, jokers, raccourcis, format des fichiers `.txt`.
- 2 chansons d'exemple aux paroles inventées (aucune parole protégée dans le dépôt).
- Les tests automatisés et la commande pour les lancer.
- **Pack de livraison à chaque version** (décision du formateur du 10 décembre 2026, sur le modèle de SynthéGen) : release GitHub `vX.Y.Z` marquée « latest », publiée par la CI, avec des liens fixes vers l'installeur (`…/releases/latest/download/Paroles-Setup.exe`), le pack (`…/Paroles-Pack.zip`) et la page web de secours (`…/Paroles-Secours-page-web.zip`). Le pack contient le dossier `Paroles-X.Y.Z` : installeur, mode d'emploi PDF avec captures d'écran, protocole de test PDF à remplir (OK / NOK, remarques, synthèse et décision, fiches d'anomalie) et document de suggestions PDF à remplir (limites connues, pistes d'amélioration à prioriser, fiches de suggestion, retour d'expérience). Mêmes types de documents, même précision et même mise en page que le pack de SynthéGen.
- Lot 7 : le fichier d'installation `Paroles-Setup-X.Y.Z.exe` (artefact `Paroles-Setup-Windows` de la CI), le lanceur de secours `Lancer-Paroles-serveur.cmd` et, dans le `LISEZMOI.md`, l'installation, les sessions partagées, la mise en route du mode serveur (pare-feu, liens à ouvrir), la configuration de la source OBS et celle de Companion pour le Stream Deck.

---

## 16. Décisions prises après la lecture du cahier des charges (27 novembre 2026)

Réponses du formateur aux questions de l'étape 1, déjà reportées dans les sections concernées.

| N° | Sujet | Décision |
|:---|:---|:---|
| 1 | Lignes après le trou | Autorisées, au choix de l'opérateur ; le défilement s'arrête au trou jusqu'à la révélation (sections 3.3, 4.1, 5) |
| 2 | Mots non marqués dans le trou | Affichés en clair, sans case ; une ligne non marquée entre deux lignes marquées = erreur (4.1, 4.2) ; depuis le lot 8, elle sépare deux passages, permis |
| 3 | Crochets | Fermés sur la même ligne ; refusés au milieu d'un mot, avec le numéro de ligne (4.2) |
| 4 | Affichage de la saisie à la révélation | Toutes les lignes du trou ensemble, sans ligne suivante (5) |
| 5 | Titre et « Commencer » | Titre + artiste ; ligne 1 visible et ligne 2 atténuée (5) |
| 6 | Entrée pendant la saisie | Case suivante ; bloquer par le bouton ou Ctrl+Entrée (6, 11.1) |
| 7 | Ctrl+Z dans une case | Annule la frappe ; ailleurs, annule la dernière action (6, 11.1) |
| 8 | Flèches haut et bas | Actives seulement aux étapes « Chanson chargée » et « Révélé » ; changement de chanson en cours avec confirmation (11.1) |
| 9 | « Annuler la dernière action » | Toutes les actions de jeu, pas lettre par lettre, limité à la chanson en cours (3.3) |
| 10 | Deux jokers sur une chanson | Permis dans la limite des compteurs (7.3) |
| 11 | Joker « 2 mots » avec moins de 2 cases vides | Complète avec les premières cases remplies non verrouillées (7.1) |
| 12 | « 2 mots » puis « 2 propositions » | Mots révélés identiques dans A et B ; le choix ne remplit que les cases non verrouillées (7.2) |
| 13 | Contenu de A et B | Seulement la suite des mots du trou (7.2) |
| 14 | Correction après « 2 propositions » | Possible avant le blocage (7.2) |
| 15 | Catégorie, points, thème, note | Un champ catégorie qui donne les points ; champs thème et note ; clés `theme` et `note` dans le `.txt` (4.1, 4.2) ; depuis la 0.4.2, les points se choisissent au moment de jouer et le thème classe la conduite |
| 16 | Nombre de candidats | 1 à 4, 2 par défaut (10, 11) ; depuis la 0.4.2, le candidat se choisit au moment de jouer, plus dans le `.txt` |
| 17 | ORCHESTRE / PLAYBACK | Simple information pour l'opérateur (4.1) ; supprimé en 0.4.2 à la demande du formateur |
| 18 | Apostrophe et trait d'union manquants | Acceptés en tolérant, refusés en strict ; ligatures comme les accents (9.1, 13) |
| 19 | Incrustation | Bandeau toujours sur fond opaque réglable ; mélangeur Sony MVS-3000A (2, 3.2) |
| 20 | « Noir » sur l'incrustation | Fond d'incrustation seul, sans bandeau (3.2) |
| 21 | Contenu du prompteur | Le même que l'incrustation, en gros caractères (3.2) |
| 22 | Taille de l'écran opérateur | Utilisable dès 1366 × 768 (2) |
| 23 | Journal `.csv` | Point-virgule, UTF-8 avec BOM, `HH:MM:SS.mmm` (12) |
| 24 | Numérotation de la section 13 | Règles remises dans l'ordre, sans changement (13) |
| 25 | Police | Atkinson Hyperlegible, SIL OFL 1.1 (2) ; depuis la 0.8.3, police de l'incrustation au choix : importée ou installée sur le PC (3.2.1) |
| 26 | Nom de l'émission et éléments affichés | Nom réglable, « Paroles » par défaut ; chaque élément affiché s'active ou se désactive dans les préférences (3.1, 11) ; depuis la 0.6.2, le nom appartient à l'émission et vaut « Émission JJ/MM » à chaque nouvelle émission |
| 27 | Livraison | Une pull request par lot, fusionnée par le formateur, puis test sur son PC (0) |

Précision ajoutée pendant le lot 1 : un signe de ponctuation isolé entre deux espaces n'est pas un mot (4.3).

Retour du formateur après l'essai de la version 0.5.0 (29 novembre 2026), traité dans la 0.5.1 :

- joker « 2 mots » : cocher un 3e mot décoche automatiquement le plus ancien, pour n'avoir jamais plus de 2 mots cochés (7.1) ;
- validés : version, joker « 3 propositions », « Annuler » d'un joker, « Rejouer la chanson », jokers par candidat, « Réinitialiser les jokers », sélection, suppression et export de plusieurs chansons.

Lot 6 validé par le formateur le 5 décembre 2026 (version 0.6.3).

Précisions ajoutées pendant le lot 7 (mode serveur local, 2.1) :

- lanceur `Lancer-Paroles-serveur.cmd` et dossier `serveur` ; le `.exe` en un seul fichier est en attente de la décision du formateur ;
- un seul pilote, « Prendre la main » avec confirmation, délai de 10 secondes au rechargement du pilote ;
- sources OBS ou vMix : paramètre `&fond=transparent` ;
- commandes du Stream Deck : liste des actions, bloquées pendant qu'une fenêtre est ouverte ;
- page `/aide-serveur`, repère « Mode serveur » dans le bandeau ;
- préférences et sauvegarde propres à l'adresse ouverte : toujours le même lien sur le PC hôte.

Décision du formateur du 5 décembre 2026 (lot 7, version 0.7.1) : parmi les solutions proposées pour remplacer le `.exe` refusé, il choisit une application à installer par un seul fichier sur tous les postes, avec un hôte choisi au lancement et des postes qui se reconnaissent sur le réseau, « à la manière de la session collaborative d'AV Diagram » : application de bureau Electron, page web gardée en secours (0, 2.1, 2.2, 14, 15). Précisions :

- accueil à trois choix (travailler seul, créer une session, rejoindre une session) ;
- reconnaissance par diffusion UDP sur le port 41234, nom du PC hôte affiché ;
- rôles d'un poste qui rejoint : écran de sortie 1, écran de sortie 2 (en plein écran sur le moniteur choisi) ou écran opérateur de secours ;
- installation sans droits d'administrateur ; pare-feu à autoriser en « Réseaux privés » sur chaque poste.

Décision du formateur du 10 décembre 2026 (version 0.7.2) : à chaque livraison, un pack sur le modèle de celui de SynthéGen (installeur, mode d'emploi PDF, protocole de test PDF à remplir, document de suggestions PDF), avec les liens « latest » de l'installeur et du pack (15). Les documents sont fabriqués par la CI depuis le dépôt (`docs/pack/`) ; l'installeur prend le nom `Paroles-Setup-X.Y.Z.exe`.

Décisions du formateur du 18 décembre 2026, après la réponse écrite de la production (PDF du 18 décembre 2026, hors dépôt), réalisées dans la 0.9.1 :

- **joker « 2 propositions »** : la production demande **une seule** fausse proposition par joker ; le joker « 3 propositions » devient « 2 propositions » (la vraie et la fausse, A et B) ; la clé `faux2` n'est plus demandée ni contrôlée (4.1, 4.2, 7.2) ;
- **points des thèmes** de la production : manche 1 Disney 20, Youtubeurs 30, GP 40, Tata Véro 50 ; manche 2 Dessins animés 20, Musiques de film 30, Années 2010 40, Connais vite fait 50 ; un seul passage à trou par chanson ; reportés dans les `.txt` des chansons (hors dépôt), sans changement de l'application ;
- **nouvelle finale** annoncée par la production (aller jusqu'au bout de la chanson, un mot = un point, le plus loin gagne, compteurs remis à zéro) et **chansons de finale sans mots à trouver** : en attente du règlement complet de la production ; la finale de la 0.9.0 reste en place d'ici là ;
- **nombre de jokers par candidat** : toujours sans réponse de la production (réglable, 1 et 1 par défaut).

Décisions du formateur du 18 décembre 2026, réalisées dans la 0.9.0 (lot 9, « Préparer la finale » demandé « en attendant » les réponses de la production) :

- **4 candidats** : d'après le conducteur, la manche 2 se joue avec 2 autres candidats ; manche 1 : candidats 1 et 2, manche 2 : candidats 3 et 4 ; finalistes : celui qui a le plus de points dans chaque manche ; à l'écran, seulement les 2 candidats de la manche, puis les 2 finalistes (10) ;
- **valeur de la finale et points des manches** : réglables dans « Préparer la finale » (valeur, « Garder les points des manches »), en attendant la réponse de la production (10, 10.1) ;
- **2e finaliste** : c'est l'opérateur qui décide qu'il chante (bouton et commande Stream Deck), pas de règle automatique tant que la production n'a pas donné la règle exacte (10) ;
- **« La même chanson »** est remplacée par « Finale » dans les points en jeu ; les anciennes émissions qui l'utilisaient sont lues comme « Finale » (10, 10.1).

Décisions du formateur des 17 et 18 décembre 2026, réalisées dans la 0.8.7 :

- **manches préparées à l'avance** (proposition retenue parmi trois pistes « en attendant » les réponses de la production) : les 2 manches du conducteur préparées avant le tournage, gardées dans le fichier d'émission, puis préparées d'un clic le jour J (« Manche 1 », « Manche 2 », commandes `manche1` et `manche2`) ; la manche et les points de chaque chanson viennent des clés `manche` et `points` du `.txt` (3.2.2, 4.2) ;
- **images de l'équipe des visuels** reçues le 17 décembre 2026 (fond, cadres des thèmes, des chansons, des joueurs, des scores, de la finale ; police attendue) : le 4e cartouche des thèmes, plus haut que les autres sur les maquettes, est un oubli ; le cartouche du thème choisi garde la taille des autres thèmes ; l'équipe des visuels adapte ses maquettes pour que les caméras, les noms et les scores soient au même endroit sur tous les écrans, et fournit le bandeau des paroles et l'encart (mail du formateur du 17 décembre 2026).

Décisions du formateur du 17 décembre 2026 (suite), réalisées dans la 0.8.6 :

- **thème joué** : il reste **grisé** à l'écran (réponse à la question laissée ouverte) ; si besoin, par exemple pour refaire une prise, un **clic droit** sur le thème joué dans le panneau « Choix du thème » le remet en jeu (en plus du bouton « Remettre en jeu ») ;
- **2e fausses propositions** (joker « 3 propositions ») : en réflexion à la production ; le formateur leur transmet la liste précise de ce dont Paroles a besoin pour chaque chanson (mail du 17 décembre 2026, hors dépôt).

Décisions du formateur du 17 décembre 2026, après la lecture du dossier partagé de la production (conducteur, points par thème, chansons, maquettes des cartons), réalisées dans la 0.8.5 sauf la finale :

- **le dossier de la production est prioritaire** : « Paroles doit correspondre à leur dossier » ; c'est à l'application de s'adapter à leurs décisions ;
- **manche à 4 thèmes**, avec leurs points (20, 30, 40, 50), choisis à tour de rôle par les 2 candidats ; un thème joué ne peut plus être choisi ; il reste à l'écran, grisé, en attendant la réponse de la production (le faire disparaître est un réglage simple) ; le choix des thèmes et des chansons se fait entièrement dans Paroles, avec le système d'habillage réglable déjà créé (3.2.1, 3.2.2) ;
- **points en jeu** pris du thème choisi ; **nombre de mots à trouver** selon les points (table « POINTS THEME » : 3, 5, 6, 8 mots) contrôlé par un avertissement, sans bloquer, car la production finalise encore les textes et les trous ;
- **encart « points + mots manquants »** demandé par la production, affiché par Paroles sur l'incrustation (3.2.2) ;
- **finale du conducteur** (chanson imposée ; le finaliste qui a le plus de points commence ; le second ne chante que si le premier n'a pas assez de points pour gagner) : elle **remplace « La même chanson »** au lot 9 ; ses détails attendent les réponses de la production (mail du formateur du 17 décembre 2026 : sens de la ligne « JOKER » des fichiers, jokers du jeu, mots à trouver, valeur de la finale) ;
- réponses du formateur aux 6 questions sur « La même chanson » (avant ce remplacement), gardées pour mémoire : la proposition du 1er candidat n'apparaît pas à l'écran pendant que le 2e chante et reste en mémoire ; jokers permis ; 2 encadrés distincts avec le nom de chaque candidat ; égalité : une autre chanson aux mêmes points ; seul le gagnant marque, la valeur venant de « Valeur » ; le 2e joue même si le 1er a tout bon ;
- **fichiers des chansons** : les 18 chansons retenues par la production sont converties au format `.txt` de Paroles (titre, artiste, année, thème, mots à trouver repris du gras ou de la couleur des documents, joker de la production en fausse proposition 1) **hors du dépôt** (paroles protégées) ; le formateur complète le reste à la main ; Paroles lit désormais aussi les `.txt` en Mac Roman (4.2) ;
- les maquettes de l'équipe graphique sont les cartons déjà connus (cartons des étudiants et de l'équipe des visuels) ; la réponse de l'équipe des visuels sur ses fichiers est attendue.

Retours du formateur et des étudiants après l'essai de la version 0.7.2 (14 décembre 2026), lot 8 ; « La même chanson » passe au lot 9 (14) :

- **plusieurs passages à trou** dans une même chanson, même s'ils ne se suivent pas : choix « a » du formateur, une seule proposition pour l'ensemble des mots cachés (tout ou rien, jokers et fausses propositions sur l'ensemble) ; pendant le jeu, les écrans ne montrent que les lignes qui ont des mots cachés (4.1, 4.2, 5) ; réalisé dans la 0.8.0 ;
- **habillage de l'incrustation** aux couleurs des cartons des étudiants : cartouche violet, contour blanc avec léger halo, même police ; pas de grand fond violet étoilé, le fond d'incrustation reste celui des préférences ; seul l'écran d'incrustation change, le prompteur reste en noir et blanc, bien lisible pour le candidat (3.2) ; en attente de la charte graphique précise (police et son fichier, couleurs des textes, fichiers des cadres, positions communes à tous les cartons) demandée au formateur des étudiants chargés des visuels ;
- **habillage par couches** (proposition du formateur, même jour) : le cadre est un fichier image fourni par l'équipe graphique, posé sous le texte, avec ajustement (étirer, ajuster, bords préservés) et bord réglable (filet, halo, les deux) ; à la demande du formateur, les possibilités sont restreintes pour la fluidité et la stabilité sur un PC modeste : pas de vidéo, image de 1,5 Mo au plus (3.2.1, 11) ; réalisé dans la 0.8.1 pour le bandeau des paroles, avec un cadre d'essai ;
- **scores** : le chiffre en blanc dans les cadres violets des cartons, dessinés par l'application (position réglable, cadre désactivable si le carton est déjà dessous), candidat 1 à gauche, candidat 2 à droite ; les noms vont dans les bandeaux jaunes des cartons (10.1) ; positions selon la charte ;
- **Paroles s'adapte à la charte** (précision du formateur, même jour) : on ne demande à l'équipe des visuels que sa charte graphique et ses fichiers image avec couche alpha ; dans Paroles, le bandeau des paroles, les scores et les noms des candidats ont chacun un style au choix (aucun, couleur de fond et contour, image avec transparence) et une position X et Y réglable en voyant le rendu de l'incrustation, « un peu comme dans DaVinci Resolve », pour s'adapter à d'autres cartons en déplaçant simplement les éléments ; scores et noms affichables à la demande, chacun avec son bouton et son raccourci (S et N) ; 2 candidats pour l'instant ; chaque score (et chaque nom) se déplace seul ou les deux ensemble ; une grille au choix pour placer précisément ; réalisé dans la 0.8.2, avec en plus le carton de référence sous l'aperçu, le glisser aimanté et l'essai en direct (3.2, 3.2.1, 10.1, 11, 11.1) ;
- **choix des thèmes** : en régie, l'opérateur choisit 3 thèmes et 2 chansons par thème, puis envoie à l'écran ; les 3 thèmes s'affichent un par un ; le thème désigné par le candidat passe en surbrillance, les deux autres deviennent légèrement transparents ; on attend la validation du candidat : le thème choisi clignote un court instant, les deux autres disparaissent, il monte en haut et les 2 cartouches de chanson (titre, « Artiste - année ») arrivent dessous ; l'opérateur clique sur la chanson choisie, qui est chargée dans le jeu, prête pour « Afficher le titre » ; une année par chanson (clé `annee` du `.txt`, case « Année » de l'éditeur) ; validé par le formateur le 16 décembre 2026 et réalisé dans la 0.8.4, avec les cartouches des thèmes et des chansons dans l'onglet « Habillage », les touches T, 1, 2, 3, V et les commandes du Stream Deck (3.2.2, 11.1) ; passé à 4 thèmes par manche dans la 0.8.5 (décision du 17 décembre 2026) ;
- **Stream Deck** (décision du formateur du 16 décembre 2026) : on développe pour le Stream Deck : chaque nouvelle action reçoit une commande (`…/action/<nom>`) en plus de son bouton et de son raccourci (2.1) ; les essais d'endurance sont faits plus tard, le développement des lots continue ;
- **police** (demande du formateur du 16 décembre 2026, en attendant la réponse de l'équipe des visuels) : choisir la police de l'incrustation et importer des fichiers de police, « comme dans Office ou la suite Adobe » ; réalisé dans la 0.8.3 pour le bandeau des paroles, les scores et les noms, avec gras, italique et polices installées sur le PC (3.2.1, 11) ;

Lot 7 validé par le formateur le 15 décembre 2026 (mode serveur local, application de bureau, sessions partagées, pack de livraison).

Retours du formateur après l'essai de la version 0.6.2 (5 décembre 2026), traités dans la 0.6.3 :

- « Rétablir les touches par défaut » en haut de l'onglet « Raccourcis », au-dessus de la ligne réservée aux messages (11.1) ;
- plus d'indication de touche (F1, F2, S) sur les boutons du bandeau et sur « Afficher les scores » : elles ne suivaient pas les raccourcis modifiés ; l'aide-mémoire les montre (3.3) ;
- « Annuler la dernière action » pendant la saisie n'efface plus ce qui est tapé : annuler une validation remet les écrans à la proposition d'avant, les cases gardent leurs mots, repérés comme non validés (3.3) ;
- validés : nom « Émission JJ/MM », préférences, raccourci modifié et conservé, reprise après rechargement, fichier d'émission, journal.

Retour du formateur après l'essai de la version 0.6.1 (30 novembre 2026), traité dans la 0.6.2 :

- le nom de l'émission n'est plus une préférence du PC : il appartient à l'émission (enregistré avec elle) ; chaque nouvelle émission, par le bouton ou par « Nouvelle émission » au rechargement, s'appelle « Émission JJ/MM » (jour et mois du PC), modifiable dans « Préférences » (11, décision 26) ; dans un nom de fichier, la barre oblique devient un tiret (« Émission 16-01 2027-01-16.json ») ;
- validés : version, reprise avec le curseur dans la case, « Nouvelle émission ».

Retours du formateur après l'essai de la version 0.6.0 (30 novembre 2026), traités dans la 0.6.1 :

- bouton « Nouvelle émission » dans le bandeau (3.1, 12) ;
- après « Reprendre », le curseur revient dans la case où l'on tapait : Ctrl+Z annule alors la frappe, comme avant le rechargement, au lieu de revenir à l'étape précédente du jeu (12) ;
- F13 à F24 n'existent pas sur les claviers : elles sont réservées au Stream Deck ; au clavier, choisir d'autres touches (11.1) ;
- validés : version, préférences, raccourci modifié conservé après F5, reprise, fichier d'émission, journal. Essais avec le Stream Deck reportés à la fin du développement.

Lot 5 validé par le formateur le 30 novembre 2026 (version 0.5.1).

Précisions ajoutées pendant le lot 6 :

- fenêtre « Préférences » à quatre onglets, appliquée à « Enregistrer » ; préférences gardées dans le navigateur et dans le fichier d'émission (11) ;
- taille du texte fixe : 50 à 150 % de la taille normale, les écarts entre lignes suivent (11) ;
- raccourcis : « Changer », « Ajouter », retrait d'une touche ; Échap et Tab refusés comme raccourcis ; touches des cases de la proposition fixes ; F13 à F24 pour le Stream Deck (11.1) ;
- sauvegarde automatique avec la frappe non validée ; question « Reprendre là où on en était ? » ; « Ouvrir une émission » dans le bandeau ; rappel par un point orange (3.1, 12) ;
- liste des événements du journal, colonnes du `.csv`, bouton « Journal » (12).

Décision du formateur du 30 novembre 2026 (à la demande du formateur en technique vidéo) :

- **mode serveur local** ajouté au cahier des charges, en plus du mode autonome : synchronisation de plusieurs postes (un seul pilote, les autres en affichage seul), sources navigateur d'OBS à fond transparent (key et fill par la DeckLink), commandes du Stream Deck par Bitfocus Companion (0, 2, 2.1) ;
- le PC hôte n'est pas encore choisi ; réseau de la régie : IP fixes en 172.23.0.xxx, masque 255.255.255.0, passerelle 172.23.0.254, même VLAN (2.1) ;
- ce mode devient le lot 7, juste après le lot 6 ; « La même chanson » passe au lot 8 (14).

Retour du formateur après l'essai de la version 0.5.1 (30 novembre 2026) : joker « 2 mots » (choix des mots, un 3e mot décoche le plus ancien, 2 mots obligatoires) et export de plusieurs chansons sous Chrome validés.

Lot 4 validé par le formateur le 29 novembre 2026 (version 0.4.4), avec ces décisions pour le lot 5 :

- le fichier à lancer s'appelle `Paroles-app.html` au lieu de `index.html` (0, 15) ;
- conduite : sélection de plusieurs chansons (clic, Maj+clic, Ctrl+clic), pour supprimer ou exporter plusieurs chansons d'un coup ; export dans un dossier, un `.txt` par chanson ; les boutons d'une seule chanson se grisent (3.1) ;
- « Finale » est retirée des points en jeu ; « La même chanson » est gardée, avec le système d'affrontement des candidats prévu au lot 7 (lot 8 depuis la décision du 30 novembre 2026) (10, 10.1, 14).

Précisions ajoutées pendant le lot 5 :

- les boutons de jokers sont à l'étape « Saisie », avec le nombre restant ; un bloc « Jokers de [candidat] » le rappelle à droite (3.1, 7.3) ;
- le joker « 2 mots » se confirme dans une fenêtre de la page où les 2 mots proposés sont cochés (7.1) ;
- les 3 versions du joker « 3 propositions » remplacent le passage à trou sur les écrans de sortie ; l'opérateur voit laquelle est la bonne (7.2) ;
- « Réinitialiser les jokers » est dans « Candidats et scores… » en attendant les préférences du lot 6 ; « Remettre les scores à zéro » rend aussi les jokers (10) ;
- « Rejouer la chanson » ne pose la question des jokers que si la chanson en a utilisé (10).

Retours du formateur après l'essai de la version 0.4.3 (29 novembre 2026), traités dans la 0.4.4 :

- le glisser-déposer de fichiers ou d'un dossier n'importait rien, sans message : sur une page ouverte par double-clic, Chrome et Edge refusent l'ancienne méthode de lecture des éléments déposés ; Paroles utilise la méthode récente, et toute difficulté de lecture est signalée (4.2) ;
- le menu « Points » d'« En jeu » n'a plus de choix « Non précisés » : il démarre sur 10 points (10.1) ;
- validés : version, chanson sans trou, « Monter » et « Descendre », scores à l'antenne, correction sans décalage ; le comptage des points fonctionne (le premier échec venait d'une erreur de manipulation).

Retours du formateur après l'essai de la version 0.4.2 (29 novembre 2026), traités dans la 0.4.3 :

- glisser-déposer d'un dossier entier : ses fichiers `.txt` sont importés (4.2) ;
- un `.txt` sans mots à trouver est importé pour être complété dans Paroles, avec une alerte à l'import et une pastille « sans trou » dans la conduite (4.1, 4.2) ;
- comptage des points de chaque candidat pour toute l'émission, tout ou rien ; « La même chanson » et « Finale » à valeur saisie à la main ; affichage des scores à l'antenne sur les deux écrans, à la demande de l'opérateur (1, 3.1, 3.2, 10.1, 11.1) ;
- à la correction, les mots ne se décalent plus : le mot faux réserve la place de son bon mot (9.2) ;
- précisions ajoutées : ajustement des scores à la main et remise à zéro ; une action de jeu retire les scores de l'antenne ; une chanson jouée seulement rechargée garde son résultat (10, 10.1).

Retours du formateur après l'essai de la version 0.4.1 (29 novembre 2026), traités dans la 0.4.2 :

- aucun statut à l'écran, ni « Bonne réponse », ni « Mauvaise réponse » : les couleurs des mots suffisent (9.3) ;
- le candidat et les points se choisissent d'abord (« En jeu »), indépendamment des chansons, puis la chanson à jouer (3.1, 10) ;
- plus de `candidat`, `categorie` ni `mode` dans le fichier `.txt`, ni de mode ORCHESTRE / PLAYBACK dans l'application (4.1, 4.2) ;
- conduite : toutes les chansons de l'émission, classées par thème, ordre choisi à la main dans un thème, filtre par thème ; « Importer un dossier » (3.1).

Retours du formateur après l'essai de la version 0.4.0 (28 novembre 2026), traités dans la 0.4.1 :

- candidat et points choisis dans la conduite, à part de la chanson ; noms des candidats modifiables ; l'éditeur n'a plus ces champs (4.1, 10) ;
- défilement libre après le passage à trou, sans attendre la proposition (5) ;
- la frappe de la proposition ne s'affiche pas en direct : Entrée la valide et l'affiche ; Ctrl+Entrée bloque (6, 11.1) ;
- R révèle tout le résultat (justes en vert, faux en rouge) ; Maj+R affiche la correction, en vert ; plus de délai de 1,5 s ni de révélation mot par mot (9.2, 11, 11.1) ;
- sortie key et fill : on reste sur une application HTML ; un logiciel tiers (OBS ou vMix) capture la fenêtre d'incrustation, la détoure et sort fill et key par la carte DeckLink ; Paroles propose dès maintenant un fond magenta de découpe et un texte d'aide qui disparaît seul (3.2, 11).

Lot 3 validé par le formateur le 28 novembre 2026 (version 0.3.2), avec cette réponse pour le lot 4 et cette demande nouvelle :

- de la saisie à la révélation, l'incrustation montre toutes les lignes du passage à trou : le bandeau s'agrandit le temps du jeu, puis reprend sa taille (5) ;
- demande du formateur en technique vidéo, acceptée : une sortie « découpe et remplissage » (key et fill) pour l'incrustation externe au mélangeur ; modalités à définir selon le matériel (carte Blackmagic DeckLink ou sorties de la carte graphique), voir `docs/etat-avancement.md`.

Précisions ajoutées pendant le lot 4 :

- « Saisir la proposition » est possible dès qu'une ligne du passage à trou est à l'antenne (6) ;
- la suggestion « Juste » / « Faux » de chaque mot est montrée à l'opérateur à partir du blocage, avec un bouton de bascule par mot (9.1) ;
- un mot juste révélé s'affiche avec son orthographe exacte (le bon mot), en vert (9.2) ;
- le statut s'affiche quand le dernier mot faux a été remplacé par le bon mot (9.3) ;
- après la révélation, « Ligne suivante » saute à la première ligne qui suit le trou ; « Chanson suivante » charge la chanson suivante de la conduite ; « Rejouer la chanson » arrive au lot 5 (3.3) ;
- la conduite affiche le résultat d'une chanson jouée : « jouée · bonne réponse » ou « jouée · mauvaise réponse » (9.3, 10).

Retours du formateur après l'essai de la version 0.3.1 (27 novembre 2026) :

- validés : ouverture et fermeture des écrans par les voyants, fondu du titre, « Arrêter la chanson », fluidité des effets ;
- prompteur conservé tel quel (la ligne chantée disparaît aussitôt) : l'effet « rouleau » envisagé pour le lot 4 est abandonné ;
- incrustation : la ligne à chanter seule, sans la suivante, centrée verticalement dans le bandeau (5, 11) ;
- choix de la couleur du fond d'incrustation : au lot 6, comme prévu.

Retours du formateur après le premier essai du lot 3 (27 novembre 2026) :

- voyants des écrans de sortie cliquables : ouvrir ou fermer chaque écran au choix (3.1) ;
- le double-clic sur un écran de sortie ne sélectionne plus de texte (3.2) ;
- après le titre, passage par un écran sans paroles (intro) avant la première ligne, avec un fondu (3.3, 5) ;
- défilement des paroles du bas vers le haut, ligne à chanter au milieu de l'écran, ligne suivante en dessous, plus petite et plus foncée (5) ;
- bouton « Arrêter la chanson » (3.3) ;
- la ligne qui vient d'être chantée n'est plus affichée au-dessus de la ligne à chanter, même pendant le défilement (5).

Précisions ajoutées pendant le lot 3 :

- aperçus des écrans de sortie placés côte à côte en bas de la zone centrale, pour laisser la place à la saisie et aux jokers à droite (3.1) ;
- voyants : fermé, ouvert en fenêtre (orange), ouvert en plein écran (vert) ; bouton « Ouvrir un écran de sortie » grisé quand les 2 écrans sont ouverts (3.1, 3.2) ;
- les touches frappées sur un écran de sortie sont transmises à l'écran opérateur (3.2) ;
- le texte des mots à trouver n'est jamais envoyé aux écrans de sortie avant la révélation : seuls les « _ » le sont (5).

Précisions ajoutées pendant le lot 2 :

- bouton « Charger » dans la conduite (un clic sélectionne, « Charger » ou un double-clic prépare la chanson pour le direct) (3.1) ;
- « Afficher le titre » fonctionne en bascule (un second clic masque le titre) ; « Ligne suivante » sur une chanson chargée équivaut à « Commencer » (5) ;
- une touche maintenue enfoncée ne répète pas l'action, pour ne jamais sauter plusieurs lignes par erreur (11.1) ;
- export `.txt` par la fenêtre « Enregistrer sous » de Chrome et Edge (4.2).
