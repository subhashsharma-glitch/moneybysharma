# Spreadsheet downloads (26 Dec 2026, preview branch spreadsheets-preview).
# Adds a download box to 12 guide pages and a "Spreadsheets & Trackers" section to resources.html.
# Standing rule: never call our own content "free", so the section is "Spreadsheets & Trackers".
import os as _ss_os

SS_FILES = {
 "budget": ("moneybysharma-monthly-budget-emergency-fund.xlsx", "Monthly budget and emergency fund planner",
   "Plan your monthly take-home pay against essentials, wants and savings, compare your split with the 50/30/20 guide, and track progress towards an emergency fund of 3 to 6 months of essential expenses.",
   "Two sheets: Monthly Budget and Emergency Fund."),
 "bills": ("moneybysharma-bills-subscriptions-renewals.xlsx", "Bills, subscriptions and renewals tracker",
   "List your bills, subscriptions and insurance policies, see monthly and yearly costs, get a reminder date 30 days before each renewal, and note any saving if you switch or haggle.",
   "Two sheets: Bills &amp; Subscriptions and Renewal Calendar."),
 "debt": ("moneybysharma-debt-payoff-planner.xlsx", "Debt payoff planner",
   "List up to 10 debts and any extra monthly repayment, then compare paying the minimums only with the avalanche method (highest APR first) and the snowball method (smallest balance first), over up to 84 months.",
   "Three sheets: Debt Overview, Payoff Comparison and Monthly Schedule."),
 "savings": ("moneybysharma-savings-isa-fscs-tracker.xlsx", "Savings, ISA and FSCS tracker (2026/27)",
   "Record your savings and ISA accounts, their rates, estimated interest and bonus or maturity dates, and check the 2026/27 ISA allowance, your Personal Savings Allowance and FSCS protection by banking licence.",
   "Two sheets: Savings &amp; ISA Tracker and Allowance &amp; FSCS Check."),
 "networth": ("moneybysharma-net-worth-investing-snapshot.xlsx", "Net worth and investing snapshot",
   "Add up what you own and what you owe to see your net worth, keep a log of snapshots over time, and see what ongoing fund and platform fees cost, using generic fund examples.",
   "Three sheets: Net Worth Snapshot, Annual Progress and Investing Fees &amp; Split."),
 "energy": ("moneybysharma-home-energy-battery-ev-log.xlsx", "Home energy, battery and EV log",
   "Log monthly electricity, solar and battery readings and your EV charging, compare costs with a standard tariff and with petrol or diesel, and see a simple payback estimate for solar, a home battery and an EV charger.",
   "Three sheets: Monthly Energy &amp; Battery, EV Charging Log and Payback Summary."),
}
SS_PAGES = {
 "budgeting-emergency-fund.html": "budget",
 "cutting-costs.html": "bills", "home-insurance-renewal.html": "bills", "broadband-phones.html": "bills",
 "credit-cards.html": "debt", "credit-scores-debt-help.html": "debt",
 "savings.html": "savings", "cash-isas.html": "savings",
 "investments.html": "networth", "pensions.html": "networth",
 "home-battery-hub.html": "energy", "ev-hub.html": "energy",
}
SS_COMPAT = "Works in Microsoft Excel, Google Sheets and Apple Numbers, with no macros."

def _ss_size(fn):
    b = _ss_os.path.getsize("assets/downloads/" + fn)
    return f"{round(b / 1024)} KB"

def _ss_box(key):
    fn, title, desc, sheets = SS_FILES[key]
    return (f'<div class="wrap"><aside class="card ss-box" id="spreadsheet" aria-labelledby="spreadsheet-h">'
            f'<span class="tag">Spreadsheet</span><h2 id="spreadsheet-h">Spreadsheet: {title}</h2>'
            f'<p>{desc} {sheets}</p>'
            f'<p class="res-btns"><a class="btn" href="assets/downloads/{fn}" download>Download the spreadsheet<span class="sr">: {title} (.xlsx)</span></a></p>'
            f'<p class="hint">Excel file (.xlsx) · {_ss_size(fn)}. {SS_COMPAT} All six spreadsheets are on the <a href="resources.html#spreadsheets">Resources</a> page. Information only — not financial advice.</p>'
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
    fn, title, desc, sheets = SS_FILES[key]
    return (f'<div class="card ss-card"><span class="tag">Spreadsheet (.xlsx)</span><h3>{title}</h3>'
            f'<p>{desc}</p><p class="hint">{sheets}</p>'
            f'<p class="res-btns"><a class="btn" href="assets/downloads/{fn}" download>Download<span class="sr"> the {title} spreadsheet (.xlsx)</span></a></p>'
            f'<p class="hint">Excel file (.xlsx) · {_ss_size(fn)}</p></div>')

_ss_section = ('<section class="ss-section" id="spreadsheets" aria-labelledby="spreadsheets-h">'
  '<h2 id="spreadsheets-h">Spreadsheets &amp; Trackers</h2>'
  '<p>Six plain-English spreadsheets to help you keep track of your own money. Each one comes with example figures in light-teal cells that you replace with your own. '
  + SS_COMPAT + '</p>'
  '<div class="grid g3">' + "".join(_ss_card(k) for k in ["budget", "bills", "debt", "savings", "networth", "energy"]) + '</div>'
  '<p class="hint" style="margin-top:1rem"><strong>Information only — not financial advice.</strong> These spreadsheets are simple planning tools for your own figures. They do not take your circumstances into account.</p>'
  '</section>\n')

_r = pages["resources.html"]
if 'id="spreadsheets"' not in _r:
    _anchor = '<p class="hint" style="margin-top:1rem"><strong>Information only – not financial advice.</strong>'
    if _r.count(_anchor) != 1:
        raise SystemExit("spreadsheets: resources.html anchor not found exactly once")
    _r = _r.replace(_anchor, _ss_section + _anchor, 1)
    _r = _r.replace("to view or download as PDFs.", "to view or download as PDFs, plus spreadsheets and trackers.", 1)
    pages["resources.html"] = _r
print("spreadsheets: download boxes on", len(_ss_done), "pages; resources section added:", 'id="spreadsheets"' in pages["resources.html"])
