/*
 * Module « proposition » : zone de saisie de la proposition du candidat,
 * à droite de l'écran opérateur (sections 6, 8 et 9.1).
 *
 * - Une case par mot à trouver, dans l'ordre.
 * - Espace ou Tab : case suivante ; Maj+Tab : case précédente.
 * - La frappe ne part pas sur les écrans (une faute de frappe ne se voit
 *   pas) : Entrée valide la proposition, qui s'affiche alors en jaune ; on
 *   peut corriger et valider à nouveau. Ctrl+Entrée bloque la proposition
 *   telle qu'elle est dans les cases (retour d'essai 0.4.0).
 * - Une case modifiée mais pas encore validée est repérée (bordure orange).
 * - Une fois bloquée : la suggestion « Juste » / « Faux » de chaque mot, que
 *   l'opérateur peut basculer d'un clic (faute de frappe, mot bien chanté).
 */
(function (racine) {
  'use strict';

  const Paroles = (racine.Paroles = racine.Paroles || {});

  const PHASES_SAISIE = ['saisie', 'bloque', 'revele', 'corrige'];

  /** Construit les lignes de la zone (une par mot à trouver). */
  function construire(zone, nombre) {
    zone.textContent = '';
    const liste = document.createElement('ol');
    liste.className = 'liste-cases';
    for (let k = 0; k < nombre; k += 1) {
      const li = document.createElement('li');
      const etiquette = document.createElement('label');
      etiquette.className = 'numero-case';
      etiquette.textContent = 'Mot ' + (k + 1);
      const champ = document.createElement('input');
      champ.className = 'case-mot';
      champ.dataset.index = String(k);
      champ.autocomplete = 'off';
      champ.spellcheck = false;
      champ.id = 'case-mot-' + k;
      etiquette.htmlFor = champ.id;
      const bascule = document.createElement('button');
      bascule.type = 'button';
      bascule.className = 'bascule-mot';
      bascule.dataset.index = String(k);
      li.append(etiquette, champ, bascule);
      liste.appendChild(li);
    }
    zone.appendChild(liste);
    zone.dataset.cases = String(nombre);
  }

  function afficher(app) {
    const P = Paroles;
    const zone = document.getElementById('zone-proposition');
    const chanson = app.chansonCourante();
    const jeu = app.jeu;

    if (!chanson || !jeu || PHASES_SAISIE.indexOf(jeu.phase) < 0) {
      zone.dataset.cases = '';
      zone.textContent = '';
      const p = document.createElement('p');
      p.className = 'aide-proposition';
      p.textContent = 'La saisie s\'ouvre au passage à trou : « Saisir la proposition » (Entrée).';
      zone.appendChild(p);
      return;
    }

    const nombre = jeu.proposition.length;
    if (zone.dataset.cases !== String(nombre)) construire(zone, nombre);

    const evaluation = P.jeu.evaluation(jeu, chanson, app.preferences.accents);
    const enSaisie = jeu.phase === 'saisie';
    zone.querySelectorAll('.case-mot').forEach((champ) => {
      const k = Number(champ.dataset.index);
      // Hors saisie, les cases montrent la proposition retenue.
      if (!enSaisie && champ.value !== jeu.proposition[k]) champ.value = jeu.proposition[k];
      champ.disabled = !enSaisie;
      champ.classList.toggle('revele', P.jeu.estRevele(jeu));
      marquerNonValide(champ, jeu);
    });
    zone.querySelectorAll('.bascule-mot').forEach((bouton) => {
      const k = Number(bouton.dataset.index);
      const m = evaluation.mots[k];
      bouton.hidden = enSaisie; // suggestion montrée une fois la proposition bloquée
      bouton.textContent = m.juste ? 'Juste' : 'Faux';
      bouton.className = 'bascule-mot ' + (m.juste ? 'juste' : 'faux') + (m.bascule !== null ? ' modifie' : '');
      bouton.title = (m.bascule !== null ? 'Modifié par l\'opérateur. ' : 'Suggestion calculée. ') +
        'Mot attendu : « ' + m.attendu + ' ». Cliquez pour basculer juste / faux.';
    });
  }

  /** Repère une case dont le contenu n'est pas encore validé (Entrée). */
  function marquerNonValide(champ, jeu) {
    const k = Number(champ.dataset.index);
    const nonValide = jeu.phase === 'saisie' && champ.value.trim() !== (jeu.proposition[k] || '');
    champ.classList.toggle('non-valide', nonValide);
    champ.title = nonValide ? 'Pas encore validé : Entrée pour afficher la proposition' : '';
  }

  /** Mots tapés dans les cases, dans l'ordre. */
  function lireCases() {
    return Array.from(document.querySelectorAll('.case-mot')).map((champ) => champ.value);
  }

  /** Remet dans les cases la proposition retenue (après une annulation, par exemple). */
  function remplirCases(jeu) {
    document.querySelectorAll('.case-mot').forEach((champ) => {
      champ.value = jeu.proposition[Number(champ.dataset.index)] || '';
    });
  }

  /** Donne le curseur à une case (après « Saisir la proposition »). */
  function donnerFocus(index) {
    const champ = document.querySelector('.case-mot[data-index="' + index + '"]');
    if (champ && !champ.disabled) {
      champ.focus();
      champ.select();
    }
  }

  function installer(app) {
    const zone = document.getElementById('zone-proposition');

    // La frappe reste dans les cases : seul le repère « non validé » change.
    zone.addEventListener('input', (e) => {
      if (e.target.classList.contains('case-mot') && app.jeu) marquerNonValide(e.target, app.jeu);
    });

    zone.addEventListener('keydown', (e) => {
      if (!e.target.classList.contains('case-mot')) return;
      const k = Number(e.target.dataset.index);
      if (e.key === 'Enter' && e.ctrlKey) {
        e.preventDefault();
        e.target.blur();
        app.action({ type: 'bloquer', mots: lireCases() });
      } else if (e.key === 'Enter') {
        e.preventDefault(); // Entrée : la proposition s'affiche (en jaune), sans bloquer
        app.action({ type: 'validerProposition', mots: lireCases() });
      } else if (e.key === ' ' || (e.key === 'Tab' && !e.shiftKey)) {
        e.preventDefault(); // un mot ne contient pas d'espace : Espace passe à la case suivante
        donnerFocus(k + 1);
      } else if (e.key === 'Tab' && e.shiftKey) {
        e.preventDefault();
        donnerFocus(k - 1);
      } else if (e.key === 'Escape') {
        e.target.blur();
      }
    });

    zone.addEventListener('click', (e) => {
      const bouton = e.target.closest('.bascule-mot');
      if (bouton) app.action({ type: 'basculer', index: Number(bouton.dataset.index) });
    });
  }

  Paroles.proposition = { afficher, installer, donnerFocus, lireCases, remplirCases };
})(typeof globalThis !== 'undefined' ? globalThis : window);
