#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const DATA_PATH = path.resolve(__dirname, "..", "data", "tariff-rates.json");
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function todayLondonIso() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const y = parts.find(p => p.type === "year").value;
  const m = parts.find(p => p.type === "month").value;
  const d = parts.find(p => p.type === "day").value;
  return y + "-" + m + "-" + d;
}

function addDays(iso, delta) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function pickRateSet(rateSets, dateIso) {
  const sorted = [...rateSets].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
  const exact = sorted.find(rs =>
    rs.effectiveFrom <= dateIso && (!rs.effectiveTo || dateIso <= rs.effectiveTo)
  );
  if (exact) return { rateSet: exact, mode: "active" };
  if (dateIso < sorted[0].effectiveFrom) return { rateSet: sorted[0], mode: "upcoming" };
  return { rateSet: sorted[sorted.length - 1], mode: "latest" };
}

function validate(data) {
  const errors = [];
  if (!data || typeof data !== "object") return ["Root must be an object"];
  if (!data.regions || Object.keys(data.regions).length !== 14) {
    errors.push("Expected 14 GB regions in data.regions");
  }
  const regionKeys = Object.keys(data.regions || {});
  if (!regionKeys.includes(data.defaultRegion)) {
    errors.push("defaultRegion '" + data.defaultRegion + "' not in data.regions");
  }

  if (!Array.isArray(data.rateSets) || data.rateSets.length === 0) {
    errors.push("rateSets must be a non-empty array");
  } else {
    const sorted = [...data.rateSets].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
    for (let i = 0; i < sorted.length; i++) {
      const rs = sorted[i];
      if (!rs.id || !rs.label) errors.push("rateSet[" + i + "] missing id or label");
      if (!ISO_DATE_RE.test(rs.effectiveFrom || "")) errors.push(rs.id + ": invalid effectiveFrom");
      if (rs.effectiveTo && !ISO_DATE_RE.test(rs.effectiveTo)) errors.push(rs.id + ": invalid effectiveTo");
      if (rs.effectiveTo && rs.effectiveTo < rs.effectiveFrom) errors.push(rs.id + ": effectiveTo < effectiveFrom");
      if (!ISO_DATE_RE.test(rs.checkedDate || "")) errors.push(rs.id + ": invalid checkedDate");

      // Check gaps / overlaps against next rateSet
      if (i < sorted.length - 1) {
        const next = sorted[i + 1];
        if (!rs.effectiveTo) {
          errors.push("Overlap: " + rs.id + " has no effectiveTo but " + next.id + " follows");
        } else {
          const expectedNext = addDays(rs.effectiveTo, 1);
          if (next.effectiveFrom < expectedNext) {
            errors.push("Overlap between " + rs.id + " (to " + rs.effectiveTo + ") and " + next.id + " (from " + next.effectiveFrom + ")");
          } else if (next.effectiveFrom > expectedNext) {
            errors.push("Gap between " + rs.id + " (to " + rs.effectiveTo + ") and " + next.id + " (from " + next.effectiveFrom + ")");
          }
        }
      }

      if (!Array.isArray(rs.tariffs) || rs.tariffs.length === 0) {
        errors.push(rs.id + ": tariffs must be non-empty");
        continue;
      }
      const seenIds = new Set();
      for (const t of rs.tariffs) {
        const pfx = rs.id + "/" + (t.id || "?");
        if (!t.id || seenIds.has(t.id)) errors.push(pfx + ": missing or duplicate tariff id");
        seenIds.add(t.id);
        if (!t.name || !t.supplier) errors.push(pfx + ": missing name or supplier");
        if (t.type !== "variable" && t.type !== "fixed") errors.push(pfx + ": type must be variable or fixed");
        if (!t.sourceUrl || !/^https?:\/\//.test(t.sourceUrl)) errors.push(pfx + ": missing/invalid sourceUrl");
        if (!t.sourceLabel) errors.push(pfx + ": missing sourceLabel");
        if (!ISO_DATE_RE.test(t.checkedDate || "")) errors.push(pfx + ": missing/invalid checkedDate");
        if (!t.regions || typeof t.regions !== "object") {
          errors.push(pfx + ": missing regions object");
          continue;
        }
        for (const rk of regionKeys) {
          const r = t.regions[rk];
          if (!r) { errors.push(pfx + ": missing region " + rk); continue; }
          for (const f of ["day", "cheap", "peak", "standing", "export"]) {
            const v = r[f];
            if (v === null) {
              if (!t.incompleteRates) errors.push(pfx + " " + rk + "." + f + " is null but incompleteRates is not true");
            } else if (typeof v !== "number" || !Number.isFinite(v) || v < 0) {
              errors.push(pfx + " " + rk + "." + f + " invalid number: " + v);
            }
          }
        }
      }
    }
  }

  if (!Array.isArray(data.changes2027)) {
    errors.push("changes2027 must be an array");
  } else {
    for (const c of data.changes2027) {
      const pfx = "changes2027/" + (c.id || "?");
      if (!c.title || !c.summary) errors.push(pfx + ": missing title or summary");
      if (!ISO_DATE_RE.test(c.effectiveDate || "")) errors.push(pfx + ": invalid effectiveDate");
      if (!ISO_DATE_RE.test(c.expiresAfter || "")) errors.push(pfx + ": invalid expiresAfter");
      if (!c.sourceUrl || !c.sourceLabel) errors.push(pfx + ": missing sourceUrl or sourceLabel");
      if (!ISO_DATE_RE.test(c.checkedDate || "")) errors.push(pfx + ": invalid checkedDate");
    }
  }

  return errors;
}

if (require.main === module) {
  const argDate = process.argv[2];
  const dateIso = argDate || todayLondonIso();
  if (!ISO_DATE_RE.test(dateIso)) {
    console.error("Usage: node scripts/check_tariff_rates.js [YYYY-MM-DD]");
    process.exit(2);
  }
  const data = JSON.parse(fs.readFileSync(DATA_PATH, "utf8"));
  const errors = validate(data);
  if (errors.length) {
    console.error("VALIDATION FAILED (" + errors.length + " errors):");
    for (const e of errors) console.error("  - " + e);
    process.exit(1);
  }
  console.log("OK: " + path.relative(process.cwd(), DATA_PATH) + " is valid (" + data.rateSets.length + " rateSet(s), " + Object.keys(data.regions).length + " regions, " + data.changes2027.length + " change items).");
  const { rateSet, mode } = pickRateSet(data.rateSets, dateIso);
  console.log("\nDate checked: " + dateIso + " -> rateSet '" + rateSet.id + "' (" + rateSet.label + ") [mode=" + mode + ", effective " + rateSet.effectiveFrom + " to " + (rateSet.effectiveTo || "open") + "]");
  const region = data.defaultRegion;
  console.log("Default region: " + region + " (" + data.regions[region] + ") — " + rateSet.tariffs.length + " tariffs:");
  for (const t of rateSet.tariffs) {
    const r = t.regions[region];
    const fmt = v => v === null ? "quote" : v.toFixed(2) + "p";
    console.log("  " + t.name.padEnd(38) + " | day " + fmt(r.day).padStart(7) + " | cheap " + fmt(r.cheap).padStart(7) + " | 4-7pm " + fmt(r.peak).padStart(7) + " | SC " + fmt(r.standing).padStart(7) + " | exp " + fmt(r.export).padStart(6));
  }
  const activeChanges = data.changes2027.filter(c => dateIso <= c.expiresAfter);
  console.log("\nActive 2027 change items on " + dateIso + ": " + activeChanges.length);
  for (const c of activeChanges) {
    console.log("  - " + c.title + " (expires after " + c.expiresAfter + ")");
  }
}

module.exports = { validate, pickRateSet, todayLondonIso };
