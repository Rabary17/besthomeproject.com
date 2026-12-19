"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { nettoyer, estQuestion } = require("./recherche-longue-traine");

test("nettoyer écarte navigationnel, marque, volume inconnu et concurrence forte", () => {
  const r = nettoyer(
    [
      { keyword: "comment choisir un robot aspirateur", volume: 320, competition: 0.2 },
      { keyword: "roborock", volume: 9000, competition: 0.1, si_brand: true },
      { keyword: "robot aspirateur amazon", volume: 500, competition: 0.1, si_nav: true },
      { keyword: "robot aspirateur laveur avis", volume: "NA", competition: "NA" },
      { keyword: "meilleur robot aspirateur", volume: 4000, competition: 0.9 },
      { keyword: "robot aspirateur poils de chien", volume: 90, competition: "NA" },
    ],
    "match"
  );
  assert.deepEqual(r.map((x) => x.keyword), ["comment choisir un robot aspirateur", "robot aspirateur poils de chien"]);
  assert.equal(r[1].competition, null);
});

test("estQuestion", () => {
  assert.ok(estQuestion("comment sécuriser son wifi"));
  assert.ok(!estQuestion("wifi maison lent"));
});
