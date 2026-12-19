// Contrôle anti-doublon : écarte un sujet trop proche d'un article publié
// récemment. Décision du 2026-12-19 : trois articles sur le même sujet
// (budget MaPrimeRénov' 2027) sont sortis en deux jours sur besthomeproject —
// des pages qui se concurrencent, et dont Google ne garde que la plus
// pertinente (système de déduplication). Sans dépendance, copiable tel quel.
"use strict";
const fs = require("fs");
const path = require("path");

const POSTS_DIR = path.join(__dirname, "..", "..", "content", "posts");
const FENETRE_JOURS = 30;
// Indice de Jaccard sur les mots significatifs des deux titres (communs / réunion),
// avec au moins MIN_COMMUNS mots partagés : calé sur les titres réels des deux sites
// (les trois « budget MaPrimeRénov' 2027 » sortent, deux actus robotiques distinctes non).
const SEUIL = 0.45;
const MIN_COMMUNS = 3;

const MOTS_VIDES = new Set(
  ("a au aux avec ce ces cet cette comment dans de des du elle en est et il la le les leur lui ma mes mon ne nos notre on ou où par pas " +
    "pour qu que quel quelle quelles quels qui quoi sa se ses son sur ta tes ton tu un une vos votre vous y d l s c n t j m " +
    "faut peut etre avoir fait faire tout tous plus moins tres bien sans entre vers chez apres avant depuis pourquoi combien quand " +
    "change changer nouveau nouvelle nouveaux")
    .split(/\s+/)
);

// Mots significatifs d'un titre : minuscules, sans accent, pluriels simples ramenés au singulier.
function motsCles(titre) {
  const mots = String(titre)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((m) => m && !MOTS_VIDES.has(m) && (m.length > 2 || /^\d+$/.test(m)))
    .map((m) => (m.length > 4 && /[sx]$/.test(m) ? m.slice(0, -1) : m));
  return new Set(mots);
}

function similarite(a, b) {
  const A = motsCles(a);
  const B = motsCles(b);
  let communs = 0;
  for (const m of A) if (B.has(m)) communs++;
  if (communs < MIN_COMMUNS) return 0; // trop peu de mots partagés pour conclure
  return communs / (A.size + B.size - communs);
}

// Titres des articles datés dans la fenêtre (articles programmés compris).
function titresRecents({ dossier = POSTS_DIR, jours = FENETRE_JOURS, aujourdhui = new Date() } = {}) {
  if (!fs.existsSync(dossier)) return [];
  const limite = new Date(aujourdhui.getTime() - jours * 86400000).toISOString().slice(0, 10);
  const titres = [];
  for (const f of fs.readdirSync(dossier).filter((f) => f.endsWith(".md"))) {
    const tete = fs.readFileSync(path.join(dossier, f), "utf8").slice(0, 1500);
    const date = (tete.match(/^date:\s*"?(\d{4}-\d{2}-\d{2})/m) || [])[1];
    const titre = (tete.match(/^title:\s*"?(.+?)"?\s*$/m) || [])[1];
    if (titre && date && date >= limite) titres.push({ titre, slug: f.replace(/\.md$/, ""), date });
  }
  return titres;
}

/**
 * @returns {null | {titre: string, slug: string, date: string, score: number}} l'article récent trop proche, sinon null
 */
function doublonDe(titre, recents = titresRecents(), seuil = SEUIL) {
  let pire = null;
  for (const r of recents) {
    const score = similarite(titre, r.titre);
    if (score >= seuil && (!pire || score > pire.score)) pire = { ...r, score };
  }
  return pire;
}

module.exports = { doublonDe, similarite, titresRecents, motsCles, SEUIL, FENETRE_JOURS };
