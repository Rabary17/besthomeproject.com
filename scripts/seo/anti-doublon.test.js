"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { similarite, doublonDe } = require("./anti-doublon");

test("trois titres MaPrimeRénov' 2027 sont des doublons", () => {
  const a = "Que change la baisse du budget de MaPrimeRénov' en 2027 ?";
  const b = "Que change la baisse du budget MaPrimeRénov' 2027 pour une rénovation globale ?";
  const c = "Que change le budget 2027 de MaPrimeRénov' pour la rénovation des maisons ?";
  assert.ok(similarite(a, b) > 0);
  assert.ok(similarite(a, c) > 0);
  assert.ok(doublonDe(c, [{ titre: a, slug: "a", date: "2026-12-16" }]));
});

test("deux sujets différents du même thème ne sont pas des doublons", () => {
  assert.ok(similarite("Ma pompe à chaleur doit-elle figurer sur la liste CEE ?", "Que change la baisse du budget de MaPrimeRénov' en 2027 ?") === 0);
  assert.ok(similarite("Peut-on vivre sur le chantier de sa maison pendant la rénovation ?", "Quand un permis de construire est-il obligatoire pour construire ou agrandir ?") === 0);
  assert.equal(doublonDe("Comment choisir un robot aspirateur ?", [{ titre: "Comment choisir un VPN ?", slug: "x", date: "2026-12-01" }]), null);
});
