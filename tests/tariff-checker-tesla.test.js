// Unit tests for the tariff and battery checker CSV parser, including Tesla app exports.
// Fixtures in tests/fixtures/tariff-checker are SYNTHETIC (not real household data).
// Run: node tests/tariff-checker-tesla.test.js
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const fx = path.join(__dirname, "fixtures", "tariff-checker");
const noop = () => {};
const document = { readyState: "loading", addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] };
const ctx = { window: {}, document, console, setTimeout, Date, Math, JSON, Object, Array, String, Number, isNaN, isFinite, parseFloat, parseInt };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, "assets", "tariff-battery-checker.js"), "utf8"), ctx);
const T = ctx.window.MBS_TariffChecker;

let failures = 0;
function check(name, cond, detail) {
  console.log((cond ? "PASS " : "FAIL ") + name + (detail !== undefined ? " (" + detail + ")" : ""));
  if (!cond) failures++;
}
function near(a, b, tol) { return Math.abs(a - b) <= (tol === undefined ? 0.01 : tol); }
const read = (f) => fs.readFileSync(path.join(fx, f), "utf8");
const expected = JSON.parse(fs.readFileSync(path.join(fx, "expected.json"), "utf8"));

// 1. Built-in sample: results must be unchanged.
{
  const p = T.parseUsageCsvs([T.generateSampleCsv()]);
  const s = p.stats;
  const comp = T.compareTariffs(p.rows, s, T.readSettings(), { loaded: false, ratesMap: {}, region: "M" });
  const ann = Object.fromEntries(comp.tariffs.map((t) => [t.key, Math.round(t.annualGbp)]));
  let overnight = 0;
  for (const r of p.rows) if (r.slot48 >= 47 || r.slot48 < 15) overnight += r.kwh;
  const pattern = T.computeUsagePattern(p.rows);
  check("sample is not treated as a power export", !s.power);
  check("sample rows", s.uniqueRows === 5858, s.uniqueRows);
  check("sample total kWh 1137.8", near(s.totalKwh, 1137.816, 0.001), s.totalKwh.toFixed(3));
  check("sample days 122.04", near(s.daysCovered, 122.0417, 0.001), s.daysCovered.toFixed(3));
  check("sample overnight 28.7%", near(100 * overnight / s.totalKwh, 28.7, 0.05), (100 * overnight / s.totalKwh).toFixed(2));
  check("sample peak 21.7%", near(pattern.peakSharePct, 21.7, 0.05), pattern.peakSharePct.toFixed(2));
  check("sample price cap £1,096", ann.svt === 1096, ann.svt);
  check("sample Economy 7 £1,125", ann.eco7 === 1125, ann.eco7);
  check("sample Cosy £1,369", ann.cosy === 1369, ann.cosy);
  check("sample IOG-style £1,158", ann.iog === 1158, ann.iog);
}

{
  const html = fs.readFileSync(path.join(root, "calculators", "tariff-battery-checker.html"), "utf8");
  check("default Agile region is Yorkshire (M)", T.state.agile.region === "M", T.state.agile.region);
  check("page selector defaults to Yorkshire (M)", html.includes('<option value="M" selected>M – Yorkshire</option>'));
  check("London remains selectable", html.includes('<option value="C">C – London</option>'));
}

// 2. Existing generic formats still parse as before.
{
  const csv = "timestamp,kWh\n2026-10-01T00:00:00+01:00,0.14\n2026-10-01T00:30:00+01:00,0.13\n2026-10-01T01:00:00+01:00,0.12\n";
  const p = T.parseUsageCsvs([csv]);
  check("generic kWh CSV unchanged", !p.stats.power && p.rows.length === 3 && near(p.stats.totalKwh, 0.39, 1e-9), p.stats.totalKwh);
  const hourly = "Start,End,Consumption (kWh)\n2026-10-01 00:00,2026-10-01 01:00,0.5\n2026-10-01 01:00,2026-10-01 02:00,0.4\n";
  const h = T.parseUsageCsvs([hourly]);
  check("hourly kWh CSV unchanged", !h.stats.power && h.stats.intervalMinutes === 60 && near(h.stats.totalKwh, 0.9, 1e-9), h.stats.intervalMinutes);
}

function checkTesla(label, texts, exp, opts) {
  opts = opts || {};
  const p = T.parseUsageCsvs(texts);
  const s = p.stats;
  check(label + ": detected as power export", !!s.power);
  if (!s.power) return p;
  check(label + ": interval " + (opts.interval || 5) + " min", near(s.power.intervalMinutes, opts.interval || 5, 0.001), s.power.intervalMinutes);
  check(label + ": unit " + (opts.unit || "W"), s.power.unit === (opts.unit || "W"), s.power.unit + " / " + s.power.unitSource);
  check(label + ": column", s.power.usedGrid === (opts.grid !== false), s.power.usedColumn);
  const want = opts.homeOnly ? exp.homeTotal : exp.gridImport;
  check(label + ": cost kWh " + want.toFixed(2), near(s.totalKwh, want, 0.02), s.totalKwh.toFixed(3));
  if (exp.solar !== undefined && s.power.hasSolar) check(label + ": solar " + exp.solar.toFixed(2), near(s.power.totals.solar, exp.solar, 0.02), s.power.totals.solar.toFixed(3));
  if (exp.homeTotal !== undefined && s.power.hasHome) check(label + ": home total " + exp.homeTotal.toFixed(2), near(s.power.totals.home, exp.homeTotal, 0.02), s.power.totals.home.toFixed(3));
  if (opts.days !== undefined) check(label + ": days " + opts.days, near(s.daysCovered, opts.days, 0.002), s.daysCovered.toFixed(4));
  const aligned = p.rows.every((r) => r.startMs % 1800000 === 0 && r.dtHours <= 0.5 + 1e-9);
  check(label + ": rows are half-hour buckets", aligned, p.rows.length + " buckets");
  return p;
}

// 3. Six synthetic daily Tesla files (5 full days + partial last day), W, 5-minute.
{
  const files = [1, 2, 3, 4, 5, 6].map((i) => read("tesla-energy-2026-12-0" + i + ".csv"));
  const p = checkTesla("6 Tesla days", files, expected.all6, { days: 5 + (22 + 40 / 60) / 24 });
  check("6 Tesla days: 1,712 readings", p.stats.sourceReadings === 1712, p.stats.sourceReadings);
  const merged = checkTesla("merged single file", [read("tesla-6days-merged.csv")], expected.all6, {});
  check("merged equals multi-file", near(merged.stats.totalKwh, p.stats.totalKwh, 1e-9));
  const dup = T.parseUsageCsvs(files.concat([read("tesla-day2-copy.csv")]));
  check("duplicate file removed", dup.stats.duplicatesRemoved === 288 && near(dup.stats.totalKwh, p.stats.totalKwh, 1e-9), dup.stats.duplicatesRemoved);
  const shuffled = T.parseUsageCsvs(files.slice().reverse());
  check("file order does not matter", near(shuffled.stats.totalKwh, p.stats.totalKwh, 1e-9));
}

// 4. Partial day
checkTesla("partial day 6", [read("tesla-energy-2026-12-06.csv")], expected.day6, { days: (22 + 40 / 60) / 24 });

// 5. kW variant (same header names, values / 1000)
checkTesla("kW variant", [read("tesla-day1-kw.csv")], expected.day1, { unit: "kW", days: 1 });

// 6. 15-minute variant with Z timestamps
checkTesla("15-min Z variant", [read("tesla-day1-15min-Z.csv")], expected.day1_15, { interval: 15, days: 1 });

// 7. Generic power columns with signed Grid (positive = import)
{
  const kw = checkTesla("generic kW signed grid", [read("generic-power-kw-signed-grid.csv")], expected.day3, { unit: "kW", days: 1 });
  const w = checkTesla("generic W signed grid", [read("generic-power-w-signed-grid.csv")], expected.day3, { unit: "W", days: 1 });
  check("signed grid export", near(kw.stats.power.totals.gridExport, expected.day3.gridExport, 0.02), kw.stats.power.totals.gridExport.toFixed(3));
  check("W and kW agree", near(kw.stats.totalKwh, w.stats.totalKwh, 0.05), kw.stats.totalKwh.toFixed(3) + " vs " + w.stats.totalKwh.toFixed(3));
}

// 8. No grid column: home usage
checkTesla("home only 15-min", [read("generic-home-only-15min.csv")], expected.day4_15, { interval: 15, unit: "kW", grid: false, homeOnly: true, days: 1 });

// 9. Implausible values raise a warning
{
  const p = T.parseUsageCsvs([read("tesla-implausible-huge.csv")]);
  check("huge values warned", p.stats.power && p.stats.power.warnings.length > 0, p.stats.power && p.stats.power.warnings.join(" | "));
}

// 10. BST: timestamps with +01:00 and naive local times land in the same UK half hour.
{
  const mk = (ts) => "Timestamp,Home - Total,Grid - Imported\n" + ts.map((t, i) => t + ",1000," + (i === 0 ? 1200 : 0)).join("\n") + "\n";
  const off = T.parseUsageCsvs([mk(["2026-07-01T00:00:00.000+01:00", "2026-07-01T00:05:00.000+01:00", "2026-07-01T00:10:00.000+01:00"])]);
  const naive = T.parseUsageCsvs([mk(["2026-07-01 00:00:00", "2026-07-01 00:05:00", "2026-07-01 00:10:00"])]);
  const z = T.parseUsageCsvs([mk(["2026-06-30T23:00:00.000Z", "2026-06-30T23:05:00.000Z", "2026-06-30T23:10:00.000Z"])]);
  const slot = (p) => p.rows[0].dateKey + " " + p.rows[0].hour + ":" + p.rows[0].minute;
  check("BST offset -> UK midnight", slot(off) === "2026-07-01 0:0", slot(off));
  check("naive local -> UK midnight", slot(naive) === "2026-07-01 0:0", slot(naive));
  check("Z in summer -> UK midnight", slot(z) === "2026-07-01 0:0", slot(z));
  check("BST bucket energy 0.1 kWh", near(off.rows[0].kwh, 0.1, 1e-9), off.rows[0].kwh);
}

console.log(failures ? "\n" + failures + " FAILED" : "\nAll tests passed");
process.exit(failures ? 1 : 0);
