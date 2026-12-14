/*
 * Tests du lot 8 : habillage de l'incrustation par couches (décision du
 * 14 décembre 2026) : réglages du cadre, vérification des images, styles
 * des couches, images dans le fichier d'émission.
 */
if (typeof require === 'function') require('../charger-noyau.js');

(function () {
  'use strict';
  const { groupe, test, egal, vrai, faux } = globalThis.Tests;
  const P = globalThis.Paroles;
  const H = P.habillage;

  const PNG = 'data:image/png;base64,iVBORw0KGgo=';
  const image = { empreinte: H.empreinte(PNG), nom: 'cadre.png', octets: 8, largeur: 360, hauteur: 150 };

  groupe('Lot 8 : habillage de l\'incrustation par couches', () => {
    test('par défaut : aspect des versions précédentes (couleur unie, sans bord)', () => {
      const c = H.creerCadre();
      egal([c.style, c.image, c.bord, c.gauche, c.bas, c.largeur, c.hauteur, c.marge, c.rayon], ['couleur', null, 'aucun', 90, 70, 1740, 140, 56, 22]);
      egal(P.preferences.creer().habillage.bandeau, c);
    });

    test('anciennes préférences sans habillage : valeurs par défaut', () => {
      egal(P.preferences.normaliser({ accents: 'strict' }).habillage, H.creer());
    });

    test('réglages abîmés ramenés dans leurs bornes', () => {
      const c = H.normaliserCadre({ ajustement: 'video', bord: 'neon', tailleHalo: 500, epaisseurFilet: -3, rayon: 'x', couleurHalo: 'rouge', image: { empreinte: 'faux' } });
      egal([c.ajustement, c.bord, c.tailleHalo, c.epaisseurFilet, c.rayon, c.couleurHalo, c.image], ['etirer', 'aucun', 40, 1, 22, '#ffffff', null]);
    });

    test('le cadre reste dans l\'image 1920 × 1080', () => {
      const c = H.normaliserCadre({ gauche: 1000, largeur: 1500 });
      egal(c.gauche + c.largeur, 1920);
    });

    test('empreinte stable, différente pour deux images', () => {
      egal(H.empreinte(PNG), H.empreinte(PNG));
      vrai(H.empreinte(PNG) !== H.empreinte(PNG + 'A'));
      vrai(/^[0-9a-f]{8}-\d+$/.test(H.empreinte(PNG)));
    });

    test('images refusées : vidéo, trop lourde, trop grande', () => {
      faux(H.verifierImage({ type: 'video/webm', octets: 1000, largeur: 10, hauteur: 10 }).ok);
      faux(H.verifierImage({ type: 'image/png', octets: 1500001, largeur: 10, hauteur: 10 }).ok);
      faux(H.verifierImage({ type: 'image/png', octets: 1000, largeur: 1921, hauteur: 10 }).ok);
      vrai(H.verifierImage({ type: 'image/png', octets: 1500000, largeur: 1920, hauteur: 1080 }).ok);
      vrai(H.verifierImage({ type: 'image/webp', octets: 1000, largeur: 10, hauteur: 10 }).ok);
    });

    test('sans image : couleur unie du bandeau, pas de couche image', () => {
      const st = H.styles(H.creerCadre(), null, '#14213d');
      egal([st.cadre.background, st.image.display, st.bord.display, st.cadre.boxShadow], ['#14213d', 'none', 'none', 'none']);
    });

    test('image étirée ou ajustée', () => {
      const c = H.normaliserCadre({ image });
      egal(H.styles(c, 'blob:x', '#000000').image.backgroundSize, '100% 100%');
      egal(H.styles(Object.assign(c, { ajustement: 'ajuster' }), 'blob:x', '#000000').image.backgroundSize, 'contain');
      egal(H.styles(c, 'blob:x', '#000000').cadre.background, 'transparent');
    });

    test('bords préservés : coins intacts, jamais plus de la moitié de l\'image', () => {
      const st = H.styles(H.normaliserCadre({ image, ajustement: 'bords', coins: 50 }), 'blob:x', '#000000');
      egal(st.image.borderImage, 'url("blob:x") 50 fill / 50px / 0 stretch');
      const trop = H.styles(H.normaliserCadre({ image, ajustement: 'bords', coins: 300 }), 'blob:x', '#000000');
      egal(trop.image.borderWidth, '70px'); // la moitié de la hauteur de l'image ou du cadre, moins 1
    });

    test('image annoncée mais pas encore reçue : couleur unie en attendant', () => {
      const st = H.styles(H.normaliserCadre({ image }), null, '#14213d');
      egal([st.cadre.background, st.image.display], ['#14213d', 'none']);
    });

    test('bord : filet, halo, les deux', () => {
      const filet = H.styles(H.normaliserCadre({ bord: 'filet', epaisseurFilet: 5, couleurFilet: '#ffffff' }), null, '#000000');
      egal([filet.bord.display, filet.bord.border, filet.cadre.boxShadow], ['block', '5px solid #ffffff', 'none']);
      const halo = H.styles(H.normaliserCadre({ bord: 'halo', tailleHalo: 18, couleurHalo: '#d9c2ff' }), null, '#000000');
      egal([halo.bord.display, halo.cadre.boxShadow], ['none', '0 0 18px 6px #d9c2ff']);
      const deux = H.styles(H.normaliserCadre({ bord: 'filet-halo' }), null, '#000000');
      egal([deux.bord.display, deux.cadre.boxShadow !== 'none'], ['block', true]);
    });

    test('position et marges du texte', () => {
      const st = H.styles(H.normaliserCadre({ gauche: 100, bas: 40, largeur: 1720, marge: 80 }), null, '#000000');
      egal([st.cadre.left, st.cadre.bottom, st.cadre.width, st.texte.left, st.texte.right], ['100px', '40px', '1720px', '80px', '80px']);
    });

    test('fichier d\'émission : les images voyagent avec l\'émission', () => {
      const em = P.emission.creer();
      const prefs = P.preferences.creer();
      prefs.habillage.bandeau.image = image;
      const texte = P.sauvegarde.versFichier(em, prefs, '0.8.1', new Date(0), { [image.empreinte]: PNG });
      const lu = P.sauvegarde.lireFichier(texte);
      vrai(lu.ok);
      egal(lu.images, { [image.empreinte]: PNG });
      egal(lu.preferences.habillage.bandeau.image, image);
    });

    test('fichier d\'émission : image modifiée à la main ignorée, sans image : pas de champ « images »', () => {
      const em = P.emission.creer();
      const texte = P.sauvegarde.versFichier(em, P.preferences.creer(), '0.8.1', new Date(0), { [image.empreinte]: PNG + 'AAAA' });
      egal(P.sauvegarde.lireFichier(texte).images, {});
      faux('images' in JSON.parse(P.sauvegarde.versFichier(em, P.preferences.creer(), '0.8.1', new Date(0), {})));
    });
  });
})();
