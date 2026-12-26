# Spreadsheet downloads & interactive tracker links (26 Dec 2026).
# Adds interactive builder + static .xlsx download boxes to 12 guide pages, resources.html, and tools.html.
# Standing rule: never call our own content "free", so headings use "Spreadsheets & Trackers".
import os as _ss_os

SS_FILES = {
 "budget": ("moneybysharma-monthly-budget-emergency-fund.xlsx", "trackers/monthly-budget.html",
   "Monthly budget and emergency fund planner",
   "Plan your monthly take-home pay against essentials, wants and savings, see your savings rate, and track progress towards an emergency fund of 3 to 6 months of essential expenses.",
   "Two sheets: Monthly Budget and Emergency Fund."),
 "bills": ("moneybysharma-bills-subscriptions-renewals.xlsx", "trackers/bills-renewals.html",
   "Bills, subscriptions and renewals tracker",
   "List your bills, subscriptions and insurance policies, see monthly and yearly equivalents, flag items to cancel or review, and keep renewal dates in one place.",
   "Two sheets: Bills &amp; Subscriptions and Renewal / Savings Summary."),
 "debt": ("moneybysharma-debt-payoff-planner.xlsx", "trackers/debt-payoff.html",
   "Debt payoff planner",
   "Compare paying the minimums only with the avalanche method (highest APR first) and the snowball method (smallest balance first). Use the interactive builder for unlimited debt rows, or download the 20-debt / 120-month static template.",
   "Live schedules: Debt Overview, Payoff Comparison and Monthly Schedules."),
 "savings": ("moneybysharma-savings-isa-fscs-tracker.xlsx", "trackers/savings-isa-fscs.html",
   "Savings, ISA and FSCS tracker (2026/27)",
   "Record your savings and ISA accounts, their rates and estimated interest, and check the £20,000 2026/27 ISA allowance, your Personal Savings Allowance and FSCS protection (£120,000 single / £240,000 joint) by banking group.",
   "Two sheets: Savings &amp; ISA Accounts and Allowance &amp; FSCS Check."),
 "networth": ("moneybysharma-net-worth-investing-snapshot.xlsx", "trackers/net-worth-investing.html",
   "Net worth and investing snapshot",
   "Add up what you own and what you owe to see your net worth, check your asset allocation by category, and estimate ongoing fund and platform fee drag.",
   "Includes Net Worth Snapshot and Allocation &amp; Fees."),
 "energy": ("moneybysharma-home-energy-battery-ev-log.xlsx", "trackers/home-energy-ev.html",
   "Home energy, battery and EV log",
   "Log monthly electricity import, solar generation, export and EV charging, compare EV cost per mile with petrol, and see your net electricity bill.",
   "Includes Tariffs &amp; Summary and Monthly Log."),
}
SS_PAGES = {
 "budgeting-emergency-fund.html": "budget",
 "cutting-costs.html": "bills", "home-insurance-renewal.html": "bills", "broadband-phones.html": "bills",
 "credit-cards.html": "debt", "credit-scores-debt-help.html": "debt",
 "savings.html": "savings", "cash-isas.html": "savings",
 "investments.html": "networth", "pensions.html": "networth",
 "home-battery-hub.html": "energy", "ev-hub.html": "energy",
}
SS_COMPAT = "Works in Excel, Google Sheets and Apple Numbers, with no macros. Everything runs locally in your browser."

def _ss_size(fn):
    b = _ss_os.path.getsize("assets/downloads/" + fn)
    return f"{round(b / 1024)} KB"

def _ss_box(key):
    fn, trk, title, desc, sheets = SS_FILES[key]
    return (f'<div class="wrap"><aside class="card ss-box" id="spreadsheet" aria-labelledby="spreadsheet-h">'
            f'<span class="tag">Interactive tracker &amp; spreadsheet</span><h2 id="spreadsheet-h">Tracker &amp; spreadsheet: {title}</h2>'
            f'<p>{desc} {sheets}</p>'
            f'<p class="res-btns">'
            f'<a class="btn" href="{trk}">Open interactive builder<span class="sr">: {title}</span></a>'
            f'<a class="btn btn-alt" href="assets/downloads/{fn}" download>Download static template (.xlsx)<span class="sr">: {title}</span></a>'
            f'</p>'
            f'<p class="hint">Build your own version in your browser (unlimited rows) and download as .xlsx, or grab the static template ({_ss_size(fn)}). {SS_COMPAT} All six trackers are on the <a href="resources.html#spreadsheets">Resources</a> page. Information only — not financial advice.</p>'
            f'</aside></div>\n')

_ss_done = []
for _fn, _key in SS_PAGES.items():
    if _fn not in pages:
        raise SystemExit("spreadsheets: missing page " + _fn)
    _h = pages[_fn]
    if 'class="card ss-box"' in _h:
        continue
    _box = _ss_box(_key)
    _wk = '<div class="wrap"><aside class="card wk" id="wk-card"'
    if _wk in _h:
        _h = _h.replace(_wk, _box + _wk, 1)
    elif "</main>" in _h:
        _h = _h.replace("</main>", _box + "</main>", 1)
    else:
        raise SystemExit("spreadsheets: no insertion point in " + _fn)
    pages[_fn] = _h
    _ss_done.append(_fn)

def _ss_card(key):
    fn, trk, title, desc, sheets = SS_FILES[key]
    return (f'<div class="card ss-card"><span class="tag">Interactive builder + .xlsx</span><h3>{title}</h3>'
            f'<p>{desc}</p><p class="hint">{sheets}</p>'
            f'<p class="res-btns">'
            f'<a class="btn" href="{trk}">Open interactive builder<span class="sr">: {title}</span></a>'
            f'<a class="btn btn-alt" href="assets/downloads/{fn}" download>Static .xlsx<span class="sr"> ({title})</span></a>'
            f'</p>'
            f'<p class="hint">Runs in your browser (no row cap) · Static template {_ss_size(fn)}</p></div>')

_ss_cards_html = '<div class="grid g3">' + "".join(_ss_card(k) for k in ["budget", "bills", "debt", "savings", "networth", "energy"]) + '</div>'

_ss_section = ('<section class="ss-section" id="spreadsheets" aria-labelledby="spreadsheets-h">'
  '<h2 id="spreadsheets-h">Interactive Spreadsheets &amp; Trackers</h2>'
  '<p>Six plain-English interactive builders you can fill in right in your browser (with as many rows as you need) and download as your own branded .xlsx spreadsheet with live formulas — or download the static template directly. '
  + SS_COMPAT + '</p>'
  + _ss_cards_html
  + '<p class="hint" style="margin-top:1rem"><strong>Information only — not financial advice.</strong> These trackers are simple planning tools for your own figures. Your numbers stay in your browser and are never sent to a server.</p>'
  '</section>\n')

_r = pages["resources.html"]
if 'id="spreadsheets"' not in _r:
    _anchor = '<p class="hint" style="margin-top:1rem"><strong>Information only – not financial advice.</strong>'
    if _r.count(_anchor) != 1:
        raise SystemExit("spreadsheets: resources.html anchor not found exactly once")
    _r = _r.replace(_anchor, _ss_section + _anchor, 1)
    _r = _r.replace("to view or download as PDFs.", "to view or download as PDFs, plus interactive spreadsheets and trackers.", 1)
    pages["resources.html"] = _r

_t = pages.get("tools.html", "")
if _t and 'id="spreadsheets"' not in _t:
    _t_anchor = '<p class="hint" id="add-to-home"'
    if _t.count(_t_anchor) == 1:
        _t = _t.replace(_t_anchor, _ss_section + _t_anchor, 1)
        pages["tools.html"] = _t

print("spreadsheets: boxes on", len(_ss_done), "guides; resources:", 'id="spreadsheets"' in pages["resources.html"], "; tools:", 'id="spreadsheets"' in pages.get("tools.html", ""))
