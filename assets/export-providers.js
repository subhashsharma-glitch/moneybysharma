/* Export provider adapters (MoneyBySharma). Information only.
   Each provider in data/export-tariffs.json has a type. An adapter for that type knows how to
     list(provider)                      -> Promise<tariff[]>  (the provider's export tariffs)
     slots(provider, tariff, region, r)  -> Promise<slot[]>    (half-hour slots {from, to, v} in p per kWh for the range r = {from, to} in ms)
   To add a provider: add it to data/export-tariffs.json. If it has a public API, add an adapter here and give the provider that type;
   if not, use type "static" and list its tariffs (with source URL and date checked) in the JSON. */
(function () {
  "use strict";
  var STEP = 18e5, TZ = "Europe/London";
  var fmtHM = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

  function getJSON(url, what) {
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 20000) : 0;
    return fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) {
      clearTimeout(timer);
      if (!r.ok) throw new Error(what + " (the provider replied with error " + r.status + ").");
      return r.json();
    }, function () {
      clearTimeout(timer);
      var err = new Error("Could not reach the provider's service. Check your internet connection, then try again."); err.network = true; throw err;
    });
  }
  function iso(ms) { return new Date(ms).toISOString().replace(/\.\d+Z$/, "Z"); }

  /* ---------- static providers: rates listed in data/export-tariffs.json ---------- */
  function minutes(s) { var p = String(s).split(":"); return (+p[0]) * 60 + (+p[1] || 0); }
  function bandRate(bands, d) {
    var p = fmtHM.format(d).split(":"), m = (+p[0]) * 60 + (+p[1]);
    for (var i = 0; i < bands.length; i++) {
      var f = minutes(bands[i].from), t = minutes(bands[i].to);
      if (t === 0) t = 1440;
      if (f < t ? (m >= f && m < t) : (m >= f || m < t)) return bands[i].p;
    }
    return null;
  }
  var staticAdapter = {
    usesRegion: false,
    list: function (provider) {
      return Promise.resolve(provider.tariffs.map(function (t) {
        var rate = t.bands && t.bands.length ? "Rates change by time of day" : t.rate_p_per_kwh + "p per kWh";
        var meta = [rate];
        if (t.term_months) meta.push(t.term_months + " months");
        if (t.variable) meta.push("Variable");
        return { id: t.id, name: t.name, summary: t.summary || rate, meta: meta, raw: t };
      }));
    },
    slots: function (provider, tariff, region, r) {
      var t = tariff.raw, out = [];
      for (var ms = Math.ceil(r.from / STEP) * STEP; ms < r.to; ms += STEP) {
        var d = new Date(ms), v = t.bands && t.bands.length ? bandRate(t.bands, d) : t.rate_p_per_kwh;
        if (v === null) continue;
        out.push({ from: d, to: new Date(ms + STEP), v: v });
      }
      return Promise.resolve(out);
    }
  };

  /* ---------- Octopus Energy: public API ---------- */
  var octopusAdapter = {
    usesRegion: true,
    list: function (provider) {
      var API = provider.api, all = [];
      function page(url) {
        return getJSON(url, "Could not load the list of export tariffs").then(function (j) {
          all = all.concat(j.results || []);
          return j.next && all.length < 1500 ? page(j.next) : null;
        });
      }
      return page(API + "/products/?is_business=false&page_size=100").then(function () {
        var now = Date.now();
        var list = all.filter(function (p) {
          return p.direction === "EXPORT" && (!provider.brand || p.brand === provider.brand) &&
            (!p.available_to || new Date(p.available_to) > now) && (!p.available_from || new Date(p.available_from) <= now);
        }).sort(function (a, b) { return (a.display_name || a.code).localeCompare(b.display_name || b.code) || String(a.available_from).localeCompare(String(b.available_from)); });
        if (!list.length) throw new Error("Octopus's list shows no export tariffs right now.");
        var names = {};
        list.forEach(function (p) { var n = p.display_name || p.full_name || p.code; names[n] = (names[n] || 0) + 1; });
        return list.map(function (p) {
          var n = p.display_name || p.full_name || p.code;
          var meta = [p.is_variable ? "Variable" : "Fixed"];
          if (p.term) meta.push(p.term + " months");
          if (p.is_restricted) meta.push("Octopus marks this tariff as restricted");
          return { id: p.code, name: names[n] > 1 ? n + " (" + p.code + ")" : n, summary: p.description || "", meta: meta, raw: p };
        });
      });
    },
    slots: function (provider, tariff, region, r) {
      var API = provider.api;
      return getJSON(API + "/products/" + encodeURIComponent(tariff.id) + "/", "Could not load this tariff").then(function (detail) {
        var reg = (detail.single_register_electricity_tariffs || {})["_" + region];
        if (!reg) throw new Error("This tariff doesn’t publish simple unit rates for the region you chose. Try another tariff or region.");
        var t = reg.code ? reg : (reg.direct_debit_monthly || reg.direct_debit_quarterly || reg[Object.keys(reg)[0]]);
        var base = API + "/products/" + encodeURIComponent(tariff.id) + "/electricity-tariffs/" + encodeURIComponent(t.code) + "/standard-unit-rates/?page_size=250";
        return getJSON(base + "&period_from=" + iso(r.from) + "&period_to=" + iso(r.to), "Could not load the prices").then(function (j) {
          var rows = j.results || [];
          if (rows.length) return rows;
          return getJSON(base, "Could not load the prices").then(function (j2) { return j2.results || []; }, function () { return []; });
        });
      }).then(function (rows) {
        var map = {};
        rows.slice().sort(function (a, b) { return new Date(a.valid_from) - new Date(b.valid_from); }).forEach(function (x) {
          var f = new Date(x.valid_from).getTime(), e = x.valid_to ? new Date(x.valid_to).getTime() : r.to;
          var a = Math.ceil(Math.max(f, r.from) / STEP) * STEP, b = Math.min(e, r.to);
          for (var t = a; t < b; t += STEP) map[t] = x.value_inc_vat;
        });
        return Object.keys(map).map(Number).sort(function (x, y) { return x - y; }).map(function (t) { return { from: new Date(t), to: new Date(t + STEP), v: map[t] }; });
      });
    }
  };

  window.MBSExportProviders = { adapters: { "static": staticAdapter, "octopus-api": octopusAdapter } };
})();
