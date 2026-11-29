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

  /** « Exporter la chanson » : crée le .txt de la chanson sélectionnée. */
  async function exporter(app) {
    const P = Paroles;
    const chanson = P.emission.trouver(app.emission, app.selection);
    if (!chanson) return;
    const r = await enregistrerFichier(nomDeFichier(chanson.titre), P.formatTxt.ecrire(chanson), 'Chanson (texte)', '.txt', 'text/plain');
    if (r.ok) P.dialogues.notifier('Exportée : ' + r.nom + (r.telecharge ? ' (dossier Téléchargements).' : '.'));
  }

  const estTxt = (nom) => /\.txt$/i.test(nom);

  /** Lit toutes les entrées d'un dossier (le navigateur les donne par paquets). */
  function lireDossier(dossier) {
    return new Promise((resoudre, rejeter) => {
      const lecteur = dossier.createReader();
      const toutes = [];
      const suite = () => lecteur.readEntries((paquet) => {
        if (!paquet.length) { resoudre(toutes); return; }
        toutes.push(...paquet);
        suite();
      }, rejeter);
      suite();
    });
  }

  /**
   * Fichiers à importer à partir d'éléments déposés (fichiers ou dossiers).
   * Un dossier donne tous ses fichiers .txt, sous-dossiers compris (les
   * autres fichiers sont ignorés, comme avec « Importer un dossier ») ; un
   * fichier déposé seul est gardé tel quel (refusé ensuite s'il n'est pas en .txt).
   * @param {Array} entrees  entrées du glisser-déposer (webkitGetAsEntry)
   * @returns {Promise<{fichiers: File[], dossiers: number}>}
   */
  async function fichiersDesEntrees(entrees) {
    const fichiers = [];
    let dossiers = 0;
    const fichierDe = (entree) => new Promise((resoudre, rejeter) => entree.file(resoudre, rejeter));
    async function parcourir(entree, dansUnDossier) {
      if (!entree) return;
      if (entree.isDirectory) {
        if (!dansUnDossier) dossiers += 1;
        const contenu = await lireDossier(entree);
        contenu.sort((a, b) => a.name.localeCompare(b.name, 'fr', { numeric: true }));
        for (const e of contenu) await parcourir(e, true);
      } else if (entree.isFile && (!dansUnDossier || estTxt(entree.name))) {
        fichiers.push(await fichierDe(entree));
      }
    }
    for (const e of entrees) await parcourir(e, false);
    return { fichiers, dossiers };
  }

  /**
   * Glisser-déposer : fichiers et dossiers. Les entrées doivent être lues
   * pendant l'événement « drop » (le navigateur les retire ensuite).
   */
  async function importerDepot(app, transfert) {
    const items = Array.from(transfert.items || []).filter((i) => i.kind === 'file');
    const entrees = items.map((i) => (typeof i.webkitGetAsEntry === 'function' ? i.webkitGetAsEntry() : null));
    if (!entrees.length || entrees.some((e) => !e)) {
      importer(app, transfert.files); // navigateur sans lecture des dossiers : fichiers seulement
      return;
    }
    const { fichiers, dossiers } = await fichiersDesEntrees(entrees);
    if (fichiers.length) importer(app, fichiers);
    else if (dossiers) Paroles.dialogues.notifier('Aucun fichier .txt dans ' + (dossiers > 1 ? 'ces dossiers.' : 'ce dossier.'), 'erreur');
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

  Paroles.fichiers = { installer, importer, importerDepot, fichiersDesEntrees, exporter, nomDeFichier, enregistrerFichier };
})(typeof globalThis !== 'undefined' ? globalThis : window);
