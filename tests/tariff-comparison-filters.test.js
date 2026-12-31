"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const root = path.resolve(__dirname, "..");
const tc = require(path.join(root, "assets/tariff-comparison.js"));
const data = JSON.parse(fs.readFileSync(path.join(root, "data/tariff-rates.json"), "utf8"));
const tariffs = tc.pickRateSet(data.rateSets, "2027-01-01").rateSet.tariffs;
const usage = { importKwh: 2500, exportKwh: 2000, cheapPct: 80, peakPct: 5 };
const eq = { ev: true, solar: true, battery: true, heatpump: false };
const cap = tariffs.find(t => t.id === "ofgem-svt").regions._M;
const run = (list, filter, equipment = eq, overrides = {}, u = usage, sup = "all") =>
  tc.compareTariffs(list, "_M", overrides, u, cap, equipment, filter, sup);

for (const [filter, expected] of [
  ["all", "octopus-intelligent-go-max"],
  ["fixed", "octopus-intelligent-go-fix"],
  ["variable", "octopus-intelligent-go-max"]
]) {
  test("filter " + filter + " combines with equipment and determines the cheapest tariff", () => {
    const res = run(tariffs, filter);
    const expectedIds = tariffs.filter(t => (filter === "all" || t.type === filter) && t.requires.every(k => eq[k])).map(t => t.id);
    assert.deepEqual(res.rows.map(r => r.tariff.id), expectedIds);
    assert.equal(res.cheapest.tariff.id, expected);
    const nets = res.rows.filter(r => r.netGbp !== null && !r.stalePre2027).map(r => r.netGbp);
    assert.equal(res.cheapest.netGbp, Math.min(...nets));
    assert.ok(Math.abs(res.savingGbp - (res.currentCost.netGbp - res.cheapest.netGbp)) < 1e-8);
    assert.match(tc.resultSummary(res).headline, /^Cheapest for the figures you entered: /);
  });
}

test("filters follow the selected equipment", () => {
  const heat = { ev: false, solar: false, battery: false, heatpump: true };
  const fixed = run(tariffs, "fixed", heat).rows.map(r => r.tariff.id);
  assert.deepEqual(fixed, ["octopus-12m-fixed", "octopus-18m-fixed", "uw-fixed-start-109"]);
  const variable = run(tariffs, "variable", heat).rows.map(r => r.tariff.id);
  assert.ok(variable.includes("octopus-cosy"));
  assert.ok(variable.includes("edf-heat-pump-tracker"));
  assert.ok(!variable.includes("octopus-go"));
  assert.ok(!run(tariffs, "fixed", heat).rows.some(r => r.tariff.type !== "fixed"));
});

test("supplier filter combines with contract and equipment filters", () => {
  const edf = run(tariffs, "all", eq, {}, usage, "EDF Energy");
  assert.ok(edf.rows.length > 0);
  assert.ok(edf.rows.every(r => r.tariff.supplier === "EDF Energy"));
  assert.equal(edf.cheapest.tariff.id, "edf-svt-e7");

  const uwFixed = run(tariffs, "fixed", eq, {}, usage, "Utility Warehouse");
  assert.deepEqual(uwFixed.rows.map(r => r.tariff.id), ["uw-fixed-start-109"]);
  assert.equal(uwFixed.cheapest.tariff.id, "uw-fixed-start-109");
});

test("cheapestBySupplier returns one full-rate tariff per supplier, ranked by net cost", () => {
  const res = run(tariffs, "all");
  const sups = res.bySupplier.map(r => r.tariff.supplier);
  assert.equal(sups.length, new Set(sups).size, "one entry per supplier");
  assert.ok(!sups.includes("Ofgem price cap"), "price cap reference excluded");
  assert.ok(!sups.includes("British Gas"), "pre-2027 stale BG rates excluded");
  assert.deepEqual(sups, ["Octopus Energy", "OVO Energy", "EDF Energy", "E.ON Next", "Utility Warehouse"]);
  for (let i = 1; i < res.bySupplier.length; i++) {
    assert.ok(res.bySupplier[i - 1].netGbp <= res.bySupplier[i].netGbp, "sorted ascending by netGbp");
  }
});

test("pre-2027 British Gas rates are excluded from Cheapest pick unless overridden", () => {
  const noEq = { ev: false, solar: false, battery: false, heatpump: false };
  const flatUsage = { importKwh: 2700, exportKwh: 0, cheapPct: 15, peakPct: 20 };
  const bgOnly = tariffs.filter(t => t.supplier === "British Gas");
  const res = run(bgOnly, "all", noEq, {}, flatUsage);
  assert.equal(res.cheapest, null);
});

test("no matching tariffs gives a clear message", () => {
  for (const filter of ["all", "fixed", "variable"]) {
    const res = run([], filter);
    assert.equal(res.rows.length, 0);
    assert.equal(res.cheapest, null);
    assert.equal(res.savingGbp, null);
    const summary = tc.resultSummary(res);
    assert.equal(summary.empty, true);
    assert.equal(summary.headline, "No tariffs match the filters you've chosen");
    assert.match(summary.sub, /Resetting the filters/);
  }
  const heatTariffs = tariffs.filter(t => t.id === "octopus-cosy");
  assert.equal(run(heatTariffs, "fixed").rows.length, 0);
});

test("quote-only tariffs are never cheapest", () => {
  const quotes = tariffs.filter(t => t.incompleteRates);
  const res = run(quotes, "all");
  assert.equal(res.rows.length, quotes.length);
  assert.ok(res.rows.every(r => r.netGbp === null));
  assert.equal(res.cheapest, null);
  assert.equal(res.savingGbp, null);
  assert.equal(tc.resultSummary(res).headline, "We can't work out a yearly cost for these tariffs yet");

  const partial = { "so-energy-ev": { day: 1, peak: 1, standing: 1 } };
  assert.equal(run(quotes, "fixed", eq, partial).cheapest, null, "missing export rate leaves the net cost unknown");
  const complete = { "so-energy-ev": { day: 1, peak: 1, standing: 1, export: 0 } };
  assert.equal(run(quotes, "fixed", eq, complete).cheapest.tariff.id, "so-energy-ev");
  assert.ok(run(quotes, "fixed", eq, partial, { ...usage, exportKwh: 0 }).cheapest, "no export means no export rate is needed");
});

test("independence audit: no 'best' wording and no referral or affiliate URL params", () => {
  const files = [
    "calculators/tariff-comparison.html",
    "assets/tariff-comparison.js",
    "data/tariff-rates.json"
  ];
  for (const rel of files) {
    const txt = fs.readFileSync(path.join(root, rel), "utf8");
    assert.equal(/\bbest\b/i.test(txt), false, rel + " must not contain 'best'");
    assert.equal(/[?&](?:ref|utm_\w+|raf|aff|affiliate)=|share\.octopus\.energy/i.test(txt), false, rel + " must not contain referral/affiliate params");
  }
  const ofgem = tariffs.find(t => t.id === "ofgem-svt");
  assert.equal(ofgem.name, "Standard variable (Ofgem price cap level)");
});
