/* MoneyBySharma solar + battery calculator. Runs in the browser only. No tracking, no external libraries. */
(function () {
  "use strict";
  var form = document.getElementById("sb-form");
  if (!form) return;

  /* MCS Irradiance Datasets (mcscertified.com, Irradiance-Datasets.xlsx), kWh/kWp (Kk) at 35 degrees pitch,
     checked 30 December 2026. MCS MIS 3002 says these values come from the JRC Climate-SAF-PVGIS dataset, multiplied by 0.8.
     Order: south, south-east or south-west, east or west. */
  var ZONES = [
    ["1", "Zone 1 – London", 984, 927, 783],
    ["2", "Zone 2 – Brighton", 1130, 1060, 883],
    ["3", "Zone 3 – Southampton", 1021, 962, 810],
    ["4", "Zone 4 – Plymouth", 1091, 1028, 862],
    ["5E", "Zone 5E – Bristol", 971, 916, 775],
    ["5W", "Zone 5W – Cardiff", 949, 896, 760],
    ["6", "Zone 6 – Birmingham (default, mid-UK)", 935, 883, 749],
    ["7E", "Zone 7E – Manchester", 865, 818, 698],
    ["7W", "Zone 7W – Chester", 931, 878, 742],
    ["8S", "Zone 8S – Dumfries", 866, 816, 689],
    ["8E", "Zone 8E – Carlisle", 877, 826, 697],
    ["9E", "Zone 9E – Newcastle", 903, 848, 710],
    ["9S", "Zone 9S – Edinburgh", 902, 847, 708],
    ["10", "Zone 10 – Middlesbrough", 914, 858, 718],
    ["11", "Zone 11 – Sheffield", 892, 840, 711],
    ["12", "Zone 12 – Norwich", 961, 905, 765],
    ["13", "Zone 13 – Aberystwyth", 922, 874, 744],
    ["14", "Zone 14 – Glasgow", 833, 787, 669],
    ["15", "Zone 15 – Dundee", 938, 879, 730],
    ["16", "Zone 16 – Aberdeen", 872, 820, 688],
    ["17", "Zone 17 – Inverness", 833, 785, 664],
    ["18", "Zone 18 – Stornoway", 791, 751, 645],
    ["19", "Zone 19 – Kirkwall", 757, 718, 617],
    ["20", "Zone 20 – Lerwick", 736, 699, 601],
    ["21", "Zone 21 – Belfast", 845, 797, 676]
  ];
  /* Monthly share of yearly generation, Birmingham, 35 degrees pitch.
     South: PVGIS 5.3 monthly output published by commercialsolarsurveys.com (PVGIS queried 17 November 2026).
     South-east/south-west and east/west: shares of monthly tilted solar radiation from the ERA5 reanalysis
     (Open-Meteo archive, 2005–2023), because the PVGIS service was unavailable on 30 December 2026. */
  var SOUTH_M = [37, 52, 84, 108, 117, 117, 118, 106, 90, 63, 42, 33];
  var SW_M = [3.23, 4.90, 8.49, 11.43, 13.12, 13.08, 13.18, 11.30, 8.82, 5.95, 3.76, 2.73];
  var W_M = [2.38, 4.07, 7.97, 11.65, 14.33, 14.64, 14.55, 11.90, 8.57, 5.22, 2.82, 1.90];
  var DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var DIR = { S: 0, SE: 1, SW: 1, E: 2, W: 2 };
  var DIRNAME = { S: "south", SE: "south-east", SW: "south-west", E: "east", W: "west" };

  function norm(a) { var s = a.reduce(function (x, y) { return x + y; }, 0); return a.map(function (x) { return x / s; }); }
  var SHARE = { 0: norm(SOUTH_M), 1: norm(SW_M), 2: norm(W_M) };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function gbp(v, dp) { dp = dp == null ? 0 : dp; var a = Math.abs(v); var t = "£" + a.toLocaleString("en-GB", { minimumFractionDigits: dp, maximumFractionDigits: dp }); return v < 0 && Math.round(a * Math.pow(10, dp)) !== 0 ? "−" + t : t; }
  function kwh(v) { return Math.round(v).toLocaleString("en-GB") + " kWh"; }
  function pct(v) { return isFinite(v) ? (Math.round(v * 1000) / 10).toFixed(1).replace(/\.0$/, "") + "%" : "–"; }
  function yrs(cost, saving) { if (!(cost > 0)) return "–"; if (!(saving > 0)) return "Never"; return (cost / saving).toFixed(1) + " years"; }
  function num(id, lo, hi) { var v = parseFloat($(id).value); if (!isFinite(v)) v = parseFloat($(id).defaultValue) || 0; if (lo != null && v < lo) v = lo; if (hi != null && v > hi) v = hi; return v; }

  var sel = $("sb-zone");
  ZONES.forEach(function (z) { var o = document.createElement("option"); o.value = z[0]; o.textContent = z[1]; sel.appendChild(o); });
  sel.value = "6";

  /* URL state so a result can be shared */
  var fields = [].slice.call(form.querySelectorAll("input,select")).concat([$("sb-pw-config"), $("sb-pw-install")]).filter(function (e) { return e.id; });
  var DEF = {};
  fields.forEach(function (e) { DEF[e.id] = e.type === "checkbox" ? e.checked : e.value; });
  function qn(id) { return id.replace(/^sb-/, ""); }
  (function () {
    var q = new URLSearchParams(location.search);
    fields.forEach(function (e) {
      var v = q.get(qn(e.id)); if (v === null) return;
      if (e.type === "checkbox") e.checked = v === "1" || v === "yes";
      else if (e.tagName === "SELECT") { if ([].some.call(e.options, function (o) { return o.value === v; })) e.value = v; }
      else if (isFinite(parseFloat(v))) e.value = v;
    });
  })();

  /* Cost estimates: Tesla UK Powerwall 3 with Gateway £5,975 / 13.5 kWh hardware, plus a one-off £2,000 example installation allowance (midpoint of EnergyPlus £1,500–£2,500); EST solar £7,600 / 4.5 kWp.
     Checked 30 December 2026. */
  var BATT_PER_KWH = 5975 / 13.5;
  var BATT_INSTALL_ALLOWANCE = 2000;
  var PW = { gateway: 5975, nogateway: 5000 };
  var battMode = "auto", solarMode = "auto";
  var startQ = new URLSearchParams(location.search);
  (function () {
    var pm = startQ.get("battmode");
    if (pm && Object.prototype.hasOwnProperty.call(PW, pm)) battMode = pm;
    else if (startQ.has("battcost") && isFinite(parseFloat(startQ.get("battcost")))) battMode = "manual";
    if (startQ.has("solarcost") && isFinite(parseFloat(startQ.get("solarcost")))) solarMode = "manual";
  })();
  function isPreset() { return Object.prototype.hasOwnProperty.call(PW, battMode); }
  function pwInstall() { var v = parseFloat($("sb-pw-install").value); return isFinite(v) ? Math.max(0, Math.min(1e6, v)) : 0; }
  function pwTotal(cfg) { return PW[cfg] + pwInstall(); }
  function estBatt(v) { return v > 0 ? Math.round(v * BATT_PER_KWH) + BATT_INSTALL_ALLOWANCE : 0; }
  function estSolar(v) { return Math.round(v * 7600 / 4.5); }
  function money2(v) { return gbp(v, Math.round(v * 100) % 100 ? 2 : 0); }

  function syncCosts() {
    var k = num("sb-kwp", 0, 100), b = num("sb-batt", 0, 200);
    if (battMode === "auto") $("sb-battcost").value = String(estBatt(b));
    else if (isPreset()) $("sb-battcost").value = String(pwTotal(battMode));
    if (solarMode === "auto") $("sb-solarcost").value = String(estSolar(k));

    $("sb-battcost-state").textContent = battMode === "auto" ? (b > 0 ? "Now: " + b + " kWh × £" + BATT_PER_KWH.toFixed(2) + " = " + gbp(Math.round(b * BATT_PER_KWH)) + " hardware + " + gbp(BATT_INSTALL_ALLOWANCE) + " installation = " + gbp(estBatt(b)) + "." : "Now: £0 (no battery).") :
      isPreset() ? "Now: Powerwall 3 example, " + money2(PW[battMode]) + " hardware + " + money2(pwInstall()) + " installation and other costs." :
      "Now using the cost you entered.";
    $("sb-solarcost-state").textContent = solarMode === "auto" ? "Now: " + gbp(estSolar(k)) + " for " + k + " kWp." : "Now using the cost you entered.";
    $("sb-battcost-auto-p").hidden = battMode === "auto";
    $("sb-solarcost-auto-p").hidden = solarMode === "auto";
    $("sb-pw-warning").hidden = !(isPreset() && pwInstall() <= 0);

    var cfg = $("sb-pw-config").value;
    if (isPreset()) {
      $("sb-pw-status").textContent = "Preset applied: battery 13.5 kWh, battery cost " + money2(PW[battMode]) + " hardware + " + money2(pwInstall()) + " installation and other costs = " + money2(pwTotal(battMode)) + "." + (pwInstall() > 0 ? "" : " Installation is extra: enter your installer's full quote above.") + " Other figures are unchanged.";
    }
  }

  function readInputs() {
    var zone = ZONES.filter(function (z) { return z[0] === sel.value; })[0] || ZONES[6];
    var dir = $("sb-dir").value; if (!(dir in DIR)) dir = "SW";
    var di = DIR[dir];
    return {
      kwp: num("sb-kwp", 0, 100), dir: dir, di: di, zone: zone,
      yield: zone[2 + di],
      override: $("sb-yield").value.trim() === "" ? null : num("sb-yield", 0, 3000),
      batt: num("sb-batt", 0, 200), eff: num("sb-eff", 1, 100) / 100,
      use: num("sb-use", 0, 100000), day: num("sb-day", 0, 100) / 100,
      cheap: num("sb-cheap", 0, 500) / 100, peak: num("sb-peak", 0, 500) / 100, exp: num("sb-exp", 0, 500) / 100,
      grid: $("sb-grid").checked,
      solarCost: num("sb-solarcost", 0, 1e6), battCost: num("sb-battcost", 0, 1e6)
    };
  }

  /* Month-by-month model on an average day, with at most one full battery cycle a day. */
  function simulate(p, o) {
    var y = p.override != null ? p.override : p.yield;
    var genYear = p.kwp * y;
    var share = SHARE[p.di];
    var r = { gen: 0, direct: 0, stored: 0, fromSolar: 0, fromGrid: 0, exported: 0, gridIn: 0, months: [] };
    var B = o.battery ? p.batt : 0, eta = p.eff;
    for (var m = 0; m < 12; m++) {
      var d = DAYS[m];
      var G = genYear * share[m];
      var L = p.use * d / 365;
      var g = G / d, l = L / d, dl = l * p.day, nl = l - dl;
      var direct = Math.min(g, dl);
      var surplus = g - direct;
      var unmet = dl - direct + nl;
      var st = 0, fs = 0, gin = 0, fg = 0;
      if (B > 0) {
        /* store only what can be used later the same day; the rest is exported */
        st = Math.min(surplus, B, unmet / eta);
        fs = st * eta;
        if (o.grid && p.cheap < p.peak * eta) {
          gin = Math.max(0, Math.min(B - st, (unmet - fs) / eta));
          fg = gin * eta;
        }
      }
      var ex = surplus - st;
      r.months.push({ gen: G, load: L, direct: direct * d, fromSolar: fs * d, fromGrid: fg * d, exported: ex * d, gridIn: gin * d, stored: st * d });
      r.gen += G; r.direct += direct * d; r.stored += st * d; r.fromSolar += fs * d; r.fromGrid += fg * d; r.exported += ex * d; r.gridIn += gin * d;
    }
    r.usedHome = r.direct + r.fromSolar;
    r.losses = r.stored - r.fromSolar + r.gridIn - r.fromGrid;
    r.importKwh = Math.max(0, p.use - r.direct - r.fromSolar - r.fromGrid);
    r.importCost = r.importKwh * p.peak + r.gridIn * p.cheap;
    r.exportIncome = r.exported * p.exp;
    r.netCost = r.importCost - r.exportIncome;
    r.selfUse = r.gen > 0 ? r.usedHome / r.gen : NaN;
    return r;
  }

  function calc(p) {
    var base = p.use * p.peak;
    var solar = simulate(p, { battery: false, grid: false });
    var both = simulate(p, { battery: true, grid: p.grid });
    var bothNoGrid = simulate(p, { battery: true, grid: false });
    var bothGrid = simulate(p, { battery: true, grid: true });
    /* battery only: no solar, overnight grid charging, one cycle a day, discharge covers peak-rate use */
    var eta = p.eff, delivered = 0;
    if (p.cheap < p.peak * eta) {
      for (var m = 0; m < 12; m++) { var l = p.use * DAYS[m] / 365 / DAYS[m]; delivered += Math.min(p.batt * eta, l) * DAYS[m]; }
    }
    var battBought = delivered / eta;
    var battSaving = delivered * p.peak - battBought * p.cheap;
    var out = {
      base: base, solar: solar, both: both, bothNoGrid: bothNoGrid, bothGrid: bothGrid,
      solarSaving: base - solar.netCost,
      battSaving: battSaving, battDelivered: delivered, battBought: battBought,
      bothSaving: base - both.netCost,
      yieldUsed: p.override != null ? p.override : p.yield
    };
    out.battAddedSaving = out.bothSaving - out.solarSaving;
    return out;
  }

  function chart(months) {
    var el = $("sb-chart");
    var w = Math.max(280, el.clientWidth || 600), narrow = w < 520, h = narrow ? 250 : 300;
    var pl = narrow ? 44 : 56, pr = 10, pt = 12, pb = 28, iw = w - pl - pr, ih = h - pt - pb;
    var mx = 0;
    months.forEach(function (x) { mx = Math.max(mx, x.gen, x.load); });
    var top = mx > 0 ? mx * 1.1 : 1;
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Monthly solar generation split into used at home and exported, with monthly home usage shown as a line" focusable="false">';
    for (var i = 0; i <= 4; i++) {
      var v = top * i / 4, yy = pt + ih - ih * i / 4;
      s += '<line x1="' + pl + '" x2="' + (w - pr) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="#dfe5e2"/>';
      s += '<text x="' + (pl - 6) + '" y="' + (yy + 4).toFixed(1) + '" font-size="11" fill="#4a5a57" text-anchor="end">' + Math.round(v) + "</text>";
    }
    var bw = iw / 12, pts = [];
    months.forEach(function (x, i) {
      var x0 = pl + i * bw + bw * 0.18, bwid = bw * 0.64;
      var hu = ih * x.usedHome / top, he = ih * x.exported / top, hl = ih * Math.max(0, x.gen - x.usedHome - x.exported) / top;
      var yb = pt + ih;
      s += '<rect x="' + x0.toFixed(1) + '" y="' + (yb - hu).toFixed(1) + '" width="' + bwid.toFixed(1) + '" height="' + hu.toFixed(1) + '" fill="#0f4c45"/>';
      s += '<rect x="' + x0.toFixed(1) + '" y="' + (yb - hu - he).toFixed(1) + '" width="' + bwid.toFixed(1) + '" height="' + he.toFixed(1) + '" fill="#d9822b"/>';
      if (hl > 0.3) s += '<rect x="' + x0.toFixed(1) + '" y="' + (yb - hu - he - hl).toFixed(1) + '" width="' + bwid.toFixed(1) + '" height="' + hl.toFixed(1) + '" fill="#7fb3a9"/>';
      s += '<text x="' + (x0 + bwid / 2).toFixed(1) + '" y="' + (h - 9) + '" font-size="' + (narrow ? 9 : 11) + '" fill="#4a5a57" text-anchor="middle">' + (narrow ? MONTHS[i].charAt(0) : MONTHS[i]) + "</text>";
      pts.push((x0 + bwid / 2).toFixed(1) + "," + (yb - ih * x.load / top).toFixed(1));
    });
    s += '<polyline points="' + pts.join(" ") + '" fill="none" stroke="#a6462b" stroke-width="2.2" stroke-dasharray="5 4"/>';
    pts.forEach(function (p) { var a = p.split(","); s += '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="2.6" fill="#a6462b"/>'; });
    s += "</svg>";
    el.innerHTML = s;
  }

  function render() {
    syncCosts();
    var p = readInputs();
    var o = calc(p);
    var b = o.both, so = o.solar;
    $("sb-yield-used").textContent = Math.round(o.yieldUsed).toLocaleString("en-GB") + " kWh/kWp";
    $("sb-head").innerHTML = '<span class="cp-big">' + gbp(o.bothSaving) + '</span> <span class="cp-unit">a year, solar + battery</span>';
    $("sb-sub").textContent = "Compared with buying all " + kwh(p.use) + " from the grid at " + (p.peak * 100).toFixed(2).replace(/\.?0+$/, "") + "p. Payback for solar + battery: " + yrs(p.solarCost + p.battCost, o.bothSaving) + ". Grid charging overnight: " + (p.grid ? "on" : "off") + ".";

    var cards = [
      ["Solar generated", kwh(b.gen), Math.round(o.yieldUsed) + " kWh per kWp, facing " + DIRNAME[p.dir]],
      ["Solar used at home", kwh(b.usedHome), "With the battery" + (p.grid ? " (grid charging on)" : "")],
      ["Solar exported", kwh(b.exported), "Paid at " + (p.exp * 100).toFixed(2).replace(/\.?0+$/, "") + "p/kWh"],
      ["Self-consumption, no battery", pct(so.selfUse), kwh(so.usedHome) + " of " + kwh(so.gen)],
      ["Self-consumption, with battery", pct(b.selfUse), kwh(b.usedHome) + " of " + kwh(b.gen)],
      ["Export income", gbp(b.exportIncome), "Solar + battery"]
    ];
    $("sb-cards").innerHTML = cards.map(function (c) { return '<div class="cp-card"><span>' + esc(c[0]) + "</span><b>" + esc(c[1]) + "</b><small>" + esc(c[2]) + "</small></div>"; }).join("");

    var rows = [
      ["Solar only", o.solarSaving, p.solarCost, "Panels, no battery"],
      ["Battery only (cheap-rate charging)", o.battSaving, p.battCost, "No solar; charges overnight at the cheap rate"],
      ["Solar + battery", o.bothSaving, p.solarCost + p.battCost, p.grid ? "Grid charging overnight on" : "Grid charging overnight off"]
    ];
    $("sb-cases").innerHTML = '<table class="cp-tbl"><thead><tr><th scope="col">Case</th><th scope="col" class="num">Yearly saving</th><th scope="col" class="num">Installed cost</th><th scope="col" class="num">Simple payback</th></tr></thead><tbody>' +
      rows.map(function (r, i) { return '<tr' + (i === 2 ? ' class="cp-hi"' : "") + '><th scope="row">' + esc(r[0]) + '<br><small style="font-weight:400;color:var(--muted)">' + esc(r[3]) + '</small></th><td class="num">' + gbp(r[1]) + '</td><td class="num">' + gbp(r[2]) + '</td><td class="num">' + yrs(r[2], r[1]) + "</td></tr>"; }).join("") +
      "</tbody></table>";

    $("sb-gridcmp").innerHTML = '<table class="cp-tbl"><thead><tr><th scope="col">Solar + battery</th><th scope="col" class="num">Solar used at home</th><th scope="col" class="num">Exported</th><th scope="col" class="num">Bought cheap overnight</th><th scope="col" class="num">Yearly saving</th></tr></thead><tbody>' +
      [["Grid charging off", o.bothNoGrid, o.base - o.bothNoGrid.netCost], ["Grid charging on", o.bothGrid, o.base - o.bothGrid.netCost]].map(function (r) {
        var on = (r[0] === "Grid charging on") === p.grid;
        return '<tr' + (on ? ' class="cp-hi"' : "") + '><th scope="row">' + r[0] + (on ? " (your choice)" : "") + '</th><td class="num">' + kwh(r[1].usedHome) + '</td><td class="num">' + kwh(r[1].exported) + '</td><td class="num">' + kwh(r[1].gridIn) + '</td><td class="num">' + gbp(r[2]) + "</td></tr>";
      }).join("") + "</tbody></table>";

    chart(b.months.map(function (x) { return { gen: x.gen, usedHome: x.direct + x.fromSolar, exported: x.exported, load: x.load }; }));
    $("sb-legend").innerHTML = '<li><span class="cp-sw" style="--c:#0f4c45;height:.7rem"></span>Solar used at home</li><li><span class="cp-sw" style="--c:#d9822b;height:.7rem"></span>Solar exported</li><li><span class="cp-sw" style="--c:#7fb3a9;height:.7rem"></span>Solar lost in the battery</li><li><span class="cp-sw cp-sw-dash" style="--c:#a6462b"></span>Home electricity usage</li>';

    $("sb-monthly").innerHTML = '<table class="cp-tbl"><thead><tr><th scope="col">Month</th><th scope="col" class="num">Generated</th><th scope="col" class="num">Used at home</th><th scope="col" class="num">Exported</th><th scope="col" class="num">Home usage</th><th scope="col" class="num">Bought from grid</th><th scope="col" class="num">Net cost</th></tr></thead><tbody>' +
      b.months.map(function (x, i) {
        var used = x.direct + x.fromSolar;
        var imp = Math.max(0, x.load - x.direct - x.fromSolar - x.fromGrid);
        var net = imp * p.peak + x.gridIn * p.cheap - x.exported * p.exp;
        return "<tr><th scope=\"row\">" + MONTHS[i] + '</th><td class="num">' + Math.round(x.gen) + '</td><td class="num">' + Math.round(used) + '</td><td class="num">' + Math.round(x.exported) + '</td><td class="num">' + Math.round(x.load) + '</td><td class="num">' + Math.round(imp + x.gridIn) + '</td><td class="num">' + gbp(net) + "</td></tr>";
      }).join("") +
      '<tr class="tot"><th scope="row">Year</th><td class="num">' + Math.round(b.gen) + '</td><td class="num">' + Math.round(b.usedHome) + '</td><td class="num">' + Math.round(b.exported) + '</td><td class="num">' + Math.round(p.use) + '</td><td class="num">' + Math.round(b.importKwh + b.gridIn) + '</td><td class="num">' + gbp(b.netCost) + "</td></tr></tbody></table>";

    var ex = "A " + p.kwp + " kWp " + DIRNAME[p.dir] + "-facing system with a " + p.batt + " kWh battery generates about " + kwh(b.gen) + " a year, of which about " + kwh(b.usedHome) + " is used at home and " + kwh(b.exported) + " is exported. Solar + battery saves about " + gbp(o.bothSaving) + " a year against buying all electricity at the peak rate; simple payback " + yrs(p.solarCost + p.battCost, o.bothSaving).toLowerCase() + ".";
    $("sb-short-ex").textContent = ex;
    window.MBSSolarBattery = { inputs: p, results: o };
  }

  function shareUrl() {
    var q = new URLSearchParams();
    fields.forEach(function (e) {
      if (e.id === "sb-battcost") { if (battMode === "manual") q.set("battcost", e.value); return; }
      if (e.id === "sb-solarcost") { if (solarMode === "manual") q.set("solarcost", e.value); return; }
      var v = e.type === "checkbox" ? (e.checked ? "1" : "0") : e.value;
      var d = e.type === "checkbox" ? (DEF[e.id] ? "1" : "0") : DEF[e.id];
      if (v !== d) q.set(qn(e.id), v);
    });
    if (isPreset()) q.set("battmode", battMode);
    var s = q.toString();
    return location.origin + location.pathname + (s ? "?" + s : "");
  }

  var DEFAULT_PW_STATUS = $("sb-pw-status").textContent;
  function resetPwStatus() { if (!isPreset()) $("sb-pw-status").textContent = DEFAULT_PW_STATUS; }

  function onUserEdit(e) {
    var id = e.target && e.target.id;
    var prev = battMode;
    if (id === "sb-battcost") battMode = e.target.value.trim() === "" ? "auto" : "manual";
    if (id === "sb-solarcost") solarMode = e.target.value.trim() === "" ? "auto" : "manual";
    if (id === "sb-batt" && isPreset() && num("sb-batt", 0, 200) !== 13.5) battMode = "auto";
    if ((id === "sb-pw-config") && isPreset()) battMode = $("sb-pw-config").value;
    if (prev !== battMode) resetPwStatus();
  }
  form.addEventListener("input", onUserEdit);
  ["sb-pw-config", "sb-pw-install"].forEach(function (id) {
    $(id).addEventListener("input", function (e) { onUserEdit(e); render(); });
    $(id).addEventListener("change", function (e) { onUserEdit(e); render(); });
  });

  $("sb-pw-apply").addEventListener("click", function () {
    battMode = $("sb-pw-config").value;
    if (!isPreset()) battMode = "gateway";
    $("sb-batt").value = "13.5";
    render();
  });
  $("sb-battcost-auto").addEventListener("click", function (e) { e.preventDefault(); battMode = "auto"; resetPwStatus(); render(); $("sb-battcost").focus(); });
  $("sb-solarcost-auto").addEventListener("click", function (e) { e.preventDefault(); solarMode = "auto"; render(); $("sb-solarcost").focus(); });

  form.addEventListener("submit", function (e) { e.preventDefault(); render(); });
  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("reset", function () { setTimeout(function () { sel.value = "6"; battMode = "auto"; solarMode = "auto"; $("sb-pw-config").value = "gateway"; $("sb-pw-install").value = ""; resetPwStatus(); render(); }, 0); });
  $("sb-copy").addEventListener("click", function (e) {
    e.preventDefault();
    var u = shareUrl(), msg = $("sb-copy-msg");
    function done(t) { msg.textContent = t; msg.hidden = false; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(function () { done("Link copied."); }, function () { done(u); });
    else done(u);
  });
  $("sb-print").addEventListener("click", function (e) { e.preventDefault(); window.print(); });
  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(render, 150); });
  render();
})();
