/* MoneyBySharma interactive in-browser trackers — 100% client-side, zero network requests */
(function () {
  "use strict";

  var app = document.getElementById("tracker-app");
  if (!app || !window.MBSXlsx) return;

  var KIND = app.getAttribute("data-tracker");
  var X = window.MBSXlsx;

  function num(v) {
    var n = parseFloat(v);
    return isFinite(n) ? n : 0;
  }

  function fmtGBP(v) {
    var n = isFinite(v) ? v : 0;
    var neg = n < -0.005;
    var abs = Math.abs(n);
    return (neg ? "-£" : "£") + abs.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtGBP0(v) {
    var n = isFinite(v) ? v : 0;
    var neg = n < -0.5;
    var abs = Math.round(Math.abs(n));
    return (neg ? "-£" : "£") + abs.toLocaleString("en-GB");
  }

  function fmtPct(v) {
    return (isFinite(v) ? v : 0).toFixed(1) + "%";
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function setStatus(msg) {
    var el = app.querySelector("[data-status]");
    if (el) el.textContent = msg;
  }

  function kpiHtml(label, value, sub, tone) {
    var cls = "trk-kpi" + (tone === "warn" ? " is-warn" : tone === "ok" ? " is-ok" : "");
    return '<div class="' + cls + '"><span class="trk-kpi-lbl">' + esc(label) + '</span>' +
      '<strong class="trk-kpi-val">' + esc(value) + '</strong>' +
      (sub ? '<span class="trk-kpi-sub">' + esc(sub) + '</span>' : '') + '</div>';
  }

  function toolbarHtml(staticHref, staticLabel) {
    return '<div class="trk-toolbar">' +
      '<button type="button" class="trk-btn trk-btn-accent" data-action="download">Download my spreadsheet (.xlsx)</button>' +
      '<button type="button" class="trk-btn trk-btn-ghost" data-action="clear">Clear examples</button>' +
      '<button type="button" class="trk-btn trk-btn-ghost" data-action="reset">Reset examples</button>' +
      '</div>' +
      '<p class="trk-status" data-status aria-live="polite"></p>';
  }

  // Bottom download callout: sits right below the tables/results and above the secondary static template box.
  function bottomCtaHtml() {
    return '<div class="trk-bottom-cta">' +
      '<div class="trk-bottom-cta-text"><h2>Finished adding your figures?</h2>' +
      '<p>Download everything you have keyed in so far as a spreadsheet with live working formulas, so you can carry on in Excel, Google Sheets or Apple Numbers. It is generated on your device, and your numbers stay in your browser.</p></div>' +
      '<button type="button" class="trk-btn trk-btn-accent trk-bottom-cta-btn" data-action="download">Download my spreadsheet (.xlsx)</button>' +
      '</div>';
  }

  function staticBoxHtml(staticHref, staticTitle) {
    return '<div class="trk-static-box">' +
      '<div><strong>Prefer the blank template?</strong><br><span class="hint">Download the static Excel workbook (' + esc(staticTitle) + ') — works in Excel, Google Sheets and Apple Numbers, no macros.</span></div>' +
      '<a class="trk-btn trk-btn-soft" href="' + esc(staticHref) + '" download>Download static template (.xlsx)</a>' +
      '</div>';
  }

  // =========================================================================
  // 1. MONTHLY BUDGET & EMERGENCY FUND PLANNER
  // =========================================================================
  function initBudget() {
    function getExamples() {
      return {
        efMonths: 6,
        efCurrent: 4200,
        efMonthly: 350,
        incomes: [
          { name: "Monthly take-home salary", amount: 2850 },
          { name: "Partner / second income", amount: 1400 },
          { name: "Side income / Child Benefit", amount: 105 }
        ],
        essentials: [
          { cat: "Housing", name: "Mortgage or rent", amount: 1150 },
          { cat: "Bills", name: "Council tax", amount: 175 },
          { cat: "Bills", name: "Gas & electricity", amount: 155 },
          { cat: "Bills", name: "Water & broadband", amount: 72 },
          { cat: "Food", name: "Groceries & household", amount: 460 },
          { cat: "Transport", name: "Fuel / rail / car insurance", amount: 220 },
          { cat: "Insurance", name: "Home & life cover", amount: 58 }
        ],
        discretionary: [
          { cat: "Lifestyle", name: "Eating out & takeaways", amount: 160 },
          { cat: "Lifestyle", name: "Subscriptions & streaming", amount: 48 },
          { cat: "Lifestyle", name: "Clothes, hobbies & gifts", amount: 140 },
          { cat: "Savings", name: "Emergency fund top-up", amount: 350 },
          { cat: "Savings", name: "ISA / long-term investing", amount: 400 }
        ]
      };
    }

    function getBlank() {
      return {
        efMonths: 3,
        efCurrent: 0,
        efMonthly: 0,
        incomes: [{ name: "", amount: 0 }],
        essentials: [{ cat: "Housing", name: "", amount: 0 }],
        discretionary: [{ cat: "Lifestyle", name: "", amount: 0 }]
      };
    }

    var state = getExamples();

    function render() {
      var html = toolbarHtml() +
        '<div class="trk-kpis" data-kpis></div>' +
        '<div class="trk-panel">' +
          '<div class="trk-panel-head"><h2>1. Monthly income (take-home)</h2>' +
          '<button type="button" class="trk-btn trk-btn-soft" data-add="incomes">+ Add income row</button></div>' +
          '<div class="trk-table-wrap"><table class="trk-table"><thead><tr>' +
          '<th>Income source</th><th style="width:150px">Monthly (£)</th><th style="width:130px;text-align:right">Annual (£)</th><th style="width:52px"></th>' +
          '</tr></thead><tbody data-list="incomes"></tbody></table></div>' +
        '</div>' +
        '<div class="trk-panel">' +
          '<div class="trk-panel-head"><h2>2. Essential &amp; fixed monthly spending</h2>' +
          '<button type="button" class="trk-btn trk-btn-soft" data-add="essentials">+ Add essential row</button></div>' +
          '<div class="trk-table-wrap"><table class="trk-table"><thead><tr>' +
          '<th style="width:150px">Category</th><th>Item</th><th style="width:150px">Monthly (£)</th><th style="width:130px;text-align:right">Annual (£)</th><th style="width:52px"></th>' +
          '</tr></thead><tbody data-list="essentials"></tbody></table></div>' +
        '</div>' +
        '<div class="trk-panel">' +
          '<div class="trk-panel-head"><h2>3. Discretionary spending &amp; planned savings</h2>' +
          '<button type="button" class="trk-btn trk-btn-soft" data-add="discretionary">+ Add row</button></div>' +
          '<div class="trk-table-wrap"><table class="trk-table"><thead><tr>' +
          '<th style="width:150px">Category</th><th>Item</th><th style="width:150px">Monthly (£)</th><th style="width:130px;text-align:right">Annual (£)</th><th style="width:52px"></th>' +
          '</tr></thead><tbody data-list="discretionary"></tbody></table></div>' +
        '</div>' +
        '<div class="trk-panel">' +
          '<div class="trk-panel-head"><h2>4. Emergency fund target</h2></div>' +
          '<div class="trk-controls">' +
            '<div class="trk-field"><label for="ef-months">Target months of essential spending</label><input id="ef-months" type="number" min="1" max="24" step="1" value="' + state.efMonths + '"></div>' +
            '<div class="trk-field"><label for="ef-current">Current emergency savings (£)</label><input id="ef-current" type="number" min="0" step="50" value="' + state.efCurrent + '"></div>' +
            '<div class="trk-field"><label for="ef-monthly">Monthly contribution to emergency fund (£)</label><input id="ef-monthly" type="number" min="0" step="10" value="' + state.efMonthly + '"></div>' +
          '</div>' +
        '</div>' +
        bottomCtaHtml() +
        staticBoxHtml("../assets/downloads/moneybysharma-monthly-budget-emergency-fund.xlsx", "Monthly Budget & Emergency Fund");

      app.innerHTML = html;
      renderRows();
      recalc();
    }

    function renderRows() {
      var incBody = app.querySelector('[data-list="incomes"]');
      incBody.innerHTML = state.incomes.map(function (r, i) {
        return '<tr><td><input type="text" data-g="incomes" data-i="' + i + '" data-k="name" value="' + esc(r.name) + '" placeholder="e.g. Salary"></td>' +
          '<td><input type="number" step="10" min="0" data-g="incomes" data-i="' + i + '" data-k="amount" value="' + r.amount + '"></td>' +
          '<td class="trk-calc" data-ann="incomes-' + i + '">' + fmtGBP(num(r.amount) * 12) + '</td>' +
          '<td><button type="button" class="trk-rm" data-rm="incomes" data-i="' + i + '" aria-label="Remove row">&times;</button></td></tr>';
      }).join("");

      ["essentials", "discretionary"].forEach(function (g) {
        var opts = g === "essentials"
          ? ["Housing", "Bills", "Food", "Transport", "Insurance", "Debt minimums", "Childcare", "Other"]
          : ["Lifestyle", "Savings", "Investing", "Holidays", "Gifts", "Other"];
        var body = app.querySelector('[data-list="' + g + '"]');
        body.innerHTML = state[g].map(function (r, i) {
          var sel = opts.map(function (o) {
            return '<option value="' + esc(o) + '"' + (r.cat === o ? " selected" : "") + '>' + esc(o) + '</option>';
          }).join("");
          return '<tr><td><select data-g="' + g + '" data-i="' + i + '" data-k="cat">' + sel + '</select></td>' +
            '<td><input type="text" data-g="' + g + '" data-i="' + i + '" data-k="name" value="' + esc(r.name) + '" placeholder="Description"></td>' +
            '<td><input type="number" step="5" min="0" data-g="' + g + '" data-i="' + i + '" data-k="amount" value="' + r.amount + '"></td>' +
            '<td class="trk-calc" data-ann="' + g + '-' + i + '">' + fmtGBP(num(r.amount) * 12) + '</td>' +
            '<td><button type="button" class="trk-rm" data-rm="' + g + '" data-i="' + i + '" aria-label="Remove row">&times;</button></td></tr>';
        }).join("");
      });
    }

    function recalc() {
      var inc = state.incomes.reduce(function (s, r) { return s + num(r.amount); }, 0);
      var ess = state.essentials.reduce(function (s, r) { return s + num(r.amount); }, 0);
      var disc = state.discretionary.reduce(function (s, r) { return s + num(r.amount); }, 0);
      var totalOut = ess + disc;
      var surplus = inc - totalOut;
      var plannedSav = state.discretionary.reduce(function (s, r) {
        return s + ((r.cat === "Savings" || r.cat === "Investing") ? num(r.amount) : 0);
      }, 0);
      var savingsRate = inc > 0 ? ((plannedSav + Math.max(0, surplus)) / inc) * 100 : 0;
      var target = ess * Math.max(1, num(state.efMonths));
      var gap = Math.max(0, target - num(state.efCurrent));
      var monthsToTarget = gap <= 0 ? 0 : (num(state.efMonthly) > 0 ? Math.ceil(gap / num(state.efMonthly)) : null);

      state.incomes.forEach(function (r, i) {
        var el = app.querySelector('[data-ann="incomes-' + i + '"]');
        if (el) el.textContent = fmtGBP(num(r.amount) * 12);
      });
      ["essentials", "discretionary"].forEach(function (g) {
        state[g].forEach(function (r, i) {
          var el = app.querySelector('[data-ann="' + g + '-' + i + '"]');
          if (el) el.textContent = fmtGBP(num(r.amount) * 12);
        });
      });

      var kpis = app.querySelector("[data-kpis]");
      kpis.innerHTML =
        kpiHtml("Monthly income", fmtGBP(inc), fmtGBP0(inc * 12) + " a year") +
        kpiHtml("Essential spending", fmtGBP(ess), inc > 0 ? fmtPct((ess / inc) * 100) + " of income" : "") +
        kpiHtml("Total outgoings", fmtGBP(totalOut), "Essentials + discretionary & savings") +
        kpiHtml(surplus >= 0 ? "Monthly surplus" : "Monthly shortfall", fmtGBP(surplus), surplus >= 0 ? "Unallocated cash each month" : "Outgoings exceed income", surplus < 0 ? "warn" : "ok") +
        kpiHtml("Savings rate", fmtPct(savingsRate), "Planned savings + surplus") +
        kpiHtml("Emergency fund target", fmtGBP0(target), num(state.efMonths) + " months (3m: " + fmtGBP0(ess * 3) + " · 6m: " + fmtGBP0(ess * 6) + ")") +
        kpiHtml("Gap to target", fmtGBP0(gap), gap <= 0 ? "Target reached" : (monthsToTarget ? monthsToTarget + " months at " + fmtGBP0(state.efMonthly) + "/mo" : "Add monthly contribution"), gap <= 0 ? "ok" : "");
    }

    function exportXlsx() {
      var rows1 = [
        [{ v: "MoneyBySharma — Monthly Budget & Emergency Fund Planner", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }],
        [{ v: "Light-teal cells are your inputs. White cells recalculate automatically. Information only — not financial advice.", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }],
        [],
        [{ v: "1. MONTHLY INCOME", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }],
        [{ v: "Income Source", s: 3 }, { v: "Notes", s: 3 }, { v: "Monthly (£)", s: 3 }, { v: "Annual (£)", s: 3 }]
      ];
      var incStart = 6;
      var incList = state.incomes.length ? state.incomes : [{ name: "Income", amount: 0 }];
      incList.forEach(function (r, idx) {
        var rn = incStart + idx;
        rows1.push([{ v: r.name || "Income", s: 4 }, { v: "", s: 4 }, { v: num(r.amount), s: 5 }, { f: "C" + rn + "*12", s: 9 }]);
      });
      var incEnd = incStart + incList.length - 1;
      var incTotRow = incEnd + 1;
      rows1.push([{ v: "Total Monthly Income", s: 12 }, { v: "", s: 12 }, { f: "SUM(C" + incStart + ":C" + incEnd + ")", s: 13 }, { f: "SUM(D" + incStart + ":D" + incEnd + ")", s: 13 }]);
      rows1.push([]);

      var essHeadRow = rows1.length + 1;
      rows1.push([{ v: "2. ESSENTIAL & FIXED SPENDING", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }]);
      rows1.push([{ v: "Category", s: 3 }, { v: "Item", s: 3 }, { v: "Monthly (£)", s: 3 }, { v: "Annual (£)", s: 3 }]);
      var essStart = rows1.length + 1;
      var essList = state.essentials.length ? state.essentials : [{ cat: "Housing", name: "Item", amount: 0 }];
      essList.forEach(function (r, idx) {
        var rn = essStart + idx;
        rows1.push([{ v: r.cat || "Essential", s: 4 }, { v: r.name || "Item", s: 4 }, { v: num(r.amount), s: 5 }, { f: "C" + rn + "*12", s: 9 }]);
      });
      var essEnd = essStart + essList.length - 1;
      var essTotRow = essEnd + 1;
      rows1.push([{ v: "Total Essential Spending", s: 12 }, { v: "", s: 12 }, { f: "SUM(C" + essStart + ":C" + essEnd + ")", s: 13 }, { f: "SUM(D" + essStart + ":D" + essEnd + ")", s: 13 }]);
      rows1.push([]);

      rows1.push([{ v: "3. DISCRETIONARY SPENDING & PLANNED SAVINGS", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }]);
      rows1.push([{ v: "Category", s: 3 }, { v: "Item", s: 3 }, { v: "Monthly (£)", s: 3 }, { v: "Annual (£)", s: 3 }]);
      var discStart = rows1.length + 1;
      var discList = state.discretionary.length ? state.discretionary : [{ cat: "Lifestyle", name: "Item", amount: 0 }];
      discList.forEach(function (r, idx) {
        var rn = discStart + idx;
        rows1.push([{ v: r.cat || "Discretionary", s: 4 }, { v: r.name || "Item", s: 4 }, { v: num(r.amount), s: 5 }, { f: "C" + rn + "*12", s: 9 }]);
      });
      var discEnd = discStart + discList.length - 1;
      var discTotRow = discEnd + 1;
      rows1.push([{ v: "Total Discretionary & Savings", s: 12 }, { v: "", s: 12 }, { f: "SUM(C" + discStart + ":C" + discEnd + ")", s: 13 }, { f: "SUM(D" + discStart + ":D" + discEnd + ")", s: 13 }]);
      rows1.push([]);

      rows1.push([{ v: "4. BUDGET SUMMARY", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }]);
      rows1.push([{ v: "Metric", s: 3 }, { v: "Notes", s: 3 }, { v: "Monthly (£)", s: 3 }, { v: "Annual (£)", s: 3 }]);
      var sumOutRow = rows1.length + 1;
      rows1.push([{ v: "Total Outgoings", s: 8 }, { v: "Essentials + Discretionary & Savings", s: 8 }, { f: "C" + essTotRow + "+C" + discTotRow, s: 9 }, { f: "C" + sumOutRow + "*12", s: 9 }]);
      var sumSurplusRow = rows1.length + 1;
      rows1.push([{ v: "Monthly Surplus / (Shortfall)", s: 12 }, { v: "Income minus Total Outgoings", s: 12 }, { f: "C" + incTotRow + "-C" + sumOutRow, s: 13 }, { f: "C" + sumSurplusRow + "*12", s: 13 }]);
      var sumSavRow = rows1.length + 1;
      rows1.push([{ v: "Planned Savings & Investing", s: 8 }, { v: "Rows tagged Savings or Investing", s: 8 }, { f: 'SUMIF(A' + discStart + ':A' + discEnd + ',"Savings",C' + discStart + ':C' + discEnd + ')+SUMIF(A' + discStart + ':A' + discEnd + ',"Investing",C' + discStart + ':C' + discEnd + ')', s: 9 }, { f: "C" + sumSavRow + "*12", s: 9 }]);
      rows1.push([{ v: "Effective Savings Rate", s: 12 }, { v: "(Planned Savings + Positive Surplus) / Income", s: 12 }, { f: "IF(C" + incTotRow + ">0,(C" + sumSavRow + "+MAX(0,C" + sumSurplusRow + "))/C" + incTotRow + ",0)", s: 15 }, { v: "", s: 12 }]);

      var rows2 = [
        [{ v: "MoneyBySharma — Emergency Fund Planner", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }],
        [{ v: "Linked to your Monthly Budget sheet. Information only — not financial advice.", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }],
        [],
        [{ v: "Item", s: 3 }, { v: "Value", s: 3 }, { v: "Notes", s: 3 }],
        [{ v: "Monthly Essential Spending", s: 8 }, { f: "'Monthly Budget'!C" + essTotRow, s: 9 }, { v: "Pulled from Monthly Budget", s: 8 }],
        [{ v: "Target Months of Essentials", s: 4 }, { v: Math.max(1, num(state.efMonths)), s: 6 }, { v: "Common UK guide: 3 to 6 months", s: 8 }],
        [{ v: "Current Emergency Savings", s: 4 }, { v: num(state.efCurrent), s: 5 }, { v: "Held in easy-access cash", s: 8 }],
        [{ v: "Monthly Contribution", s: 4 }, { v: num(state.efMonthly), s: 5 }, { v: "Amount you set aside each month", s: 8 }],
        [],
        [{ v: "3-Month Benchmark", s: 8 }, { f: "B5*3", s: 9 }, { v: "3 x essential monthly spending", s: 8 }],
        [{ v: "6-Month Benchmark", s: 8 }, { f: "B5*6", s: 9 }, { v: "6 x essential monthly spending", s: 8 }],
        [{ v: "Your Emergency Fund Target", s: 12 }, { f: "B5*B6", s: 13 }, { v: "Essentials x Target Months", s: 12 }],
        [{ v: "Gap to Target", s: 12 }, { f: "MAX(0,B12-B7)", s: 13 }, { v: "£0 when target is met", s: 12 }],
        [{ v: "Estimated Months to Target", s: 16 }, { f: "IF(B13<=0,0,IF(B8>0,ROUNDUP(B13/B8,0),0))", s: 14 }, { v: "0 if already met or no monthly contribution", s: 8 }]
      ];

      X.downloadWorkbook("moneybysharma-monthly-budget-custom.xlsx", [
        { name: "Monthly Budget", cols: [28, 30, 16, 16], rows: rows1, merges: ["A1:D1", "A2:D2"] },
        { name: "Emergency Fund", cols: [30, 18, 38], rows: rows2, merges: ["A1:C1", "A2:C2"] }
      ]);
      setStatus("Downloaded moneybysharma-monthly-budget-custom.xlsx with live formulas.");
    }

    app.addEventListener("input", function (e) {
      var t = e.target;
      if (t.id === "ef-months") { state.efMonths = num(t.value); recalc(); return; }
      if (t.id === "ef-current") { state.efCurrent = num(t.value); recalc(); return; }
      if (t.id === "ef-monthly") { state.efMonthly = num(t.value); recalc(); return; }
      var g = t.getAttribute("data-g");
      if (!g) return;
      var i = parseInt(t.getAttribute("data-i"), 10);
      var k = t.getAttribute("data-k");
      state[g][i][k] = k === "amount" ? num(t.value) : t.value;
      recalc();
    });

    app.addEventListener("change", function (e) {
      var t = e.target;
      var g = t.getAttribute("data-g");
      if (!g) return;
      var i = parseInt(t.getAttribute("data-i"), 10);
      var k = t.getAttribute("data-k");
      state[g][i][k] = k === "amount" ? num(t.value) : t.value;
      recalc();
    });

    app.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      var act = btn.getAttribute("data-action");
      if (act === "download") { exportXlsx(); return; }
      if (act === "clear") { state = getBlank(); render(); setStatus("Cleared example figures."); return; }
      if (act === "reset") { state = getExamples(); render(); setStatus("Restored UK example figures."); return; }
      var addG = btn.getAttribute("data-add");
      if (addG) {
        if (addG === "incomes") state.incomes.push({ name: "", amount: 0 });
        else if (addG === "essentials") state.essentials.push({ cat: "Bills", name: "", amount: 0 });
        else state.discretionary.push({ cat: "Lifestyle", name: "", amount: 0 });
        renderRows(); recalc(); return;
      }
      var rmG = btn.getAttribute("data-rm");
      if (rmG) {
        var idx = parseInt(btn.getAttribute("data-i"), 10);
        if (state[rmG].length > 1) { state[rmG].splice(idx, 1); renderRows(); recalc(); }
      }
    });

    render();
  }

  // =========================================================================
  // 2. BILLS, SUBSCRIPTIONS & RENEWALS TRACKER
  // =========================================================================
  function initBills() {
    var FREQS = ["Monthly", "Annual", "Quarterly", "Weekly"];
    var CATS = ["Broadband & Mobile", "Insurance", "Streaming & Media", "Utilities", "Memberships", "Software", "Other"];
    var STATUSES = ["Keep", "Review", "Cancel"];

    function getExamples() {
      return [
        { name: "Home broadband (fibre)", cat: "Broadband & Mobile", freq: "Monthly", cost: 34, renewal: "2027-03-15", status: "Review" },
        { name: "SIM-only mobile plan", cat: "Broadband & Mobile", freq: "Monthly", cost: 12, renewal: "2027-02-01", status: "Keep" },
        { name: "Home buildings & contents", cat: "Insurance", freq: "Annual", cost: 310, renewal: "2027-01-28", status: "Review" },
        { name: "Car insurance", cat: "Insurance", freq: "Annual", cost: 540, renewal: "2027-04-10", status: "Review" },
        { name: "Streaming bundle", cat: "Streaming & Media", freq: "Monthly", cost: 17.99, renewal: "", status: "Cancel" },
        { name: "Music subscription", cat: "Streaming & Media", freq: "Monthly", cost: 12.99, renewal: "", status: "Keep" },
        { name: "Gym membership", cat: "Memberships", freq: "Monthly", cost: 38, renewal: "2027-02-15", status: "Cancel" },
        { name: "Cloud storage", cat: "Software", freq: "Annual", cost: 24.99, renewal: "2027-06-01", status: "Keep" }
      ];
    }

    function getBlank() {
      return [{ name: "", cat: "Broadband & Mobile", freq: "Monthly", cost: 0, renewal: "", status: "Keep" }];
    }

    var rows = getExamples();

    function toMonthly(r) {
      var c = num(r.cost);
      if (r.freq === "Annual") return c / 12;
      if (r.freq === "Quarterly") return c / 3;
      if (r.freq === "Weekly") return (c * 52) / 12;
      return c;
    }

    function render() {
      app.innerHTML = toolbarHtml() +
        '<div class="trk-kpis" data-kpis></div>' +
        '<div class="trk-panel">' +
          '<div class="trk-panel-head"><h2>Your bills, subscriptions &amp; renewals</h2>' +
          '<button type="button" class="trk-btn trk-btn-soft" data-add="1">+ Add bill or subscription</button></div>' +
          '<div class="trk-table-wrap"><table class="trk-table"><thead><tr>' +
          '<th>Bill / provider</th><th style="width:150px">Category</th><th style="width:120px">Frequency</th>' +
          '<th style="width:115px">Cost (£)</th><th style="width:110px;text-align:right">Monthly (£)</th>' +
          '<th style="width:110px;text-align:right">Annual (£)</th><th style="width:140px">Renewal date</th>' +
          '<th style="width:105px">Action</th><th style="width:48px"></th>' +
          '</tr></thead><tbody data-body></tbody></table></div>' +
        '</div>' +
        bottomCtaHtml() +
        staticBoxHtml("../assets/downloads/moneybysharma-bills-subscriptions-renewals.xlsx", "Bills, Subscriptions & Renewals");
      renderRows();
      recalc();
    }

    function renderRows() {
      var body = app.querySelector("[data-body]");
      body.innerHTML = rows.map(function (r, i) {
        var m = toMonthly(r);
        return '<tr>' +
          '<td><input type="text" data-i="' + i + '" data-k="name" value="' + esc(r.name) + '" placeholder="e.g. Broadband"></td>' +
          '<td><select data-i="' + i + '" data-k="cat">' + CATS.map(function (o) { return '<option' + (r.cat === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join("") + '</select></td>' +
          '<td><select data-i="' + i + '" data-k="freq">' + FREQS.map(function (o) { return '<option' + (r.freq === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join("") + '</select></td>' +
          '<td><input type="number" step="0.01" min="0" data-i="' + i + '" data-k="cost" value="' + r.cost + '"></td>' +
          '<td class="trk-calc" data-m="' + i + '">' + fmtGBP(m) + '</td>' +
          '<td class="trk-calc" data-a="' + i + '">' + fmtGBP(m * 12) + '</td>' +
          '<td><input type="date" data-i="' + i + '" data-k="renewal" value="' + esc(r.renewal) + '"></td>' +
          '<td><select data-i="' + i + '" data-k="status">' + STATUSES.map(function (o) { return '<option' + (r.status === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join("") + '</select></td>' +
          '<td><button type="button" class="trk-rm" data-rm="' + i + '" aria-label="Remove row">&times;</button></td>' +
          '</tr>';
      }).join("");
    }

    function recalc() {
      var totM = 0, cancelA = 0, reviewA = 0, renewals = 0;
      rows.forEach(function (r, i) {
        var m = toMonthly(r);
        var a = m * 12;
        totM += m;
        if (r.status === "Cancel") cancelA += a;
        if (r.status === "Review") reviewA += a;
        if (r.renewal) renewals++;
        var em = app.querySelector('[data-m="' + i + '"]');
        var ea = app.querySelector('[data-a="' + i + '"]');
        if (em) em.textContent = fmtGBP(m);
        if (ea) ea.textContent = fmtGBP(a);
      });
      var totA = totM * 12;
      app.querySelector("[data-kpis]").innerHTML =
        kpiHtml("Monthly equivalent", fmtGBP(totM), rows.length + " items tracked") +
        kpiHtml("Annual total", fmtGBP(totA), "All frequencies combined") +
        kpiHtml("Marked to Cancel", fmtGBP(cancelA) + "/yr", fmtGBP(cancelA / 12) + "/mo immediate saving", cancelA > 0 ? "ok" : "") +
        kpiHtml("Marked to Review", fmtGBP(reviewA) + "/yr", "Worth haggling or switching") +
        kpiHtml("Renewals logged", String(renewals), "Items with a renewal date");
    }

    function exportXlsx() {
      var list = rows.length ? rows : getBlank();
      var s1 = [
        [{ v: "MoneyBySharma — Bills, Subscriptions & Renewals Tracker", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }],
        [{ v: "Light-teal cells are your inputs. Monthly & annual totals calculate automatically. Information only — not financial advice.", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }],
        [],
        [
          { v: "Bill / Provider", s: 3 }, { v: "Category", s: 3 }, { v: "Frequency", s: 3 },
          { v: "Cost per Period (£)", s: 3 }, { v: "Monthly Equivalent (£)", s: 3 },
          { v: "Annual Cost (£)", s: 3 }, { v: "Renewal / End Date", s: 3 }, { v: "Status", s: 3 }
        ]
      ];
      var startR = 5;
      list.forEach(function (r, idx) {
        var rn = startR + idx;
        s1.push([
          { v: r.name || "Item", s: 4 },
          { v: r.cat || "Other", s: 4 },
          { v: r.freq || "Monthly", s: 4 },
          { v: num(r.cost), s: 5 },
          { f: 'IF(C' + rn + '="Annual",D' + rn + '/12,IF(C' + rn + '="Quarterly",D' + rn + '/3,IF(C' + rn + '="Weekly",D' + rn + '*52/12,D' + rn + ')))', s: 9 },
          { f: "E" + rn + "*12", s: 9 },
          { v: r.renewal || "", s: 4 },
          { v: r.status || "Keep", s: 4 }
        ]);
      });
      var endR = startR + list.length - 1;
      var totR = endR + 1;
      s1.push([
        { v: "Total", s: 12 }, { v: "", s: 12 }, { v: "", s: 12 }, { v: "", s: 12 },
        { f: "SUM(E" + startR + ":E" + endR + ")", s: 13 },
        { f: "SUM(F" + startR + ":F" + endR + ")", s: 13 },
        { v: "", s: 12 }, { v: "", s: 12 }
      ]);

      var s2 = [
        [{ v: "MoneyBySharma — Bills & Savings Summary", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }],
        [{ v: "Auto-linked to your Bills & Renewals sheet.", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }],
        [],
        [{ v: "Summary Metric", s: 3 }, { v: "Value", s: 3 }, { v: "Notes", s: 3 }],
        [{ v: "Total Monthly Equivalent", s: 8 }, { f: "'Bills & Renewals'!E" + totR, s: 9 }, { v: "Combined monthly run rate", s: 8 }],
        [{ v: "Total Annual Spend", s: 12 }, { f: "'Bills & Renewals'!F" + totR, s: 13 }, { v: "Combined yearly spend", s: 12 }],
        [{ v: "Annual Spend Marked 'Cancel'", s: 8 }, { f: "SUMIF('Bills & Renewals'!H" + startR + ":H" + endR + ',"Cancel",' + "'Bills & Renewals'!F" + startR + ":F" + endR + ")", s: 9 }, { v: "Direct saving if cancelled", s: 8 }],
        [{ v: "Annual Spend Marked 'Review'", s: 8 }, { f: "SUMIF('Bills & Renewals'!H" + startR + ":H" + endR + ',"Review",' + "'Bills & Renewals'!F" + startR + ":F" + endR + ")", s: 9 }, { v: "Potential saving by switching or haggling", s: 8 }],
        [{ v: "Total Cancel + Review Pool", s: 16 }, { f: "B7+B8", s: 17 }, { v: "Annual spend up for review or cancellation", s: 8 }],
        [{ v: "Items Marked Keep", s: 8 }, { f: "COUNTIF('Bills & Renewals'!H" + startR + ":H" + endR + ',"Keep")', s: 10 }, { v: "", s: 8 }],
        [{ v: "Items Marked Review", s: 8 }, { f: "COUNTIF('Bills & Renewals'!H" + startR + ":H" + endR + ',"Review")', s: 10 }, { v: "", s: 8 }],
        [{ v: "Items Marked Cancel", s: 8 }, { f: "COUNTIF('Bills & Renewals'!H" + startR + ":H" + endR + ',"Cancel")', s: 10 }, { v: "", s: 8 }]
      ];

      X.downloadWorkbook("moneybysharma-bills-renewals-custom.xlsx", [
        { name: "Bills & Renewals", cols: [28, 20, 14, 18, 20, 18, 18, 12], rows: s1, merges: ["A1:H1", "A2:H2"] },
        { name: "Summary & Savings", cols: [30, 18, 38], rows: s2, merges: ["A1:C1", "A2:C2"] }
      ]);
      setStatus("Downloaded moneybysharma-bills-renewals-custom.xlsx with live formulas.");
    }

    app.addEventListener("input", function (e) {
      var t = e.target;
      var i = t.getAttribute("data-i");
      if (i == null) return;
      var k = t.getAttribute("data-k");
      rows[parseInt(i, 10)][k] = k === "cost" ? num(t.value) : t.value;
      recalc();
    });
    app.addEventListener("change", function (e) {
      var t = e.target;
      var i = t.getAttribute("data-i");
      if (i == null) return;
      var k = t.getAttribute("data-k");
      rows[parseInt(i, 10)][k] = k === "cost" ? num(t.value) : t.value;
      recalc();
    });
    app.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      var act = btn.getAttribute("data-action");
      if (act === "download") { exportXlsx(); return; }
      if (act === "clear") { rows = getBlank(); render(); setStatus("Cleared example figures."); return; }
      if (act === "reset") { rows = getExamples(); render(); setStatus("Restored UK example figures."); return; }
      if (btn.getAttribute("data-add")) {
        rows.push({ name: "", cat: "Other", freq: "Monthly", cost: 0, renewal: "", status: "Keep" });
        renderRows(); recalc(); return;
      }
      var rm = btn.getAttribute("data-rm");
      if (rm != null && rows.length > 1) {
        rows.splice(parseInt(rm, 10), 1);
        renderRows(); recalc();
      }
    });

    render();
  }

  // =========================================================================
  // 3. DEBT PAYOFF PLANNER — MINIMUMS VS AVALANCHE VS SNOWBALL
  // =========================================================================
  function initDebt() {
    var TYPES = ["Credit Card", "Store Card", "Personal Loan", "Overdraft", "Car Finance", "BNPL", "Other"];

    function getExamples() {
      return {
        extra: 200,
        debts: [
          { name: "High-APR Credit Card", type: "Credit Card", balance: 3200, apr: 29.9, minPay: 95 },
          { name: "Store Card", type: "Store Card", balance: 850, apr: 34.9, minPay: 35 },
          { name: "Everyday Credit Card", type: "Credit Card", balance: 1850, apr: 22.9, minPay: 55 },
          { name: "Personal Loan", type: "Personal Loan", balance: 4500, apr: 8.9, minPay: 145 },
          { name: "Arranged Overdraft", type: "Overdraft", balance: 600, apr: 39.9, minPay: 30 }
        ]
      };
    }

    function getBlank() {
      return {
        extra: 0,
        debts: [{ name: "", type: "Credit Card", balance: 0, apr: 0, minPay: 0 }]
      };
    }

    var state = getExamples();

    function simulate(debts, extra, mode) {
      // mode: "minimums" | "avalanche" | "snowball"
      var items = debts.map(function (d, idx) {
        return {
          origIdx: idx,
          name: d.name || ("Debt " + (idx + 1)),
          bal: Math.max(0, num(d.balance)),
          apr: Math.max(0, num(d.apr)) / 100,
          minPay: Math.max(0, num(d.minPay))
        };
      });

      var order = items.slice();
      if (mode === "avalanche") {
        order.sort(function (a, b) { return (b.apr - a.apr) || (a.bal - b.bal) || (a.origIdx - b.origIdx); });
      } else if (mode === "snowball") {
        order.sort(function (a, b) { return (a.bal - b.bal) || (b.apr - a.apr) || (a.origIdx - b.origIdx); });
      }

      var totalMinBudget = order.reduce(function (s, d) { return s + d.minPay; }, 0);
      var fixedBudget = totalMinBudget + (mode === "minimums" ? 0 : Math.max(0, num(extra)));
      var bals = order.map(function (d) { return d.bal; });
      var totalInterest = 0;
      var totalPaid = 0;
      var months = 0;
      var maxMonths = 360;
      var payoffOrder = [];
      var paidOff = order.map(function (d) { return d.bal <= 0.005; });

      for (var m = 1; m <= maxMonths; m++) {
        var startTotal = 0;
        for (var i = 0; i < bals.length; i++) startTotal += bals[i];
        if (startTotal <= 0.005) break;

        months = m;
        var ints = [];
        var mins = [];
        var minSum = 0;
        for (var j = 0; j < order.length; j++) {
          if (bals[j] <= 0.005) {
            ints.push(0);
            mins.push(0);
          } else {
            var intr = Math.round(bals[j] * (order[j].apr / 12) * 100) / 100;
            var mp = Math.min(bals[j] + intr, order[j].minPay);
            ints.push(intr);
            mins.push(mp);
            minSum += mp;
          }
        }

        var extraPool = mode === "minimums" ? 0 : Math.max(0, fixedBudget - minSum);
        var extraRem = extraPool;
        for (var k = 0; k < order.length; k++) {
          var need = Math.max(0, bals[k] + ints[k] - mins[k]);
          var ep = mode === "minimums" ? 0 : Math.min(need, extraRem);
          extraRem = Math.max(0, extraRem - ep);
          var pay = mins[k] + ep;
          bals[k] = Math.max(0, Math.round((bals[k] + ints[k] - pay) * 100) / 100);
          totalInterest += ints[k];
          totalPaid += pay;
          if (!paidOff[k] && bals[k] <= 0.005) {
            paidOff[k] = true;
            payoffOrder.push(order[k].name + " (m" + m + ")");
          }
        }
      }

      var remBal = bals.reduce(function (s, b) { return s + b; }, 0);
      return {
        order: order,
        months: months,
        capped: remBal > 0.01,
        remaining: remBal,
        totalInterest: Math.round(totalInterest * 100) / 100,
        totalPaid: Math.round(totalPaid * 100) / 100,
        payoffOrder: payoffOrder
      };
    }

    function render() {
      app.innerHTML = toolbarHtml() +
        '<div class="trk-kpis" data-kpis></div>' +
        '<div class="trk-panel">' +
          '<div class="trk-panel-head"><h2>1. Extra monthly payment</h2></div>' +
          '<div class="trk-controls">' +
            '<div class="trk-field"><label for="debt-extra">Extra monthly amount above minimums (£)</label>' +
            '<input id="debt-extra" type="number" min="0" step="10" value="' + state.extra + '"></div>' +
          '</div>' +
        '</div>' +
        '<div class="trk-panel">' +
          '<div class="trk-panel-head"><h2>2. Your debts (add as many rows as you need)</h2>' +
          '<button type="button" class="trk-btn trk-btn-soft" data-add="1">+ Add debt row</button></div>' +
          '<div class="trk-table-wrap"><table class="trk-table"><thead><tr>' +
          '<th>Debt name</th><th style="width:140px">Type</th><th style="width:120px">Balance (£)</th>' +
          '<th style="width:100px">APR (%)</th><th style="width:130px">Min payment (£)</th>' +
          '<th style="width:120px;text-align:right">Est. 1st mo interest</th><th style="width:48px"></th>' +
          '</tr></thead><tbody data-body></tbody></table></div>' +
        '</div>' +
        '<div class="trk-panel">' +
          '<div class="trk-panel-head"><h2>3. Minimums vs Avalanche vs Snowball comparison</h2></div>' +
          '<div class="trk-cmp-grid" data-cmp></div>' +
          '<p class="hint" data-order style="margin:.6rem 0 0"></p>' +
        '</div>' +
        bottomCtaHtml() +
        staticBoxHtml("../assets/downloads/moneybysharma-debt-payoff-planner.xlsx", "Debt Payoff Planner (20 debts / 120 months)");

      renderRows();
      recalc();
    }

    function renderRows() {
      var body = app.querySelector("[data-body]");
      body.innerHTML = state.debts.map(function (d, i) {
        var mi = Math.round(num(d.balance) * (num(d.apr) / 100 / 12) * 100) / 100;
        return '<tr>' +
          '<td><input type="text" data-i="' + i + '" data-k="name" value="' + esc(d.name) + '" placeholder="e.g. Barclaycard"></td>' +
          '<td><select data-i="' + i + '" data-k="type">' + TYPES.map(function (t) { return '<option' + (d.type === t ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join("") + '</select></td>' +
          '<td><input type="number" step="10" min="0" data-i="' + i + '" data-k="balance" value="' + d.balance + '"></td>' +
          '<td><input type="number" step="0.1" min="0" max="200" data-i="' + i + '" data-k="apr" value="' + d.apr + '"></td>' +
          '<td><input type="number" step="5" min="0" data-i="' + i + '" data-k="minPay" value="' + d.minPay + '"></td>' +
          '<td class="trk-calc" data-mi="' + i + '">' + fmtGBP(mi) + '</td>' +
          '<td><button type="button" class="trk-rm" data-rm="' + i + '" aria-label="Remove debt">&times;</button></td>' +
          '</tr>';
      }).join("");
    }

    function fmtMonths(m, capped) {
      if (m === 0) return "0 months";
      var yrs = Math.floor(m / 12);
      var rem = m % 12;
      var s = m + " mo" + (yrs > 0 ? " (" + yrs + "y" + (rem ? " " + rem + "m" : "") + ")" : "");
      return capped ? s + "+" : s;
    }

    function recalc() {
      var totBal = 0, totMin = 0, wAprNum = 0;
      state.debts.forEach(function (d, i) {
        var b = Math.max(0, num(d.balance));
        var a = Math.max(0, num(d.apr));
        totBal += b;
        totMin += Math.max(0, num(d.minPay));
        wAprNum += b * a;
        var el = app.querySelector('[data-mi="' + i + '"]');
        if (el) el.textContent = fmtGBP(Math.round(b * (a / 100 / 12) * 100) / 100);
      });
      var wApr = totBal > 0 ? wAprNum / totBal : 0;

      var simMin = simulate(state.debts, state.extra, "minimums");
      var simAva = simulate(state.debts, state.extra, "avalanche");
      var simSno = simulate(state.debts, state.extra, "snowball");

      var avaSaved = Math.max(0, simMin.totalInterest - simAva.totalInterest);
      var snoSaved = Math.max(0, simMin.totalInterest - simSno.totalInterest);

      app.querySelector("[data-kpis]").innerHTML =
        kpiHtml("Debts listed", String(state.debts.length), "No row limit") +
        kpiHtml("Total balance", fmtGBP(totBal), "Weighted avg APR: " + fmtPct(wApr)) +
        kpiHtml("Monthly budget", fmtGBP(totMin + Math.max(0, num(state.extra))), fmtGBP(totMin) + " mins + " + fmtGBP(Math.max(0, num(state.extra))) + " extra") +
        kpiHtml("Avalanche payoff", fmtMonths(simAva.months, simAva.capped), "Saves " + fmtGBP(avaSaved) + " interest vs minimums", avaSaved > 0 ? "ok" : "") +
        kpiHtml("Snowball payoff", fmtMonths(simSno.months, simSno.capped), "Saves " + fmtGBP(snoSaved) + " interest vs minimums");

      function cmpCard(title, subtitle, sim, saved, isBest) {
        return '<div class="trk-cmp-card' + (isBest ? ' is-best' : '') + '">' +
          '<h3>' + esc(title) + '</h3>' +
          '<p class="hint" style="margin:0 0 .5rem">' + esc(subtitle) + '</p>' +
          '<div class="trk-cmp-row"><span>Months to clear</span><strong>' + esc(fmtMonths(sim.months, sim.capped)) + '</strong></div>' +
          '<div class="trk-cmp-row"><span>Total interest</span><strong>' + esc(fmtGBP(sim.totalInterest)) + '</strong></div>' +
          '<div class="trk-cmp-row"><span>Total repaid</span><strong>' + esc(fmtGBP(sim.totalPaid)) + '</strong></div>' +
          '<div class="trk-cmp-row"><span>Interest saved vs mins</span><strong>' + esc(fmtGBP(saved)) + '</strong></div>' +
          '</div>';
      }

      app.querySelector("[data-cmp]").innerHTML =
        cmpCard("Minimums only", "Fixed minimums, no extra payment", simMin, 0, false) +
        cmpCard("Avalanche (highest APR first)", "Lowest total interest in most cases", simAva, avaSaved, simAva.totalInterest <= simSno.totalInterest && totBal > 0) +
        cmpCard("Snowball (smallest balance first)", "Quickest early wins for momentum", simSno, snoSaved, simSno.totalInterest < simAva.totalInterest && totBal > 0);

      var orderEl = app.querySelector("[data-order]");
      orderEl.innerHTML =
        '<strong>Avalanche target order:</strong> ' + esc(simAva.order.map(function (d) { return d.name + " (" + (d.apr * 100).toFixed(1) + "%)"; }).join(" → ")) +
        '<br><strong>Snowball target order:</strong> ' + esc(simSno.order.map(function (d) { return d.name + " (" + fmtGBP0(d.bal) + ")"; }).join(" → "));
    }

    function exportXlsx() {
      var list = state.debts.length ? state.debts : getBlank().debts;
      var N = list.length;
      var simMin = simulate(list, state.extra, "minimums");
      var simAva = simulate(list, state.extra, "avalanche");
      var simSno = simulate(list, state.extra, "snowball");
      var maxM = Math.max(simMin.months, simAva.months, simSno.months);
      var M = Math.max(120, Math.min(360, maxM + 6));

      // Sheet 1: Debt Overview
      var startR = 9;
      var endR = startR + N - 1;
      var totR = endR + 1;
      var s1 = [
        [{ v: "MoneyBySharma — Debt Payoff Planner (" + N + " debts)", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }],
        [{ v: "Light-teal cells are your inputs. Edit any balance, APR, minimum or extra payment and all schedules recalculate automatically. Information only — not financial advice.", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }],
        [],
        [{ v: "Extra Monthly Payment (£)", s: 12 }, { v: "Above minimums", s: 8 }, { v: Math.max(0, num(state.extra)), s: 5 }, { v: "", s: 0 }, { v: "Debts Listed", s: 12 }, { f: "COUNTA(A" + startR + ":A" + endR + ")", s: 14 }, { v: "", s: 0 }],
        [{ v: "Total Minimum Payments (£)", s: 8 }, { v: "Sum of minimums", s: 8 }, { f: "SUM(E" + startR + ":E" + endR + ")", s: 9 }, { v: "", s: 0 }, { v: "Weighted Avg APR", s: 8 }, { f: "IF(SUM(C" + startR + ":C" + endR + ")>0,SUMPRODUCT(C" + startR + ":C" + endR + ",D" + startR + ":D" + endR + ")/SUM(C" + startR + ":C" + endR + "),0)", s: 11 }, { v: "", s: 0 }],
        [{ v: "Total Monthly Budget (£)", s: 16 }, { v: "Minimums + Extra", s: 8 }, { f: "C5+C4", s: 17 }, { v: "", s: 0 }, { v: "Total Starting Debt", s: 12 }, { f: "SUM(C" + startR + ":C" + endR + ")", s: 13 }, { v: "", s: 0 }],
        [],
        [
          { v: "Debt Name", s: 3 }, { v: "Type", s: 3 }, { v: "Balance (£)", s: 3 },
          { v: "APR (%)", s: 3 }, { v: "Min Monthly Payment (£)", s: 3 },
          { v: "Est. Month 1 Interest (£)", s: 3 }, { v: "Min Covers Interest?", s: 3 }
        ]
      ];
      list.forEach(function (d, idx) {
        var rn = startR + idx;
        s1.push([
          { v: d.name || ("Debt " + (idx + 1)), s: 4 },
          { v: d.type || "Credit Card", s: 4 },
          { v: Math.max(0, num(d.balance)), s: 5 },
          { v: Math.max(0, num(d.apr)) / 100, s: 7 },
          { v: Math.max(0, num(d.minPay)), s: 5 },
          { f: "ROUND(C" + rn + "*D" + rn + "/12,2)", s: 9 },
          { f: 'IF(C' + rn + '<=0,"Paid",IF(E' + rn + '>F' + rn + ',"Yes","No — below interest"))', s: 8 }
        ]);
      });
      s1.push([
        { v: "Total", s: 12 }, { v: "", s: 12 },
        { f: "SUM(C" + startR + ":C" + endR + ")", s: 13 },
        { f: "IF(C" + totR + ">0,SUMPRODUCT(C" + startR + ":C" + endR + ",D" + startR + ":D" + endR + ")/C" + totR + ",0)", s: 15 },
        { f: "SUM(E" + startR + ":E" + endR + ")", s: 13 },
        { f: "SUM(F" + startR + ":F" + endR + ")", s: 13 },
        { v: "", s: 12 }
      ]);

      // Helper to build a dynamic schedule sheet for ANY N debts and M months in strict left-to-right topological order
      var cTotInt = X.colLetter(4 + 4 * N);
      var cTotPay = X.colLetter(5 + 4 * N);
      var cTotEnd = X.colLetter(6 + 4 * N);

      function buildScheduleSheet(sheetName, subtitle, order, isMinimums) {
        function cInt(j) { return X.colLetter(3 + j); }
        function cMin(j) { return X.colLetter(3 + N + j); }
        var cPool = X.colLetter(3 + 2 * N);
        function cExt(j) { return X.colLetter(4 + 2 * N + j); }
        function cEnd(j) { return X.colLetter(4 + 3 * N + j); }

        var header = [{ v: "Month", s: 3 }, { v: "Start Balance (£)", s: 3 }];
        var cols = [9, 16];
        for (var j1 = 0; j1 < N; j1++) { header.push({ v: "Int: " + order[j1].name, s: 3 }); cols.push(12); }
        for (var j2 = 0; j2 < N; j2++) { header.push({ v: "Min: " + order[j2].name, s: 3 }); cols.push(12); }
        header.push({ v: "Extra Pool (£)", s: 3 }); cols.push(14);
        for (var j3 = 0; j3 < N; j3++) { header.push({ v: "Ext: " + order[j3].name, s: 3 }); cols.push(12); }
        for (var j4 = 0; j4 < N; j4++) { header.push({ v: "Bal: " + order[j4].name, s: 3 }); cols.push(14); }
        header.push({ v: "Total Interest (£)", s: 3 }, { v: "Total Payment (£)", s: 3 }, { v: "Total End Balance (£)", s: 3 });
        cols.push(16, 16, 16);

        var rows = [
          [{ v: "MoneyBySharma — " + sheetName, s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }],
          [{ v: subtitle, s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }],
          header
        ];

        // Row 4: Month 0 (starting balances linked to 'Debt Overview')
        var r0 = [{ v: 0, s: 10 }, { v: 0, s: 9 }];
        for (var z1 = 0; z1 < 2 * N + 1 + N; z1++) { r0.push({ v: 0, s: 9 }); }
        for (var e0 = 0; e0 < N; e0++) { r0.push({ f: "'Debt Overview'!C" + (startR + order[e0].origIdx), s: 9 }); }
        r0.push({ v: 0, s: 9 }, { v: 0, s: 9 }, { f: "SUM(" + cEnd(0) + "4:" + cEnd(N - 1) + "4)", s: 9 });
        rows.push(r0);

        var intRange = function (r) { return cInt(0) + r + ":" + cInt(N - 1) + r; };
        var minRange = function (r) { return cMin(0) + r + ":" + cMin(N - 1) + r; };
        var extRange = function (r) { return cExt(0) + r + ":" + cExt(N - 1) + r; };
        var endRange = function (r) { return cEnd(0) + r + ":" + cEnd(N - 1) + r; };

        for (var m = 1; m <= M; m++) {
          var r = 4 + m;
          var pr = r - 1;
          var row = [
            { v: m, s: 10 },
            { f: "SUM(" + endRange(pr) + ")", s: 9 }
          ];
          for (var jI = 0; jI < N; jI++) {
            var ovR = startR + order[jI].origIdx;
            row.push({ f: "IF(" + cEnd(jI) + pr + "<=0.005,0,ROUND(" + cEnd(jI) + pr + "*'Debt Overview'!$D$" + ovR + "/12,2))", s: 9 });
          }
          for (var jM = 0; jM < N; jM++) {
            var ovR2 = startR + order[jM].origIdx;
            row.push({ f: "IF(" + cEnd(jM) + pr + "<=0.005,0,MIN(" + cEnd(jM) + pr + "+" + cInt(jM) + r + ",'Debt Overview'!$E$" + ovR2 + "))", s: 9 });
          }
          row.push(isMinimums
            ? { v: 0, s: 9 }
            : { f: "IF(B" + r + "<=0.005,0,MAX(0,'Debt Overview'!$C$6-(" + Array.from({length: N}, function(_, k){ return cMin(k) + r; }).join("+") + ")))", s: 9 });
          for (var jX = 0; jX < N; jX++) {
            if (isMinimums) {
              row.push({ v: 0, s: 9 });
            } else if (jX === 0) {
              row.push({ f: "MIN(MAX(0," + cEnd(0) + pr + "+" + cInt(0) + r + "-" + cMin(0) + r + ")," + cPool + r + ")", s: 9 });
            } else {
              row.push({ f: "MIN(MAX(0," + cEnd(jX) + pr + "+" + cInt(jX) + r + "-" + cMin(jX) + r + "),MAX(0," + cPool + r + "-SUM(" + cExt(0) + r + ":" + cExt(jX - 1) + r + ")))", s: 9 });
            }
          }
          for (var jE = 0; jE < N; jE++) {
            row.push({ f: "MAX(0,ROUND(" + cEnd(jE) + pr + "+" + cInt(jE) + r + "-" + cMin(jE) + r + "-" + cExt(jE) + r + ",2))", s: 9 });
          }
          row.push(
            { f: "SUM(" + intRange(r) + ")", s: 9 },
            { f: "SUM(" + minRange(r) + ")+SUM(" + extRange(r) + ")", s: 9 },
            { f: "SUM(" + endRange(r) + ")", s: 9 }
          );
          rows.push(row);
        }

        return { name: sheetName, cols: cols, rows: rows, merges: ["A1:F1", "A2:F2"] };
      }

      var lastSchedR = 4 + M;
      // Sheet 2: Payoff Comparison
      var s2 = [
        [{ v: "MoneyBySharma — Payoff Method Comparison", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }],
        [{ v: "All totals recalculate dynamically from your 3 monthly schedule sheets (" + N + " debts, " + M + " months).", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }],
        [],
        [{ v: "Metric", s: 3 }, { v: "Minimums Only", s: 3 }, { v: "Avalanche (Highest APR)", s: 3 }, { v: "Snowball (Smallest Bal)", s: 3 }],
        [
          { v: "Months to Debt-Free", s: 8 },
          { f: "COUNTIF('Schedule - Minimums'!B5:B" + lastSchedR + ',">0.01")', s: 10 },
          { f: "COUNTIF('Schedule - Avalanche'!B5:B" + lastSchedR + ',">0.01")', s: 10 },
          { f: "COUNTIF('Schedule - Snowball'!B5:B" + lastSchedR + ',">0.01")', s: 10 }
        ],
        [
          { v: "Total Interest Paid (£)", s: 8 },
          { f: "SUM('Schedule - Minimums'!" + cTotInt + "5:" + cTotInt + "" + lastSchedR + ")", s: 9 },
          { f: "SUM('Schedule - Avalanche'!" + cTotInt + "5:" + cTotInt + "" + lastSchedR + ")", s: 9 },
          { f: "SUM('Schedule - Snowball'!" + cTotInt + "5:" + cTotInt + "" + lastSchedR + ")", s: 9 }
        ],
        [
          { v: "Total Repaid (£)", s: 8 },
          { f: "SUM('Schedule - Minimums'!" + cTotPay + "5:" + cTotPay + "" + lastSchedR + ")", s: 9 },
          { f: "SUM('Schedule - Avalanche'!" + cTotPay + "5:" + cTotPay + "" + lastSchedR + ")", s: 9 },
          { f: "SUM('Schedule - Snowball'!" + cTotPay + "5:" + cTotPay + "" + lastSchedR + ")", s: 9 }
        ],
        [
          { v: "Remaining Balance after " + M + " Months (£)", s: 8 },
          { f: "'Schedule - Minimums'!" + cTotEnd + lastSchedR, s: 9 },
          { f: "'Schedule - Avalanche'!" + cTotEnd + lastSchedR, s: 9 },
          { f: "'Schedule - Snowball'!" + cTotEnd + lastSchedR, s: 9 }
        ],
        [
          { v: "Interest Saved vs Minimums (£)", s: 16 },
          { v: 0, s: 17 },
          { f: "MAX(0,B6-C6)", s: 17 },
          { f: "MAX(0,B6-D6)", s: 17 }
        ],
        [
          { v: "Months Saved vs Minimums", s: 12 },
          { v: 0, s: 14 },
          { f: "MAX(0,B5-C5)", s: 14 },
          { f: "MAX(0,B5-D5)", s: 14 }
        ]
      ];

      X.downloadWorkbook("moneybysharma-debt-payoff-custom.xlsx", [
        { name: "Debt Overview", cols: [26, 16, 15, 11, 20, 20, 22], rows: s1, merges: ["A1:G1", "A2:G2"] },
        { name: "Payoff Comparison", cols: [32, 22, 24, 24], rows: s2, merges: ["A1:D1", "A2:D2"] },
        buildScheduleSheet("Schedule - Minimums", "Fixed minimums only, no extra payment.", simMin.order, true),
        buildScheduleSheet("Schedule - Avalanche", "Extra payment & freed minimums target highest APR first.", simAva.order, false),
        buildScheduleSheet("Schedule - Snowball", "Extra payment & freed minimums target smallest balance first.", simSno.order, false)
      ]);
      setStatus("Downloaded moneybysharma-debt-payoff-custom.xlsx (" + N + " debts, " + M + "-month live schedules).");
    }

    app.addEventListener("input", function (e) {
      var t = e.target;
      if (t.id === "debt-extra") { state.extra = num(t.value); recalc(); return; }
      var i = t.getAttribute("data-i");
      if (i == null) return;
      var k = t.getAttribute("data-k");
      state.debts[parseInt(i, 10)][k] = (k === "name" || k === "type") ? t.value : num(t.value);
      recalc();
    });
    app.addEventListener("change", function (e) {
      var t = e.target;
      var i = t.getAttribute("data-i");
      if (i == null) return;
      var k = t.getAttribute("data-k");
      state.debts[parseInt(i, 10)][k] = (k === "name" || k === "type") ? t.value : num(t.value);
      recalc();
    });
    app.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      var act = btn.getAttribute("data-action");
      if (act === "download") { exportXlsx(); return; }
      if (act === "clear") { state = getBlank(); render(); setStatus("Cleared example figures."); return; }
      if (act === "reset") { state = getExamples(); render(); setStatus("Restored UK example figures."); return; }
      if (btn.getAttribute("data-add")) {
        state.debts.push({ name: "Debt " + (state.debts.length + 1), type: "Credit Card", balance: 0, apr: 0, minPay: 0 });
        renderRows(); recalc(); return;
      }
      var rm = btn.getAttribute("data-rm");
      if (rm != null && state.debts.length > 1) {
        state.debts.splice(parseInt(rm, 10), 1);
        renderRows(); recalc();
      }
    });

    render();
  }

  // =========================================================================
  // 4. SAVINGS, ISA & FSCS TRACKER (2026/27)
  // =========================================================================
  function initSavings() {
    var ACCT_TYPES = ["Cash ISA", "Stocks & Shares ISA", "Easy Access", "Notice", "Fixed", "Premium Bonds"];
    var OWN_TYPES = ["Single", "Joint"];

    function getExamples() {
      return {
        taxBand: "Basic (20%)",
        accounts: [
          { group: "Nationwide Building Society", name: "Easy Access Saver", type: "Easy Access", own: "Single", balance: 15000, rate: 4.25, isaPaid: 0 },
          { group: "Lloyds Banking Group", name: "Cash ISA", type: "Cash ISA", own: "Single", balance: 18500, rate: 4.5, isaPaid: 8000 },
          { group: "Vanguard UK", name: "Stocks & Shares ISA", type: "Stocks & Shares ISA", own: "Single", balance: 24000, rate: 0, isaPaid: 6000 },
          { group: "Lloyds Banking Group", name: "1-Year Fixed Bond (Halifax)", type: "Fixed", own: "Single", balance: 12000, rate: 4.6, isaPaid: 0 },
          { group: "NS&I (HM Treasury)", name: "Premium Bonds", type: "Premium Bonds", own: "Single", balance: 5000, rate: 0, isaPaid: 0 }
        ]
      };
    }

    function getBlank() {
      return {
        taxBand: "Basic (20%)",
        accounts: [{ group: "", name: "", type: "Easy Access", own: "Single", balance: 0, rate: 0, isaPaid: 0 }]
      };
    }

    var state = getExamples();

    function psaFor(band) {
      if (band === "Basic (20%)") return 1000;
      if (band === "Higher (40%)") return 500;
      return 0;
    }

    function isTaxFree(type) {
      return type === "Cash ISA" || type === "Stocks & Shares ISA" || type === "Premium Bonds";
    }

    function render() {
      app.innerHTML = toolbarHtml() +
        '<div class="trk-kpis" data-kpis></div>' +
        '<div class="trk-panel">' +
          '<div class="trk-panel-head"><h2>1. Your income tax band (for Personal Savings Allowance)</h2></div>' +
          '<div class="trk-controls">' +
            '<div class="trk-field"><label for="sav-band">UK Income Tax band (2026/27)</label>' +
            '<select id="sav-band">' +
              '<option value="Basic (20%)"' + (state.taxBand === "Basic (20%)" ? " selected" : "") + '>Basic rate (20%) — £1,000 PSA</option>' +
              '<option value="Higher (40%)"' + (state.taxBand === "Higher (40%)" ? " selected" : "") + '>Higher rate (40%) — £500 PSA</option>' +
              '<option value="Additional (45%)"' + (state.taxBand === "Additional (45%)" ? " selected" : "") + '>Additional rate (45%) — £0 PSA</option>' +
            '</select></div>' +
          '</div>' +
        '</div>' +
        '<div class="trk-panel">' +
          '<div class="trk-panel-head"><h2>2. Savings &amp; ISA accounts</h2>' +
          '<button type="button" class="trk-btn trk-btn-soft" data-add="1">+ Add account row</button></div>' +
          '<div class="trk-table-wrap"><table class="trk-table"><thead><tr>' +
          '<th>Banking group / licence</th><th>Account name</th><th style="width:150px">Type</th>' +
          '<th style="width:95px">Ownership</th><th style="width:120px">Balance (£)</th>' +
          '<th style="width:90px">Rate (%)</th><th style="width:125px">2026/27 ISA (£)</th>' +
          '<th style="width:115px;text-align:right">Est. interest/yr</th><th style="width:48px"></th>' +
          '</tr></thead><tbody data-body></tbody></table></div>' +
        '</div>' +
        '<div class="trk-panel">' +
          '<div class="trk-panel-head"><h2>3. FSCS protection check by banking group (£120,000 single / £240,000 joint)</h2></div>' +
          '<p class="hint" style="margin:0 0 .6rem">FSCS deposit protection increased to £120,000 per person per UK-authorised banking licence from 1 December 2025 (£240,000 for joint accounts). NS&amp;I is backed 100% by HM Treasury.</p>' +
          '<div class="trk-table-wrap"><table class="trk-table"><thead><tr>' +
          '<th>Banking group</th><th style="text-align:right">Single (£)</th><th style="text-align:right">Joint (£)</th>' +
          '<th style="text-align:right">Your FSCS exposure (£)</th><th>Status</th>' +
          '</tr></thead><tbody data-fscs></tbody></table></div>' +
        '</div>' +
        bottomCtaHtml() +
        staticBoxHtml("../assets/downloads/moneybysharma-savings-isa-fscs-tracker.xlsx", "Savings, ISA & FSCS Tracker (2026/27)");

      renderRows();
      recalc();
    }

    function renderRows() {
      var body = app.querySelector("[data-body]");
      body.innerHTML = state.accounts.map(function (a, i) {
        var estInt = a.type === "Premium Bonds" ? 0 : Math.round(num(a.balance) * (num(a.rate) / 100) * 100) / 100;
        return '<tr>' +
          '<td><input type="text" data-i="' + i + '" data-k="group" value="' + esc(a.group) + '" placeholder="e.g. Lloyds Banking Group"></td>' +
          '<td><input type="text" data-i="' + i + '" data-k="name" value="' + esc(a.name) + '" placeholder="Account name"></td>' +
          '<td><select data-i="' + i + '" data-k="type">' + ACCT_TYPES.map(function (t) { return '<option' + (a.type === t ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join("") + '</select></td>' +
          '<td><select data-i="' + i + '" data-k="own">' + OWN_TYPES.map(function (o) { return '<option' + (a.own === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join("") + '</select></td>' +
          '<td><input type="number" step="100" min="0" data-i="' + i + '" data-k="balance" value="' + a.balance + '"></td>' +
          '<td><input type="number" step="0.05" min="0" max="50" data-i="' + i + '" data-k="rate" value="' + a.rate + '"></td>' +
          '<td><input type="number" step="100" min="0" data-i="' + i + '" data-k="isaPaid" value="' + a.isaPaid + '"></td>' +
          '<td class="trk-calc" data-int="' + i + '">' + fmtGBP(estInt) + '</td>' +
          '<td><button type="button" class="trk-rm" data-rm="' + i + '" aria-label="Remove account">&times;</button></td>' +
          '</tr>';
      }).join("");
    }

    function recalc() {
      var totBal = 0, totIsa = 0, totTaxableInt = 0;
      var groups = {};
      state.accounts.forEach(function (a, i) {
        var b = Math.max(0, num(a.balance));
        var estInt = a.type === "Premium Bonds" ? 0 : Math.round(b * (num(a.rate) / 100) * 100) / 100;
        totBal += b;
        totIsa += Math.max(0, num(a.isaPaid));
        if (!isTaxFree(a.type)) totTaxableInt += estInt;
        var el = app.querySelector('[data-int="' + i + '"]');
        if (el) el.textContent = fmtGBP(estInt);

        var gName = (a.group || "Unassigned").trim();
        if (!groups[gName]) groups[gName] = { single: 0, joint: 0 };
        if (a.own === "Joint") groups[gName].joint += b;
        else groups[gName].single += b;
      });

      var psa = psaFor(state.taxBand);
      var isaRem = Math.max(0, 20000 - totIsa);
      var overFscs = 0;
      var fscsRowsHtml = Object.keys(groups).map(function (gName) {
        var g = groups[gName];
        var exposure = g.single + g.joint / 2;
        var isNsi = gName.toLowerCase().indexOf("ns&i") >= 0;
        var isOver = !isNsi && exposure > 120000;
        if (isOver) overFscs++;
        var badge = isNsi
          ? '<span class="trk-badge trk-badge-ok">HM Treasury backed</span>'
          : (isOver
              ? '<span class="trk-badge trk-badge-warn">Over £120k per-person limit</span>'
              : '<span class="trk-badge trk-badge-ok">Within FSCS limit</span>');
        return '<tr><td><strong>' + esc(gName) + '</strong></td>' +
          '<td class="trk-calc">' + fmtGBP0(g.single) + '</td>' +
          '<td class="trk-calc">' + fmtGBP0(g.joint) + '</td>' +
          '<td class="trk-calc">' + fmtGBP0(exposure) + '</td>' +
          '<td>' + badge + '</td></tr>';
      }).join("");

      app.querySelector("[data-fscs]").innerHTML = fscsRowsHtml;
      app.querySelector("[data-kpis]").innerHTML =
        kpiHtml("Total savings & ISAs", fmtGBP0(totBal), state.accounts.length + " accounts") +
        kpiHtml("2026/27 ISA used", fmtGBP0(totIsa) + " / £20,000", totIsa > 20000 ? "Over £20,000 limit by " + fmtGBP0(totIsa - 20000) : fmtGBP0(isaRem) + " remaining", totIsa > 20000 ? "warn" : "ok") +
        kpiHtml("Est. taxable interest", fmtGBP(totTaxableInt), "PSA allowance: " + fmtGBP0(psa) + (totTaxableInt > psa ? " (above PSA)" : " (within PSA)"), totTaxableInt > psa ? "warn" : "ok") +
        kpiHtml("FSCS check", overFscs === 0 ? "All within limit" : overFscs + " group over limit", "£120k single / £240k joint", overFscs > 0 ? "warn" : "ok");
    }

    function exportXlsx() {
      var list = state.accounts.length ? state.accounts : getBlank().accounts;
      var s1 = [
        [{ v: "MoneyBySharma — Savings, ISA & FSCS Tracker (2026/27)", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }],
        [{ v: "Light-teal cells are your inputs. Interest, ISA allowance, PSA and FSCS checks update automatically. Information only — not financial advice.", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }],
        [],
        [
          { v: "Banking Group", s: 3 }, { v: "Account Name", s: 3 }, { v: "Account Type", s: 3 },
          { v: "Ownership", s: 3 }, { v: "Balance (£)", s: 3 }, { v: "Interest Rate", s: 3 },
          { v: "Est. Annual Interest (£)", s: 3 }, { v: "Taxable Interest (£)", s: 3 }, { v: "2026/27 ISA Paid In (£)", s: 3 }
        ]
      ];
      var startR = 5;
      list.forEach(function (a, idx) {
        var rn = startR + idx;
        s1.push([
          { v: (a.group || "Unassigned").trim(), s: 4 },
          { v: a.name || "Account", s: 4 },
          { v: a.type || "Easy Access", s: 4 },
          { v: a.own || "Single", s: 4 },
          { v: Math.max(0, num(a.balance)), s: 5 },
          { v: Math.max(0, num(a.rate)) / 100, s: 7 },
          { f: 'IF(C' + rn + '="Premium Bonds",0,ROUND(E' + rn + '*F' + rn + ',2))', s: 9 },
          { f: 'IF(OR(C' + rn + '="Cash ISA",C' + rn + '="Stocks & Shares ISA",C' + rn + '="Premium Bonds"),0,G' + rn + ')', s: 9 },
          { v: Math.max(0, num(a.isaPaid)), s: 5 }
        ]);
      });
      var endR = startR + list.length - 1;
      var totR = endR + 1;
      s1.push([
        { v: "Total", s: 12 }, { v: "", s: 12 }, { v: "", s: 12 }, { v: "", s: 12 },
        { f: "SUM(E" + startR + ":E" + endR + ")", s: 13 }, { v: "", s: 12 },
        { f: "SUM(G" + startR + ":G" + endR + ")", s: 13 },
        { f: "SUM(H" + startR + ":H" + endR + ")", s: 13 },
        { f: "SUM(I" + startR + ":I" + endR + ")", s: 13 }
      ]);

      var uniqGroups = [];
      list.forEach(function (a) {
        var g = (a.group || "Unassigned").trim();
        if (uniqGroups.indexOf(g) === -1) uniqGroups.push(g);
      });

      var s2 = [
        [{ v: "MoneyBySharma — 2026/27 ISA, PSA & FSCS Check", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }],
        [{ v: "UK 2026/27 rules: £20,000 ISA limit, PSA £1,000 / £500 / £0, FSCS £120,000 single / £240,000 joint (from 1 Dec 2025).", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }],
        [],
        [{ v: "1. ISA & PERSONAL SAVINGS ALLOWANCE", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }],
        [{ v: "Item", s: 3 }, { v: "Value", s: 3 }, { v: "Status / Notes", s: 3 }, { v: "", s: 3 }, { v: "", s: 3 }],
        [{ v: "Your UK Income Tax Band", s: 4 }, { v: state.taxBand, s: 4 }, { v: "Basic (20%), Higher (40%), or Additional (45%)", s: 8 }],
        [{ v: "Your Personal Savings Allowance (PSA)", s: 8 }, { f: 'IF(B6="Basic (20%)",1000,IF(B6="Higher (40%)",500,0))', s: 9 }, { v: "Tax-free non-ISA interest allowance", s: 8 }],
        [{ v: "Est. Annual Taxable Interest", s: 8 }, { f: "'Savings & ISA Accounts'!H" + totR, s: 9 }, { v: "Excludes ISAs and Premium Bonds", s: 8 }],
        [{ v: "PSA Headroom / (Excess)", s: 12 }, { f: "B7-B8", s: 13 }, { f: 'IF(B8<=B7,"Within PSA","Above PSA — tax may be due")', s: 8 }],
        [{ v: "2026/27 ISA Allowance Used", s: 8 }, { f: "'Savings & ISA Accounts'!I" + totR, s: 9 }, { f: 'IF(B10<=20000,"Within £20,000 limit","Over £20,000 limit")', s: 8 }],
        [{ v: "Remaining 2026/27 ISA Allowance", s: 16 }, { f: "MAX(0,20000-B10)", s: 17 }, { v: "Tax year: 6 April 2026 to 5 April 2027", s: 8 }],
        [],
        [{ v: "2. FSCS PROTECTION BY BANKING GROUP (£120,000 PER PERSON)", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }],
        [{ v: "Banking Group", s: 3 }, { v: "Single Balance (£)", s: 3 }, { v: "Joint Balance (£)", s: 3 }, { v: "Your Exposure (£)", s: 3 }, { v: "FSCS Status", s: 3 }]
      ];

      var gStart = 15;
      uniqGroups.forEach(function (gName, idx) {
        var rn = gStart + idx;
        var grpRef = "'Savings & ISA Accounts'!$A$" + startR + ":$A$" + endR;
        var ownRef = "'Savings & ISA Accounts'!$D$" + startR + ":$D$" + endR;
        var balRef = "'Savings & ISA Accounts'!$E$" + startR + ":$E$" + endR;
        var isNsi = gName.toLowerCase().indexOf("ns&i") >= 0;
        s2.push([
          { v: gName, s: 8 },
          { f: 'SUMPRODUCT((' + grpRef + '=A' + rn + ')*(' + ownRef + '="Single")*(' + balRef + '))', s: 9 },
          { f: 'SUMPRODUCT((' + grpRef + '=A' + rn + ')*(' + ownRef + '="Joint")*(' + balRef + '))', s: 9 },
          { f: "B" + rn + "+C" + rn + "/2", s: 9 },
          isNsi
            ? { v: "HM Treasury backed (100%)", s: 8 }
            : { f: 'IF(D' + rn + '>120000,"Over £120,000 per-person limit","Within FSCS limit")', s: 8 }
        ]);
      });

      X.downloadWorkbook("moneybysharma-savings-isa-fscs-custom.xlsx", [
        { name: "Savings & ISA Accounts", cols: [26, 24, 20, 12, 15, 13, 20, 18, 20], rows: s1, merges: ["A1:I1", "A2:I2"] },
        { name: "ISA, PSA & FSCS Check", cols: [30, 18, 20, 18, 30], rows: s2, merges: ["A1:E1", "A2:E2"] }
      ]);
      setStatus("Downloaded moneybysharma-savings-isa-fscs-custom.xlsx with live formulas.");
    }

    app.addEventListener("input", function (e) {
      var t = e.target;
      if (t.id === "sav-band") { state.taxBand = t.value; recalc(); return; }
      var i = t.getAttribute("data-i");
      if (i == null) return;
      var k = t.getAttribute("data-k");
      state.accounts[parseInt(i, 10)][k] = (k === "balance" || k === "rate" || k === "isaPaid") ? num(t.value) : t.value;
      recalc();
    });
    app.addEventListener("change", function (e) {
      var t = e.target;
      if (t.id === "sav-band") { state.taxBand = t.value; recalc(); return; }
      var i = t.getAttribute("data-i");
      if (i == null) return;
      var k = t.getAttribute("data-k");
      state.accounts[parseInt(i, 10)][k] = (k === "balance" || k === "rate" || k === "isaPaid") ? num(t.value) : t.value;
      recalc();
    });
    app.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      var act = btn.getAttribute("data-action");
      if (act === "download") { exportXlsx(); return; }
      if (act === "clear") { state = getBlank(); render(); setStatus("Cleared example figures."); return; }
      if (act === "reset") { state = getExamples(); render(); setStatus("Restored UK example figures."); return; }
      if (btn.getAttribute("data-add")) {
        state.accounts.push({ group: "", name: "", type: "Easy Access", own: "Single", balance: 0, rate: 0, isaPaid: 0 });
        renderRows(); recalc(); return;
      }
      var rm = btn.getAttribute("data-rm");
      if (rm != null && state.accounts.length > 1) {
        state.accounts.splice(parseInt(rm, 10), 1);
        renderRows(); recalc();
      }
    });

    render();
  }

  // =========================================================================
  // 5. NET WORTH & INVESTING SNAPSHOT
  // =========================================================================
  function initNetWorth() {
    var ASSET_CATS = ["Cash", "ISA", "Pension/SIPP", "General Investment Account", "Property", "Other"];
    var LIAB_CATS = ["Mortgage", "Loans", "Credit Cards", "Other"];

    function getExamples() {
      return {
        assets: [
          { cat: "Cash", name: "Current & easy-access savings", value: 14000, fee: 0 },
          { cat: "ISA", name: "Stocks & Shares ISA (global index fund)", value: 42000, fee: 0.35 },
          { cat: "Pension/SIPP", name: "Workplace pension", value: 85000, fee: 0.45 },
          { cat: "Pension/SIPP", name: "Personal SIPP", value: 28000, fee: 0.38 },
          { cat: "General Investment Account", name: "GIA / direct holdings", value: 12000, fee: 0.25 },
          { cat: "Property", name: "Main home (estimated value)", value: 295000, fee: 0 }
        ],
        liabilities: [
          { cat: "Mortgage", name: "Main residential mortgage", balance: 165000 },
          { cat: "Loans", name: "Car finance", balance: 6500 },
          { cat: "Credit Cards", name: "Credit card balance", balance: 1200 }
        ]
      };
    }

    function getBlank() {
      return {
        assets: [{ cat: "Cash", name: "", value: 0, fee: 0 }],
        liabilities: [{ cat: "Mortgage", name: "", balance: 0 }]
      };
    }

    var state = getExamples();

    function render() {
      app.innerHTML = toolbarHtml() +
        '<div class="trk-kpis" data-kpis></div>' +
        '<div class="trk-panel">' +
          '<div class="trk-panel-head"><h2>1. Assets (what you own)</h2>' +
          '<button type="button" class="trk-btn trk-btn-soft" data-add="assets">+ Add asset row</button></div>' +
          '<div class="trk-table-wrap"><table class="trk-table"><thead><tr>' +
          '<th style="width:190px">Category</th><th>Asset name</th><th style="width:130px">Value (£)</th>' +
          '<th style="width:115px">Annual fee (%)</th><th style="width:120px;text-align:right">Est. fee/yr</th><th style="width:48px"></th>' +
          '</tr></thead><tbody data-list="assets"></tbody></table></div>' +
        '</div>' +
        '<div class="trk-panel">' +
          '<div class="trk-panel-head"><h2>2. Liabilities (what you owe)</h2>' +
          '<button type="button" class="trk-btn trk-btn-soft" data-add="liabilities">+ Add liability row</button></div>' +
          '<div class="trk-table-wrap"><table class="trk-table"><thead><tr>' +
          '<th style="width:190px">Category</th><th>Liability name</th><th style="width:140px">Balance (£)</th><th style="width:48px"></th>' +
          '</tr></thead><tbody data-list="liabilities"></tbody></table></div>' +
        '</div>' +
        '<div class="trk-panel">' +
          '<div class="trk-panel-head"><h2>3. Asset allocation breakdown</h2></div>' +
          '<div data-alloc></div>' +
        '</div>' +
        bottomCtaHtml() +
        staticBoxHtml("../assets/downloads/moneybysharma-net-worth-investing-snapshot.xlsx", "Net Worth & Investing Snapshot");
      renderRows();
      recalc();
    }

    function renderRows() {
      var aBody = app.querySelector('[data-list="assets"]');
      aBody.innerHTML = state.assets.map(function (a, i) {
        var feeCost = Math.round(num(a.value) * (num(a.fee) / 100) * 100) / 100;
        return '<tr>' +
          '<td><select data-g="assets" data-i="' + i + '" data-k="cat">' + ASSET_CATS.map(function (c) { return '<option' + (a.cat === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join("") + '</select></td>' +
          '<td><input type="text" data-g="assets" data-i="' + i + '" data-k="name" value="' + esc(a.name) + '" placeholder="e.g. Workplace pension"></td>' +
          '<td><input type="number" step="500" min="0" data-g="assets" data-i="' + i + '" data-k="value" value="' + a.value + '"></td>' +
          '<td><input type="number" step="0.05" min="0" max="10" data-g="assets" data-i="' + i + '" data-k="fee" value="' + a.fee + '"></td>' +
          '<td class="trk-calc" data-fee="' + i + '">' + fmtGBP(feeCost) + '</td>' +
          '<td><button type="button" class="trk-rm" data-rm="assets" data-i="' + i + '" aria-label="Remove asset">&times;</button></td>' +
          '</tr>';
      }).join("");

      var lBody = app.querySelector('[data-list="liabilities"]');
      lBody.innerHTML = state.liabilities.map(function (l, i) {
        return '<tr>' +
          '<td><select data-g="liabilities" data-i="' + i + '" data-k="cat">' + LIAB_CATS.map(function (c) { return '<option' + (l.cat === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join("") + '</select></td>' +
          '<td><input type="text" data-g="liabilities" data-i="' + i + '" data-k="name" value="' + esc(l.name) + '" placeholder="e.g. Mortgage"></td>' +
          '<td><input type="number" step="500" min="0" data-g="liabilities" data-i="' + i + '" data-k="balance" value="' + l.balance + '"></td>' +
          '<td><button type="button" class="trk-rm" data-rm="liabilities" data-i="' + i + '" aria-label="Remove liability">&times;</button></td>' +
          '</tr>';
      }).join("");
    }

    function recalc() {
      var totA = 0, totFees = 0, investedVal = 0;
      var byCat = {};
      ASSET_CATS.forEach(function (c) { byCat[c] = 0; });
      state.assets.forEach(function (a, i) {
        var v = Math.max(0, num(a.value));
        var f = Math.max(0, num(a.fee));
        var fc = Math.round(v * (f / 100) * 100) / 100;
        totA += v;
        totFees += fc;
        if (a.cat === "ISA" || a.cat === "Pension/SIPP" || a.cat === "General Investment Account") investedVal += v;
        byCat[a.cat] = (byCat[a.cat] || 0) + v;
        var el = app.querySelector('[data-fee="' + i + '"]');
        if (el) el.textContent = fmtGBP(fc);
      });
      var totL = state.liabilities.reduce(function (s, l) { return s + Math.max(0, num(l.balance)); }, 0);
      var nw = totA - totL;
      var feePct = investedVal > 0 ? (totFees / investedVal) * 100 : 0;

      app.querySelector("[data-kpis]").innerHTML =
        kpiHtml("Total assets", fmtGBP0(totA), state.assets.length + " assets") +
        kpiHtml("Total liabilities", fmtGBP0(totL), state.liabilities.length + " liabilities") +
        kpiHtml("Net worth", fmtGBP0(nw), "Assets minus liabilities", nw >= 0 ? "ok" : "warn") +
        kpiHtml("Est. annual fee drag", fmtGBP(totFees) + "/yr", investedVal > 0 ? fmtPct(feePct) + " on invested assets" : "No invested fees entered");

      app.querySelector("[data-alloc]").innerHTML = ASSET_CATS.map(function (c) {
        var v = byCat[c] || 0;
        var pct = totA > 0 ? (v / totA) * 100 : 0;
        return '<div class="trk-bar-row"><span>' + esc(c) + '</span>' +
          '<div class="trk-bar-track"><div class="trk-bar-fill" style="width:' + pct.toFixed(1) + '%"></div></div>' +
          '<span style="text-align:right;font-weight:600">' + fmtPct(pct) + '</span></div>';
      }).join("");
    }

    function exportXlsx() {
      var aList = state.assets.length ? state.assets : getBlank().assets;
      var lList = state.liabilities.length ? state.liabilities : getBlank().liabilities;

      var s1 = [
        [{ v: "MoneyBySharma — Net Worth & Investing Snapshot", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }],
        [{ v: "Light-teal cells are your inputs. Net worth, allocation and annual fee drag recalculate automatically. Information only — not financial advice.", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }],
        [],
        [{ v: "1. ASSETS", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }],
        [{ v: "Category", s: 3 }, { v: "Asset Name", s: 3 }, { v: "Value (£)", s: 3 }, { v: "Annual Fee (%)", s: 3 }, { v: "Est. Annual Fee (£)", s: 3 }]
      ];
      var aStart = 6;
      aList.forEach(function (a, idx) {
        var rn = aStart + idx;
        s1.push([
          { v: a.cat || "Other", s: 4 },
          { v: a.name || "Asset", s: 4 },
          { v: Math.max(0, num(a.value)), s: 5 },
          { v: Math.max(0, num(a.fee)) / 100, s: 7 },
          { f: "ROUND(C" + rn + "*D" + rn + ",2)", s: 9 }
        ]);
      });
      var aEnd = aStart + aList.length - 1;
      var aTot = aEnd + 1;
      s1.push([
        { v: "Total Assets", s: 12 }, { v: "", s: 12 },
        { f: "SUM(C" + aStart + ":C" + aEnd + ")", s: 13 }, { v: "", s: 12 },
        { f: "SUM(E" + aStart + ":E" + aEnd + ")", s: 13 }
      ]);
      s1.push([]);

      s1.push([{ v: "2. LIABILITIES", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }]);
      s1.push([{ v: "Category", s: 3 }, { v: "Liability Name", s: 3 }, { v: "Balance (£)", s: 3 }, { v: "", s: 3 }, { v: "", s: 3 }]);
      var lStart = s1.length + 1;
      lList.forEach(function (l) {
        s1.push([{ v: l.cat || "Other", s: 4 }, { v: l.name || "Liability", s: 4 }, { v: Math.max(0, num(l.balance)), s: 5 }]);
      });
      var lEnd = lStart + lList.length - 1;
      var lTot = lEnd + 1;
      s1.push([{ v: "Total Liabilities", s: 12 }, { v: "", s: 12 }, { f: "SUM(C" + lStart + ":C" + lEnd + ")", s: 13 }]);
      s1.push([]);

      s1.push([{ v: "3. NET WORTH SUMMARY", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }, { v: "", s: 19 }]);
      s1.push([{ v: "Total Assets", s: 8 }, { v: "", s: 8 }, { f: "C" + aTot, s: 9 }]);
      s1.push([{ v: "Total Liabilities", s: 8 }, { v: "", s: 8 }, { f: "C" + lTot, s: 9 }]);
      s1.push([{ v: "Net Worth (Assets - Liabilities)", s: 16 }, { v: "", s: 16 }, { f: "C" + aTot + "-C" + lTot, s: 17 }]);
      s1.push([{ v: "Estimated Annual Fee Drag", s: 12 }, { v: "", s: 12 }, { f: "E" + aTot, s: 13 }]);

      var s2 = [
        [{ v: "MoneyBySharma — Asset Allocation & Fee Summary", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }],
        [{ v: "Linked to your Net Worth Snapshot sheet.", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }],
        [],
        [{ v: "Asset Category", s: 3 }, { v: "Total Value (£)", s: 3 }, { v: "Share of Assets", s: 3 }]
      ];
      var cStart = 5;
      ASSET_CATS.forEach(function (cat, idx) {
        var rn = cStart + idx;
        s2.push([
          { v: cat, s: 8 },
          { f: "SUMIF('Net Worth Snapshot'!$A$" + aStart + ":$A$" + aEnd + ",A" + rn + ",'Net Worth Snapshot'!$C$" + aStart + ":$C$" + aEnd + ")", s: 9 },
          { f: "IF('Net Worth Snapshot'!$C$" + aTot + ">0,B" + rn + "/'Net Worth Snapshot'!$C$" + aTot + ",0)", s: 11 }
        ]);
      });
      var cEnd = cStart + ASSET_CATS.length - 1;
      s2.push([
        { v: "Total", s: 12 },
        { f: "SUM(B" + cStart + ":B" + cEnd + ")", s: 13 },
        { f: "SUM(C" + cStart + ":C" + cEnd + ")", s: 15 }
      ]);

      X.downloadWorkbook("moneybysharma-net-worth-custom.xlsx", [
        { name: "Net Worth Snapshot", cols: [26, 30, 16, 15, 18], rows: s1, merges: ["A1:E1", "A2:E2"] },
        { name: "Allocation & Fees", cols: [28, 18, 16], rows: s2, merges: ["A1:C1", "A2:C2"] }
      ]);
      setStatus("Downloaded moneybysharma-net-worth-custom.xlsx with live formulas.");
    }

    app.addEventListener("input", function (e) {
      var t = e.target;
      var g = t.getAttribute("data-g");
      if (!g) return;
      var i = parseInt(t.getAttribute("data-i"), 10);
      var k = t.getAttribute("data-k");
      state[g][i][k] = (k === "value" || k === "fee" || k === "balance") ? num(t.value) : t.value;
      recalc();
    });
    app.addEventListener("change", function (e) {
      var t = e.target;
      var g = t.getAttribute("data-g");
      if (!g) return;
      var i = parseInt(t.getAttribute("data-i"), 10);
      var k = t.getAttribute("data-k");
      state[g][i][k] = (k === "value" || k === "fee" || k === "balance") ? num(t.value) : t.value;
      recalc();
    });
    app.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      var act = btn.getAttribute("data-action");
      if (act === "download") { exportXlsx(); return; }
      if (act === "clear") { state = getBlank(); render(); setStatus("Cleared example figures."); return; }
      if (act === "reset") { state = getExamples(); render(); setStatus("Restored UK example figures."); return; }
      var addG = btn.getAttribute("data-add");
      if (addG === "assets") { state.assets.push({ cat: "ISA", name: "", value: 0, fee: 0 }); renderRows(); recalc(); return; }
      if (addG === "liabilities") { state.liabilities.push({ cat: "Loans", name: "", balance: 0 }); renderRows(); recalc(); return; }
      var rmG = btn.getAttribute("data-rm");
      if (rmG) {
        var idx = parseInt(btn.getAttribute("data-i"), 10);
        if (state[rmG].length > 1) { state[rmG].splice(idx, 1); renderRows(); recalc(); }
      }
    });

    render();
  }

  // =========================================================================
  // 6. HOME ENERGY, BATTERY & EV RUNNING COST LOG
  // =========================================================================
  function initEnergy() {
    function getExamples() {
      return {
        importRate: 32.69,   // Ofgem Jan–Mar 2027 Direct Debit electricity cap (p/kWh)
        offPeakRate: 7.0,    // Typical EV / battery off-peak tariff (p/kWh)
        exportRate: 15.0,    // Illustrative SEG export rate (p/kWh)
        standing: 54.77,     // Ofgem Jan–Mar 2027 electricity standing charge (p/day)
        petrolPrice: 1.38,   // £/litre
        petrolMpg: 42,       // mpg
        months: [
          { month: "Jan 2027", days: 31, peakKwh: 85, offPeakKwh: 320, solarKwh: 190, exportKwh: 70, evMiles: 650, evKwh: 185 },
          { month: "Feb 2027", days: 28, peakKwh: 110, offPeakKwh: 390, solarKwh: 115, exportKwh: 30, evMiles: 600, evKwh: 175 },
          { month: "Mar 2027", days: 31, peakKwh: 135, offPeakKwh: 430, solarKwh: 85, exportKwh: 15, evMiles: 700, evKwh: 205 }
        ]
      };
    }

    function getBlank() {
      return {
        importRate: 32.69,
        offPeakRate: 7.0,
        exportRate: 15.0,
        standing: 54.77,
        petrolPrice: 1.38,
        petrolMpg: 42,
        months: [{ month: "Jan 2027", days: 31, peakKwh: 0, offPeakKwh: 0, solarKwh: 0, exportKwh: 0, evMiles: 0, evKwh: 0 }]
      };
    }

    var state = getExamples();

    function render() {
      app.innerHTML = toolbarHtml() +
        '<div class="trk-kpis" data-kpis></div>' +
        '<div class="trk-panel">' +
          '<div class="trk-panel-head"><h2>1. Your electricity tariff &amp; petrol comparison</h2></div>' +
          '<p class="hint" style="margin:0 0 .7rem">Default peak rate (32.69p/kWh) and standing charge (54.77p/day) match the Ofgem Jan–Mar 2027 Direct Debit electricity cap (0% VAT on domestic electricity). Replace with your own tariff rates. Source (checked 31 December 2026): <a href="https://www.ofgem.gov.uk/your-energy-supply/your-energy-bill/energy-price-cap-unit-rates-and-standing-charges" target="_blank" rel="noopener noreferrer">Ofgem – Energy price cap unit rates and standing charges (1 Jan – 31 Mar 2027)<span class="sr sr-nt"> (opens in new tab)</span></a>.</p>' +
          '<div class="trk-controls">' +
            '<div class="trk-field"><label for="en-imp">Peak / standard import (p/kWh)</label><input id="en-imp" type="number" step="0.01" min="0" value="' + state.importRate + '"></div>' +
            '<div class="trk-field"><label for="en-off">Off-peak import (p/kWh)</label><input id="en-off" type="number" step="0.01" min="0" value="' + state.offPeakRate + '"></div>' +
            '<div class="trk-field"><label for="en-exp">Export / SEG rate (p/kWh)</label><input id="en-exp" type="number" step="0.01" min="0" value="' + state.exportRate + '"></div>' +
            '<div class="trk-field"><label for="en-std">Standing charge (p/day)</label><input id="en-std" type="number" step="0.01" min="0" value="' + state.standing + '"></div>' +
            '<div class="trk-field"><label for="en-pet">Petrol price (£/litre)</label><input id="en-pet" type="number" step="0.01" min="0" value="' + state.petrolPrice + '"></div>' +
            '<div class="trk-field"><label for="en-mpg">Comparison petrol car (mpg)</label><input id="en-mpg" type="number" step="1" min="5" value="' + state.petrolMpg + '"></div>' +
          '</div>' +
        '</div>' +
        '<div class="trk-panel">' +
          '<div class="trk-panel-head"><h2>2. Monthly energy, solar &amp; EV log</h2>' +
          '<button type="button" class="trk-btn trk-btn-soft" data-add="1">+ Add month row</button></div>' +
          '<div class="trk-table-wrap"><table class="trk-table"><thead><tr>' +
          '<th style="width:115px">Month</th><th style="width:72px">Days</th><th style="width:105px">Peak kWh</th>' +
          '<th style="width:115px">Off-peak kWh</th><th style="width:105px">Solar kWh</th><th style="width:105px">Export kWh</th>' +
          '<th style="width:100px">EV miles</th><th style="width:110px">EV home kWh</th>' +
          '<th style="width:110px;text-align:right">Net bill (£)</th><th style="width:48px"></th>' +
          '</tr></thead><tbody data-body></tbody></table></div>' +
        '</div>' +
        bottomCtaHtml() +
        staticBoxHtml("../assets/downloads/moneybysharma-home-energy-battery-ev-log.xlsx", "Home Energy, Battery & EV Log");
      renderRows();
      recalc();
    }

    function rowNet(m) {
      var imp = (num(m.peakKwh) * num(state.importRate) + num(m.offPeakKwh) * num(state.offPeakRate)) / 100;
      var std = (num(m.days) * num(state.standing)) / 100;
      var exp = (num(m.exportKwh) * num(state.exportRate)) / 100;
      return imp + std - exp;
    }

    function renderRows() {
      var body = app.querySelector("[data-body]");
      body.innerHTML = state.months.map(function (m, i) {
        return '<tr>' +
          '<td><input type="text" data-i="' + i + '" data-k="month" value="' + esc(m.month) + '" placeholder="Jan 2027"></td>' +
          '<td><input type="number" step="1" min="1" max="31" data-i="' + i + '" data-k="days" value="' + m.days + '"></td>' +
          '<td><input type="number" step="1" min="0" data-i="' + i + '" data-k="peakKwh" value="' + m.peakKwh + '"></td>' +
          '<td><input type="number" step="1" min="0" data-i="' + i + '" data-k="offPeakKwh" value="' + m.offPeakKwh + '"></td>' +
          '<td><input type="number" step="1" min="0" data-i="' + i + '" data-k="solarKwh" value="' + m.solarKwh + '"></td>' +
          '<td><input type="number" step="1" min="0" data-i="' + i + '" data-k="exportKwh" value="' + m.exportKwh + '"></td>' +
          '<td><input type="number" step="10" min="0" data-i="' + i + '" data-k="evMiles" value="' + m.evMiles + '"></td>' +
          '<td><input type="number" step="5" min="0" data-i="' + i + '" data-k="evKwh" value="' + m.evKwh + '"></td>' +
          '<td class="trk-calc" data-net="' + i + '">' + fmtGBP(rowNet(m)) + '</td>' +
          '<td><button type="button" class="trk-rm" data-rm="' + i + '" aria-label="Remove month">&times;</button></td>' +
          '</tr>';
      }).join("");
    }

    function recalc() {
      var totImp = 0, totStd = 0, totExp = 0, totSolarSave = 0, totEvMiles = 0, totEvKwh = 0;
      state.months.forEach(function (m, i) {
        var imp = (num(m.peakKwh) * num(state.importRate) + num(m.offPeakKwh) * num(state.offPeakRate)) / 100;
        var std = (num(m.days) * num(state.standing)) / 100;
        var exp = (num(m.exportKwh) * num(state.exportRate)) / 100;
        var selfUsed = Math.max(0, num(m.solarKwh) - num(m.exportKwh));
        totImp += imp;
        totStd += std;
        totExp += exp;
        totSolarSave += (selfUsed * num(state.importRate)) / 100;
        totEvMiles += num(m.evMiles);
        totEvKwh += num(m.evKwh);
        var el = app.querySelector('[data-net="' + i + '"]');
        if (el) el.textContent = fmtGBP(imp + std - exp);
      });

      var netBill = totImp + totStd - totExp;
      var annNet = state.months.length > 0 ? (netBill / state.months.length) * 12 : 0;
      var evHomeCost = (totEvKwh * num(state.offPeakRate)) / 100;
      var evPencePerMile = totEvMiles > 0 ? (evHomeCost / totEvMiles) * 100 : 0;
      // 1 UK imperial gallon = 4.54609 litres
      var petrolCost = num(state.petrolMpg) > 0 ? (totEvMiles / num(state.petrolMpg)) * 4.54609 * num(state.petrolPrice) : 0;
      var petrolPencePerMile = totEvMiles > 0 ? (petrolCost / totEvMiles) * 100 : 0;

      app.querySelector("[data-kpis]").innerHTML =
        kpiHtml("Import + standing", fmtGBP(totImp + totStd), "Import " + fmtGBP(totImp) + " + standing " + fmtGBP(totStd)) +
        kpiHtml("Export income", fmtGBP(totExp), "At " + num(state.exportRate).toFixed(1) + "p/kWh") +
        kpiHtml("Net electricity bill", fmtGBP(netBill), "Annualised: " + fmtGBP0(annNet) + "/yr") +
        kpiHtml("Est. solar self-use value", fmtGBP(totSolarSave), "Solar kept at peak rate", totSolarSave > 0 ? "ok" : "") +
        kpiHtml("EV cost per mile", evPencePerMile.toFixed(1) + "p/mi", "vs " + petrolPencePerMile.toFixed(1) + "p/mi petrol (saves " + fmtGBP(Math.max(0, petrolCost - evHomeCost)) + ")", petrolCost > evHomeCost ? "ok" : "");
    }

    function exportXlsx() {
      var list = state.months.length ? state.months : getBlank().months;
      var startR = 5;
      var endR = startR + list.length - 1;
      var totR = endR + 1;

      var s1 = [
        [{ v: "MoneyBySharma — Home Energy, Battery & EV Summary", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }],
        [{ v: "Light-teal cells are your tariff inputs. Monthly totals link live from Monthly Log. Information only — not financial advice.", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }],
        [],
        [{ v: "Tariff / Comparison Input", s: 3 }, { v: "Value", s: 3 }, { v: "Unit / Notes", s: 3 }],
        [{ v: "Peak / Standard Import Rate", s: 4 }, { v: num(state.importRate), s: 20 }, { v: "p/kWh (Jan–Mar 2027 Ofgem cap: 32.69p)", s: 8 }],
        [{ v: "Off-Peak Import Rate", s: 4 }, { v: num(state.offPeakRate), s: 20 }, { v: "p/kWh (e.g. overnight EV / battery rate)", s: 8 }],
        [{ v: "Export / SEG Rate", s: 4 }, { v: num(state.exportRate), s: 20 }, { v: "p/kWh", s: 8 }],
        [{ v: "Electricity Standing Charge", s: 4 }, { v: num(state.standing), s: 20 }, { v: "p/day (Jan–Mar 2027 Ofgem cap: 54.77p)", s: 8 }],
        [{ v: "Comparison Petrol Price", s: 4 }, { v: num(state.petrolPrice), s: 20 }, { v: "£/litre", s: 8 }],
        [{ v: "Comparison Petrol Efficiency", s: 4 }, { v: num(state.petrolMpg), s: 6 }, { v: "UK mpg (1 imperial gallon = 4.54609 L)", s: 8 }],
        [],
        [{ v: "Summary Metric (from Monthly Log)", s: 3 }, { v: "Value", s: 3 }, { v: "Notes", s: 3 }],
        [{ v: "Total Electricity Import Cost", s: 8 }, { f: "'Monthly Log'!I" + totR, s: 9 }, { v: "Peak + off-peak kWh", s: 8 }],
        [{ v: "Total Standing Charge", s: 8 }, { f: "'Monthly Log'!J" + totR, s: 9 }, { v: "Days x standing charge", s: 8 }],
        [{ v: "Total Export Income", s: 8 }, { f: "'Monthly Log'!K" + totR, s: 9 }, { v: "Exported kWh x export rate", s: 8 }],
        [{ v: "Net Electricity Bill", s: 12 }, { f: "'Monthly Log'!L" + totR, s: 13 }, { v: "Import + Standing - Export", s: 12 }],
        [{ v: "Annualised Net Bill", s: 8 }, { f: "IF(COUNTA('Monthly Log'!A" + startR + ":A" + endR + ")>0,B16/COUNTA('Monthly Log'!A" + startR + ":A" + endR + ")*12,0)", s: 9 }, { v: "Scaled to 12 months", s: 8 }],
        [{ v: "Est. Solar Self-Consumption Value", s: 8 }, { f: "'Monthly Log'!N" + totR, s: 9 }, { v: "Solar used at home valued at peak rate", s: 8 }],
        [{ v: "Est. EV Home Charging Cost (Off-Peak)", s: 8 }, { f: "ROUND('Monthly Log'!H" + totR + "*B6/100,2)", s: 9 }, { v: "EV home kWh x off-peak rate", s: 8 }],
        [{ v: "Equivalent Petrol Cost", s: 8 }, { f: "IF(B10>0,ROUND(('Monthly Log'!G" + totR + "/B10)*4.54609*B9,2),0)", s: 9 }, { v: "Same EV miles driven in petrol car", s: 8 }],
        [{ v: "Est. EV Fuel Saving vs Petrol", s: 16 }, { f: "MAX(0,B20-B19)", s: 17 }, { v: "Home off-peak charging vs petrol", s: 8 }],
        [{ v: "EV Home Cost per Mile (p)", s: 8 }, { f: "IF('Monthly Log'!G" + totR + ">0,ROUND(B19/'Monthly Log'!G" + totR + "*100,2),0)", s: 21 }, { v: "Pence per mile", s: 8 }]
      ];

      var s2 = [
        [{ v: "MoneyBySharma — Monthly Energy, Battery & EV Log", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }, { v: "", s: 1 }],
        [{ v: "Light-teal columns are your monthly readings. Costs and savings calculate from 'Tariffs & Summary'.", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }, { v: "", s: 2 }],
        [],
        [
          { v: "Month", s: 3 }, { v: "Days", s: 3 }, { v: "Peak kWh", s: 3 }, { v: "Off-Peak kWh", s: 3 },
          { v: "Solar kWh", s: 3 }, { v: "Export kWh", s: 3 }, { v: "EV Miles", s: 3 }, { v: "EV Home kWh", s: 3 },
          { v: "Import Cost (£)", s: 3 }, { v: "Standing (£)", s: 3 }, { v: "Export Income (£)", s: 3 },
          { v: "Net Bill (£)", s: 3 }, { v: "Solar Self-Used kWh", s: 3 }, { v: "Solar Value (£)", s: 3 }
        ]
      ];
      list.forEach(function (m, idx) {
        var rn = startR + idx;
        s2.push([
          { v: m.month || ("Month " + (idx + 1)), s: 4 },
          { v: Math.max(1, num(m.days)), s: 6 },
          { v: Math.max(0, num(m.peakKwh)), s: 6 },
          { v: Math.max(0, num(m.offPeakKwh)), s: 6 },
          { v: Math.max(0, num(m.solarKwh)), s: 6 },
          { v: Math.max(0, num(m.exportKwh)), s: 6 },
          { v: Math.max(0, num(m.evMiles)), s: 6 },
          { v: Math.max(0, num(m.evKwh)), s: 6 },
          { f: "ROUND((C" + rn + "*'Tariffs & Summary'!$B$5+D" + rn + "*'Tariffs & Summary'!$B$6)/100,2)", s: 9 },
          { f: "ROUND(B" + rn + "*'Tariffs & Summary'!$B$8/100,2)", s: 9 },
          { f: "ROUND(F" + rn + "*'Tariffs & Summary'!$B$7/100,2)", s: 9 },
          { f: "I" + rn + "+J" + rn + "-K" + rn, s: 9 },
          { f: "MAX(0,E" + rn + "-F" + rn + ")", s: 10 },
          { f: "ROUND(M" + rn + "*'Tariffs & Summary'!$B$5/100,2)", s: 9 }
        ]);
      });
      s2.push([
        { v: "Total", s: 12 },
        { f: "SUM(B" + startR + ":B" + endR + ")", s: 14 },
        { f: "SUM(C" + startR + ":C" + endR + ")", s: 14 },
        { f: "SUM(D" + startR + ":D" + endR + ")", s: 14 },
        { f: "SUM(E" + startR + ":E" + endR + ")", s: 14 },
        { f: "SUM(F" + startR + ":F" + endR + ")", s: 14 },
        { f: "SUM(G" + startR + ":G" + endR + ")", s: 14 },
        { f: "SUM(H" + startR + ":H" + endR + ")", s: 14 },
        { f: "SUM(I" + startR + ":I" + endR + ")", s: 13 },
        { f: "SUM(J" + startR + ":J" + endR + ")", s: 13 },
        { f: "SUM(K" + startR + ":K" + endR + ")", s: 13 },
        { f: "SUM(L" + startR + ":L" + endR + ")", s: 13 },
        { f: "SUM(M" + startR + ":M" + endR + ")", s: 14 },
        { f: "SUM(N" + startR + ":N" + endR + ")", s: 13 }
      ]);

      X.downloadWorkbook("moneybysharma-home-energy-ev-custom.xlsx", [
        { name: "Tariffs & Summary", cols: [34, 16, 40], rows: s1, merges: ["A1:C1", "A2:C2"] },
        { name: "Monthly Log", cols: [14, 8, 12, 14, 12, 12, 11, 13, 15, 13, 16, 14, 18, 15], rows: s2, merges: ["A1:N1", "A2:N2"] }
      ]);
      setStatus("Downloaded moneybysharma-home-energy-ev-custom.xlsx with live formulas.");
    }

    app.addEventListener("input", function (e) {
      var t = e.target;
      if (t.id === "en-imp") { state.importRate = num(t.value); recalc(); return; }
      if (t.id === "en-off") { state.offPeakRate = num(t.value); recalc(); return; }
      if (t.id === "en-exp") { state.exportRate = num(t.value); recalc(); return; }
      if (t.id === "en-std") { state.standing = num(t.value); recalc(); return; }
      if (t.id === "en-pet") { state.petrolPrice = num(t.value); recalc(); return; }
      if (t.id === "en-mpg") { state.petrolMpg = num(t.value); recalc(); return; }
      var i = t.getAttribute("data-i");
      if (i == null) return;
      var k = t.getAttribute("data-k");
      state.months[parseInt(i, 10)][k] = k === "month" ? t.value : num(t.value);
      recalc();
    });
    app.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      var act = btn.getAttribute("data-action");
      if (act === "download") { exportXlsx(); return; }
      if (act === "clear") { state = getBlank(); render(); setStatus("Cleared example figures."); return; }
      if (act === "reset") { state = getExamples(); render(); setStatus("Restored UK example figures."); return; }
      if (btn.getAttribute("data-add")) {
        state.months.push({ month: "Month " + (state.months.length + 1), days: 30, peakKwh: 0, offPeakKwh: 0, solarKwh: 0, exportKwh: 0, evMiles: 0, evKwh: 0 });
        renderRows(); recalc(); return;
      }
      var rm = btn.getAttribute("data-rm");
      if (rm != null && state.months.length > 1) {
        state.months.splice(parseInt(rm, 10), 1);
        renderRows(); recalc();
      }
    });

    render();
  }

  // Slim sticky download bar: shown ONLY when the top toolbar has scrolled out of view AND the bottom
  // "Finished adding your figures?" card has not yet entered the viewport. So it is hidden at the top, and hidden
  // again from the moment the bottom download card appears (and anywhere below it: blank template box, footer),
  // which avoids two orange download buttons on screen at once and any overlap with the template box.
  // It lives outside #tracker-app, so its download button forwards the click to the tracker's own download button.
  function setupStickyBar() {
    var toolbar = app.querySelector(".trk-toolbar");
    if (!toolbar || document.querySelector(".trk-sticky")) return;
    var bar = document.createElement("div");
    bar.className = "trk-sticky";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Download your spreadsheet");
    bar.hidden = true;
    bar.innerHTML = '<div class="trk-sticky-inner">' +
      '<span class="trk-sticky-note">Runs 100% in your browser</span>' +
      '<button type="button" class="trk-btn trk-btn-accent" data-action="download">Download my spreadsheet (.xlsx)</button>' +
      '</div>';
    document.body.appendChild(bar);
    document.body.classList.add("trk-page");
    bar.addEventListener("click", function (e) {
      var btn = e.target.closest('button[data-action="download"]');
      if (!btn) return;
      var own = app.querySelector('.trk-toolbar button[data-action="download"]');
      if (own) own.click();
    });
    function update() {
      var tb = app.querySelector(".trk-toolbar") || toolbar;
      var bottomCard = app.querySelector(".trk-bottom-cta");
      var pastTop = tb.getBoundingClientRect().bottom < 0;
      var aboveBottom = !bottomCard || bottomCard.getBoundingClientRect().top > window.innerHeight;
      var show = pastTop && aboveBottom;
      bar.hidden = !show;
      document.body.classList.toggle("trk-sticky-on", show);
    }
    var queued = false;
    function schedule() {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(function () { queued = false; update(); });
    }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("load", schedule);
    // Re-check when rows are added or removed (the table height, and so the bottom card position, changes).
    if (window.MutationObserver) {
      new MutationObserver(schedule).observe(app, { childList: true, subtree: true });
    }
    if (window.ResizeObserver) {
      try { new ResizeObserver(schedule).observe(app); } catch (e) {}
    }
    update();
  }

  if (KIND === "budget") initBudget();
  else if (KIND === "bills") initBills();
  else if (KIND === "debt") initDebt();
  else if (KIND === "savings") initSavings();
  else if (KIND === "networth") initNetWorth();
  else if (KIND === "energy") initEnergy();
  setupStickyBar();
})();
