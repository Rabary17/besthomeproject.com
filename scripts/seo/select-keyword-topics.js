// Sélectionne des sujets d'article SEO (hors actu) à partir de volumes de recherche réels
// (Haloscan en priorité, recherche longue traîne ; DataForSEO en repli), en excluant ce qui est déjà couvert par un article publié.
// Usage : node scripts/seo/select-keyword-topics.js [--n 3]
const fs = require("fs");
const path = require("path");
const { keywordsForKeywords } = require("./dataforseo-client");
const { searchAnalyticsQuery } = require("./gsc-client");
const { doublonDe, titresRecents } = require("./anti-doublon");
const longueTraine = require("./recherche-longue-traine");

const POSTS_DIR = path.join(__dirname, "..", "..", "content", "posts");

// Mots-clés "graines" par sous-catégorie — repris du champ `seoTarget` de
// lib/categories.ts (source de vérité éditoriale). Si une sous-catégorie est
// ajoutée/renommée côté site, répercuter le changement ici.
const GRAINES_PAR_THEME = {
  "aides-budget": ["budget construction maison", "plan de financement", "aides à la construction"],
  "terrain-etudes": ["acheter un terrain constructible", "étude de sol", "viabilisation terrain"],
  "plans-dessinateur": ["trouver un dessinateur de plan", "faire les plans d'une maison", "architecte ou dessinateur"],
  "devis-construction": ["devis construction maison", "comparer des devis", "lire un devis de constructeur"],
  "choisir-entreprises": ["choisir un constructeur de maison", "trouver un maître d'œuvre", "vérifier un artisan"],
  "permis-demarches": ["permis de construire dossier", "délai permis de construire", "démarches construction maison"],
  "contrats-assurances": ["contrat de construction de maison individuelle", "assurance dommages-ouvrage", "garantie décennale"],
  "fondations-gros-oeuvre": ["étapes construction maison fondations", "gros oeuvre maison", "dalle béton"],
  "hors-d-eau-hors-d-air": ["hors d'eau hors d'air définition", "charpente toiture", "pose des menuiseries"],
  "plomberie-electricite": ["installation électrique maison neuve", "plomberie maison neuve", "tableau électrique"],
  "peinture-sols-murs": ["finitions maison neuve", "peindre un mur", "poser un sol"],
  "suivi-chantier": ["suivre un chantier de construction", "réunion de chantier", "appels de fonds"],
  "reception-reserves": ["réception de chantier maison", "réserves à la livraison", "checklist réception maison neuve"],
  "garanties-mise-en-service": ["garantie parfait achèvement", "garantie décennale", "mise en service maison neuve"],
  "renovation-travaux": ["rénover une maison ancienne", "ordre des travaux de rénovation", "budget rénovation"],
  "bricolage-reparations": ["percer un mur", "fixer une étagère", "réparer une porte qui frotte"],
  "energie-economies": ["réduire sa facture d'énergie", "isolation maison", "chauffage économique"],
  "deco-ambiance": ["idées déco salon", "associer les couleurs déco", "ambiance salle de bain"],
  "amenagement-rangement": ["aménager un petit salon", "rangement entrée", "coin bureau à la maison"],
  "maison-en-famille": ["chambre enfant évolutive", "aménager un logement pour ses parents", "sécuriser la maison bébé"],
  "jardin-exterieur": ["potager débutant", "entretien de terrasse", "tailler une haie"],
  "outillage-equipement": ["perceuse visseuse", "ponceuse", "caisse à outils"],
  "electromenager-cuisine": ["robot cuiseur", "aspirateur robot", "four encastrable"],
  "maison-connectee-securite": ["caméra de surveillance maison", "serrure connectée", "thermostat connecté"],
  "jardin-plein-air": ["tondeuse", "robot tondeuse", "salon de jardin"],
};

function motsClesExistants() {
  if (!fs.existsSync(POSTS_DIR)) return [];
  return fs
    .readdirSync(POSTS_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => fs.readFileSync(path.join(POSTS_DIR, f), "utf8").slice(0, 400).toLowerCase());
}

function dejaCouvert(motCle, textesExistants) {
  const mc = motCle.toLowerCase();
  return textesExistants.some((t) => t.includes(mc));
}

// Têtes de gondole très fortement recherchées : jamais de vraies cibles d'article
// pour un petit site, et souvent polluées par des fautes de frappe auxquelles
// l'API colle à tort le même volume que le terme principal.
const VOLUME_MAX = 20000;

function estQuestion(motCle) {
  return /^(comment|combien|quel|quelle|quels|quelles|peut|peut-on|faut|faut-il|est-ce|pourquoi|quand|où|ou)\b/i.test(motCle.trim());
}

function estLongueTraine(motCle) {
  return motCle.trim().split(/\s+/).length >= 3;
}

// --- Sujets tirés de Search Console -----------------------------------------
// Décision du 2026-12-19 : partir d'abord des requêtes pour lesquelles Google
// montre déjà le site (impressions réelles) mais sans page qui y réponde
// vraiment, plutôt que des seules suggestions DataForSEO. Garde-fous : requête
// d'au moins 3 mots, hors nom du site, pas déjà couverte, pas proche d'un titre
// existant (une page par vraie question, jamais une page par variante de requête),
// et un seul sujet de ce type par run.
const GSC_SITE_URL = process.env.GSC_SITE_URL || "sc-domain:besthomeproject.com";
const RE_MARQUE = /best ?home|besthome|home ?projects?/i;
const IMPRESSIONS_MIN = 5;

function categorieDeLaPage(url) {
  const slug = String(url).replace(/\/+$/, "").split("/").pop();
  const fichier = path.join(POSTS_DIR, `${slug}.md`);
  if (!fs.existsSync(fichier)) return null;
  const m = fs.readFileSync(fichier, "utf8").slice(0, 1500).match(/^category:\s*"?([^"\n]+)"?/m);
  return m ? m[1].trim() : null;
}

async function sujetsDepuisSearchConsole({ max = 1, textesExistants = motsClesExistants() } = {}) {
  const jour = (d) => new Date(Date.now() - d * 86400000).toISOString().slice(0, 10);
  const res = await searchAnalyticsQuery(GSC_SITE_URL, {
    startDate: jour(92),
    endDate: jour(3),
    dimensions: ["query", "page"],
    rowLimit: 1000,
  });
  const tousLesTitres = titresRecents({ jours: 3650 });
  const sujets = [];
  const vus = new Set();
  const lignes = (res.rows || []).sort((a, b) => b.impressions - a.impressions);
  for (const r of lignes) {
    const [requete, page] = r.keys;
    if (vus.has(requete)) continue;
    vus.add(requete);
    if (r.impressions < IMPRESSIONS_MIN || r.position <= 8) continue; // déjà bien placé : ne pas se concurrencer
    if (RE_MARQUE.test(requete) || !estLongueTraine(requete)) continue;
    if (dejaCouvert(requete, textesExistants) || doublonDe(requete, tousLesTitres)) continue;
    const theme = categorieDeLaPage(page);
    if (!theme || !GRAINES_PAR_THEME[theme]) continue;
    sujets.push({ theme, keyword: requete, volume: Math.round(r.impressions), source: "search-console", position: Math.round(r.position), question: estQuestion(requete) });
    if (sujets.length >= max) break;
  }
  return sujets;
}

async function selectionnerSujetsSeo({ n = 3, volumeMin = 100, volumeMax = VOLUME_MAX } = {}) {
  const textesExistants = motsClesExistants();
  const tousLesTitres = titresRecents({ jours: 3650 });
  const sujets = [];
  // 1) Haloscan d'abord : recherche longue traîne (questions + variantes) sur quelques
  //    thèmes par run, en rotation jour après jour pour couvrir tout le site sans
  //    vider les crédits. Sans clé ou solde trop bas : repli sur DataForSEO ci-dessous.
  const halo = await longueTraine.pret();
  if (halo.ok) {
    const themes = Object.entries(GRAINES_PAR_THEME);
    const depart = Math.floor(Date.now() / 86400000) % themes.length;
    const nbThemes = Math.min(themes.length, Math.max(2, n));
    for (let i = 0; i < nbThemes; i++) {
      const [theme, graines] = themes[(depart + i) % themes.length];
      try {
        for (const c of await longueTraine.candidatsLongueTraine(graines)) {
          if (dejaCouvert(c.keyword, textesExistants)) continue;
          if (doublonDe(c.keyword, tousLesTitres)) continue;
          sujets.push({ theme, keyword: c.keyword, volume: c.volume, competition: c.competition ?? "LOW", question: c.question, source: "haloscan" });
        }
      } catch (err) {
        console.error(`Erreur Haloscan pour le thème ${theme} : ${err.message}`);
      }
    }
    console.log(`Haloscan : ${sujets.length} sujet(s) longue traîne candidat(s) (solde ${halo.solde ?? "?"} crédits)`);
  } else {
    console.log(`Haloscan non utilisé (${halo.raison}) : repli sur DataForSEO.`);
  }
  // 2) DataForSEO en complément si Haloscan n'a pas donné assez de sujets.
  for (const [theme, graines] of Object.entries(GRAINES_PAR_THEME)) {
    if (sujets.length >= n * 3) break; // marge pour filtrer ensuite
    try {
      const resultats = await keywordsForKeywords(graines, { limit: 50 });
      for (const r of resultats) {
        if (!r.search_volume || r.search_volume < volumeMin || r.search_volume > volumeMax) continue;
        if (!estLongueTraine(r.keyword)) continue;
        if (dejaCouvert(r.keyword, textesExistants)) continue;
        if (doublonDe(r.keyword, tousLesTitres)) continue;
        sujets.push({ theme, keyword: r.keyword, volume: r.search_volume, cpc: r.cpc, competition: r.competition });
      }
    } catch (err) {
      console.error(`Erreur DataForSEO pour la sous-catégorie ${theme} : ${err.message}`);
    }
  }
  // Un meilleur mot-clé par sous-catégorie d'abord (diversité), puis complète par volume décroissant.
  // Longue traîne d'abord : questions en premier, puis faible concurrence, puis volume.
  const rangConcurrence = (c) => {
    if (typeof c === "number") return c < 0.34 ? 0 : c < 0.67 ? 1 : 2;
    const v = String(c || "").toUpperCase();
    return v === "LOW" ? 0 : v === "MEDIUM" ? 1 : v === "HIGH" ? 2 : 3;
  };
  sujets.sort(
    (a, b) =>
      Number(estQuestion(b.keyword)) - Number(estQuestion(a.keyword)) ||
      rangConcurrence(a.competition) - rangConcurrence(b.competition) ||
      b.volume - a.volume
  );
  const parTheme = new Map();
  const selection = [];
  // D'abord un sujet issu de Search Console (s'il y en a un), puis DataForSEO.
  // Ne fait jamais échouer la sélection : sans accès GSC, on continue comme avant.
  try {
    for (const s of await sujetsDepuisSearchConsole({ max: 1, textesExistants })) {
      console.log(`Sujet Search Console : "${s.keyword}" (${s.volume} impressions, position ${s.position})`);
      parTheme.set(s.theme, true);
      selection.push(s);
    }
  } catch (err) {
    console.error(`Search Console indisponible pour la sélection SEO : ${err.message}`);
  }
  for (const s of sujets) {
    if (selection.length >= n) break;
    if (!parTheme.has(s.theme)) {
      parTheme.set(s.theme, true);
      selection.push(s);
    }
  }
  for (const s of sujets) {
    if (selection.length >= n) break;
    if (!selection.includes(s)) selection.push(s);
  }
  return selection;
}

module.exports = { selectionnerSujetsSeo, GRAINES_PAR_THEME };

if (require.main === module) {
  const args = process.argv.slice(2);
  const n = args.includes("--n") ? Number(args[args.indexOf("--n") + 1]) : 3;
  selectionnerSujetsSeo({ n })
    .then((sujets) => {
      console.log(`${sujets.length} sujet(s) SEO retenu(s) :`);
      for (const s of sujets) {
        console.log(`- [${s.theme}] "${s.keyword}" — volume ${s.volume}/mois, cpc ${s.cpc}€, concurrence ${s.competition}`);
      }
    })
    .catch((err) => {
      console.error("Erreur sélection SEO :", err.message);
      process.exit(1);
    });
}
