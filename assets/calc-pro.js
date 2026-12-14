/* MoneyBySharma calculator pages: layout, charts (inline SVG), tables, link and print.
   The sums come from calc.js (MBSCalc), calc-ui7.js (MBSPay) and the same rules as the guide calculators. No tracking, no external libraries. */
(function () {
  "use strict";
  var root = document.querySelector("[data-cp]");
  if (!root) return;
  var KEY = root.getAttribute("data-cp"), C = window.MBSCalc || {}, form = document.getElementById("cp-form");
  var COL = { teal: "#0f4c45", teal2: "#176b60", accent: "#d9822b", soft: "#7fb3a9", grey: "#8a9a97", line: "#dfe5e2", ink: "#14211f", muted: "#4a5a57", red: "#a6462b", gold: "#b98a1e" };
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function money(v, dp) { var t = window.gbp(Math.abs(v), dp == null ? 2 : dp); return v < 0 && t !== window.gbp(0, dp == null ? 2 : dp) ? "\u2212" + t : t; }
  function m0(v) { return money(v, 0); }
  function neg(x) { return (x > 0 ? "\u2212" : "") + money(x); }
  function p1(x) { return (Math.round(x * 10) / 10).toFixed(1); }
  function pctTxt(x, dp) { return (+x).toFixed(dp == null ? 1 : dp).replace(/\.0+$/, "") + "%"; }
  function kfmt(v) { var a = Math.abs(v); return (v < 0 ? "\u2212" : "") + (a >= 1e6 ? "£" + (a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + "m" : a >= 1e3 ? "£" + (a < 1e5 && Math.abs(a / 1e3 - Math.round(a / 1e3)) > 0.05 ? (a / 1e3).toFixed(1) : Math.round(a / 1e3)) + "k" : "£" + Math.round(a)); }
  function uniqSort(a) { var o = []; a.forEach(function (x) { x = Math.round(x * 1000) / 1000; if (o.indexOf(x) < 0) o.push(x); }); return o.sort(function (p, q) { return p - q; }); }

  /* ---------- inputs: defaults, URL state, reset ---------- */
  var fields = [].slice.call(form.querySelectorAll("input,select")).filter(function (e) { return e.id; });
  var DEF = {};
  fields.forEach(function (e) { DEF[e.id] = e.value; });
  function qname(id) { return id.replace(/^[a-z]+-/, ""); }
  (function () {
    var q = new URLSearchParams(location.search);
    fields.forEach(function (e) { if (e.hasAttribute("data-noq")) return; var v = q.get(qname(e.id)); if (v === null) return;
      if (e.tagName === "SELECT") { if ([].some.call(e.options, function (o) { return o.value === v; })) e.value = v; }
      else if (e.type === "date" ? /^\d{4}-\d{2}-\d{2}$/.test(v) : isFinite(parseFloat(v))) { e.value = v; } });
  })();
  function getter(src) { return { s: function (id) { return src ? src[id] : $(id).value; }, n: function (id) { return parseFloat(src ? src[id] : $(id).value); } }; }

  /* ---------- SVG charts ---------- */
  var NS = "http://www.w3.org/2000/svg";
  function svgEl(w, h, label) { return '<svg xmlns="' + NS + '" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + esc(label) + '" focusable="false">'; }
  function niceStep(v) { if (!(v > 0)) return 1; var p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
  function niceMax(v) { if (!(v > 0)) return 1; var st = niceStep(v / 4); return Math.ceil(v / st - 1e-9) * st; }
  function gridN(lo, hi) { var st = niceStep((hi - lo) / 4); return Math.max(1, Math.round((hi - lo) / st)); }
  function tx(x, y, s, o) { o = o || {}; return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" font-size="' + (o.size || 12) + '" fill="' + (o.fill || COL.muted) + '" text-anchor="' + (o.anchor || "start") + '"' + (o.weight ? ' font-weight="' + o.weight + '"' : "") + ">" + esc(s) + "</text>"; }
  // series: [{name, color, dash, width, pts:[[x,y]]}], opt: {xFmt, yFmt, label, marker:{x,label}, hline:{y,label,color}}
  function lineChart(el, series, opt) {
    var w = Math.max(280, el.clientWidth || 600), narrow = w < 520, h = narrow ? 250 : 300;
    var pl = narrow ? 50 : 62, pr = 14, pt = 14, pb = 30, iw = w - pl - pr, ih = h - pt - pb;
    var xs = [], ys = [0];
    series.forEach(function (s) { s.pts.forEach(function (p) { xs.push(p[0]); ys.push(p[1]); }); });
    if (opt.hline) ys.push(opt.hline.y);
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs); if (x1 === x0) x1 = x0 + 1;
    var ymin = Math.min.apply(null, ys), ymax = niceMax(Math.max.apply(null, ys));
    if (ymin < 0) ymin = -niceMax(-ymin); else ymin = 0;
    function X(v) { return pl + iw * (v - x0) / (x1 - x0); }
    function Y(v) { return pt + ih * (1 - (v - ymin) / (ymax - ymin)); }
    var o = svgEl(w, h, opt.label);
    for (var gn = gridN(ymin, ymax), i = 0; i <= gn; i++) { var gv = ymin + (ymax - ymin) * i / gn, gy = Y(gv); o += '<line x1="' + pl + '" x2="' + (w - pr) + '" y1="' + gy.toFixed(1) + '" y2="' + gy.toFixed(1) + '" stroke="' + COL.line + '"/>' + tx(pl - 6, gy + 4, opt.yFmt(gv), { anchor: "end", size: narrow ? 11 : 12 }); }
    var span = x1 - x0, tick = Math.max(1, Math.ceil(span / (narrow ? 5 : 9))), nice = [1, 2, 5, 10, 12, 20, 24, 25, 50, 100]; for (var k = 0; k < nice.length; k++) if (nice[k] >= tick) { tick = nice[k]; break; }
    for (var t = Math.ceil(x0 / tick) * tick; t <= x1 + 1e-9; t += tick) o += tx(X(t), h - 9, opt.xFmt(t), { anchor: "middle", size: narrow ? 11 : 12 });
    if (opt.hline) { var hy = Y(opt.hline.y); o += '<line x1="' + pl + '" x2="' + (w - pr) + '" y1="' + hy.toFixed(1) + '" y2="' + hy.toFixed(1) + '" stroke="' + (opt.hline.color || COL.red) + '" stroke-width="2" stroke-dasharray="6 4"/>' + tx(w - pr - 4, hy - 6, opt.hline.label, { anchor: "end", fill: opt.hline.color || COL.red, size: 12, weight: 600 }); }
    series.forEach(function (s) {
      if (!s.pts.length) return;
      var d = s.pts.map(function (p, j) { return (j ? "L" : "M") + X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1); }).join(" ");
      if (s.fill) o += '<path d="' + d + " L" + X(s.pts[s.pts.length - 1][0]).toFixed(1) + " " + Y(Math.max(0, ymin)).toFixed(1) + " L" + X(s.pts[0][0]).toFixed(1) + " " + Y(Math.max(0, ymin)).toFixed(1) + ' Z" fill="' + s.color + '" fill-opacity=".10"/>';
      o += '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="' + (s.width || 2.5) + '" stroke-linejoin="round" stroke-linecap="round"' + (s.dash ? ' stroke-dasharray="' + s.dash + '"' : "") + "/>";
    });
    if (opt.marker && isFinite(opt.marker.x) && opt.marker.x >= x0 && opt.marker.x <= x1) { var mx = X(opt.marker.x); o += '<line x1="' + mx.toFixed(1) + '" x2="' + mx.toFixed(1) + '" y1="' + pt + '" y2="' + (h - pb) + '" stroke="' + COL.accent + '" stroke-width="1.5"/>' + tx(Math.min(mx + 5, w - pr - 4), pt + 12, opt.marker.label, { anchor: mx > w - 140 ? "end" : "start", fill: "#8a4b00", weight: 600 }); }
    el.innerHTML = o + "</svg>";
  }
  // bars: [{label, values:[v..], hi}], opt: {names:[..], colors:[..], yFmt, label}
  function barChart(el, bars, opt) {
    var w = Math.max(280, el.clientWidth || 600), narrow = w < 520, h = narrow ? 250 : 290, pl = narrow ? 46 : 58, pr = 10, pt = 22, pb = narrow ? 40 : 34, iw = w - pl - pr, ih = h - pt - pb;
    var all = [0]; bars.forEach(function (b) { all = all.concat(b.values); });
    var ymax = niceMax(Math.max.apply(null, all)), ymin = Math.min.apply(null, all) < 0 ? -niceMax(-Math.min.apply(null, all)) : 0;
    function Y(v) { return pt + ih * (1 - (v - ymin) / (ymax - ymin)); }
    var o = svgEl(w, h, opt.label), n = bars.length, gw = iw / n, sv = bars[0].values.length, bw = Math.min(70, gw * 0.72 / sv);
    for (var gn = gridN(ymin, ymax), i = 0; i <= gn; i++) { var gv = ymin + (ymax - ymin) * i / gn, gy = Y(gv); o += '<line x1="' + pl + '" x2="' + (w - pr) + '" y1="' + gy.toFixed(1) + '" y2="' + gy.toFixed(1) + '" stroke="' + COL.line + '"/>' + tx(pl - 6, gy + 4, opt.yFmt(gv), { anchor: "end", size: narrow ? 11 : 12 }); }
    bars.forEach(function (b, k) {
      var cx = pl + gw * (k + 0.5), start = cx - bw * sv / 2;
      b.values.forEach(function (v, j) { var y0 = Y(Math.max(0, v)), y1 = Y(Math.min(0, v)); var c = opt.colors ? opt.colors[j] : COL.teal2; if (sv === 1) c = b.hi ? COL.accent : COL.teal2;
        o += '<rect x="' + (start + j * bw + 1).toFixed(1) + '" y="' + y0.toFixed(1) + '" width="' + (bw - 2).toFixed(1) + '" height="' + Math.max(1, y1 - y0).toFixed(1) + '" rx="3" fill="' + c + '"/>';
        if (sv === 1 || !narrow) o += tx(start + j * bw + bw / 2, y0 - 6, opt.valFmt ? opt.valFmt(v) : opt.yFmt(v), { anchor: "middle", size: narrow ? 10.5 : 11.5, fill: COL.ink, weight: 600 }); });
      var lab = b.label, parts = lab.length * 6.6 > gw - 4 ? lab.split(" ") : [lab];
      if (parts.length > 2) parts = [parts.slice(0, Math.ceil(parts.length / 2)).join(" "), parts.slice(Math.ceil(parts.length / 2)).join(" ")];
      parts.forEach(function (pp, q) { o += tx(cx, h - pb + 16 + q * 13, pp, { anchor: "middle", size: narrow ? 11 : 12, fill: b.hi ? "#8a4b00" : COL.muted, weight: b.hi ? 700 : 400 }); });
    });
    el.innerHTML = o + "</svg>";
  }
  // parts: [{name, value, color}] as one horizontal stacked bar
  function stackChart(el, parts, opt) {
    var w = Math.max(280, el.clientWidth || 600), h = 74, tot = parts.reduce(function (a, p) { return a + Math.max(0, p.value); }, 0) || 1, x = 0, o = svgEl(w, h, opt.label);
    parts.forEach(function (p) { var pw = (w - 2) * Math.max(0, p.value) / tot; if (pw <= 0) return; o += '<rect x="' + (1 + x).toFixed(1) + '" y="8" width="' + pw.toFixed(1) + '" height="46" fill="' + p.color + '"/>';
      var share = Math.round(100 * p.value / tot); if (pw > 44) o += tx(1 + x + pw / 2, 36, share + "%", { anchor: "middle", fill: "#fff", weight: 700, size: 13 }); x += pw; });
    o += tx(1, h - 2, opt.left || "", { size: 11 }) + tx(w - 1, h - 2, opt.right || "", { size: 11, anchor: "end" });
    el.innerHTML = o + "</svg>";
  }
  function legend(items) { return items.map(function (it) { return '<li><span class="cp-sw' + (it.dash ? " cp-sw-dash" : "") + '" style="--c:' + it.color + '"></span><span class="cp-lg-n">' + esc(it.name) + '</span> <b>' + esc(it.value) + "</b></li>"; }).join(""); }
  function table(cols, rows, opt) {
    opt = opt || {};
    return "<table class=\"cp-tbl\">" + (opt.caption ? '<caption class="sr">' + esc(opt.caption) + "</caption>" : "") + "<thead><tr>" + cols.map(function (c, i) { return '<th scope="col"' + (i ? ' class="num"' : "") + ">" + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr" + (r.hi ? ' class="cp-hi"' : r.tot ? ' class="tot"' : "") + ">" + r.cells.map(function (c, i) { return i ? '<td class="num">' + esc(c) + "</td>" : '<th scope="row">' + esc(c) + "</th>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>";
  }

  /* ---------- the calculators ---------- */
  // Each returns {ok, head, unit, sub, cards:[[label, value, note]], chart:fn(el), legend:[..], desc, table:{cols, rows}, sens:[{title, note, cols, rows}], extra}
  var DEFS = {};

  DEFS.compound = function (g) {
    var a = g.n("gr-amt"), rp = g.n("gr-rate"), r = rp / 100, y = g.n("gr-years"), n = parseInt(g.s("gr-freq"), 10);
    if (!(a >= 0) || !(r >= 0) || !(y >= 0)) return { ok: false };
    function comp(rr, t) { return a * Math.pow(1 + rr / n, n * t); }
    var simple = a * (1 + r * y), cmp = comp(r, y), aer = r > 0 ? ((Math.pow(1 + r / n, n) - 1) * 100).toFixed(2) + "%" : "0.00%";
    var yrs = function (x) { return (Math.round(x * 10) / 10).toFixed(1) + " years"; };
    var r72 = r > 0 ? yrs(72 / (r * 100)) : "\u2013", exact = r > 0 ? yrs(Math.log(2) / (n * Math.log(1 + r / n))) : "\u2013";
    var lo = Math.max(0, rp - 1), hi = rp + 1, steps = [];
    for (var t = 0; t <= Math.floor(y); t++) steps.push(t); if (y > Math.floor(y)) steps.push(y);
    function pts(rr) { return steps.map(function (t) { return [t, comp(rr / 100, t)]; }); }
    var freq = n === 12 ? "added monthly" : "added once a year";
    return { ok: true, head: money(cmp), unit: "after " + y + " years", sub: "That's " + money(a) + " growing at " + pctTxt(rp, 2) + " a year with interest " + freq + ". With simple interest it would be " + money(simple) + ".",
      cards: [["Interest earned", money(cmp - a)], ["With simple interest", money(simple)], ["Equivalent AER", aer], ["Time to double", exact, "Rule of 72 estimate: " + r72]],
      chart: function (el) { lineChart(el, [{ color: COL.soft, dash: "6 4", pts: pts(lo) }, { color: COL.gold, dash: "6 4", pts: pts(hi) }, { color: COL.grey, dash: "2 4", pts: steps.map(function (t) { return [t, a * (1 + r * t)]; }) }, { color: COL.teal, width: 3.2, fill: 1, pts: pts(rp) }],
        { label: "Line chart: balance over " + y + " years. Compound interest at " + pctTxt(rp, 2) + " reaches " + money(cmp) + "; simple interest reaches " + money(simple) + ".", xFmt: function (v) { return "Yr " + v; }, yFmt: kfmt }); },
      legend: [{ name: "Compound at " + pctTxt(rp, 2) + " (yours)", color: COL.teal, value: money(cmp) }, { name: "Lower: " + pctTxt(lo, 2), color: COL.soft, dash: 1, value: money(comp(lo / 100, y)) }, { name: "Higher: " + pctTxt(hi, 2), color: COL.gold, dash: 1, value: money(comp(hi / 100, y)) }, { name: "Simple interest at " + pctTxt(rp, 2), color: COL.grey, dash: 1, value: money(simple) }],
      table: { cols: ["Year", "Simple interest", "Compound interest", "Interest added that year"], rows: steps.slice(1).map(function (t, i) { var prev = comp(r, steps[i]); return { cells: [String(Math.round(t * 100) / 100), money(a * (1 + r * t)), money(comp(r, t)), money(comp(r, t) - prev)] }; }) },
      sens: [{ title: "What if the rate changed?", note: "Same amount and years, compound interest " + freq + ".", cols: ["Rate (% a year)", "Balance after " + y + " years", "Interest earned"], rows: uniqSort([rp - 2, rp - 1, rp, rp + 1, rp + 2].filter(function (x) { return x >= 0; })).map(function (x) { var v = comp(x / 100, y); return { hi: Math.abs(x - rp) < 1e-9, cells: [pctTxt(x, 2) + (Math.abs(x - rp) < 1e-9 ? " (yours)" : ""), money(v), money(v - a)] }; }) }],
      example: "With " + money(a) + " at " + pctTxt(rp, 2) + " a year for " + y + " years, compound interest " + freq + " gives about " + money(cmp) + ", against " + money(simple) + " with simple interest." };
  };

  DEFS.mortgage = function (g) {
    var amt = g.n("mort-amt"), rate = g.n("mort-rate"), yrs = g.n("mort-years"), type = g.s("mort-type"), op = g.n("mort-over") || 0;
    if (!(amt > 0) || !(rate >= 0) || !(yrs >= 1)) return { ok: false };
    var r = C.mortgage(amt, rate, yrs, type, op), y = Math.floor(r.months / 12), mm = r.months % 12;
    var term = type === "interest" ? m0(r.balanceAtEnd) + " owed at end" : y + " yrs" + (mm ? " " + mm + " mths" : "");
    var base = op > 0 ? C.mortgage(amt, rate, yrs, type, 0) : null, bal = r.yearlyBalance;
    var series = [];
    if (base) series.push({ color: COL.grey, dash: "6 4", pts: base.yearlyBalance.map(function (b, k) { return [k, b]; }) });
    series.push({ color: COL.teal, width: 3.2, fill: 1, pts: bal.map(function (b, k) { return [k, b]; }) });
    var lg = [{ name: type === "interest" ? "Balance (interest-only)" : "Balance" + (op > 0 ? " with " + m0(op) + " a month extra" : ""), color: COL.teal, value: type === "interest" ? m0(r.balanceAtEnd) + " owed at end" : "clear in " + term }];
    if (base) lg.push({ name: "Without the overpayment", color: COL.grey, dash: 1, value: "clear in " + Math.floor(base.months / 12) + " yrs" + (base.months % 12 ? " " + base.months % 12 + " mths" : "") + ", " + m0(base.totalInterest - r.totalInterest) + " more interest" });
    var rows = r.yearlyInterest.map(function (it, k) { var b0 = bal[k], b1 = bal[k + 1]; return { cells: [String(k + 1), money(it, 0), money(b0 - b1, 0), money(b1, 0)] }; });
    var rates = uniqSort([rate - 1, rate, rate + 1, rate + 2].filter(function (x) { return x >= 0; }));
    var sens = [{ title: "What if the rate changed?", note: "Same loan, term and overpayment. The monthly payment shown is before any overpayment.", cols: ["Rate (% a year)", "Monthly payment", "Total interest"], rows: rates.map(function (x) { var q = C.mortgage(amt, x, yrs, type, op); return { hi: Math.abs(x - rate) < 1e-9, cells: [pctTxt(x, 2) + (Math.abs(x - rate) < 1e-9 ? " (yours)" : ""), money(q.monthly), money(q.totalInterest, 0)] }; }) }];
    if (type !== "interest") { var ops = uniqSort([0, 50, 100, 200, op]); sens.push({ title: "What if you overpaid?", note: "Same loan, rate and term, with a fixed extra amount each month.", cols: ["Extra each month", "Time to clear", "Total interest"], rows: ops.map(function (x) { var q = C.mortgage(amt, rate, yrs, type, x); return { hi: x === op, cells: [m0(x) + (x === op ? " (yours)" : ""), Math.floor(q.months / 12) + " yrs" + (q.months % 12 ? " " + q.months % 12 + " mths" : ""), money(q.totalInterest, 0)] }; }) }); }
    return { ok: true, head: money(r.monthly), unit: "a month", sub: (type === "interest" ? "Interest-only" : "Repayment") + " loan of " + m0(amt) + " at " + pctTxt(rate, 2) + " over " + yrs + " years" + (op > 0 ? ", plus " + m0(op) + " a month extra" : "") + ". Total interest about " + money(r.totalInterest, 0) + ".",
      cards: [["Total interest", money(r.totalInterest, 0)], [type === "interest" ? "Balance still owed" : "Time to clear", term], ["Total paid", money(r.totalPaid, 0), type === "interest" ? "Includes repaying the loan at the end" : null]],
      chart: function (el) { lineChart(el, series, { label: "Line chart: outstanding balance falls from " + m0(bal[0]) + " to " + m0(bal[bal.length - 1]) + " over " + (bal.length - 1) + " years.", xFmt: function (v) { return "Yr " + v; }, yFmt: kfmt }); },
      legend: lg, table: { cols: ["Year", "Interest paid", "Loan repaid", "Balance at year end"], rows: rows }, sens: sens,
      example: "A " + m0(amt) + " repayment mortgage at " + pctTxt(rate, 2) + " over " + yrs + " years costs about " + money(r.monthly) + " a month, with about " + money(r.totalInterest, 0) + " of interest over the term." };
  };

  DEFS.takehome = function (g) {
    var sal = g.n("tp-sal"), pc = g.n("tp-pen"), sch = g.s("tp-scheme"), plan = g.s("tp-plan");
    if (!(sal >= 0) || !(pc >= 0) || pc > 100 || !window.MBSPay) return { ok: false };
    var r = window.MBSPay(sal, pc, sch, plan);
    var parts = [{ name: "Take-home pay", value: r.net, color: COL.teal }, { name: "Income Tax", value: r.tax, color: COL.accent }, { name: "National Insurance", value: r.ni, color: COL.gold }, { name: "Pension (your share)", value: r.penDed, color: COL.soft }, { name: "Student loan", value: r.sl, color: COL.grey }];
    var rows = [["Gross pay", money(r.m), money(r.m * 12)], ["Income Tax", neg(r.tax), neg(r.tax * 12)], ["National Insurance", neg(r.ni), neg(r.ni * 12)], ["Pension (your share, from pay)", neg(r.penDed), neg(r.penDed * 12)], ["Student loan", neg(r.sl), neg(r.sl * 12)]].map(function (c) { return { cells: c }; });
    rows.push({ tot: 1, cells: ["Take-home pay", money(r.net), money(r.net * 12)] });
    var raises = [1000, 2000, 5000, 10000];
    return { ok: true, head: money(r.net), unit: "a month", sub: "From " + m0(sal) + " a year (" + money(r.m) + " a month gross). About " + money(r.net * 12) + " a year after Income Tax, National Insurance, pension and student loan.",
      cards: [["Take-home per year (\u00d712)", money(r.net * 12)], ["Income Tax and NI a month", money(r.tax + r.ni)], ["Total into pension each month", money(r.pensionTotal), "You + 3% employer + relief"]],
      chart: function (el) { stackChart(el, parts.filter(function (p) { return p.value > 0; }), { label: "Bar showing how monthly gross pay of " + money(r.m) + " splits: " + parts.map(function (p) { return p.name + " " + money(p.value); }).join(", ") + ".", left: "£0", right: money(r.m) + " gross a month" }); },
      legend: parts.filter(function (p) { return p.value > 0; }).map(function (p) { return { name: p.name, color: p.color, value: money(p.value) + " a month" }; }),
      table: { cols: ["", "Per month", "Per year (\u00d712)"], rows: rows },
      sens: [{ title: "What if you got a pay rise?", note: "Same pension, scheme and student loan plan. Shows how much of each extra pound you'd keep.", cols: ["Pay rise (a year)", "Extra gross a month", "Extra take-home a month", "Kept from each extra £1"], rows: raises.map(function (x) { var q = window.MBSPay(sal + x, pc, sch, plan), dg = q.m - r.m, dn = q.net - r.net; return { cells: ["+" + m0(x), money(dg), money(dn), Math.round(100 * dn / dg) + "p"] }; }) }],
      example: "On " + m0(sal) + " a year, paying " + pctTxt(pc, 1) + " into a workplace pension" + (plan === "none" ? "" : " and repaying a student loan") + ", take-home pay is about " + money(r.net) + " a month." };
  };

  DEFS.fees = function (g) {
    var st = g.n("fee-start"), yrs = Math.round(g.n("fee-years")), gr = g.n("fee-growth"), pf = g.n("fee-pct"), ff = g.n("fee-flat");
    if (!(st >= 0) || !(yrs >= 1) || !isFinite(gr) || !(pf >= 0) || !(ff >= 0)) return { ok: false };
    var r = C.fees(st, gr, yrs, pf, ff), none = function (y) { return st * Math.pow(1 + gr / 100, y); };
    var P = [[0, st]], F = [[0, st]], N = [[0, st]];
    r.rows.forEach(function (x) { P.push([x.year, x.pct]); F.push([x.year, x.flat]); N.push([x.year, none(x.year)]); });
    var fl = uniqSort([0.1, 0.25, 0.5, 0.75, 1, pf]);
    return { ok: true, head: m0(r.pct), unit: "with the " + pctTxt(pf, 2) + " fee", sub: "Over " + yrs + " years the percentage fee costs about " + m0(r.pctCost) + " and the flat fee about " + m0(r.flatCost) + " (including lost growth), compared with no fees.",
      cards: [["With flat fee", m0(r.flat)], ["No platform fee", m0(r.noFees)], ["Lost to the % fee", m0(r.pctCost), "Flat fee: " + m0(r.flatCost)]],
      chart: function (el) { lineChart(el, [{ color: COL.grey, dash: "6 4", pts: N }, { color: COL.accent, pts: F }, { color: COL.teal, width: 3.2, pts: P }], { label: "Line chart over " + yrs + " years: no fee " + m0(r.noFees) + ", flat fee " + m0(r.flat) + ", percentage fee " + m0(r.pct) + ".", xFmt: function (v) { return "Yr " + v; }, yFmt: kfmt }); },
      legend: [{ name: "No platform fee", color: COL.grey, dash: 1, value: m0(r.noFees) }, { name: "Flat fee " + m0(ff) + " a year", color: COL.accent, value: m0(r.flat) }, { name: "Percentage fee " + pctTxt(pf, 2) + " a year", color: COL.teal, value: m0(r.pct) }],
      table: { cols: ["Year", "No platform fee", "With % fee", "With flat fee"], rows: r.rows.map(function (x) { return { cells: [String(x.year), m0(none(x.year)), m0(x.pct), m0(x.flat)] }; }) },
      sens: [{ title: "What if charges were different?", note: "Same pot, growth and years. Percentage fee only.", cols: ["Fee (% a year)", "Pot after " + yrs + " years", "Lost to fees"], rows: fl.map(function (x) { var q = C.fees(st, gr, yrs, x, ff); return { hi: Math.abs(x - pf) < 1e-9, cells: [pctTxt(x, 2) + (Math.abs(x - pf) < 1e-9 ? " (yours)" : ""), m0(q.pct), m0(q.pctCost)] }; }) }],
      example: "On a " + m0(st) + " pot growing " + pctTxt(gr, 1) + " a year for " + yrs + " years, a " + pctTxt(pf, 2) + " yearly fee costs about " + m0(r.pctCost) + " in fees and lost growth, and a " + m0(ff) + " flat fee about " + m0(r.flatCost) + "." };
  };

  DEFS.pension = function (g) {
    var start = Math.round(g.n("pen-start")), mon = g.n("pen-monthly"), gr = g.n("pen-growth"), fee = g.n("pen-fee"), inf = g.n("pen-infl");
    if (!(start >= 0) || start >= 67 || !(mon >= 0) || !isFinite(gr) || !(fee >= 0) || !isFinite(inf)) return { ok: false };
    function run(s, gg, ff) { return C.pension(s, 67, mon, gg, ff, inf); }
    var r = run(start, gr, fee), nofee = run(start, gr, 0), lo = run(start, gr - 2, fee), hi = run(start, gr + 2, fee);
    function pts(x) { return [[start, 0]].concat(x.byAge.map(function (b) { return [b.age, b.pot]; })); }
    var ages = [18, 25, 35, 45].filter(function (a) { return a < 67; }); if (ages.indexOf(start) < 0) ages.push(start); ages.sort(function (a, b) { return a - b; });
    var fees = uniqSort([0, 0.25, 0.5, 1, 1.5, fee]);
    return { ok: true, head: m0(r.pot), unit: "at 67", sub: "About " + m0(r.real) + " in today's money, from " + m0(r.paid) + " paid in (" + m0(mon) + " a month from age " + start + ").",
      cards: [["In today's money", m0(r.real)], ["Total paid in", m0(r.paid)], ["Growth after charges", m0(r.pot - r.paid)], ["Lost to charges", m0(nofee.pot - r.pot), "Compared with no charges"]],
      chart: function (el) { lineChart(el, [{ color: COL.soft, dash: "6 4", pts: pts(lo) }, { color: COL.gold, dash: "6 4", pts: pts(hi) }, { color: COL.grey, dash: "2 4", pts: [[start, 0]].concat(r.byAge.map(function (b) { return [b.age, mon * 12 * (b.age - start)]; })) }, { color: COL.teal, width: 3.2, fill: 1, pts: pts(r) }],
        { label: "Line chart: pension pot from age " + start + " to 67. At " + pctTxt(gr, 1) + " growth it reaches " + m0(r.pot) + "; lower growth " + m0(lo.pot) + "; higher growth " + m0(hi.pot) + ".", xFmt: function (v) { return "Age " + v; }, yFmt: kfmt }); },
      legend: [{ name: "Middle: " + pctTxt(gr, 1) + " growth (yours)", color: COL.teal, value: m0(r.pot) }, { name: "Lower: " + pctTxt(gr - 2, 1), color: COL.soft, dash: 1, value: m0(lo.pot) }, { name: "Higher: " + pctTxt(gr + 2, 1), color: COL.gold, dash: 1, value: m0(hi.pot) }, { name: "Paid in", color: COL.grey, dash: 1, value: m0(r.paid) }],
      table: { cols: ["Age", "Paid in so far", "Pot", "Pot in today's money"], rows: r.byAge.map(function (b) { var n = b.age - start; return { cells: [String(b.age), m0(mon * 12 * n), m0(b.pot), m0(b.pot / Math.pow(1 + inf / 100, n))] }; }) },
      sens: [{ title: "What if you started at a different age?", note: "Pot at 67 in today's money, same contribution, growth, charges and inflation.", cols: ["Start age", "Pot at 67", "In today's money"], rows: ages.map(function (a) { var q = run(a, gr, fee); return { hi: a === start, cells: [a + (a === start ? " (yours)" : ""), m0(q.pot), m0(q.real)] }; }) },
        { title: "What if charges were different?", note: "Same start age, contribution, growth and inflation.", cols: ["Charges (% a year)", "Pot at 67", "Lost to charges"], rows: fees.map(function (x) { var q = run(start, gr, x); return { hi: Math.abs(x - fee) < 1e-9, cells: [pctTxt(x, 2) + (Math.abs(x - fee) < 1e-9 ? " (yours)" : ""), m0(q.pot), m0(nofee.pot - q.pot)] }; }) }],
      example: "Paying " + m0(mon) + " a month (including tax relief) from age " + start + ", with " + pctTxt(gr, 1) + " growth and " + pctTxt(fee, 2) + " charges, could build about " + m0(r.pot) + " by 67, or about " + m0(r.real) + " in today's money." };
  };

  DEFS.gilt = function (g) {
    var mat = g.s("gilt-mat"); if (!mat) return { ok: false };
    var md = new Date(mat + "T00:00:00Z"), t = new Date(), s = new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()));
    var price = g.n("gilt-price"), cp = g.n("gilt-coupon"), band = parseFloat(g.s("gilt-band"));
    if (!(md > s)) return { ok: false, msg: "The maturity date has passed. Pick a gilt that matures in the future." };
    if (!(price > 0) || !(cp >= 0)) return { ok: false };
    var r = C.gilt(price, cp, md, band, s), fl = C.giltFlows(cp, md, s);
    var bands = [0, 20, 40, 45]; if (bands.indexOf(band) < 0) bands.push(band);
    var bandName = function (b) { var o = [].filter.call($("gilt-band").options, function (x) { return parseFloat(x.value) === b; })[0]; return o ? o.textContent.split(" \u2013 ")[0] + " tax" : b + "% tax"; };
    var bars = bands.map(function (b) { var q = C.gilt(price, cp, md, b, s); return { label: b + "%" + (b === 24 || b === 44 || b === 49 ? "*" : ""), values: [q.netYield * 100, (isNaN(q.equivGross) ? q.gry : q.equivGross) * 100], hi: b === band }; });
    var rows = fl.dates.map(function (dt, i) { var c = fl.coupon, last = i === fl.dates.length - 1; return { cells: [dt.toISOString().slice(0, 10), "£" + c.toFixed(3), "\u2212£" + (c * band / 100).toFixed(3), "£" + (c * (1 - band / 100)).toFixed(3) + (last ? " + £100.000" : "")] }; });
    var prices = uniqSort([price - 2, price - 1, price, price + 1, price + 2].filter(function (x) { return x > 0; }));
    var eq = isNaN(r.equivGross) ? "\u2013" : window.pct(r.equivGross);
    return { ok: true, head: eq, unit: "equivalent savings rate", sub: "A savings account would need to pay about " + eq + " (AER) before tax to match this gilt after " + band + "% tax on the coupons, if you hold it to maturity.",
      cards: [["Gross redemption yield", window.pct(r.gry)], ["Net yield after tax", window.pct(r.netYield)], ["Dirty price per £100", "£" + r.dirty.toFixed(2), "Includes accrued interest of £" + r.accrued.toFixed(2)]],
      extra: "Accrued interest about £" + r.accrued.toFixed(2) + " per £100 nominal, so the dirty price is about £" + r.dirty.toFixed(2) + ". Years to maturity: " + r.years.toFixed(2) + ".",
      chart: function (el) { barChart(el, bars, { names: ["Net yield after tax", "Equivalent savings rate"], colors: [COL.teal2, COL.accent], label: "Bar chart by tax rate on savings income: " + bars.map(function (b) { return b.label + " net " + b.values[0].toFixed(2) + "%, equivalent " + b.values[1].toFixed(2) + "%"; }).join("; ") + ".", yFmt: function (v) { return v.toFixed(1) + "%"; }, valFmt: function (v) { return v.toFixed(2) + "%"; } }); },
      legend: [{ name: "Net yield after tax", color: COL.teal2, value: window.pct(r.netYield) + " at " + band + "%" }, { name: "Equivalent savings rate (AER)", color: COL.accent, value: eq + " at " + band + "%" }],
      legendNote: bands.some(function (b) { return b === 24 || b === 44 || b === 49; }) ? "* From 6 April 2027 rates, not law yet." : "",
      table: { cols: ["Coupon date", "Coupon per £100", "Tax at " + band + "%", "You keep"], rows: rows },
      sens: [{ title: "What if the price were different?", note: "Same gilt and tax rate. Clean price per £100 nominal.", cols: ["Clean price", "Gross yield", "Net yield", "Equivalent savings rate"], rows: prices.map(function (x) { var q = C.gilt(x, cp, md, band, s); return { hi: Math.abs(x - price) < 1e-9, cells: ["£" + x.toFixed(2) + (Math.abs(x - price) < 1e-9 ? " (yours)" : ""), window.pct(q.gry), window.pct(q.netYield), isNaN(q.equivGross) ? "\u2013" : window.pct(q.equivGross)] }; }) }],
      example: "A " + cp + "% gilt bought at £" + price.toFixed(2) + " and held to " + mat + " has a gross yield of about " + window.pct(r.gry) + ". At " + band + "% tax on the coupons, a savings account would need about " + eq + " to match it." };
  };

  DEFS.bt = function (g) {
    function v(i) { var x = g.n(i); return isFinite(x) ? x : 0; }
    var bal = v("bt-bal"), apr = v("bt-apr"), fp = v("bt-fee"), mo = Math.round(v("bt-months")), pay = v("bt-pay");
    var r = C.btSave(bal, fp, mo, apr, pay);
    var sv = (r.saving < 0 ? "\u2212" : "") + money(Math.abs(r.saving), 2) + (r.saving < 0 ? " (costs more)" : "");
    var old = [[0, bal]].concat(r.rows.map(function (x) { return [x.month, x.balance]; })), nb = [];
    for (var m = 0; m <= mo; m++) nb.push([m, Math.max(0, bal + r.fee - pay * m)]);
    var pays = uniqSort([pay / 2, pay, pay * 1.5, pay * 2].map(function (x) { return Math.round(x); }).filter(function (x) { return x >= 0; }));
    return { ok: true, head: sv, unit: r.saving < 0 ? "" : "less than staying put", sub: "Interest on your current card over " + mo + " months (" + money(r.interestAvoided) + ") minus the transfer fee (" + money(r.fee) + "), paying " + money(pay, 0) + " a month.",
      cards: [["Transfer fee", money(r.fee, 2)], ["Interest on current card over the period", money(r.interestAvoided, 2)], ["Left to pay when 0% ends", money(r.btLeft, 2)]],
      chart: function (el) { lineChart(el, [{ color: COL.accent, pts: old }, { color: COL.teal, width: 3.2, pts: nb }], { label: "Line chart over " + mo + " months: current card balance ends at " + money(r.oldLeft) + "; transfer card balance ends at " + money(r.btLeft) + ".", xFmt: function (v) { return "M" + v; }, yFmt: kfmt }); },
      legend: [{ name: "Current card at " + pctTxt(apr, 1) + " APR", color: COL.accent, value: money(r.oldLeft) + " left after " + mo + " months" }, { name: "Transfer card at 0% (fee added)", color: COL.teal, value: money(r.btLeft) + " left when 0% ends" }],
      table: { cols: ["Month", "Interest on current card", "Current card balance", "Transfer card balance"], rows: r.rows.map(function (x) { return { cells: [String(x.month), money(x.interest), money(x.balance), money(Math.max(0, bal + r.fee - pay * x.month))] }; }) },
      sens: [{ title: "What if you paid a different amount each month?", note: "Same balance, APR, fee and 0% period.", cols: ["Monthly payment", "Interest on current card", "Difference (interest minus fee)", "Left when 0% ends"], rows: pays.map(function (x) { var q = C.btSave(bal, fp, mo, apr, x); return { hi: x === pay, cells: [money(x, 0) + (x === pay ? " (yours)" : ""), money(q.interestAvoided), (q.saving < 0 ? "\u2212" : "") + money(Math.abs(q.saving)), money(q.btLeft)] }; }) }],
      example: "Moving " + m0(bal) + " from a card charging " + pctTxt(apr, 1) + " APR to a " + mo + "-month 0% offer with a " + pctTxt(fp, 2) + " fee, and paying " + m0(pay) + " a month, the interest you'd avoid is about " + money(r.interestAvoided) + " against a fee of " + money(r.fee) + "." };
  };

  DEFS.annuity = function (g) {
    var D = JSON.parse($("an-data").textContent);
    var pot = g.n("an-pot"), age = parseInt(g.s("an-age"), 10), life = g.s("an-life"), e = g.s("an-esc"), gp = g.s("an-g"), tfc = g.s("an-tfc") === "yes";
    function money(v) { return "£" + Math.round(v).toLocaleString("en-GB"); }
    function na(msg) { return { ok: false, msg: msg }; }
    if (!(pot > 0)) return na("Enter your pension pot.");
    if (!(age > 0)) return na("Enter your age.");
    var cash = tfc ? Math.min(pot * 0.25, 268275) : 0, buy = pot - cash; // 25% tax-free cash, capped by the Lump Sum Allowance (£268,275)
    if (age < 55) return na("The published reference rates start at age 55, the usual minimum age for buying an annuity (57 from April 2028).");
    if (age >= 80) return na("The published reference rates stop at age 75, so we can't give a reliable figure at " + age + ".");
    if (buy < 10000) return na("The amount used to buy the annuity (" + money(buy) + ") is below the £10,000 minimum several providers state, and the reference rates are for £100,000.");
    if (buy > 1000000) return na("The reference rates are for a £100,000 purchase; very large purchases are priced individually.");
    var names = { level: "level", rpi: "RPI-linked", "3pc": "rising 3% a year" };
    function descOf(l, ee, gg) { return (l === "joint" ? "joint life (50% to partner)" : "single life") + ", " + names[ee] + ", " + (gg === "0" ? "no guarantee" : gg + "-year guarantee"); }
    var desc = descOf(life, e, gp), rr = D.rates[life + "|" + e + "|" + gp];
    if (!rr) return na("The published table doesn't include a " + desc + " annuity, and we don't invent adjustments. Options with an estimate: single life level (no guarantee or 5 years), single life RPI or 3% with 5 years, joint life level or 3% with no guarantee.");
    var i = 0; for (var j = 0; j < D.ages.length; j++) { if (D.ages[j] <= age) i = j; }
    var a = D.ages[i], per = rr[i], ann = per * buy / 100000;
    var steps = [{ cells: ["Pension pot", money(pot)] }, { cells: [tfc ? "Tax-free cash taken first" + (pot * 0.25 > 268275 ? " (capped by the Lump Sum Allowance)" : "") : "Tax-free cash taken first", money(cash)] }, { cells: ["Amount used to buy the annuity", money(buy)] }, { cells: ["Published figure per £100,000 at age " + a, money(per) + " a year"] }, { cells: ["Income per year = amount used \u00d7 figure \u00f7 £100,000", money(ann)] }, { tot: 1, cells: ["Income per month (\u00f7 12)", money(ann / 12)] }];
    var others = Object.keys(D.rates).map(function (k) { var p = k.split("|"); return { k: k, d: descOf(p[0], p[1], p[2]), v: D.rates[k][i] * buy / 100000 }; });
    return { ok: true, head: money(ann), unit: "a year before tax", sub: "This is an estimate, not a quote. Based on " + money(buy) + " buying a " + desc + " annuity, using the published figure of " + money(per) + " a year per £100,000 at age " + a + (a !== age ? " (the nearest published age at or below " + age + ")" : "") + ".",
      cards: [["Estimated income per month (before tax)", money(ann / 12)], tfc ? ["Tax-free cash taken first", money(cash)] : ["Amount used to buy the annuity", money(buy)], ["Published figure per £100,000", money(per), "At age " + a + ", " + D.src + ", quotes dated " + D.dated]],
      chart: function (el) { barChart(el, D.ages.map(function (x, k) { return { label: "Age " + x, values: [rr[k] * buy / 100000], hi: k === i }; }), { label: "Bar chart: estimated yearly income from " + money(buy) + " for a " + desc + " annuity at each published age: " + D.ages.map(function (x, k) { return x + " " + money(rr[k] * buy / 100000); }).join(", ") + ".", yFmt: kfmt, valFmt: money }); },
      legend: [{ name: "Your age band (age " + a + ")", color: COL.accent, value: money(ann) + " a year" }, { name: "Other published ages, same type", color: COL.teal2, value: "" }],
      table: { cols: ["Step", "Amount"], rows: steps },
      sens: [{ title: "What if you chose a different type at age " + a + "?", note: "Same amount used (" + money(buy) + "). Only the types in the published table are shown.", cols: ["Annuity type", "Estimated income per year"], rows: others.map(function (o) { return { hi: o.k === life + "|" + e + "|" + gp, cells: [o.d + (o.k === life + "|" + e + "|" + gp ? " (yours)" : ""), money(o.v)] }; }) }],
      example: "With a " + money(pot) + " pot at " + age + (tfc ? ", taking 25% tax-free cash first" : "") + ", a " + desc + " annuity is estimated at about " + money(ann) + " a year before tax, from published reference rates dated " + D.dated + "." };
  };

  DEFS.ev = function (g) {
    var mi = g.n("ev-miles"), eff = g.n("ev-eff"), hp = g.n("ev-home"), pp = g.n("ev-public"), sh = g.n("ev-share");
    if (!(mi >= 0) || !(eff > 0) || !(hp >= 0) || !(pp >= 0) || !(sh >= 0) || sh > 100) return { ok: false };
    var r = C.ev(mi, eff, hp, pp, sh), hm = mi * sh / 100, pm = mi - hm;
    var shares = uniqSort([0, 25, 50, 75, 100, sh]);
    var effs = uniqSort([eff - 0.5, eff, eff + 0.5].filter(function (x) { return x > 0; }));
    return { ok: true, head: m0(r.annual), unit: "a year", sub: mi.toLocaleString("en-GB") + " miles a year, " + pctTxt(sh, 0) + " charged at home. Blended cost about " + r.blendedPpm.toFixed(1) + "p a mile.",
      cards: [["Home cost per mile", r.homePpm.toFixed(1) + "p"], ["Public cost per mile", r.publicPpm.toFixed(1) + "p"], ["Blended cost per mile", r.blendedPpm.toFixed(1) + "p"]],
      chart: function (el) { barChart(el, shares.map(function (x) { return { label: x + "%", values: [C.ev(mi, eff, hp, pp, x).annual], hi: Math.abs(x - sh) < 1e-9 }; }), { label: "Bar chart: yearly charging cost by share charged at home: " + shares.map(function (x) { return x + "% " + m0(C.ev(mi, eff, hp, pp, x).annual); }).join(", ") + ".", yFmt: kfmt, valFmt: m0 }); },
      legend: [{ name: "Your share at home (" + pctTxt(sh, 0) + ")", color: COL.accent, value: m0(r.annual) + " a year" }, { name: "Other home-charging shares", color: COL.teal2, value: "" }],
      table: { cols: ["", "Miles", "Electricity (kWh)", "Rate", "Cost a year"], rows: [{ cells: ["Charging at home", Math.round(hm).toLocaleString("en-GB"), Math.round(hm / eff).toLocaleString("en-GB"), hp + "p/kWh", money(hm * hp / eff / 100)] }, { cells: ["Public charging", Math.round(pm).toLocaleString("en-GB"), Math.round(pm / eff).toLocaleString("en-GB"), pp + "p/kWh", money(pm * pp / eff / 100)] }, { tot: 1, cells: ["Total", Math.round(mi).toLocaleString("en-GB"), Math.round(mi / eff).toLocaleString("en-GB"), "", money(r.annual)] }] },
      sens: [{ title: "What if the car used more, or less, electricity?", note: "Efficiency often drops in cold weather and at motorway speeds. Same miles, rates and home share.", cols: ["Miles per kWh", "Blended cost per mile", "Cost a year"], rows: effs.map(function (x) { var q = C.ev(mi, x, hp, pp, sh); return { hi: Math.abs(x - eff) < 1e-9, cells: [x.toFixed(1) + (Math.abs(x - eff) < 1e-9 ? " (yours)" : ""), q.blendedPpm.toFixed(1) + "p", m0(q.annual)] }; }) }],
      example: "Driving " + mi.toLocaleString("en-GB") + " miles a year at " + eff + " miles per kWh, with " + pctTxt(sh, 0) + " of charging at " + hp + "p/kWh at home and the rest at " + pp + "p/kWh in public, costs about " + m0(r.annual) + " a year (" + r.blendedPpm.toFixed(1) + "p a mile)." };
  };

  DEFS.battery = function (g) {
    var kwh = g.n("bat-kwh"), eff = g.n("bat-eff"), ch = g.n("bat-cheap"), pk = g.n("bat-peak"), cy = g.n("bat-cycles"), cost = g.n("bat-cost"), life = Math.round(g.n("bat-life")), dg = g.n("bat-degr");
    if (!(kwh >= 0) || !(eff > 0) || !(ch >= 0) || !(pk >= 0) || !(cy >= 0) || !(cost >= 0) || !(life >= 1) || !(dg >= 0)) return { ok: false };
    var r = C.battery(kwh, eff, ch, pk, cy, cost, life, dg);
    var pb = r.annual <= 0 ? "Never" : (r.payback === null ? "Not within lifespan" : r.payback.toFixed(1) + " years");
    var cum = [[0, 0]].concat(r.rows.map(function (x) { return [x.year, x.cum]; }));
    var cys = uniqSort([150, 200, 250, 300, 365, cy].filter(function (x) { return x <= 730; }));
    return { ok: true, head: pb, unit: r.payback !== null && r.annual > 0 ? "to pay back" : "", sub: "Each full cycle saves about " + money(r.perCycle) + ". Simple payback ignoring degradation: " + (r.annual > 0 ? r.simplePayback.toFixed(1) + " years" : "never") + ". Lifetime saving after degradation: " + m0(r.lifetimeSaving) + ".",
      cards: [["First-year saving", m0(r.annual)], ["Net gain over lifespan", m0(r.net)], ["Lifetime saving", m0(r.lifetimeSaving), "Over " + life + " years, after capacity loss"]],
      chart: function (el) { lineChart(el, [{ color: COL.teal, width: 3.2, fill: 1, pts: cum }], { label: "Line chart: total saved grows to " + m0(r.lifetimeSaving) + " over " + life + " years, against an installed cost of " + m0(cost) + (r.payback !== null ? "; it passes the cost after about " + r.payback.toFixed(1) + " years." : "; it does not pass the cost within the lifespan."), xFmt: function (v) { return "Yr " + v; }, yFmt: kfmt, hline: { y: cost, label: "Installed cost " + m0(cost) }, marker: r.payback !== null && r.annual > 0 ? { x: r.payback, label: "Payback " + r.payback.toFixed(1) + " yrs" } : null }); },
      legend: [{ name: "Total saved so far", color: COL.teal, value: m0(r.lifetimeSaving) + " after " + life + " years" }, { name: "Installed cost", color: COL.red, dash: 1, value: m0(cost) }],
      table: { cols: ["Year", "Saving that year", "Total saved so far", "Net position"], rows: r.rows.map(function (x) { return { hi: r.payback !== null && x.year === Math.ceil(r.payback), cells: [String(x.year), m0(x.saving), m0(x.cum), (x.cum - cost < 0 ? "\u2212" : "") + m0(Math.abs(x.cum - cost))] }; }) },
      sens: [{ title: "What if you used it more, or less, often?", note: "Same battery, rates, cost and lifespan. A full cycle needs enough peak-time use at home.", cols: ["Full cycles a year", "First-year saving", "Payback"], rows: cys.map(function (x) { var q = C.battery(kwh, eff, ch, pk, x, cost, life, dg); return { hi: x === cy, cells: [x + (x === cy ? " (yours)" : ""), m0(q.annual), q.annual <= 0 ? "Never" : (q.payback === null ? "Not within lifespan" : q.payback.toFixed(1) + " years")] }; }) }],
      example: "A " + kwh + " kWh battery costing " + m0(cost) + ", charged at " + ch + "p and used instead of " + pk + "p electricity " + cy + " times a year, saves about " + m0(r.annual) + " in its first year. Payback: " + pb.toLowerCase() + "." };
  };

  DEFS.inflation = function (g) {
    var a = g.n("rv-amt"), inf = g.n("rv-infl"), rt = g.n("rv-rate"), y = Math.round(g.n("rv-years"));
    if (!(a >= 0) || !isFinite(inf) || !isFinite(rt) || !(y >= 1)) return { ok: false };
    var r = C.realValue(a, inf, rt, y), lo = C.realValue(a, inf - 1, rt, y), hi = C.realValue(a, inf + 1, rt, y);
    var loss = a > 0 ? ((1 - r.real / r.nominal) * 100).toFixed(1) + "%" : "\u2013";
    function pts(x, k) { return [[0, a]].concat(x.rows.map(function (q) { return [q.year, q[k]]; })); }
    var rates = uniqSort([0, 1, 2, 3, 4, 5, rt].filter(function (x) { return x >= 0; }));
    return { ok: true, head: m0(r.real), unit: "in today's money", sub: "After " + y + " years your balance would be " + m0(r.nominal) + ", but at " + pctTxt(inf, 1) + " inflation it would only buy what " + m0(r.real) + " buys today.",
      cards: [["Balance (pounds)", m0(r.nominal)], ["Buying power lost", loss], ["Change in real value", (r.real - a < 0 ? "\u2212" : "+") + m0(Math.abs(r.real - a)), "Compared with " + m0(a) + " today"]],
      chart: function (el) { lineChart(el, [{ color: COL.grey, dash: "2 4", pts: pts(r, "nominal") }, { color: COL.soft, dash: "6 4", pts: pts(lo, "real") }, { color: COL.gold, dash: "6 4", pts: pts(hi, "real") }, { color: COL.teal, width: 3.2, fill: 1, pts: pts(r, "real") }], { label: "Line chart over " + y + " years: balance " + m0(r.nominal) + "; real value at " + pctTxt(inf, 1) + " inflation " + m0(r.real) + ".", xFmt: function (v) { return "Yr " + v; }, yFmt: kfmt }); },
      legend: [{ name: "Real value at " + pctTxt(inf, 1) + " inflation (yours)", color: COL.teal, value: m0(r.real) }, { name: "Lower inflation: " + pctTxt(inf - 1, 1), color: COL.soft, dash: 1, value: m0(lo.real) }, { name: "Higher inflation: " + pctTxt(inf + 1, 1), color: COL.gold, dash: 1, value: m0(hi.real) }, { name: "Balance in pounds", color: COL.grey, dash: 1, value: m0(r.nominal) }],
      table: { cols: ["Year", "Balance (pounds)", "Real value (today's money)", "Buying power lost"], rows: r.rows.map(function (q) { return { cells: [String(q.year), m0(q.nominal), m0(q.real), q.nominal > 0 ? ((1 - q.real / q.nominal) * 100).toFixed(1) + "%" : "\u2013"] }; }) },
      sens: [{ title: "What if the interest you earn changed?", note: "Same amount, inflation and years.", cols: ["Interest (% a year)", "Balance (pounds)", "Real value"], rows: rates.map(function (x) { var q = C.realValue(a, inf, x, y); return { hi: Math.abs(x - rt) < 1e-9, cells: [pctTxt(x, 1) + (Math.abs(x - rt) < 1e-9 ? " (yours)" : ""), m0(q.nominal), m0(q.real)] }; }) }],
      example: "If prices rise " + pctTxt(inf, 1) + " a year and your " + m0(a) + " earns " + pctTxt(rt, 1) + ", after " + y + " years it buys what about " + m0(r.real) + " buys today." };
  };

  DEFS.speed = function (g) {
    function v(i) { var x = g.n(i); return isFinite(x) && x > 0 ? x : 0; }
    function band(n) { return n <= 30 ? "a basic fibre (FTTC) or 4G/5G connection may be enough" : n <= 80 ? "a superfast fibre (FTTC) or entry full fibre/cable package" : n <= 300 ? "a full fibre or cable package in the hundreds of Mbps" : "a high-speed full fibre or cable package (500 Mbps+)"; }
    var P = v("sp-people"), hd = v("sp-hd"), uhd = v("sp-uhd"), ca = v("sp-calls"), ga = v("sp-games"), S = C.SPEED;
    var r = C.speedNeed(P, hd, uhd, ca, ga, 50), need = Math.ceil(r.need);
    var parts = [{ name: "HD streams", n: hd, each: S.hd, color: COL.teal }, { name: "4K streams", n: uhd, each: S.uhd, color: COL.teal2 }, { name: "Video calls", n: ca, each: S.call, color: COL.accent }, { name: "Online gaming", n: ga, each: S.game, color: COL.gold }, { name: "Browsing, per person", n: P, each: S.browse, color: COL.soft }];
    parts.forEach(function (p) { p.value = p.n * p.each; });
    var head = r.need - r.base, all = parts.concat([{ name: "50% headroom", value: head, color: COL.grey }]);
    var adds = [["One more HD stream", [P, hd + 1, uhd, ca, ga]], ["One more 4K stream", [P, hd, uhd + 1, ca, ga]], ["One more video call", [P, hd, uhd, ca + 1, ga]], ["One more person gaming", [P, hd, uhd, ca, ga + 1]], ["One more person at home", [P + 1, hd, uhd, ca, ga]]];
    return { ok: true, head: need + " Mbps", unit: "with headroom", sub: "Roughly: " + band(r.need) + ".",
      cards: [["Peak use", Math.round(r.base) + " Mbps"], ["With 50% headroom", need + " Mbps"], ["Headroom added", Math.round(head * 10) / 10 + " Mbps", "For peaks and Wi-Fi losses"]],
      chart: function (el) { stackChart(el, all.filter(function (p) { return p.value > 0; }), { label: "Bar showing what makes up " + need + " Mbps: " + all.map(function (p) { return p.name + " " + p.value + " Mbps"; }).join(", ") + ".", left: "0 Mbps", right: need + " Mbps" }); },
      legend: all.filter(function (p) { return p.value > 0; }).map(function (p) { return { name: p.name, color: p.color, value: (Math.round(p.value * 10) / 10) + " Mbps" }; }),
      table: { cols: ["Activity", "At the same time", "Mbps each", "Mbps"], rows: parts.map(function (p) { return { cells: [p.name, String(p.n), String(p.each), String(p.value)] }; }).concat([{ cells: ["Peak use", "", "", String(Math.round(r.base))] }, { cells: ["Plus 50% headroom", "", "", String(Math.round(head * 10) / 10)] }, { tot: 1, cells: ["Speed to look for", "", "", need + " Mbps"] }]) },
      sens: [{ title: "What if one more thing happened at once?", note: "Starting from your answers above.", cols: ["Change", "Speed to look for"], rows: adds.map(function (x) { var q = C.speedNeed.apply(null, x[1].concat([50])); return { cells: [x[0], Math.ceil(q.need) + " Mbps"] }; }) }],
      example: "A home of " + P + " with " + hd + " HD stream" + (hd === 1 ? "" : "s") + " and " + ca + " video call" + (ca === 1 ? "" : "s") + " at once uses about " + Math.round(r.base) + " Mbps at peak, so with headroom look for about " + need + " Mbps." };
  };

  /* ---------- Gilt calculator and Gilt ladder calculator ----------
     Own sums: coupon dates counted back from maturity, settlement the next working day (T+1, weekends skipped),
     accrued interest on actual days in the coupon period (negative if bought ex-dividend), yields compounded
     twice a year (the DMO convention), coupons taxed by UK tax year with any savings allowance left, gain to £100 untaxed. */
  var GD = null; (function () { var el = $("gilt-data"); if (el) try { GD = JSON.parse(el.textContent); } catch (e) { GD = null; } })();
  var DAY = 864e5, BYISIN = {};
  if (GD) GD.gilts.forEach(function (x) { BYISIN[x.isin] = x; });
  function utc(y, m, d) { return new Date(Date.UTC(y, m, d)); }
  function pdate(s) { return new Date(s + "T00:00:00Z"); }
  function isoD(dt) { return dt.toISOString().slice(0, 10); }
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function nice(dt) { return dt.getUTCDate() + " " + MON[dt.getUTCMonth()] + " " + dt.getUTCFullYear(); }
  function addM(dt, m) { var y = dt.getUTCFullYear(), mo = dt.getUTCMonth() + m, last = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate(); return utc(y, mo, Math.min(dt.getUTCDate(), last)); }
  function bizBack(dt, n) { var x = new Date(dt.getTime()); while (n > 0) { x = new Date(x.getTime() - DAY); var w = x.getUTCDay(); if (w !== 0 && w !== 6) n--; } return x; }
  function settleDay() { var t = new Date(), x = utc(t.getFullYear(), t.getMonth(), t.getDate()); do { x = new Date(x.getTime() + DAY); } while (x.getUTCDay() === 0 || x.getUTCDay() === 6); return x; }
  // Cash flows per £100 nominal from settlement to maturity
  function gflows(cp, mat, settle, exIso) {
    var k = 0, dates = [], d = mat;
    while (d > settle) { dates.unshift(d); k++; d = addM(mat, -6 * k); }
    if (!dates.length) return null;
    var prev = d, next = dates[0], per = next - prev, c = cp / 2, ex = bizBack(next, 7);
    if (exIso) { var e = pdate(exIso); if (e > prev && e < next) ex = e; }
    var exdiv = settle >= ex, f0 = (next - settle) / per;
    return { accrued: exdiv ? -c * (next - settle) / per : c * (settle - prev) / per, exdiv: exdiv, half: c, next: next, prev: prev,
      flows: dates.map(function (dt, i) { return { date: dt, t: f0 + i, coupon: i === 0 && exdiv ? 0 : c, red: i === dates.length - 1 ? 100 : 0 }; }) };
  }
  function bisect(fn, lo, hi) { for (var i = 0; i < 200; i++) { var mid = (lo + hi) / 2; if (fn(mid) > 0) lo = mid; else hi = mid; } return (lo + hi) / 2; }
  // Yield compounded twice a year: flows [{t (half-years), v}], cost now
  function ySemi(flows, cost) { return bisect(function (y) { return flows.reduce(function (s, f) { return s + f.v / Math.pow(1 + y / 2, f.t); }, 0) - cost; }, -0.95, 3); }
  // Annual effective yield: flows [{yr (years), v}]
  function yAnnual(flows, cost) { return bisect(function (y) { return flows.reduce(function (s, f) { return s + f.v / Math.pow(1 + y, f.yr); }, 0) - cost; }, -0.95, 3); }
  function taxYear(dt) { var y = dt.getUTCFullYear(); return dt >= utc(y, 3, 6) ? y : y - 1; }
  var RISE = utc(2027, 3, 6); // 6 April 2027: announced savings rates (Budget 2026, not law yet)
  function rateAt(band, dt) { var p = String(band).split(">"), a = parseFloat(p[0]), b = p.length > 1 ? parseFloat(p[1]) : a; return (dt >= RISE ? b : a) / 100; }
  function taxCoupons(items, band, psa) { var used = {}; return items.map(function (it) { var x = Math.max(0, it.taxable != null ? it.taxable : it.amt), ty = taxYear(it.date), u = used[ty] || 0, free = Math.max(0, Math.min(x, psa - u)); used[ty] = u + free; return (x - free) * rateAt(band, it.date); }); }
  // Coupon items for a holding: {date, amt (cash), taxable, fi (flow index)}. With the Accrued Income Scheme, accrued interest
  // paid comes off the first coupon before tax; bought ex-dividend, the interest taken off the price is taxed at the next coupon date.
  function couponItems(F, nom, ais) {
    var out = [];
    F.flows.forEach(function (f, i) {
      var amt = nom * f.coupon / 100, taxable = amt;
      if (i === 0 && ais) taxable = F.exdiv ? nom * -F.accrued / 100 : Math.max(0, amt - nom * F.accrued / 100);
      if (amt > 0 || taxable > 0) out.push({ date: f.date, amt: amt, taxable: taxable, fi: i });
    });
    return out;
  }
  function aisOn(mode, nomTotal) { return mode === "yes" || (mode === "auto" && nomTotal > 5000); }
  function avgRate(band, dates) { if (!dates.length) return rateAt(band, new Date()); return dates.reduce(function (s, dt) { return s + rateAt(band, dt); }, 0) / dates.length; }
  var BANDS = [["0", "0% (allowances cover it, or ISA/SIPP)"], ["20", "20% basic rate"], ["40", "40% higher rate"], ["45", "45% additional rate"], ["20>24", "20%, then 24% from Apr 2027*"], ["40>44", "40%, then 44% from Apr 2027*"], ["45>49", "45%, then 49% from Apr 2027*"]];
  function bandName(b) { for (var i = 0; i < BANDS.length; i++) if (BANDS[i][0] === b) return BANDS[i][1]; return b + "%"; }
  function bandShort(b) { return String(b).replace(">", "% then ") + "%"; }
  function yrFrac(dt) { var y = dt.getUTCFullYear(); return y + (dt - utc(y, 0, 1)) / (utc(y + 1, 0, 1) - utc(y, 0, 1)); }
  function p2(x) { return isFinite(x) ? (x * 100).toFixed(2) + "%" : "\u2013"; }
  function priceAge() { if (!GD || !GD.pricesChecked) return ""; var t = new Date(), today = utc(t.getFullYear(), t.getMonth(), t.getDate()), n = Math.round((today - pdate(GD.pricesChecked)) / DAY); return n > 3 ? " These prices are " + n + " days old." : ""; }
  function stackBars(el, cats, series, opt) {
    var w = Math.max(280, el.clientWidth || 600), narrow = w < 520, h = narrow ? 250 : 300, pl = narrow ? 50 : 62, pr = 10, pt = 14, pb = 30, iw = w - pl - pr, ih = h - pt - pb;
    var tot = cats.map(function (_, i) { return series.reduce(function (a, s) { return a + Math.max(0, s.values[i]); }, 0); });
    var ymax = niceMax(Math.max.apply(null, tot.concat([0])));
    function Y(v) { return pt + ih * (1 - v / ymax); }
    var o = svgEl(w, h, opt.label), n = cats.length, gw = iw / n, bw = Math.max(2, Math.min(46, gw * 0.72)), k = Math.max(1, Math.ceil(n / (narrow ? 6 : 12)));
    for (var gn = gridN(0, ymax), i = 0; i <= gn; i++) { var gv = ymax * i / gn, gy = Y(gv); o += '<line x1="' + pl + '" x2="' + (w - pr) + '" y1="' + gy.toFixed(1) + '" y2="' + gy.toFixed(1) + '" stroke="' + COL.line + '"/>' + tx(pl - 6, gy + 4, opt.yFmt(gv), { anchor: "end", size: narrow ? 11 : 12 }); }
    cats.forEach(function (c, j) { var x = pl + gw * (j + 0.5) - bw / 2, base = 0;
      series.forEach(function (s) { var v = Math.max(0, s.values[j]); if (v <= 0) return; var y0 = Y(base + v), y1 = Y(base); o += '<rect x="' + x.toFixed(1) + '" y="' + y0.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(0.5, y1 - y0).toFixed(1) + '" fill="' + s.color + '"/>'; base += v; });
      if (j % k === 0) o += tx(pl + gw * (j + 0.5), h - 9, String(c), { anchor: "middle", size: narrow ? 11 : 12 }); });
    el.innerHTML = o + "</svg>";
  }

  DEFS.giltcalc = function (g) {
    var mat = g.s("gc-mat"); if (!mat) return { ok: false };
    var md = pdate(mat), st = settleDay();
    if (!(md > st)) return { ok: false, msg: "This gilt matures before a purchase made now would settle. Pick a later date." };
    var price = g.n("gc-price"), cp = g.n("gc-coupon"), band = g.s("gc-band"), mode = g.s("gc-mode"), amt = g.n("gc-amt"), psa = Math.max(0, g.n("gc-psa") || 0), fee = Math.max(0, g.n("gc-fee") || 0), aisM = g.s("gc-ais") || "auto";
    if (!(price > 0)) return { ok: false, msg: "Enter the clean price your broker shows to see the result." };
    if (!(cp >= 0) || !(amt > 0)) return { ok: false };
    var pick = BYISIN[g.s("gc-pick")], same = pick && Math.abs(pick.coupon - cp) < 1e-9 && pick.maturity === mat;
    var F = gflows(cp, md, st, same ? pick.exDiv : null), dirty = price + F.accrued, name = same ? pick.name : cp + "% gilt maturing " + nice(md);
    var nom = mode === "nominal" ? amt : Math.floor((amt - fee) / dirty * 1e4) / 100;
    if (!(nom > 0)) return { ok: false, msg: "The amount doesn't cover the dealing charge." };
    var cost = nom * dirty / 100 + fee, ais = aisOn(aisM, nom);
    function taxByFlow(n2, b, aisF) { var its = couponItems(F, n2, aisF), tx2 = taxCoupons(its, b, psa), per = F.flows.map(function () { return 0; }); its.forEach(function (it, q) { per[it.fi] += tx2[q]; }); return per; }
    function run(b, pr) {
      var dp = pr + F.accrued, cst = mode === "nominal" ? nom * dp / 100 + fee : cost, n2 = mode === "nominal" ? nom : Math.floor((amt - fee) / dp * 1e4) / 100;
      var per = taxByFlow(n2, b, aisOn(aisM, n2)), txTot = per.reduce(function (s, x) { return s + x; }, 0), cpn = F.flows.reduce(function (s, f) { return s + n2 * f.coupon / 100; }, 0);
      var net = F.flows.map(function (f, i) { return { t: f.t, v: n2 * (f.coupon + f.red) / 100 - per[i] }; });
      var gry = ySemi(F.flows.map(function (f) { return { t: f.t, v: f.coupon + f.red }; }), dp), ns = ySemi(net, cst), ne = Math.pow(1 + ns / 2, 2) - 1;
      var tE = psa > 0 ? (cpn > 0 ? txTot / cpn : 0) : avgRate(b, F.flows.filter(function (f) { return f.coupon > 0; }).map(function (f) { return f.date; }));
      return { gry: gry, gryA: Math.pow(1 + gry / 2, 2) - 1, net: ne, eq: tE < 1 ? ne / (1 - tE) : NaN, tax: txTot, cost: cst, nom: n2 };
    }
    var r = run(band, price), taxes = taxByFlow(nom, band, ais);
    var cg = F.flows.reduce(function (s, f) { return s + nom * f.coupon / 100; }, 0), tt = taxes.reduce(function (s, x) { return s + x; }, 0), gain = nom - nom * price / 100, back = cg - tt + nom;
    var rows = [], cum = 0, cumG = 0, ptsN = [[yrFrac(st), 0]], ptsG = [[yrFrac(st), 0]];
    F.flows.forEach(function (f, i) {
      var c = nom * f.coupon / 100, tax = taxes[i], red = nom * f.red / 100, get = c - tax + red, x = yrFrac(f.date);
      ptsN.push([x, cum]); ptsG.push([x, cumG]); cum += get; cumG += c + red; ptsN.push([x, cum]); ptsG.push([x, cumG]);
      rows.push({ cells: [nice(f.date), i === 0 && F.exdiv ? "\u2013 (bought ex-dividend)" : money(c), tax ? "\u2212" + money(tax) : money(0), red ? money(red) : "", money(get), money(cum)] });
    });
    rows.push({ tot: 1, cells: ["Total", money(cg), tt ? "\u2212" + money(tt) : money(0), money(nom), money(back), ""] });
    var bl = BANDS.map(function (b) { return b[0]; }), prices = uniqSort([price - 2, price - 1, price, price + 1, price + 2].filter(function (x) { return x > 0; }));
    var acc = F.accrued < 0 ? "minus " + money(-F.accrued) + " accrued interest (bought ex-dividend)" : "+ " + money(F.accrued) + " accrued interest";
    return { ok: true, head: p2(r.net), unit: "a year after tax", sub: "Holding " + money(nom) + " nominal of " + name + " until " + nice(md) + ": coupons of " + money(cg) + " before tax (" + money(tt) + " tax at " + bandShort(band) + "), plus " + (gain >= 0 ? "a gain of " + money(gain) + " with no Capital Gains Tax" : "a capital loss of " + money(-gain)) + " when it repays " + money(nom) + ".",
      extra: ais ? (F.exdiv ? "Accrued Income Scheme: you're buying ex-dividend, so the " + money(nom * -F.accrued / 100) + " taken off the price is taxed as income on " + nice(F.next) + "." : "Accrued Income Scheme: the " + money(nom * F.accrued / 100) + " of accrued interest you pay is taken off the first coupon before tax.") : (F.accrued !== 0 && aisM === "auto" ? "The Accrued Income Scheme isn't applied, as the nominal is £5,000 or less. If your gilts and other securities add up to more than £5,000 nominal, change this under More options." : ""),
      cards: [["Yield before tax", p2(r.gryA), "A yearly rate. Gross redemption yield as usually quoted: " + p2(r.gry)], ["Equivalent savings rate", p2(r.eq), "The AER a savings account would need to match it after the same tax"], ["You pay", money(cost), "Dirty price " + money(dirty) + " per £100: clean " + money(price) + " " + acc + (fee ? ", plus " + money(fee) + " dealing" : "")],
        ["Nominal you'd hold", money(nom), "Repaid in full on " + nice(md)], ["Coupons before tax", money(cg), "Tax on them: " + money(tt)], [gain >= 0 ? "Gain at maturity (no CGT)" : "Loss at maturity", money(Math.abs(gain)), "£100 repaid against a clean price of " + money(price)], ["Total back after tax", money(back), "That's " + money(back - cost) + " more than you pay"]],
      chart: function (el) { lineChart(el, [{ color: COL.grey, dash: "6 4", pts: ptsG }, { color: COL.teal, width: 3, fill: 1, pts: ptsN }], { label: "Line chart: money back over time. After tax it adds up to " + money(back) + " by " + nice(md) + ", against " + money(cost) + " paid.", xFmt: function (v) { return String(Math.round(v)); }, yFmt: kfmt, hline: { y: cost, label: "You pay " + m0(cost) } }); },
      legend: [{ name: "Money back after tax, added up", color: COL.teal, value: money(back) }, { name: "Before tax", color: COL.grey, dash: 1, value: money(cg + nom) }, { name: "What you pay", color: COL.red, dash: 1, value: money(cost) }],
      table: { cols: ["Date", "Coupon", "Tax", "Repayment", "You get", "Running total"], rows: rows },
      sens: [{ title: "Other tax rates", note: "Same gilt, price and amount. * Rates announced at Budget 2026 for savings income from 6 April 2027; not law yet.", cols: ["Tax on coupons", "Yield after tax", "Equivalent savings rate", "Tax over the life"], rows: bl.map(function (b) { var q = run(b, price); return { hi: b === band, cells: [bandName(b) + (b === band ? " (yours)" : ""), p2(q.net), b === "0" ? p2(q.net) : p2(q.eq), money(q.tax)] }; }) },
        { title: "If the price were different", note: "Same gilt and tax rate. Clean price per £100 nominal. Yields are yearly rates; the gross redemption yield is shown the way gilt yields are usually quoted.", cols: ["Clean price", "Gross redemption yield (as quoted)", "Yield before tax", "Yield after tax", "Equivalent savings rate"], rows: prices.map(function (x) { var q = run(band, x); return { hi: Math.abs(x - price) < 1e-9, cells: [money(x) + (Math.abs(x - price) < 1e-9 ? " (yours)" : ""), p2(q.gry), p2(q.gryA), p2(q.net), p2(q.eq)] }; }) }],
      example: money(mode === "nominal" ? cost : amt, 0) + " in " + name + " at a clean price of " + money(price) + " buys about " + money(nom, 0) + " nominal. Held to " + nice(md) + ", it yields about " + p2(r.gryA) + " a year before tax and " + p2(r.net) + " after " + bandShort(band) + " tax on the coupons." };
  };

  var GL_KEY = null;
  function glSync(y1, y2, st) {
    var key = y1 + "-" + y2 + "-" + isoD(st), box = $("gl-rungs"); if (!box) return;
    if (key === GL_KEY) return; GL_KEY = key;
    var h = "";
    for (var y = y1; y <= y2; y++) {
      var gs = GD.gilts.filter(function (x) { return +x.maturity.slice(0, 4) === y && pdate(x.maturity) > st; });
      if (!gs.length) { h += '<div class="gl-rung gl-none"><span class="gl-y">' + y + '</span><span class="gl-nog">No conventional gilt matures in ' + y + ". This year gets coupons only.</span></div>"; continue; }
      h += '<div class="gl-rung"><label class="gl-y" for="gl-r-' + y + '">' + y + '</label><select id="gl-r-' + y + '" data-noq>' + gs.map(function (x, i) { return '<option value="' + x.isin + '"' + (i ? "" : " selected") + ">" + esc(x.name) + " (" + nice(pdate(x.maturity)) + ")</option>"; }).join("") +
        '</select><label class="sr" for="gl-p-' + y + '">Clean price for the ' + y + ' gilt (£ per £100)</label><span class="gl-pw"><span aria-hidden="true">£</span><input id="gl-p-' + y + '" type="number" step="0.001" min="1" inputmode="decimal" data-noq data-isin="' + gs[0].isin + '" value="' + (gs[0].price == null ? "" : gs[0].price) + '"></span></div>';
    }
    box.innerHTML = h;
  }
  DEFS.giltladder = function (g) {
    if (!GD) return { ok: false, msg: "The gilt list didn't load. Try reloading the page." };
    var mode = g.s("gl-mode"), amt = g.n("gl-amt"), need = g.n("gl-need"), y1 = parseInt(g.s("gl-first"), 10), y2 = parseInt(g.s("gl-last"), 10), band = g.s("gl-band"), psa = Math.max(0, g.n("gl-psa") || 0), fee = Math.max(0, g.n("gl-fee") || 0), aisM = g.s("gl-ais") || "auto";
    var wa = $("gl-amt-w"), wn = $("gl-need-w"); if (wa && wn) { wa.hidden = mode === "need"; wn.hidden = mode !== "need"; }
    if (!(y2 >= y1)) return { ok: false, msg: "The last year needs to be the same as the first year or later." };
    if (mode === "need" ? !(need > 0) : !(amt > 0)) return { ok: false };
    var st = settleDay(); glSync(y1, y2, st);
    var R = [];
    for (var y = y1; y <= y2; y++) {
      var sel = $("gl-r-" + y); if (!sel) continue;
      var gi = BYISIN[sel.value], pin = $("gl-p-" + y);
      if (pin.getAttribute("data-isin") !== gi.isin) { pin.setAttribute("data-isin", gi.isin); pin.value = gi.price == null ? "" : gi.price; }
      var pr = parseFloat(pin.value); if (!(pr > 0)) return { ok: false, msg: "Enter a clean price for the " + y + " gilt." };
      var F = gflows(gi.coupon, pdate(gi.maturity), st, gi.exDiv); R.push({ year: y, g: gi, price: pr, F: F, dirty: pr + F.accrued });
    }
    if (!R.length) return { ok: false, msg: "No conventional gilt matures in the years you picked." };
    function inYear(F, yy, what) { return F.flows.reduce(function (s, f) { return s + (f.date.getUTCFullYear() === yy ? f[what] : 0); }, 0); }
    var k = R.length, X = null;
    if (mode === "even") { R.forEach(function (r) { r.nom = Math.max(0, Math.floor((amt / k - fee) / r.dirty * 1e4) / 100); }); }
    else {
      for (var i = k - 1; i >= 0; i--) { var r = R[i], later = 0; for (var j = i + 1; j < k; j++) later += R[j].u * inYear(R[j].F, r.year, "coupon") / 100; r.u = Math.max(0, (1 - later) / ((100 + inYear(r.F, r.year, "coupon")) / 100)); }
      var c1 = R.reduce(function (s, r) { return s + r.u * r.dirty / 100; }, 0);
      X = mode === "need" ? need : (amt - fee * k) / c1;
      if (!(X > 0)) return { ok: false, msg: "The amount doesn't cover the dealing charges." };
      R.forEach(function (r) { r.nom = Math.floor(r.u * X * 100) / 100; });
    }
    var L = R.filter(function (r) { return r.nom > 0; });
    if (!L.length) return { ok: false, msg: "The amount is too small to buy any gilts after dealing charges." };
    var nomAll = L.reduce(function (s, r) { return s + r.nom; }, 0), ais = aisOn(aisM, nomAll);
    function build(b) {
      var items = [];
      L.forEach(function (r, ri) { couponItems(r.F, r.nom, ais).forEach(function (it) { it.ri = ri; items.push(it); }); });
      items.sort(function (a, c) { return a.date - c.date; });
      var tx3 = taxCoupons(items, b, psa); items.forEach(function (it, q) { it.tax = tx3[q]; });
      return items;
    }
    var cost = L.reduce(function (s, r) { return s + r.nom * r.dirty / 100 + fee; }, 0);
    function summary(b) {
      var items = build(b), fl = [], flG = [];
      items.forEach(function (it) { var yr = (it.date - st) / (365.25 * DAY); fl.push({ yr: yr, v: it.amt - it.tax }); flG.push({ yr: yr, v: it.amt }); });
      L.forEach(function (r) { var md = pdate(r.g.maturity), yr = (md - st) / (365.25 * DAY); fl.push({ yr: yr, v: r.nom }); flG.push({ yr: yr, v: r.nom }); });
      var tax = items.reduce(function (s, it) { return s + it.tax; }, 0), cpn = items.reduce(function (s, it) { return s + it.amt; }, 0);
      var net = yAnnual(fl, cost), gross = yAnnual(flG, cost), tE = psa > 0 ? (cpn > 0 ? tax / cpn : 0) : avgRate(b, items.filter(function (it) { return it.amt > 0; }).map(function (it) { return it.date; }));
      return { items: items, net: net, gross: gross, eq: tE < 1 ? net / (1 - tE) : NaN, tax: tax, cpn: cpn };
    }
    var S = summary(band), nomT = L.reduce(function (s, r) { return s + r.nom; }, 0), gain = L.reduce(function (s, r) { return s + r.nom * (100 - r.price) / 100; }, 0), back = S.cpn - S.tax + nomT;
    var y0 = st.getUTCFullYear(), last = Math.max.apply(null, L.map(function (r) { return +r.g.maturity.slice(0, 4); })), yrs = [], byY = {};
    for (var yy = y0; yy <= last; yy++) { yrs.push(yy); byY[yy] = { c: 0, t: 0, red: 0 }; }
    S.items.forEach(function (it) { var b = byY[it.date.getUTCFullYear()]; b.c += it.amt; b.t += it.tax; });
    L.forEach(function (r) { byY[+r.g.maturity.slice(0, 4)].red += r.nom; });
    while (yrs.length > 1 && !(byY[yrs[0]].c + byY[yrs[0]].red > 0)) yrs.shift();
    var run = 0, rows = yrs.map(function (yy) { var b = byY[yy], get = b.c - b.t + b.red; run += get; return { cells: [String(yy), money(b.c, 0), b.t ? "\u2212" + money(b.t, 0) : money(0, 0), b.red ? money(b.red, 0) : "", money(b.c + b.red, 0), money(get, 0), money(run, 0)] }; });
    rows.push({ tot: 1, cells: ["Total", money(S.cpn, 0), S.tax ? "\u2212" + money(S.tax, 0) : money(0, 0), money(nomT, 0), money(S.cpn + nomT, 0), money(back, 0), ""] });
    var rungRows = L.map(function (r, ri) {
      var its = S.items.filter(function (it) { return it.ri === ri; }), cpnN = its.reduce(function (s, it) { return s + it.amt - it.tax; }, 0), c0 = r.nom * r.dirty / 100 + fee;
      var yl = yAnnual(its.map(function (it) { return { yr: (it.date - st) / (365.25 * DAY), v: it.amt - it.tax }; }).concat([{ yr: (pdate(r.g.maturity) - st) / (365.25 * DAY), v: r.nom }]), c0);
      return { cells: [String(r.year), r.g.name, money(r.price), money(r.nom, 0), money(c0, 0), money(cpnN, 0), money(r.nom * (100 - r.price) / 100, 0), p2(yl)] };
    });
    var bl = BANDS.map(function (b) { return b[0]; }), span = L[0].year === L[L.length - 1].year ? String(L[0].year) : L[0].year + " to " + L[L.length - 1].year;
    var gaps = []; for (var q = y1; q <= y2; q++) if (!$("gl-r-" + q)) gaps.push(q);
    var lead = mode === "need" ? "To get about " + m0(X) + " a year before tax from " + span + ", you'd put in about " + m0(cost) + " today, across " + L.length + " gilts."
      : m0(cost) + " spread across " + L.length + " gilts maturing " + span + (mode === "level" ? ", sized so each year pays back about " + m0(X) + " before tax," : "") + " brings back " + m0(S.cpn - S.tax) + " in coupons after tax, plus " + m0(nomT) + " as the gilts repay.";
    return { ok: true, extra: ais ? "Accrued Income Scheme applied: the accrued interest you pay on each gilt is taken off its first coupon before tax." : "The Accrued Income Scheme isn't applied, as the total nominal is £5,000 or less. Change this under More options if your securities add up to more.", head: p2(S.net), unit: "a year after tax", sub: lead + (gaps.length ? " No gilt matures in " + gaps.join(", ") + "." : ""),
      cards: [["You put in", m0(cost), "Clean prices plus accrued interest" + (fee ? " and dealing charges" : "")], ["Total back after tax", m0(back), m0(back - cost) + " more than you put in"], ["Coupons before tax", m0(S.cpn), "Tax on them: " + m0(S.tax)], [gain >= 0 ? "Gain as the gilts repay (no CGT)" : "Loss as the gilts repay", m0(Math.abs(gain)), "£100 repaid for each £100 nominal"], ["Yield before tax", p2(S.gross), "A year, for the whole ladder"], ["Equivalent savings rate", p2(S.eq), "The AER a savings account would need, after the same tax"]].concat(X ? [["Cash each year from " + span, m0(X), "Before tax, in the years a gilt repays"]] : []),
      chart: function (el) { stackBars(el, yrs, [{ name: "Gilts repaid", color: COL.teal, values: yrs.map(function (yy) { return byY[yy].red; }) }, { name: "Coupons after tax", color: COL.accent, values: yrs.map(function (yy) { return byY[yy].c - byY[yy].t; }) }], { label: "Bar chart: cash back each year from " + yrs[0] + " to " + yrs[yrs.length - 1] + ". In total " + m0(nomT) + " repaid and " + m0(S.cpn - S.tax) + " in coupons after tax.", yFmt: kfmt }); },
      legend: [{ name: "Gilts repaid", color: COL.teal, value: m0(nomT) }, { name: "Coupons after tax", color: COL.accent, value: m0(S.cpn - S.tax) }],
      table: { cols: ["Year", "Coupons", "Tax", "Repaid", "Cash before tax", "Cash after tax", "Running total"], rows: rows },
      sens: [{ title: "Rung by rung", note: "The gilt in each year, what it costs and what it brings back after tax at " + bandShort(band) + ".", cols: ["Year", "Gilt", "Clean price", "Nominal", "Cost", "Coupons after tax", "Gain at maturity", "Yield after tax"], rows: rungRows },
        { title: "Other tax rates", note: "Same gilts and amounts. * Rates announced at Budget 2026 for savings income from 6 April 2027; not law yet.", cols: ["Tax on coupons", "Yield after tax", "Tax over the life", "Total back after tax"], rows: bl.map(function (b) { var q2 = summary(b); return { hi: b === band, cells: [bandName(b) + (b === band ? " (yours)" : ""), p2(q2.net), m0(q2.tax), m0(q2.cpn - q2.tax + nomT)] }; }) }],
      example: lead.replace(/\.$/, "") + ". That's about " + p2(S.net) + " a year after " + bandShort(band) + " tax." };
  };
  if (KEY === "giltcalc" || KEY === "giltladder") {
    form.addEventListener("reset", function () { GL_KEY = null; });
    var pnote = function () { return GD ? "Filled in from " + GD.priceSourceShort + ", checked " + GD.pricesCheckedNice + ". Prices change every trading day: use the price your broker shows." + priceAge() : ""; };
    var ph = $("gc-price-h"); if (ph) ph.textContent = pnote();
    var rh = $("gl-rungs-h"); if (rh) rh.textContent = "We fill in the first gilt to mature in each year, with its price from " + (GD ? GD.priceSourceShort + " (checked " + GD.pricesCheckedNice + ")" : "the price list") + ". That's a starting point, not a recommendation: change the gilt or type your broker's price." + priceAge();
    // Drop gilts that mature before a purchase now would settle
    var stl = settleDay(), gp = $("gc-pick");
    if (gp) [].slice.call(gp.options).forEach(function (o) { var x = BYISIN[o.value]; if (x && !(pdate(x.maturity) > stl)) o.parentNode.removeChild(o); });
    if (gp) gp.addEventListener("change", function () { var x = BYISIN[gp.value]; if (!x) return; $("gc-coupon").value = x.coupon; $("gc-mat").value = x.maturity; $("gc-price").value = x.price == null ? "" : x.price; if (ph) ph.textContent = x.price == null ? "No price on file for this gilt: enter the price your broker shows." : pnote(); });
    var mo = $("gc-mode"), ah = $("gc-amt-h"), al = document.querySelector('label[for="gc-amt"]');
    var modeTxt = function () { if (!mo) return; var nm = mo.value === "nominal"; if (al) al.textContent = nm ? "Nominal to hold (£)" : "Amount to invest (£)"; if (ah) ah.textContent = nm ? "The face value. It's what the gilt repays at maturity." : "The cash you'd spend, including accrued interest and any dealing charge."; };
    if (mo) { mo.addEventListener("change", modeTxt); form.addEventListener("reset", function () { setTimeout(modeTxt, 0); }); modeTxt(); }
  }

  /* ---------- render ---------- */
  var def = DEFS[KEY]; if (!def) return;
  var last = null;
  function render() {
    var out; try { out = def(getter()); } catch (e) { out = { ok: false }; if (window.console) console.error(e); }
    last = out;
    var res = $("cp-results");
    res.classList.toggle("cp-na", !out.ok);
    if (!out.ok) {
      $("cp-head").innerHTML = '<span class="cp-head-na">' + esc(out.msg ? "Estimate not available" : "Check your figures") + "</span>";
      $("cp-sub").textContent = out.msg || "Enter a number in each box to see the result.";
      ["cp-cards", "cp-chart", "cp-legend", "cp-table", "cp-sens", "cp-extra"].forEach(function (id) { var e = $(id); if (e) e.innerHTML = ""; });
      $("cp-chart-desc").textContent = ""; return;
    }
    $("cp-head").innerHTML = '<b class="cp-big">' + esc(out.head) + "</b>" + (out.unit ? ' <span class="cp-unit">' + esc(out.unit) + "</span>" : "");
    $("cp-sub").textContent = out.sub;
    $("cp-cards").innerHTML = out.cards.map(function (c) { return '<div class="cp-card"><span>' + esc(c[0]) + "</span><b>" + esc(c[1]) + "</b>" + (c[2] ? "<small>" + esc(c[2]) + "</small>" : "") + "</div>"; }).join("");
    var ex = $("cp-extra"); if (ex) ex.textContent = out.extra || "";
    out.chart($("cp-chart"));
    var svg = $("cp-chart").querySelector("svg"); $("cp-chart-desc").textContent = svg ? svg.getAttribute("aria-label") : "";
    $("cp-legend").innerHTML = legend(out.legend.filter(function (l) { return l; })) + (out.legendNote ? '<li class="cp-lg-note">' + esc(out.legendNote) + "</li>" : "");
    $("cp-table").innerHTML = table(out.table.cols, out.table.rows, { caption: $("cp-table-h").textContent });
    $("cp-sens").innerHTML = (out.sens || []).map(function (s) { return '<h3 class="cp-h3">' + esc(s.title) + "</h3>" + (s.note ? '<p class="cp-note">' + esc(s.note) + "</p>" : "") + '<div class="table-scroll">' + table(s.cols, s.rows, { caption: s.title }) + "</div>"; }).join("");
  }
  // Summary box: example from the filled-in (default) figures, so it doesn't change as you type
  (function () { var el = $("cp-short-ex"); if (!el) return; try { var d = def(getter(DEF)); if (d.ok && d.example) el.textContent = d.example; } catch (e) { if (window.console) console.error(e); } })();
  form.addEventListener("input", render); form.addEventListener("change", render);
  form.addEventListener("submit", function (e) { e.preventDefault(); render(); var r = $("cp-results"); if (r && r.scrollIntoView && window.innerWidth < 900) r.scrollIntoView({ behavior: "smooth", block: "start" }); });
  form.addEventListener("reset", function (e) { e.preventDefault(); fields.forEach(function (f) { f.value = DEF[f.id]; }); if (history.replaceState) history.replaceState(null, "", location.pathname + location.hash); render(); });
  var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (last && last.ok) last.chart($("cp-chart")); }, 120); });
  // Gilt picker (gilts in issue), same list as the guide
  var gsel = $("gilt-pick");
  if (gsel) {
    fetch(root.getAttribute("data-gilts") || "/data/gilts.json").then(function (r) { return r.json(); }).then(function (j) { var now = new Date().toISOString().slice(0, 10);
      j.gilts.filter(function (g) { return g.maturity > now; }).forEach(function (g) { var o = document.createElement("option"); o.value = g.coupon + "|" + g.maturity; o.textContent = g.name + " (matures " + g.maturity + ")"; gsel.appendChild(o); });
      var s = $("gilt-src"); if (s) s.textContent = "Gilt list: " + j.source + ", close of business " + j.closeOfBusiness + " (fetched " + j.fetched + ")."; }).catch(function () {});
    gsel.addEventListener("change", function () { if (!gsel.value) return; var p = gsel.value.split("|"); $("gilt-coupon").value = p[0]; $("gilt-mat").value = p[1]; render(); });
  }
  // Share this result / print
  function link() { var q = new URLSearchParams(); fields.forEach(function (f) { if (!f.hasAttribute("data-noq") && f.value !== "") q.set(qname(f.id), f.value); }); return location.origin + location.pathname + "?" + q.toString() + "#calc"; }
  var cb = $("cp-copy"), msg = $("cp-copy-msg");
  if (cb) cb.addEventListener("click", function (e) { e.preventDefault(); var u = link(); if (history.replaceState) history.replaceState(null, "", u);
    function shown(t) { if (msg) { msg.textContent = t; msg.hidden = false; } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(function () { shown("Link copied. It opens this calculator with your figures filled in."); }, function () { shown("Copy this link: " + u); });
    else shown("Copy this link: " + u); });
  window.addEventListener("beforeprint", function () { [].forEach.call(document.querySelectorAll(".cp-adv"), function (d) { d.open = true; }); if (last && last.ok) last.chart($("cp-chart")); });
  var pb = $("cp-print"); if (pb) pb.addEventListener("click", function (e) { e.preventDefault(); window.print(); });
  render();
})();
