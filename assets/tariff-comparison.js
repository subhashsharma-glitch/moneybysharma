/* UK Electricity Tariff Comparison – 100% client-side, data-driven from data/tariff-rates.json */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.MBSTariffComparison = factory();
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", root.MBSTariffComparison.init);
      } else {
        root.MBSTariffComparison.init();
      }
    }
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var DAYS_PER_YEAR = 365;
  var DATA_URL = "../data/tariff-rates.json?v=20261231-3";

  function todayLondonIso(now) {
    var d = now instanceof Date ? now : new Date();
    var parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/London",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(d);
    var y = "", m = "", day = "";
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].type === "year") y = parts[i].value;
      else if (parts[i].type === "month") m = parts[i].value;
      else if (parts[i].type === "day") day = parts[i].value;
    }
    return y + "-" + m + "-" + day;
  }

  function pickRateSet(rateSets, dateIso) {
    var sorted = rateSets.slice().sort(function (a, b) {
      return a.effectiveFrom.localeCompare(b.effectiveFrom);
    });
    for (var i = 0; i < sorted.length; i++) {
      var rs = sorted[i];
      if (rs.effectiveFrom <= dateIso && (!rs.effectiveTo || dateIso <= rs.effectiveTo)) {
        return { rateSet: rs, mode: "active" };
      }
    }
    if (dateIso < sorted[0].effectiveFrom) {
      return { rateSet: sorted[0], mode: "upcoming" };
    }
    return { rateSet: sorted[sorted.length - 1], mode: "latest" };
  }

  function activeChanges(changes, dateIso) {
    if (!Array.isArray(changes)) return [];
    return changes.filter(function (c) {
      return !c.expiresAfter || dateIso <= c.expiresAfter;
    });
  }

  function presetForEquipment(eq) {
    var importKwh = 2700;
    var exportKwh = 0;
    var cheapPct = 15;
    var peakPct = 20;

    if (eq.ev) {
      importKwh += 2000;
      cheapPct = 45;
      peakPct = 12;
    }
    if (eq.heatpump) {
      importKwh += 3000;
      cheapPct = eq.ev ? 45 : 35;
      peakPct = 18;
    }
    if (eq.solar) {
      importKwh = Math.max(1200, importKwh - 900);
      exportKwh = 1800;
    }
    if (eq.battery) {
      if (eq.solar && eq.ev) {
        importKwh = 2500;
        exportKwh = 2000;
        cheapPct = 80;
        peakPct = 5;
      } else if (eq.solar) {
        importKwh = Math.max(1000, importKwh - 600);
        exportKwh = 1500;
        cheapPct = 75;
        peakPct = 5;
      } else {
        cheapPct = 75;
        peakPct = 5;
      }
    }
    if (cheapPct + peakPct > 100) {
      peakPct = Math.max(0, 100 - cheapPct);
    }
    return {
      importKwh: importKwh,
      exportKwh: exportKwh,
      cheapPct: cheapPct,
      peakPct: peakPct
    };
  }

  function tariffMatchesFilter(tariff, equipment, typeFilter, supplierFilter) {
    // Strings select "all", "fixed" or "variable"; booleans keep the earlier variable-only call working.
    if (typeFilter === true) typeFilter = "variable";
    if ((typeFilter === "variable" || typeFilter === "fixed") && tariff.type !== typeFilter) return false;
    if (supplierFilter && supplierFilter !== "all" && tariff.supplier !== supplierFilter) return false;
    var req = tariff.requires || [];
    for (var i = 0; i < req.length; i++) {
      if (!equipment[req[i]]) return false;
    }
    return true;
  }

  function computeAnnualCost(rates, usage) {
    if (
      rates.day === null || rates.day === undefined || isNaN(rates.day) ||
      rates.cheap === null || rates.cheap === undefined || isNaN(rates.cheap) ||
      rates.peak === null || rates.peak === undefined || isNaN(rates.peak) ||
      rates.standing === null || rates.standing === undefined || isNaN(rates.standing)
    ) {
      return null;
    }
    var importKwh = Math.max(0, Number(usage.importKwh) || 0);
    var exportKwh = Math.max(0, Number(usage.exportKwh) || 0);
    var cheapShare = Math.min(1, Math.max(0, (Number(usage.cheapPct) || 0) / 100));
    var peakShare = Math.min(1 - cheapShare, Math.max(0, (Number(usage.peakPct) || 0) / 100));
    var dayShare = Math.max(0, 1 - cheapShare - peakShare);

    var blendedImportP = dayShare * rates.day + cheapShare * rates.cheap + peakShare * rates.peak;
    var importCostGbp = (importKwh * blendedImportP) / 100;
    var standingCostGbp = (DAYS_PER_YEAR * rates.standing) / 100;
    var exportMissing = rates.export === null || rates.export === undefined || !isFinite(rates.export);
    if (exportKwh > 0 && exportMissing) return null;
    var exportRate = exportMissing ? 0 : Number(rates.export);
    var exportEarnGbp = (exportKwh * exportRate) / 100;
    var netGbp = importCostGbp + standingCostGbp - exportEarnGbp;
    if (!isFinite(netGbp)) return null;

    return {
      importCostGbp: importCostGbp,
      standingCostGbp: standingCostGbp,
      exportEarnGbp: exportEarnGbp,
      netGbp: netGbp
    };
  }

  function isPausedTariff(tariff) {
    return /paused for new sign-ups/i.test(tariff.eligibility || "");
  }

  function cheapestBySupplier(rows) {
    var bySup = {};
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (r.netGbp === null || r.paused) continue;
      if (r.tariff.isPriceCapReference || r.tariff.id === "ofgem-svt") continue;
      if (r.tariff.stalePre2027 && !r.hasOverride) continue;
      var sup = r.tariff.supplier;
      if (!bySup[sup] || r.netGbp < bySup[sup].netGbp) {
        bySup[sup] = r;
      }
    }
    var list = Object.keys(bySup).map(function (k) { return bySup[k]; });
    list.sort(function (a, b) { return a.netGbp - b.netGbp; });
    return list;
  }

  function compareTariffs(tariffs, region, overrides, usage, currentRates, equipment, variableOnly, supplierFilter) {
    var currentCost = computeAnnualCost(currentRates, usage);
    var rows = [];
    for (var i = 0; i < tariffs.length; i++) {
      var t = tariffs[i];
      if (!tariffMatchesFilter(t, equipment, variableOnly, supplierFilter)) continue;
      var base = t.regions[region];
      var ov = (overrides && overrides[t.id]) || {};
      var hasOverride = Object.keys(ov).length > 0;
      var eff = {
        day: ov.day !== undefined ? ov.day : base.day,
        cheap: ov.cheap !== undefined ? ov.cheap : base.cheap,
        peak: ov.peak !== undefined ? ov.peak : base.peak,
        standing: ov.standing !== undefined ? ov.standing : base.standing,
        export: ov.export !== undefined ? ov.export : base.export
      };
      var cost = computeAnnualCost(eff, usage);
      rows.push({
        tariff: t,
        rates: eff,
        cost: cost,
        netGbp: cost ? cost.netGbp : null,
        paused: isPausedTariff(t),
        stalePre2027: Boolean(t.stalePre2027 && !hasOverride),
        hasOverride: hasOverride,
        exportPeakNote: base.exportPeakNote || null
      });
    }

    var complete = rows.filter(function (r) { return r.netGbp !== null; });
    complete.sort(function (a, b) { return a.netGbp - b.netGbp; });
    var currentComplete = complete.filter(function (r) { return !r.stalePre2027; });
    var openComplete = currentComplete.filter(function (r) { return !r.paused; });
    var cheapestOpen = openComplete.length ? openComplete[0] : (currentComplete[0] || null);
    var cheapestAny = currentComplete.length ? currentComplete[0] : null;

    var savingGbp = (cheapestOpen && currentCost) ? (currentCost.netGbp - cheapestOpen.netGbp) : null;
    return {
      rows: rows,
      currentCost: currentCost,
      cheapest: cheapestOpen,
      cheapestAny: cheapestAny,
      bySupplier: cheapestBySupplier(rows),
      savingGbp: savingGbp
    };
  }

  function fmtGbp(v) {
    if (v === null || v === undefined || isNaN(v)) return "Enter quote";
    var sign = v < 0 ? "−£" : "£";
    return sign + Math.abs(v).toLocaleString("en-GB", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  }

  function fmtGbp2(v) {
    if (v === null || v === undefined || isNaN(v)) return "—";
    var sign = v < 0 ? "−£" : "£";
    return sign + Math.abs(v).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function resultSummary(result) {
    if (!result.cheapest) {
      if (!result.rows.length) {
        return {
          headline: "No tariffs match the filters you've chosen",
          sub: "Try showing all tariffs, or change the equipment you've ticked. Resetting the filters will keep your usage figures.",
          empty: true
        };
      }
      return {
        headline: "We can't work out a yearly cost for these tariffs yet",
        sub: "The tariffs shown need your supplier's quote. Fill in the missing rates in the table below, or reset the filters to see tariffs with published rates.",
        empty: true
      };
    }
    var sav = result.savingGbp;
    var headline;
    var prefix = "Cheapest for the figures you entered: ";
    if (sav !== null && sav > 0.5) {
      headline = prefix + result.cheapest.tariff.name +
        ", estimated saving " + fmtGbp(sav) + " a year compared with your current tariff";
    } else if (sav !== null && sav <= 0.5) {
      headline = prefix + result.cheapest.tariff.name +
        " (" + fmtGbp(result.cheapest.netGbp) + "/yr — similar to or no cheaper than your current tariff)";
    } else {
      headline = prefix + result.cheapest.tariff.name +
        " (" + fmtGbp(result.cheapest.netGbp) + "/yr)";
    }
    var name = result.cheapest.tariff.name;
    var estimatedName = /\s*\(estimate\)\s*$/i.test(name);
    var displayName = estimatedName ? name.replace(/\s*\(estimate\)\s*$/i, "") : name;
    return {
      headline: headline, sub: "", empty: false,
      prefix: prefix, name: displayName, estimated: estimatedName,
      suffix: headline.slice((prefix + name).length)
    };
  }

  function winnerNameHtml(name) {
    var estimated = /\s*\(estimate\)\s*$/i.test(name);
    var base = estimated ? name.replace(/\s*\(estimate\)\s*$/i, "") : name;
    return '<span class="tc-winner-pill">' + escapeHtml(base) + '</span>' +
      (estimated ? ' <span class="tc-winner-estimate">(estimate)</span>' : "");
  }

  function fmtDateUk(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || "";
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var parts = iso.split("-");
    return parseInt(parts[2], 10) + " " + months[parseInt(parts[1], 10) - 1] + " " + parts[0];
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function init() {
    var rootEl = document.getElementById("tc-app");
    if (!rootEl) return;

    var params = new URLSearchParams(window.location.search);
    var dateParam = params.get("date");
    var todayIso = (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) ? dateParam : todayLondonIso();

    var state = {
      data: null,
      rateSet: null,
      rateMode: "active",
      todayIso: todayIso,
      region: "_M",
      equipment: { ev: false, solar: false, battery: false, heatpump: false },
      typeFilter: "all",
      supplierFilter: "all",
      usage: { importKwh: 2700, exportKwh: 0, cheapPct: 15, peakPct: 20 },
      userEditedUsage: false,
      currentTariffId: "ofgem-svt",
      currentRates: { day: 32.11, cheap: 32.11, peak: 32.11, standing: 61.59, export: 4.1 },
      overrides: {},
      sortKey: "net",
      sortDir: "asc"
    };

    var els = {
      banner: document.getElementById("tc-result-banner"),
      bannerSub: document.getElementById("tc-result-sub"),
      bannerTou: document.getElementById("tc-result-tou"),
      supplierStrip: document.getElementById("tc-supplier-strip"),
      supplierStripList: document.getElementById("tc-supplier-strip-list"),
      rateMeta: document.getElementById("tc-rate-meta"),
      region: document.getElementById("tc-region"),
      eqEv: document.getElementById("tc-eq-ev"),
      eqSolar: document.getElementById("tc-eq-solar"),
      eqBattery: document.getElementById("tc-eq-battery"),
      eqHp: document.getElementById("tc-eq-hp"),
      fluxHint: document.getElementById("tc-flux-hint"),
      filterAll: document.getElementById("tc-filter-all"),
      filterFixed: document.getElementById("tc-filter-fixed"),
      filterVar: document.getElementById("tc-filter-var"),
      supplierFilter: document.getElementById("tc-supplier-filter"),
      resetFilters: document.getElementById("tc-reset-filters"),
      tableWrap: document.querySelector(".tc-tbl-wrap"),
      tableEmpty: document.getElementById("tc-table-empty"),
      importKwh: document.getElementById("tc-import"),
      exportKwh: document.getElementById("tc-export"),
      cheapPct: document.getElementById("tc-cheap-pct"),
      cheapVal: document.getElementById("tc-cheap-val"),
      peakPct: document.getElementById("tc-peak-pct"),
      peakVal: document.getElementById("tc-peak-val"),
      dayVal: document.getElementById("tc-day-val"),
      presetNote: document.getElementById("tc-preset-note"),
      applyPreset: document.getElementById("tc-apply-preset"),
      curSelect: document.getElementById("tc-cur-select"),
      curDay: document.getElementById("tc-cur-day"),
      curCheap: document.getElementById("tc-cur-cheap"),
      curPeak: document.getElementById("tc-cur-peak"),
      curSc: document.getElementById("tc-cur-sc"),
      curExp: document.getElementById("tc-cur-exp"),
      curSummary: document.getElementById("tc-cur-summary"),
      tbody: document.getElementById("tc-tbody"),
      resetOverrides: document.getElementById("tc-reset-rates"),
      sourcesList: document.getElementById("tc-sources-list"),
      changesList: document.getElementById("tc-changes-list"),
      changesBox: document.getElementById("tc-changes-box"),
      tableHeaders: document.querySelectorAll("#tc-table thead th[data-sort]")
    };

    function syncCurrentFromPicklist() {
      if (!state.rateSet) return;
      var t = state.rateSet.tariffs.find(function (x) { return x.id === state.currentTariffId; });
      if (!t) t = state.rateSet.tariffs[0];
      var r = t.regions[state.region];
      state.currentRates = {
        day: r.day !== null ? r.day : 32.11,
        cheap: r.cheap !== null ? r.cheap : 9.9,
        peak: r.peak !== null ? r.peak : (r.day !== null ? r.day : 32.11),
        standing: r.standing !== null ? r.standing : 61.59,
        export: r.export !== null ? r.export : 0
      };
      els.curDay.value = state.currentRates.day;
      els.curCheap.value = state.currentRates.cheap;
      els.curPeak.value = state.currentRates.peak;
      els.curSc.value = state.currentRates.standing;
      els.curExp.value = state.currentRates.export;
    }

    function syncUsageInputs() {
      els.importKwh.value = state.usage.importKwh;
      els.exportKwh.value = state.usage.exportKwh;
      els.cheapPct.value = state.usage.cheapPct;
      els.peakPct.value = state.usage.peakPct;
      updateShareLabels();
    }

    function updateShareLabels() {
      var c = state.usage.cheapPct;
      var p = state.usage.peakPct;
      var d = Math.max(0, 100 - c - p);
      els.cheapVal.textContent = c + "%";
      els.peakVal.textContent = p + "%";
      els.dayVal.textContent = d + "%";
    }

    function renderChanges() {
      var items = activeChanges(state.data.changes2027, state.todayIso);
      if (!items.length) {
        els.changesBox.hidden = true;
        return;
      }
      els.changesBox.hidden = false;
      els.changesList.innerHTML = items.map(function (c) {
        var isExt = /^https?:\/\//.test(c.sourceUrl);
        var linkAttrs = isExt ? ' target="_blank" rel="noopener noreferrer"' : "";
        var srNote = isExt ? '<span class="sr sr-nt"> (opens in new tab)</span>' : "";
        return '<li><strong>' + escapeHtml(c.title) + '</strong> — ' + escapeHtml(c.summary) +
          ' <a href="' + escapeHtml(c.sourceUrl) + '"' + linkAttrs + '>' + escapeHtml(c.sourceLabel) + srNote + '</a>' +
          ' <span class="tc-muted">(checked ' + fmtDateUk(c.checkedDate) + ')</span></li>';
      }).join("");
    }

    function renderSources() {
      els.sourcesList.innerHTML = state.rateSet.tariffs.map(function (t) {
        return '<li><strong>' + escapeHtml(t.name) + '</strong> (' + escapeHtml(t.supplier) + '): ' +
          '<a href="' + escapeHtml(t.sourceUrl) + '" target="_blank" rel="noopener noreferrer">' +
          escapeHtml(t.sourceLabel) + '<span class="sr sr-nt"> (opens in new tab)</span></a>' +
          (t.eligibilitySourceUrl ? '; <a href="' + escapeHtml(t.eligibilitySourceUrl) + '" target="_blank" rel="noopener noreferrer">Eligibility<span class="sr sr-nt"> (opens in new tab)</span></a>' : "") +
          (t.exportSourceUrl ? '; <a href="' + escapeHtml(t.exportSourceUrl) + '" target="_blank" rel="noopener noreferrer">Export rate<span class="sr sr-nt"> (opens in new tab)</span></a>' : "") +
          ' — checked ' + fmtDateUk(t.checkedDate) +
          (t.estimated ? ' <em>(estimate: ' + escapeHtml(t.estimateNote || "historical average") + ')</em>' : "") +
          '</li>';
      }).join("");
    }

    function sortRows(rows) {
      var key = state.sortKey;
      var dir = state.sortDir === "desc" ? -1 : 1;
      return rows.slice().sort(function (a, b) {
        var av, bv;
        if (key === "name") {
          return a.tariff.name.localeCompare(b.tariff.name) * dir;
        }
        if (key === "exit") {
          av = a.tariff.exitFeeGbp;
          bv = b.tariff.exitFeeGbp;
        } else if (key === "net") {
          av = a.netGbp;
          bv = b.netGbp;
        } else {
          av = a.rates[key];
          bv = b.rates[key];
        }
        if (av === null || av === undefined) return 1;
        if (bv === null || bv === undefined) return -1;
        return (av - bv) * dir;
      });
    }

    function updateSortHeaders() {
      for (var i = 0; i < els.tableHeaders.length; i++) {
        var th = els.tableHeaders[i];
        var k = th.getAttribute("data-sort");
        if (k === state.sortKey) {
          th.setAttribute("aria-sort", state.sortDir === "asc" ? "ascending" : "descending");
        } else {
          th.setAttribute("aria-sort", "none");
        }
      }
    }

    function renderSummary(result) {
      var summary = resultSummary(result);
      els.banner.textContent = "";
      if (summary.empty) {
        els.banner.textContent = summary.headline;
      } else {
        els.banner.insertAdjacentHTML("beforeend",
          escapeHtml(summary.prefix) + winnerNameHtml(result.cheapest.tariff.name) + escapeHtml(summary.suffix));
      }
      els.resetFilters.hidden = !summary.empty;
      els.tableWrap.hidden = result.rows.length === 0;
      els.tableEmpty.hidden = result.rows.length !== 0;
      if (summary.empty) {
        els.bannerSub.textContent = summary.sub;
        if (els.bannerTou) els.bannerTou.hidden = true;
        if (els.supplierStrip) els.supplierStrip.hidden = true;
        return;
      }
      var subParts = [
        "Estimated net cost " + fmtGbp(result.cheapest.netGbp) + "/yr in " + state.data.regions[state.region] +
        " (" + state.usage.importKwh.toLocaleString("en-GB") + " kWh import" +
        (state.usage.exportKwh > 0 ? ", " + state.usage.exportKwh.toLocaleString("en-GB") + " kWh export" : "") + ")."
      ];
      if (result.cheapestAny && result.cheapestAny.paused && result.cheapestAny.netGbp < result.cheapest.netGbp) {
        subParts.push(result.cheapestAny.tariff.name + " models lower at " + fmtGbp(result.cheapestAny.netGbp) + "/yr, but is currently paused for new sign-ups.");
      }
      els.bannerSub.textContent = subParts.join(" ");
      if (els.bannerTou) {
        var winT = result.cheapest.tariff;
        var winR = result.cheapest.rates;
        var isTouOrEv = (winR.cheap !== null && winR.day !== null && winR.cheap < winR.day) ||
          ((winT.requires || []).indexOf("ev") !== -1);
        els.bannerTou.hidden = !isTouOrEv;
      }
      renderSupplierStrip(result);
    }

    function renderSupplierStrip(result) {
      if (!els.supplierStrip || !els.supplierStripList) return;
      var list = result.bySupplier || [];
      if (!list.length) {
        els.supplierStrip.hidden = true;
        els.supplierStripList.innerHTML = "";
        return;
      }
      els.supplierStrip.hidden = false;
      els.supplierStripList.innerHTML = list.map(function (r, idx) {
        return '<li class="tc-sup-item">' +
          '<span class="tc-sup-rank">' + (idx + 1) + '.</span>' +
          '<span class="tc-sup-info"><strong>' + escapeHtml(r.tariff.supplier) + '</strong> — ' +
            escapeHtml(r.tariff.name) + '</span>' +
          '<span class="tc-sup-cost">' + fmtGbp(r.netGbp) + '/yr</span>' +
        '</li>';
      }).join("");
    }

    function render() {
      if (!state.rateSet) return;

      // Solar/battery partial hint
      var onlyOneSB = (state.equipment.solar && !state.equipment.battery) || (!state.equipment.solar && state.equipment.battery);
      els.fluxHint.hidden = !onlyOneSB;

      var result = compareTariffs(
        state.rateSet.tariffs,
        state.region,
        state.overrides,
        state.usage,
        state.currentRates,
        state.equipment,
        state.typeFilter,
        state.supplierFilter
      );

      // Update current tariff summary
      if (result.currentCost) {
        els.curSummary.textContent = "Estimated current net cost: " + fmtGbp(result.currentCost.netGbp) +
          "/yr (import " + fmtGbp(result.currentCost.importCostGbp) +
          " + standing " + fmtGbp(result.currentCost.standingCostGbp) +
          (result.currentCost.exportEarnGbp > 0 ? " − export " + fmtGbp(result.currentCost.exportEarnGbp) : "") + ")";
      } else {
        els.curSummary.textContent = "Enter all current tariff rates to calculate your estimated saving.";
      }

      renderSummary(result);

      // Toggle reset button
      els.resetOverrides.hidden = Object.keys(state.overrides).length === 0;

      // Render table rows
      var sorted = sortRows(result.rows);
      updateSortHeaders();

      var cheapestId = result.cheapest ? result.cheapest.tariff.id : null;
      els.tbody.innerHTML = sorted.map(function (row) {
        var t = row.tariff;
        var r = row.rates;
        var isCheapestOpen = t.id === cheapestId;
        var badges = [];
        if (isCheapestOpen) badges.push('<span class="tc-badge tc-badge-win">Cheapest open</span>');
        if (t.type === "fixed") badges.push('<span class="tc-badge">Fixed</span>');
        if (t.estimated) badges.push('<span class="tc-badge tc-badge-est">Estimate</span>');
        if (row.paused) badges.push('<span class="tc-badge tc-badge-warn">Paused to new sign-ups</span>');
        if (row.stalePre2027) badges.push('<span class="tc-badge tc-badge-warn">Oct–Dec 2026 rates (Jan 2027 PDF pending)</span>');
        if (t.incompleteRates && row.netGbp === null) badges.push('<span class="tc-badge tc-badge-warn">Enter your quote</span>');

        var exitTxt = t.exitFeeGbp === null ? "Quote" : (t.exitFeeGbp === 0 ? "£0" : "£" + t.exitFeeGbp);
        var expNote = row.exportPeakNote ? " Peak 4–7pm export: " + row.exportPeakNote.toFixed(2) + "p/kWh." : "";

        function cellInput(field, val, label) {
          var vStr = (val === null || val === undefined || isNaN(val)) ? "" : String(val);
          var ph = (val === null || val === undefined) ? ' placeholder="Quote"' : "";
          return '<td><input class="tc-cell-in" type="number" step="0.01" min="0" max="200" ' +
            'data-id="' + escapeHtml(t.id) + '" data-field="' + field + '" ' +
            'aria-label="' + escapeHtml(t.name + " " + label) + '" value="' + escapeHtml(vStr) + '"' + ph + '></td>';
        }

        var netHtml = row.netGbp !== null
          ? '<strong>' + fmtGbp(row.netGbp) + '</strong><span class="tc-net-sub">' +
            fmtGbp2(row.cost.importCostGbp + row.cost.standingCostGbp) +
            (row.cost.exportEarnGbp > 0 ? ' − ' + fmtGbp2(row.cost.exportEarnGbp) : '') + '</span>'
          : '<span class="tc-muted">Enter quote</span>';

        return '<tr class="' + (isCheapestOpen ? 'tc-row-win' : '') + '">' +
          '<td class="tc-name-cell">' +
            '<div class="tc-tname" data-name="' + escapeHtml(t.name) + '">' + (isCheapestOpen ? winnerNameHtml(t.name) : escapeHtml(t.name)) + '</div>' +
            '<div class="tc-badges">' + badges.join(" ") + '</div>' +
            '<div class="tc-elig">' + escapeHtml(t.eligibility + expNote) + ' ' +
              '<a href="' + escapeHtml(t.sourceUrl) + '" target="_blank" rel="noopener noreferrer">Source<span class="sr sr-nt"> (opens in new tab)</span></a>' +
            '</div>' +
          '</td>' +
          cellInput("day", r.day, "day rate p/kWh") +
          cellInput("cheap", r.cheap, "cheap rate p/kWh") +
          cellInput("peak", r.peak, "4-7pm rate p/kWh") +
          cellInput("standing", r.standing, "standing charge p/day") +
          cellInput("export", r.export, "export rate p/kWh") +
          '<td>' + exitTxt + '</td>' +
          '<td class="tc-net-cell">' + netHtml + '</td>' +
        '</tr>';
      }).join("");
    }

    function onEquipmentChange() {
      state.equipment = {
        ev: els.eqEv.checked,
        solar: els.eqSolar.checked,
        battery: els.eqBattery.checked,
        heatpump: els.eqHp.checked
      };
      if (!state.userEditedUsage) {
        state.usage = presetForEquipment(state.equipment);
        syncUsageInputs();
        els.presetNote.textContent = "Preset estimate applied for your selected equipment — replace with your own kWh figures.";
      }
      render();
    }

    // Event bindings
    [els.eqEv, els.eqSolar, els.eqBattery, els.eqHp].forEach(function (cb) {
      cb.addEventListener("change", onEquipmentChange);
    });

    els.applyPreset.addEventListener("click", function () {
      state.userEditedUsage = false;
      state.usage = presetForEquipment(state.equipment);
      syncUsageInputs();
      els.presetNote.textContent = "Preset estimate applied — replace with your own kWh figures.";
      render();
    });

    els.region.addEventListener("change", function () {
      state.region = els.region.value;
      state.overrides = {};
      syncCurrentFromPicklist();
      render();
    });

    [els.filterAll, els.filterFixed, els.filterVar].forEach(function (radio) {
      radio.addEventListener("change", function () {
        if (!radio.checked) return;
        state.typeFilter = radio.value;
        render();
      });
    });

    if (els.supplierFilter) {
      els.supplierFilter.addEventListener("change", function () {
        state.supplierFilter = els.supplierFilter.value;
        render();
      });
    }

    els.resetFilters.addEventListener("click", function () {
      state.typeFilter = "all";
      state.supplierFilter = "all";
      els.filterAll.checked = true;
      els.filterFixed.checked = false;
      els.filterVar.checked = false;
      if (els.supplierFilter) els.supplierFilter.value = "all";
      // If edited rates leave nothing to compare, restore the published rates too.
      var result = compareTariffs(state.rateSet.tariffs, state.region, state.overrides,
        state.usage, state.currentRates, state.equipment, "all", "all");
      if (!result.cheapest && Object.keys(state.overrides).length) state.overrides = {};
      result = compareTariffs(state.rateSet.tariffs, state.region, state.overrides,
        state.usage, state.currentRates, state.equipment, "all", "all");
      if (!result.cheapest) {
        state.equipment = { ev: false, solar: false, battery: false, heatpump: false };
        [els.eqEv, els.eqSolar, els.eqBattery, els.eqHp].forEach(function (cb) { cb.checked = false; });
      }
      render();
    });

    els.importKwh.addEventListener("input", function () {
      state.userEditedUsage = true;
      state.usage.importKwh = Math.max(0, parseFloat(els.importKwh.value) || 0);
      render();
    });
    els.exportKwh.addEventListener("input", function () {
      state.userEditedUsage = true;
      state.usage.exportKwh = Math.max(0, parseFloat(els.exportKwh.value) || 0);
      render();
    });

    els.cheapPct.addEventListener("input", function () {
      state.userEditedUsage = true;
      var c = Math.min(100, Math.max(0, parseInt(els.cheapPct.value, 10) || 0));
      state.usage.cheapPct = c;
      if (state.usage.cheapPct + state.usage.peakPct > 100) {
        state.usage.peakPct = 100 - c;
        els.peakPct.value = state.usage.peakPct;
      }
      updateShareLabels();
      render();
    });

    els.peakPct.addEventListener("input", function () {
      state.userEditedUsage = true;
      var p = Math.min(100, Math.max(0, parseInt(els.peakPct.value, 10) || 0));
      state.usage.peakPct = p;
      if (state.usage.cheapPct + state.usage.peakPct > 100) {
        state.usage.cheapPct = 100 - p;
        els.cheapPct.value = state.usage.cheapPct;
      }
      updateShareLabels();
      render();
    });

    var shareBtns = document.querySelectorAll("[data-share-preset]");
    for (var s = 0; s < shareBtns.length; s++) {
      shareBtns[s].addEventListener("click", function (e) {
        var btn = e.currentTarget;
        state.userEditedUsage = true;
        state.usage.cheapPct = parseInt(btn.getAttribute("data-cheap"), 10);
        state.usage.peakPct = parseInt(btn.getAttribute("data-peak"), 10);
        syncUsageInputs();
        render();
      });
    }

    els.curSelect.addEventListener("change", function () {
      state.currentTariffId = els.curSelect.value;
      syncCurrentFromPicklist();
      render();
    });

    [
      [els.curDay, "day"],
      [els.curCheap, "cheap"],
      [els.curPeak, "peak"],
      [els.curSc, "standing"],
      [els.curExp, "export"]
    ].forEach(function (pair) {
      pair[0].addEventListener("input", function () {
        var v = parseFloat(pair[0].value);
        state.currentRates[pair[1]] = isNaN(v) ? null : v;
        render();
      });
    });

    // Inline table rate editing (event delegation)
    els.tbody.addEventListener("input", function (e) {
      var inp = e.target;
      if (!inp || !inp.classList || !inp.classList.contains("tc-cell-in")) return;
      var id = inp.getAttribute("data-id");
      var field = inp.getAttribute("data-field");
      var raw = inp.value.trim();
      var val = raw === "" ? null : parseFloat(raw);
      if (!state.overrides[id]) state.overrides[id] = {};
      state.overrides[id][field] = (val === null || isNaN(val)) ? null : val;
      // Recalculate net cost cell + banner without replacing focus!
      var result = compareTariffs(
        state.rateSet.tariffs, state.region, state.overrides, state.usage,
        state.currentRates, state.equipment, state.typeFilter, state.supplierFilter
      );
      var rowObj = result.rows.find(function (r) { return r.tariff.id === id; });
      var tr = inp.closest("tr");
      if (tr && rowObj) {
        var netTd = tr.querySelector(".tc-net-cell");
        if (netTd) {
          netTd.innerHTML = rowObj.netGbp !== null
            ? '<strong>' + fmtGbp(rowObj.netGbp) + '</strong><span class="tc-net-sub">' +
              fmtGbp2(rowObj.cost.importCostGbp + rowObj.cost.standingCostGbp) +
              (rowObj.cost.exportEarnGbp > 0 ? ' − ' + fmtGbp2(rowObj.cost.exportEarnGbp) : '') + '</span>'
            : '<span class="tc-muted">Enter quote</span>';
        }
      }
      renderSummary(result);
      var cheapestId = result.cheapest ? result.cheapest.tariff.id : null;
      var tableRows = els.tbody.querySelectorAll("tr");
      for (var i = 0; i < tableRows.length; i++) {
        var rowEl = tableRows[i];
        var firstInput = rowEl.querySelector(".tc-cell-in");
        if (!firstInput) continue;
        var isCheapest = firstInput.getAttribute("data-id") === cheapestId;
        rowEl.classList.toggle("tc-row-win", isCheapest);
        var nameEl = rowEl.querySelector(".tc-tname");
        if (nameEl) {
          var fullName = nameEl.getAttribute("data-name");
          nameEl.innerHTML = isCheapest ? winnerNameHtml(fullName) : escapeHtml(fullName);
        }
        var winBadge = rowEl.querySelector(".tc-badge-win");
        if (isCheapest && !winBadge) {
          rowEl.querySelector(".tc-badges").insertAdjacentHTML("afterbegin", '<span class="tc-badge tc-badge-win">Cheapest open</span> ');
        } else if (!isCheapest && winBadge) {
          winBadge.remove();
        }
      }
      els.resetOverrides.hidden = Object.keys(state.overrides).length === 0;
    });

    els.resetOverrides.addEventListener("click", function () {
      state.overrides = {};
      render();
    });

    for (var h = 0; h < els.tableHeaders.length; h++) {
      els.tableHeaders[h].addEventListener("click", function (e) {
        var key = e.currentTarget.getAttribute("data-sort");
        if (state.sortKey === key) {
          state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
        } else {
          state.sortKey = key;
          state.sortDir = "asc";
        }
        render();
      });
    }

    // Fetch data/tariff-rates.json
    fetch(DATA_URL)
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        state.data = data;
        var picked = pickRateSet(data.rateSets, state.todayIso);
        state.rateSet = picked.rateSet;
        state.rateMode = picked.mode;
        state.region = data.defaultRegion || "_M";

        // Populate regions
        els.region.innerHTML = Object.keys(data.regions).map(function (k) {
          var sel = k === state.region ? " selected" : "";
          return '<option value="' + k + '"' + sel + '>' + escapeHtml(data.regions[k]) + ' (' + k.slice(1) + ')</option>';
        }).join("");

        // Populate supplier filter dropdown
        if (els.supplierFilter) {
          var seenSup = {};
          var sups = [];
          state.rateSet.tariffs.forEach(function (t) {
            if (!seenSup[t.supplier]) {
              seenSup[t.supplier] = true;
              sups.push(t.supplier);
            }
          });
          sups.sort(function (a, b) {
            if (a === "Ofgem price cap") return 1;
            if (b === "Ofgem price cap") return -1;
            return a.localeCompare(b);
          });
          els.supplierFilter.innerHTML = '<option value="all">All suppliers</option>' +
            sups.map(function (s) {
              var lbl = s === "Ofgem price cap" ? "Ofgem price cap (reference)" : s;
              return '<option value="' + escapeHtml(s) + '">' + escapeHtml(lbl) + '</option>';
            }).join("");
        }

        // Populate current tariff pick-list (only tariffs with complete published rates; default is generic price cap)
        els.curSelect.innerHTML = state.rateSet.tariffs
          .filter(function (t) { return !t.incompleteRates && !t.stalePre2027; })
          .map(function (t) {
            var lbl = (t.isPriceCapReference || t.id === "ofgem-svt") ? t.name : (t.name + " — " + t.supplier);
            return '<option value="' + escapeHtml(t.id) + '">' + escapeHtml(lbl) + '</option>';
          }).join("");
        els.curSelect.value = "ofgem-svt";

        var modeNote = state.rateMode === "upcoming"
          ? "Showing " + state.rateSet.label + " rates (effective from " + fmtDateUk(state.rateSet.effectiveFrom) + "). "
          : "Active rate set: " + state.rateSet.label + ". ";
        els.rateMeta.textContent = modeNote + "Rates checked " + fmtDateUk(state.rateSet.checkedDate) +
          " (Direct Debit, electricity only, 0% VAT until 30 June 2027). Rates from 1 Jan 2027 may change with the new price cap.";

        syncCurrentFromPicklist();
        syncUsageInputs();
        renderChanges();
        renderSources();
        render();
      })
      .catch(function (err) {
        els.banner.textContent = "Could not load tariff rate data.";
        els.bannerSub.textContent = "Please reload the page (" + err.message + ").";
      });
  }

  return {
    init: init,
    todayLondonIso: todayLondonIso,
    pickRateSet: pickRateSet,
    activeChanges: activeChanges,
    presetForEquipment: presetForEquipment,
    tariffMatchesFilter: tariffMatchesFilter,
    computeAnnualCost: computeAnnualCost,
    compareTariffs: compareTariffs,
    cheapestBySupplier: cheapestBySupplier,
    resultSummary: resultSummary
  };
});
