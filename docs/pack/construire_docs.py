"""
Fabrique les trois documents PDF du pack de livraison de Paroles :
  - Paroles-X.Y.Z_Mode_d_emploi.pdf
  - Paroles-X.Y.Z_Protocole_de_test.pdf      (remplissable)
  - Paroles-X.Y.Z_Suggestions_ameliorations.pdf (remplissable)

Même type de documents, même précision et même mise en page que le pack de
SynthéGen (demande du formateur du 10 décembre 2026).

Usage : python docs/pack/construire_docs.py [dossier_de_sortie] [dossier_des_captures]
  - dossier de sortie : par défaut docs/pack/sortie (non suivi par git) ;
  - captures : par défaut docs/pack/captures, produites par
    « node docs/pack/captures.js ».
Nécessite reportlab (pip install reportlab==5.0.1).
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from charte import *  # noqa: E402,F401,F403
from charte import (CaseACocher, CasesLibellees, ChampTexte, Compteur, DocPack, Figures, LARGEUR_UTILE, MARINE,
                    FOND_LIGNE, GRIS_FILET, S, Table, TableStyle, code, construire, debut_couverture, encadre,
                    espace, etapes, h1, h2, P, PageBreak, CondPageBreak, KeepTogether, puces, sommaire, tableau)

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(os.path.dirname(ICI))
VERSION = json.load(open(os.path.join(RACINE, 'package.json'), encoding='utf-8'))['version']

PRODUIT = 'Paroles'
SOUS_TITRE_PRODUIT = 'Affichage des paroles et du jeu « N\'oubliez pas les paroles », en régie'
DEPOT = 'https://github.com/Herve-obe/Paroles'
LIEN_INSTALLEUR = DEPOT + '/releases/latest/download/Paroles-Setup.exe'
LIEN_PACK = DEPOT + '/releases/latest/download/Paroles-Pack.zip'
LIEN_SECOURS = DEPOT + '/releases/latest/download/Paroles-Secours-page-web.zip'


def lien(url):
    return '<link href="' + url + '" color="#1F3A5F">' + url + '</link>'


def nouveau_doc(cible, titre, sous_titre, nom_court, pied):
    return DocPack(cible, PRODUIT, SOUS_TITRE_PRODUIT, VERSION, titre, sous_titre, nom_court, pied)


# ===========================================================================
# 1. MODE D'EMPLOI
# ===========================================================================
def histoire_mode_d_emploi(captures):
    fig = Figures(captures)
    h = []
    h += [P('<b>Version du logiciel :</b> ' + VERSION, 'couverture'),
          P('<b>Public :</b> opérateurs de la régie, formateurs et étudiants BTS Audiovisuel', 'couverture'),
          P('<b>Plateformes :</b> Windows 10 / 11 64 bits (installeur) ; page web de secours dans Google Chrome ou '
            'Microsoft Edge, sans installation', 'couverture'),
          P('Ce document décrit l\'installation, la préparation des chansons, les écrans de sortie (prompteur et '
            'incrustation), le déroulé d\'une chanson (saisie, blocage, révélation, correction), les jokers, les '
            'scores, les préférences, la sauvegarde, les sessions partagées entre plusieurs postes du réseau, '
            'les sources OBS et vMix et le pilotage par Stream Deck.', 'couverture')]
    h += debut_couverture() + [PageBreak()] + sommaire() + [PageBreak()]

    # 1. Présentation -------------------------------------------------------
    h += [h1('1. Présentation'),
          P('Paroles pilote, depuis la régie, l\'affichage des paroles du jeu « N\'oubliez pas les paroles » recréé '
            'par les étudiants de BTS Audiovisuel (tournage pédagogique en condition du direct le 16 janvier 2027, '
            'sans public ni diffusion). Un candidat chante sur un orchestre ou un playback en lisant les paroles ; '
            'sur un passage de la chanson, les mots disparaissent et sont remplacés par des « _ » : il doit chanter '
            'les mots exacts. L\'opérateur saisit sa proposition, la bloque, puis révèle le résultat.'),
          P('<b>Vocabulaire utilisé dans ce document</b>', 'h3'),
          tableau(['Terme', 'Signification'], [
              ['Écran opérateur', 'La fenêtre de pilotage, en régie : conduite, chanson en cours, boutons d\'étape, proposition du candidat.'],
              ['Écran de sortie 1 (prompteur)', 'Ce que lit le candidat : fond noir, gros caractères, ligne à chanter au milieu, ligne suivante en dessous.'],
              ['Écran de sortie 2 (incrustation)', 'Bandeau en bas de l\'image, destiné au mélangeur vidéo (ligne à chanter seule, centrée).'],
              ['Conduite', 'Liste des chansons de l\'émission, classées par thème.'],
              ['Passage à trou', 'Les mots à trouver (entre crochets dans le fichier .txt), affichés « _ » à l\'écran.'],
              ['Proposition', 'Les mots chantés par le candidat, tapés par l\'opérateur : jaune (proposée), bleu (bloquée).'],
              ['Révélation', 'Mots justes en vert, faux en rouge ; la correction remplace ensuite les faux par les bons.'],
              ['Joker « 2 mots » / « 2 propositions »', 'Aides du candidat : 2 mots révélés, ou 2 versions A et B dont la bonne.'],
              ['Session partagée', 'Plusieurs postes du réseau reliés à un PC hôte qui pilote (application installée).'],
              ['Pilote', 'Le seul écran opérateur qui commande l\'émission ; les autres ne pilotent pas.'],
              ['Key / Fill', 'Découpe (transparence) et remplissage (image) de l\'incrustation, sortis par OBS ou vMix vers le mélangeur.'],
          ], [30, 70], premiere_gras=True),
          P('<b>Fonctions principales</b>', 'h3')]
    h += puces([
        'Préparation des chansons : import de fichiers .txt (un par chanson, ou un dossier entier, par glisser-déposer), '
        'éditeur intégré, marquage des mots à trouver à la souris, fausse proposition pour le joker.',
        'Défilement des lignes au rythme du chant, sur deux écrans de sortie synchronisés (prompteur et incrustation).',
        'Saisie de la proposition invisible à l\'antenne jusqu\'à sa validation, blocage, révélation et correction à la main.',
        'Jokers « 2 mots » et « 2 propositions » par candidat, « Rejouer la chanson », scores en tout ou rien sur toute l\'émission, affichables à l\'antenne.',
        'Préférences, raccourcis clavier modifiables, sauvegarde automatique avec reprise après plantage, fichier d\'émission, journal horodaté exportable pour le montage.',
        'Nouveautés 0.7 : application à installer par un seul fichier, sessions partagées entre les postes du réseau (les postes se '
        'reconnaissent seuls), sources navigateur OBS et vMix à fond transparent, pilotage par Stream Deck (Companion) même '
        'quand Paroles n\'est pas au premier plan. La page web reste livrée en secours.',
    ])
    h += [encadre('Hors périmètre', 'Paroles ne lit aucun son et ne se synchronise pas automatiquement sur la musique '
                  '(ni MIDI, ni timecode) : l\'opérateur suit le chant à l\'oreille. Pas de gain d\'argent ni de palier.', 'info')]

    # 2. Installation -------------------------------------------------------
    h += [PageBreak(), h1('2. Installation'), h2('2.1 Installer avec l\'installeur Windows')]
    h += etapes([
        'Télécharger <b>Paroles-Setup.exe</b> : ' + lien(LIEN_INSTALLEUR),
        'Lancer le fichier. Si Windows SmartScreen affiche « Windows a protégé votre ordinateur », cliquer '
        '<b>Informations complémentaires</b> puis <b>Exécuter quand même</b> (l\'installeur n\'est pas signé).',
        'Suivre l\'assistant (en français) : dossier d\'installation, raccourcis sur le bureau et dans le menu Démarrer. '
        'Aucun droit d\'administrateur n\'est nécessaire : Paroles s\'installe pour l\'utilisateur Windows en cours.',
        'Lancer <b>Paroles</b> depuis le menu Démarrer ou le bureau. Le même fichier s\'installe sur tous les postes ; '
        'le rôle de chaque poste se choisit au lancement (chapitre 3).',
    ])
    h += [P('Autre pack : <b>Paroles-Pack.zip</b>, même adresse en remplaçant le nom du fichier '
            '(' + lien(LIEN_PACK) + '), regroupe l\'installeur, ce mode d\'emploi, le protocole de test et le document '
            'de suggestions. Aucun autre logiciel n\'est nécessaire (Node.js et le navigateur sont inclus). '
            'La désinstallation se fait par <i>Paramètres Windows &gt; Applications &gt; Paroles</i>.'),
          encadre('Vérification rapide après installation',
                  ['Lancer Paroles : l\'accueil affiche en haut « Paroles version ' + VERSION + ' » et le nom du poste '
                   'avec son adresse sur le réseau (par exemple 172.23.0.12). Le même numéro de version apparaît en '
                   'haut à gauche de l\'écran opérateur.'], 'ok'),
          h2('2.2 Préparer la machine d\'exploitation')]
    h += puces([
        'Réseau de la régie déclaré <b>Privé</b> dans Windows (<i>Paramètres &gt; Réseau et Internet</i>) : sinon le '
        'pare-feu bloque Paroles et les postes ne se voient pas.',
        'Mises à jour Windows suspendues pendant le tournage, veille et économiseur d\'écran désactivés, notifications '
        'coupées (mode Ne pas déranger) : une notification ne doit jamais apparaître sur un écran de sortie.',
        'Écrans de sortie en <b>1920 × 1080</b>. L\'écran opérateur reste utilisable dès 1366 × 768 (mise à l\'échelle Windows 125 %).',
        'Horloge du PC à l\'heure : le journal horodate les événements à l\'heure du PC (repères de montage).',
        'Copie de secours sur clé USB : fichier d\'émission (.json) et dossier des chansons (.txt).',
    ])
    h += [h2('2.3 Premier lancement et pare-feu'),
          P('Au premier lancement, Windows demande d\'autoriser Paroles sur le réseau : cocher <b>Réseaux privés</b>, '
            'puis <b>Autoriser l\'accès</b>, sur chaque poste. Le PC hôte reçoit les connexions sur le port 8080 ; '
            'chaque poste reçoit les annonces des sessions sur le port 41234. Si les comptes Windows ne sont pas '
            'administrateurs, l\'autorisation peut demander un mot de passe administrateur : à prévoir avec le '
            'service informatique.'),
          P('Paroles ne s\'ouvre qu\'une fois par poste : un second lancement ramène la fenêtre déjà ouverte. Le menu '
            '« Paroles » (touche Alt) permet de revenir à l\'accueil, de passer en plein écran (F11) et de quitter.'),
          h2('2.4 Page web de secours (sans installation)'),
          P('Le pack de secours ' + lien(LIEN_SECOURS) + ' contient le dossier Paroles : double-clic sur '
            '<b>app/Paroles-app.html</b>, dans Chrome ou Edge (clic droit, « Ouvrir avec » si le navigateur par défaut '
            'est un autre). Tout fonctionne sur un seul PC, sans réseau. Le lanceur <b>Lancer-Paroles-serveur.cmd</b> '
            'remplace « Créer une session partagée » quand Node.js est présent sur le PC (chapitre 13).')]

    # 3. L'accueil ----------------------------------------------------------
    h += [PageBreak(), h1('3. L\'accueil : trois choix')]
    h += fig('bureau-accueil', 'accueil de l\'application installée (poste qui voit la session du PC hôte)')
    h += [tableau(['Choix', 'Ce qui se passe'], [
        ['Travailler seul', 'Tout sur ce PC, comme la page web : écran opérateur, écrans de sortie en fenêtres à glisser sur les moniteurs.'],
        ['Créer une session partagée', 'Ce PC devient l\'hôte (un seul par émission) : il lance le serveur local, annonce la session sur le réseau '
         'sous le nom du PC et ouvre l\'écran opérateur qui pilote. La barre de titre affiche l\'adresse de la session, par exemple '
         'http://172.23.0.12:8080, à donner à OBS, vMix et Companion.'],
        ['Rejoindre une session', 'Les sessions du réseau apparaissent seules (« Session de » suivi du nom du PC hôte, adresse, version). '
         'Choisir le rôle du poste et le moniteur, puis « Rejoindre ».'],
    ], [26, 74], premiere_gras=True),
          P('<b>Rôles d\'un poste qui rejoint une session</b>', 'h3'),
          tableau(['Rôle', 'Effet'], [
              ['Écran de sortie 1 (prompteur)', 'Plein écran sur le moniteur choisi, synchronisé avec l\'hôte.'],
              ['Écran de sortie 2 (incrustation)', 'Idem ; un même poste peut afficher les deux écrans de sortie, chacun sur son moniteur.'],
              ['Écran opérateur de secours', 'Ne pilote pas (voile « Un autre écran opérateur pilote l\'émission ») ; « Prendre la main » si le PC hôte tombe en panne alors que le serveur tourne encore.'],
          ], [30, 70], premiere_gras=True),
          espace(4)]
    h += puces([
        '« Fermer l\'écran n » (zone verte de l\'accueil) ferme un écran de sortie du poste. Dans l\'écran de sortie, Échap quitte le plein écran et F11 y revient.',
        'Aucune session ne s\'affiche ? Ouvrir « Aucune session trouvée ? Taper l\'adresse de l\'hôte », saisir l\'adresse (par exemple 172.23.0.12) et le port (8080).',
        'Menu « Paroles » &gt; « Revenir à l\'accueil » : sur l\'hôte, arrête la session ; sur un autre poste, ferme ses écrans de sortie.',
    ])

    # 4. L'écran opérateur --------------------------------------------------
    h += [PageBreak(), h1('4. L\'écran opérateur')]
    h += fig('operateur-defilement', 'écran opérateur pendant le défilement (chanson d\'exemple aux paroles inventées)')
    h += [tableau(['Zone', 'Rôle'], [
        ['Bandeau (haut)', 'Nom de l\'émission, version, voyants des écrans de sortie, Ouvrir un écran de sortie, Noir, Journal, Préférences, '
         'Nouvelle émission, Ouvrir une émission, Enregistrer l\'émission. En session partagée : repère « Mode serveur ».'],
        ['Conduite (gauche)', 'Boutons de la conduite, « En jeu » (candidat et points), « Scores », « Choix du thème », filtre « Thème », liste des chansons.'],
        ['Chanson (centre)', 'Lignes de la chanson chargée : ligne à l\'antenne surlignée en jaune, suivante en pointillés, chaque passage à trou '
         'encadré en violet (« Passage à trou 1 sur 2 »… s\'il y en a plusieurs) ; aperçus des deux écrans de sortie et choix du fond de l\'incrustation en bas.'],
        ['Étape (droite)', 'Étape en cours et ses boutons, Annuler la dernière action, Arrêter la chanson, proposition du candidat, jokers, '
         'aide-mémoire des raccourcis.'],
    ], [22, 78], premiere_gras=True),
          encadre('Repères de couleur', 'Ligne à l\'antenne : <b>jaune</b>. Passage à trou : cadre <b>violet</b>. '
                  'Voyants des écrans : gris = fermé, <font color="#C77800"><b>orange</b></font> = ouvert en fenêtre, '
                  '<font color="#1E9E50"><b>vert</b></font> = plein écran.', 'info')]

    # 5. Préparer les chansons ---------------------------------------------
    h += [PageBreak(), h1('5. Préparer les chansons'), h2('5.1 Importer')]
    h += puces([
        '<b>Importer un dossier</b> : tous les fichiers .txt d\'un dossier (sous-dossiers compris) d\'un coup.',
        '<b>Importer .txt</b> : un ou plusieurs fichiers.',
        '<b>Glisser-déposer</b> des fichiers .txt, ou le dossier entier, n\'importe où sur la fenêtre. Si le navigateur ne peut pas lire '
        'ce qui est déposé, un message le dit : utiliser alors « Importer un dossier ».',
        'Une chanson sans crochets est importée quand même ; la conduite la repère par une pastille orange <b>« sans trou »</b>. '
        'Elle se déroule mais n\'ouvre aucune saisie tant que les mots à trouver ne sont pas marqués (« Modifier »).',
        'Deux chansons d\'exemple, aux paroles inventées, sont fournies dans app/exemples.',
    ])
    h += [h2('5.2 L\'éditeur de chansons')]
    h += fig('editeur', 'éditeur : mots à trouver marqués entre crochets et surlignés', hauteur_max=250)
    h += puces([
        '<b>Nouvelle chanson</b> ou <b>Modifier</b> : titre (obligatoire), artiste, année (montrée au choix du thème), thème, note ; une ligne de texte = une ligne à l\'écran.',
        'Sélectionner à la souris les mots à trouver, puis <b>Marquer comme mots à trouver</b> ; <b>Démarquer</b> retire le marquage. '
        'Une chanson peut avoir <b>plusieurs passages à trou</b>, séparés par des lignes en clair : tous les mots cachés forment '
        'une seule proposition (une saisie, une révélation, tout ou rien). L\'éditeur indique le nombre de passages.',
        '<b>Fausse proposition</b> (joker « 2 propositions », une seule depuis la 0.9.1) : l\'éditeur indique le nombre de mots attendu et refuse un nombre différent.',
        '<b>Aperçu</b> : la chanson telle qu\'à l\'écran, avec les « _ ».',
    ])
    h += [h2('5.3 La conduite')]
    h += puces([
        'Classement automatique par <b>thème</b> (ordre alphabétique, chansons sans thème à la fin) ; le menu « Thème » filtre l\'affichage.',
        'Un clic sélectionne ; <b>Maj+clic</b> sélectionne toutes les chansons entre deux ; <b>Ctrl+clic</b> ajoute ou retire une chanson.',
        '<b>Supprimer (n)</b> retire les chansons sélectionnées après confirmation ; <b>Exporter les n chansons</b> écrit un .txt par chanson '
        'dans le dossier choisi ; <b>Exporter la chanson</b> enregistre la chanson sélectionnée.',
        '<b>Monter</b> / <b>Descendre</b> changent l\'ordre à l\'intérieur du thème ; Modifier, Charger, Monter et Descendre agissent sur une seule chanson.',
    ])
    h += [h2('5.4 Format des fichiers .txt'),
          P('Un fichier par chanson, en UTF-8, modifiable dans le Bloc-notes (un fichier ANSI ou Mac Roman, ancien format Mac, est converti avec un avertissement). Seul « titre » est obligatoire. Les mots à '
            'trouver sont entre crochets, fermés sur la même ligne et autour de mots entiers. « faux1 » (la fausse '
            'proposition) doit avoir exactement le même nombre de mots que l\'ensemble des mots à trouver ; une apostrophe ou un '
            'trait d\'union ne coupe pas le mot (« j\'vous » compte pour 1). La ligne « faux2 » des anciens fichiers est ignorée. Une ligne sans crochet entre '
            'deux lignes à crochets sépare deux passages à trou. « manche » (1 ou 2) et « points » (10 à 50), facultatives, '
            'servent aux manches préparées à l\'avance (chapitre 7.4).'),
          P('<font face="Mono" size="7.6"># titre: Le café du port<br/># artiste: Les Marées Basses<br/># annee: 1987<br/>'
            '# theme: Chansons de bord de mer<br/># faux1: tous les matins d\'hiver que le premier bateau<br/>'
            '# manche: 1<br/># points: 40<br/><br/>'
            'Moi j\'attends sur le banc [tous les soirs d\'été]<br/>[Que le dernier ferry] me ramène à toi</font>', 'code')]

    # 6. Écrans de sortie ---------------------------------------------------
    h += [PageBreak(), h1('6. Les écrans de sortie'), h2('6.1 Ouvrir et placer les écrans')]
    h += etapes([
        '<b>Ouvrir un écran de sortie</b> (ou F2) : l\'écran 1 s\'ouvre dans une fenêtre ; un second clic ouvre l\'écran 2.',
        'Glisser chaque fenêtre sur son moniteur (prompteur du candidat, entrée de la régie vidéo).',
        'Double-clic dans la fenêtre : plein écran, sans curseur ni texte. Un second double-clic (ou Échap) en sort.',
        'Un clic sur un <b>voyant</b> du bandeau ouvre cet écran s\'il est fermé, ou le ferme (après confirmation) s\'il est ouvert.',
    ])
    h += [h2('6.2 Prompteur et incrustation')]
    h += fig('sortie-prompteur-ligne', 'écran de sortie 1 (prompteur) : ligne à chanter au milieu, suivante en dessous', hauteur_max=200)
    h += fig('sortie-incrustation-revele', 'écran de sortie 2 (incrustation) : bandeau en bas de l\'image, après la révélation', hauteur_max=200)
    h += puces([
        'Le <b>fond de l\'incrustation</b> se choisit sous les aperçus : noir, vert, bleu (le bandeau passe en gris anthracite) ou '
        'magenta, couleur de découpe pour une capture de la fenêtre par OBS ou vMix. Le bandeau garde son propre fond opaque : '
        'les mots verts ne sont jamais découpés par une incrustation sur fond vert.',
        '<b>Noir</b> (ou F1) vide tous les écrans de sortie ; un second appui réaffiche.',
        'Un écran fermé ou rechargé (F5) retrouve seul l\'affichage en cours (refaire le double-clic pour le plein écran).',
        'Les touches frappées sur un écran de sortie agissent sur l\'écran opérateur (Espace : ligne suivante).',
        'Page web de secours : si le navigateur bloque la fenêtre, autoriser les fenêtres pop-up pour cette page.',
    ])
    h += [CondPageBreak(300), h2('6.3 Habillage de l\'incrustation : bandeau, scores, noms, thèmes, chansons, encart'),
          P('L\'écran d\'incrustation a six éléments, chacun fait de couches (le cadre, le contour, puis le texte) : le <b>bandeau des '
            'paroles</b>, les <b>scores</b> (un cadre par candidat, le chiffre), les <b>noms des candidats</b> (un cartouche par candidat), '
            'pour le choix du thème (chapitre 7.4), les <b>thèmes</b> et les <b>chansons</b>, et l\'<b>encart</b> des points et des mots manquants. '
            'Paroles s\'adapte ainsi à la charte de l\'équipe des visuels : si les cartons changent, on déplace les éléments. Le prompteur ne '
            'change pas. Tout se règle dans <b>Préférences</b>, onglet <b>Habillage</b>.')]
    h += fig('preferences-habillage', 'onglet « Habillage » : aperçu avec la grille à gauche, réglages de l\'élément choisi à droite', hauteur_max=250)
    h += [tableau(['Réglage', 'Effet'], [
        ['Aperçu (gauche)', 'Incrustation avec le bandeau, les scores et les noms. Un clic choisit un élément, un glisser le déplace ; dans '
         'l\'aperçu, les flèches du clavier le déplacent de 1 px (Maj : un pas de grille). Sa position s\'affiche dessous.'],
        ['Grille', 'Case « Grille », pas de 10 à 120 px (axes du milieu en jaune) ; « Aimanter à la grille » pour le glisser.'],
        ['Carton de référence', 'Image d\'un carton des étudiants sous l\'aperçu (opacité 25 à 100 %), pour caler les éléments. Jamais diffusée.'],
        ['Essai en direct', 'Montre les réglages en cours sur les écrans de sortie (scores, noms et grille visibles), avant « Enregistrer ». '
         'Hors antenne seulement ; s\'arrête à la fermeture de la fenêtre.'],
        ['Élément', 'Boutons « Bandeau des paroles », « Scores », « Noms des candidats », « Thèmes », « Chansons », « Encart points et mots » (pour les trois derniers, l\'aperçu montre un exemple).'],
        ['Style', '« Aucun » (texte seul), « Couleur de fond et contour », « Image avec transparence » : « Choisir une image… » (PNG avec '
         'transparence, ou WebP, JPEG ; sans texte ; 1,5 Mo et 1920 × 1080 px au plus), « Cadre d\'essai » (cartouche violet livré avec '
         'Paroles), « Retirer l\'image ».'],
        ['Ajustement', 'Étirer (remplit le cadre), Ajuster (garde les proportions), Bords préservés (les coins restent intacts quand le '
         'cadre s\'étire ; indiquer la taille des coins de l\'image, en pixels).'],
        ['Contour', 'Aucun (déjà dans l\'image), filet (couleur, 1 à 12 px), halo (couleur, 2 à 40 px), filet et halo ; arrondi des coins (0 à 80 px).'],
        ['Texte', 'Police, gras, italique ; scores et noms : couleur et taille (un texte trop long est réduit) ; marge à gauche et à droite.'],
        ['Police', 'Comme dans Word : « Atkinson Hyperlegible (police de Paroles) » par défaut ; police importée (« Importer une police… » : '
         'TTF, OTF, WOFF ou WOFF2, 2 Mo et 8 polices au plus ; gardée sur le PC et dans le fichier d\'émission, envoyée aux écrans de sortie, '
         'elle s\'affiche partout ; un fichier par graisse : avec un fichier « Bold », décocher « Gras ») ; ou police installée sur ce PC, '
         'tapée par son nom (l\'onglet dit si elle est trouvée ; ailleurs, le texte reprend la police de Paroles). « Même police pour tous '
         'les éléments », « Retirer cette police ». Vérifier que la licence de la police permet cet usage.'],
        ['Position', 'En pixels de l\'image 1920 × 1080 : X (bord gauche), Y (bord haut ; bandeau : haut pour 1 ligne, il grandit vers le haut), '
         'largeur, hauteur. Scores et noms : « Déplacer » Candidat 1, Candidat 2 ou Les deux (écart gardé) ; thèmes : Thème 1, 2, 3, 4, '
         'Thème choisi (où monte le thème validé) ou Tous ; chansons : Chanson 1, 2 ou Les deux ; flèches à l\'écran : 1 px '
         '(Maj+clic : un pas de grille).'],
    ], [22, 78], premiere_gras=True),
        encadre('Sobriété et découpe', 'Pas de vidéo : c\'est un choix, pour garder la fluidité sur un PC de diffusion modeste. Un halo ou des '
                'bords adoucis ne sont propres qu\'en source transparente (OBS, vMix, sortie fill et key) ; avec un fond vert ou magenta '
                'détouré, préférer le filet. Les images et les polices importées sont gardées sur le PC et dans le fichier d\'émission.', 'info')]
    h += fig('preferences-habillage-police', 'onglet « Habillage », groupe « Texte » : police, gras, italique, import d\'une police', hauteur_max=230)
    h += fig('sortie-incrustation-habillage', 'incrustation avec le cadre d\'essai sur le bandeau, les scores et les noms', hauteur_max=200)

    # 7. Dérouler une chanson ----------------------------------------------
    h += [PageBreak(), h1('7. Dérouler une chanson'), h2('7.1 Charger, afficher le titre, commencer')]
    h += etapes([
        'En haut de la conduite, choisir le <b>candidat</b> et les <b>points</b> en jeu (10 à 50, ou Finale avec sa « Valeur »).',
        'Sélectionner la chanson puis <b>Charger</b> (ou double-clic). Étape : « Chanson chargée ».',
        '<b>Afficher le titre</b> (facultatif, en fondu ; second clic : masquer), puis <b>Commencer</b> : si le titre était affiché, '
        'il disparaît en fondu et l\'écran reste sans paroles pendant l\'intro ; <b>Afficher la première ligne</b> (ou Espace) lance la ligne 1.',
        '<b>Ligne suivante</b> / <b>Ligne précédente</b> en suivant le chant. Le défilement reste libre jusqu\'à la fin de la chanson, '
        'y compris après le passage à trou (ses mots restent masqués par des « _ »).',
    ])
    h += fig('operateur-chargee', 'chanson chargée, titre affiché à l\'antenne', hauteur_max=240)
    h += [h2('7.2 Saisir la proposition')]
    h += fig('operateur-saisie', 'saisie : une case par mot, proposition validée (jaune à l\'antenne)', hauteur_max=240)
    h += puces([
        '<b>Saisir la proposition</b> (ou Entrée) ouvre une case par mot à trouver ; toutes les lignes du trou s\'affichent ensemble sur '
        'les écrans de sortie (le bandeau d\'incrustation s\'agrandit le temps du jeu). Avec plusieurs passages, toutes les cases '
        's\'ouvrent ensemble et les écrans ne montrent que les lignes qui ont des mots cachés.',
        'Taper un mot par case : Espace ou Tab passe à la case suivante, Maj+Tab revient à la précédente. <b>La frappe ne s\'affiche pas '
        'sur les écrans</b> : <b>Entrée valide</b> la proposition, qui apparaît en jaune. Une case modifiée mais pas encore validée a une bordure orange.',
        'Le candidat change d\'avis : corriger, puis Entrée à nouveau.',
    ])
    h += [h2('7.3 Bloquer, révéler, corriger')]
    h += puces([
        '<b>Bloquer</b> (Ctrl+Entrée ; Entrée seule ne bloque jamais) : la proposition passe en bleu. Les cases vides sont permises (comptées fausses). '
        'À côté de chaque case, la suggestion « Juste » ou « Faux » : un clic la bascule (faute de frappe, mot bien chanté mais mal orthographié).',
        '<b>Débloquer</b> (avec confirmation) est réservé aux erreurs.',
        '<b>Révéler le résultat</b> (R) : mots justes en vert, faux en rouge (case vide : « _ » rouges). Aucun message « Bonne / Mauvaise réponse » : '
        'les couleurs suffisent. Le résultat est inscrit dans la conduite.',
        '<b>Afficher la correction</b> (Maj+R) : les mots faux sont remplacés par les bons, en vert. Rien n\'est automatique. Les mots ne bougent pas : '
        'chaque mot faux garde la place du plus long des deux.',
        'Ensuite : <b>Ligne suivante</b> (suite de la chanson), <b>Chanson suivante</b>, ou <b>Rejouer la chanson</b> (chapitre 8).',
    ])
    h += fig('sortie-prompteur-revele', 'prompteur après « Révéler le résultat » : juste en vert, faux en rouge', hauteur_max=170)
    h += [encadre('Revenir en arrière', '<b>Annuler la dernière action</b> (Ctrl+Z) revient en arrière à tout moment. Pendant la saisie, '
                  'annuler une validation remet les écrans à la proposition d\'avant sans effacer les cases. <b>Arrêter la chanson</b> ferme la '
                  'chanson en cours et vide les écrans (confirmation si elle a commencé). Changer de chanson en cours demande une confirmation.', 'info')]

    h += [CondPageBreak(300), h2('7.4 Manche à 4 thèmes : choix du thème et de la chanson'),
          P('Comme dans le dossier de la production : 4 thèmes, chacun avec ses points (20, 30, 40 et 50 par défaut) et 2 chansons. '
            'Les candidats choisissent chacun leur tour ; un thème joué reste à l\'écran, grisé, et ne peut plus être choisi. '
            'Bloc <b>Choix du thème</b> de la conduite, sous les scores ; il dit « Au tour de … de choisir un thème ». '
            'Chaque étape a son bouton, sa touche et sa commande Stream Deck.')]
    h += [tableau(['Étape', 'Bouton', 'Touche', 'Effet à l\'écran'], [
        ['1. Préparer', 'Préparer…', '', '4 thèmes, leurs points (10 à 50) et 2 chansons par thème, le candidat qui choisit en premier ; '
         'vérifiés en direct ; rien à l\'écran.'],
        ['2. Montrer', 'Envoyer à l\'écran', 'T', 'Les 4 thèmes apparaissent un par un (incrustation ; texte sur le prompteur). Second appui : retirer.'],
        ['3. Désigner', 'Thème 1 à 4', '1, 2, 3, 4', 'Le thème désigné en surbrillance, les autres atténués ; on peut changer d\'avis. Thème joué : refusé.'],
        ['4. Valider', 'Valider le thème', 'V', 'Le thème clignote et monte à sa place ; les 2 chansons arrivent dessous (titre ; artiste et année).'],
        ['5. Choisir', 'Chanson 1 ou 2', '1, 2', 'La chanson choisie en surbrillance et chargée ; « En jeu » prend le candidat du tour et les points '
         'du thème. « Afficher le titre » ou « Commencer » retire le choix.'],
        ['Retour', 'Étape précédente', '(aucune)', 'Revient d\'une étape ; touche à choisir ou commande Stream Deck.'],
        ['Fin', 'Envoyer à l\'écran (retirer)', 'T', 'Après la chanson, retirer le choix marque le thème « joué » et passe la main à l\'autre candidat.'],
    ], [13, 21, 11, 55], premiere_gras=True)]
    h += [P('Dans « Préparer… », Paroles compare le nombre de mots à trouver de chaque chanson à la table de la production '
            '(20 points : 3 mots, 30 : 5, 40 : 6, 50 : 8) et l\'indique en orange, sans bloquer. « Remettre en jeu », ou un clic droit sur le thème, rend un thème '
            'marqué joué par erreur.'),
          P('<b>Manches préparées à l\'avance.</b> Avant le tournage, dans « Préparer… », choisir « Manche 1 » ou « Manche 2 » en haut '
            'de la fenêtre : Paroles la remplit avec les chansons de cette manche (case « Manche » de l\'éditeur, ligne « # manche: » du '
            '.txt), thèmes rangés par points (case « Points », « # points: »). Vérifier, puis « Enregistrer la manche » : elle est gardée '
            'dans le fichier d\'émission. Le jour J, les boutons <b>Manche 1</b> et <b>Manche 2</b> du bloc « Choix du thème » '
            '(commandes <b>manche1</b> et <b>manche2</b>) la préparent d\'un clic ; une manche devenue impossible ouvre « Préparer… » avec l\'erreur.')]
    h += fig('preparer-choix', 'fenêtre « Préparer le choix du thème » : 4 thèmes, leurs points, premier candidat', hauteur_max=210)
    h += fig('sortie-incrustation-choix-themes', 'incrustation : thème 2 désigné, les autres atténués (cadre d\'essai)', hauteur_max=170)
    h += fig('sortie-incrustation-choix', 'incrustation : thème validé, monté à sa place, et les 2 chansons', hauteur_max=170)
    h += [P('<b>Encart des points et des mots manquants.</b> Bouton <b>Afficher l\'encart</b> (touche <b>P</b>, commande <b>encart</b>) : montre sur l\'incrustation les points en jeu et '
            'le nombre de mots à trouver de la chanson chargée (« 30 points », « 5 mots manquants »). Second appui : retirer. '
            'Sa place et son aspect se règlent dans l\'onglet Habillage, élément « Encart points et mots ».')]
    h += fig('sortie-incrustation-encart', 'incrustation : encart des points et des mots manquants (cadre d\'essai)', hauteur_max=170)
    h += [encadre('Bon à savoir', 'Le choix et les thèmes joués sont repris après un rechargement accidentel. L\'aspect et la place des '
                  'cartouches se règlent dans Préférences, onglet Habillage, éléments « Thèmes » et « Chansons » (chapitre 6.3). L\'année '
                  'vient de la case « Année » de l\'éditeur ou de la ligne « # annee: » du .txt.', 'info')]

    h += [CondPageBreak(300), h2('7.5 La finale et les 4 candidats'),
          P('Comme dans le conducteur de la production : la manche 1 se joue avec les candidats 1 et 2, la manche 2 avec les candidats '
            '3 et 4. À l\'écran, seuls les scores et les noms des <b>2 candidats de la manche</b> apparaissent ; « Manche 1 », « Manche 2 » '
            'et « Commencer la finale » les règlent tout seuls, la case <b>À l\'écran</b> du bloc Scores permet de les changer à la main.'),
          P('La finale se joue sur une <b>chanson imposée</b> (thème « Finale ») entre les gagnants des 2 manches ; celui qui a le plus '
            'de points commence. Le second ne chante que si l\'opérateur le décide (règle exacte attendue de la production). '
            '« Finale » remplace « La même chanson » dans les points en jeu.')]
    h += [tableau(['Étape', 'Bouton', 'Commande', 'Effet'], [
        ['1. Préparer', 'Préparer la finale…', '', 'Chanson imposée, finalistes dans l\'ordre de passage (proposés d\'après les scores, « Inverser '
         'l\'ordre » après un tirage au sort), valeur de la finale, « Garder les points des manches ». Gardé dans le fichier d\'émission.'],
        ['2. Commencer', 'Commencer la finale', 'finale', 'Chanson imposée chargée ; 1er finaliste « En jeu » avec « Finale » à la valeur choisie ; '
         'finalistes à l\'écran. Dérouler la chanson comme d\'habitude.'],
        ['3. Si besoin', 'Faire chanter le 2e finaliste', 'finaleSecond', 'Après le résultat du 1er : son résultat, ses points et ses jokers sont '
         'gardés ; la même chanson repart du début pour le 2e finaliste.'],
        ['4. Terminer', 'Terminer la finale', 'finaleFin', 'Après un résultat : la finale est close, les résultats vont au journal.'],
    ], [13, 24, 13, 50], premiere_gras=True)]
    h += fig('preparer-finale', 'fenêtre « Préparer la finale » : chanson imposée, finalistes, valeur', hauteur_max=210)
    h += [encadre('En attendant la production', 'La valeur de la finale et la case « Garder les points des manches » (décochée : à l\'écran, '
                  'seulement les points de la finale ; les totaux de la conduite restent complets) se règlent dans « Préparer la finale… », '
                  'sans nouvelle version, dès que la production a répondu.', 'info')]

    # 8. Jokers -------------------------------------------------------------
    h += [PageBreak(), h1('8. Les jokers'),
          P('Chaque candidat a, pour toute l\'émission, 1 joker « 2 mots » et 1 joker « 2 propositions » (nombre réglable dans les '
            'Préférences, onglet Jeu). Le bloc « Jokers de … » montre ce qui reste au candidat en jeu. Les boutons apparaissent à l\'étape '
            '« Saisie de la proposition », avec le nombre restant ; ils sont grisés s\'il ne reste rien, si le joker a déjà servi sur la '
            'chanson ou s\'il est indisponible (l\'info-bulle dit pourquoi). Les deux jokers peuvent servir sur la même chanson.'),
          tableau(['Joker', 'Fonctionnement', 'Indisponible si'], [
              ['2 mots', 'Une fenêtre propose les 2 premiers mots encore vides, cochés ; cliquer d\'autres mots si besoin (jamais plus de 2 : '
               'un 3e mot décoche le plus ancien), puis « Révéler ces 2 mots ». Ils s\'affichent en vert, leurs cases sont verrouillées, ils comptent justes.',
               'Le passage à trou compte 2 mots ou moins.'],
              ['2 propositions', 'Les écrans montrent 2 versions A et B (la bonne et la fausse du fichier, ordre tiré au hasard). Sous '
               '« Proposition du candidat », cliquer la version choisie (la bonne est repérée « bonne », pour l\'opérateur seulement) : '
               'les cases se remplissent en jaune, on peut encore corriger avant de bloquer.',
               'La chanson n\'a pas sa fausse proposition avec le bon nombre de mots.'],
          ], [16, 58, 26], premiere_gras=True)]
    h += fig('sortie-prompteur-joker3', 'prompteur pendant le joker « 2 propositions »', hauteur_max=170)
    h += puces([
        'Erreur de clic : <b>Annuler la dernière action</b> rend le joker (la frappe des autres cases reste).',
        '<b>Rejouer la chanson</b> (après le résultat) : la chanson repart au début, sans proposition, et son résultat s\'efface. Si des jokers '
        'ont servi : <b>Rendre les jokers</b> ou <b>Garder les jokers consommés</b>.',
    ])

    # 9. Scores -------------------------------------------------------------
    h += [CondPageBreak(220), h1('9. Candidats et scores')]
    h += puces([
        '<b>Tout ou rien</b> : une bonne réponse rapporte les points en jeu, une mauvaise (même partielle) 0. Le total de chaque candidat '
        's\'affiche dans le bloc « Scores ». « Annuler » après le résultat retire les points ; une chanson rejouée ne compte qu\'une fois, avec son dernier résultat.',
        '<b>Afficher les scores</b> (ou S) et <b>Afficher les noms</b> (ou N), sous les scores de la conduite : chacun montre ou retire les '
        'cadres des scores ou les cartouches des noms sur l\'incrustation, par-dessus le reste, sans cacher les paroles ; ils restent à '
        'l\'antenne jusqu\'au second appui. Sur le prompteur, les scores ne remplacent qu\'un écran vide ou le titre, jamais les paroles.',
        '<b>Candidats et scores…</b> : noms et nombre de candidats (1 à 4), ajustement à la main (par exemple -5 ou 10), jokers restants, '
        '« Réinitialiser les jokers » (scores gardés), « Remettre les scores à zéro » (avec confirmation : résultats effacés, chansons « à venir », jokers rendus).',
    ])
    h += fig('candidats-scores', 'fenêtre « Candidats et scores »', hauteur_max=230)
    h += fig('sortie-incrustation-scores', 'scores et noms à l\'antenne, dans leurs cadres, avec le titre', hauteur_max=160)

    # 10. Préférences -------------------------------------------------------
    h += [PageBreak(), h1('10. Préférences'),
          P('Bouton <b>Préférences</b> du bandeau, cinq onglets. Les changements s\'appliquent avec « Enregistrer » ; « Annuler » (ou Échap) '
            'les abandonne. Les préférences sont gardées sur ce PC, même pour une nouvelle émission, et voyagent dans le fichier d\'émission. '
            '« Valeurs par défaut (hors raccourcis) » remet tout à sa valeur de départ, sauf les touches.'),
          tableau(['Onglet', 'Réglages'], [
              ['Émission', 'Nom de l\'émission (propre à l\'émission : « Émission JJ/MM » pour une nouvelle) ; éléments affichés : nom de '
               'l\'émission, artiste, thème et candidat sur l\'écran titre, ligne suivante atténuée, aide-mémoire, aperçus.'],
              ['Écrans de sortie', 'Mode de chaque écran (prompteur ou incrustation), nombre de lignes, taille du texte (automatique ou 50 à 150 %), '
               'fond de l\'incrustation et du bandeau, couleurs du jeu (proposé, bloqué, juste, faux), durées du fondu du titre et du défilement.'],
              ['Habillage', 'Bandeau des paroles, scores, noms, thèmes et chansons de l\'incrustation : style, image, contour, police et texte, position X et Y, grille, '
               'carton de référence, essai en direct (chapitre 6.3).'],
              ['Jeu', 'Jokers « 2 mots » et « 2 propositions » par candidat (0 à 5), choix proposé à « Rejouer la chanson », accents tolérants '
               'ou stricts, « Réinitialiser les jokers ».'],
              ['Raccourcis', 'Touches de chaque action (chapitre 15).'],
          ], [20, 80], premiere_gras=True)]
    h += fig('preferences-ecrans', 'Préférences, onglet « Écrans de sortie »', hauteur_max=250)

    # 11. Sauvegarde --------------------------------------------------------
    h += [PageBreak(), h1('11. Sauvegarde, fichier d\'émission et journal')]
    h += [tableau(['Fonction', 'Fonctionnement'], [
        ['Sauvegarde automatique', 'À chaque action, l\'émission et la chanson en cours (étape, cases tapées, historique d\'« Annuler ») sont gardées. '
         'Après un rechargement (F5) ou un plantage : « Reprendre là où on en était ? » ; « Reprendre » retrouve tout, « Nouvelle émission » repart à vide.'],
        ['Nouvelle émission', 'Conduite vide, candidats, scores et jokers remis à zéro, nom « Émission JJ/MM » ; préférences et journal gardés. '
         'Si l\'émission en cours n\'est pas enregistrée, Paroles propose « Enregistrer d\'abord ».'],
        ['Enregistrer l\'émission', 'Fichier .json (chansons, conduite, candidats, scores, jokers restants, préférences), nommé « nom de l\'émission '
         'AAAA-MM-JJ.json ». Un point orange sur le bouton signale des changements non enregistrés.'],
        ['Ouvrir une émission', 'Recharge un fichier .json (confirmation si une émission est déjà là).'],
        ['Journal', 'Moments clés horodatés à l\'heure du PC (chanson lancée, passage à trou, jokers, blocage, résultat, correction, Noir…). '
         '« Exporter le journal (.csv) » : colonnes Date, Heure (HH:MM:SS.mmm), Chanson, Candidat, Événement, Détail, lisibles dans Excel.'],
    ], [24, 76], premiere_gras=True)]
    h += [encadre('Important', 'La sauvegarde automatique ne vaut que pour ce poste et cette adresse (page web, application seule, ou session '
                  'partagée sont trois mémoires distinctes). Enregistrer l\'émission avant de changer de PC ou de mode : le fichier contient aussi les préférences.', 'alerte'),
          encadre('Conseil de tournage', 'Caler le timecode des caméras sur l\'heure du PC : le journal donne alors directement les points '
                  'd\'entrée au montage.', 'info')]
    h += fig('journal', 'fenêtre « Journal »', hauteur_max=230)

    # 12. Session partagée --------------------------------------------------
    h += [PageBreak(), h1('12. Session partagée entre plusieurs postes'), h2('12.1 Principe'),
          P('Le PC hôte (« Créer une session partagée ») sert Paroles sur le réseau local de la régie et pilote l\'émission. Les autres postes '
            '(« Rejoindre une session ») affichent les écrans de sortie, synchronisés, ou un écran opérateur de secours. OBS, vMix et Companion '
            'se relient à l\'adresse de l\'hôte. Rien ne passe par Internet.'),
          h2('12.2 Mise en route'),
          tableau(['Poste', 'Action'], [
              ['PC hôte', 'Paroles &gt; Créer la session. Noter l\'adresse de la barre de titre (par exemple http://172.23.0.12:8080).'],
              ['Poste prompteur', 'Paroles &gt; Rejoindre une session : rôle « Écran de sortie 1 (prompteur) », moniteur du candidat, Rejoindre.'],
              ['Poste incrustation', 'Rôle « Écran de sortie 2 (incrustation) », moniteur vers la régie, Rejoindre ; ou source navigateur OBS / vMix (chapitre 13).'],
              ['Poste de secours', 'Rôle « Écran opérateur de secours » : voit tout, ne pilote pas.'],
          ], [22, 78], premiere_gras=True),
          h2('12.3 Un seul pilote')]
    h += fig('non-pilote', 'second écran opérateur : il ne pilote pas', hauteur_max=210)
    h += puces([
        'Un second écran opérateur (autre poste, autre onglet) est recouvert d\'un message qui donne l\'adresse du poste qui pilote ; ses touches n\'agissent sur rien.',
        '<b>Prendre la main</b> (avec confirmation) ne sert que si l\'écran qui pilote est fermé ou son PC en panne ; l\'autre est prévenu.',
        'Le pilote qui recharge sa page (F5) garde la main (10 secondes de délai).',
        'Le repère <b>Mode serveur</b> du bandeau ouvre la page de tous les liens (écrans de sortie, sources OBS et vMix, commandes du Stream Deck).',
    ])
    h += fig('aide-serveur', 'page des liens du mode serveur (adresses d\'essai : sur le réseau de la régie, 172.23.0.xxx:8080)', hauteur_max=260)

    # 13. OBS / vMix --------------------------------------------------------
    h += [PageBreak(), h1('13. OBS, vMix et DeckLink (incrustation avec découpe)'),
          P('Chaque écran de sortie s\'ouvre aussi comme <b>source navigateur</b> d\'OBS (« Navigateur ») ou de vMix (« Web Browser »), '
            'avec un fond vraiment transparent (pas de couleur de découpe ; le bandeau garde son fond opaque ; aucun texte d\'aide) :'),
          code('http://172.23.0.12:8080/sortie.html?ecran=2&fond=transparent'),
          tableau(['Réglage', 'Valeur'], [
              ['Taille de la source', '1920 × 1080'],
              ['Adresse', 'http://adresse-de-l-hôte:8080/sortie.html?ecran=2&amp;fond=transparent (ecran=1 pour le prompteur)'],
              ['vMix, sortie DeckLink', 'Sortie externe, « Alpha Channel » sur « Straight » ; ports SDI 1 (fill) et 2 (key) regroupés dans Blackmagic Desktop Video Setup'],
              ['OBS, sortie DeckLink', 'Outils &gt; Decklink Output, Keyer « External »'],
              ['Format', 'Celui du mélangeur (Sony MVS-3000A), à relever en régie'],
          ], [26, 74], premiere_gras=True),
          encadre('À vérifier en régie', 'Le modèle de la carte DeckLink (toutes n\'ont pas de sortie keyer ; carte probable : DeckLink Duo 2), '
                  'le format vidéo du MVS-3000A et l\'alignement key / fill sur un moniteur de forme d\'onde (key à 100 % sur le bandeau, 0 % ailleurs).', 'alerte'),
          P('Mode autonome (sans session) : capturer la fenêtre de l\'écran 2 avec le fond <b>magenta</b> et le détourer dans OBS ou vMix.')]

    # 14. Stream Deck -------------------------------------------------------
    h += [CondPageBreak(260), h1('14. Pilotage par Stream Deck'),
          P('En session partagée, chaque action de Paroles a une adresse sur l\'hôte, déclenchée par <b>Bitfocus Companion</b> (module '
            '« Generic HTTP », requête GET) ou par l\'action « Site web » du logiciel Elgato. La commande arrive même si Paroles n\'est pas au premier plan.'),
          code('http://172.23.0.12:8080/action/ligneSuivante'),
          tableau(['Action (fin de l\'adresse)', 'Effet', 'Bouton équivalent'], [
              ['ligneSuivante', 'Ligne suivante', 'Ligne suivante'],
              ['lignePrecedente', 'Ligne précédente', 'Ligne précédente'],
              ['etapeSuivante', 'Commencer, première ligne après l\'intro, Saisir la proposition', 'Bouton principal de l\'étape'],
              ['bloquer', 'Bloquer la proposition', 'Bloquer'],
              ['reveler', 'Révéler le résultat', 'Révéler le résultat'],
              ['corriger', 'Afficher la correction', 'Afficher la correction'],
              ['chansonPrecedente / chansonSuivante', 'Chanson précédente / suivante de la conduite', 'Flèches haut / bas'],
              ['annuler', 'Annuler la dernière action', 'Annuler la dernière action'],
              ['noir', 'Noir (second appui : réaffiche)', 'Noir'],
              ['scores', 'Scores à l\'antenne (second appui : les retire)', 'Afficher les scores'],
              ['noms', 'Noms des candidats à l\'antenne (second appui : les retire)', 'Afficher les noms'],
              ['choixTheme', 'Choix du thème : envoyer à l\'écran (second appui : retirer)', 'Envoyer à l\'écran'],
              ['choix1 à choix4', 'Thème 1 à 4 ; une fois le thème validé, chanson 1, 2', 'Boutons des thèmes et des chansons'],
              ['encart', 'Encart des points et des mots manquants : afficher ou retirer', 'Afficher l\'encart'],
              ['validerTheme', 'Valider le thème désigné', 'Valider le thème'],
              ['retourChoix', 'Choix du thème : étape précédente', 'Étape précédente'],
              ['manche1 / manche2', 'Préparer la manche 1 ou 2 enregistrée (ou proposée)', 'Manche 1, Manche 2'],
              ['finale', 'Commencer la finale (1er finaliste en jeu)', 'Commencer la finale'],
              ['finaleSecond / finaleFin', 'Faire chanter le 2e finaliste / terminer la finale', 'Faire chanter le 2e finaliste, Terminer la finale'],
          ], [32, 40, 28], premiere_gras=True)]
    h += puces([
        'Une commande n\'agit pas pendant qu\'une fenêtre de l\'écran opérateur est ouverte (confirmation, éditeur, préférences), comme une touche du clavier.',
        'Sans écran opérateur qui pilote, l\'hôte répond par une erreur explicite.',
        '« Ouvrir un écran de sortie » n\'a pas d\'adresse : le navigateur exige un vrai clic.',
        'Sans session (mode autonome) : attribuer aux actions les touches F13 à F24 (Préférences, Raccourcis) et régler sur le Stream Deck une '
        'action « Raccourci » ; la fenêtre de Paroles doit alors être au premier plan.',
    ])

    # 15. Raccourcis --------------------------------------------------------
    h += [PageBreak(), h1('15. Raccourcis clavier'),
          P('Chaque raccourci a son bouton. Les touches actives sont rappelées en bas à droite de l\'écran opérateur ; elles se modifient dans '
            'Préférences, onglet Raccourcis (« Changer », « Ajouter », × pour retirer ; une touche déjà utilisée est signalée ; « Rétablir les '
            'touches par défaut » en haut de l\'onglet). Touches par défaut :'),
          tableau(['Action', 'Touche'], [
              ['Ligne suivante', 'Espace ou flèche droite'],
              ['Ligne précédente', 'Flèche gauche'],
              ['Commencer, puis première ligne après l\'intro, puis Saisir la proposition au passage à trou', 'Entrée'],
              ['Case suivante / précédente pendant la saisie', 'Espace ou Tab / Maj+Tab'],
              ['Valider la proposition (jaune)', 'Entrée, dans une case'],
              ['Bloquer la proposition', 'Ctrl+Entrée'],
              ['Révéler le résultat / afficher la correction', 'R / Maj+R'],
              ['Chanson précédente / suivante (hors chanson en cours)', 'Flèche haut / bas'],
              ['Annuler la dernière action', 'Ctrl+Z'],
              ['Noir (second appui : réaffiche)', 'F1'],
              ['Afficher les scores à l\'antenne (second appui : les retire)', 'S'],
              ['Afficher les noms des candidats à l\'antenne (second appui : les retire)', 'N'],
              ['Choix du thème : envoyer à l\'écran (second appui : retirer)', 'T'],
              ['Choix du thème : thème 1 à 4, puis (thème validé) chanson 1, 2', '1, 2, 3, 4 (avec ou sans Maj, ou pavé numérique)'],
              ['Encart des points et des mots manquants', 'P'],
              ['Choix du thème : valider le thème', 'V'],
              ['Choix du thème : étape précédente', 'aucune (à choisir)'],
              ['Choix du thème : préparer la manche 1 / la manche 2', 'aucune (à choisir)'],
              ['Finale : commencer, 2e finaliste, terminer', 'aucune (à choisir)'],
              ['Ouvrir un écran de sortie', 'F2'],
          ], [68, 32])]
    h += puces([
        'Les raccourcis ne fonctionnent pas quand on tape dans un champ (l\'éditeur par exemple). Une touche maintenue enfoncée ne répète pas l\'action.',
        'Dans les cases de la proposition, les touches restent fixes (Entrée, Ctrl+Entrée, Espace, Tab).',
    ])
    h += fig('preferences-raccourcis', 'Préférences, onglet « Raccourcis »', hauteur_max=250)

    # 16. Dépannage ---------------------------------------------------------
    h += [PageBreak(), h1('16. Dépannage'),
          tableau(['Symptôme', 'Cause probable', 'Solution'], [
              ['« Windows a protégé votre ordinateur »', 'Installeur non signé', '« Informations complémentaires » puis « Exécuter quand même ».'],
              ['La session de l\'hôte n\'apparaît pas', 'Réseau « Public », pare-feu non autorisé, autre sous-réseau',
               'Déclarer le réseau « Privé », autoriser Paroles en réseau privé sur les deux postes ; sinon taper l\'adresse de l\'hôte à la main.'],
              ['« Rejoindre » échoue', 'Hôte arrêté, adresse ou port erronés', 'Vérifier l\'adresse dans la barre de titre de l\'hôte (le port peut être 8081 si 8080 était pris).'],
              ['« Un autre écran opérateur pilote l\'émission »', 'Un autre écran pilote déjà', 'Normal pour un poste de secours ; « Prendre la main » seulement si le pilote est en panne.'],
              ['Commande Stream Deck sans effet', 'Fenêtre ouverte dans l\'écran opérateur, ou aucun pilote', 'Fermer la fenêtre ; vérifier que l\'écran opérateur de l\'hôte est ouvert.'],
              ['Source OBS / vMix opaque ou noire', 'Paramètre « fond=transparent » absent', 'Vérifier l\'adresse complète de la source.'],
              ['Préférences ou reprise « perdues »', 'Autre adresse ou autre mode (page web, seul, session)', 'Ouvrir toujours le même mode ; transférer par Enregistrer / Ouvrir une émission.'],
              ['L\'écran de sortie ne s\'ouvre pas (page web)', 'Fenêtres pop-up bloquées', 'Autoriser les pop-up pour cette page (icône à droite de la barre d\'adresse).'],
              ['Le glisser-déposer est refusé', 'Le navigateur ne peut pas lire ce qui est déposé', '« Importer un dossier ».'],
              ['Pas de saisie au passage à trou', 'Chanson « sans trou »', 'Modifier la chanson et marquer les mots à trouver.'],
              ['Joker grisé', 'Plus de joker, déjà utilisé, ou chanson incompatible', 'Lire l\'info-bulle du bouton.'],
              ['Version inattendue', 'Ancienne installation', 'Réinstaller depuis le lien « latest » ; la version est en haut à gauche de l\'écran opérateur.'],
          ], [28, 30, 42], premiere_gras=True)]

    # 17. Annexe ------------------------------------------------------------
    h += [PageBreak(), h1('17. Annexe : rappels techniques'),
          tableau(['Sujet', 'Valeur'], [
              ['Format des écrans de sortie', '1920 × 1080 (scène fixe, mise à l\'échelle de la fenêtre) ; écran opérateur utilisable dès 1366 × 768'],
              ['Couleurs du jeu (par défaut)', 'Proposé #FFD60A (jaune), bloqué #3A8DFF (bleu), juste #2FBF5B (vert), faux #EF3B36 (rouge)'],
              ['Fonds d\'incrustation', 'Noir #000000, vert #00B140, bleu #0047BB, magenta #FF00FF ; bandeau #14213D (gris anthracite #2B2F36 sur fond bleu)'],
              ['Key / Fill', 'Key : découpe en niveaux de gris (blanc = opaque, noir = transparent). Fill : l\'image. Source navigateur à fond transparent, alpha « Straight » dans vMix'],
              ['Réseau de la régie', '172.23.0.xxx, masque 255.255.255.0, passerelle 172.23.0.254, un seul VLAN réservé à l\'émission'],
              ['Ports', 'TCP 8080 (pages, flux d\'affichage, commandes ; port suivant si pris, jusqu\'à 8089) ; UDP 41234 (annonces des sessions)'],
              ['Reconnaissance des postes', 'Annonce de l\'hôte chaque seconde par diffusion sur le sous-réseau ; session retirée de la liste après 4 s sans annonce'],
              ['Fichiers', 'Chanson : .txt UTF-8 ; émission : .json ; journal : .csv (heure HH:MM:SS.mmm)'],
              ['Navigateur (page web)', 'Google Chrome ou Microsoft Edge à jour ; Firefox en secours'],
              ['Police à l\'écran', 'Atkinson Hyperlegible (licence SIL OFL 1.1), embarquée'],
              ['Internet', 'Jamais utilisé : aucun appel extérieur, aucun CDN'],
          ], [28, 72], premiere_gras=True)]
    return h


# ===========================================================================
# 2. PROTOCOLE DE TEST (remplissable)
# ===========================================================================
class Protocole:
    def __init__(self):
        self.champ = Compteur()
        self.compteurs = {}

    def tests(self, lettre, lignes):
        """Tableau N° / Action / Résultat attendu / OK / NOK / Remarques, numéroté par lettre (A1, A2...)."""
        largeurs = [26, 146, 138, 22, 28, LARGEUR_UTILE - 360]
        donnees = [[P(t, 'entete') for t in ['N°', 'Action / vérification', 'Résultat attendu', 'OK', 'NOK', 'Remarques']]]
        for action, attendu in lignes:
            n = self.compteurs.get(lettre, 0) + 1
            self.compteurs[lettre] = n
            ident = lettre + str(n)
            donnees.append([P(ident, 'cellule_gras'), P(action, 'cellule'), P(attendu, 'cellule'),
                            CaseACocher(self.champ(ident + '_ok'), info=ident + ' OK'),
                            CaseACocher(self.champ(ident + '_nok'), info=ident + ' NOK'),
                            ChampTexte(self.champ(ident + '_rem'), largeurs[5] - 8, 26, True, ident + ' remarques')])
        t = Table(donnees, colWidths=largeurs, repeatRows=1)
        style = [('BACKGROUND', (0, 0), (-1, 0), MARINE), ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                 ('VALIGN', (3, 1), (4, -1), 'MIDDLE'), ('ALIGN', (3, 1), (4, -1), 'CENTER'),
                 ('LEFTPADDING', (0, 0), (-1, -1), 4), ('RIGHTPADDING', (0, 0), (-1, -1), 4),
                 ('TOPPADDING', (0, 0), (-1, -1), 4), ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
                 ('LINEBELOW', (0, 0), (-1, -1), 0.5, GRIS_FILET), ('BOX', (0, 0), (-1, -1), 0.5, GRIS_FILET)]
        for i in range(1, len(donnees)):
            if i % 2 == 0:
                style.append(('BACKGROUND', (0, i), (-1, i), FOND_LIGNE))
        t.setStyle(TableStyle(style))
        return [t, espace(8)]

    @staticmethod
    def titre(texte):
        return [CondPageBreak(150), h1(texte)]

    def formulaire(self, lignes, largeur_libelle=150, hauteur=16):
        """Tableau libellé / champ à remplir."""
        donnees = []
        for libelle in lignes:
            multi = isinstance(libelle, tuple)
            texte, haut = (libelle[0], libelle[1]) if multi else (libelle, hauteur)
            donnees.append([P(texte, 'libelle'), ChampTexte(self.champ('id'), LARGEUR_UTILE - largeur_libelle - 12, haut, multi, texte)])
        t = Table(donnees, colWidths=[largeur_libelle, LARGEUR_UTILE - largeur_libelle])
        t.setStyle(TableStyle([('VALIGN', (0, 0), (-1, -1), 'MIDDLE'), ('LINEBELOW', (0, 0), (-1, -1), 0.5, GRIS_FILET),
                               ('BOX', (0, 0), (-1, -1), 0.5, GRIS_FILET), ('LEFTPADDING', (0, 0), (-1, -1), 5),
                               ('TOPPADDING', (0, 0), (-1, -1), 4), ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
                               ('BACKGROUND', (0, 0), (0, -1), FOND_LIGNE)]))
        return t


def histoire_protocole():
    pr = Protocole()
    h = []
    h += [P('<b>Version du logiciel testée :</b> ' + VERSION, 'couverture'),
          P('<b>Pour :</b> formateur et techniciens de la régie chargés de valider Paroles en conditions réelles', 'couverture'),
          P('Document remplissable : cocher OK / NOK et saisir les remarques directement dans un lecteur PDF (Adobe Acrobat Reader, '
            'navigateur, Aperçu...) ou imprimer le document.', 'couverture'),
          P('Ce qui a déjà été vérifié par le développement : tests automatisés des règles du jeu, du serveur local et de la '
            'reconnaissance des postes ; tests de l\'interface dans un vrai navigateur (Chromium) ; deux instances réelles de '
            'l\'application installée qui se trouvent et se synchronisent ; fabrication de l\'installeur Windows et installation '
            'silencieuse vérifiée. <b>N\'ont pas été testés</b> : de vrais postes Windows du réseau de la régie (SmartScreen, '
            'pare-feu, découverte entre deux PC), deux moniteurs et le plein écran, Chrome et Edge réels, la carte DeckLink, '
            'vMix ou OBS, le mélangeur MVS-3000A, le Stream Deck et Companion. C\'est l\'objet de ce protocole.', 'couverture')]
    h += debut_couverture() + [PageBreak()] + sommaire() + [PageBreak()]

    h += [h1('1. Mode opératoire')]
    h += puces([
        'Dérouler les sections dans l\'ordre : chaque section suppose les précédentes validées.',
        'Pour chaque test : réaliser l\'action, comparer au résultat attendu, cocher OK ou NOK. Test non réalisé : laisser vide et l\'indiquer en remarque (NT).',
        'Tout NOK fait l\'objet d\'une fiche d\'anomalie (section 21), avec si possible une capture ou une photo, le fichier d\'émission (.json) et le journal exporté (.csv).',
        'Vérifier la version avant tout essai : en haut à gauche de l\'écran opérateur, elle doit être ' + VERSION + '.',
        'Les tests de la section 17 (endurance) et 19 (répétition générale) se font en dernier, sur la configuration définitive.',
        'Durée indicative : une demi-journée pour les sections 3 à 16, plus l\'endurance (4 h, sans surveillance continue).',
    ])
    h += [encadre('Gravité des anomalies', '<b>Bloquant</b> : empêche l\'exploitation (plantage, écran de sortie noir, mauvais mot à l\'antenne, '
                  'révélation prématurée). <b>Majeur</b> : exploitable avec contournement. <b>Mineur</b> : gêne sans risque antenne. '
                  '<b>Cosmétique</b> : présentation.', 'info'),
          h1('2. Identification et matériel'), h2('2.1 Configuration testée'),
          pr.formulaire(['Testeur', 'Date(s) du test', 'Version Paroles (haut gauche de l\'écran opérateur)', 'PC hôte (modèle, nom du poste)',
                         'PC hôte : Windows (version, build)', 'Adresse IP du PC hôte', 'Autres postes (modèle, nom, adresse IP)',
                         'Écrans (opérateur, prompteur, incrustation : modèle, résolution, mise à l\'échelle)', 'Réseau (switch, VLAN, profil Privé)',
                         'Navigateur de la page web de secours (version)', 'Carte DeckLink (modèle, version Desktop Video)',
                         'Logiciel d\'incrustation (vMix ou OBS, version)', 'Mélangeur / keyer (modèle, format vidéo)',
                         'Stream Deck (modèle) et Companion (version)'], 190),
          CondPageBreak(200), h2('2.2 Matériel et fichiers à préparer'),
          tableau(['Élément', 'Usage dans les tests'], [
              ['Paroles-Setup.exe (lien « latest ») et Paroles-Secours-page-web.zip', 'Installation, secours'],
              ['Deux PC Windows 10 / 11 du VLAN de la régie, deux moniteurs au moins sur l\'un d\'eux', 'Session partagée, plein écran'],
              ['8 chansons en .txt (paroles réelles de l\'émission, gardées hors du dépôt), dont une sans crochets, une sans fausses propositions et une à deux passages à trou séparés par une ligne en clair', 'Import, jeu, jokers'],
              ['Une clé USB', 'Copie de secours, transfert du fichier d\'émission'],
              ['Carte DeckLink, câbles SDI, mélangeur MVS-3000A, moniteur de forme d\'onde', 'Incrustation key / fill'],
              ['vMix 29 ou OBS 32 sur le PC d\'incrustation', 'Source navigateur transparente'],
              ['Stream Deck et Bitfocus Companion', 'Pilotage à distance'],
              ['Une montre ou l\'horloge de régie', 'Journal, endurance'],
          ], [70, 30])]

    h += [PageBreak(), h1('3. Installation et démarrage')]
    h += pr.tests('A', [
        ('Télécharger Paroles-Setup.exe (lien « latest ») et l\'exécuter.', 'SmartScreen peut avertir ; après « Exécuter quand même », l\'assistant en français s\'ouvre.'),
        ('Installer avec les options par défaut.', 'Installation sans erreur ni droits administrateur ; raccourcis bureau et menu Démarrer présents.'),
        ('Lancer Paroles.', 'Accueil à trois cartes, « version ' + VERSION + ' », nom du poste et adresse 172.23.0.xxx.'),
        ('Pare-feu Windows : à la première demande, autoriser sur les réseaux privés.', 'Paroles autorisé ; aucune autre fenêtre d\'erreur.'),
        ('Relancer Paroles alors qu\'il est déjà ouvert.', 'La fenêtre existante revient au premier plan, pas de seconde instance.'),
        ('Menu « Paroles » (Alt) : Plein écran, puis Quitter.', 'Plein écran puis fermeture propres.'),
        ('Installer par-dessus une version précédente (si présente).', 'Mise à jour sans désinstaller ; nouvelle version affichée.'),
        ('Paramètres Windows &gt; Applications &gt; Paroles &gt; Désinstaller, puis réinstaller.', 'Désinstallation propre ; réinstallation sans erreur.'),
    ])
    h += pr.titre('4. Préparation des chansons')
    h += pr.tests('B', [
        ('Travailler seul, puis « Importer un dossier » contenant les 8 .txt.', 'Les 8 chansons apparaissent, classées par thème ; compte rendu d\'import correct.'),
        ('Glisser-déposer un dossier de .txt sur la fenêtre.', 'Import identique ; message clair si le dépôt est illisible.'),
        ('Importer la chanson sans crochets.', 'Importée avec la pastille orange « sans trou ».'),
        ('Nouvelle chanson : taper 4 lignes, sélectionner des mots, « Marquer comme mots à trouver ».', 'Mots entre crochets et surlignés ; « Démarquer » les retire.'),
        ('Saisir une fausse proposition avec un nombre de mots différent.', 'Refusée, avec le nombre de mots attendu.'),
        ('Aperçu de la chanson.', 'Les « _ » remplacent les mots à trouver.'),
        ('Filtre « Thème », Monter, Descendre.', 'Filtrage et ordre corrects à l\'intérieur du thème.'),
        ('Maj+clic puis Ctrl+clic dans la conduite ; « Exporter les n chansons » dans un dossier.', 'Sélection conforme ; un .txt par chanson, relisible par import.'),
        ('« Supprimer (n) » sur 2 chansons, confirmer.', 'Les 2 chansons sont retirées, les autres restent.'),
        ('Accents, apostrophes, ponctuation dans un titre et des paroles.', 'Affichage correct partout (conduite, écrans, export).'),
    ])
    h += pr.titre('5. Écrans de sortie (un seul PC)')
    h += pr.tests('C', [
        ('« Ouvrir un écran de sortie » deux fois.', 'Écran 1 (prompteur) et écran 2 (incrustation) en fenêtres ; voyants orange.'),
        ('Glisser chaque fenêtre sur son moniteur, double-clic.', 'Plein écran sans curseur ni texte ; voyants verts.'),
        ('Double-clic à nouveau, puis Échap après un nouveau plein écran.', 'Retour en fenêtre dans les deux cas.'),
        ('Clic sur un voyant ouvert, confirmer ; clic sur le voyant fermé.', 'L\'écran se ferme, puis se rouvre.'),
        ('Fond de l\'incrustation : noir, vert, bleu, magenta.', 'Fond changé ; bandeau toujours opaque (gris anthracite sur bleu).'),
        ('Noir (F1), puis F1 à nouveau.', 'Écrans vidés (l\'incrustation garde son fond), puis réaffichés.'),
        ('Recharger un écran de sortie (F5) pendant une chanson.', 'Affichage en cours retrouvé seul.'),
        ('Taper Espace sur l\'écran de sortie en plein écran.', 'La ligne suivante passe sur l\'écran opérateur.'),
        ('Mise à l\'échelle Windows 125 % sur l\'écran opérateur (1366 × 768 si possible).', 'Tout reste lisible et cliquable.'),
    ])
    h += pr.titre('6. Déroulé d\'une chanson')
    h += pr.tests('D', [
        ('Choisir candidat et points, Charger une chanson.', 'Étape « Chanson chargée » ; rien à l\'antenne.'),
        ('Afficher le titre, puis Commencer.', 'Titre en fondu, puis écran sans paroles (intro).'),
        ('Afficher la première ligne, puis Ligne suivante jusqu\'au trou.', 'Défilement fluide du bas vers le haut ; ligne suivante plus petite ; trou en « _ ».'),
        ('Ligne précédente, puis suivante.', 'Retour et avance sans saut de ligne.'),
        ('Saisir la proposition, taper les mots sans valider.', 'Rien ne s\'affiche à l\'antenne ; bordure orange sur les cases.'),
        ('Entrée.', 'Proposition en jaune à l\'antenne, à la place des « _ ».'),
        ('Corriger un mot, Entrée.', 'Nouvelle proposition affichée.'),
        ('Ctrl+Entrée (Bloquer).', 'Proposition en bleu ; suggestions Juste / Faux à côté des cases.'),
        ('Basculer une suggestion Juste / Faux.', 'Bascule prise en compte au résultat.'),
        ('Révéler le résultat (R).', 'Justes en vert, faux en rouge ; aucun texte « Bonne / Mauvaise réponse » ; résultat dans la conduite.'),
        ('Afficher la correction (Maj+R).', 'Mots faux remplacés par les bons en vert ; aucun mot ne bouge.'),
        ('Ligne suivante après la correction.', 'La suite de la chanson s\'affiche.'),
        ('Pendant une saisie, Annuler la dernière action.', 'Validation annulée à l\'antenne, mots tapés conservés (bordure orange).'),
        ('Arrêter la chanson en cours, confirmer.', 'Écrans vidés, chanson fermée.'),
        ('Chanson à deux passages : Ligne suivante jusqu\'à la ligne en clair entre les deux.', 'Cadres « Passage à trou 1 sur 2 » et « 2 sur 2 » ; la ligne en clair s\'affiche normalement, étape « Défilement ».'),
        ('Même chanson : Saisir la proposition, bloquer, révéler.', 'Une case par mot caché des deux passages ; l\'antenne ne montre que les lignes à trou ; une seule révélation, tout ou rien.'),
        ('Charger une autre chanson pendant une chanson.', 'Confirmation demandée avant de changer.'),
        ('Proposition entièrement juste, puis mot mal orthographié mais accepté.', 'Points accordés au candidat (tout ou rien).'),
    ])
    h += pr.titre('7. Jokers')
    h += pr.tests('E', [
        ('À la saisie, joker « 2 mots ».', 'Fenêtre avec 2 mots cochés ; un 3e mot décoche le plus ancien.'),
        ('« Révéler ces 2 mots ».', 'Mots en vert à l\'antenne, cases verrouillées ; compteur à 0.'),
        ('Annuler la dernière action.', 'Joker rendu ; frappe des autres cases conservée.'),
        ('Joker « 2 propositions ».', 'A et B à l\'antenne ; « bonne » repérée pour l\'opérateur seulement.'),
        ('Cliquer la version choisie par le candidat.', 'Cases remplies en jaune, versions retirées ; correction encore possible.'),
        ('Chanson sans fausse proposition.', 'Joker « 2 propositions » grisé, info-bulle explicite.'),
        ('Après le résultat : Rejouer la chanson, « Rendre les jokers ».', 'Chanson au début, résultat effacé, jokers rendus.'),
        ('Rejouer avec « Garder les jokers consommés ».', 'Compteurs inchangés.'),
        ('Changer de candidat en jeu.', 'Le bloc Jokers montre ceux du nouveau candidat.'),
    ])
    h += pr.titre('8. Candidats et scores')
    h += pr.tests('F', [
        ('Candidats et scores… : 3 candidats nommés.', 'Noms repris dans « En jeu », les scores et à l\'antenne.'),
        ('Points « Finale », saisir une valeur, jouer.', 'Valeur saisie comptée si la réponse est juste ; « La même chanson » n\'existe plus.'),
        ('Hors chanson : Afficher les scores (S), Afficher les noms (N).', 'Incrustation : chiffre dans chaque cadre de score, noms dans leurs cartouches ; prompteur : scores en plein écran.'),
        ('Pendant une chanson : S et N, puis ligne suivante, saisie, révélation.', 'Scores et noms restent sur l\'incrustation sans cacher les paroles ; le prompteur garde ses paroles.'),
        ('S puis N une seconde fois ; Noir pendant que les cadres sont affichés.', 'Cadres retirés ; Noir coupe aussi les cadres.'),
        ('Ajustement -5 sur un candidat.', 'Total corrigé.'),
        ('Rejouer une chanson déjà jouée.', 'Comptée une seule fois, avec son dernier résultat.'),
        ('Remettre les scores à zéro, confirmer.', 'Scores à 0, chansons « à venir », jokers rendus.'),
        ('Choix du thème : Préparer… (choisir deux fois le même thème, puis 4 thèmes différents avec leurs points), Préparer.', 'Erreur affichée et « Préparer » grisé, puis accepté ; avertissement orange si le nombre de mots ne suit pas la table ; rien à l\'écran.'),
        ('T, puis 2, puis V.', 'Les 4 thèmes un par un ; le 2e en surbrillance, les autres atténués ; il clignote, monte, les 2 chansons arrivent (titre, artiste - année).'),
        ('Clic sur une chanson, puis Afficher le titre.', 'Chanson en surbrillance et chargée ; « En jeu » montre le candidat du tour et les points du thème ; le choix quitte l\'écran au titre.'),
        ('Touche P, puis P.', 'Encart « points » et « mots manquants » sur l\'incrustation, puis retiré.'),
        ('Importer les .txt avec « # manche: » et « # points: ». Préparer…, Manche : « Manche 2 », Enregistrer la manche ; puis bouton « Manche 2 ».', 'Fenêtre remplie avec les 4 thèmes de la manche 2, rangés par points ; enregistrée ; le bouton la prépare d\'un clic, rien à l\'écran.'),
        ('4 candidats (Candidats et scores…). Bouton « Manche 2 », Afficher les scores et les noms.', 'À l\'écran : candidats 3 et 4 seulement ; « Au tour de » l\'un d\'eux ; case « À l\'écran » sur ces 2 candidats.'),
        ('Préparer la finale… : chanson du thème « Finale », finalistes proposés, valeur 100. Commencer la finale.', 'Le gagnant de chaque manche, le meilleur score en premier ; chanson chargée, 1er finaliste « En jeu » à 100 points, finalistes à l\'écran.'),
        ('Finale : jouer le 1er (mauvaise réponse), Faire chanter le 2e finaliste, jouer (bonne réponse), Terminer la finale.', 'La chanson repart du début pour le 2e, sans la proposition du 1er ; 100 points au 2e ; résultats au journal.'),
        ('Préparer la finale avec « Garder les points des manches » décoché, commencer, afficher les scores.', 'À l\'écran : seulement les points de la finale ; totaux complets dans la conduite.'),
        ('Après la chanson : T pour retirer le choix, puis T.', 'Le thème joué est grisé et refusé ; « Au tour de » l\'autre candidat ; « Remettre en jeu » ou un clic droit le rend.'),
        ('Sur le PC de diffusion : regarder les animations du choix sur l\'incrustation et le prompteur.', 'Animations fluides ; prompteur lisible en noir et blanc.'),
    ])
    h += pr.titre('9. Préférences et raccourcis')
    h += pr.tests('G', [
        ('Préférences, Émission : renommer l\'émission, Enregistrer.', 'Nouveau nom dans le bandeau.'),
        ('Écrans de sortie : taille du texte 150 %, lignes, couleurs du jeu.', 'Rendu modifié à l\'antenne ; lisibilité du prompteur à distance réelle.'),
        ('Jeu : 2 jokers « 2 mots » par candidat.', 'Compteur à 2.'),
        ('Raccourcis : changer « Ligne suivante » vers une autre touche, puis recharger.', 'Nouvelle touche active et conservée.'),
        ('Attribuer une touche déjà utilisée.', 'Conflit signalé (« Remplacer » ou « Annuler »).'),
        ('Rétablir les touches par défaut ; Valeurs par défaut.', 'Retour aux réglages d\'origine.'),
        ('Habillage : « Cadre d\'essai », Enregistrer, dérouler une chanson jusqu\'à la saisie.', 'Cadre violet à l\'incrustation ; coins intacts quand le bandeau grandit ; prompteur inchangé.'),
        ('Habillage, Scores : Déplacer « Candidat 2 », glisser son cadre dans l\'aperçu ; puis « Les deux », flèches.', 'Seul le candidat 2 bouge, puis les deux ensemble ; X et Y suivent ; rendu identique à l\'antenne après Enregistrer.'),
        ('Habillage : Grille, Aimanter ; carton de référence (photo ou export d\'un carton) ; caler scores et noms dessus.', 'Éléments posés sur les cases du carton ; le carton n\'apparaît jamais sur les écrans de sortie.'),
        ('Habillage : Essai en direct, régler un élément, puis Annuler.', 'Les écrans suivent le réglage avec la grille ; tout revient comme avant à l\'annulation.'),
        ('Sur le vrai mélangeur : incrustation sur un carton, comparer la place des cadres.', 'Cadres alignés sur le carton ; ajuster X et Y si besoin.'),
        ('Habillage : choisir le PNG des étudiants, régler ajustement, bord et position.', 'Aperçu fidèle ; rendu identique à l\'antenne ; texte bien placé dans le cadre.'),
        ('Habillage : choisir une vidéo ou une image de plus de 1,5 Mo.', 'Refus avec un message clair ; rien ne change.'),
        ('Habillage, Noms : « Importer une police… » (fichier TTF ou OTF de la charte), Enregistrer.', 'Noms dans cette police sur l\'incrustation, sur les deux PC de sortie ; prompteur inchangé.'),
        ('Habillage : « Même police pour tous les éléments », décocher « Gras », dérouler une chanson.', 'Paroles, scores et noms dans la police choisie, sans gras ; ligne trop longue toujours réduite pour tenir.'),
        ('Habillage, Bandeau : « Police installée sur ce PC… », taper Arial Black, puis un nom inventé.', '« trouvée sur ce PC », puis « introuvable » ; le texte garde alors la police de Paroles.'),
        ('Habillage : « Lister les polices de ce PC » (application installée).', 'Liste des polices du PC proposée dans le champ ; sinon message clair.'),
        ('Habillage : importer une image renommée en .ttf.', 'Refus avec un message clair ; rien ne change.'),
        ('Habillage, Thèmes : « Thème choisi », glisser le cartouche ; Chansons : « Les deux », flèches.', 'Seule la place choisie bouge, puis les deux chansons ensemble ; rendu identique au choix du thème suivant.'),
        ('Sur le PC de diffusion, avec l\'image des étudiants : défilement rapide pendant 5 min, saisie, révélation.', 'Défilement fluide, aucune saccade ni retard visible.'),
        ('Recharger l\'écran d\'incrustation ; ouvrir l\'émission enregistrée sur un autre poste.', 'L\'image et la police reviennent seules ; l\'habillage suit l\'émission.'),
    ])
    h += pr.titre('10. Sauvegarde, fichier d\'émission et journal')
    h += pr.tests('H', [
        ('En pleine saisie, recharger l\'écran opérateur (F5), « Reprendre ».', 'Tout est retrouvé, curseur dans la case en cours.'),
        ('Fermer Paroles brutalement (Gestionnaire des tâches) en pleine chanson, relancer.', 'Proposition « Reprendre là où on en était ? » ; reprise complète.'),
        ('Enregistrer l\'émission.', 'Fichier « nom AAAA-MM-JJ.json » ; point orange retiré.'),
        ('Nouvelle émission (proposer « Enregistrer d\'abord »), puis Ouvrir une émission.', 'Conduite vide, puis émission complète rechargée.'),
        ('Journal : exporter le .csv, ouvrir dans Excel.', 'Colonnes Date, Heure (ms), Chanson, Candidat, Événement, Détail ; accents corrects.'),
        ('Comparer l\'heure du journal à l\'horloge de régie.', 'Écart noté (calage du timecode des caméras).'),
    ])
    h += pr.titre('11. Session partagée entre deux postes')
    h += pr.tests('J', [
        ('PC hôte : Créer la session.', 'Écran opérateur avec « Mode serveur » ; adresse dans la barre de titre.'),
        ('PC 2 : lancer Paroles.', '« Session de [nom de l\'hôte] » avec adresse et version, en quelques secondes.'),
        ('PC 2 : rôle « Écran de sortie 1 », moniteur, Rejoindre.', 'Prompteur en plein écran sur le bon moniteur ; voyant de l\'hôte à jour.'),
        ('PC 2 : rejoindre aussi en « Écran de sortie 2 » sur l\'autre moniteur.', 'Les deux écrans affichés et synchronisés.'),
        ('Dérouler une chanson complète sur l\'hôte.', 'Le PC 2 suit sans décalage visible (saisie, blocage, révélation, correction, jokers).'),
        ('PC 2 : taper Espace sur un écran de sortie.', 'La ligne avance sur l\'hôte.'),
        ('PC 2 : Fermer l\'écran 2 ; Échap et F11 sur l\'écran 1.', 'Fermeture ; sortie et retour du plein écran.'),
        ('PC 2 (ou PC 3) : rôle « Écran opérateur de secours ».', 'Voile « ne pilote pas » avec l\'adresse du pilote ; touches sans effet.'),
        ('Saisie manuelle de l\'adresse de l\'hôte et du port 8080.', 'Le poste rejoint la session sans la liste.'),
        ('Hôte : Revenir à l\'accueil.', 'Session arrêtée ; elle disparaît de la liste du PC 2 en 4 s environ.'),
    ])
    h += pr.titre('12. OBS, vMix et DeckLink')
    h += pr.tests('K', [
        ('vMix (ou OBS) : source navigateur ecran=2&amp;fond=transparent en 1920 × 1080.', 'Bandeau seul, fond transparent, aucun texte d\'aide.'),
        ('Sortie DeckLink key / fill vers le MVS-3000A (vMix : Alpha « Straight »).', 'Incrustation propre sur le mélangeur.'),
        ('Moniteur de forme d\'onde : key.', 'Key à 100 % sur le bandeau, 0 % ailleurs.'),
        ('Mot en mouvement (défilement) : comparer key et fill.', 'Pas de décalage key / fill visible.'),
        ('Révélation : couleurs verte et rouge à l\'image finale.', 'Couleurs fidèles, lisibles sur le décor.'),
        ('Source ecran=1&amp;fond=transparent (prompteur) si utile.', 'Prompteur sans fond.'),
        ('Mode autonome : capture de fenêtre de l\'écran 2 sur fond magenta, détourage.', 'Découpe propre (méthode de secours).'),
    ])
    h += pr.titre('13. Stream Deck et Companion')
    h += pr.tests('L', [
        ('Companion, Generic HTTP : bouton GET …/action/ligneSuivante.', 'La ligne avance, Paroles n\'étant pas au premier plan.'),
        ('Boutons etapeSuivante, bloquer, reveler, corriger.', 'Chaque étape se déclenche dans l\'ordre.'),
        ('Boutons manche1, choixTheme, choix2, validerTheme, choix1, encart, retourChoix, finale, finaleSecond, finaleFin.', 'Choix du thème piloté depuis le Stream Deck, comme au clavier.'),
        ('Boutons annuler, noir, scores, noms, chansonSuivante.', 'Effets conformes au tableau du mode d\'emploi (chapitre 14).'),
        ('Commande pendant qu\'une fenêtre est ouverte (Préférences).', 'Aucune action.'),
        ('Commande sans écran opérateur pilote (hôte fermé).', 'Erreur explicite côté Companion, rien ne plante.'),
        ('Mode autonome : touches F13 à F24 attribuées, action « Raccourci » du Stream Deck.', 'Actions déclenchées, fenêtre au premier plan.'),
    ])
    h += pr.titre('14. Secours : page web et lanceur')
    h += pr.tests('M', [
        ('Extraire Paroles-Secours-page-web.zip, double-clic sur app/Paroles-app.html (Chrome puis Edge).', 'Application complète, même version, sans installation.'),
        ('Câble réseau débranché.', 'Fonctionnement identique (aucun appel à Internet).'),
        ('Écrans de sortie en page web.', 'S\'ouvrent (pop-up autorisées) et suivent l\'opérateur.'),
        ('Lanceur Lancer-Paroles-serveur.cmd (si Node.js présent).', 'Fenêtre noire avec les liens ; écran opérateur ouvert en mode serveur.'),
        ('Passer une émission de la page web à l\'application : Enregistrer, puis Ouvrir une émission.', 'Émission et préférences retrouvées.'),
    ])
    h += pr.titre('15. Robustesse et pannes')
    h += pr.tests('N', [
        ('Fermer un écran de sortie en pleine chanson, le rouvrir.', 'Affichage en cours retrouvé.'),
        ('Débrancher le câble réseau du PC 2 10 s, rebrancher.', 'L\'écran du PC 2 reprend l\'affichage en cours.'),
        ('Hôte : recharger l\'écran opérateur (F5).', 'Il garde la main ; reprise proposée.'),
        ('Hôte : fermer seulement l\'écran opérateur (serveur actif), poste de secours : Prendre la main.', 'Le poste de secours pilote ; écrans toujours synchronisés.'),
        ('Fermer complètement Paroles sur l\'hôte, recréer la session.', 'Les postes rejoignent à nouveau ; émission rechargée par Reprendre ou par le fichier.'),
        ('Clics rapides répétés sur Ligne suivante ; touche maintenue.', 'Aucun saut de ligne involontaire (pas de répétition de touche).'),
    ])
    h += pr.titre('16. Ergonomie en régie')
    h += pr.tests('Q', [
        ('Lisibilité du prompteur à la distance réelle du candidat.', 'Ligne à chanter lisible sans effort ; taille réglée notée.'),
        ('Lisibilité de l\'incrustation sur le retour programme.', 'Bandeau lisible, zone de sécurité respectée.'),
        ('Opérateur novice : dérouler une chanson avec la seule aide du mode d\'emploi.', 'Réussi sans aide extérieure.'),
        ('Pénombre de la régie : lisibilité de l\'écran opérateur.', 'Couleurs et contrastes suffisants.'),
    ])
    h += pr.titre('17. Endurance')
    h += pr.tests('O', [
        ('Session partagée ouverte 4 h, une chanson toutes les 10 min environ.', 'Aucun ralentissement, aucun plantage, écrans toujours synchronisés.'),
        ('Gestionnaire des tâches : mémoire de Paroles au début et à la fin.', 'Valeurs notées ; pas de croissance continue.'),
        ('Après 4 h : journal exporté.', 'Tous les événements présents, heures cohérentes.'),
    ])
    h += [CondPageBreak(300), h1('18. Points de vigilance avant exploitation')]
    vigilance = [
        ('Version', 'Même version sur tous les postes (accueil et écran opérateur).'),
        ('Réseau', 'Profil « Privé », Paroles autorisé au pare-feu sur chaque poste ; adresse de l\'hôte notée.'),
        ('Windows', 'Mises à jour suspendues, veille et économiseur désactivés, notifications coupées.'),
        ('Écrans', 'Prompteur et incrustation en plein écran sur le bon moniteur, 1920 × 1080.'),
        ('Conduite', '8 chansons vérifiées : mots à trouver, fausses propositions, thèmes, orthographe relue.'),
        ('Candidats', 'Noms saisis, scores à zéro, jokers rendus après la générale.'),
        ('Incrustation', 'Source transparente, key / fill vérifiés sur la forme d\'onde, format du mélangeur.'),
        ('Pilotage', 'Stream Deck et raccourcis testés juste avant le tournage.'),
        ('Journal', 'Journal vidé après la générale ; horloge du PC calée sur la régie.'),
        ('Secours', 'Fichier d\'émission et chansons sur clé USB ; pack page web de secours présent ; poste opérateur de secours prêt.'),
        ('Sauvegarde', 'Émission enregistrée après les dernières corrections.'),
    ]
    donnees = [[P(t, 'entete') for t in ['Point', 'À vérifier', 'Fait']]]
    for point, texte in vigilance:
        donnees.append([P(point, 'cellule_gras'), P(texte, 'cellule'), CaseACocher(pr.champ('vigilance'), info=point)])
    t = Table(donnees, colWidths=[80, LARGEUR_UTILE - 116, 36], repeatRows=1)
    t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, 0), MARINE), ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                           ('ALIGN', (2, 1), (2, -1), 'CENTER'), ('LINEBELOW', (0, 0), (-1, -1), 0.5, GRIS_FILET),
                           ('BOX', (0, 0), (-1, -1), 0.5, GRIS_FILET), ('TOPPADDING', (0, 0), (-1, -1), 4),
                           ('BOTTOMPADDING', (0, 0), (-1, -1), 5)]))
    h += [t, espace(8), P('<b>Procédure de repli à définir avec la régie</b>', 'h3'),
          pr.formulaire([('Repli si le PC hôte tombe en panne', 46), ('Repli si l\'incrustation est perdue', 46)], 150)]
    h += pr.titre('19. Répétition générale en conditions réelles')
    h += pr.tests('P', [
        ('Émission complète : 8 chansons, les deux jokers, deux écrans de sortie en plein écran.', 'Tout s\'enchaîne sans incident.'),
        ('Correction d\'une saisie erronée pendant le direct.', 'Correction propre, sans frappe visible à l\'antenne.'),
        ('Scores à l\'antenne en fin d\'émission.', 'Totaux exacts.'),
        ('Validation par le réalisateur (lisibilité, durée, position).', 'Validation obtenue ; corrections notées.'),
        ('Retour programme : l\'incrustation à l\'image finale.', 'Rendu identique aux aperçus.'),
    ])

    # Synthèse
    h += [PageBreak(), h1('20. Synthèse et décision')]
    domaines = [('Installation', 'A'), ('Préparation des chansons', 'B'), ('Écrans de sortie', 'C'), ('Déroulé d\'une chanson', 'D'),
                ('Jokers', 'E'), ('Candidats et scores', 'F'), ('Préférences et raccourcis', 'G'), ('Sauvegarde et journal', 'H'),
                ('Session partagée', 'J'), ('OBS, vMix, DeckLink', 'K'), ('Stream Deck', 'L'), ('Secours', 'M'),
                ('Robustesse', 'N'), ('Ergonomie', 'Q'), ('Endurance', 'O'), ('Répétition générale', 'P')]
    donnees = [[P(t, 'entete') for t in ['Domaine', 'Tests', 'OK', 'Réserves', 'NOK', 'Commentaire']]]
    for nom, lettre in domaines:
        donnees.append([P(nom, 'cellule'), P(lettre, 'cellule_gras'),
                        CaseACocher(pr.champ('synth_ok'), info=nom + ' OK'), CaseACocher(pr.champ('synth_res'), info=nom + ' réserves'),
                        CaseACocher(pr.champ('synth_nok'), info=nom + ' NOK'), ChampTexte(pr.champ('synth_com'), 160, 13, False, nom)])
    t = Table(donnees, colWidths=[150, 40, 36, 50, 36, LARGEUR_UTILE - 312], repeatRows=1)
    t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, 0), MARINE), ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                           ('ALIGN', (1, 1), (4, -1), 'CENTER'), ('LINEBELOW', (0, 0), (-1, -1), 0.5, GRIS_FILET),
                           ('BOX', (0, 0), (-1, -1), 0.5, GRIS_FILET), ('TOPPADDING', (0, 0), (-1, -1), 3),
                           ('BOTTOMPADDING', (0, 0), (-1, -1), 3)]))
    decision = Table([[P('Décision', 'libelle'), CasesLibellees(pr.champ('decision'), ['Apte au tournage', 'Apte avec réserves', 'Non apte'],
                                                                LARGEUR_UTILE - 120)]], colWidths=[110, LARGEUR_UTILE - 110])
    decision.setStyle(TableStyle([('BOX', (0, 0), (-1, -1), 0.5, GRIS_FILET), ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                                  ('BACKGROUND', (0, 0), (0, -1), FOND_LIGNE), ('TOPPADDING', (0, 0), (-1, -1), 6),
                                  ('BOTTOMPADDING', (0, 0), (-1, -1), 6)]))
    h += [t, espace(10), decision, espace(4),
          pr.formulaire([('Réserves / conditions', 60), ('Nom, date, signature', 40)], 110)]

    # Fiches d'anomalie
    h += [PageBreak(), h1('21. Fiches d\'anomalie'),
          P('Une fiche par anomalie. Joindre si possible le fichier d\'émission (.json), le journal exporté (.csv), le fichier .txt '
            'de la chanson concernée et une capture ou une photo de l\'écran. Ces fiches permettent de reproduire et corriger le problème.')]
    for n in range(1, 5):
        h += [fiche_anomalie(pr, n), espace(14)]
    return h


def fiche_anomalie(pr, n):
    largeur_libelle = 150
    champ = LARGEUR_UTILE - largeur_libelle - 12

    def texte(libelle, haut=14, multi=False):
        return [P(libelle, 'libelle'), ChampTexte(pr.champ('anomalie' + str(n)), champ, haut, multi, libelle)]

    lignes = [[P('Fiche d\'anomalie n° ' + str(n), 'entete'), ''],
              texte('Test concerné (N°)'), texte('Date et heure'),
              [P('Gravité', 'libelle'), CasesLibellees(pr.champ('gravite' + str(n)), ['Bloquant', 'Majeur', 'Mineur', 'Cosmétique'], champ)],
              texte('Description (ce qui se passe)', 42, True), texte('Étapes pour reproduire', 42, True),
              texte('Résultat attendu', 26, True),
              [P('Reproductible ?', 'libelle'), CasesLibellees(pr.champ('reproductible' + str(n)), ['Toujours', 'Parfois', 'Une seule fois'], champ)],
              texte('Contournement trouvé', 26, True), texte('Capture / photo / fichier joint')]
    t = Table(lignes, colWidths=[largeur_libelle, LARGEUR_UTILE - largeur_libelle])
    t.setStyle(TableStyle([('SPAN', (0, 0), (-1, 0)), ('BACKGROUND', (0, 0), (-1, 0), MARINE),
                           ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'), ('LINEBELOW', (0, 0), (-1, -1), 0.5, GRIS_FILET),
                           ('BOX', (0, 0), (-1, -1), 0.5, GRIS_FILET), ('BACKGROUND', (0, 1), (0, -1), FOND_LIGNE),
                           ('TOPPADDING', (0, 0), (-1, -1), 4), ('BOTTOMPADDING', (0, 0), (-1, -1), 4)]))
    return KeepTogether([t])


# ===========================================================================
# 3. SUGGESTIONS ET AMÉLIORATIONS (remplissable)
# ===========================================================================
def histoire_suggestions():
    champ = Compteur()
    h = []
    h += [P('<b>Version du logiciel :</b> ' + VERSION, 'couverture'),
          P('Ce document a deux usages :', 'couverture'),
          P('1. Présenter les <b>pistes d\'amélioration</b> déjà identifiées, pour que l\'utilisateur indique ses priorités.', 'couverture'),
          P('2. Recueillir de <b>nouvelles suggestions</b> et le <b>retour d\'expérience</b> après le tournage.', 'couverture'),
          P('Document remplissable dans un lecteur PDF (ou à imprimer). Renvoyer le fichier complété au développeur.', 'couverture')]
    h += debut_couverture() + [PageBreak()] + sommaire() + [PageBreak()]
    h += [h1('1. Comment utiliser ce document')]
    h += puces([
        'Section 2 : rappel des limites connues de la version actuelle.',
        'Section 3 : pistes d\'amélioration classées par thème. Pour chacune, indiquer une priorité : <b>1</b> = indispensable pour le '
        'tournage, <b>2</b> = utile, <b>3</b> = confort, vide = sans intérêt.',
        'Section 4 : fiches vierges pour toute nouvelle idée.',
        'Section 5 : questionnaire de retour d\'expérience à remplir après le tournage.',
    ])
    h += [encadre('À propos de la colonne « Effort »', 'Estimation indicative du travail de développement : <b>Faible</b> (quelques heures), '
                  '<b>Moyen</b> (quelques jours), <b>Élevé</b> (plusieurs semaines ou dépendance à un matériel ou un logiciel tiers). Elle aide '
                  'à arbitrer entre gain et coût ; elle sera affinée avant tout développement.', 'info'),
          h1('2. Limites connues de la version actuelle'),
          tableau(['Limite', 'Conséquence', 'Contournement actuel'], [
              ['Installeur non signé', 'Avertissement SmartScreen à l\'installation', '« Exécuter quand même »'],
              ['Installeur pour Windows seulement', 'Pas d\'application installée sur Mac', 'Page web de secours dans Chrome ou Edge'],
              ['Ni son ni synchronisation automatique (hors périmètre du cahier des charges)', 'L\'opérateur suit le chant à l\'oreille', 'Raccourcis et Stream Deck pour un défilement réactif'],
              ['Finale : valeur, points des manches et 2e finaliste en attente de la production', 'Pas de règle automatique', 'Réglages dans « Préparer la finale… » ; 2e finaliste décidé par l\'opérateur'],
              ['Habillage : pas de vidéo, image de 1,5 Mo au plus', 'Cadre fixe, pas d\'animation', 'Choix de sobriété pour le PC de diffusion ; image PNG optimisée'],
              ['Police installée sur un seul PC', 'Texte dans la police de Paroles sur les autres postes', 'Importer le fichier de la police : il est envoyé à tous les écrans'],
              ['Pas de sortie SDI ni NDI directe', 'Incrustation key / fill dépendante d\'OBS ou vMix', 'Source navigateur transparente, sortie DeckLink par vMix ou OBS'],
              ['Un seul pilote par session', 'Pas de double opérateur simultané', 'Poste opérateur de secours et « Prendre la main »'],
              ['Reconnaissance limitée au sous-réseau', 'Session invisible depuis un autre réseau', 'Saisie manuelle de l\'adresse de l\'hôte'],
              ['Aucun contrôle d\'accès sur le VLAN', 'Tout poste du VLAN peut ouvrir un écran ou envoyer une commande', 'VLAN réservé à l\'émission'],
              ['Sauvegarde automatique propre à chaque mode et chaque poste', 'Reprise impossible depuis un autre poste', 'Enregistrer l\'émission (.json) et l\'ouvrir ailleurs'],
              ['Stream Deck en mode autonome', 'Fenêtre de Paroles au premier plan obligatoire', 'Session partagée et Companion'],
              ['Matériel de régie non testé (DeckLink, MVS-3000A, Stream Deck)', 'Comportement à confirmer sur site', 'Protocole de test, sections 12 et 13'],
          ], [34, 33, 33])]

    sections = [
        ('3.1 Jeu', 'J', [
            ('Finale : règle automatique du 2e finaliste', 'Paroles indique si le 2e doit chanter, d\'après la règle exacte de la production.', 'Moins de décisions en direct', 'Faible'),
            ('Révélation mot par mot temporisée', 'Les mots passent au vert ou au rouge un par un, cadence réglable.', 'Suspense à l\'antenne', 'Faible'),
            ('Historique par candidat', 'Chansons jouées, résultats et jokers par candidat, imprimable.', 'Suivi et montage', 'Faible'),
        ]),
        ('3.2 Affichage et habillage', 'A', [
            ('Habillage personnalisé, suite', 'Fichiers et positions de la charte des étudiants (tous les éléments réglables depuis la 0.8.4, police au choix depuis la 0.8.3).', 'Identité visuelle du tournage', 'Faible'),
            ('Cadres animés (vidéo)', 'Vidéo en boucle avec couche alpha à la place d\'une image, si le PC de diffusion le permet.', 'Habillage plus vivant', 'Moyen'),
            ('Animations du bandeau', 'Entrée et sortie du bandeau (fondu, glissé) réglables.', 'Rendu plus soigné', 'Faible'),
            ('Écran d\'attente', 'Image ou texte affiché entre deux chansons à la place du noir.', 'Moins d\'écran vide', 'Faible'),
            ('Aperçu plein format', 'Agrandir un aperçu de l\'écran opérateur d\'un clic.', 'Contrôle fin sans regarder la sortie', 'Faible'),
        ]),
        ('3.3 Sorties et régie', 'S', [
            ('Sortie NDI directe', 'Fill et key envoyés sur le réseau sans passer par OBS ou vMix.', 'Chaîne plus courte', 'Élevé'),
            ('Sortie SDI DeckLink native', 'Key / fill sortis par Paroles sur la carte.', 'Indépendance vis-à-vis d\'OBS / vMix', 'Élevé'),
            ('Tally', 'Afficher dans Paroles si l\'incrustation est prise à l\'antenne par le mélangeur.', 'Sécurité antenne', 'Moyen'),
        ]),
        ('3.4 Pilotage', 'P', [
            ('Module Companion dédié', 'Retour d\'état sur les touches du Stream Deck (étape, Noir, jokers restants).', 'Opérateur informé sans regarder l\'écran', 'Moyen'),
            ('Télécommande sur tablette', 'Page web simplifiée pour le plateau (présentateur ou assistant).', 'Pilotage depuis le plateau', 'Moyen'),
            ('Commandes OSC ou MIDI', 'Pilotage depuis une console ou un logiciel de conduite.', 'Intégration à la régie son', 'Moyen'),
        ]),
        ('3.5 Préparation', 'D', [
            ('Import depuis un tableur', 'Toutes les chansons d\'un fichier Excel ou CSV en une fois.', 'Préparation plus rapide', 'Moyen'),
            ('Bibliothèque partagée', 'Chansons rangées sur l\'hôte et disponibles pour tous les postes.', 'Moins de copies de fichiers', 'Moyen'),
            ('Vérification avant tournage', 'Rapport des chansons incomplètes (sans trou, sans fausses propositions).', 'Moins d\'oublis', 'Faible'),
        ]),
        ('3.6 Fiabilité et distribution', 'F', [
            ('Installeur signé', 'Signature de code de l\'exécutable.', 'Plus d\'avertissement SmartScreen (certificat payant)', 'Faible'),
            ('Mise à jour automatique', 'Vérification et installation des nouvelles versions sur le réseau.', 'Tous les postes à la même version', 'Moyen'),
            ('Hôte de secours automatique', 'Un second poste reprend la session si l\'hôte tombe.', 'Continuité du tournage', 'Élevé'),
            ('Aide intégrée', 'Mode d\'emploi accessible depuis le menu « Paroles ».', 'Autonomie des opérateurs', 'Faible'),
        ]),
    ]
    h += [PageBreak(), h1('3. Pistes d\'amélioration')]
    for titre, lettre, pistes in sections:
        donnees = [[P(t, 'entete') for t in ['N°', 'Amélioration proposée', 'Intérêt en exploitation', 'Effort', 'Votre priorité (1 à 3)']]]
        for i, (nom, detail, interet, effort) in enumerate(pistes, 1):
            ident = lettre + str(i)
            donnees.append([P(ident, 'cellule_gras'), P('<b>' + nom + '</b><br/>' + detail, 'cellule'), P(interet, 'cellule'),
                            P(effort, 'cellule'), ChampTexte(champ(ident + '_prio'), 40, 14, False, ident + ' priorité')])
        t = Table(donnees, colWidths=[26, 196, 130, 45, LARGEUR_UTILE - 397], repeatRows=1)
        style = [('BACKGROUND', (0, 0), (-1, 0), MARINE), ('VALIGN', (0, 0), (-1, -1), 'TOP'), ('VALIGN', (3, 1), (4, -1), 'MIDDLE'),
                 ('LINEBELOW', (0, 0), (-1, -1), 0.5, GRIS_FILET), ('BOX', (0, 0), (-1, -1), 0.5, GRIS_FILET),
                 ('TOPPADDING', (0, 0), (-1, -1), 4), ('BOTTOMPADDING', (0, 0), (-1, -1), 5)]
        for i in range(1, len(donnees)):
            if i % 2 == 0:
                style.append(('BACKGROUND', (0, i), (-1, i), FOND_LIGNE))
        t.setStyle(TableStyle(style))
        h += [KeepTogether([h2(titre), t]), espace(6)]

    h += [PageBreak(), h1('4. Nouvelles suggestions'),
          P('Une fiche par idée. Plus la situation est décrite précisément (ce qui s\'est passé, ce qui a manqué), plus la solution proposée sera adaptée.')]
    for n in range(1, 5):
        h += [fiche_suggestion(champ, n), espace(14)]

    h += [PageBreak(), h1('5. Retour d\'expérience après le tournage')]
    for question, hauteur in [('Tournage (date, lieu, régie, nombre de postes)', 22), ('Durée d\'utilisation et nombre de chansons jouées', 22),
                              ('Ce qui a bien fonctionné', 46), ('Ce qui a posé problème (renvoyer vers les fiches d\'anomalie du protocole de test)', 46),
                              ('Fonctions manquantes ressenties pendant le tournage', 46), ('Ergonomie : ce qui a été lent, peu clair ou source d\'erreur', 46),
                              ('Matériel associé (mélangeur, DeckLink, vMix / OBS, réseau, Stream Deck) et remarques', 34)]:
        h += [KeepTogether([P(question, 'question'), ChampTexte(champ('rex'), LARGEUR_UTILE, hauteur, hauteur > 22, question)])]
    criteres = ['Fiabilité pendant le tournage', 'Lisibilité du prompteur', 'Qualité de l\'incrustation (key / fill)',
                'Rapidité de préparation des chansons', 'Pilotage (Stream Deck, clavier, réseau)', 'Facilité de prise en main']
    donnees = [[P(t, 'entete') for t in ['Critère', 'Très satisfaisant', 'Satisfaisant', 'À améliorer', 'Insuffisant']]]
    for c in criteres:
        donnees.append([P(c, 'cellule')] + [CaseACocher(champ('appreciation'), info=c) for _ in range(4)])
    t = Table(donnees, colWidths=[LARGEUR_UTILE - 280, 76, 68, 68, 68], repeatRows=1)
    t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, 0), MARINE), ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                           ('ALIGN', (1, 1), (-1, -1), 'CENTER'), ('LINEBELOW', (0, 0), (-1, -1), 0.5, GRIS_FILET),
                           ('BOX', (0, 0), (-1, -1), 0.5, GRIS_FILET), ('TOPPADDING', (0, 0), (-1, -1), 3),
                           ('BOTTOMPADDING', (0, 0), (-1, -1), 3)]))
    signature = Table([[P('Nom, date', 'libelle'), ChampTexte(champ('nom_date'), LARGEUR_UTILE - 92, 15, False, 'Nom, date')]],
                      colWidths=[80, LARGEUR_UTILE - 80])
    signature.setStyle(TableStyle([('BOX', (0, 0), (-1, -1), 0.5, GRIS_FILET), ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                                   ('BACKGROUND', (0, 0), (0, -1), FOND_LIGNE)]))
    h += [KeepTogether([P('Appréciation globale', 'question'), t]), espace(10), signature]
    return h


def fiche_suggestion(champ, n):
    largeur_libelle = 150
    l_champ = LARGEUR_UTILE - largeur_libelle - 12

    def texte(libelle, haut=14, multi=False):
        return [P(libelle, 'libelle'), ChampTexte(champ('suggestion' + str(n)), l_champ, haut, multi, libelle)]

    lignes = [[P('Fiche de suggestion n° ' + str(n), 'entete'), ''], texte('Titre court'),
              [P('Domaine', 'libelle'), CasesLibellees(champ('domaine' + str(n)), ['Préparation', 'Jeu', 'Écrans / régie', 'Pilotage', 'Autre'], l_champ)],
              texte('Situation rencontrée (contexte, tournage, ce qui a manqué)', 40, True), texte('Ce qui est proposé', 40, True),
              texte('Gain attendu (temps, sécurité antenne, qualité)', 26, True),
              [P('Importance', 'libelle'), CasesLibellees(champ('importance' + str(n)), ['Indispensable', 'Importante', 'Confort'], l_champ * 0.75)],
              texte('Exemple (logiciel qui le fait, capture, fichier)', 26, True), texte('Proposé par / date')]
    t = Table(lignes, colWidths=[largeur_libelle, LARGEUR_UTILE - largeur_libelle])
    t.setStyle(TableStyle([('SPAN', (0, 0), (-1, 0)), ('BACKGROUND', (0, 0), (-1, 0), MARINE),
                           ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'), ('LINEBELOW', (0, 0), (-1, -1), 0.5, GRIS_FILET),
                           ('BOX', (0, 0), (-1, -1), 0.5, GRIS_FILET), ('BACKGROUND', (0, 1), (0, -1), FOND_LIGNE),
                           ('TOPPADDING', (0, 0), (-1, -1), 4), ('BOTTOMPADDING', (0, 0), (-1, -1), 4)]))
    return KeepTogether([t])


# ===========================================================================
def principal():
    sortie = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ICI, 'sortie'))
    captures = os.path.abspath(sys.argv[2] if len(sys.argv) > 2 else os.path.join(ICI, 'captures'))
    os.makedirs(sortie, exist_ok=True)
    base = os.path.join(sortie, PRODUIT + '-' + VERSION + '_')
    docs = [
        ('Mode_d_emploi.pdf', 'Mode d\'emploi', 'Préparer et piloter l\'émission en régie', 'Mode d\'emploi', 'Mode d\'emploi',
         lambda: histoire_mode_d_emploi(captures)),
        ('Protocole_de_test.pdf', 'Protocole de test', 'Recette avant tournage et points à vérifier', 'Protocole de test',
         'Protocole de test et points à vérifier', histoire_protocole),
        ('Suggestions_ameliorations.pdf', 'Suggestions et améliorations', 'Pistes d\'évolution et fiches de retour d\'expérience',
         'Suggestions et améliorations', 'Suggestions et améliorations', histoire_suggestions),
    ]
    for fichier, titre, sous_titre, nom_court, pied, histoire in docs:
        chemin = base + fichier
        pages = construire(chemin, lambda cible, t=titre, s=sous_titre, n=nom_court, p=pied: nouveau_doc(cible, t, s, n, p), histoire)
        print('%s : %d pages, %d octets' % (os.path.basename(chemin), pages, os.path.getsize(chemin)))


if __name__ == '__main__':
    principal()
