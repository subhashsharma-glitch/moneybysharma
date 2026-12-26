# Dedicated Trackers & Spreadsheets hub page (trackers/index.html, mirroring calculators/index.html) (26 Dec 2026, preview branch spreadsheets-nav-sticky-preview).
# Linked from the site-wide header and footer ("Trackers") and the footer ("Tools & hubs" column).
# Runs before build_search so trackers/index.html joins site search and sitemap.xml.
# Standing rules: plain UK English, never call our own content "free", "Information only — not financial advice."
import os as _ssp_os

SSP_FILES = [
 ("budget", "moneybysharma-monthly-budget-emergency-fund.xlsx", "trackers/monthly-budget.html",
  "Monthly Budget &amp; Emergency Fund Planner",
  "Plan your monthly take-home pay against essentials, wants and savings, see your savings rate, and track progress towards an emergency fund of 3 to 6 months of essential expenses.",
  "Two sheets: Monthly Budget and Emergency Fund."),
 ("bills", "moneybysharma-bills-subscriptions-renewals.xlsx", "trackers/bills-renewals.html",
  "Bills, Subscriptions &amp; Renewals Tracker",
  "List your bills, subscriptions and insurance policies, see monthly and yearly equivalents, flag items to cancel or review, and keep renewal dates in one place.",
  "Two sheets: Bills &amp; Subscriptions and Renewal / Savings Summary."),
 ("debt", "moneybysharma-debt-payoff-planner.xlsx", "trackers/debt-payoff.html",
  "Debt Payoff Planner: Minimums vs Avalanche vs Snowball",
  "Compare paying the minimums only with the avalanche method (highest APR first) and the snowball method (smallest balance first). The interactive builder has no limit on debt rows; the static template holds 20 debts over 120 months.",
  "Live schedules: Debt Overview, Payoff Comparison and Monthly Schedules."),
 ("savings", "moneybysharma-savings-isa-fscs-tracker.xlsx", "trackers/savings-isa-fscs.html",
  "Savings, ISA &amp; FSCS Tracker (2026/27)",
  "Record your savings and ISA accounts, their rates and estimated interest, and check the £20,000 2026/27 ISA allowance, your Personal Savings Allowance and FSCS protection (£120,000 single / £240,000 joint) by banking group.",
  "Two sheets: Savings &amp; ISA Accounts and Allowance &amp; FSCS Check."),
 ("networth", "moneybysharma-net-worth-investing-snapshot.xlsx", "trackers/net-worth-investing.html",
  "Net Worth &amp; Investing Snapshot",
  "Add up what you own and what you owe to see your net worth, check your asset allocation by category, and estimate ongoing fund and platform fee drag.",
  "Includes Net Worth Snapshot and Allocation &amp; Fees."),
 ("energy", "moneybysharma-home-energy-battery-ev-log.xlsx", "trackers/home-energy-ev.html",
  "Home Energy, Battery &amp; EV Running Cost Log",
  "Log monthly electricity import, solar generation, export and EV charging, compare EV cost per mile with petrol, and see your net electricity bill.",
  "Includes Tariffs &amp; Summary and Monthly Log."),
]

def _ssp_size(fn):
    return f"{round(_ssp_os.path.getsize('assets/downloads/' + fn) / 1024)} KB"

def _ssp_card(item):
    key, fn, trk, title, desc, sheets = item
    return (f'<div class="card ss-card" id="ss-{key}"><span class="tag">Interactive builder + .xlsx</span><h2>{title}</h2>'
            f'<p>{desc}</p><p class="hint">{sheets}</p>'
            f'<p class="res-btns">'
            f'<a class="btn" href="{trk}">Open interactive builder<span class="sr">: {title}</span></a>'
            f'<a class="btn btn-alt" href="assets/downloads/{fn}" download>Download static template (.xlsx)<span class="sr">: {title}</span></a>'
            f'</p>'
            f'<p class="hint">Runs in your browser (no row cap) · Static template {_ssp_size(fn)}</p></div>')

_ssp_body = (
  ph("Trackers &amp; Spreadsheets", "Trackers &amp; Spreadsheets",
     "Six plain-English interactive builders you can fill in right in your browser, with as many rows as you need, then download as your own branded .xlsx spreadsheet with live formulas. Each one also has a static template to download.")
  + W(
    '<div class="trk-privacy ssp-privacy" role="note"><strong>Private by design — runs 100% in your browser.</strong> '
    'Your numbers stay on your device. Nothing is sent to any server and no cookies are set.</div>'
    '<p>Every spreadsheet works in Excel, Google Sheets and Apple Numbers, with no macros. '
    'The same six are also listed on the <a href="resources.html#spreadsheets">Resources</a> page.</p>'
    '<div class="grid g2 ssp-grid">' + "".join(_ssp_card(i) for i in SSP_FILES) + '</div>'
    '<p class="hint" style="margin:1.4rem 0 2rem"><strong>Information only — not financial advice.</strong> '
    'These trackers are simple planning tools for your own figures. Figures shown on load are editable UK examples, not recommendations or quotes.</p>'
  )
)
_ssp_css = ('<style>.ssp-privacy{background:var(--teal-50);border:1px solid #c5dfd8;border-left:4px solid var(--teal);border-radius:12px;padding:.8rem 1rem;margin:1.4rem 0 1rem}'
            '.ssp-grid{margin-top:1.2rem}.ssp-grid .ss-card h2{font-size:1.2rem;margin:.5rem 0 .4rem;color:var(--teal)}</style>')
pages["trackers/index.html"] = page("trackers/index.html", "Trackers & Spreadsheets – MoneyBySharma",
  "Six interactive MoneyBySharma spreadsheets and trackers: monthly budget, bills and renewals, debt payoff, savings and ISA, net worth, and home energy and EV. Build in your browser and download as .xlsx.",
  _ssp_body, head=_ssp_css)
print("trackers hub: built trackers/index.html with", len(SSP_FILES), "trackers")

# trackers/index.html lives one folder down, so root-relative links get a ../ prefix (same rule as the tracker pages).
import re as _ssp_re
pages["trackers/index.html"] = _ssp_re.sub(
    r'(\s(?:href|src|action)=")(?!https?:|mailto:|#|/|data:|\.\./)([^"]*)"',
    lambda m: f'{m.group(1)}../{m.group(2)}"',
    pages["trackers/index.html"],
).replace('href="../trackers/', 'href="')  # sibling tracker pages in the same folder
