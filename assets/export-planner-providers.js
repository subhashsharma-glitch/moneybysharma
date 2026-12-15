/* Export price planner: compare providers (MoneyBySharma). Information only: an illustration with stated assumptions, not advice.
   Pick a provider, pick one of its export tariffs, then see the half-hour prices (or the flat rate) and a rough battery estimate.
   Providers and their static tariffs come from data/export-tariffs.json; adapters in export-providers.js fetch live prices where a provider has a public API.
   Settings are saved in this browser only (localStorage); nothing is sent to MoneyBySharma. */
(function () {
  "use strict";
  var TZ = "Europe/London";
  var KEY = "mbs-export-planner-providers";
  var REGIONS = { A: "Eastern England", B: "East Midlands", C: "London", D: "Merseyside and North Wales", E: "West Midlands", F: "North East England", G: "North West England", H: "Southern England", J: "South East England", K: "South Wales", L: "South West England", M: "Yorkshire", N: "Southern Scotland", P: "Northern Scotland" };
  var DEFAULTS = { provider: "", tariffs: {}, region: "M", usable: 13.5, reserve: 20, limit: 5, importRate: 7, hours: 2 };
  var EFFICIENCY = 0.9; // an assumption, shown on the page
  var STALE_DAYS = 90;
  var $ = function (id) { return document.getElementById(id); };
  if (!$("epp-app") || !window.MBSExportProviders) return;
  var ADAPTERS = window.MBSExportProviders.adapters;

  var hadSaved = false;
  function loadSettings() {
    var s = {}, k;
    for (k in DEFAULTS) s[k] = DEFAULTS[k];
    s.tariffs = {};
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        hadSaved = true;
        var o = JSON.parse(raw);
        ["usable", "reserve", "limit", "importRate", "hours"].forEach(function (f) { if (typeof o[f] === "number" && isFinite(o[f])) s[f] = o[f]; });
        if (typeof o.region === "string" && REGIONS[o.region]) s.region = o.region;
        if (typeof o.provider === "string" && /^[a-z0-9-]{1,30}$/.test(o.provider)) s.provider = o.provider;
        if (o.tariffs && typeof o.tariffs === "object") Object.keys(o.tariffs).forEach(function (p) { if (typeof o.tariffs[p] === "string" && /^[A-Za-z0-9._-]{1,80}$/.test(o.tariffs[p])) s.tariffs[p] = o.tariffs[p]; });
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
  var state = { providers: [], provider: null, tariffs: null, tariffsError: null, tariffsLoading: false, tariff: null,
    days: {}, tomKey: "", todayKey: "", selected: "today", userChose: false, fetchedAt: null, error: null, loading: false, timer: null, seq: 0, listSeq: 0 };
  var lastWin = null, chartApi = null;

  /* ---------- time helpers (always UK time) ---------- */
  var fmtDay = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
  var fmtTime = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true });
  var fmtHM = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  var fmtLong = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
  var fmtFull = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
  function dayKey(d) { return fmtDay.format(d); }
  function addDays(key, n) { var p = key.split("-").map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2] + n)).toISOString().slice(0, 10); }
  function timeLabel(d) { return fmtTime.format(d).replace(":00", "").replace(/\s/g, "").toLowerCase(); }
  function hm(d) { var p = fmtHM.format(d).split(":").map(Number); return { h: p[0], m: p[1] }; }
  function dayLabel(key) { var p = key.split("-").map(Number); return fmtLong.format(new Date(Date.UTC(p[0], p[1] - 1, p[2], 12))); }
  function fullDate(key) { var p = key.split("-").map(Number); return fmtFull.format(new Date(Date.UTC(p[0], p[1] - 1, p[2], 12))); }
  function pence(v) { return (Math.round(v * 10) / 10).toFixed(1) + "p"; }
  function pounds(v) { return "£" + Math.abs(v).toFixed(2); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ext(url, text) { return '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(text) + "</a>"; }

  function adapter() { return state.provider ? ADAPTERS[state.provider.type] : null; }

  /* ---------- data and flow ---------- */
  function loadData() {
    var baked = $("epp-baked"), fallback = null;
    try { fallback = JSON.parse(baked.textContent); } catch (e) {}
    return fetch("data/export-tariffs.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function () { return fallback; });
  }
  function setProviders(d) {
    var list = (d && d.providers || []).filter(function (p) { return ADAPTERS[p.type]; });
    list.sort(function (a, b) { return a.name.localeCompare(b.name); });
    state.providers = list;
  }
  function selectProvider(id, keepTariff) {
    var p = state.providers.filter(function (x) { return x.id === id; })[0];
    clearTimeout(state.timer);
    state.seq++; state.listSeq++;
    state.provider = p || null; state.tariffs = null; state.tariffsError = null; state.tariff = null;
    state.days = {}; state.fetchedAt = null; state.error = null; state.loading = false; state.userChose = false; state.selected = "today";
    if (p) { S.provider = p.id; saveSettings(); }
    render();
    if (!p) return;
    var my = state.listSeq;
    state.tariffsLoading = true; renderTariffs();
    ADAPTERS[p.type].list(p).then(function (list) {
      if (my !== state.listSeq) return;
      state.tariffs = list; state.tariffsLoading = false;
      var saved = S.tariffs[p.id];
      var t = keepTariff !== false && saved ? list.filter(function (x) { return x.id === saved; })[0] : null;
      if (t) selectTariff(t.id); else render();
    }, function (e) {
      if (my !== state.listSeq) return;
      state.tariffsLoading = false; state.tariffsError = e.message || "Something went wrong."; render();
    });
  }
  function selectTariff(id) {
    var t = (state.tariffs || []).filter(function (x) { return x.id === id; })[0];
    if (!t) return;
    state.tariff = t; S.tariffs[state.provider.id] = t.id; saveSettings();
    state.days = {}; state.fetchedAt = null; state.error = null; state.userChose = false; state.selected = "today";
    render(); refresh();
  }
  function refresh() {
    if (!state.provider || !state.tariff) return Promise.resolve();
    var my = ++state.seq;
    state.loading = true; renderStatus();
    var now = Date.now(), range = { from: now - 36 * 36e5, to: now + 60 * 36e5 };
    return ADAPTERS[state.provider.type].slots(state.provider, state.tariff, S.region, range).then(function (slots) {
      if (my !== state.seq) return;
      var g = {};
      slots.forEach(function (s) { var k = dayKey(s.from); (g[k] = g[k] || []).push(s); });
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
    if (state.provider && state.provider.type === "static") return;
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
  function renderProviders() {
    $("epp-providers").innerHTML = state.providers.map(function (p) {
      return '<button type="button" class="ep-tab" data-provider="' + esc(p.id) + '" aria-pressed="' + (state.provider && state.provider.id === p.id) + '">' + esc(p.name) + "</button>";
    }).join("");
    var note = "";
    var p = state.provider;
    if (p) {
      note = "<p>" + esc(p.note || "") + "</p>";
      if (p.type === "static") {
        var age = (Date.now() - new Date(p.checked + "T12:00:00Z").getTime()) / 864e5;
        note += "<p><strong>Checked " + fullDate(p.checked) + " on " + esc(p.name) + "’s website.</strong> Source: " + ext(p.source_url, p.source_name) + ".";
        if (age > STALE_DAYS) note += " <strong>These rates were last checked more than " + STALE_DAYS + " days ago and may have changed. Check " + esc(p.name) + "’s website.</strong>";
        note += "</p>";
      } else {
        note += "<p>Source: " + ext(p.source_url, p.source_name) + ".</p>";
      }
    }
    $("epp-provnote").innerHTML = note;
  }
  function renderTariffs() {
    var box = $("epp-tariffs"), p = state.provider;
    if (!p) { box.innerHTML = '<p class="hint">Choose a provider above to see its export tariffs.</p>'; return; }
    if (state.tariffsLoading) { box.innerHTML = '<p class="hint">Getting ' + esc(p.name) + "’s export tariffs…</p>"; return; }
    if (state.tariffsError) {
      box.innerHTML = '<div class="ep-msg"><strong>The tariff list couldn’t be loaded.</strong><p>' + esc(state.tariffsError) + '</p><p><button class="ep-link" type="button" id="epp-retry">Try again</button></p></div>';
      return;
    }
    var list = state.tariffs || [];
    box.innerHTML = '<fieldset class="epp-fs"><legend>' + esc(p.name) + " export tariffs (" + list.length + ")</legend>" +
      '<div class="epp-list" role="radiogroup">' + list.map(function (t) {
        var on = state.tariff && state.tariff.id === t.id;
        return '<label class="epp-opt' + (on ? " on" : "") + '"><input type="radio" name="epp-tariff" value="' + esc(t.id) + '"' + (on ? " checked" : "") + '><span class="epp-name">' + esc(t.name) + '</span><span class="epp-meta">' + t.meta.map(esc).join(" · ") + "</span>" +
          (t.summary ? '<span class="epp-sum">' + esc(t.summary) + "</span>" : "") + "</label>";
      }).join("") + "</div></fieldset>";
  }
  function renderTabs() {
    var t = tomorrowSlots();
    $("epp-tabs").innerHTML =
      '<button type="button" class="ep-tab" data-day="today" aria-pressed="' + (state.selected === "today") + '">Today, ' + dayLabel(state.todayKey || dayKey(new Date())) + "</button>" +
      '<button type="button" class="ep-tab" data-day="tomorrow" aria-pressed="' + (state.selected === "tomorrow") + '"' + (t ? "" : " disabled") + ">" +
      (t ? "Tomorrow, " + dayLabel(state.tomKey) : "Tomorrow (not published yet)") + "</button>";
  }
  function renderStatus() {
    var bits = [], p = state.provider;
    if (p && p.type === "static") {
      bits.push("Rates checked " + fullDate(p.checked) + " on " + esc(p.name) + "’s website.");
    } else {
      if (state.loading) bits.push("Getting the latest prices…");
      else if (state.fetchedAt) bits.push("Updated at " + timeLabel(state.fetchedAt) + " UK time.");
      if (state.error && selectedSlots()) bits.push("<strong>Couldn’t refresh just now, so these are the last prices we got.</strong> " + esc(state.error));
      bits.push('<button class="ep-link" id="epp-reload" type="button">Refresh now</button>');
    }
    $("epp-status").innerHTML = bits.map(function (b) { return "<span>" + b + "</span>"; }).join("");
  }
  function renderHero(slots) {
    var hero = $("epp-hero");
    hero.className = "ep-hero";
    lastWin = null;
    if (!slots && state.error) {
      hero.className = "ep-msg";
      hero.innerHTML = '<strong>Prices couldn’t be loaded.</strong><p>' + esc(state.error) + '</p><p><button class="ep-link" type="button" id="epp-reload2">Try again</button></p>';
      return;
    }
    if (!slots) {
      hero.innerHTML = state.loading && !state.fetchedAt
        ? "<div><h3>Getting prices…</h3><p>Asking the provider for the latest prices.</p></div>"
        : "<div><h3>Waiting for prices…</h3><p>The provider hasn’t published prices for this day yet. For Agile Octopus, Octopus says the next day’s prices usually appear between 4pm and 8pm, often nearer 4pm. This page checks again every few minutes.</p></div>";
      return;
    }
    var isToday = state.selected === "today";
    var now = isToday ? new Date() : null;
    var n = S.hours * 2;
    var win = bestWindow(slots, n, now) || bestWindow(slots, Math.min(n, slots.length), null);
    var dayAvg = mean(slots.map(function (s) { return s.v; }));
    if (isFlat(slots)) {
      hero.innerHTML = "<div><h3>This tariff pays the same all day</h3><p>" + esc(state.provider.name) + " lists " + pence(dayAvg) + " per kWh for every half hour, so there is no highest-paying window to find. Time-varying tariffs, such as Agile Outgoing from Octopus Energy, are the ones where timing matters.</p></div>";
      return;
    }
    if (!win) { hero.innerHTML = "<div><h3>No full window left today</h3><p>Check tomorrow’s prices once they have been published.</p></div>"; return; }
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
    var box = $("epp-chartbox");
    chartApi = null;
    if (!slots) { box.innerHTML = '<p class="hint">No prices to show yet.</p>'; return; }
    var flat = isFlat(slots);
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
      var cls = flat ? "lo" : (inWin ? "win" : (s.v >= p75 ? "hi" : "lo"));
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
    out += '</svg><div class="ep-tip" id="epp-tip" role="status"></div>';
    box.innerHTML = out;
    var tip = $("epp-tip"), active = null;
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
    var card = $("epp-listcard"), ul = $("epp-best");
    if (!slots || isFlat(slots)) { card.hidden = true; ul.innerHTML = ""; return; }
    card.hidden = false;
    var isToday = state.selected === "today", now = new Date();
    var c = slots.filter(function (s) { return !isToday || s.to > now; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 5);
    $("epp-listlead").textContent = isToday ? "The five highest prices still to come today." : "The five highest prices tomorrow, highest first.";
    ul.innerHTML = c.map(function (s) { return "<li><span>" + timeLabel(s.from) + " to " + timeLabel(s.to) + "</span><b>" + pence(s.v) + " per kWh</b></li>"; }).join("");
  }
  function renderTable(slots) {
    var el = $("epp-table");
    if (!slots) { el.innerHTML = ""; return; }
    el.innerHTML = '<div class="table-scroll"><table><caption class="sr">Export price for each half hour</caption><thead><tr><th scope="col">Half hour (UK time)</th><th scope="col">Price (p per kWh)</th></tr></thead><tbody>' +
      slots.map(function (s) { return "<tr><td>" + timeLabel(s.from) + " to " + timeLabel(s.to) + "</td><td>" + s.v.toFixed(2) + "</td></tr>"; }).join("") + "</tbody></table></div>";
  }
  function renderInfo() {
    var el = $("epp-info"), t = state.tariff, p = state.provider;
    if (!t) { el.innerHTML = ""; return; }
    var h = "<h3>About this tariff</h3>";
    if (p.type === "static") {
      var r = t.raw;
      h += "<p><strong>" + esc(t.name) + "</strong> from " + esc(p.name) + ": " + (r.bands && r.bands.length ? "rates change by time of day" : r.rate_p_per_kwh + "p per kWh") + ". " + esc(r.price_note || "") + "</p>";
      h += '<p class="epp-h">Who can join, according to ' + esc(p.name) + ":</p><ul>" + (r.eligibility || []).map(function (e) { return "<li>" + esc(e) + "</li>"; }).join("") + "</ul>";
      h += '<p class="hint">Checked ' + fullDate(r.checked) + " on " + esc(p.name) + "’s website: " + ext(r.rate_source_url || r.source_url, "the page with this rate") + ", " + ext(r.terms_url, "the terms (PDF)") + " and " + ext(r.eligibility_url, "the eligibility page") + ". Rates and rules can change, so check them before you rely on them.</p>";
    } else {
      h += "<p><strong>" + esc(t.name) + "</strong> from " + esc(p.name) + (t.meta.length ? " (" + esc(t.meta.join(", ").toLowerCase()) + ")" : "") + ". " + esc(t.summary) + "</p>";
      h += '<p class="hint">Description and prices come live from Octopus’s public API. For joining rules, see ' + ext("https://octopus.energy/smart/outgoing/", "Octopus’s Outgoing Octopus page") + ". You need an export MPAN and a smart meter, and not every import tariff pairs with every export tariff.</p>";
    }
    el.innerHTML = h;
  }
  function render() {
    var p = state.provider, t = state.tariff, ad = adapter();
    renderProviders(); renderTariffs();
    $("epp-results").hidden = !t;
    $("epp-region-row").hidden = !(ad && ad.usesRegion);
    $("epp-region-note").hidden = !(p && !(ad && ad.usesRegion));
    if (p && !(ad && ad.usesRegion)) $("epp-region-note").textContent = p.name + "’s export rates don’t vary by region, so there is no region to choose.";
    if (!t) { chartApi = null; return; }
    $("epp-sub").textContent = "Prices for " + t.name + " from " + p.name + (ad.usesRegion ? " in " + REGIONS[S.region] + " (region " + S.region + ")." : ".");
    renderTabs(); renderStatus();
    var slots = selectedSlots();
    renderHero(slots); renderChart(slots); renderList(slots); renderTable(slots); renderInfo();
  }

  /* ---------- events ---------- */
  document.addEventListener("click", function (e) {
    var pv = e.target.closest("[data-provider]");
    if (pv) { selectProvider(pv.dataset.provider, true); var pb = document.querySelector('[data-provider="' + pv.dataset.provider + '"]'); if (pb) pb.focus(); return; }
    var t = e.target.closest("[data-day]");
    if (t && !t.disabled) { state.selected = t.dataset.day; state.userChose = true; render(); var b = document.querySelector('[data-day="' + t.dataset.day + '"]'); if (b) b.focus(); return; }
    var h = e.target.closest("[data-hours]");
    if (h) { S.hours = +h.dataset.hours; saveSettings(); render(); var hb = document.querySelector('[data-hours="' + S.hours + '"]'); if (hb) hb.focus(); return; }
    if (e.target.closest("#epp-reload") || e.target.closest("#epp-reload2")) { refresh(); return; }
    if (e.target.closest("#epp-retry")) { selectProvider(state.provider.id, true); return; }
    if (chartApi && !e.target.closest("#epp-chartbox")) chartApi.hide();
  });
  document.addEventListener("change", function (e) {
    if (e.target && e.target.name === "epp-tariff") { selectTariff(e.target.value); var rb = document.querySelector('input[name="epp-tariff"]:checked'); if (rb) rb.focus({ preventScroll: true }); }
  });
  var resizeT = 0;
  window.addEventListener("resize", function () {
    clearTimeout(resizeT);
    resizeT = setTimeout(function () { var box = $("epp-chartbox"); if (chartApi && Math.abs(box.clientWidth - chartApi.width) > 2) renderChart(selectedSlots()); }, 150);
  });

  var numFields = ["usable", "reserve", "limit", "importRate"];
  function syncInputs() {
    numFields.concat(["region"]).forEach(function (f) { var el = $("epp-" + f); if (el) el.value = S[f]; });
  }
  function initSettings() {
    $("epp-region").innerHTML = Object.keys(REGIONS).map(function (k) { return '<option value="' + k + '">' + k + " – " + REGIONS[k] + "</option>"; }).join("");
    syncInputs();
    if (!hadSaved) $("epp-settings").open = true;
    numFields.forEach(function (f) {
      $("epp-" + f).addEventListener("change", function () {
        var v = parseFloat($("epp-" + f).value);
        S[f] = isFinite(v) ? v : DEFAULTS[f];
        clamp(S); syncInputs(); saveSettings(); render();
      });
    });
    $("epp-region").addEventListener("change", function () {
      S.region = $("epp-region").value; saveSettings();
      state.days = {}; state.fetchedAt = null; state.error = null; state.userChose = false; render(); refresh();
    });
  }

  initSettings();
  loadData().then(function (d) {
    setProviders(d);
    if (!state.providers.length) { $("epp-providers").innerHTML = '<p class="ep-msg">The provider list couldn’t be loaded. Try again later.</p>'; return; }
    var want = S.provider && state.providers.some(function (p) { return p.id === S.provider; }) ? S.provider : "";
    if (want) selectProvider(want, true); else render();
  });
})();
