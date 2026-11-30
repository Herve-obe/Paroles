/*
 * Module « fichiers » : import de fichiers .txt (bouton, dossier ou
 * glisser-déposer de fichiers ou d'un dossier) et export de la chanson
 * sélectionnée (section 4.2).
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  /** Lit un fichier choisi par l'opérateur et renvoie ses octets. */
  function lireOctets(fichier) {
    return new Promise((resoudre, rejeter) => {
      const lecteur = new FileReader();
      lecteur.onload = () => resoudre(new Uint8Array(lecteur.result));
      lecteur.onerror = () => rejeter(lecteur.error);
      lecteur.readAsArrayBuffer(fichier);
    });
  }

  /**
   * Importe une liste de fichiers .txt : chaque fichier valide devient une
   * chanson ajoutée à la fin de la conduite. Un compte rendu est affiché.
   */
  async function importer(app, fichiers) {
    const P = Paroles;
    const importes = [];
    const refuses = [];     // { nom, erreurs: [texte] }
    const avertissements = [];
    const sansTrou = [];    // chansons importées sans mots à trouver (retour d'essai 0.4.2)

    for (const fichier of Array.from(fichiers)) {
      if (!/\.txt$/i.test(fichier.name)) {
        refuses.push({ nom: fichier.name, erreurs: [fichier.name + ' : ce n\'est pas un fichier .txt'] });
        continue;
      }
      try {
        const resultat = P.formatTxt.lireOctets(await lireOctets(fichier), fichier.name);
        if (resultat.ok) {
          P.emission.ajouterChanson(app.emission, resultat.chanson);
          importes.push(resultat.chanson);
          if (P.chanson.sansTrou(resultat.chanson)) sansTrou.push(fichier.name + ' (« ' + resultat.chanson.titre + ' »)');
          // L'absence de trou fait l'objet de sa propre alerte, plus bas.
          resultat.avertissements
            .filter((a) => !P.chanson.sansTrou(resultat.chanson) || a.texte.indexOf('aucun mot à trouver') < 0)
            .forEach((a) => avertissements.push(a.texte));
        } else {
          refuses.push({ nom: fichier.name, erreurs: resultat.erreurs.map((e) => e.texte) });
        }
      } catch (erreur) {
        refuses.push({ nom: fichier.name, erreurs: [fichier.name + ' : lecture impossible (' + erreur.message + ')'] });
      }
    }

    if (importes.length) {
      app.selection = importes[importes.length - 1].id;
      app.rafraichir();
    }

    const bilan = importes.length + ' chanson' + (importes.length > 1 ? 's importées' : ' importée');
    if (!refuses.length && !avertissements.length && !sansTrou.length) {
      if (importes.length) P.dialogues.notifier(bilan + '.');
      return;
    }

    // Compte rendu détaillé dans la page.
    const contenu = document.createElement('div');
    const resume = document.createElement('p');
    resume.textContent = bilan + (refuses.length ? ', ' + refuses.length + ' fichier' + (refuses.length > 1 ? 's refusés' : ' refusé') : '') + '.';
    contenu.appendChild(resume);
    if (refuses.length) {
      const t = document.createElement('p');
      t.textContent = 'Erreurs (fichiers non importés) :';
      contenu.appendChild(t);
      contenu.appendChild(P.dialogues.liste(refuses.flatMap((r) => r.erreurs), 'erreur-texte'));
    }
    if (sansTrou.length) {
      const t = document.createElement('p');
      t.className = 'avertissement-texte';
      t.textContent = sansTrou.length > 1
        ? 'Attention : ' + sansTrou.length + ' chansons n\'ont aucun mot à trouver. Elles sont importées et repérées « sans trou » dans la conduite : ' +
          'marquez les mots à trouver avec « Modifier » avant de les jouer.'
        : 'Attention : 1 chanson n\'a aucun mot à trouver. Elle est importée et repérée « sans trou » dans la conduite : ' +
          'marquez les mots à trouver avec « Modifier » avant de la jouer.';
      contenu.appendChild(t);
      contenu.appendChild(P.dialogues.liste(sansTrou, 'avertissement-texte'));
    }
    if (avertissements.length) {
      const t = document.createElement('p');
      t.textContent = 'Avertissements (chansons importées quand même) :';
      contenu.appendChild(t);
      contenu.appendChild(P.dialogues.liste(avertissements, 'avertissement-texte'));
    }
    P.dialogues.informer('Import des fichiers .txt', contenu);
  }

  /** Nom de fichier sans caractères interdits par Windows. */
  function nomDeFichier(titre) {
    const propre = String(titre || 'chanson').replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim();
    return (propre || 'chanson').slice(0, 80) + '.txt';
  }

  /**
   * Enregistre un texte dans un fichier choisi par l'opérateur.
   * Chrome et Edge : fenêtre « Enregistrer sous » avec le nom proposé.
   * Une page ouverte par double-clic ne peut pas imposer le nom d'un simple
   * téléchargement (le navigateur l'appellerait « download ») : le
   * téléchargement classique ne sert donc que de solution de repli (Firefox).
   * Doit être appelé directement depuis un clic (exigence du navigateur).
   * @returns {Promise<{ok: boolean, nom?: string, annule?: boolean, telecharge?: boolean}>}
   */
  async function enregistrerFichier(nom, texte, description, extension, typeMime) {
    // Le BOM (\uFEFF) aide les anciennes versions du Bloc-notes à reconnaître l'UTF-8.
    const blob = new Blob(['\uFEFF' + texte], { type: typeMime + ';charset=utf-8' });
    if (typeof window.showSaveFilePicker === 'function') {
      try {
        const accept = {};
        accept[typeMime] = [extension];
        const poignee = await window.showSaveFilePicker({ suggestedName: nom, types: [{ description, accept }] });
        const flux = await poignee.createWritable();
        await flux.write(blob);
        await flux.close();
        return { ok: true, nom: poignee.name };
      } catch (erreur) {
        if (erreur && erreur.name === 'AbortError') return { ok: false, annule: true };
        // Autre problème (fonction bloquée...) : on passe au téléchargement classique.
      }
    }
    const lien = document.createElement('a');
    lien.href = URL.createObjectURL(blob);
    lien.download = nom;
    document.body.appendChild(lien);
    lien.click();
    lien.remove();
    setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
    return { ok: true, nom, telecharge: true };
  }

  /**
   * Noms de fichiers pour plusieurs chansons : deux chansons de même titre
   * reçoivent « Titre.txt » et « Titre (2).txt ».
   */
  function nomsUniques(chansons) {
    const vus = {};
    return chansons.map((c) => {
      const base = nomDeFichier(c.titre).replace(/\.txt$/, '');
      const cle = base.toLowerCase();
      vus[cle] = (vus[cle] || 0) + 1;
      return vus[cle] > 1 ? base + ' (' + vus[cle] + ').txt' : base + '.txt';
    });
  }

  /**
   * Exporte plusieurs chansons dans un dossier choisi par l'opérateur
   * (lot 5) : un .txt par chanson. Un fichier du même nom déjà présent dans
   * le dossier n'est remplacé qu'après confirmation.
   * Doit être appelé directement depuis un clic (exigence du navigateur).
   */
  async function exporterPlusieurs(app, chansons) {
    const P = Paroles;
    const noms = nomsUniques(chansons);
    const textes = chansons.map((c) => '\uFEFF' + P.formatTxt.ecrire(c));
    if (typeof window.showDirectoryPicker !== 'function') {
      // Navigateur sans choix de dossier (Firefox) : un téléchargement par chanson.
      for (let i = 0; i < chansons.length; i += 1) await enregistrerFichier(noms[i], P.formatTxt.ecrire(chansons[i]), 'Chanson (texte)', '.txt', 'text/plain');
      P.dialogues.notifier(chansons.length + ' chansons exportées (dossier Téléchargements).');
      return;
    }
    let dossier;
    try {
      dossier = await window.showDirectoryPicker({ id: 'paroles-export', mode: 'readwrite' });
    } catch (erreur) {
      if (erreur && erreur.name === 'AbortError') return; // fenêtre fermée sans choisir
      P.dialogues.informer('Export impossible', 'Le dossier n\'a pas pu être ouvert (' + erreur.message + ').');
      return;
    }
    // Fichiers déjà présents : on demande avant de les remplacer.
    const existants = [];
    for (const nom of noms) {
      try { await dossier.getFileHandle(nom); existants.push(nom); } catch (e) { /* absent : rien à remplacer */ }
    }
    if (existants.length) {
      const ok = await P.dialogues.ouvrir({
        titre: 'Remplacer des fichiers ?',
        message: (() => {
          const d = document.createElement('div');
          const p = document.createElement('p');
          p.textContent = 'Le dossier « ' + dossier.name + ' » contient déjà ' + (existants.length > 1 ? 'ces fichiers' : 'ce fichier') + ' :';
          d.append(p, P.dialogues.liste(existants));
          return d;
        })(),
        boutons: [{ libelle: 'Annuler', valeur: false }, { libelle: 'Remplacer', valeur: true, style: 'danger' }],
        defaut: false,
        annuler: false
      });
      if (!ok) return;
    }
    try {
      for (let i = 0; i < noms.length; i += 1) {
        const poignee = await dossier.getFileHandle(noms[i], { create: true });
        const flux = await poignee.createWritable();
        await flux.write(new Blob([textes[i]], { type: 'text/plain;charset=utf-8' }));
        await flux.close();
      }
    } catch (erreur) {
      P.dialogues.informer('Export interrompu', 'L\'écriture dans le dossier a échoué (' + erreur.message + ').');
      return;
    }
    P.dialogues.notifier(noms.length + ' chansons exportées dans « ' + dossier.name + ' ».');
  }

  /** « Exporter » : la chanson sélectionnée (.txt), ou toutes les chansons sélectionnées dans un dossier. */
  async function exporter(app) {
    const P = Paroles;
    const ids = P.conduite.selectionnees(app);
    if (ids.length > 1) {
      await exporterPlusieurs(app, ids.map((id) => P.emission.trouver(app.emission, id)).filter(Boolean));
      return;
    }
    const chanson = P.emission.trouver(app.emission, app.selection);
    if (!chanson) return;
    const r = await enregistrerFichier(nomDeFichier(chanson.titre), P.formatTxt.ecrire(chanson), 'Chanson (texte)', '.txt', 'text/plain');
    if (r.ok) P.dialogues.notifier('Exportée : ' + r.nom + (r.telecharge ? ' (dossier Téléchargements).' : '.'));
  }

  const estTxt = (nom) => /\.txt$/i.test(nom);
  const parNom = (a, b) => a.name.localeCompare(b.name, 'fr', { numeric: true });

  /**
   * Fichiers à importer à partir de poignées déposées (fichiers ou dossiers).
   * Un dossier donne tous ses fichiers .txt, sous-dossiers compris (les
   * autres fichiers sont ignorés, comme avec « Importer un dossier ») ; un
   * fichier déposé seul est gardé tel quel (refusé ensuite s'il n'est pas en .txt).
   *
   * Les poignées viennent de getAsFileSystemHandle() : sur une page ouverte
   * par double-clic (file://), Chrome et Edge refusent de lire les éléments
   * déposés par l'ancienne méthode (webkitGetAsEntry, erreur « EncodingError »),
   * mais acceptent celle-ci (retour d'essai 0.4.3).
   * @param {Array} poignees  FileSystemFileHandle ou FileSystemDirectoryHandle
   * @returns {Promise<{fichiers: File[], dossiers: number}>}
   */
  async function fichiersDesPoignees(poignees) {
    const fichiers = [];
    let dossiers = 0;
    async function parcourir(poignee, dansUnDossier) {
      if (!poignee) return;
      if (poignee.kind === 'directory') {
        if (!dansUnDossier) dossiers += 1;
        const contenu = [];
        for await (const enfant of poignee.values()) contenu.push(enfant);
        contenu.sort(parNom);
        for (const enfant of contenu) await parcourir(enfant, true);
      } else if (poignee.kind === 'file' && (!dansUnDossier || estTxt(poignee.name))) {
        fichiers.push(await poignee.getFile());
      }
    }
    for (const p of poignees) await parcourir(p, false);
    return { fichiers, dossiers };
  }

  /**
   * Glisser-déposer : fichiers et dossiers. Tout ce qui vient du dépôt doit
   * être demandé pendant l'événement « drop » (le navigateur le retire
   * ensuite) ; la lecture, elle, peut se faire après.
   * Toute difficulté est signalée à l'opérateur : jamais d'échec silencieux.
   */
  function importerDepot(app, transfert) {
    const items = Array.from(transfert.items || []).filter((i) => i.kind === 'file');
    const fichiersDirects = Array.from(transfert.files || []);
    const avecPoignees = items.length > 0 && items.every((i) => typeof i.getAsFileSystemHandle === 'function');
    const demandes = avecPoignees ? items.map((i) => i.getAsFileSystemHandle()) : null;

    return (async () => {
      if (demandes) {
        try {
          const poignees = await Promise.all(demandes);
          if (poignees.every(Boolean)) {
            const { fichiers, dossiers } = await fichiersDesPoignees(poignees);
            if (fichiers.length) await importer(app, fichiers);
            else if (dossiers) Paroles.dialogues.notifier('Aucun fichier .txt dans ' + (dossiers > 1 ? 'ces dossiers.' : 'ce dossier.'), 'erreur');
            return;
          }
        } catch (erreur) {
          // Repli ci-dessous : les fichiers simples restent lisibles.
        }
      }
      // Repli (navigateur sans poignées) : fichiers seulement. Un dossier ne
      // peut pas être lu ainsi : on le dit, avec la solution.
      const nonLus = [];
      for (const f of fichiersDirects) {
        try { await f.slice(0, 1).arrayBuffer(); } catch (e) { nonLus.push(f.name); }
      }
      const lisibles = fichiersDirects.filter((f) => nonLus.indexOf(f.name) < 0);
      if (lisibles.length) await importer(app, lisibles);
      if (nonLus.length) {
        Paroles.dialogues.informer('Dépôt impossible à lire', 'Le navigateur n\'a pas pu lire : ' + nonLus.join(', ') +
          '. Pour un dossier, utilisez le bouton « Importer un dossier ».');
      }
    })().catch((erreur) => {
      Paroles.dialogues.informer('Import impossible', 'Le dépôt n\'a pas pu être lu (' + (erreur && erreur.message ? erreur.message : erreur) +
        '). Utilisez « Importer .txt » ou « Importer un dossier ».');
    });
  }

  /** Branche le bouton « Importer », le glisser-déposer et l'export. */
  function installer(app) {
    const champ = document.getElementById('fichier-import');
    document.getElementById('btn-importer').addEventListener('click', () => champ.click());
    champ.addEventListener('change', () => {
      if (champ.files.length) importer(app, champ.files);
      champ.value = ''; // permet de réimporter le même fichier
    });
    document.getElementById('btn-exporter').addEventListener('click', () => exporter(app));

    // « Importer un dossier » : tous les fichiers .txt du dossier choisi (les autres sont ignorés).
    const dossier = document.getElementById('dossier-import');
    document.getElementById('btn-importer-dossier').addEventListener('click', () => dossier.click());
    dossier.addEventListener('change', () => {
      const fichiers = Array.from(dossier.files).filter((f) => /\.txt$/i.test(f.name));
      if (fichiers.length) importer(app, fichiers);
      else if (dossier.files.length) Paroles.dialogues.notifier('Aucun fichier .txt dans ce dossier.', 'erreur');
      dossier.value = '';
    });

    // Glisser-déposer sur toute la fenêtre.
    const depot = document.getElementById('depot');
    let compteur = 0; // dragenter/dragleave se déclenchent sur chaque élément survolé
    const contientFichiers = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf('Files') >= 0;
    window.addEventListener('dragenter', (e) => {
      if (!contientFichiers(e)) return;
      e.preventDefault();
      compteur += 1;
      depot.hidden = false;
    });
    window.addEventListener('dragover', (e) => {
      if (contientFichiers(e)) e.preventDefault();
    });
    window.addEventListener('dragleave', () => {
      compteur = Math.max(0, compteur - 1);
      if (!compteur) depot.hidden = true;
    });
    window.addEventListener('drop', (e) => {
      if (!contientFichiers(e)) return;
      e.preventDefault(); // sinon le navigateur ouvrirait le fichier à la place de l'application
      compteur = 0;
      depot.hidden = true;
      importerDepot(app, e.dataTransfer);
    });
  }

  Paroles.fichiers = { installer, importer, importerDepot, fichiersDesPoignees, exporter, nomsUniques, nomDeFichier, enregistrerFichier };
})(typeof globalThis !== 'undefined' ? globalThis : window);
