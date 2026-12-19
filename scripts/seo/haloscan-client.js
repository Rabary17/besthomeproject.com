// Client minimal pour l'API Haloscan (mots-clés francophones : volumes,
// concurrence, questions, recherches associées). Même API et mêmes endpoints
// que scripts/haloscan-client.js du projet autoseo (techcars), où ils ont été
// éprouvés. Clé lue dans HALOSCAN_API_KEY (.env.local en local, secret GitHub
// en CI) — jamais écrite dans le code : le dépôt est public.
"use strict";
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", "..", ".env.local") });

const BASE_URL = "https://api.haloscan.com/api";

function disponible() {
  return Boolean(process.env.HALOSCAN_API_KEY);
}

async function requete(chemin, { method = "GET", body } = {}) {
  if (!disponible()) throw new Error("HALOSCAN_API_KEY absente");
  const res = await fetch(BASE_URL + chemin, {
    method,
    headers: { "haloscan-api-key": process.env.HALOSCAN_API_KEY, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Haloscan ${method} ${chemin} → ${res.status} : ${JSON.stringify(json).slice(0, 200)}`);
  return json;
}

// Solde de crédits (gratuit). Le pool qui compte ici : totalCredit.creditKeyword.
async function credit() {
  const c = await requete("/user/credit");
  return c?.totalCredit?.creditKeyword ?? null;
}

// Ces trois endpoints renvoient ~20 résultats par appel (pas de pagination) : on
// demande donc directement le meilleur sous-ensemble (volume mini, concurrence
// maxi, tri par volume). Coût constaté : ~1 crédit par appel productif.
function corps(keyword, { volumeMin, competitionMax } = {}) {
  const b = { keyword, order_by: "volume", order: "desc" };
  if (volumeMin !== undefined) b.volume_min = volumeMin;
  if (competitionMax !== undefined) b.competition_max = competitionMax;
  return b;
}
const match = (kw, o) => requete("/keywords/match", { method: "POST", body: corps(kw, o) });
const questions = (kw, o) => requete("/keywords/questions", { method: "POST", body: corps(kw, o) });
const related = (kw, o) => requete("/keywords/related", { method: "POST", body: corps(kw, o) });

module.exports = { disponible, credit, match, questions, related };
