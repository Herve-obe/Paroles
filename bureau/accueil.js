/*
 * Écran d'accueil de l'application de bureau (lot 7) : travailler seul,
 * créer une session partagée, ou rejoindre une session trouvée sur le réseau.
 * Les actions passent par window.parolesBureau (preload.js).
 */
(function () {
  'use strict';

  const B = window.parolesBureau;
  const $ = (id) => document.getElementById(id);
  let derniereListe = [];

  function montrerErreur(id, texte) {
    const p = $(id);
    p.textContent = texte || '';
    p.hidden = !texte;
  }

  /** Rôle et moniteur choisis pour ce poste. */
  function demande(adresse, port) {
    return { adresse, port, role: $('role').value, ecranId: Number($('moniteur').value) };
  }

  async function rejoindre(adresse, port) {
    montrerErreur('erreur-rejoindre', '');
    const r = await B.rejoindre(demande(adresse, port));
    if (!r.ok) montrerErreur('erreur-rejoindre', r.erreur);
  }

  /** Liste des sessions trouvées sur le réseau. */
  function afficherSessions(liste) {
    derniereListe = liste;
    const ul = $('sessions');
    ul.textContent = '';
    liste.forEach((s) => {
      const li = document.createElement('li');
      const nom = document.createElement('span');
      nom.className = 'nom';
      nom.textContent = 'Session de ' + s.nom;
      const adresse = document.createElement('span');
      adresse.className = 'adresse';
      adresse.textContent = s.adresse + ':' + s.port + (s.version ? ' · version ' + s.version : '');
      const bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.className = 'principal';
      bouton.textContent = 'Rejoindre';
      bouton.addEventListener('click', () => rejoindre(s.adresse, s.port));
      li.append(nom, adresse, bouton);
      ul.appendChild(li);
    });
    $('aucune-session').hidden = liste.length > 0;
  }

  /** Écrans de sortie ouverts sur ce poste. */
  function afficherSorties(numeros) {
    const zone = $('sorties');
    zone.textContent = '';
    zone.hidden = !numeros.length;
    numeros.sort().forEach((n) => {
      const texte = document.createElement('span');
      texte.className = 'en-cours';
      texte.textContent = 'Écran de sortie ' + n + ' affiché sur ce poste';
      const fermer = document.createElement('button');
      fermer.type = 'button';
      fermer.textContent = 'Fermer l\'écran ' + n;
      fermer.addEventListener('click', () => B.fermerSortie(n));
      zone.append(texte, fermer);
    });
  }

  async function demarrer() {
    const infos = await B.infos();
    $('version').textContent = 'version ' + infos.version;
    $('poste').textContent = 'Ce poste : ' + infos.nomPoste + (infos.adresses.length ? ' · adresse ' + infos.adresses.join(', ') : ' · aucun réseau');
    infos.ecrans.forEach((e) => $('moniteur').add(new Option(e.nom, String(e.id))));
    afficherSessions(infos.sessions || []);
    B.surSessions(afficherSessions);
    B.surSorties(afficherSorties);
  }

  $('role').addEventListener('change', () => { $('champ-moniteur').hidden = $('role').value === 'operateur'; });
  $('btn-seul').addEventListener('click', () => B.travaillerSeul());
  $('btn-creer').addEventListener('click', async () => {
    montrerErreur('erreur-creer', '');
    const r = await B.creerSession();
    if (!r.ok) montrerErreur('erreur-creer', r.erreur);
  });
  $('btn-rejoindre-manuel').addEventListener('click', () => {
    const adresse = $('adresse').value.trim();
    if (!adresse) { montrerErreur('erreur-rejoindre', 'Tapez l\'adresse de l\'hôte, par exemple 172.23.0.12.'); return; }
    rejoindre(adresse, Number($('port').value) || 8080);
  });

  demarrer();
  // Accès pour les essais automatiques.
  window.sessionsTrouvees = () => derniereListe;
})();
