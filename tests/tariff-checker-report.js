#!/usr/bin/env node
// Runs the tariff and battery checker on CSV files from the command line and prints the same
// totals the page shows. Usage:
//   node tests/tariff-checker-report.js file1.csv [file2.csv ...]
//   node tests/tariff-checker-report.js --sample
//   node tests/tariff-checker-report.js --region F file.csv     (Agile region, default M = Yorkshire, as on the page)
//   node tests/tariff-checker-report.js --json file.csv
// Agile prices are fetched from Octopus Energy's public API, as the page does. Use --no-agile to skip.
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const args = process.argv.slice(2);
const opts = { region: "M", json: false, sample: false, agile: true, script: null };
const files = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--region") opts.region = String(args[++i] || "M").toUpperCase();
  else if (a === "--json") opts.json = true;
  else if (a === "--sample") opts.sample = true;
  else if (a === "--no-agile") opts.agile = false;
  else if (a === "--script") opts.script = args[++i];
  else files.push(a);
}
if (!files.length && !opts.sample) {
  console.error("Usage: node tests/tariff-checker-report.js [--sample | file.csv ...] [--region M] [--json] [--no-agile]");
  process.exit(2);
}

const scriptPath = opts.script || path.join(__dirname, "..", "assets", "tariff-battery-checker.js");

// Use the same default region as the page's selector.
(function () {
  if (args.includes("--region")) return;
  const htmlPath = path.join(__dirname, "..", "calculators", "tariff-battery-checker.html");
  const html = fs.readFileSync(htmlPath, "utf8");
  const sel = html.match(/<select[^>]*id="tbc-region"[^>]*>([\s\S]*?)<\/select>/);
  if (!sel) throw new Error("Region selector not found in " + htmlPath);
  const options = sel[1].match(/<option[^>]*>/g) || [];
  const chosen = options.find((o) => /\bselected\b/.test(o)) || options[0];
  const value = chosen && chosen.match(/value="([^"]+)"/);
  if (!value) throw new Error("Default region not found in " + htmlPath);
  opts.region = value[1];
})();

// Minimal DOM so the page script can run in Node. Inputs are absent, so default rates are used.
function makeEl(id) {
  return {
    id, value: "", textContent: "", innerHTML: "", hidden: false, checked: false,
    className: "", style: {}, files: null,
    classList: { add() {}, remove() {}, toggle() {} },
    addEventListener() {}, setAttribute() {}, getAttribute() { return null; },
    appendChild() {}, click() {}
  };
}
const elements = {};
const document = {
  readyState: "complete",
  addEventListener() {},
  getElementById(id) {
    if (id === "tbc-region") { elements[id] = elements[id] || makeEl(id); elements[id].value = opts.region; return elements[id]; }
    if (id === "tbc-agile-sc") { return elements[id] || (elements[id] = makeEl(id)); }
    if (id === "tbc-eco7-win") { elements[id] = elements[id] || makeEl(id); elements[id].value = "0030-0730"; return elements[id]; }
    if (id === "tbc-bat-tariff") { elements[id] = elements[id] || makeEl(id); elements[id].value = "iog"; return elements[id]; }
    return null; // other inputs: the script falls back to its defaults
  },
  querySelector() { return null; },
  querySelectorAll() { return []; },
  createElement() { return makeEl("x"); }
};
const ctx = {
  window: {}, document, console, setTimeout, clearTimeout, URL, Date, Math, JSON, Object, Array, String, Number,
  isNaN, isFinite, parseFloat, parseInt, Promise,
  fetch: (...a) => (opts.agile ? fetch(...a) : Promise.reject(new Error("Agile lookup skipped (--no-agile)")))
};
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(scriptPath, "utf8"), ctx);
const T = ctx.window.MBS_TariffChecker;

const gbp = (v) => (v < 0 ? "−£" : "£") + Math.abs(v).toFixed(2);
const gbp0 = (v) => (v < 0 ? "−£" : "£") + Math.abs(Math.round(v)).toLocaleString("en-GB");
const kwh1 = (v) => v.toLocaleString("en-GB", { maximumFractionDigits: 1 });
const kwh2 = (v) => v.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

(async function main() {
  const texts = opts.sample ? [T.generateSampleCsv()] : files.map((f) => fs.readFileSync(f, "utf8"));
  const parsed = T.parseUsageCsvs(texts);
  if (!parsed.rows.length) {
    console.error("No valid usage rows found.");
    process.exit(1);
  }
  T.state.rows = parsed.rows;
  T.state.stats = parsed.stats;
  T.state.isSample = opts.sample;
  const regionEl = document.getElementById("tbc-region");
  regionEl.value = opts.region;
  T.state.agile.region = opts.region;
  if (opts.agile) {
    try { await T.fetchAgileForLoadedData(); } catch (e) { /* fallback rate used */ }
  }
  const settings = T.readSettings();
  const stats = parsed.stats;
  const comp = T.compareTariffs(parsed.rows, stats, settings, T.state.agile);
  const pattern = T.computeUsagePattern(parsed.rows);
  let overnight = 0;
  for (const r of parsed.rows) if (r.slot48 >= 47 || r.slot48 < 15) overnight += r.kwh;
  const overnightPct = stats.totalKwh > 0 ? (100 * overnight) / stats.totalKwh : 0;
  const daily = stats.daysCovered > 0 ? stats.totalKwh / stats.daysCovered : 0;

  const result = {
    files: opts.sample ? ["(built-in sample)"] : files,
    format: stats.power ? stats.power.format : "Interval energy CSV (kWh per half hour or hour)",
    readings: stats.power ? stats.sourceReadings : stats.uniqueRows,
    halfHourSlots: stats.uniqueRows,
    sourceIntervalMinutes: stats.intervalMinutes,
    duplicatesRemoved: stats.duplicatesRemoved,
    skippedRows: stats.skippedRows,
    startDate: stats.startDate,
    endDate: stats.endDate,
    daysCovered: +stats.daysCovered.toFixed(3),
    totalKwh: +stats.totalKwh.toFixed(3),
    kwhPerDay: +daily.toFixed(2),
    overnightSharePct: +overnightPct.toFixed(1),
    peakSharePct: +pattern.peakSharePct.toFixed(1),
    power: stats.power ? {
      usedColumn: stats.power.usedColumn.replace(/"/g, ""),
      units: stats.power.unitText,
      totalsKwh: Object.fromEntries(Object.entries(stats.power.totals).map(([k, v]) => [k, +v.toFixed(3)])),
      warnings: stats.power.warnings
    } : null,
    agile: { region: opts.region, loaded: !!T.state.agile.loaded, error: T.state.agile.error || null },
    tariffs: comp.tariffs.map((t) => ({ name: t.name, badge: t.badge, periodGbp: +t.periodGbp.toFixed(2), annualGbp: Math.round(t.annualGbp) }))
  };

  if (opts.json) { console.log(JSON.stringify(result, null, 1)); return; }
  console.log("Files: " + result.files.join(", "));
  console.log("Format: " + result.format);
  if (stats.power) {
    console.log("Readings: " + result.readings.toLocaleString("en-GB") + " at " + stats.power.intervalMinutes + "-minute intervals, grouped into " + result.halfHourSlots.toLocaleString("en-GB") + " half-hour slots (UK time)");
    console.log("Tariff costs use: " + result.power.usedColumn);
    console.log("Units: " + result.power.units);
  } else {
    console.log("Intervals: " + result.halfHourSlots.toLocaleString("en-GB") + " " + stats.intervalMinutes + "-minute intervals");
  }
  if (stats.duplicatesRemoved) console.log("Duplicates removed: " + stats.duplicatesRemoved);
  if (stats.skippedRows) console.log("Invalid rows skipped: " + stats.skippedRows);
  console.log("Period covered: " + stats.daysCovered.toFixed(1) + " days (" + stats.startDate + " to " + stats.endDate + ")");
  console.log((stats.power ? (stats.power.usedGrid ? "Grid import: " : "Home usage: ") : "Total usage: ") + kwh1(stats.totalKwh) + " kWh, " + daily.toFixed(1) + " kWh/day");
  console.log("Overnight share (23:30–07:30): " + overnightPct.toFixed(1) + "%");
  console.log("Peak share (16:00–19:00): " + pattern.peakSharePct.toFixed(1) + "%");
  if (stats.power) {
    const p = stats.power, t = p.totals, info = [];
    if (p.hasGridImport) info.push("Grid imported " + kwh2(t.gridImport) + " kWh");
    if (p.hasGridExport) info.push("Grid exported " + kwh2(t.gridExport) + " kWh");
    if (p.hasHome) info.push((p.homeIsTotal ? "Home total " : "Home ") + kwh2(t.home) + " kWh");
    if (p.hasHomeUsed && p.homeIsTotal) info.push("Home used (excluding charging) " + kwh2(t.homeUsed) + " kWh");
    if (p.hasHomeCharged) info.push("Home charged " + kwh2(t.homeCharged) + " kWh");
    if (p.hasSolar) info.push("Solar generated " + kwh2(t.solar) + " kWh");
    console.log("Totals for information: " + info.join(" · "));
    for (const w of p.warnings) console.log("WARNING: " + w);
  }
  console.log("Agile: " + (T.state.agile.loaded ? "historical prices loaded for region " + opts.region : "fallback rate (" + (T.state.agile.error || "not loaded") + ")"));
  console.log("Tariff comparison (period cost | annualised):");
  for (const t of comp.tariffs) console.log("  " + t.name + " [" + t.badge + "]: " + gbp(t.periodGbp) + " | " + gbp0(t.annualGbp) + "/yr");
})().catch((e) => { console.error(e); process.exit(1); });
