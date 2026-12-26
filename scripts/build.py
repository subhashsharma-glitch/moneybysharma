#!/usr/bin/env python3
"""Static page generator for MoneyBySharma. Run scripts/fetch_data.py first, then this."""
import json, datetime, html
from seo import seo_meta
BR = json.load(open("data/bank-rate.json")); GI = json.load(open("data/gilts.json"))
CHECKED = "12 October 2026"
CHECKED_ISO = "2026-10-12"
def d(iso): return datetime.date.fromisoformat(iso).strftime("%-d %B %Y")
S = {  # sources (checked 12 Oct 2026)
 "rates": ("GOV.UK – Budget 2025 OOTLAR Annex A: rates and allowances (2026 to 2027)", "https://www.gov.uk/government/publications/budget-2025-overview-of-tax-legislation-and-rates-ootlar/annex-a-rates-and-allowances"),
 "savtax": ("GOV.UK – Tax on savings interest", "https://www.gov.uk/apply-tax-free-interest-on-savings"),
 "sav27": ("GOV.UK/HMRC – Changes to tax rates for property, savings and dividend income (27 Nov 2025), savings rates since revised at Budget 2026", "https://www.gov.uk/government/publications/income-tax-changes-to-tax-rates-for-property-savings-and-dividend-income/income-tax-changes-to-tax-rates-for-property-savings-and-dividend-income"),
 "fscs": ("FSCS – Deposit protection limit", "https://www.fscs.org.uk/what-we-cover/banks-building-societies-credit-unions/deposit-limit/"),
 "isa": ("GOV.UK – Individual Savings Accounts (ISAs)", "https://www.gov.uk/individual-savings-accounts"),
 "cashisa": ("GOV.UK/HMRC – Cash ISA limit reduction (from 6 April 2027), now cancelled at Budget 2026", "https://www.gov.uk/government/publications/reduction-in-the-cash-individual-savings-account-isa-limit/cash-individual-savings-account-isa-limit-reduction"),
 "isasi": ("legislation.gov.uk – The Individual Savings Account (Amendment) (No. 2) Regulations 2026 (SI 2026/1018), due to be reversed", "https://www.legislation.gov.uk/uksi/2026/1018/pdfs/uksi_20261018_en.pdf"),
 "tfs": ("GOV.UK/HMRC – Tax-free savings newsletter 19 (Nov 2025)", "https://www.gov.uk/government/publications/tax-free-savings-newsletter-19/tax-free-savings-newsletter-19-november-2025"),
 "lisa": ("GOV.UK – Lifetime ISA", "https://www.gov.uk/lifetime-isa"),
 "pentax": ("GOV.UK – Tax on your private pension contributions", "https://www.gov.uk/tax-on-your-private-pension/pension-tax-relief"),
 "aa": ("GOV.UK – Annual allowance", "https://www.gov.uk/tax-on-your-private-pension/annual-allowance"),
 "nmpa": ("HMRC Pensions Tax Manual PTM062100 – pension age", "https://www.gov.uk/hmrc-internal-manuals/pensions-tax-manual/ptm062100"),
 "boe": ("Bank of England – Bank Rate", BR["sourceUrl"]),
 "dmo": (GI["source"], GI["sourceUrl"]),
 "giltcgt": ("GOV.UK – Capital Gains Tax: what you don't pay it on (gilts)", "https://www.gov.uk/capital-gains-tax/what-you-dont-pay-it-on"),
 "aischeme": ("HMRC Savings and Investment Manual – Accrued Income Scheme", "https://www.gov.uk/hmrc-internal-manuals/savings-and-investment-manual/saim4000"),
 "scot": ("GOV.UK – Scottish Income Tax", "https://www.gov.uk/scottish-income-tax"),
 "mas": ("MoneyHelper – Mortgages (free, government-backed guidance)", "https://www.moneyhelper.org.uk/en/homes/buying-a-home"),
 "sp": ("GOV.UK – The new State Pension: what you'll get", "https://www.gov.uk/new-state-pension/what-youll-get"),
 "spni": ("GOV.UK – The new State Pension: your National Insurance record", "https://www.gov.uk/new-state-pension/your-national-insurance-record"),
 "ae": ("GOV.UK/DWP – Automatic enrolment earnings trigger and qualifying earnings band review 2026/27 (18 Dec 2025)", "https://www.gov.uk/government/publications/review-of-the-automatic-enrolment-earnings-trigger-and-qualifying-earnings-band-for-202627/review-of-the-automatic-enrolment-earnings-trigger-and-qualifying-earnings-band-for-202627"),
 "aemin": ("GOV.UK – Workplace pensions: what you, your employer and the government pay", "https://www.gov.uk/workplace-pensions/what-you-your-employer-and-the-government-pay"),
 "spa": ("GOV.UK – Check your State Pension age", "https://www.gov.uk/state-pension-age"),
 "jpm": ("J.P. Morgan Asset Management – Guide to Retirement 2026 (US edition), 'Impact of being out of the market', data as of 31 Dec 2025", "https://am.jpmorgan.com/us/en/asset-management/adv/insights/retirement-insights/guide-to-retirement/"),
 "cap": ("Ofgem – Energy price cap unit rates and standing charges (1 Oct – 31 Dec 2026)", "https://www.ofgem.gov.uk/information-consumers/energy-advice-households/energy-price-cap-unit-rates-and-standing-charges"),
 "capnews": ("Ofgem – Energy price cap will rise by 4% from October 2026 (26 Aug 2026)", "https://www.ofgem.gov.uk/press-release/energy-price-cap-will-rise-4-october-2026"),
 "capjan": ("Ofgem – Energy price cap unit rates and standing charges (1 Jan – 31 Mar 2027)", "https://www.ofgem.gov.uk/your-energy-supply/your-energy-bill/energy-price-cap-unit-rates-and-standing-charges"),
 "capjannews": ("Ofgem – Changes to energy price cap between 1 January and 31 March 2027 (25 Nov 2026)", "https://www.ofgem.gov.uk/news/changes-energy-price-cap-between-1-january-and-31-march-2027"),
 "est": ("Energy Saving Trust – Solar panels: costs, savings and benefits", "https://energysavingtrust.org.uk/advice/solar-panels/"),
 "seg": ("Ofgem – Smart Export Guarantee (SEG)", "https://www.ofgem.gov.uk/environmental-and-social-schemes/smart-export-guarantee-seg"),
 "vat": ("GOV.UK/HMRC – VAT Notice 708/6: energy-saving materials and heating equipment", "https://www.gov.uk/guidance/vat-on-energy-saving-materials-and-heating-equipment-notice-7086"),
 "ved": ("GOV.UK – Vehicle tax rate tables", "https://www.gov.uk/vehicle-tax-rate-tables"),
 "eved": ("GOV.UK/HMRC – Electric Vehicle Excise Duty (eVED), draft legislation (13 Jul 2026)", "https://www.gov.uk/government/publications/electric-vehicle-excise-duty-eved/electric-vehicle-excise-duty-eved"),
 "evedcr": ("GOV.UK – eVED consultation response (13 Jul 2026)", "https://www.gov.uk/government/consultations/consultation-on-the-introduction-of-electric-vehicle-excise-duty-eved/outcome/the-introduction-of-electric-vehicle-excise-duty-eved-consultation-response"),
 "zev": ("GOV.UK – Phasing out sales of new petrol and diesel cars from 2030: government response (April 2025)", "https://www.gov.uk/government/consultations/phasing-out-sales-of-new-petrol-and-diesel-cars-from-2030-and-supporting-the-zev-transition/outcome/phasing-out-sales-of-new-petrol-and-diesel-cars-from-2030-and-supporting-the-zev-transition-summary-of-responses-and-joint-government-response"),
 "bik": ("GOV.UK – Company car tax appropriate percentages (Budget 2025 Annex A)", "https://www.gov.uk/government/publications/budget-2025-overview-of-tax-legislation-and-rates-ootlar/annex-a-rates-and-allowances"),
 "ss": ("GOV.UK – Salary sacrifice for employers (optional remuneration arrangements)", "https://www.gov.uk/guidance/salary-sacrifice-and-the-effects-on-paye"),
 "fcareg": ("FCA Financial Services Register", "https://register.fca.org.uk/"),
}
S.update({
 "b26o": ("GOV.UK/HM Treasury – Budget 2026: overview of tax legislation and rates (28 Oct 2026)", "https://www.gov.uk/government/publications/budget-2026-overview-of-tax-legislation-and-rates-ootlar/budget-2026-overview-of-tax-legislation-and-rates-ootlar"),
 "b26a": ("GOV.UK/HM Treasury – Budget 2026, Annex A: rates and allowances", "https://www.gov.uk/government/publications/budget-2026-overview-of-tax-legislation-and-rates-ootlar/annex-a-rates-and-allowances"),
 "b26b": ("GOV.UK/HM Treasury – Budget 2026 document (28 Oct 2026)", "https://www.gov.uk/government/publications/budget-2026-document/budget-2026-html"),
 "b26p": ("GOV.UK/HM Treasury – Budget 2026 press release (28 Oct 2026)", "https://www.gov.uk/government/news/budget-2026-breathing-space-for-today-hope-for-the-future"),
 "b26pta": ("GOV.UK – Pension Tax Allowance explainer", "https://www.gov.uk/government/publications/pension-tax-allowance-explainer/pension-tax-allowance-explainer"),
 "b26bbc": ("BBC News – Budget 2026 key points (28 Oct 2026)", "https://www.bbc.com/news/articles/c6x2zrjl7kjno"),
 "b26mse": ("MoneySavingExpert – Cash ISA limit cut cancelled (Oct 2026)", "https://www.moneysavingexpert.com/news/2026/10/cash-isa-limit-cut-cancelled/"),
 "b26w": ("Which? – Stocks and shares ISA cash interest tax cancelled in Autumn Budget 2026", "https://www.which.co.uk/news/article/stocks-and-shares-isa-cash-interest-tax-cancelled-in-autumn-budget-2026-aebwl6S8X9u6"),
 "b26hep": ("GOV.UK – Household Energy Payment 2027: factsheet for households (24 Nov 2026)", "https://www.gov.uk/government/publications/household-energy-payment-2027-factsheet-for-households/household-energy-payment-2027-factsheet-for-households"),
 "b26hepf": ("GOV.UK/HM Treasury, DESNZ and MHCLG – £100 Household Energy Payment factsheet (25 Nov 2026)", "https://www.gov.uk/government/news/100-household-energy-payment-factsheet"),
})
B26 = "28 October 2026"
def src26(*keys):
    return '<p class="src">Budget 2026 sources (checked ' + B26 + '): ' + "; ".join(f'<a href="{S[k][1]}" rel="noopener">{S[k][0]}</a>' for k in keys) + ".</p>"
def src(*keys):
    return '<p class="src">Sources (checked ' + CHECKED + '): ' + "; ".join(f'<a href="{S[k][1]}" rel="noopener">{S[k][0]}</a>' for k in keys) + ".</p>"
exec(open("scripts/gap_common.py").read())
exec(open("scripts/gap_sections.py").read())
NAV = [("index.html","Home"),("savings.html","Savings"),("investments.html","Investments"),("pensions.html","Pensions"),("mortgages.html","Mortgages"),("gilts.html","Gilts"),("energy.html","Energy"),("energy-providers.html","Energy providers"),("electric-cars.html","Electric cars"),("jargon.html","Jargon buster"),("resources.html","Resources"),("about.html","About")]
NAVG = [("index.html","Home"),
 # Header order set by Subhash on 13 Dec 2026 (preview): Home, Guides, Gilts, Calculators, Home battery, EV, Kids Corner.
 # Kids Corner opens Pocket Town (14 Dec 2026, Subhash). /kids-corner/ itself is only a redirect stub to Pocket Town (pages30.py).
 # About, Resources and the Learn dropdown moved out of the header; all of their links are in the footer (FOOT_COLS).
 ("guides.html","Guides"),
 ("gilts-hub.html","Gilts"),
 ("calculators/index.html","Calculators"),
 ("trackers/index.html","Trackers"),
 ("home-battery-hub.html","Home battery"),
 ("ev-hub.html","EV"),
 ("kids-corner/pocket-town/#map","Kids Corner")]
# Home insurance article (pages26.py): False = preview (noindex, no menu/sitemap/search/Article schema). Set True to go live.
HI_LIVE = True
# Guides listed on guides.html, in the same groups and order as the old Guides dropdown (13 Dec 2026).
# Descriptions are each guide's existing home-page card text or page-head intro (none invented).
GUIDE_GROUPS = [("Everyday money",[
  ("pay-tax-payslip.html","Pay, tax &amp; your payslip","Tax codes, National Insurance, student loan and pension deductions, minimum wage, and a take-home pay illustration."),
  ("budgeting-emergency-fund.html","Budgeting &amp; emergency funds","Plan from take-home pay, the 50/30/20 rule of thumb, how much to keep for emergencies and common mistakes."),
  ("deals.html","Deals &amp; savings","Supermarket loyalty prices, cinema memberships and subscription prices from the retailers' own pages, each with a checked date."),
  ("bank-accounts.html","Bank accounts","Types of current account, how switching works, how your money is protected, overdraft rules, and an A–Z of banks."),
  ("students.html","Students","Student finance for 2026/27, how repayments work, bank accounts, phones, travel, discounts and help if money gets tight.")]),
 ("Borrowing &amp; protection",[
  ("credit-cards.html","Credit cards","How credit cards work, what protects you, how to check the cost of a balance transfer, and an A–Z of card providers."),
  ("credit-scores-debt-help.html","Credit scores &amp; debt help","What's on your credit file, how to check it free and put mistakes right, and where to find free, confidential help if debts are getting on top of you."),
  ("insurance-basics.html","Insurance basics","Premium, excess and claims explained, the legal minimum for motor cover, contents, travel and life cover, and FSCS protection."),
  ("scams-fraud.html","Scams &amp; fraud","Warning signs, 159, 7726 and Report Fraud, and what protection exists if you are tricked into a bank transfer.")]
  + ([("home-insurance-renewal.html","Home insurance renewal","Our home insurance renewal rose about 20%. We compared quotes, removed cover we didn't need and rang our insurer. The steps and call script we used.")] if HI_LIVE else [])),
 ("Saving &amp; investing",[
  ("savings.html","Savings","Easy access, fixed bonds, cash ISAs, regular savers, FSCS protection and how savings interest is taxed."),
  ("cash-isas.html","Cash ISAs","What a cash ISA is, how much you can put in, how transfers work and how your money is protected."),
  ("investments.html","Investments","Stocks and shares ISAs, SIPPs, index funds and how platform fees work."),
  ("pensions.html","Pensions","The State Pension, workplace pensions, SIPPs and why starting young matters so much."),
  ("annuities.html","Annuities","What an annuity is, a rough income estimate from published market rates, and the main UK providers."),
  ("gilts.html","Gilts","What UK government bonds are and why low-coupon gilts can be tax-efficient.")]),
 ("Home &amp; household",[
  ("mortgages.html","Mortgages","Fixed vs tracker, when to look at remortgaging, and how repayments are worked out."),
  ("energy.html","Energy","The Ofgem price cap, fixed vs variable deals, solar panels and home batteries."),
  ("energy-providers.html","Energy providers","Who supplies household energy, the main kinds of tariff, and how switching works."),
  ("broadband-phones.html","Broadband &amp; phones","Connection types, what speed you need, your rights on price rises and switching, and an A–Z of providers."),
  ("electric-cars.html","Electric cars","Running costs, vehicle tax, company-car tax and the road to 2035.")])]
# Energy supporting articles (pages35.py): True = published 26 Nov 2026 (approved by Subhash). False = back to a preview (noindex, no sitemap/search, draft notice).
ENERGY_LIVE = True
GUIDE_PAGES = {g[0] for _, gs in GUIDE_GROUPS for g in gs}
LOGO = '<svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0f4c45"/><path d="M8 22V11l8 7 8-7v11" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="8" r="2.6" fill="#d9822b"/></svg>'
DISC = ("<strong>Information only – not financial advice.</strong> MoneyBySharma gives general information, not regulated financial advice, "
 "and is not authorised or regulated by the Financial Conduct Authority (FCA). Do your own research or speak to an FCA-authorised adviser before making decisions. "
 "With investments your capital is at risk and you may get back less than you put in. Tax treatment depends on your individual circumstances and may change in future.")
FBICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.5-4.6A8 8 0 1 1 21 12z"/></svg>'
# Feedback page/links: taken down 30 Oct 2026 at Subhash's request ("we will rethink in the future").
# Set True and rebuild to restore everything (page, header bar/button, menu, footer, home CTA, privacy section). Backup: /workspace/backups/feedback/
FEEDBACK_ENABLED = False
FBBAR = '' if not FEEDBACK_ENABLED else f'<a class="fb-bar" href="feedback.html">{FBICON}<span><strong>Feedback</strong> – tell me what to fix or cover</span></a>'
XICON = '<svg class="x-ic" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>'
XLINK = f'<a class="x-follow" href="https://x.com/moneybysharma" target="_blank" rel="noopener">{XICON}<span>Follow on X <span class="x-h">@moneybysharma</span></span></a>'
# Footer columns (13 Dec 2026, preview). Headings are our own. Includes every link moved out of the header:
# About, Resources, and the Learn items (How money works, The power of compounding, Cash vs inflation, Jargon buster, Weekly topics).
FOOT_COLS = [
 ("Start here", [("index.html","Home"),("guides.html","All guides"),("calculators/index.html","Calculators"),("search.html","Search the site"),("kids-corner/pocket-town/#map","Kids Corner")]),
 ("Guides by topic", [("guides.html#everyday-money","Everyday money"),("guides.html#borrowing-protection","Borrowing &amp; protection"),("guides.html#saving-investing","Saving &amp; investing"),("guides.html#home-household","Home &amp; household")]),
 ("Tools &amp; hubs", [("calculators/index.html","All calculators"),("trackers/index.html","Trackers"),("gilts-hub.html","Gilts hub"),("home-battery-hub.html","Home battery hub"),("ev-hub.html","EV hub")]),
 ("Learn &amp; resources", [("how-money-works.html","How money works"),("power-of-compounding.html","The power of compounding"),("cash-vs-inflation.html","Cash vs inflation"),("jargon.html","Jargon buster"),("weekly-topics.html","Weekly topics"),("resources.html","Resources"),("money-matters-cheat-sheet.html","Money Matters cheat sheet")]),
 ("About MoneyBySharma", [("about.html","About"),("disclaimer.html","Disclaimer"),("privacy.html","Privacy (no cookies)"),("mailto:hello@moneybysharma.co.uk","hello@<wbr>moneybysharma.co.uk"),("X","X")]),
]
def _foot_cols(fn):
    out = []
    for i, (h, links) in enumerate(FOOT_COLS):
        lis = []
        for href, t in links:
            if href == "X":
                # Kids Corner keeps the X link it already had in its footer (no new outbound link is added there).
                lis.append(f'<li>{XLINK}</li>')
                continue
            cur = ' aria-current=page' if (href == fn or (href == "kids-corner/pocket-town/#map" and fn.startswith("kids-corner/"))) else ''
            lis.append(f'<li><a href="{href}"{cur}>{t}</a></li>')
        if FEEDBACK_ENABLED and h == "About MoneyBySharma": lis.insert(1, '<li><a href="feedback.html">Feedback</a></li>')
        out.append(f'<nav class="ft-col" aria-labelledby="ft-h{i}"><h2 id="ft-h{i}">{h}</h2><ul>{"".join(lis)}</ul></nav>')
    return "".join(out)
def page(fn, title, desc, body, head="", scripts=()):
    def _current(h):
        if h == fn: return True
        # Guides link stays current on the Guides page and on every guide listed there (as the old Guides menu did)
        if h == "guides.html" and (fn == "guides.html" or fn in GUIDE_PAGES): return True
        # Calculators stays current on every /calculators/ page, not only the index
        if h == "calculators/index.html" and fn.startswith("calculators/"): return True
        # Gilts top-level link stays current on the hub, the main guide and the four gilt articles (not the calculator)
        if h == "gilts-hub.html" and fn in ("gilts-hub.html", "gilts.html", "what-is-a-gilt.html", "gilts-cgt-and-coupon-tax.html", "gilts-vs-fixed-rate-bonds-and-savings.html", "how-to-buy-gilts.html"):
            return True
        # Home battery top-level link stays current on the hub, the energy guide and the four battery articles (not the calculator)
        if h == "home-battery-hub.html" and fn in ("home-battery-hub.html", "energy.html", "home-battery-payback-explained.html", "home-battery-time-of-use-tariffs.html", "home-battery-smart-export-guarantee.html", "home-battery-cost-vat-quotes.html", "home-battery-octopus-powerwall-3.html", "home-battery-export-price-planner.html", "home-battery-export-planner-providers.html"):
            return True
        # EV top-level link stays current on the hub, the electric cars guide and the four EV articles (not the calculator)
        if h == "ev-hub.html" and fn in ("ev-hub.html", "electric-cars.html", "ev-charging-cost-per-mile-explained.html", "ev-home-vs-public-charging-cost.html", "ev-tariffs-off-peak-charging.html", "ev-charging-calculator-limits.html"):
            return True
        # Trackers stays current on the Trackers & Spreadsheets hub and on every interactive tracker page (26 Dec 2026)
        if h == "trackers/index.html" and fn.startswith("trackers/"): return True
        # Kids Corner stays current on every Kids Corner page (the link goes to Pocket Town #map)
        if h == "kids-corner/pocket-town/#map" and fn.startswith("kids-corner/"): return True
        return False
    def _li(h,t): return f'<li><a href="{h}"{" aria-current=page" if _current(h) else ""}>{t}</a></li>'
    nav = f'<li class="fb-mob"><a href="feedback.html"{" aria-current=page" if fn=="feedback.html" else ""}>Send feedback</a></li>' if FEEDBACK_ENABLED else ''
    fbbtn = f'<a class="fb-btn" href="feedback.html"{" aria-current=page" if fn=="feedback.html" else ""}>{FBICON}<span>Feedback</span></a>\n' if FEEDBACK_ENABLED else ''
    fbfoot = '<li><a href="feedback.html">Feedback</a></li>' if FEEDBACK_ENABLED else ''
    for item in NAVG:
        nav += _li(*item)
    sc = "".join(f'<script src="assets/{s}" defer></script>' for s in ("main.js","search.js")+tuple(scripts))
    return f'''<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><meta name="description" content="{html.escape(desc)}"><meta name="theme-color" content="#0f4c45">
<link rel="canonical" href="https://moneybysharma.co.uk/{'' if fn=='index.html' else fn}">
{seo_meta(fn, title, desc)}<link rel="icon" href="assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="assets/style.css">{sc}</head>
<body><a class="skip" href="#main">Skip to content</a>
<header class="site">{FBBAR}<div class="wrap nav"><a class="logo" href="index.html" aria-label="MoneyBySharma home">{LOGO}<span>Money<span class="by">By</span>Sharma</span></a>
<a class="hs-toggle" href="search.html" aria-label="Search the site" aria-controls="hs" aria-expanded="false"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></a>
<button class="menu-btn" aria-expanded="false" aria-controls="nav">Menu</button>
<nav class="main" id="nav" aria-label="Main"><ul>{nav}</ul></nav>
{fbbtn}<form class="hs" id="hs" role="search" action="search.html" method="get"><div class="hs-row"><label class="sr" for="hs-q">Search MoneyBySharma</label><svg width="16" height="16" class="hs-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="hs-q" name="q" type="search" autocomplete="off" spellcheck="false" placeholder="Search the site"><kbd aria-hidden="true">/</kbd><button class="hs-go" type="submit">Search</button></div></form></div></header>
<main id="main">{body}{head}</main>
<footer class="site"><div class="wrap">
<div class="ft-cols">{_foot_cols(fn)}</div>
<div class="disc"><p style="margin:0">{DISC}</p></div>
<p class="ft-small">© 2026 MoneyBySharma · Plain-English UK money information · Figures checked {CHECKED} for tax year 2026/27; Budget 2026 changes checked 28 October 2026.{" Credit cards &amp; BNPL rules checked 12 December 2026." if fn == "credit-cards.html" else ""}</p></div></footer>
</body></html>'''
def ph(crumb, h1, lead): return f'<div class="page-head"><div class="wrap"><div class="crumb"><a href="index.html">Home</a> › {crumb}</div><h1>{h1}</h1>{f"<p>{lead}</p>" if lead else ""}</div></div>'
def W(x): return f'<div class="wrap">{x}</div>'
pages = {}
# ---------- HOME ----------
BUTTONDOWN_USERNAME = "moneybysharma"   # Buttondown newsletter username (the only setting needed for the weekly email sign-up)
BD_ACTION = "https://buttondown.com/api/emails/embed-subscribe/" + BUTTONDOWN_USERNAME
BD_PAGE = "https://buttondown.com/" + BUTTONDOWN_USERNAME
WK_H2 = "Get the Money Matters guide, and a weekly update"
WK_INTRO = "Get the Explained Simply: Money Matters guide (PDF) and a short email each Monday with what changed on this site that week. Information only – no rankings and no advice."
WK_CONSENT = "Yes, please email me the weekly money update and, after I confirm, a link to the guide. I understand Buttondown will first send a confirmation email, and I can unsubscribe at any time."
WK_FORM = f"""<form id="wk-form" class="wk-form" action="{BD_ACTION}" method="post" target="_blank" rel="noopener" novalidate data-page="{BD_PAGE}">
<input type="hidden" name="embed" value="1">
<div class="hp-field" aria-hidden="true"><label for="wk-hp">Leave this field empty</label><input type="text" id="wk-hp" tabindex="-1" autocomplete="off"></div>
<div class="wk-row"><div class="wk-f"><label for="wk-email">Email address</label><input id="wk-email" name="email" type="email" inputmode="email" autocomplete="email" maxlength="200" placeholder="you@example.com" required aria-describedby="wk-email-err"><p class="fb-err" id="wk-email-err" hidden>Please enter a valid email address.</p></div><button class="btn" type="submit" id="wk-send">Subscribe</button></div>
<label class="wk-check"><input type="checkbox" id="wk-consent" required aria-describedby="wk-consent-err"><span>{WK_CONSENT}</span></label><p class="fb-err" id="wk-consent-err" hidden>Please tick the box to say you'd like the email.</p>
</form>
<div id="wk-done" class="note fb-after fb-ok" role="status" tabindex="-1" hidden><p><strong>Almost done – please confirm by email.</strong></p><p>A Buttondown page should have opened in a new tab. Buttondown will email you a confirmation link; you only join the list, and get the guide, once you click it. Check your spam folder if it doesn't arrive.</p><p>No new tab? Your browser may have blocked it – <a href="{BD_PAGE}">subscribe on Buttondown's own page</a> instead.</p></div>
<p class="hint" id="wk-note">Only your email address is collected. It is sent to Buttondown, a third-party newsletter service, which emails you a confirmation link first. After you confirm, you can download the guide. Every email has an unsubscribe link. It is never sold. See our <a href="privacy.html#s-weekly-money-update-email-sign-up">privacy page</a>.</p>"""
now = datetime.date.today().isoformat()
lowc = sorted([g for g in GI["gilts"] if g["maturity"] > (datetime.date.today()+datetime.timedelta(days=365)).isoformat()], key=lambda g: (g["coupon"], g["maturity"]))[0]
pages["index.html"] = page("index.html", "MoneyBySharma – plain-English UK money information", "Clear, neutral UK personal-finance information: savings, ISAs, pensions, mortgages and gilts, with simple calculators.", f'''
<section class="hero"><div class="wrap"><span class="tag" style="background:rgba(255,255,255,.15);color:#fff">UK · Tax year 2026/27</span>
<h1>Money, explained in plain English.</h1>
<p>MoneyBySharma is a UK personal-finance information site. Clear guides to savings, ISAs, pensions, mortgages and gilts – with simple calculators and every figure linked to its official source.</p>
<div class="cta"><a class="btn" href="savings.html">Start with savings</a><a class="btn ghost" href="#calculators">Try the calculators</a></div></div></section>
<!-- Home-page Follow/X invite removed 11 Nov 2026 (see scripts/home-x-invite.removed.html). -->
<!-- home-banner-hook -->
<section class="numbers" aria-labelledby="kn"><div class="wrap"><h2 id="kn">Today's key numbers</h2>
<div class="kn"><b>{BR["rate"]:.2f}%</b><small>Bank of England Bank Rate, since {d(BR["since"])}. <a href="{BR["sourceUrl"]}" rel="noopener">BoE</a> data as at {d(BR["asAt"])}.</small></div>
<div class="kn"><b>£20,000</b><small>ISA allowance 2026/27. <a href="{S["rates"][1]}" rel="noopener">GOV.UK</a></small></div>
<div class="kn"><b>£12,570</b><small>Personal Allowance 2026/27: income you can earn tax-free. Frozen to April 2031; tapers away above £100,000. <a href="https://www.gov.uk/income-tax-rates" rel="noopener">GOV.UK</a>, 14 Oct 2026 · <a href="money-matters-cheat-sheet.html">Cheat sheet</a></small></div>
</div></section>
<div class="wrap"><a class="card feature" href="how-money-works.html"><span class="tag">New · Illustrated guide</span><h2 style="margin:.4rem 0">How money works, in pictures</h2><p>Where money comes from, what the Bank of England does, why prices rise – and what it all means for your savings, mortgage and investments. Ten simple steps.</p><span class="btn">Start the guide →</span></a>
<h2>Guides</h2><div class="grid g3">
<a class="card" href="pay-tax-payslip.html"><span class="tag">Guide</span><h3>Pay, tax &amp; your payslip</h3><p>Tax codes, National Insurance, student loan and pension deductions, minimum wage, and a take-home pay illustration.</p></a>
<a class="card" href="scams-fraud.html"><span class="tag">Guide</span><h3>Scams &amp; fraud</h3><p>Warning signs, 159, 7726 and Report Fraud, and what protection exists if you are tricked into a bank transfer.</p></a>
<a class="card" href="budgeting-emergency-fund.html"><span class="tag">Guide</span><h3>Budgeting &amp; emergency funds</h3><p>Plan from take-home pay, the 50/30/20 rule of thumb, how much to keep for emergencies and common mistakes.</p></a>
<a class="card" href="deals.html"><span class="tag">Guide</span><h3>Deals &amp; savings</h3><p>Supermarket loyalty prices, cinema memberships and subscription prices from the retailers' own pages, each with a checked date.</p></a>
<a class="card" href="insurance-basics.html"><span class="tag">Guide</span><h3>Insurance basics</h3><p>Premium, excess and claims explained, the legal minimum for motor cover, contents, travel and life cover, and FSCS protection.</p></a>
<a class="card" href="savings.html"><span class="tag">Guide</span><h3>Savings</h3><p>Easy access, fixed bonds, cash ISAs, regular savers, FSCS protection and how savings interest is taxed.</p></a>
<a class="card" href="investments.html"><span class="tag">Guide</span><h3>Investments</h3><p>Stocks and shares ISAs, SIPPs, index funds and how platform fees work.</p></a>
<a class="card" href="mortgages.html"><span class="tag">Guide</span><h3>Mortgages</h3><p>Fixed vs tracker, when to look at remortgaging, and how repayments are worked out.</p></a>
<a class="card" href="gilts.html"><span class="tag">Guide</span><h3>Gilts</h3><p>What UK government bonds are and why low-coupon gilts can be tax-efficient.</p></a>
<a class="card" href="pensions.html"><span class="tag">Guide</span><h3>Pensions</h3><p>The State Pension, workplace pensions, SIPPs and why starting young matters so much.</p></a>
<a class="card" href="energy.html"><span class="tag">Guide</span><h3>Energy</h3><p>The Ofgem price cap, fixed vs variable deals, solar panels and home batteries.</p></a>
<a class="card" href="electric-cars.html"><span class="tag">Guide</span><h3>Electric cars</h3><p>Running costs, vehicle tax, company-car tax and the road to 2035.</p></a>
<a class="card" href="jargon.html"><span class="tag">Reference</span><h3>Jargon buster</h3><p>A searchable A–Z of plain-English money terms.</p></a>
<a class="card" href="resources.html"><span class="tag">Resources</span><h3>Downloads &amp; tools</h3><p>The Money Matters cheat sheet: 2026/27 figures at a glance, with a printable PDF.</p></a></div>
<h2 id="calculators">Calculators</h2><div class="grid g3">
<a class="card" href="gilts.html#calc"><h3>Gilt vs savings after tax</h3><p>Gross redemption yield, net yield for your tax band and the equivalent savings rate.</p></a>
<a class="card" href="mortgages.html#calc"><h3>Mortgage repayments</h3><p>Repayment or interest-only, optional overpayments and a balance chart.</p></a>
<a class="card" href="investments.html#calc"><h3>Platform fee impact</h3><p>Compare a percentage fee with a flat fee over the years.</p></a>
<a class="card" href="pensions.html#calc"><h3>Start age vs pot at 67</h3><p>See how the age you start saving changes your pension pot, after fees and inflation.</p></a>
<a class="card" href="energy.html#calc"><h3>Home battery payback</h3><p>Charge cheap overnight, use at peak: annual saving and payback.</p></a>
<a class="card" href="electric-cars.html#calc"><h3>EV charging cost</h3><p>Home vs public charging cost per mile and per year.</p></a></div>
<h2 id="weekly">{WK_H2}</h2><div class="card wk" id="wk-card"><p>{WK_INTRO}</p>
{WK_FORM}</div>
</div>
</div>
''' + ('' if not FEEDBACK_ENABLED else '''<section class="fb-cta" aria-labelledby="fb-cta-h"><div class="wrap"><div><h2 id="fb-cta-h">Help shape MoneyBySharma</h2><p>Tell me what you don't like, what you'd like covered, or how this site could be better.</p></div><a class="btn" href="feedback.html">Give feedback</a></div></section>'''), scripts=("weekly.js","daily-features.js",))
# ---------- SAVINGS ----------
SR = json.load(open("data/savings-rates.json"))
_SRT = {"easy-access":"Easy access","notice":"Notice","fixed":"Fixed bond","cash-isa":"Cash ISA","regular-saver":"Regular saver"}
def _srterm(r):
    if r.get("termLabel"): return r["termLabel"]
    m = r["termMonths"]
    return "None" if m is None else (f"{m//12} year" + ("" if m == 12 else "s") if m % 12 == 0 else f"{m} months")
def _srday(s): return datetime.date.fromisoformat(s).strftime("%-d %b %Y") if s else "–"
def _srrow(r):
    e = html.escape; mn = "Not stated" if r["minDeposit"] is None else f"£{r['minDeposit']:,.0f}"
    src = f'<a href="{e(r["sourceUrl"])}" target="_blank" rel="noopener">Provider page<span class="sr"> for {e(r["provider"])} (opens in a new tab)</span></a>' if r["sourceUrl"] else "–"
    cells = [("Provider", f"<strong>{e(r['provider'])}</strong>", "r-prov"), ("Product", e(r["product"]), ""), ("Type", _SRT[r["type"]], ""), ("AER", f"<b>{r['aer']:.2f}%</b>", ""),
             ("Term", e(_srterm(r)), ""), ("Min deposit", mn, ""), ("Key conditions", e(r.get("conditions", "")), "r-cond"), ("FSCS", "Yes" if r["fscs"] else "No", ""), ("Source", src + f'<span class="r-chk">Checked {_srday(r["checked"])}</span>', "r-src")]
    return "<tr>" + "".join(f'<td data-label="{l}"' + (f' class="{c}"' if c else "") + f">{h}</td>" for l, h, c in cells) + "</tr>"
SR_ROWS = "".join(_srrow(r) for r in sorted(SR["rates"], key=lambda r: -r["aer"]))
SR_LIVE = SR.get("status") == "live"
SR_BANNER = '<div class="banner" id="rates-banner" role="status" hidden></div>' if SR_LIVE else '<div class="banner" id="rates-banner" role="status">Example data – live rates coming soon</div>'
_srds = sorted({r.get("checked") for r in SR.get("rates", []) if r.get("checked")})
SR_DATE = ((f" (all checked {_srday(_srds[0])})" if len(_srds) == 1 else f" (checked between {_srday(_srds[0])} and {_srday(_srds[-1])})") if _srds else f" (all checked {_srday(SR['lastUpdated'])})") if SR_LIVE and SR.get("lastUpdated") else ""
pages["savings.html"] = page("savings.html", "Savings guide and rate table – MoneyBySharma", "UK savings explained: easy access, fixed bonds, cash ISAs, regular savers, FSCS £120,000 protection, the Personal Savings Allowance and starting rate.",
 ph("Savings","Savings, explained","How the main UK savings accounts work, how your money is protected, and how savings interest is taxed in 2026/27."), W(f'''
<h2 id="table">Savings rates comparison</h2>
{SR_BANNER}
<p>This table shows facts only: the named bank or building society, the product, its AER and key conditions, each read on the provider's own website on the date shown{SR_DATE}. It is sorted by AER (highest first) by default; use “Sort by” (or, on wide screens, a column heading) to re-sort. The sort order is not a ranking or a recommendation, and the right account depends on your circumstances. Rates change often and products can be withdrawn at any time, so always check the provider's own page, including its summary box, before you open an account. We are not paid by any provider and there are no affiliate links.</p>
<div class="filters"><div><label for="f-type">Account type</label><select id="f-type"><option value="">All types</option><option value="easy-access">Easy access</option><option value="notice">Notice</option><option value="fixed">Fixed bond</option><option value="cash-isa">Cash ISA</option><option value="regular-saver">Regular saver</option></select></div>
<div><label for="f-min">I can deposit up to (£)</label><input id="f-min" type="number" min="0" inputmode="numeric" placeholder="Any"></div>
<div><label for="f-sort">Sort by</label><select id="f-sort"><option value="aer:-1">AER, high to low</option><option value="aer:1">AER, low to high</option><option value="provider:1">Provider, A to Z</option><option value="minDeposit:1">Min deposit, low to high</option><option value="termMonths:1">Term, short to long</option></select></div>
<div class="check"><input id="f-fscs" type="checkbox"><label for="f-fscs">FSCS-protected only</label></div></div>
<div class="table-scroll rt-table" id="rates"><table><caption class="sr">Savings accounts</caption><thead><tr>
<th data-k="provider" scope="col"><button>Provider</button></th><th data-k="product" scope="col"><button>Product</button></th><th data-k="type" scope="col"><button>Type</button></th><th data-k="aer" scope="col"><button>AER ▾</button></th><th data-k="termMonths" scope="col"><button>Term</button></th><th data-k="minDeposit" scope="col"><button>Min deposit</button></th><th scope="col">Key conditions</th><th data-k="fscs" scope="col"><button>FSCS</button></th><th scope="col">Source</th></tr></thead><tbody>{SR_ROWS}</tbody></table></div>
<p class="hint" id="rates-count" aria-live="polite"></p>
<div class="cols"><div>
<h2 id="types">The main types of savings account</h2>
<h3>Easy access</h3><p>You can pay in and take money out when you like. The rate is usually variable, so it can go up or down at any time – often following changes to the Bank of England Bank Rate (currently {BR["rate"]:.2f}%). Some accounts limit the number of withdrawals.</p>
<h3>Notice accounts</h3><p>You must give notice (for example 30, 60 or 95 days) before withdrawing. Rates are usually variable.</p>
<h3>Fixed-rate bonds</h3><p>You lock money away for a set term (often 1–5 years) at a fixed rate. You usually cannot add money after opening, and early access is often not allowed or carries a penalty. Interest may be paid monthly, yearly or at maturity – which can affect which tax year it falls in.</p>
<h3>Cash ISAs</h3><p>Interest in an ISA is free of UK Income Tax and doesn't use your Personal Savings Allowance. For 2026/27 the overall ISA allowance is <strong>£20,000</strong>, which you can put entirely into a cash ISA. Cash ISAs come in easy access, notice and fixed versions. Check whether yours is "flexible" (lets you withdraw and replace money in the same tax year).</p>
<div class="flag"><strong>Cash ISA cut cancelled (Budget, 28 October 2026):</strong> the planned cut to the cash ISA limit for under-65s from 6 April 2027 has been scrapped. The government says the cash ISA limit will stay at <strong>£20,000 for all savers aged 18 or over</strong> from April 2027, and transfers from stocks and shares ISAs into cash ISAs remain allowed. The earlier regulations (SI 2026/1018) are due to be reversed by new regulations to be laid before Parliament in November 2026, so the reversal isn't law yet. Nothing changes for the 2026/27 tax year.</div>
<h3>Regular savers</h3><p>You pay in a fixed monthly amount (often £25–£500) for usually 12 months. Headline rates can look high, but because money goes in gradually, the interest you actually earn is roughly half what the AER suggests on the full year-end balance. Many require a current account with the same provider.</p>
{GROW}
<h2 id="fscs">FSCS protection: £120,000</h2><p>Since <strong>1 December 2025</strong>, the Financial Services Compensation Scheme protects eligible deposits up to <strong>£120,000 per person, per authorised firm</strong> (it was £85,000 from 2017 to 30 November 2025). Key points:</p>
<ul><li>Brands that share one banking licence count as one firm, so the limit covers your total across them.</li><li>Joint accounts: each holder is protected up to £120,000.</li><li>Temporary high balances (for example from a house sale or inheritance) can be protected up to £1.4 million for up to six months.</li><li>Cash ISAs with UK-authorised banks and building societies are covered.</li></ul>
<p>You can check a firm on the <a href="https://www.fscs.org.uk/check/check-your-money-is-protected/" rel="noopener">FSCS protection checker</a>.</p><div class="note"><strong>Choosing a current account?</strong> See <a href="bank-accounts.html">Bank accounts</a>: account types, switching with CASS, overdraft rules, an A–Z of banks and switching bonuses.</div>
<h2 id="tax">How savings interest is taxed (2026/27)</h2>
<table><caption class="sr">Savings tax allowances</caption><thead><tr><th scope="col">Allowance</th><th scope="col">2026/27</th></tr></thead><tbody>
<tr><td>Personal Allowance</td><td>£12,570 (reduced by £1 for every £2 of income over £100,000)</td></tr>
<tr><td>Starting rate for savings</td><td>0% on up to £5,000 of savings income – reduced by £1 for every £1 of other income above your Personal Allowance</td></tr>
<tr><td>Personal Savings Allowance – basic-rate taxpayer</td><td>£1,000</td></tr>
<tr><td>Personal Savings Allowance – higher-rate taxpayer</td><td>£500</td></tr>
<tr><td>Personal Savings Allowance – additional-rate taxpayer</td><td>£0</td></tr>
<tr><td>Savings tax rates above allowances</td><td>20% basic, 40% higher, 45% additional</td></tr></tbody></table>
<p><strong>Example:</strong> if your only income is a salary of £15,000, your other income is £2,430 above the Personal Allowance, so your starting rate band is £5,000 − £2,430 = £2,570. You could then earn £2,570 of interest at 0% plus £1,000 under the Personal Savings Allowance before paying tax.</p>
<div class="flag"><strong>Changing from 6 April 2027 (subject to Finance Bill):</strong> Budget 2026 announced savings income tax rates for 2027/28 of <strong>24% / 44% / 49%</strong> (basic / higher / additional). That's 2 percentage points above the 22% / 42% / 47% set by Finance Act 2026. It's being legislated in Finance Bill 2026-27, so it isn't law yet. The Personal Savings Allowance (£1,000 / £500 / £0) and the £5,000 starting rate for savings stay the same for 2027/28. Scottish taxpayers: savings income uses UK (not Scottish) rates and bands.</div>
{src("rates","savtax","sav27","fscs","isa","cashisa","isasi","boe")}
{src26("b26o","b26a","b26b","b26mse","b26w")}
</div><aside><div class="card toc"><h3>On this page</h3><a href="#table">Rates table</a><a href="#types">Account types</a><a href="#grow">How interest grows</a><a href="#fscs">FSCS £120,000</a><a href="#tax">Savings tax</a><p class="hint" style="margin-top:.8rem">Compare gilts with savings on the <a href="gilts.html#calc">gilt calculator</a>.</p></div></aside></div>'''), scripts=("savings-table.js","calc-ui6.js"))
# ---------- INVESTMENTS ----------
pages["investments.html"] = page("investments.html", "Investments: ISAs, SIPPs, index funds and fees – MoneyBySharma", "Stocks and shares ISAs, Lifetime ISAs, SIPP tax relief and access age, investment risk, spreading and FSCS protection, index funds and platform fees explained, with a fee-impact calculator.",
 ph("Investments","Investing basics","ISAs, pensions, index funds and fees – the rules for 2026/27 in plain English. Investments can fall as well as rise; your capital is at risk."), W(f'''
<div class="cols"><div>
<h2 id="isa">ISAs</h2><p>An Individual Savings Account shelters savings and investments from UK Income Tax and Capital Gains Tax. You must be a UK resident aged 18 or over (16 or over for a cash ISA under current rules).</p>
<ul><li><strong>Allowance:</strong> £20,000 in 2026/27, which can be split across cash, stocks and shares, Innovative Finance and Lifetime ISAs. Unused allowance does not roll over. The government has said the £20,000 limit stays until April 2031.</li>
<li><strong>Stocks and shares ISA:</strong> holds funds, shares, investment trusts, bonds and gilts. Values go up and down.</li>
<li><strong>Lifetime ISA (LISA):</strong> open aged 18–39 and pay in up to £4,000 a year (counts towards the £20,000) until age 50. The government adds a 25% bonus (up to £1,000 a year). You can withdraw without the 25% charge to buy a first home costing £450,000 or less (bought at least 12 months after your first payment, using a conveyancer or solicitor) or from age 60; other withdrawals face a 25% charge, which means you can get back less than you paid in. <strong>From 29 October 2026</strong>, if you withdraw to buy a first home costing more than £450,000, the charge is <strong>20%</strong> instead of 25% (Budget 2026). Other unauthorised withdrawals still face 25%.</li>
<li><strong>Junior ISA:</strong> £9,000 a year for under-18s.</li>
<li>Since 6 April 2024 you can pay into more than one ISA of the same type in a tax year, as long as you stay within the overall limit.</li></ul>
<div class="flag"><strong>Budget 2026 (28 October 2026):</strong><ul style="margin:.4rem 0 0">
<li><strong>Cash ISA cut scrapped.</strong> The planned cut to the cash ISA limit for under-65s from 6 April 2027 has been scrapped. The government says the cash ISA limit will stay at £20,000 for all savers aged 18 or over from April 2027, and transfers from stocks and shares ISAs into cash ISAs remain allowed. The earlier regulations (SI 2026/1018) are due to be reversed by new regulations to be laid before Parliament in November 2026, so the reversal isn't law yet. Nothing changes for the 2026/27 tax year. The planned charge on interest from cash held inside stocks and shares ISAs is scrapped too.</li>
<li><strong>New incentive being designed.</strong> The government will work with industry on a new incentive for people investing in a stocks and shares ISA for the first time. No details are set yet.</li>
<li><strong>First Time Buyer ISA, planned for April 2029.</strong> It will replace the Lifetime ISA for new savers: up to £4,000 a year, with a 25% government bonus on the final balance, towards a first home costing up to £450,000. Existing Lifetime ISA holders can carry on under the current rules. It still needs legislation, so it's a plan, not law yet.</li></ul></div>
<h2 id="sipp">SIPPs and pension tax relief</h2><p>See also our <a href="pensions.html">Pensions guide</a> for the State Pension, workplace pensions and a start-age calculator. A Self-Invested Personal Pension is a personal pension where you choose the investments.</p>
<ul><li><strong>Tax relief:</strong> personal contributions get relief at your marginal rate. With "relief at source", you pay £80 and the provider claims £20 basic-rate relief from HMRC, so £100 goes in. Higher- and additional-rate taxpayers claim the extra through Self Assessment.</li>
<li><strong>Limits:</strong> relief applies to contributions up to 100% of your UK relevant earnings, or £3,600 gross if you have little or no earnings. The annual allowance (all contributions, including employer) is <strong>£60,000</strong>, tapered for very high incomes. Once you've flexibly accessed a pension, the Money Purchase Annual Allowance of £10,000 applies.</li>
<li><strong>Access age:</strong> the normal minimum pension age is <strong>55</strong>, rising to <strong>57 on 6 April 2028</strong> (some people have a protected pension age).</li>
<li><strong>Tax-free cash:</strong> usually up to 25% of your pension, capped by the Lump Sum Allowance of £268,275. The rest is taxed as income when you take it.</li></ul>
<p class="hint">The November 2025 Budget announced that salary-sacrifice pension contributions above £2,000 a year will attract National Insurance from April 2029. This affects workplace schemes, not the income-tax relief described above.</p>
{G10}
<h2 id="index">Index funds</h2><p>An index (tracker) fund aims to match a market index, such as the FTSE All-Share or a global index, rather than trying to beat it. They usually have lower ongoing charges than actively managed funds. The value still rises and falls with the market, and the fund's return will be slightly below the index after charges. Things to compare: the ongoing charges figure (OCF), how closely it tracks its index ("tracking difference"), whether income is paid out or reinvested ("inc" or "acc" units), and whether it's a fund (OEIC/unit trust) or an exchange-traded fund (ETF).</p>
<h2 id="fees">Platform fees explained</h2><p>Your total cost is usually the <strong>platform fee</strong> (for holding your account) + the <strong>fund's ongoing charge</strong> + any <strong>dealing charges</strong>. Platforms usually charge either:</p>
<ul><li><strong>a percentage</strong> of your pot each year (often tiered, sometimes capped), which suits smaller pots, or</li><li><strong>a flat fee</strong> in pounds, which costs relatively less as your pot grows.</li></ul>
<p>We don't list specific platform prices here until we've verified and sourced them. Check each platform's current charges page.</p>
<section class="calc" id="calc" aria-labelledby="fee-h"><h3 id="fee-h" style="margin-top:0">Fee-impact calculator: percentage fee vs flat fee</h3>
<form id="fee-form" class="fields">
<div><label for="fee-start">Starting pot (£)</label><input id="fee-start" type="number" min="0" step="100" value="10000"></div>
<div><label for="fee-years">Years</label><input id="fee-years" type="number" min="1" max="60" value="10"></div>
<div><label for="fee-growth">Assumed growth before fees (% a year)</label><input id="fee-growth" type="number" step="0.1" value="5"></div>
<div><label for="fee-pct">Percentage platform fee (% a year)</label><input id="fee-pct" type="number" step="0.01" min="0" value="0.45"></div>
<div><label for="fee-flat">Flat platform fee (£ a year)</label><input id="fee-flat" type="number" step="1" min="0" value="120"></div></form>
<div class="results" aria-live="polite"><div class="res"><span>With % fee</span><b id="fee-r-pct">–</b></div><div class="res"><span>With flat fee</span><b id="fee-r-flat">–</b></div><div class="res"><span>No platform fee</span><b id="fee-r-none">–</b></div></div>
<p id="fee-r-text"></p>
<p class="hint"><strong>Assumptions:</strong> a single lump sum, no further contributions or withdrawals; growth compounds once a year at a steady rate (real returns vary and can be negative); the percentage fee is taken on the year-end value; the flat fee is taken at each year end; fund charges, dealing costs, inflation and tax are ignored. Figures are illustrations, not forecasts.</p></section>
{src("rates","isa","cashisa","tfs","lisa","lisa2","pentax","aa","nmpa")}
{src26("b26o","b26b","b26w","b26mse")}
</div><aside><div class="card toc"><h3>On this page</h3><a href="#isa">ISAs</a><a href="#sipp">SIPPs</a><a href="#risk">Risk &amp; protection</a><a href="#index">Index funds</a><a href="#fees">Platform fees</a><a href="#calc">Fee calculator</a></div></aside></div>'''), scripts=("calc.js","calc-ui.js"))
# ---------- MORTGAGES ----------
pages["mortgages.html"] = page("mortgages.html", "Mortgages: fixed vs tracker and repayment calculator – MoneyBySharma", "Fixed vs tracker mortgages, remortgage timing and a repayment / interest-only calculator with overpayments and an amortisation chart.",
 ph("Mortgages","Mortgages, explained","How fixed and tracker deals work, when to start thinking about remortgaging, and what your monthly payment might be."), W(f'''
<div class="cols"><div>
<h2 id="types">Fixed vs tracker</h2>
<div class="grid g2"><div class="card"><h3>Fixed rate</h3><p>Your interest rate stays the same for a set period (commonly 2, 3, 5 or 10 years), so payments are predictable. Leaving early usually means an early repayment charge (ERC). If rates fall, you don't benefit until the deal ends.</p></div>
<div class="card"><h3>Tracker</h3><p>Your rate moves with the Bank of England Bank Rate (currently {BR["rate"]:.2f}%) plus a set margin. Payments rise and fall with Bank Rate. Some trackers have no ERCs; some have a "collar" (a minimum rate).</p></div></div>
<p>When a deal ends you usually move to the lender's <strong>standard variable rate (SVR)</strong>, which is often higher.</p>
<h2 id="remortgage">Remortgage timing</h2><ul><li>Many lenders let you secure a new deal about <strong>3–6 months</strong> before your current one ends – check your lender's policy.</li><li>Look up any ERC and its end date in your mortgage offer.</li><li>Your loan-to-value (LTV) matters: a lower LTV often unlocks lower rates.</li><li>Factor in arrangement, valuation and legal fees – a lower rate with a large fee isn't always cheaper over the deal.</li><li>Product transfers (staying with your lender) may need less paperwork; switching lenders means a fresh affordability check.</li></ul>
<p>Free, impartial guidance is available from <a href="{S["mas"][1]}" rel="noopener">MoneyHelper</a>. Mortgage advice is regulated; MoneyBySharma doesn't give it.</p>
<section class="calc" id="calc" aria-labelledby="m-h"><h3 id="m-h" style="margin-top:0">Mortgage repayment calculator</h3>
<form id="mort-form" class="fields">
<div><label for="mort-amt">Loan amount (£)</label><input id="mort-amt" type="number" min="1000" step="1000" value="200000"></div>
<div><label for="mort-rate">Interest rate (% a year)</label><input id="mort-rate" type="number" min="0" step="0.01" value="5"></div>
<div><label for="mort-years">Term (years)</label><input id="mort-years" type="number" min="1" max="40" value="25"></div>
<div><label for="mort-type">Type</label><select id="mort-type"><option value="repayment">Repayment</option><option value="interest">Interest-only</option></select></div>
<div><label for="mort-over">Monthly overpayment (£, optional)</label><input id="mort-over" type="number" min="0" step="10" value="0"></div></form>
<div class="results" aria-live="polite"><div class="res"><span>Monthly payment</span><b id="mort-r-monthly">–</b></div><div class="res"><span>Total interest</span><b id="mort-r-int">–</b></div><div class="res"><span id="mort-r-term-label">Time to clear</span><b id="mort-r-term">–</b></div></div>
<h4>Outstanding balance by year</h4><div class="chart-box"><canvas id="mort-chart" style="width:100%;height:100%" role="img" aria-describedby="mort-chart-desc"></canvas></div><p class="sr" id="mort-chart-desc"></p>
<p class="hint"><strong>Assumptions:</strong> the rate stays the same for the whole term (in reality deals end and rates change); interest is calculated monthly at one-twelfth of the annual rate; overpayments are added on top of the monthly payment and reduce the term, not the payment; fees, ERCs and overpayment limits (often 10% a year) are ignored. For interest-only, the loan must be repaid in full at the end of the term.</p></section>
{src("boe","mas")}
</div><aside><div class="card toc"><h3>On this page</h3><a href="#types">Fixed vs tracker</a><a href="#remortgage">Remortgage timing</a><a href="#calc">Repayment calculator</a></div></aside></div>'''), scripts=("calc.js","calc-ui.js"))
# ---------- GILTS ----------
pages["gilts.html"] = page("gilts.html", "Gilts explained and gilt vs savings calculator – MoneyBySharma", "What UK gilts are, why low-coupon gilts can be tax-efficient, and a calculator comparing gilt yields with savings after tax.",
 ph("Gilts","Gilts, explained","UK government bonds, how they're taxed, and how a gilt held to maturity compares with a savings account after tax."), W(f'''
<div class="cols"><div>
<h2 id="what">What is a gilt?</h2><p>A gilt is a bond issued by the UK government through the Debt Management Office (DMO). A conventional gilt pays a fixed <strong>coupon</strong> (interest) twice a year on each £100 of nominal value and repays <strong>£100</strong> at its maturity date. Gilts trade on the market, so their price moves – mainly with interest rates. If you sell before maturity you could get back less than you paid; if you hold to maturity you receive £100 per £100 nominal.</p>
<h2 id="tax">Why low-coupon gilts can be tax-efficient</h2><ul><li><strong>Capital gains on gilts are exempt from Capital Gains Tax</strong> for individuals.</li><li><strong>The coupon is taxable</strong> as savings income (it can use your Personal Savings Allowance and starting rate).</li></ul>
<p>A low-coupon gilt trading below £100 delivers most of its return as a tax-free gain at maturity rather than as taxable interest. For a higher- or additional-rate taxpayer, that can mean a better after-tax return than a savings account paying a similar headline rate. The calculator below shows the effect. Inside an ISA or SIPP, the tax difference doesn't apply.</p>
<div class="flag"><strong>From 6 April 2027 (subject to Finance Bill):</strong> Budget 2026 announced savings income tax rates of <strong>24% / 44% / 49%</strong> for 2027/28, up from 20% / 40% / 45% in 2026/27. Gilt coupons are savings income, so they'd be taxed at the new rates; gains on gilts stay free of Capital Gains Tax. These rates aren't law until Finance Bill 2026-27 passes.</div>
<p>Example of a real low-coupon gilt in issue: <strong>{html.escape(lowc["name"])}</strong> – {lowc["coupon"]}% coupon, maturing {d(lowc["maturity"])} (DMO data, close of business {d(GI["closeOfBusiness"])}). This is shown to illustrate the idea, not as a recommendation to buy.</p>
<p><strong>More on gilts:</strong> <a href="what-is-a-gilt.html">What is a gilt? How low-coupon gilts work</a> · <a href="gilts-cgt-and-coupon-tax.html">Why the gain is free of CGT but the coupon is taxed</a> · <a href="gilts-vs-fixed-rate-bonds-and-savings.html">Gilts vs fixed-rate bonds and easy-access savings</a> · <a href="how-to-buy-gilts.html">How to buy gilts through an ISA, a SIPP or a general account</a>.</p>
<section class="calc" id="calc" aria-labelledby="g-h"><h3 id="g-h" style="margin-top:0">Gilt vs savings after tax</h3>
<form id="gilt-form" class="fields">
<div style="grid-column:1/-1"><label for="gilt-pick">Pick a gilt in issue (optional)</label><select id="gilt-pick"><option value="">– Enter details manually –</option></select><p class="hint" id="gilt-src"></p></div>
<div><label for="gilt-price">Clean price per £100 nominal (£) <span class="hint">from your broker or the DMO</span></label><input id="gilt-price" type="number" step="0.01" min="1" value="95"></div>
<div><label for="gilt-coupon">Coupon (% a year)</label><input id="gilt-coupon" type="number" step="0.001" min="0" value="{lowc["coupon"]}"></div>
<div><label for="gilt-mat">Maturity date</label><input id="gilt-mat" type="date" value="{lowc["maturity"]}"></div>
<div><label for="gilt-band">Your tax rate on savings income</label><select id="gilt-band">
<option value="0">0% – within allowances / non-taxpayer</option><option value="20">20% – basic rate (2026/27)</option><option value="40" selected>40% – higher rate (2026/27)</option><option value="45">45% – additional rate (2026/27)</option>
<option value="24">24% – basic rate (from 6 Apr 2027, not law yet)</option><option value="44">44% – higher rate (from 6 Apr 2027, not law yet)</option><option value="49">49% – additional rate (from 6 Apr 2027, not law yet)</option></select></div></form>
<div class="results" aria-live="polite"><div class="res"><span>Gross redemption yield</span><b id="gilt-r-gry">–</b></div><div class="res"><span>Net yield after tax</span><b id="gilt-r-net">–</b></div><div class="res"><span>Equivalent gross savings rate (AER)</span><b id="gilt-r-eq">–</b></div></div>
<p id="gilt-r-text"></p>
<p class="hint"><strong>How it works:</strong> bought today and held to maturity. You pay the clean price plus accrued interest (dirty price). The gross redemption yield (GRY) uses semi-annual compounding (the market convention). The net yield taxes each coupon at your chosen rate, leaves the gain to £100 untaxed (CGT-exempt), and is shown as an annual effective rate. The equivalent savings rate is the AER a savings account would need to pay to match it after tax: net ÷ (1 − tax rate). Simplifications: coupon dates are counted back from maturity, ex-dividend periods and dealing costs are ignored, and the Accrued Income Scheme (which can apply if your gilts' total nominal value is over £5,000) isn't modelled. The 2027/28 options use the savings rates announced at Budget 2026 (24% / 44% / 49%), which still have to pass in Finance Bill 2026-27. If you pay 0% on all coupons, the "equivalent" is simply the gross figure.</p></section>
<div class="note">Prices aren't fetched automatically: the DMO's free published reference data gives each gilt's name, coupon and maturity (refreshed when the site is rebuilt), but not live dealing prices. Enter the current price from your broker.</div>
{src("giltcgt","savtax","rates","sav27","dmo","aischeme")}
{src26("b26o","b26a")}
</div><aside><div class="card toc"><h3>On this page</h3><a href="#what">What is a gilt?</a><a href="#tax">Tax efficiency</a><a href="#calc">Calculator</a></div></aside></div>'''), scripts=("calc.js","calc-ui.js"))
# ---------- JARGON ----------
G = [("AER","Annual Equivalent Rate – the interest you'd earn over a year if interest were compounded, so you can compare accounts that pay interest at different intervals."),
("Accrued interest","Interest built up on a bond since its last coupon date. The buyer pays it to the seller on top of the clean price."),
("Active fund","A fund whose manager picks investments aiming to beat a benchmark. Usually charges more than an index fund."),
("Additional-rate taxpayer","Someone with taxable income over £125,140 (2026/27, rest of UK)."),
("Amortisation","Paying off a loan gradually through regular payments that cover interest and part of the capital."),
("Annual allowance","The most that can be paid into your pensions each tax year with tax relief – £60,000 for most people in 2026/27."),
("Annuity","A product that turns a pension pot into a guaranteed income, usually for life."),
("Arrangement fee","A fee some lenders charge to set up a mortgage deal."),
("Bank Rate","The Bank of England's main interest rate, set by its Monetary Policy Committee. It influences savings and mortgage rates."),
("Basic-rate taxpayer","Someone whose taxable income falls in the basic-rate band (£12,571 to £50,270 in 2026/27 for most people, rest of UK)."),
("Bond","A loan to a government or company that pays interest and returns your money at a set date."),
("Capital Gains Tax (CGT)","Tax on the profit when you sell certain assets for more than you paid. The annual exempt amount is £3,000 in 2026/27. Gilts are exempt."),
("Cash ISA","An ISA holding cash savings. Interest is tax-free. You can put your whole £20,000 ISA allowance into cash; Budget 2026 scrapped a planned cut to this from April 2027."),
("Clean price","A bond's quoted price, excluding accrued interest."),
("Collar","A minimum rate below which a tracker mortgage won't fall."),
("Compound interest","Interest earned on previous interest as well as on your original money."),
("Coupon","The fixed interest a bond pays, as a percentage of its nominal (face) value."),
("Defined benefit pension","A pension paying an income based on salary and years of service (a 'final salary' or 'career average' scheme)."),
("Defined contribution pension","A pension where the pot depends on contributions and investment growth. SIPPs and most workplace pensions are this type."),
("Dirty price","A bond's price including accrued interest – what you actually pay."),
("Dividend","A payment a company makes to its shareholders out of profits."),
("Dividend Allowance","Dividend income you can receive tax-free each year – £500 in 2026/27."),
("Drawdown","Taking income directly from your invested pension pot while the rest stays invested."),
("Early repayment charge (ERC)","A fee for paying off or leaving a mortgage deal early."),
("Easy access account","A savings account that lets you withdraw money whenever you like."),
("ETF","Exchange-traded fund – a fund that trades on a stock exchange like a share."),
("Equity","Your share of a property's value that you own outright; also another word for shares."),
("FCA","Financial Conduct Authority – the UK regulator for financial firms and advice."),
("Fixed-rate bond","A savings account paying a fixed rate for a set term, usually with no access until it ends."),
("Fixed-rate mortgage","A mortgage whose interest rate stays the same for a set period."),
("Flexible ISA","An ISA that lets you withdraw money and pay it back in the same tax year without using more allowance."),
("FSCS","Financial Services Compensation Scheme – protects eligible deposits up to £120,000 per person, per authorised firm (from 1 December 2025). For investments, if a regulated firm fails it may pay up to £85,000 per person, per firm."),
("Gilt","A bond issued by the UK government."),
("Gross","Before tax or charges are taken off."),
("Gross redemption yield (GRY)","The annual return on a bond held to maturity, including coupons and any gain or loss to its £100 redemption value, before tax."),
("Higher-rate taxpayer","Someone with taxable income between £50,271 and £125,140 (2026/27, rest of UK)."),
("Index","A measure of a market's performance, such as the FTSE 100."),
("Index fund","A fund that aims to track an index rather than beat it. Also called a tracker fund."),
("Inflation","The rate at which prices rise over time, usually measured by CPI in the UK."),
("Interest-only mortgage","You pay only the interest each month, so the full loan must be repaid at the end."),
("ISA","Individual Savings Account – a tax-free wrapper for savings or investments. Allowance £20,000 in 2026/27."),
("Junior ISA","A tax-free account for under-18s; £9,000 a year in 2026/27."),
("Lifetime ISA (LISA)","An ISA for 18–39s to open, with a 25% government bonus on up to £4,000 a year, for a first home or retirement from 60. From 29 October 2026 the withdrawal charge is 20% (not 25%) if you buy a first home costing over £450,000. It's due to be replaced for new savers by the First Time Buyer ISA from April 2029."),
("First Time Buyer ISA","A new ISA announced at Budget 2026, planned for April 2029 to replace the Lifetime ISA for new savers: up to £4,000 a year with a 25% government bonus on the final balance, for a first home costing up to £450,000. Not law yet."),
("Pension Tax Allowance","Announced for 6 April 2027 to 5 April 2030: people over State Pension age with total income up to £13,037 pay no income tax, tapering away up to £13,319. Being legislated in Finance Bill 2026-27, so not law yet."),
("Household Energy Payment","A one-off £100 payment announced at Budget 2026 for households in England living in their main home in council tax bands A to D, paid by councils from 4 January 2027."),
("Loan-to-value (LTV)","The size of a mortgage as a percentage of the property's value."),
("Lump Sum Allowance","The cap on tax-free cash you can take from pensions – £268,275 for most people."),
("Maturity","The date a bond or fixed account ends and your money is repaid."),
("Money Purchase Annual Allowance","A reduced pension annual allowance (£10,000) after you've flexibly accessed a defined contribution pension."),
("Net","After tax or charges have been taken off."),
("Nominal value","A bond's face value – usually £100 for gilts – which is repaid at maturity."),
("Normal minimum pension age","The earliest age most people can take pension benefits: 55, rising to 57 on 6 April 2028."),
("Notice account","A savings account where you must give notice before withdrawing."),
("OCF","Ongoing charges figure – a fund's yearly running costs as a percentage."),
("Overpayment","Paying more than your required mortgage payment to clear the loan sooner."),
("Personal Allowance","Income you can receive tax-free each year – £12,570 in 2026/27, reduced above £100,000 of income."),
("Personal Savings Allowance (PSA)","Savings interest you can earn tax-free: £1,000 basic rate, £500 higher rate, £0 additional rate (2026/27)."),
("Platform","A website or app for buying and holding investments, such as funds and shares, in ISAs, SIPPs and general accounts."),
("Regular saver","An account where you pay in a set amount each month, usually for a year."),
("Relief at source","How personal pension tax relief is usually given: you pay 80% and the provider claims 20% basic-rate relief."),
("Remortgage","Switching your mortgage to a new deal, with your current lender or a new one."),
("SIPP","Self-Invested Personal Pension – a personal pension where you choose the investments."),
("Standard variable rate (SVR)","A lender's default mortgage rate, often applied when a deal ends."),
("Starting rate for savings","Up to £5,000 of savings interest taxed at 0%, reduced by other income above your Personal Allowance."),
("Stocks and shares ISA","An ISA holding investments such as funds and shares. Your capital is at risk."),
("Tax year","In the UK, runs from 6 April to 5 April the following year."),
("Tracker mortgage","A mortgage whose rate follows Bank Rate plus a set margin."),
("Yield","The income from an investment as a percentage of its price."),
("Auto-enrolment","The legal duty on employers to put eligible workers (aged 22 to State Pension age, earning over £10,000 a year) into a workplace pension."),
("Benefit in kind (BIK)","A taxable perk from your employer, such as a company car. Tax is based on a percentage of the car's list price – 4% for zero-emission cars in 2026/27."),
("Battery degradation","The gradual loss of a battery's usable capacity as it ages and is cycled."),
("Economy 7","An electricity meter and tariff with a cheaper rate for seven hours overnight."),
("eVED","Electric Vehicle Excise Duty – a proposed pay-per-mile charge on electric (3p) and plug-in hybrid (1.5p) cars from April 2028. Draft legislation, not yet law."),
("Expensive car supplement","An extra £440 a year of vehicle tax in years 2 to 6 for cars with a list price over £40,000 (over £50,000 for zero-emission cars from April 2026)."),
("Junior SIPP","A SIPP opened for a child by a parent or guardian. Up to £2,880 a year can go in, topped up to £3,600 by tax relief."),
("kWh","Kilowatt-hour – the unit energy is billed in. A 1 kW appliance running for an hour uses 1 kWh."),
("kWp","Kilowatt peak – a solar system's maximum output in ideal conditions."),
("Pound-cost averaging","Investing a fixed amount regularly, so you buy more units when prices are low and fewer when they're high."),
("Price cap","Ofgem's limit on the unit rates and standing charges suppliers can charge on standard variable (default) tariffs."),
("Qualifying year","A tax year in which you paid or were credited with enough National Insurance to count towards your State Pension."),
("Round-trip efficiency","The share of energy put into a battery that you get back out. 90% means 10 kWh in gives 9 kWh out."),
("Salary sacrifice","Giving up some salary in exchange for a non-cash benefit, such as pension contributions or an electric car."),
("Smart Export Guarantee (SEG)","A scheme requiring larger electricity suppliers to pay small generators, such as homes with solar panels, for electricity exported to the grid."),
("Standing charge","A fixed daily charge for being connected to the energy supply, whatever you use."),
("State Pension","A regular payment from the government once you reach State Pension age, based on your National Insurance record. The full new State Pension is £241.30 a week in 2026/27, rising to £13,036.40 a year from April 2027."),
("Time-of-use tariff","An energy tariff whose unit rate changes by time of day, often with cheap overnight hours."),
("Unit rate","The price you pay for each kWh of electricity or gas."),
("Vehicle-to-grid (V2G)","Technology that lets an electric car send power from its battery back to the home or the grid."),
("ZEV mandate","Rules requiring carmakers to make a rising share of new car and van sales zero-emission: 80% of new cars by 2030 and 100% by 2035.")]
G += [("Arranged overdraft","A borrowing limit on a current account agreed with your bank in advance. Since April 2020 it's charged as a single annual interest rate."),
("Unarranged overdraft","Going overdrawn without an agreed limit, or beyond it. The interest rate can't be higher than the arranged overdraft rate."),
("Basic bank account","A fee-free account with no overdraft. Nine designated UK banks must offer one to eligible people who can't get a standard account."),
("Current Account Switch Service (CASS)","The free service that moves your current account, payments and Direct Debits to a new bank in 7 working days, with a guarantee."),
("Packaged bank account","A current account with a monthly fee that includes extras such as travel or phone insurance."),
("Financial association","A link on your credit files with someone you share credit with, such as a joint account. It stays until you ask for it to be removed."),
("Banking licence","A bank's authorisation. The FSCS limit applies per licence, so brands sharing one licence count as one bank."),
("Temporary high balance","A large sum from a life event, such as a house sale, protected by the FSCS up to £1.4 million for six months."),
("Switching bonus","A cash payment some banks offer when you switch your current account and meet set conditions. Offers change often."),
("Refused payment fee","A charge for refusing a payment because there isn't enough money. The FCA says it should reflect the bank's actual costs.")]
G += [("Representative APR","The APR at or below which a lender expects at least 51% of people accepted through an advert to be charged. Others may get a higher rate."),
("Balance transfer","Moving debt from one credit card to another, often at 0% for a period in exchange for a one-off fee."),
("Money transfer","Moving money from a credit card into a bank account, usually for a fee."),
("Minimum payment","The smallest amount you must pay each month to keep a credit card account up to date. Paying only this makes debt last much longer."),
("Persistent debt","FCA term for when, over 18 months, you've paid more in interest, fees and charges than you've repaid of the borrowing on a card."),
("Section 75","The Consumer Credit Act rule that makes a card provider jointly liable for purchases over £100 and up to £30,000 paid at least partly by credit card."),
("Chargeback","A voluntary card-scheme process for asking your card provider to reverse a payment. It covers debit and credit cards, with time limits."),
("Soft search","A credit check only you can see. It doesn't affect your credit score. Used by eligibility checkers."),
("Hard search","A credit check made when you apply for credit. Other lenders can see it."),
("Credit reference agency (CRA)","A company holding credit records. The three main UK CRAs are Equifax, Experian and TransUnion."),
("Avios","Reward points used by British Airways and some other airlines, collected on some credit cards."),
("Foreign transaction fee","A charge, often a percentage, added when you spend in a foreign currency.")]
G += [("FTTC (fibre to the cabinet)","Broadband with fibre to the street cabinet and copper to your home. Speed falls with distance from the cabinet."),
("FTTP (full fibre)","Broadband with fibre all the way into your home – the fastest widely available connection."),
("Mbps","Megabits per second – the unit broadband speed is measured in."),
("PSTN switch-off","The closure of the UK's analogue phone network. Openreach's deadline is 31 January 2027; landlines move to digital."),
("Social tariff","A cheaper broadband or phone package for people on Universal Credit and some other benefits."),
("One Touch Switch","The broadband and landline switching process since September 2024: you only contact your new provider."),
("PAC code","Porting Authorisation Code – text PAC to 65075 to switch mobile network and keep your number."),
("STAC code","Service Termination Authorisation Code – text STAC to 75075 to switch mobile network without keeping your number."),
("MVNO","Mobile virtual network operator – a mobile provider that uses another company's network, such as giffgaff or Tesco Mobile."),
("SIM-only","A mobile plan for calls, texts and data without a handset."),
("Split contract","A mobile contract with the handset and airtime on separate plans, so you pay only for airtime once the phone is paid off."),
("Roaming","Using your mobile abroad on another country's network. Charges vary by provider.")]
G += GAP_JARGON
G.sort(key=lambda t: t[0].lower())
letters = sorted(set(t[0][0].upper() for t in G))
gl = "".join(f'<dt id="t-{i}" data-l="{t[0][0].upper()}">{html.escape(t[0])}</dt><dd>{html.escape(t[1])}</dd>' for i,t in enumerate(G))
pages["jargon.html"] = page("jargon.html", "Jargon buster: A–Z money glossary – MoneyBySharma", "A searchable A–Z glossary of UK personal-finance terms.",
 ph("Jargon buster","Jargon buster",f"{len(G)} money terms in plain English. Start typing to search."), W(f'''
<div style="max-width:760px"><label for="gq">Search the glossary</label><input id="gq" type="search" placeholder="e.g. AER, ISA, coupon" autocomplete="off"><p class="hint" id="gcount" aria-live="polite"></p>
<nav class="az" aria-label="Jump to letter">{"".join(f'<a href="#L-{l}">{l}</a>' for l in letters)}</nav>
<dl class="gloss" id="gloss">{gl}</dl>
<p class="src">Figures in definitions are for 2026/27 and are sourced on the relevant guide pages (checked {CHECKED}).</p></div>
<script>(function(){{var q=document.getElementById('gq'),dts=[].slice.call(document.querySelectorAll('#gloss dt')),c=document.getElementById('gcount'),seen={{}};dts.forEach(function(dt){{var l=dt.dataset.l;if(!seen[l]){{seen[l]=1;var a=document.createElement('span');a.id='L-'+l;dt.prepend(a)}}}});
function f(){{var s=q.value.trim().toLowerCase(),n=0;dts.forEach(function(dt){{var dd=dt.nextElementSibling,m=!s||(dt.textContent+' '+dd.textContent).toLowerCase().indexOf(s)>-1;dt.hidden=dd.hidden=!m;if(m)n++}});c.textContent=n+' of '+dts.length+' terms'}}q.addEventListener('input',f);f()}})();</script>'''))
# ---------- RESOURCES ----------
pages["resources.html"] = page("resources.html", "Resources – MoneyBySharma", "MoneyBySharma resources: the Money Matters cheat sheet for 2026/27, the Explained Simply: Money Matters illustrated guide, and a plain-English PDF guide to building your first AI team in Grok Bot.",
 ph("Resources","Resources","Guides and cheat sheets from MoneyBySharma, to view or download as PDFs."), W('''
<div class="grid g3" style="margin-top:1.5rem">
<div class="card res-guide"><img class="res-cover" src="assets/downloads/cheat-sheet-cover.webp" width="360" height="450" loading="lazy" alt="Cover of the Money Matters cheat sheet 2026/27, with the MoneyBySharma logo"><span class="tag">PDF</span><h3>Money Matters cheat sheet 2026/27</h3><p class="res-brand"><svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0f4c45"/><path d="M8 22V11l8 7 8-7v11" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="8" r="2.6" fill="#d9822b"/></svg><span>Money<span class="by">By</span>Sharma</span></p><p>The key UK allowances, tax bands, protections and rates in one place, each with its source and "as at" date, plus a money basics checklist.</p>
<p class="res-btns"><a class="btn" href="assets/money-matters-cheat-sheet-2026-27.pdf" target="_blank" rel="noopener">View<span class="sr"> the PDF (opens in a new tab)</span></a> <a class="btn btn-alt" href="assets/money-matters-cheat-sheet-2026-27.pdf" download>Download<span class="sr"> the PDF</span></a></p><p class="hint">PDF · 693 KB, 9 pages</p><p><a href="money-matters-cheat-sheet.html">Or read it on this site</a></p></div>
<div class="card res-guide"><img class="res-cover" src="assets/downloads/explained-simply-cover.webp" width="360" height="450" loading="lazy" alt="Cover of the illustrated guide Explained Simply: Money Matters, with the MoneyBySharma logo"><span class="tag">PDF</span><h3>Explained Simply: Money Matters</h3><p class="res-brand"><svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0f4c45"/><path d="M8 22V11l8 7 8-7v11" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="8" r="2.6" fill="#d9822b"/></svg><span>Money<span class="by">By</span>Sharma</span></p><p>An illustrated guide covering payslips and tax, budgeting, bank accounts, saving and ISAs, borrowing, student loans, pensions, investing and scams, with figures checked for 2026/27.</p>
<p class="res-btns"><a class="btn" href="assets/explained-simply-money-matters.pdf" target="_blank" rel="noopener">View<span class="sr"> the PDF (opens in a new tab)</span></a> <a class="btn btn-alt" href="assets/explained-simply-money-matters.pdf" download>Download<span class="sr"> the PDF</span></a></p><p class="hint">PDF · 1.7 MB, 15 pages</p><p><a href="explained-simply-money-matters.html">Or read it on this site</a></p></div>
<div class="card res-guide"><img class="res-cover" src="assets/downloads/ai-team-guide-cover.webp" width="360" height="450" loading="lazy" alt="Cover of the guide Grok Bot: How to Build Your First AI Team – and how to manage it, with the MoneyBySharma logo"><span class="tag">PDF</span><h3>Grok Bot: How to Build Your First AI Team — and How to Manage It</h3><p class="res-brand"><svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0f4c45"/><path d="M8 22V11l8 7 8-7v11" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="8" r="2.6" fill="#d9822b"/></svg><span>Money<span class="by">By</span>Sharma</span></p><p>A 15-page plain-English guide on setting up a small team of AI assistants in Grok Bot and keeping it under control: planning roles, connectors and memory, routines, approvals, and safety and privacy rules, with a role-mapping worksheet and a one-page cheat sheet. Practical guidance only, not financial, tax, legal or medical advice.</p>
<p class="res-btns"><a class="btn" href="assets/downloads/ai-team-guide.pdf" target="_blank" rel="noopener">View<span class="sr"> the PDF (opens in a new tab)</span></a> <a class="btn btn-alt" href="assets/downloads/ai-team-guide.pdf" download>Download<span class="sr"> the PDF</span></a></p><p class="hint">PDF · 1.4 MB, 15 pages</p></div>
<div class="card res-guide"><img class="res-cover" src="assets/downloads/power-of-compounding-cover.webp" width="360" height="450" loading="lazy" alt="Cover of the guide Explained Simply: Compounding – The $24 magic money tree, with the MoneyBySharma logo"><span class="tag">PDF</span><h3>The $24 Magic Money Tree: the power of compounding</h3><p class="res-brand"><svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0f4c45"/><path d="M8 22V11l8 7 8-7v11" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="8" r="2.6" fill="#d9822b"/></svg><span>Money<span class="by">By</span>Sharma</span></p><p>An illustrated plain-English guide to compounding: the $24 Manhattan story, the doubling trick and rule of 72, Arjun and Saachi, what breaks the magic (losses and fees), passing money down, and how 7% compares with real stock market averages. Examples are illustrative, not forecasts. Information only, not financial advice.</p>
<p class="res-btns"><a class="btn" href="assets/downloads/power-of-compounding.pdf" target="_blank" rel="noopener">View<span class="sr"> the PDF (opens in a new tab)</span></a> <a class="btn btn-alt" href="assets/downloads/power-of-compounding.pdf" download>Download<span class="sr"> the PDF</span></a></p><p class="hint">PDF · 1.8 MB, 15 pages</p><p><a href="power-of-compounding.html">Or read it on this site</a></p></div>
</div>
<p class="hint" style="margin-top:1rem"><strong>Information only – not financial advice.</strong> These resources give general information, not regulated financial advice, and MoneyBySharma isn't authorised or regulated by the FCA. Figures can change, so check the current rules before making decisions.</p>'''))
# ---------- ABOUT / DISCLAIMER / PRIVACY ----------
pages["about.html"] = page("about.html", "About – MoneyBySharma", "Why I started MoneyBySharma, and how I check the figures.", ph("About","About MoneyBySharma","Plain-English UK money information, by Subhash Sharma."), W(f'''
<div style="max-width:760px"><h2>Why I started MoneyBySharma</h2>
<p>Hello, I'm Subhash Sharma. I'm passionate about helping everyone become financially free – and I believe that starts with understanding what money actually is and how it works.</p>
<p>How money works should be taught in schools, but for most of us it isn't. So I've built this site to explain it in plain English: how savings, pensions, mortgages, gilts and investing fit together, without the jargon.</p>
<p>My hope is to reach as many individuals and families as possible. If you're new to all this, a good place to start is my illustrated guide, <a href="how-money-works.html"><strong>How money works, in pictures</strong></a>.</p>
<p>For a short summary of the key figures, see my <a href="money-matters-cheat-sheet.html">Money Matters cheat sheet</a> on the <a href="resources.html">Resources</a> page.</p>
<p class="x-invite"><svg class="x-ic" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg><span>Follow <a href="https://x.com/moneybysharma" target="_blank" rel="noopener">@moneybysharma on X</a> for a weekly plain-English money topic.</span></p>
<h2>What this site isn't</h2><p>MoneyBySharma gives information only, not regulated financial advice. It isn't a financial adviser, broker or comparison service, and it isn't authorised or regulated by the Financial Conduct Authority (FCA). I don't recommend products or tell you what to buy, and comparison tables show facts only.</p>
<h2>How I check the figures</h2><p>Every allowance, rate and limit is checked against official sources – GOV.UK, HMRC, legislation.gov.uk, the FSCS, the Bank of England, the ONS and the UK Debt Management Office – and linked with the date I checked it. Figures on this site were last checked in full on {CHECKED}. Figures affected by the Budget on 28 October 2026 were updated and checked on 28 October 2026. The Bank Rate, gilt and inflation data are refreshed automatically whenever the site is rebuilt. If you spot an error, please let me know at <a href="mailto:hello@moneybysharma.co.uk">hello@moneybysharma.co.uk</a>.</p>
<p><a href="disclaimer.html">Read the full disclaimer</a> · <a href="privacy.html">Privacy</a></p></div>'''))
pages["disclaimer.html"] = page("disclaimer.html", "Disclaimer – MoneyBySharma", "Important information about using MoneyBySharma.", ph("Disclaimer","Disclaimer","Please read this before relying on anything on this site."), W(f'''
<div style="max-width:760px"><h2>Information, not advice</h2><p>Everything on MoneyBySharma is general information for people in the UK. It isn't regulated financial, tax, mortgage or legal advice, and it doesn't take your personal circumstances into account.</p>
<h2>Not FCA authorised</h2><p>MoneyBySharma isn't authorised or regulated by the Financial Conduct Authority. Nothing here is an invitation or inducement to buy or sell any investment. To get regulated advice, use an adviser listed on the <a href="{S["fcareg"][1]}" rel="noopener">FCA Register</a>. Free guidance is available from <a href="https://www.moneyhelper.org.uk/" rel="noopener">MoneyHelper</a>.</p>
<h2>Investments carry risk</h2><p>The value of investments, including gilts sold before maturity, can fall as well as rise, and you may get back less than you invest. Past performance isn't a reliable guide to future results.</p>
<h2>Tax</h2><p>Tax treatment depends on your individual circumstances and may change in future. Figures are for the 2026/27 tax year unless stated. Scottish income tax bands differ for non-savings income.</p>
<h2>Accuracy and calculators</h2><p>We work hard to keep figures accurate and sourced, but we can't guarantee that everything is complete or up to date. Calculators give illustrations based on stated assumptions, not forecasts or quotes. Any example rates in the comparison table are clearly marked as placeholders and aren't real.</p>
<h2>Links</h2><p>We link to external sites, such as GOV.UK and the FSCS, for convenience. We aren't responsible for their content.</p></div>'''))
def _PRIV_FB(h):
    """Without the feedback page, drop the privacy section about it and the 'feedback form' wording."""
    if FEEDBACK_ENABLED: return h
    h = _re_fb.sub(r"<h2>Feedback</h2><p>.*?</p>\n", "", h, flags=_re_fb.S)
    return h.replace("The exceptions are the optional feedback form and email sign-up, described below.", "The exception is the optional email sign-up, described below.")
import re as _re_fb
pages["privacy.html"] = page("privacy.html", "Privacy – MoneyBySharma", ("MoneyBySharma sets no cookies and uses no analytics. Feedback messages and the optional email sign-up are sent to third-party services only if you press Send or Subscribe." if FEEDBACK_ENABLED else "MoneyBySharma sets no cookies and uses no analytics. The optional email sign-up is sent to a third-party service only if you press Subscribe."), ph("Privacy","Privacy",("Short version: this site sets no cookies and doesn't track you. The only things it sends anywhere are a feedback message or an email sign-up, and only if you press Send or Subscribe." if FEEDBACK_ENABLED else "Short version: this site sets no cookies and doesn't track you. The only thing it sends anywhere is an email sign-up, and only if you press Subscribe.")), W(_PRIV_FB('''
<div style="max-width:760px"><h2>No cookies, no analytics</h2><p>This site sets no cookies and uses no analytics, advertising or tracking scripts. All fonts, scripts and data are served from this site itself – there are no third-party embeds. The exceptions are the optional feedback form and email sign-up, described below.</p>
<h2>Calculators</h2><p>Calculator inputs stay in your browser and are never sent anywhere.</p>
<h2>Weekly money update (email sign-up)</h2><p>If you sign up on the <a href="index.html#weekly">home page</a>, the only personal data collected is your email address. The form sends it to Buttondown (buttondown.com), a third-party newsletter service that stores your address and sends the email for us. Buttondown first emails you a confirmation link, and you only join the list when you click it. We use your address only to send the weekly update (a short Monday email about what changed on this site that week) and, after you confirm, a link to the Explained Simply: Money Matters guide (PDF). The guide is also published on the <a href="resources.html">Resources</a> page. Every email has an unsubscribe link, and you can also ask us to remove you at <a href="mailto:hello@moneybysharma.co.uk">hello@moneybysharma.co.uk</a>. Your address is never sold or used for anything else. Buttondown has its own <a href="https://buttondown.com/legal/privacy">privacy policy</a>, and its pages may set cookies. Nothing is sent unless you tick the box and press Subscribe.</p>
<h2>Feedback</h2><p>If you use the <a href="feedback.html">feedback page</a>, what you type is sent through FormSubmit (formsubmit.co), a third-party form service, which emails it to the site owner at <a href="mailto:hello@moneybysharma.co.uk">hello@moneybysharma.co.uk</a>. What is sent is your message, the type of feedback, the part of the site you chose, and your email address only if you give one. It is used to improve the site, and your email address only to reply to you. It is never sold. Your browser sends it to FormSubmit directly, and FormSubmit has its own <a href="https://formsubmit.co/privacy.pdf">privacy policy</a>, which says it may use cookies. Nothing is sent unless you press Send. If you'd rather not use the form, you can email the address above instead.</p>
<h2>Hosting</h2><p>The site is hosted on GitHub Pages. Like any web host, GitHub may process technical data such as IP addresses to deliver and secure the site – see the <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" rel="noopener">GitHub Privacy Statement</a>.</p>
<h2>Contacting us</h2><p>You can email <a href="mailto:hello@moneybysharma.co.uk">hello@moneybysharma.co.uk</a>. If you do, your email address and message are used only to reply to you. They aren't added to any mailing list or shared.</p>
<h2>External links</h2><p>Links to other sites (for example GOV.UK or the FSCS) are covered by those sites' own privacy policies.</p></div>''')))
pages["404.html"] = page("404.html", "Page not found – MoneyBySharma", "Page not found.", ph("Not found","Page not found","Sorry, that page doesn't exist."), W('<p style="margin-top:1.5rem"><a class="btn" href="index.html">Go to the home page</a></p>'))
exec(open("scripts/pages2.py").read())
exec(open("scripts/pages3.py").read())
exec(open("scripts/pages4.py").read())
exec(open("scripts/pages5.py").read())
exec(open("scripts/pages6.py").read())
exec(open("scripts/pages7.py").read())
exec(open("scripts/pages8.py").read())
exec(open("scripts/pages9.py").read())
exec(open("scripts/pages10.py").read())
exec(open("scripts/pages11.py").read())
exec(open("scripts/pages12.py").read())
exec(open("scripts/pages13.py").read())
exec(open("scripts/pages14.py").read())
exec(open("scripts/pages15.py").read())
exec(open("scripts/pages16.py").read())
if FEEDBACK_ENABLED: exec(open("scripts/pages17.py").read())  # Feedback page
else:  # taken down: feedback.html is a noindex stub redirecting home (not in pages, so not in sitemap/search), so old links still land somewhere
    open("feedback.html", "w").write('<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="robots" content="noindex">'
        '<title>MoneyBySharma</title><meta http-equiv="refresh" content="0; url=index.html"><link rel="canonical" href="https://moneybysharma.co.uk/">'
        '</head><body><p>This page has moved. <a href="index.html">Go to the MoneyBySharma home page</a>.</p></body></html>\n')
exec(open("scripts/pages18.py").read())
exec(open("scripts/pages19.py").read())
# Weekly topics Weeks 13-15 pages (pages43.py): False = preview (noindex, nofollow, preview banner, out of sitemap/search, weekly-topics keeps "Page coming soon").
W1315_LIVE = True
exec(open("scripts/pages20.py").read())
exec(open("scripts/pages27.py").read())  # key dates box + festive banner (home page)
exec(open("scripts/pages21.py").read())
exec(open("scripts/pages28.py").read())  # home: key numbers before the Budget 2026 banner
exec(open("scripts/pages31.py").read())  # PREVIEW: daily tip, quiz and myth-or-fact on the home page
exec(open("scripts/pages22.py").read())
exec(open("scripts/pages29.py").read())  # PREVIEW: broadband postcode checker (before the SEO pass)
pages["tools.html"] = page("tools.html","Tools – MoneyBySharma","Tools, including Garmin Fitness Insights.",
 ph("Tools","Tools",""), W('''
<div class="grid g3" style="margin-top:1.5rem">
<div class="card"><span class="tag">Tool</span><h3>Garmin Fitness Insights</h3><p>Upload your Garmin export and see your activity trends. Everything is processed in your browser, and nothing is uploaded.</p>
<p><a class="btn" href="tools/garmin-insights/">Open Garmin Fitness Insights</a></p></div>
<div class="card"><span class="tag">Experiment</span><h3>Paper Trading Experiment</h3><p>Three fake-money books (IA-ATR signals, X buzz and Solana meme coins) in a terminal-style dashboard: equity, agents, positions, trades and a log of every action. Experiment only, not advice or a recommendation.</p>
<p><a class="btn" href="paper-trading.html">View the experiment</a></p></div></div>
<p class="hint" style="margin-top:1rem">Garmin Fitness Insights runs entirely in your browser on this site. It isn't affiliated with or endorsed by Garmin. Looking for money calculators? They're in the <a href="savings.html">Guides</a>, for example the <a href="pensions.html#calc">pension</a>, <a href="credit-cards.html#calc">balance transfer</a> and <a href="mortgages.html#calc">mortgage</a> calculators.</p>'''))
exec(open("scripts/pages24.py").read())  # Cash ISAs page (before pages23 so it gets SEO/Article schema and joins search)
if HI_LIVE: exec(open("scripts/pages26.py").read())  # live: before the SEO pass so it gets Article schema and joins search
exec(open("scripts/pages23.py").read())
exec(open("scripts/pages32.py").read())  # standalone calculator pages + /calculators/ index (before search so they join it)
exec(open("scripts/pages34.py").read())  # four gilt articles (before search so they join it; not in GUIDES, so no sign-up form)
exec(open("scripts/pages36.py").read())  # Gilts hub (before search so it joins search and the sitemap; not in GUIDES, so no sign-up form)
exec(open("scripts/pages37.py").read())  # Home battery + EV hubs (before search so they join search and the sitemap; not in GUIDES, so no sign-up form)
exec(open("scripts/pages40.py").read())  # Octopus + Powerwall 3 page (before search so it joins search and the sitemap; reads data/octopus-rates-F.json)
exec(open("scripts/pages41.py").read())  # Octopus export price planner (before search so it joins search and the sitemap; live prices load in the browser)
exec(open("scripts/pages42.py").read())  # Export price planner: compare providers (EDF + Octopus; reads data/export-tariffs.json)
if ENERGY_LIVE: exec(open("scripts/pages35.py").read())  # live: eight energy articles (before search so they join it and the sitemap; not in GUIDES, same as the gilt articles)
if W1315_LIVE: exec(open("scripts/pages43.py").read())  # live: before search so they join it and the sitemap
# Guides page (13 Dec 2026, preview): every guide from the old Guides dropdown, grouped by the same topics.
def _guide_slug(g): return g.lower().replace("&amp;", "").replace("  ", " ").strip().replace(" ", "-")
_gp_jump = '<nav class="gp-jump" aria-label="Guide topics"><ul>' + "".join(f'<li><a href="#{_guide_slug(g)}">{g}</a></li>' for g, _ in GUIDE_GROUPS) + '</ul></nav>'
_gp_secs = "".join(
    f'<section class="gp-sec" aria-labelledby="{_guide_slug(g)}"><h2 id="{_guide_slug(g)}">{g}</h2><div class="grid g3">'
    + "".join(f'<a class="card" href="{h}"><span class="tag">Guide</span><h3>{t}</h3><p>{dsc}</p></a>' for h, t, dsc in gs)
    + '</div></section>' for g, gs in GUIDE_GROUPS)
pages["guides.html"] = page("guides.html", "Guides – MoneyBySharma",
    "All the MoneyBySharma guides in one place, grouped by topic: everyday money, borrowing and protection, saving and investing, and home and household.",
    ph("Guides", "Guides", "Every MoneyBySharma guide, grouped by topic. Pick a topic or scroll through the list. Information only – not financial advice.")
    + W(_gp_jump + _gp_secs + '<p class="hint gp-more">Looking for something to try? See the <a href="calculators/index.html">calculators</a>, or the <a href="gilts-hub.html">Gilts</a>, <a href="home-battery-hub.html">Home battery</a> and <a href="ev-hub.html">EV</a> hubs.</p>'))
exec(open("scripts/pages_trackers.py").read())  # 6 interactive in-browser trackers with live .xlsx export (before search so they join search and sitemap)
exec(open("scripts/pages_spreadsheets_page.py").read())  # dedicated Trackers & Spreadsheets hub page (trackers/index.html) (before search so it joins search and sitemap)
from search_index import build_search
# tools.html, paper-trading.html and tools/garmin-insights/ are noindex and omitted from search and the sitemap.
SEARCH_EXTRA = [
 ("assets/downloads/ai-team-guide.pdf", "Grok Bot: How to Build Your First AI Team — and How to Manage It (PDF)", "Resources", 3, "A 15-page plain-English guide to setting up and managing a small team of AI assistants in Grok Bot: roles, connectors, memory, routines, approvals, safety and privacy, with a worksheet and cheat sheet."),
 ("assets/explained-simply-money-matters.pdf", "Explained Simply: Money Matters (PDF)", "Resources", 3, "A 15-page plain-English guide to UK money: payslips, tax, savings, borrowing, student loans, pensions, insurance, investing and scams."),
 ("assets/money-matters-cheat-sheet-2026-27.pdf", "Money Matters cheat sheet 2026/27 (PDF)", "Resources", 3, "The key UK personal finance figures for 2026/27 with sources: tax bands, National Insurance, ISA and pension allowances, FSCS, scam reporting numbers, Bank Rate, CPI and more.")]
# Kids Corner ages 7 to 11 page (pages30.py): the one Kids Corner page in site search (14 Dec 2026, Subhash). No names.
SEARCH_EXTRA.append(("kids-corner/ages-7-11/", "Kids Corner: ages 7 to 11", "Kids Corner", 0, "Kids Corner for ages 7 to 11: a picture-book story to read, drawings to colour in with printable PDFs, and a Challenge of the day. Starter sheets, next step and super detailed. Planet Junglor."))
SEARCH_ENTRIES, SEARCH_BYTES = build_search(pages, SEARCH_EXTRA)
print("search index:", len(SEARCH_ENTRIES), "entries,", SEARCH_BYTES, "bytes")
if not HI_LIVE: exec(open("scripts/pages26.py").read())  # preview: after search so it stays out of it
if not ENERGY_LIVE: exec(open("scripts/pages35.py").read())  # preview: energy articles, after search so they stay out of it
exec(open("scripts/pages30.py").read())  # Kids Corner (sub-folder pages, kept out of search)
exec(open("scripts/pages38.py").read())  # Pocket Town (Kids Corner Phase 1; in sitemap via KC_URLS, out of search like other KC pages)
exec(open("scripts/pages33.py").read())  # email-confirmed thank-you page (after search so it stays out of it)
if not W1315_LIVE: exec(open("scripts/pages43.py").read())  # preview: weekly topics weeks 13-15 drafts, after search so they stay out of it
# Compact sign-up card on guide pages only. Not Kids Corner, calculators, tools, paper-trading, or legal pages.
WK_GUIDE_CARD = f'<div class="wrap"><aside class="card wk" id="wk-card" aria-labelledby="weekly"><h2 id="weekly">{WK_H2}</h2><p>{WK_INTRO}</p>\n{WK_FORM}</aside></div>\n'
for _fn in GUIDES:
    if _fn not in pages or 'id="wk-form"' in pages[_fn]:
        continue
    if "</main>" not in pages[_fn]:
        print("WARN: no </main> in", _fn); continue
    pages[_fn] = pages[_fn].replace("</main>", WK_GUIDE_CARD + "</main>", 1)
    if "assets/weekly.js" not in pages[_fn]:
        pages[_fn] = pages[_fn].replace("</head>", '<script src="assets/weekly.js" defer></script>\n</head>', 1)
exec(open("scripts/pages25.py").read())  # PWA: manifest, sw.js, offline.html (after search so offline.html stays out of it)
# Hidden tools: keep the pages live at their URLs, but noindex them.
for _hf in ("tools.html", "paper-trading.html"):
    if _hf in pages and 'name="robots"' not in pages[_hf]:
        pages[_hf] = pages[_hf].replace('<link rel="icon"', '<meta name="robots" content="noindex"><link rel="icon"', 1)
from seo import ext_links
EXT = 0
import re as _re
def wrap_tables(h):
    """Every <table> sits in a .table-scroll wrapper (horizontal scroll + hint) so wide tables never clip; already-wrapped tables are left alone."""
    out, pos, n = [], 0, 0
    for m in _re.finditer(r"<table\b.*?</table>", h, _re.S):
        before = h[max(0, m.start() - 160):m.start()]
        out.append(h[pos:m.start()])
        if _re.search(r'<div class="[^"]*\btable-scroll\b[^"]*"[^>]*>\s*$', before): out.append(m.group(0))
        else: out.append('<div class="table-scroll">' + m.group(0) + "</div>"); n += 1
        pos = m.end()
    out.append(h[pos:]); return "".join(out), n
exec(open("scripts/pages_spreadsheets.py").read())  # spreadsheet download boxes on 12 guide pages + resources.html section (preview: spreadsheets-preview)
WRAPPED = 0
import os as _os
for fn, h in pages.items():
    h, w = wrap_tables(h); WRAPPED += w
    h, c = ext_links(h); EXT += c
    _d = _os.path.dirname(fn)
    if _d: _os.makedirs(_d, exist_ok=True)
    open(fn, "w").write(h)
print("external links set to open in a new tab:", EXT, "| tables given a scroll wrapper:", WRAPPED)
from seo import write_sitemap
# tools.html, paper-trading.html and tools/garmin-insights/ stay online but are noindex and off the sitemap.
write_sitemap([f for f in pages if f not in ("404.html","search.html","offline.html","tools.html","paper-trading.html","email-confirmed.html") and f not in PREVIEW_PAGES] + KC_URLS, CHECKED_ISO)
print("built", len(pages), "pages; low-coupon example:", lowc["name"])
