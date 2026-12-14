# pages39.py - Gilt calculator and Gilt ladder calculator (standalone pages in /calculators/).
# Exec'd by pages32.py before the calculators index is built, so both join the index, search and the sitemap.
# Data: data/gilt-prices.json (DMO gilts in issue + a dated price snapshot), refreshed by scripts/update_gilt_prices.py.
# Sums run in assets/calc-pro.js (DEFS.giltcalc and DEFS.giltladder). Layout matches the other calculator pages.
import json as _g39_json, datetime as _g39_dt, html as _g39_html

_G39 = _g39_json.load(open("data/gilt-prices.json", encoding="utf-8"))
_G39_TAX_CHK = "14 December 2026"   # GOV.UK / HMRC tax pages below last checked
_G39_TODAY = _g39_dt.date.fromisoformat(_G39["pricesChecked"])
_G39_LIVE = [g for g in _G39["gilts"] if g["maturity"] > _G39["pricesChecked"]]
_G39_PCHK = d(_G39["pricesChecked"]) + (f' at {_G39["pricesCheckedTime"]} UK time' if _G39.get("pricesCheckedTime") else "")
_G39_COB = d(_G39["closeOfBusiness"])
_G39_EMBED = dict(_G39, priceSourceShort="Hargreaves Lansdown's UK gilt price list", pricesCheckedNice=_G39_PCHK,
                  gilts=[{k: g[k] for k in ("name", "isin", "coupon", "maturity", "exDiv", "price")} for g in _G39_LIVE])
_G39_DATA = '<script type="application/json" id="gilt-data">' + _g39_json.dumps(_G39_EMBED, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + "</script>"

def _g39_e(s): return _g39_html.escape(str(s), quote=True)
def _g39_nice(iso): return _g39_dt.date.fromisoformat(iso).strftime("%-d %b %Y")
_G39_BANDS = [("0", "0% – allowances cover it, or held in an ISA or SIPP"), ("20", "20% – basic rate (2026/27)"), ("40", "40% – higher rate (2026/27)"), ("45", "45% – additional rate (2026/27)"),
              ("20>24", "Basic rate: 20%, then 24% from 6 April 2027*"), ("40>44", "Higher rate: 40%, then 44% from 6 April 2027*"), ("45>49", "Additional rate: 45%, then 49% from 6 April 2027*")]
def _g39_band_sel(fid, default="40"):
    return f'<select id="{fid}" aria-describedby="{fid}-h">' + "".join(f'<option value="{v}"{" selected" if v == default else ""}>{_g39_e(t)}</option>' for v, t in _G39_BANDS) + "</select>"
def _g39_f(fid, label, ctl, hint="", wid=""):
    h = f'<p class="cp-hint" id="{fid}-h">{hint}</p>' if hint is not None else ""
    w = f' id="{wid}"' if wid else ""
    return f'<div class="cp-f"{w}><label for="{fid}">{label}</label>{h}{ctl}</div>'

_G39_SRC = f'''<div class="cp-sec"><h2>Sources and dates</h2><ul class="cp-assume">
<li><strong>Gilt list</strong> (names, coupons, maturity dates, ex-dividend dates): <a href="{_G39["listSourceUrl"]}">UK Debt Management Office, gilts in issue</a>, close of business {_G39_COB}. Conventional gilts only, not index-linked.</li>
<li><strong>Prices filled in</strong>: the clean price per £100 nominal shown on <a href="{_G39["priceSourceUrl"]}">Hargreaves Lansdown's UK gilt price list</a>, checked {_G39_PCHK}. That page shows no time for its prices, so treat them as a guide. They are not live: use the price your broker quotes.</li>
<li><strong>Income Tax bands for 2026/27</strong>: 20% from £12,571, 40% from £50,271 and 45% over £125,140, from <a href="https://www.gov.uk/income-tax-rates">GOV.UK: Income Tax rates and Personal Allowances</a>. Checked {_G39_TAX_CHK}.</li>
<li><strong>Personal Savings Allowance</strong>: £1,000 for basic-rate and £500 for higher-rate taxpayers. Additional-rate taxpayers get none. There's also a starting rate for savings of up to £5,000 if your other income is low. From <a href="https://www.gov.uk/apply-tax-free-interest-on-savings/how-much-is-tax-free">GOV.UK: how much savings interest is tax-free</a>. Checked {_G39_TAX_CHK}.</li>
<li><strong>Coupons count as interest</strong>: HMRC lists interest on gilts as savings interest in <a href="https://www.gov.uk/hmrc-internal-manuals/savings-and-investment-manual/saim2010">SAIM2010</a>. Checked {_G39_TAX_CHK}.</li>
<li><strong>Accrued Income Scheme</strong>: when it applies, the over-£5,000 nominal test and how accrued interest is taxed, from <a href="https://www.gov.uk/government/publications/accrued-income-scheme-hs343-self-assessment-helpsheet/hs343-accrued-income-scheme-2025">HMRC helpsheet HS343</a> and <a href="https://www.gov.uk/hmrc-internal-manuals/savings-and-investment-manual/saim4020">SAIM4020</a>. Checked {_G39_TAX_CHK}.</li>
<li><strong>No Capital Gains Tax on gilts</strong>: gains and losses on gilts are exempt, under TCGA92/S115, as set out in <a href="https://www.gov.uk/hmrc-internal-manuals/capital-gains-manual/cg53400">HMRC's Capital Gains Manual, CG53400</a>. Checked {_G39_TAX_CHK}.</li>
<li><strong>*Savings rates from 6 April 2027</strong>: 24%, 44% and 49%, from <a href="https://www.gov.uk/government/publications/budget-2026-overview-of-tax-legislation-and-rates-ootlar/annex-a-rates-and-allowances">Budget 2026: rates and allowances (Annex A)</a>. These were announced at Budget 2026 and are not law yet. Checked {_G39_TAX_CHK}.</li>
</ul></div>'''

_G39_CSS = """<style>
.gl-rungs{margin:.2rem 0 .9rem;border-top:1px solid var(--line);padding-top:.6rem}
.gl-rungs-t{font-weight:700;margin:0 0 .2rem}
.gl-rung{display:grid;grid-template-columns:3.2rem 1fr 6.6rem;gap:.4rem;align-items:center;margin:0 0 .45rem}
.gl-rung select,.gl-rung input{width:100%;min-width:0;margin:0}
.gl-y{font-weight:700;margin:0}
.gl-pw{display:flex;align-items:center;gap:.2rem}
.gl-none{grid-template-columns:3.2rem 1fr}.gl-nog{font-size:.85rem;color:var(--muted)}
@media(max-width:420px){.gl-rung{grid-template-columns:2.9rem 1fr;}.gl-rung .gl-pw{grid-column:2}}
</style>"""

def _g39_page(fn, title, desc, h1, lead, key, short, figs, form_html, head_label, chart_h, caution, table_note, assume, about, related):
    body = ph(f'<a href="calculators/index.html">Calculators</a> › {h1}', h1, lead) + W(f'''
<section class="cp" id="calc" data-cp="{key}" aria-label="{_g39_e(h1)}">
<div class="cp-short"><p>{short}</p><p><strong>For example:</strong> <span id="cp-short-ex">Turn on JavaScript to see the example and use the calculator.</span></p></div>
<p class="cp-figs"><span>{figs}</span></p>
<div class="cp-grid">
<form id="cp-form" class="cp-in" novalidate aria-labelledby="cp-in-h"><h2 id="cp-in-h">Your figures</h2>
{form_html}
<div class="cp-btns"><button class="btn" type="submit">Calculate</button><button class="btn btn-alt" type="reset">Reset</button></div>
</form>
<div class="cp-out" id="cp-results"><h2 class="sr">Your result</h2>
<div aria-live="polite"><p class="cp-label">{head_label}</p><div id="cp-head"><span class="cp-head-na">–</span></div><p id="cp-sub"></p></div>
<div class="cp-cards" id="cp-cards"></div><p class="hint" id="cp-extra"></p>
<h3 id="cp-chart-h">{chart_h}</h3><div class="cp-chart" id="cp-chart" aria-describedby="cp-chart-desc"></div><ul class="cp-legend" id="cp-legend" aria-label="Chart key"></ul><p class="sr" id="cp-chart-desc"></p>
<p class="cp-caution"><strong>{caution[0]}</strong> {caution[1]}</p>
</div>
</div>
<div class="cp-sec"><h2 id="cp-table-h">How it adds up</h2><p class="cp-note">{table_note}</p><div class="table-scroll" id="cp-table"></div></div>
<div class="cp-sec" id="cp-sens"></div>
<div class="cp-sec"><h2>What we've assumed</h2><ul class="cp-assume">{"".join(f"<li>{a}</li>" for a in assume)}</ul></div>
{_G39_SRC}
<p class="cp-actions"><a href="#calc" id="cp-copy">Share this result</a><a href="#calc" id="cp-print">Print</a></p><p id="cp-copy-msg" role="status" hidden></p>
{_G39_DATA}
</section>
<div class="cp-sec cp-about"><h2>About this calculator</h2>{about}</div>
<p class="hint cp-foot">This is an estimate for information only, not financial advice. The figures are an illustration. This is not a quote, a forecast or a recommendation to buy, sell or hold any gilt. If you're not sure what suits you, speak to an FCA-authorised financial adviser.</p>
<p class="related" style="margin:1.5rem 0 2rem"><strong>Related:</strong> {related}</p>
''')
    pages[fn] = _c32_fix(page(fn, title, desc, body, head=_G39_CSS, scripts=("calc.js", "calc-pro.js")))

# ---- Gilt calculator ----
_G39_TARGET = _G39_TODAY.replace(year=_G39_TODAY.year + 5).isoformat()
_G39_DEF = min((g for g in _G39_LIVE if g["price"] is not None), key=lambda g: abs((_g39_dt.date.fromisoformat(g["maturity"]) - _g39_dt.date.fromisoformat(_G39_TARGET)).days))
_g39_opts = '<option value="">Type in my own gilt details</option>' + "".join(
    f'<option value="{g["isin"]}"{" selected" if g is _G39_DEF else ""}>{_g39_e(g["name"])} (matures {_g39_nice(g["maturity"])})</option>' for g in _G39_LIVE)
_g39_gc_form = "\n".join([
    _g39_f("gc-pick", "Gilt", f'<select id="gc-pick" aria-describedby="gc-pick-h">{_g39_opts}</select>', "Conventional gilts in issue, from the DMO list. Picking one fills in its coupon, maturity date and a recent price."),
    _g39_f("gc-price", "Clean price per £100 nominal (£)", f'<input id="gc-price" type="number" step="0.001" min="1" inputmode="decimal" aria-describedby="gc-price-h" value="{_G39_DEF["price"]}">', "Enter the clean price your broker shows."),
    _g39_f("gc-coupon", "Coupon (% a year)", f'<input id="gc-coupon" type="number" step="0.001" min="0" inputmode="decimal" aria-describedby="gc-coupon-h" value="{_G39_DEF["coupon"]}">', "Paid in two halves, six months apart."),
    _g39_f("gc-mat", "Maturity date", f'<input id="gc-mat" type="date" aria-describedby="gc-mat-h" value="{_G39_DEF["maturity"]}">', "When the gilt repays £100 for each £100 nominal."),
    _g39_f("gc-mode", "I want to enter", '<select id="gc-mode" aria-describedby="gc-mode-h"><option value="amount" selected>The amount to invest</option><option value="nominal">The nominal to hold</option></select>', "Nominal is the face value. It's what the gilt repays."),
    _g39_f("gc-amt", "Amount to invest (£)", '<input id="gc-amt" type="number" step="1" min="1" inputmode="decimal" aria-describedby="gc-amt-h" value="10000">', "The cash you'd spend, including accrued interest and any dealing charge."),
    _g39_f("gc-band", "Your tax rate on savings interest", _g39_band_sel("gc-band"), "Coupons are taxed as savings income. Pick 0% if the gilt is in an ISA or SIPP."),
    '<details class="cp-adv"><summary>More options</summary>',
    _g39_f("gc-psa", "Savings allowance left each tax year (£)", '<input id="gc-psa" type="number" step="1" min="0" inputmode="decimal" aria-describedby="gc-psa-h" value="0">', "The Personal Savings Allowance is £1,000 (basic rate) or £500 (higher rate). Enter what's left after your other interest."),
    _g39_f("gc-fee", "Dealing charge (£)", '<input id="gc-fee" type="number" step="0.01" min="0" inputmode="decimal" aria-describedby="gc-fee-h" value="0">', "Any one-off charge for buying. It counts in what you pay."),
    _g39_f("gc-ais", "Accrued Income Scheme", '<select id="gc-ais" aria-describedby="gc-ais-h"><option value="auto" selected>Work it out from the nominal here</option><option value="yes">It applies to me</option><option value="no">It doesn\'t apply to me</option></select>', "It applies if all your gilts and other securities add up to more than £5,000 nominal. It changes how the accrued interest is taxed."),
    "</details>",
])
_g39_page(
    "calculators/gilt-calculator.html",
    "Gilt Calculator UK: Yield, Coupons and Tax – MoneyBySharma",
    "A UK gilt calculator: pick a gilt from the DMO list or type one in, and see the coupons, the gain at maturity with no CGT, the yield before and after tax and the savings rate it matches. Illustration only, not advice.",
    "Gilt calculator",
    "Pick a UK gilt or type one in. See the coupons, the gain at maturity, and the yield before and after tax.",
    "giltcalc",
    "A gilt pays a coupon twice a year and repays £100 for every £100 nominal on its maturity date. The coupons are taxed as savings income. If you buy below £100, the gain at maturity is free of Capital Gains Tax.",
    f"Gilt list: DMO, close of business {_G39_COB}. Prices filled in: Hargreaves Lansdown, checked {_G39_PCHK}, not live. Tax: 2026/27 rates, checked {_G39_TAX_CHK}.",
    _g39_gc_form,
    "Yield after tax, if held to maturity",
    "Money back over time",
    ("Worth knowing.", "If you sell before maturity you get the market price on the day, which could be less than you paid. Held to maturity, the UK government repays £100 for each £100 nominal."),
    "Each payment until maturity, for the nominal you'd hold, and the tax at your rate.",
    ["You buy now, and the purchase settles on the next working day (bank holidays aren't skipped).",
     "You pay the clean price plus accrued interest (the dirty price). If you buy in the ex-dividend period, just before a coupon, you don't get that coupon and the accrued interest is taken off instead.",
     "Coupon dates are counted back from the maturity date in steps of six months. Gilts with an unusual first coupon period aren't adjusted for.",
     "Yields are shown as yearly rates, so you can compare them with a savings account's AER. The gross redemption yield, the way brokers and the DMO usually quote it, is compounded twice a year, so it looks slightly lower. We show it too.",
     "Each coupon is taxed at your rate in the tax year it's paid (6 April to 5 April), after any savings allowance you enter. The gain to £100 isn't taxed.",
     "The equivalent savings rate is the yield after tax divided by (1 minus your tax rate). Where the rate changes in April 2027, it uses the average rate over your coupon dates. If you enter a savings allowance, it uses the share of the coupons lost to tax instead.",
     "The Accrued Income Scheme applies if all your securities add up to more than £5,000 nominal. We check only the nominal in this calculator, unless you change it under More options. When it applies, the accrued interest you pay is taken off the first coupon before tax. If you buy ex-dividend, the interest taken off the price is taxed as income instead.",
     "Inflation, broker account fees and any spread between buying and selling prices aren't included."],
    f'''<p>This calculator works out what a gilt held until it's repaid would pay you, before and after tax. Pick a gilt from the Debt Management Office's list, or type in your own details. The prices filled in are a snapshot from {_G39_PCHK}. Gilt prices change every trading day, so type in today's price from your broker.</p>
<p>Coupons are taxed as income, but the rise to £100 at maturity is free of Capital Gains Tax. So two gilts with similar yields before tax can leave you with quite different amounts after tax. The table of other tax rates shows how much this matters at each rate. To spread money across several years, try the <a href="calculators/gilt-ladder.html">gilt ladder calculator</a>.</p>''',
    '<a href="calculators/gilt-ladder.html">Gilt ladder calculator</a> · <a href="calculators/gilt-vs-savings.html">Gilt vs savings calculator</a> · <a href="gilts-hub.html">Gilts hub</a> · <a href="gilts.html">Gilts, explained</a> · <a href="what-is-a-gilt.html">What is a gilt?</a> · <a href="gilts-cgt-and-coupon-tax.html">Why the gain is free of CGT but the coupon is taxed</a> · <a href="how-to-buy-gilts.html">How to buy gilts</a>',
)

# ---- Gilt ladder calculator ----
_G39_YEARS = sorted({int(g["maturity"][:4]) for g in _G39_LIVE})
_G39_ALLY = list(range(_G39_YEARS[0], _G39_YEARS[-1] + 1))
_G39_HAS = set(_G39_YEARS)
_G39_Y1 = _G39_YEARS[0]
_G39_Y2 = min(_G39_Y1 + 9, _G39_YEARS[-1])
def _g39_ysel(fid, default):
    return f'<select id="{fid}" aria-describedby="{fid}-h">' + "".join(f'<option value="{y}"{" selected" if y == default else ""}>{y}{"" if y in _G39_HAS else " (no gilt matures)"}</option>' for y in _G39_ALLY) + "</select>"
_g39_gl_form = "\n".join([
    _g39_f("gl-mode", "How to build the ladder", '<select id="gl-mode" aria-describedby="gl-mode-h"><option value="even" selected>Split my money evenly across the years</option><option value="level">Spread my money so each year pays back about the same</option><option value="need">Start from the cash I want each year</option></select>', "Each year one gilt repays. Coupons from the later gilts add to the earlier years."),
    _g39_f("gl-amt", "Total to invest (£)", '<input id="gl-amt" type="number" step="100" min="1" inputmode="decimal" aria-describedby="gl-amt-h" value="100000">', "Including accrued interest and any dealing charges.", wid="gl-amt-w"),
    _g39_f("gl-need", "Cash you want each year, before tax (£)", '<input id="gl-need" type="number" step="100" min="1" inputmode="decimal" aria-describedby="gl-need-h" value="10000">', "Repayments plus coupons, in each year a gilt repays.", wid="gl-need-w"),
    _g39_f("gl-first", "First gilt repays in", _g39_ysel("gl-first", _G39_Y1), ""),
    _g39_f("gl-last", "Last gilt repays in", _g39_ysel("gl-last", _G39_Y2), "One rung for each year in between."),
    _g39_f("gl-band", "Your tax rate on savings interest", _g39_band_sel("gl-band"), "Coupons are taxed as savings income. Pick 0% inside an ISA or SIPP."),
    '<div class="gl-rungs" role="group" aria-labelledby="gl-rungs-t"><p class="gl-rungs-t" id="gl-rungs-t">The gilt for each year</p><p class="cp-hint" id="gl-rungs-h"></p><div id="gl-rungs"></div></div>',
    '<details class="cp-adv"><summary>More options</summary>',
    _g39_f("gl-psa", "Savings allowance left each tax year (£)", '<input id="gl-psa" type="number" step="1" min="0" inputmode="decimal" aria-describedby="gl-psa-h" value="0">', "The Personal Savings Allowance is £1,000 (basic rate) or £500 (higher rate). Enter what's left after your other interest."),
    _g39_f("gl-fee", "Dealing charge per gilt (£)", '<input id="gl-fee" type="number" step="0.01" min="0" inputmode="decimal" aria-describedby="gl-fee-h" value="0">', "A one-off charge for each gilt you buy."),
    _g39_f("gl-ais", "Accrued Income Scheme", '<select id="gl-ais" aria-describedby="gl-ais-h"><option value="auto" selected>Work it out from the nominal here</option><option value="yes">It applies to me</option><option value="no">It doesn\'t apply to me</option></select>', "It applies if all your gilts and other securities add up to more than £5,000 nominal. It changes how the accrued interest is taxed."),
    "</details>",
])
_g39_page(
    "calculators/gilt-ladder.html",
    "Gilt Ladder Calculator UK – MoneyBySharma",
    "Build a UK gilt ladder from the DMO list of gilts in issue: one gilt repaying each year, the cash you get back year by year, and the yield before and after tax. Illustration only, not advice.",
    "Gilt ladder calculator",
    "Spread money across gilts that repay in different years. See the cash that comes back each year, before and after tax.",
    "giltladder",
    "A gilt ladder holds one gilt repaying in each year you choose. Every year one gilt repays, so part of your money comes back, along with the coupons from the gilts still running.",
    f"Gilt list: DMO, close of business {_G39_COB}. Prices filled in: Hargreaves Lansdown, checked {_G39_PCHK}, not live. Tax: 2026/27 rates, checked {_G39_TAX_CHK}.",
    _g39_gl_form,
    "Yield after tax, whole ladder",
    "Cash back each year",
    ("Worth knowing.", "If you need to sell a gilt before it repays, you get the market price on the day, which could be less than you paid. Rates on offer when each gilt repays may be higher or lower than today's."),
    "Year by year: coupons, tax at your rate, the gilts repaid and what you'd keep. Calendar years; tax is worked out by tax year.",
    ["You buy every gilt now, and the purchases settle on the next working day (bank holidays aren't skipped).",
     "Each gilt is held until it repays £100 for each £100 nominal. Nothing is reinvested.",
     "\u201cSplit evenly\u201d puts the same amount into each gilt. \u201cAbout the same each year\u201d and \u201cthe cash I want\u201d size each gilt so the repayment plus all coupons received that calendar year come to the same amount before tax. Years with no gilt get coupons only.",
     "You pay the clean price plus accrued interest. If a gilt is in its ex-dividend period, you don't get its next coupon and the accrued interest is taken off instead.",
     "Each coupon is taxed at your rate in the tax year it's paid, after any savings allowance you enter (shared across all the gilts). The gain to £100 isn't taxed.",
     "Yields for the whole ladder are yearly rates worked out from every payment and its date. The equivalent savings rate divides the yield after tax by (1 minus your average tax rate).",
     "Nominal amounts are rounded down to the nearest penny. Real dealing minimums and charges vary by broker.",
     "The Accrued Income Scheme applies if all your securities add up to more than £5,000 nominal. We check only the ladder's total, unless you change it under More options. When it applies, the accrued interest paid on each gilt comes off its first coupon before tax.",
     "Inflation and account fees aren't modelled."],
    f'''<p>A ladder spreads money across gilts that repay in different years. Each year a gilt repays, so you can spend that money or decide again what to do with it, rather than relying on selling at whatever the price is on the day. This calculator builds the ladder from the Debt Management Office's list of conventional gilts in issue.</p>
<p>For each year it fills in the first gilt to repay in that year, with a price snapshot from {_G39_PCHK}. That's a starting point, not a recommendation. Change the gilt in any year, or type in today's price from your broker. To look at one gilt in more detail, use the <a href="calculators/gilt-calculator.html">gilt calculator</a>.</p>''',
    '<a href="calculators/gilt-calculator.html">Gilt calculator</a> · <a href="calculators/gilt-vs-savings.html">Gilt vs savings calculator</a> · <a href="gilts-hub.html">Gilts hub</a> · <a href="gilts.html">Gilts, explained</a> · <a href="gilts-cgt-and-coupon-tax.html">Why the gain is free of CGT but the coupon is taxed</a> · <a href="how-to-buy-gilts.html">How to buy gilts</a>',
)

# Join the calculators index, straight after "Gilt vs savings"
_g39_at = next((i + 1 for i, it in enumerate(_C32_INDEX_ITEMS) if it[0] == "calculators/gilt-vs-savings.html"), len(_C32_INDEX_ITEMS))
_C32_INDEX_ITEMS[_g39_at:_g39_at] = [
    ("calculators/gilt-calculator.html", "Gilt calculator", "Pick a UK gilt and see its coupons, the gain at maturity, and the yield before and after tax.", "giltcalc"),
    ("calculators/gilt-ladder.html", "Gilt ladder", "Spread money across gilts that repay in different years, and see the cash back each year after tax.", "giltladder"),
]
_CP_CHART["giltcalc"] = ("line", "Money-back line")
_CP_CHART["giltladder"] = ("bars", "Bars by year")
print("gilt calculators:", len(_G39_LIVE), "gilts, prices checked", _G39_PCHK, "| default gilt", _G39_DEF["name"])
