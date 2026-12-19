// Recherche de mots-clés longue traîne AVANT la rédaction, via Haloscan.
// Décision du 2026-12-19 (demande d'Andrianina) : chaque article SEO part d'une
// vraie requête longue traîne mesurée (volume, concurrence), et son brief reçoit
// les questions que les internautes posent réellement autour de cette requête.
//
// Deux usages :
//   - candidatsLongueTraine(graines) : sujets d'article possibles pour un thème ;
//   - questionsAssociees(motCle)     : questions à couvrir DANS l'article choisi
//     (sections ou FAQ) — jamais une page par variante de requête.
//
// Crédits : ~1 par appel productif. Garde-fous : seuil de solde, nombre de
// thèmes interrogés par run, et cache local de 30 jours par graine
// (_strategie/haloscan-cache.json, hors dépôt ; conservé entre deux runs CI par
// actions/cache, voir .github/workflows/autopilote-seo.yml).
"use strict";
const fs = require("fs");
const path = require("path");
const haloscan = require("./haloscan-client");

const CACHE = path.join(__dirname, "..", "..", "_strategie", "haloscan-cache.json");
const CACHE_JOURS = 30;
const CREDIT_MIN = 50; // en dessous, on n'appelle plus Haloscan (repli DataForSEO)
const VOLUME_MIN = 10;
const VOLUME_MAX = 5000;
const CONCURRENCE_MAX = 0.35;

function lireCache() {
  try {
    return JSON.parse(fs.readFileSync(CACHE, "utf8"));
  } catch {
    return {};
  }
}

function ecrireCache(cache) {
  try {
    fs.mkdirSync(path.dirname(CACHE), { recursive: true });
    fs.writeFileSync(CACHE, JSON.stringify(cache, null, 1), "utf8");
  } catch (err) {
    console.error(`Cache Haloscan non écrit : ${err.message}`);
  }
}

function frais(entree) {
  return entree && Date.now() - new Date(entree.le).getTime() < CACHE_JOURS * 86400000;
}

function estQuestion(motCle) {
  const m = motCle.trim().toLowerCase();
  return /^(comment|quel|quelle|quels|quelles|pourquoi|combien|est-ce|peut-on|faut-il|qu'est|c'est quoi|à quoi|où|quand)/.test(m) || m.endsWith("?");
}

// Normalise une ligne Haloscan ; écarte le navigationnel, les marques seules et les volumes inconnus.
function nettoyer(resultats, source) {
  const sortie = [];
  for (const r of resultats || []) {
    if (!r || !r.keyword || r.si_nav === true || r.si_brand === true) continue;
    const volume = typeof r.volume === "number" ? r.volume : Number(r.volume);
    if (!Number.isFinite(volume) || volume < VOLUME_MIN || volume > VOLUME_MAX) continue;
    const concurrence = typeof r.competition === "number" ? r.competition : null;
    if (concurrence !== null && concurrence > CONCURRENCE_MAX) continue;
    sortie.push({ keyword: String(r.keyword).trim(), volume, competition: concurrence, source });
  }
  return sortie;
}

// Interroge Haloscan pour une graine (questions + variantes), avec cache.
async function explorerGraine(graine, cache) {
  const cle = `graine:${graine}`;
  if (frais(cache[cle])) return cache[cle].resultats;
  const opts = { volumeMin: VOLUME_MIN, competitionMax: CONCURRENCE_MAX };
  const [q, m] = await Promise.all([
    haloscan.questions(graine, opts).catch(() => ({ results: [] })),
    haloscan.match(graine, opts).catch(() => ({ results: [] })),
  ]);
  const vus = new Map();
  for (const c of [...nettoyer(q.results, "questions"), ...nettoyer(m.results, "match")]) {
    if (!vus.has(c.keyword)) vus.set(c.keyword, c);
  }
  const resultats = [...vus.values()];
  cache[cle] = { le: new Date().toISOString(), resultats };
  return resultats;
}

// Haloscan utilisable pour ce run ? (clé présente et solde suffisant)
async function pret() {
  if (!haloscan.disponible()) return { ok: false, raison: "HALOSCAN_API_KEY absente" };
  try {
    const solde = await haloscan.credit();
    if (solde !== null && solde < CREDIT_MIN) return { ok: false, raison: `solde Haloscan trop bas (${solde} crédits)` };
    return { ok: true, solde };
  } catch (err) {
    return { ok: false, raison: err.message };
  }
}

/**
 * Sujets longue traîne pour une liste de graines d'un même thème.
 * @returns {Promise<Array<{keyword, volume, competition, source, question}>>} triés : questions, puis concurrence faible, puis volume
 */
async function candidatsLongueTraine(graines) {
  const cache = lireCache();
  const tous = new Map();
  for (const graine of graines) {
    for (const c of await explorerGraine(graine, cache)) {
      const longue = c.keyword.split(/\s+/).length >= 3;
      if (!longue && !estQuestion(c.keyword)) continue;
      if (!tous.has(c.keyword)) tous.set(c.keyword, { ...c, question: estQuestion(c.keyword) });
    }
  }
  ecrireCache(cache);
  return [...tous.values()].sort(
    (a, b) => Number(b.question) - Number(a.question) || (a.competition ?? 0.5) - (b.competition ?? 0.5) || b.volume - a.volume
  );
}

/**
 * Questions et recherches associées autour du mot-clé retenu, pour le brief de rédaction.
 * @returns {Promise<Array<{keyword, volume}>>} au plus `max` lignes, par volume décroissant
 */
async function questionsAssociees(motCle, { max = 6 } = {}) {
  if (!haloscan.disponible()) return [];
  const cache = lireCache();
  const cle = `brief:${motCle}`;
  if (!frais(cache[cle])) {
    const [q, r] = await Promise.all([
      haloscan.questions(motCle, { volumeMin: VOLUME_MIN }).catch(() => ({ results: [] })),
      haloscan.related(motCle, { volumeMin: VOLUME_MIN }).catch(() => ({ results: [] })),
    ]);
    const vus = new Map();
    // Pas de plafond de concurrence ici : ces lignes nourrissent des sections, pas de nouvelles pages.
    for (const x of [...(q.results || []), ...(r.results || [])]) {
      if (!x || !x.keyword || x.si_nav === true || x.si_brand === true) continue;
      const volume = Number(x.volume);
      if (!Number.isFinite(volume) || volume < VOLUME_MIN) continue;
      const k = String(x.keyword).trim();
      if (k.toLowerCase() !== motCle.toLowerCase() && !vus.has(k)) vus.set(k, { keyword: k, volume });
    }
    cache[cle] = { le: new Date().toISOString(), resultats: [...vus.values()].sort((a, b) => b.volume - a.volume) };
    ecrireCache(cache);
  }
  return cache[cle].resultats.slice(0, max);
}

module.exports = { pret, candidatsLongueTraine, questionsAssociees, nettoyer, estQuestion, VOLUME_MIN, VOLUME_MAX, CONCURRENCE_MAX };
