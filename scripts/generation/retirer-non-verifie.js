// Retire d'un article les passages que le garde-fou a marqués [À VÉRIFIER]
// (chiffre, date ou nouveauté non sourcés) au lieu de rejeter tout l'article.
// Décision du 2026-12-19 : depuis le 20/10, presque tous les articles SEO
// (sans source, donc plus exposés aux marqueurs) étaient rejetés en bloc, et
// seules les actus étaient publiées. Règle : on ne publie jamais une
// affirmation non vérifiée, on la retire. Si trop de texte disparaît,
// l'article reste rejeté (voir `acceptable`).
"use strict";

const RE_MARQUEUR = /\[À VÉRIFIER[^\]]*\]/;
// Part maximale de phrases retirées avant de considérer l'article vidé de son contenu.
const PART_MAX_RETIREE = 0.25;

// Découpe un paragraphe en phrases (ponctuation finale conservée).
function phrases(paragraphe) {
  return paragraphe.match(/[^.!?…]+(?:[.!?…]+["»)]?|$)\s*/g) || [paragraphe];
}

function estTitre(ligne) {
  return /^#{1,6}\s/.test(ligne);
}

function niveau(ligne) {
  return ligne.match(/^#+/)[0].length;
}

/**
 * @param {string} texte corps Markdown, éventuellement marqué
 * @returns {{texte: string, retires: string[], total: number, sectionsVides: string[], acceptable: boolean}}
 */
function retirerNonVerifie(texte) {
  const retires = [];
  let total = 0;
  const sortie = [];
  for (const ligne of String(texte).split("\n")) {
    const brut = ligne.trim();
    if (!brut || estTitre(brut) || /^<\/?div/.test(brut) || /^\|?\s*:?-{3,}/.test(brut)) {
      // Un titre marqué perd seulement son marqueur (le garde-fou vise le chiffre, pas la question posée).
      sortie.push(estTitre(brut) ? ligne.replace(new RegExp(`\\s?${RE_MARQUEUR.source}`, "g"), "") : ligne);
      continue;
    }
    const estListe = /^(\s*)([-*+]|\d+\.)\s/.test(ligne);
    const estTableau = brut.startsWith("|");
    if (estListe || estTableau) {
      total++;
      if (RE_MARQUEUR.test(ligne)) retires.push(brut);
      else sortie.push(ligne);
      continue;
    }
    const gardees = [];
    for (const p of phrases(ligne)) {
      if (!p.trim()) continue;
      total++;
      if (RE_MARQUEUR.test(p)) retires.push(p.trim());
      else gardees.push(p);
    }
    if (gardees.length > 0) sortie.push(gardees.join("").trimEnd());
  }

  // Titres laissés sans contenu : un ### (question de FAQ) vide est retiré avec
  // sa question ; un ## vide rend l'article bancal → signalé, l'article est rejeté.
  let lignes = sortie.join("\n").replace(/\n{3,}/g, "\n\n").split("\n");
  const sectionsVides = [];
  // Plusieurs passes : retirer un ### vide peut vider le ## qui le contenait.
  for (let change = true; change; ) {
    change = false;
    const finales = [];
    for (let i = 0; i < lignes.length; i++) {
      const l = lignes[i].trim();
      if (estTitre(l)) {
        let j = i + 1;
        while (j < lignes.length && !lignes[j].trim()) j++;
        const suivante = j < lignes.length ? lignes[j].trim() : "";
        if (!suivante || (estTitre(suivante) && niveau(suivante) <= niveau(l))) {
          if (niveau(l) <= 2) sectionsVides.push(l);
          change = true;
          continue;
        }
      }
      finales.push(lignes[i]);
    }
    lignes = finales;
  }
  const finales = lignes;
  const propre = finales.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  const acceptable =
    sectionsVides.length === 0 &&
    !RE_MARQUEUR.test(propre) &&
    (total === 0 || retires.length / total <= PART_MAX_RETIREE);
  return { texte: propre, retires, total, sectionsVides, acceptable };
}

module.exports = { retirerNonVerifie, PART_MAX_RETIREE };
