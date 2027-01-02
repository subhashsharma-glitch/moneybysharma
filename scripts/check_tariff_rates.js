#!/usr/bin/env node
"use strict";

/**
 * Tariff Rate Validator & Monthly Refresh Procedure
 * =================================================
 * Run: node scripts/check_tariff_rates.js [YYYY-MM-DD]
 *
 * All rates in data/tariff-rates.json are Direct Debit, electricity only,
 * across all 14 GB DNO regions (_A–_P), including applicable VAT
 * (0% on domestic electricity from 1 Oct 2026 to 30 Jun 2027).
 *
 * MONTHLY REFRESH SOURCES & HOW TO RE-CHECK EACH SUPPLIER
 * -------------------------------------------------------
 * 1. Ofgem Price Cap (Standard variable reference)
 *    - URL: https://www.ofgem.gov.uk/your-energy-supply/your-energy-bill/energy-price-cap-unit-rates-and-standing-charges
 *    - How: Check the quarterly regional Direct Debit electricity table (14 regions).
 *      Update default rateSet effectiveFrom/effectiveTo when a new cap period starts.
 *
 * 2. Octopus Energy (13 full-rate tariffs)
 *    - URL: https://api.octopus.energy/v1/products/
 *    - How: Query public product codes (VAR-22-11-01, E-1R / E-2R, GO-VAR, INTELLI-VAR,
 *      COSY-22-12-08, FLUX-IMPORT / FLUX-EXPORT, INTELLI-FLUX, AGILE-24-04-03, SILVER-*,
 *      and current 12M/18M Fixed product codes). Note: Outgoing Octopus is 12p/kWh flat.
 *
 * 3. E.ON Next (2 full-rate tariffs + 2 quote-only EV tariffs)
 *    - Variable prices page: https://www.eonnext.com/electricity-and-gas/tariff-prices
 *      - Single-rate PDF: Single_rate_prices_01_01_27.pdf (Direct Debit rows)
 *      - Economy 7 PDF: Economy_7___10_prices_01_01_27.pdf (Direct Debit rows)
 *    - Export / SEG: https://www.eonnext.com/electricity-and-gas/smart-export-guarantee
 *      (Next Export Exclusive v3 = 13p/kWh, Next Export Premium v3 = 17.5p, Next Flex Export = 6p)
 *    - EV (quote-only): https://www.eonnext.com/blog/next-drive-fixed-vs-next-drive-smart
 *      (Check if E.ON Next starts publishing a 14-region PDF for Next Drive Fixed/Smart.)
 *
 * 4. EDF Energy (3 full-rate tariffs + 1 quote-only EV tariff)
 *    - Variable prices PDF: https://www.edfenergy.com/sites/default/files/2026-12/DM1903-Standard-%28Variable%29-Deemed-and-Welcome-Jan-27-rates.pdf
 *      (Check https://www.edfenergy.com/gas-and-electricity/tariffs for the latest quarterly DM1903 PDF.)
 *    - Heat Pump Tracker: https://www.edfenergy.com/heating/electric/air-source-heat-pump/tariffs/heat-pump-tracker
 *      (Confirm the formula remains EDF SVT DD day rate & SC, with 10p/kWh off during 04:00-07:00 & 13:00-16:00.)
 *    - Export / SEG: https://www.edfenergy.com/energy-efficiency/smart-export-tariff
 *      (EDF Export Fixed 12m = 13p/kWh, Export Exclusive 12m V3 = 18p, Standard SEG = 5.6p import / 2.0p export-only.)
 *    - EV (quote-only): https://www.edfenergy.com/electric-cars/tariffs
 *
 * 5. Utility Warehouse (5 full-rate tariffs)
 *    - Tariff Information Labels hub: https://uw.co.uk/legal/terms-conditions/energy-tariff-information
 *    - How: Download the latest Direct Debit PDFs (page 1 = Direct Debit, regions 10-23):
 *      - Variable Value (Single Rate & Economy 7)
 *      - Variable EV Value (off-peak 00:00-05:00 GMT)
 *      - Latest Fixed Start TIL (e.g. Fixed Start 109+)
 *      - Latest Tracker Start TIL (e.g. Tracker Start 10+)
 *    - Export / SEG: https://uw.co.uk/legal/energy-information/smart-export-guarantee (Standard SEG = 2p/kWh).
 *
 * 6. OVO Energy (2 full-rate tariffs)
 *    - Standard Variable: https://www.ovoenergy.com/home-energy-plans/standard-variable-rate-tariffs
 *      and https://www.ovoenergy.com/price-cap (Simpler Energy tracks Ofgem Price Cap DD rates).
 *    - Charge Anytime add-on: https://www.ovoenergy.com/terms/charge-anytime/add-on-plan-details
 *      (PAYG smart EV charging rate = 13.33p/kWh at 0% VAT; model as Simpler Energy base + EV rate).
 *    - Export / SEG: https://www.ovoenergy.com/seg (SEG Beyond Exclusive = 12p/kWh; Standard SEG = 4p/kWh).
 *
 * 7. British Gas (2 full-rate Oct-Dec 2026 tariffs FLAGGED for Jan 2027 refresh + 1 quote-only EV tariff)
 *    - ACTION ON NEXT REFRESH: Check for the 1 January 2027 SVT PDF at:
 *      https://www.britishgas.co.uk/energy/price-cap.html
 *      (Previous PDF: https://www.britishgas.co.uk/aem6/content/dam/britishgas/documents/energy-tariffs/2026/October/Standard-Variable-Tariff-rates-effective-from-01-October-2026.pdf)
 *      Once Jan 2027 PDF is live, update bg-svt & bg-svt-e7 rates, set ratesEffectiveFrom: "2027-01-01",
 *      and remove stalePre2027: true & ratesEffectiveTo.
 *    - Export / SEG: https://www.britishgas.co.uk/energy/gas-and-electricity/smart-export-guarantee-tariff.html (3p/kWh).
 *    - EV (quote-only): https://www.britishgas.co.uk/energy/gas-and-electricity/ev-tariff.html
 *
 * 8. Quote-only suppliers (no public 14-region residential rate PDFs as of 31 Dec 2026)
 *    - ScottishPower EV Saver: https://www.scottishpower.co.uk/electric-vehicle/tou-tariff
 *      (SEG: https://www.scottishpower.co.uk/smart-export-guarantee)
 *    - So Energy So EV: https://www.so.energy/ev/ev-home-charging
 *      (SEG: https://www.so.energy/solar/smart-export-guarantee)
 *    - Outfox Energy: https://help.outfox.energy/hc/en-gb/articles/32090218018588-January-2027-Price-Change
 *    - How: Re-check each page quarterly; if any supplier publishes a 14-region PDF, add full rates.
 */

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
