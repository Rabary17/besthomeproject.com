"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { retirerNonVerifie } = require("./retirer-non-verifie");

const base = (extra) => `Intro sans chiffre. Une autre phrase utile. Encore une. Et une de plus.

## C'est quoi, concrètement ?

Une définition claire. ${extra}

- premier point
- second point
- troisième point

## Questions fréquentes

### Ça coûte combien ?

Le prix dépend du modèle. Compare avant d'acheter.
`;

test("retire seulement la phrase marquée", () => {
  const r = retirerNonVerifie(base("Ce modèle coûte 899 € [À VÉRIFIER]. La suite reste."));
  assert.equal(r.retires.length, 1);
  assert.ok(!r.texte.includes("899"));
  assert.ok(r.texte.includes("La suite reste."));
  assert.ok(r.acceptable);
});

test("retire une puce ou une ligne de tableau marquée", () => {
  const r = retirerNonVerifie(base("Ok.").replace("- second point", "- sorti en mars 2027 [À VÉRIFIER (date)]"));
  assert.ok(!r.texte.includes("mars 2027"));
  assert.ok(r.texte.includes("- troisième point"));
  assert.ok(r.acceptable);
});

test("une question de FAQ vidée disparaît avec son titre", () => {
  const r = retirerNonVerifie(base("Ok.").replace("Le prix dépend du modèle. Compare avant d'acheter.", "Compte 300 € [À VÉRIFIER]."));
  assert.ok(!r.texte.includes("### Ça coûte combien"));
  assert.ok(!r.texte.includes("## Questions fréquentes"));
  assert.deepEqual(r.sectionsVides, ["## Questions fréquentes"]);
  assert.equal(r.acceptable, false);
});

test("trop de phrases retirées : article rejeté", () => {
  const t = "Un 10 % [À VÉRIFIER]. Deux 20 % [À VÉRIFIER]. Trois reste.";
  const r = retirerNonVerifie(t);
  assert.equal(r.acceptable, false);
});

test("texte sans marqueur : inchangé et acceptable", () => {
  const t = base("Rien à signaler.");
  const r = retirerNonVerifie(t);
  assert.equal(r.retires.length, 0);
  assert.equal(r.texte, t.trim());
  assert.ok(r.acceptable);
});
