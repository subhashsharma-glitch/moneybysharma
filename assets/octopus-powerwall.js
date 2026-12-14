/* Octopus + Powerwall 3 tariff estimator (MoneyBySharma). Information only, illustration with stated assumptions.
   Rates: data/octopus-rates-F.json (refreshed daily by scripts/update_octopus_rates.py), else the copy baked into the page. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var RATES = null, SOURCE = "";
  var baked = $("oct-baked");
  function ukStamp(iso) {
    try { return new Date(iso).toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " UK time"; }
    catch (e) { return iso; }
  }
  function ukDate(d) { var p = d.split("-"); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }); }
  var f2 = function (n) { return (Math.round(n * 100) / 100).toFixed(2); };
  var gbp = function (n) { var s = Math.round(Math.abs(n)).toLocaleString("en-GB"); return (n < 0 ? "−£" : "£") + s; };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- rates tables ---------- */
  function bandText(e) {
    if (e.stats) return "Half-hourly. Average " + f2(e.stats.mean) + "p over the period; cheapest half-hour " + f2(e.stats.min) + "p, dearest " + f2(e.stats.max) + "p";
    var b = e.bands || [];
    if (b.length === 1) return f2(b[0].p) + "p all day";
    // merge a wrap-around (23:30-00:00 + 00:00-05:30) for display
    var parts = b.map(function (x) { return { f: x.from, t: x.to, p: x.p }; });
    if (parts.length > 2 && parts[0].p === parts[parts.length - 1].p && parts[0].f === "00:00" && parts[parts.length - 1].t === "00:00") {
      var last = parts.pop(); parts[0].f = last.f;
    }
    return parts.map(function (x) { return f2(x.p) + "p " + x.f + "–" + x.t; }).join("; ");
  }
  function ratesTable(group, title, rows) {
    var h = '<div class="table-scroll"><table><caption class="sr">' + title + '</caption><thead><tr><th scope="col">Tariff (Octopus product name)</th><th scope="col">Unit rates (p/kWh, UK local time)</th>' + (group === "import" ? '<th scope="col">Standing charge (p/day)</th>' : "") + '<th scope="col">Tariff code, region F</th></tr></thead><tbody>';
    rows.forEach(function (k) {
      var e = RATES[group][k]; if (!e) return;
      h += "<tr><td>" + esc(e.display_name) + "</td><td>" + esc(bandText(e)) + "</td>" + (group === "import" ? "<td>" + f2(e.standing_p_day) + "</td>" : "") + "<td><code>" + esc(e.tariff_code) + "</code></td></tr>";
    });
    return h + "</tbody></table></div>";
  }
  function renderRates() {
    var d = RATES, ag = d.import.agile;
    $("oct-stamp").innerHTML = "Rates checked on <strong>" + ukStamp(d.updated_at) + "</strong> from Octopus's public API, region F (Yorkshire, which includes York). " + (SOURCE === "baked" ? "<em>This is the copy saved in the page when it was built, because the live data file could not be loaded.</em> " : "") +
      "Agile figures are the average for each half-hour of the day over the " + ag.stats.days + " complete days from " + ukDate(d.agile_period.from) + " to " + ukDate(d.agile_period.to) + ".";
    $("oct-rates-import").innerHTML = ratesTable("import", "Import tariffs", ["iog", "iog_fixed", "flux", "agile", "go"]);
    $("oct-rates-export").innerHTML = ratesTable("export", "Export tariffs", ["out_var", "out_prime", "out_seg", "flux_out", "agile_out"]);
    var ao = d.export.agile_out;
    $("oct-agile-note").textContent = "Agile Octopus import averaged " + f2(ag.stats.mean) + "p/kWh over that period (range " + f2(ag.stats.min) + "p to " + f2(ag.stats.max) + "p, including VAT). Agile Outgoing averaged " + f2(ao.stats.mean) + "p/kWh (range " + f2(ao.stats.min) + "p to " + f2(ao.stats.max) + "p). Octopus says Agile prices are set for the next day between 4pm and 8pm, so these averages are a past record, not a forecast, and the period is late autumn to early winter only, so other seasons may look different.";
    var sel = $("oct-iog-export");
    if (sel && !sel.options.length) {
      [["out_var", "Outgoing Octopus (variable)"], ["out_prime", "Prime Outgoing Octopus 12M Fixed"], ["out_seg", "Octopus Outgoing Smart Export Guarantee 12M Fixed"], ["agile_out", "Agile Outgoing Octopus"]].forEach(function (o) {
        var opt = document.createElement("option"); opt.value = o[0]; opt.textContent = o[1] + " (" + (d.export[o[0]].stats ? "average " + f2(d.export[o[0]].stats.mean) + "p" : d.export[o[0]].bands.length === 1 ? f2(d.export[o[0]].bands[0].p) + "p" : "see table") + ")"; sel.appendChild(opt);
      });
    }
  }

  /* ---------- model ---------- */
  // Fixed illustrative profiles, 48 half-hours from 00:00 UK local time.
  var LOADW = [], SOLW = [];
  (function () {
    var sum = 0, ssum = 0, i, h, w, s;
    for (i = 0; i < 48; i++) {
      h = i / 2; w = h < 6 ? 0.6 : h < 9 ? 1.3 : h < 16 ? 0.9 : h < 22 ? 1.7 : 1.0; LOADW.push(w); sum += w;
      s = (h >= 7 && h < 17) ? Math.pow(Math.sin(Math.PI * (h + 0.25 - 7) / 10), 2) : 0; SOLW.push(s); ssum += s;
    }
    for (i = 0; i < 48; i++) { LOADW[i] /= sum; SOLW[i] /= ssum; }
  })();
  var MARGIN = 2; // pence per kWh: minimum gain, after losses, before the battery moves energy

  /* one day, average-day simulation. p = import p/kWh by slot, e = export p/kWh by slot. Returns pence per day. */
  function simulate(p, e, o, battery) {
    var B = battery ? o.batt : 0, eta = o.eta, cap = o.battKw * 0.5, evCap = o.evKw * 0.5, i, j, k;
    var imp = new Array(48), exp = new Array(48), D = new Array(48);
    var evDay = o.evKwhYr / 365, solDay = o.solarYr / 365, useDay = o.useDay;
    var U = new Array(48);
    for (i = 0; i < 48; i++) {
      var L = useDay * LOADW[i], S = solDay * SOLW[i], dir = Math.min(L, S);
      D[i] = L - dir; U[i] = S - dir; imp[i] = D[i]; exp[i] = U[i];
    }
    // EV: charged in the cheapest half-hours (smart charging), up to evKw each
    var order = []; for (i = 0; i < 48; i++) order.push(i);
    order.sort(function (a, b) { return p[a] - p[b] || a - b; });
    var left = evDay;
    for (k = 0; k < 48 && left > 1e-9; k++) { i = order[k]; var x = Math.min(evCap, left); imp[i] += x; left -= x; }
    if (B > 0) {
      // where stored energy can go: home use at the import price, or export (if allowed), per slot, limited by battery power
      var opps = [];
      for (i = 0; i < 48; i++) {
        var home = Math.min(D[i], cap);
        if (home > 1e-9) opps.push({ i: i, kind: "home", v: p[i], c: home });
        if (o.battExport && cap - home > 1e-9) opps.push({ i: i, kind: "exp", v: e[i], c: cap - home });
      }
      opps.sort(function (a, b) { return b.v - a.v; });
      // where the energy comes from: spare solar (cost = export price given up) or, if allowed, the grid (cost = import price)
      var src = [];
      for (i = 0; i < 48; i++) {
        if (U[i] > 1e-9) src.push({ i: i, kind: "sol", cost: e[i], c: Math.min(U[i], cap) });
        if (o.gridCharge) src.push({ i: i, kind: "grid", cost: p[i], c: cap });
      }
      src.sort(function (a, b) { return a.cost - b.cost; });
      var R = B; j = 0; k = 0;
      while (R > 1e-9 && j < src.length && k < opps.length) {
        var s = src[j], op = opps[k];
        if (s.c <= 1e-9) { j++; continue; }
        if (op.c <= 1e-9) { k++; continue; }
        if (op.v * eta - s.cost < MARGIN) break;
        var q = Math.min(s.c, R, op.c / eta);
        s.c -= q; op.c -= q * eta; R -= q;
        if (s.kind === "sol") exp[s.i] -= q; else imp[s.i] += q;
        if (op.kind === "home") imp[op.i] -= q * eta; else exp[op.i] += q * eta;
      }
    }
    var ci = 0, ce = 0, ti = 0, te = 0;
    for (i = 0; i < 48; i++) { ci += imp[i] * p[i]; ce += exp[i] * e[i]; ti += imp[i]; te += exp[i]; }
    return { importP: ci, exportP: ce, impKwh: ti, expKwh: te };
  }

  function scenarios(o) {
    var d = RATES, I = d.import, X = d.export, ex = X[o.iogExport];
    return [
      { id: "iog", name: "Intelligent Octopus Go + " + ex.display_name, imp: I.iog, exp: ex, why: "needs an EV or home charger that Octopus supports" },
      { id: "flux", name: "Octopus Flux (import and export)", imp: I.flux, exp: X.flux_out, why: "needs solar and a home battery" },
      { id: "agile", name: "Agile Octopus + Agile Outgoing Octopus", imp: I.agile, exp: X.agile_out, why: "prices change every half-hour" }
    ];
  }

  function readInputs() {
    var v = function (id, dflt) { var n = parseFloat($(id).value); return isFinite(n) && n >= 0 ? n : dflt; };
    var solarYr = v("oct-solar", 0) * ($("oct-solar-unit").value === "day" ? 365 : 1);
    var evMode = $("oct-ev-unit").value, evVal = v("oct-ev", 0), mpk = Math.max(0.5, v("oct-mpk", 3.5));
    return {
      useDay: v("oct-use", 10), solarYr: solarYr, batt: v("oct-batt", 13.5),
      evKwhYr: evMode === "miles" ? evVal / mpk : evVal, evMiles: evMode === "miles" ? evVal : null,
      eta: Math.min(1, Math.max(0.5, v("oct-eta", 89) / 100)), battKw: Math.max(0.5, v("oct-kw", 5)), evKw: Math.max(1, v("oct-evkw", 7)),
      gridCharge: $("oct-grid").checked, battExport: $("oct-bexp").checked, iogExport: $("oct-iog-export").value
    };
  }

  function run() {
    if (!RATES) return;
    var o = readInputs(), rows = scenarios(o), html = "", res = [];
    rows.forEach(function (sc) {
      var w = simulate(sc.imp.slots, sc.exp.slots, o, true), n = simulate(sc.imp.slots, sc.exp.slots, o, false);
      var stand = sc.imp.standing_p_day * 365;
      res.push({ sc: sc, imp: w.importP * 365 / 100, exp: w.exportP * 365 / 100, stand: stand / 100,
        net: (w.importP * 365 + stand - w.exportP * 365) / 100, nobat: (n.importP * 365 + stand - n.exportP * 365) / 100, impKwh: w.impKwh * 365, expKwh: w.expKwh * 365 });
    });
    res.forEach(function (r) {
      html += "<tr><th scope=\"row\">" + esc(r.sc.name) + "<br><span class=\"hint\">" + esc(r.sc.why) + "</span></th><td>" + gbp(r.imp) + "<br><span class=\"hint\">" + Math.round(r.impKwh).toLocaleString("en-GB") + " kWh</span></td><td>" + gbp(r.exp) + "<br><span class=\"hint\">" + Math.round(r.expKwh).toLocaleString("en-GB") + " kWh</span></td><td>" + gbp(r.stand) + "</td><td><strong>" + gbp(r.net) + "</strong></td><td>" + gbp(r.nobat - r.net) + "</td></tr>";
    });
    $("oct-result-body").innerHTML = html;
    var cards = "";
    res.forEach(function (r) {
      cards += '<div class="oct-card"><h4>' + esc(r.sc.name) + '</h4><p class="hint" style="margin:0">' + esc(r.sc.why) + '</p><p class="big">' + gbp(r.net) + ' <span class="hint">a year, net</span></p><dl><dt>Electricity bought</dt><dd>' + gbp(r.imp) + '</dd><dt>Export income</dt><dd>' + gbp(r.exp) + '</dd><dt>Standing charge</dt><dd>' + gbp(r.stand) + '</dd><dt>Saved by the battery</dt><dd>' + gbp(r.nobat - r.net) + '</dd></dl></div>';
    });
    $("oct-result-cards").innerHTML = cards;
    var evTxt = o.evKwhYr > 0 ? (o.evMiles ? Math.round(o.evMiles).toLocaleString("en-GB") + " EV miles a year (" + Math.round(o.evKwhYr).toLocaleString("en-GB") + " kWh at " + f2(parseFloat($("oct-mpk").value) || 3.5) + " miles per kWh)" : Math.round(o.evKwhYr).toLocaleString("en-GB") + " kWh of EV charging a year") : "no EV";
    $("oct-result-sum").textContent = "For " + o.useDay + " kWh a day of home use, " + Math.round(o.solarYr).toLocaleString("en-GB") + " kWh of solar a year, a " + o.batt + " kWh battery and " + evTxt + ". Estimates only, using the rates above and the assumptions below.";
    window.__octResults = res.map(function (r) { return { id: r.sc.id, net: r.net, imp: r.imp, exp: r.exp, stand: r.stand, batteryValue: r.nobat - r.net }; });
    window.__octInputs = o;
    if (!exampleDone) { exampleDone = true; var ex = $("oct-example"); if (ex) { ex.className = ""; ex.innerHTML = "<strong>Example result.</strong> " + esc($("oct-result-sum").textContent) + $("oct-result-wrap").innerHTML.replace(/ id="[^"]*"/g, ""); } }
  }
  var exampleDone = false;

  /* ---------- load rates ---------- */
  function start(d, src) {
    RATES = d; SOURCE = src; renderRates(); run();
    var ready = document.documentElement; ready.setAttribute("data-oct", src);
  }
  function fallback() { try { start(JSON.parse(baked.textContent), "baked"); } catch (e) { $("oct-stamp").textContent = "The rates could not be loaded. Please try again later."; } }
  function ok(d) { return d && d.schema === 1 && d.import && d.export && d.import.agile && d.import.agile.slots && d.import.agile.slots.length === 48; }
  var form = $("oct-form");
  if (form) {
    form.addEventListener("input", run); form.addEventListener("change", run);
    form.addEventListener("submit", function (ev) { ev.preventDefault(); run(); });
    form.addEventListener("reset", function () { setTimeout(run, 0); });
    var url = (form.getAttribute("data-rates") || "data/octopus-rates-F.json") + "?cb=" + Date.now();
    if (window.fetch) {
      fetch(url, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (d) { if (!ok(d)) throw new Error("bad data"); start(d, "live"); }).catch(fallback);
    } else fallback();
  }
})();
