# Interactive in-browser trackers with live .xlsx export (26 Dec 2026, preview branch interactive-trackers-preview).
# Runs before build_search so all 6 pages under trackers/ join site search and sitemap.xml.
# Standing rules: plain UK English, 2026/27 figures, never call our own content "free", Information only — not financial advice.
import re as _trk_re

def _trk_fix(h, depth=1):
    pre = "../" * depth
    return _trk_re.sub(
        r'(\s(?:href|src|action)=")(?!https?:|mailto:|#|/|data:|\.\./)([^"]*)"',
        lambda m: f'{m.group(1)}{pre}{m.group(2)}"',
        h,
    )

TRK_PAGES = [
    {
        "key": "budget",
        "fn": "trackers/monthly-budget.html",
        "title": "Monthly Budget & Emergency Fund Planner – MoneyBySharma",
        "desc": "Interactive UK monthly budget and emergency fund planner. Add as many income and expense rows as you need in your browser, see live totals and savings rate, and download your filled-in .xlsx spreadsheet.",
        "h1": "Monthly Budget &amp; Emergency Fund Planner",
        "lead": "Build your monthly UK household budget, compare your emergency savings against 3 to 6 months of essentials, and export your own working Excel spreadsheet.",
        "related": '<a href="budgeting-emergency-fund.html">Budgeting &amp; emergency fund guide</a> · <a href="resources.html#spreadsheets">All spreadsheets &amp; trackers</a> · <a href="calculators/index.html">Calculators</a>',
    },
    {
        "key": "bills",
        "fn": "trackers/bills-renewals.html",
        "title": "Bills, Subscriptions & Renewals Tracker – MoneyBySharma",
        "desc": "Interactive UK bills, subscriptions and renewals tracker. Add unlimited rows with monthly, annual, quarterly or weekly costs, flag items to cancel or review, and export a live .xlsx spreadsheet.",
        "h1": "Bills, Subscriptions &amp; Renewals Tracker",
        "lead": "List every regular bill, subscription and policy, see monthly and annual equivalents, spot potential savings, and download your custom Excel spreadsheet.",
        "related": '<a href="cutting-costs.html">Cutting costs</a> · <a href="home-insurance-renewal.html">Home insurance renewal</a> · <a href="broadband-phones.html">Broadband &amp; phones</a> · <a href="resources.html#spreadsheets">All spreadsheets &amp; trackers</a>',
    },
    {
        "key": "debt",
        "fn": "trackers/debt-payoff.html",
        "title": "Debt Payoff Planner (Minimums vs Avalanche vs Snowball) – MoneyBySharma",
        "desc": "Interactive UK debt payoff planner with no row limit. Compare paying minimums only against the avalanche (highest APR first) and snowball (smallest balance first) methods, then download a live .xlsx workbook sized to all your debts.",
        "h1": "Debt Payoff Planner: Minimums vs Avalanche vs Snowball",
        "lead": "Add as many debts as you need — 5, 15, 30 or more — compare payoff methods live, and download a custom Excel workbook with month-by-month formulas sized to your exact list.",
        "related": '<a href="credit-cards.html">Credit cards</a> · <a href="credit-scores-debt-help.html">Credit scores &amp; debt help</a> · <a href="calculators/balance-transfer.html">Balance transfer calculator</a> · <a href="resources.html#spreadsheets">All spreadsheets &amp; trackers</a>',
    },
    {
        "key": "savings",
        "fn": "trackers/savings-isa-fscs.html",
        "title": "Savings, ISA & FSCS Tracker (2026/27) – MoneyBySharma",
        "desc": "Interactive UK 2026/27 savings, ISA and FSCS tracker. Track balances, check your £20,000 ISA allowance, Personal Savings Allowance (£1,000 / £500 / £0) and £120,000 / £240,000 FSCS limits by banking group, and export to .xlsx.",
        "h1": "Savings, ISA &amp; FSCS Tracker (2026/27)",
        "lead": "Track your savings and ISA accounts, check your £20,000 ISA allowance, Personal Savings Allowance and FSCS protection by banking group (£120,000 single / £240,000 joint), and export to Excel.",
        "related": '<a href="savings.html">Savings guide</a> · <a href="cash-isas.html">Cash ISAs (2026/27)</a> · <a href="calculators/compound-interest.html">Compound interest calculator</a> · <a href="resources.html#spreadsheets">All spreadsheets &amp; trackers</a>',
    },
    {
        "key": "networth",
        "fn": "trackers/net-worth-investing.html",
        "title": "Net Worth & Investing Snapshot – MoneyBySharma",
        "desc": "Interactive UK net worth and investing snapshot builder. Add unlimited assets and liabilities, see your net worth, asset allocation and annual fee drag, and export a working .xlsx workbook.",
        "h1": "Net Worth &amp; Investing Snapshot",
        "lead": "Add up what you own and what you owe, see your asset allocation and estimated annual investing fee drag, and download your custom Excel snapshot.",
        "related": '<a href="investments.html">Investments guide</a> · <a href="pensions.html">Pensions guide</a> · <a href="calculators/platform-fees.html">Platform fees calculator</a> · <a href="resources.html#spreadsheets">All spreadsheets &amp; trackers</a>',
    },
    {
        "key": "energy",
        "fn": "trackers/home-energy-ev.html",
        "title": "Home Energy, Battery & EV Running Cost Log – MoneyBySharma",
        "desc": "Interactive UK home energy, solar, battery and EV running cost log. Enter your tariff rates and monthly readings, compare EV charging with petrol, and download a working .xlsx workbook.",
        "h1": "Home Energy, Battery &amp; EV Running Cost Log",
        "lead": "Log your monthly electricity import, solar generation, export and EV charging, compare EV pence per mile with petrol, and download your custom Excel log.",
        "related": '<a href="home-battery-hub.html">Home battery hub</a> · <a href="ev-hub.html">EV hub</a> · <a href="energy.html">Energy &amp; Ofgem price cap</a> · <a href="resources.html#spreadsheets">All spreadsheets &amp; trackers</a>',
    },
]

TRK_PRIVACY = (
    '<div class="trk-privacy" role="note">'
    '<strong>Private by design — runs 100% in your browser.</strong> '
    'Your numbers stay on your device. Nothing is sent to any server, no cookies are set, and your .xlsx spreadsheet is generated locally on your computer or phone.'
    '</div>'
)

for _t in TRK_PAGES:
    _body = (
        ph(f'<a href="../index.html">Trackers &amp; Spreadsheets</a> › {_t["h1"]}', _t["h1"], _t["lead"])
        + W(
            TRK_PRIVACY
            + f'<div id="tracker-app" data-tracker="{_t["key"]}">'
            + '<noscript><p class="note">This interactive tracker needs JavaScript enabled in your browser. You can still download the static Excel template from the <a href="resources.html#spreadsheets">Resources</a> page.</p></noscript>'
            + '</div>'
            + '<p class="hint" style="margin:1.2rem 0 .6rem"><strong>Information only — not financial advice.</strong> Figures shown on load are editable UK examples, not recommendations or quotes. Verify key tax, ISA and FSCS rules against official sources before making decisions.</p>'
            + f'<p class="related" style="margin:.6rem 0 2rem"><strong>Related:</strong> {_t["related"]}</p>'
        )
    )
    _html = page(_t["fn"], _t["title"], _t["desc"], _body, scripts=("xlsx-export.js", "trackers.js"))
    _html = _html.replace('<link rel="stylesheet" href="assets/style.css">', '<link rel="stylesheet" href="assets/style.css"><link rel="stylesheet" href="assets/trackers.css">', 1)
    _html = _trk_fix(_html, depth=1)
    # Breadcrumb hub link: the hub is index.html in the same trackers/ folder (written as ../index.html so the prefix step leaves it alone).
    _html = _html.replace('<a href="../index.html">Trackers &amp; Spreadsheets</a>', '<a href="index.html">Trackers &amp; Spreadsheets</a>', 1)
    pages[_t["fn"]] = _html

print("trackers: built", len(TRK_PAGES), "interactive tracker pages under trackers/")
