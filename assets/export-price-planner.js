/* Export price planner (MoneyBySharma). Information only: an illustration with stated assumptions, not advice.
   Prices come live from Octopus Energy's public API (https://api.octopus.energy/v1), which allows requests from any website.
   Settings are saved in this browser only (localStorage); nothing is sent to MoneyBySharma. */
(function () {
  "use strict";
  var API = "https://api.octopus.energy/v1";
  var TZ = "Europe/London";
  var KEY = "mbs-export-planner";
  var REGIONS = { A: "Eastern England", B: "East Midlands", C: "London", D: "Merseyside and North Wales", E: "West Midlands", F: "North East England", G: "North West England", H: "Southern England", J: "South East England", K: "South Wales", L: "South West England", M: "Yorkshire", N: "Southern Scotland", P: "Northern Scotland" };
  var DEFAULTS = { region: "M", product: "AGILE-OUTGOING-19-05-13", usable: 13.5, reserve: 20, limit: 5, importRate: 7, hours: 2 };
  var EFFICIENCY = 0.9; // an assumption, shown on the page
  var STEP = 18e5;
  var $ = function (id) { return document.getElementById(id); };
  if (!$("ep-app")) return;

  var hadSaved = false;
  function loadSettings() {
    var s = {}, k;
    for (k in DEFAULTS) s[k] = DEFAULTS[k];
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        hadSaved = true;
        var o = JSON.parse(raw);
        ["usable", "reserve", "limit", "importRate", "hours"].forEach(function (f) { if (typeof o[f] === "number" && isFinite(o[f])) s[f] = o[f]; });
        if (typeof o.region === "string" && REGIONS[o.region]) s.region = o.region;
        if (typeof o.product === "string" && /^[A-Za-z0-9._-]{3,80}$/.test(o.product)) s.product = o.product;
      }
    } catch (e) {}
    return clamp(s);
  }
  function clamp(s) {
    s.usable = Math.max(1, s.usable); s.reserve = Math.min(90, Math.max(0, s.reserve));
    s.limit = Math.max(0.5, s.limit); s.importRate = Math.max(0, s.importRate);
    s.hours = [1, 2, 3, 4].indexOf(s.hours) >= 0 ? s.hours : 2;
    return s;
  }
  function saveSettings() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  var S = loadSettings();
  var state = { days: {}, tomKey: "", todayKey: "", selected: "today", userChose: false, fetchedAt: null, error: null, loading: false, timer: null, seq: 0 };
  var products = [], lastWin = null, chartApi = null;

  /* ---------- time helpers (always UK time) ---------- */
  var fmtDay = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
  var fmtTime = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true });
  var fmtHM = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  var fmtLong = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
  function dayKey(d) { return fmtDay.format(d); }
  function addDays(key, n) { var p = key.split("-").map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2] + n)).toISOString().slice(0, 10); }
  function timeLabel(d) { return fmtTime.format(d).replace(":00", "").replace(/\s/g, "").toLowerCase(); }
  function hm(d) { var p = fmtHM.format(d).split(":").map(Number); return { h: p[0], m: p[1] }; }
  function dayLabel(key) { var p = key.split("-").map(Number); return fmtLong.format(new Date(Date.UTC(p[0], p[1] - 1, p[2], 12))); }
  function pence(v) { return v.toFixed(1) + "p"; }
  function pounds(v) { return "£" + Math.abs(v).toFixed(2); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function iso(ms) { return new Date(ms).toISOString().replace(/\.\d+Z$/, "Z"); }

  /* ---------- fetching ---------- */
  function getJSON(url, what) {
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 20000) : 0;
    return fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) {
      clearTimeout(timer);
      if (!r.ok) throw new Error(what + " (Octopus replied with error " + r.status + ").");
      return r.json();
    }, function (e) { clearTimeout(timer); var err = new Error("Could not reach Octopus. Check your internet connection, then press Refresh now."); err.network = true; throw err; });
  }
  function productName() {
    var p = products.filter(function (x) { return x.code === S.product; })[0];
    return p ? (p.display_name || p.code) : "your export tariff";
  }
  function fillProductSelect() {
    var el = $("ep-product"), names = {};
    products.forEach(function (p) { var n = p.display_name || p.full_name || p.code; names[n] = (names[n] || 0) + 1; });
    if (!products.length) { el.innerHTML = '<option value="' + esc(S.product) + '">' + esc(S.product) + "</option>"; el.value = S.product; return; }
    el.innerHTML = products.map(function (p) {
      var n = p.display_name || p.full_name || p.code;
      return '<option value="' + esc(p.code) + '">' + esc(names[n] > 1 ? n + " (" + p.code + ")" : n) + "</option>";
    }).join("");
    el.value = S.product;
  }
  function loadProducts() {
    var all = [];
    function page(url) {
      return getJSON(url, "Could not load the list of export tariffs").then(function (j) {
        all = all.concat(j.results || []);
        return j.next && all.length < 1500 ? page(j.next) : null;
      });
    }
    return page(API + "/products/?is_business=false&page_size=100").then(function () {
      var now = Date.now();
      products = all.filter(function (p) {
        return p.direction === "EXPORT" && (!p.available_to || new Date(p.available_to) > now) && (!p.available_from || new Date(p.available_from) <= now);
      }).sort(function (a, b) { return (a.display_name || a.code).localeCompare(b.display_name || b.code); });
      if (!products.length) throw new Error("No export tariffs were found.");
      if (!products.some(function (p) { return p.code === S.product; })) {
        var agile = products.filter(function (p) { return /AGILE-OUTGOING/i.test(p.code); })[0];
        S.product = (agile || products[0]).code; saveSettings();
      }
      fillProductSelect();
    });
  }
  function fetchRates() {
    var now = Date.now(), from = now - 36 * 36e5, to = now + 60 * 36e5;
    return getJSON(API + "/products/" + encodeURIComponent(S.product) + "/", "Could not load this tariff").then(function (detail) {
      var reg = (detail.single_register_electricity_tariffs || {})["_" + S.region];
      if (!reg) throw new Error("This tariff doesn’t publish simple unit rates for " + REGIONS[S.region] + ". Try another tariff or region in the settings.");
      var t = reg.code ? reg : (reg.direct_debit_monthly || reg.direct_debit_quarterly || reg[Object.keys(reg)[0]]);
      var base = API + "/products/" + encodeURIComponent(S.product) + "/electricity-tariffs/" + encodeURIComponent(t.code) + "/standard-unit-rates/?page_size=250";
      return getJSON(base + "&period_from=" + iso(from) + "&period_to=" + iso(to), "Could not load the prices").then(function (j) {
        var rows = j.results || [];
        if (rows.length) return { rows: rows, from: from, to: to };
        return getJSON(base, "Could not load the prices").then(function (j2) { return { rows: j2.results || [], from: from, to: to }; }, function () { return { rows: [], from: from, to: to }; });
      });
    });
  }
  /* Turn any rate periods (half-hourly, daily bands or one flat rate) into half-hour slots */
  function expandSlots(res) {
    var map = {};
    res.rows.slice().sort(function (a, b) { return new Date(a.valid_from) - new Date(b.valid_from); }).forEach(function (x) {
      var f = new Date(x.valid_from).getTime(), e = x.valid_to ? new Date(x.valid_to).getTime() : res.to;
      var a = Math.ceil(Math.max(f, res.from) / STEP) * STEP, b = Math.min(e, res.to);
      for (var t = a; t < b; t += STEP) map[t] = x.value_inc_vat;
    });
    return Object.keys(map).map(Number).sort(function (x, y) { return x - y; }).map(function (t) { return { from: new Date(t), to: new Date(t + STEP), v: map[t] }; });
  }
  function refresh() {
    var my = ++state.seq;
    state.loading = true; renderStatus();
    return fetchRates().then(function (res) {
      if (my !== state.seq) return;
      var g = {};
      expandSlots(res).forEach(function (s) { var k = dayKey(s.from); (g[k] = g[k] || []).push(s); });
      var hadTomorrow = !!tomorrowSlots();
      state.days = g;
      state.todayKey = dayKey(new Date());
      state.tomKey = addDays(state.todayKey, 1);
      state.error = null; state.fetchedAt = new Date();
      if (!state.userChose || (!hadTomorrow && tomorrowSlots())) state.selected = tomorrowSlots() ? "tomorrow" : "today";
    }, function (e) {
      if (my !== state.seq) return;
      state.error = e.message || "Something went wrong.";
    }).then(function () {
      if (my !== state.seq) return;
      state.loading = false; render(); schedule();
    });
  }
  function schedule() {
    clearTimeout(state.timer);
    state.timer = setTimeout(refresh, tomorrowSlots() ? 60 * 60e3 : 5 * 60e3);
  }
  function tomorrowSlots() { var s = state.days[state.tomKey]; return s && s.length >= 40 ? s : null; }
  function todaySlots() { var s = state.days[state.todayKey]; return s && s.length ? s : null; }
  function selectedSlots() { return state.selected === "tomorrow" ? tomorrowSlots() : todaySlots(); }

  /* ---------- maths ---------- */
  function bestWindow(slots, n, now) {
    var best = null;
    for (var i = 0; i + n <= slots.length; i++) {
      if (now && slots[i].to <= now) continue;
      var sum = 0; for (var k = 0; k < n; k++) sum += slots[i + k].v;
      var avg = sum / n;
      if (!best || avg > best.avg) best = { avg: avg, from: slots[i].from, to: slots[i + n - 1].to };
    }
    return best;
  }
  function mean(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
  function quantile(a, q) { var s = a.slice().sort(function (x, y) { return x - y; }); var pos = (s.length - 1) * q, b = Math.floor(pos); return s[b] + (s[Math.min(b + 1, s.length - 1)] - s[b]) * (pos - b); }
  function isFlat(slots) { var v = slots.map(function (s) { return s.v; }); return Math.max.apply(null, v) - Math.min.apply(null, v) < 0.05; }

  /* ---------- rendering ---------- */
  function renderTabs() {
    var t = tomorrowSlots();
    $("ep-tabs").innerHTML =
      '<button type="button" class="ep-tab" data-day="today" aria-pressed="' + (state.selected === "today") + '">Today, ' + dayLabel(state.todayKey || dayKey(new Date())) + "</button>" +
      '<button type="button" class="ep-tab" data-day="tomorrow" aria-pressed="' + (state.selected === "tomorrow") + '"' + (t ? "" : " disabled") + ">" +
      (t ? "Tomorrow, " + dayLabel(state.tomKey) : "Tomorrow (not published yet)") + "</button>";
  }
  function renderStatus() {
    var bits = [];
    if (state.loading) bits.push("Getting the latest prices…");
    else if (state.fetchedAt) bits.push("Updated at " + timeLabel(state.fetchedAt) + " UK time.");
    if (state.error && selectedSlots()) bits.push("<strong>Couldn’t refresh just now, so these are the last prices we got.</strong> " + esc(state.error));
    bits.push('<button class="ep-link" id="ep-reload" type="button">Refresh now</button>');
    $("ep-status").innerHTML = bits.map(function (b) { return "<span>" + b + "</span>"; }).join("");
  }
  function renderHero(slots) {
    var hero = $("ep-hero");
    hero.className = "ep-hero";
    lastWin = null;
    if (!slots && state.error) {
      hero.className = "ep-msg";
      hero.innerHTML = "<strong>Prices couldn’t be loaded.</strong><p>" + esc(state.error) + "</p>";
      return;
    }
    if (!slots) {
      hero.innerHTML = state.loading && !state.fetchedAt
        ? "<div><h3>Getting prices…</h3><p>Asking Octopus for the latest half-hourly prices.</p></div>"
        : "<div><h3>Waiting for prices…</h3><p>Octopus hasn’t published prices for this day yet. For Agile Octopus, Octopus says the next day’s prices usually appear between 4pm and 8pm, often nearer 4pm. This page checks again every few minutes.</p></div>";
      return;
    }
    var isToday = state.selected === "today";
    var now = isToday ? new Date() : null;
    var n = S.hours * 2;
    var win = bestWindow(slots, n, now) || bestWindow(slots, Math.min(n, slots.length), null);
    var dayAvg = mean(slots.map(function (s) { return s.v; }));
    if (isFlat(slots)) {
      hero.innerHTML = "<div><h3>This tariff pays the same all day</h3><p>It pays " + pence(dayAvg) + " per kWh whenever you export, so there is no highest-paying window to find. Choose a half-hourly tariff such as Agile Outgoing in the settings to compare times of day.</p></div>";
      return;
    }
    if (!win) { hero.innerHTML = "<div><h3>No full window left today</h3><p>Check tomorrow’s prices once Octopus has published them.</p></div>"; return; }
    var when = isToday ? "today" : "tomorrow";
    var ratio = dayAvg > 0 ? win.avg / dayAvg : 0;
    var line = "That averages " + pence(win.avg) + " per kWh";
    line += ratio >= 1.15 ? ", about " + ratio.toFixed(1) + " times the day’s average of " + pence(dayAvg) + "." : ". The day’s average is " + pence(dayAvg) + ", so prices are fairly flat and timing matters less.";
    var hours = n / 2;
    var usable = S.usable * (1 - S.reserve / 100);
    var cap = S.limit * hours;
    var energy = Math.max(0, Math.min(usable, cap));
    var earn = energy * win.avg / 100;
    var refill = energy / EFFICIENCY * S.importRate / 100;
    var net = earn - refill;
    var limitedBy = usable <= cap ? "the size of the battery (after the reserve)" : "the " + S.limit + " kW export limit";
    var earnHtml = "<h3>A rough estimate for the settings below</h3><dl>" +
      '<div class="ep-row"><dt>Energy sent to the grid</dt><dd>' + energy.toFixed(1) + " kWh</dd></div>" +
      '<div class="ep-row"><dt>Estimated export income</dt><dd>' + pounds(earn) + "</dd></div>" +
      '<div class="ep-row"><dt>Estimated cost to refill</dt><dd>' + pounds(refill) + "</dd></div>" +
      '<div class="ep-row"><dt>Estimated difference</dt><dd>' + (net < 0 ? "−" : "") + pounds(net) + "</dd></div></dl>";
    if (net <= 0) earnHtml += '<p class="ep-bad">On these figures, refilling the battery would cost as much as the export earns.</p>';
    earnHtml += '<p class="ep-fine">Limited by ' + limitedBy + ". Solar power that would otherwise be exported or wasted is not counted as a cost here.</p>";
    var seg = [1, 2, 3, 4].map(function (h) { return '<button type="button" data-hours="' + h + '" aria-pressed="' + (S.hours === h) + '">' + h + (h === 1 ? " hour" : " hours") + "</button>"; }).join("");
    hero.innerHTML =
      '<div><div class="ep-seg"><span>Window length</span>' + seg + "</div>" +
      "<h3>Highest-paying " + hours + (hours === 1 ? " hour " : " hours ") + when + ": " + timeLabel(win.from) + " to " + timeLabel(win.to) + "</h3>" +
      "<p>" + line + "</p></div>" +
      '<div class="ep-earn">' + earnHtml + "</div>";
    lastWin = win;
  }
  function niceStep(raw) { var steps = [2, 5, 10, 20, 25, 50, 100, 200]; for (var i = 0; i < steps.length; i++) if (steps[i] >= raw) return steps[i]; return 200; }

  function renderChart(slots) {
    var box = $("ep-chartbox");
    chartApi = null;
    if (!slots) { box.innerHTML = '<p class="hint">No prices to show yet.</p>'; return; }
    var W = Math.max(280, Math.round(box.clientWidth || 600)), H = W < 520 ? 250 : 300;
    var L = 40, R = 6, T = 14, B = 28, pw = W - L - R, ph = H - T - B;
    var vs = slots.map(function (s) { return s.v; });
    var hi = Math.max(10, Math.max.apply(null, vs) * 1.1), lo = Math.min(0, Math.min.apply(null, vs));
    var y = function (v) { return T + ph * (1 - (v - lo) / (hi - lo)); };
    var nb = Math.max(48, slots.length), bw = pw / nb, p75 = quantile(vs, 0.75);
    var win = lastWin, isToday = state.selected === "today", now = new Date();
    var out = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Bar chart of the export price for each half hour. The same prices are in the table below.">';
    var step = niceStep((hi - lo) / 4);
    for (var g = Math.ceil(lo / step) * step; g <= hi; g += step) {
      out += '<line class="ep-grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(g) + '" y2="' + y(g) + '"/><text x="' + (L - 6) + '" y="' + (y(g) + 4) + '" text-anchor="end">' + g + "p</text>";
    }
    slots.forEach(function (s, i) {
      var inWin = win && s.from >= win.from && s.to <= win.to;
      var cls = inWin ? "win" : (s.v >= p75 ? "hi" : "lo");
      var top = y(Math.max(s.v, 0)), h = Math.max(2, Math.abs(y(s.v) - y(0)));
      out += '<rect class="ep-b ' + cls + '" data-i="' + i + '" x="' + (L + i * bw + 0.5) + '" y="' + top + '" width="' + Math.max(1, bw - 1) + '" height="' + h + '" rx="1.5"/>';
      var t = hm(s.from);
      if (t.m === 0 && t.h % 6 === 0) {
        var lab = t.h === 0 ? "12am" : t.h === 12 ? "12pm" : (t.h % 12) + (t.h < 12 ? "am" : "pm");
        out += '<text x="' + (L + i * bw) + '" y="' + (H - 8) + '" text-anchor="middle">' + lab + "</text>";
      }
    });
    if (isToday) {
      for (var k = 0; k < slots.length; k++) {
        if (slots[k].from <= now && now < slots[k].to) {
          var nx = L + (k + (now - slots[k].from) / (slots[k].to - slots[k].from)) * bw;
          out += '<line class="ep-now" x1="' + nx + '" x2="' + nx + '" y1="' + T + '" y2="' + (T + ph) + '"/><text class="ep-nowt" x="' + nx + '" y="' + (T + 10) + '" text-anchor="' + (nx > W - 50 ? "end" : "start") + '" dx="' + (nx > W - 50 ? -5 : 5) + '">now</text>';
          break;
        }
      }
    }
    out += '</svg><div class="ep-tip" id="ep-tip" role="status"></div>';
    box.innerHTML = out;
    var tip = $("ep-tip"), active = null;
    function hide() { tip.style.display = "none"; if (active) { active.classList.remove("on"); active = null; } }
    function show(e) {
      var sv = box.firstChild, r = sv.getBoundingClientRect();
      var i = Math.floor(((e.clientX - r.left) * (W / r.width) - L) / bw);
      if (i < 0 || i >= slots.length) { hide(); return; }
      var bar = sv.querySelector('rect[data-i="' + i + '"]');
      if (active !== bar) { if (active) active.classList.remove("on"); active = bar; bar.classList.add("on"); }
      var s = slots[i];
      tip.textContent = timeLabel(s.from) + " to " + timeLabel(s.to) + ": " + pence(s.v) + " per kWh";
      var cx = (L + i * bw + bw / 2) * (r.width / W);
      tip.style.display = "block";
      var half = tip.offsetWidth / 2 + 4;
      tip.style.left = Math.min(Math.max(cx, half), box.clientWidth - half) + "px";
      tip.style.top = Math.max(0, y(Math.max(s.v, 0)) * (r.height / H)) + "px";
    }
    box.onpointerover = function (e) { if (e.pointerType === "mouse") show(e); };
    box.onpointermove = show;
    box.onpointerdown = show;
    box.onpointerleave = function (e) { if (e.pointerType !== "touch") hide(); };
    chartApi = { hide: hide, width: W };
  }
  function renderList(slots) {
    var ul = $("ep-best");
    if (!slots) { ul.innerHTML = ""; $("ep-listlead").textContent = "No prices to list yet."; return; }
    var isToday = state.selected === "today", now = new Date();
    if (isFlat(slots)) { ul.innerHTML = ""; $("ep-listlead").textContent = "Every half hour pays the same on this tariff, so there is nothing to rank."; return; }
    var c = slots.filter(function (s) { return !isToday || s.to > now; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 5);
    $("ep-listlead").textContent = isToday ? "The five highest prices still to come today." : "The five highest prices tomorrow, highest first.";
    ul.innerHTML = c.map(function (s) { return "<li><span>" + timeLabel(s.from) + " to " + timeLabel(s.to) + "</span><b>" + pence(s.v) + " per kWh</b></li>"; }).join("");
  }
  function renderTable(slots) {
    var el = $("ep-table");
    if (!slots) { el.innerHTML = ""; return; }
    el.innerHTML = '<div class="table-scroll"><table><caption class="sr">Export price for each half hour</caption><thead><tr><th scope="col">Half hour (UK time)</th><th scope="col">Price (p per kWh)</th></tr></thead><tbody>' +
      slots.map(function (s) { return "<tr><td>" + timeLabel(s.from) + " to " + timeLabel(s.to) + "</td><td>" + s.v.toFixed(2) + "</td></tr>"; }).join("") + "</tbody></table></div>";
  }
  function render() {
    $("ep-sub").textContent = "Prices for " + productName() + " in " + REGIONS[S.region] + " (region " + S.region + ").";
    renderTabs(); renderStatus();
    var slots = selectedSlots();
    renderHero(slots); renderChart(slots); renderList(slots); renderTable(slots);
  }

  /* ---------- events ---------- */
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-day]");
    if (t && !t.disabled) { state.selected = t.dataset.day; state.userChose = true; render(); var b = document.querySelector('[data-day="' + t.dataset.day + '"]'); if (b) b.focus(); return; }
    var h = e.target.closest("[data-hours]");
    if (h) { S.hours = +h.dataset.hours; saveSettings(); render(); var hb = document.querySelector('[data-hours="' + S.hours + '"]'); if (hb) hb.focus(); return; }
    if (e.target.closest("#ep-reload")) { refresh(); return; }
    if (chartApi && !e.target.closest("#ep-chartbox")) chartApi.hide();
  });
  var resizeT = 0;
  window.addEventListener("resize", function () {
    clearTimeout(resizeT);
    resizeT = setTimeout(function () { var box = $("ep-chartbox"); if (chartApi && Math.abs(box.clientWidth - chartApi.width) > 2) renderChart(selectedSlots()); }, 150);
  });

  var numFields = ["usable", "reserve", "limit", "importRate"];
  function syncInputs() {
    numFields.concat(["product", "region"]).forEach(function (f) { var el = $("ep-" + f); if (el) el.value = S[f]; });
  }
  (function initSettings() {
    $("ep-region").innerHTML = Object.keys(REGIONS).map(function (k) { return '<option value="' + k + '">' + k + " – " + REGIONS[k] + "</option>"; }).join("");
    syncInputs();
    if (!hadSaved) $("ep-settings").open = true;
    numFields.forEach(function (f) {
      $("ep-" + f).addEventListener("change", function () {
        var v = parseFloat($("ep-" + f).value);
        S[f] = isFinite(v) ? v : DEFAULTS[f];
        clamp(S); syncInputs(); saveSettings(); render();
      });
    });
    ["region", "product"].forEach(function (f) {
      $("ep-" + f).addEventListener("change", function () {
        S[f] = $("ep-" + f).value.trim(); saveSettings();
        state.days = {}; state.fetchedAt = null; state.error = null; state.userChose = false; render(); refresh();
      });
    });
  })();

  render();
  loadProducts().then(null, function () { fillProductSelect(); }).then(function () { render(); refresh(); });
})();
