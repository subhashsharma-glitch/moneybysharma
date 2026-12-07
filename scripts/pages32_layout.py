# Calculator page layout (exec'd by pages32.py). Builds the standalone calculator pages in the "short answer → inputs →
# headline result → chart → table → assumptions" layout. Input controls (ids, defaults, options), labels and the guide's
# own source notes are copied from the guide's calculator block, so figures stay in one place and the sums are unchanged.
# The sums run in assets/calc-pro.js using calc.js (and calc-ui7.js for take-home pay). Charts are inline SVG drawn there.
import html as _cp_html
_CP_REVIEWED = "7 December 2026"

def _cp_ctl(block, fid, adv=False, hint="", noq=False):
    lab = _c32_re.search(rf'<label for="{fid}">(.*?)</label>', block, _c32_re.S)
    ctl = _c32_re.search(rf'<input id="{fid}"[^>]*>|<select id="{fid}".*?</select>', block, _c32_re.S)
    assert lab and ctl, f"calculator field {fid} not found in guide block"
    c = ctl.group(0)
    tag = "<input" if c.startswith("<input") else "<select"
    extra = f' aria-describedby="{fid}-h"' if hint else ""
    if noq: extra += " data-noq"
    c = c.replace(f'{tag} id="{fid}"', f'{tag} id="{fid}"{extra}', 1)
    h = f'<p class="cp-hint" id="{fid}-h">{hint}</p>' if hint else ""
    return adv, f'<div class="cp-f"><label for="{fid}">{lab.group(1)}</label>{h}{c}</div>'

def _cp_grab(block, pat):
    m = _c32_re.search(pat, block, _c32_re.S)
    assert m, f"note not found: {pat}"
    return m.group(0)

def _cp_render(spec, block, intro):
    f = [_cp_ctl(block, *x) if isinstance(x, tuple) else _cp_ctl(block, x) for x in spec["fields"]]
    main = "\n".join(h for a, h in f if not a)
    adv = "\n".join(h for a, h in f if a)
    notes_in = "".join(f'<div class="cp-note-in">{_cp_grab(block, p)}</div>' for p in spec.get("notes_in", ()))
    notes_out = "".join(_cp_grab(block, p) for p in spec.get("notes_out", ()))
    data = "".join(_cp_grab(block, p) for p in spec.get("data", ()))
    if spec["key"] == "gilt":
        adv += '\n<p class="hint" id="gilt-src"></p>'
    figs = spec["figs"]
    if "{CHK}" in figs:
        m = _c32_re.search(r'Ofgem, [^)]*?checked (\d{1,2} [A-Z][a-z]+ \d{4})', block)
        figs = figs.replace("{CHK}", m.group(1)) if m else figs.split(" Price-cap reference")[0]
    advh = f'<details class="cp-adv"><summary>{spec.get("adv_label","More options")}</summary>\n{adv}\n</details>' if adv else ""
    assume = "".join(f"<li>{a}</li>" for a in spec["assume"])
    intro = intro.replace("This is the same calculator as on our", "It uses the same sums as the calculator on our").replace("This is the same tool as on our", "It uses the same sums as the tool on our").replace("This is the same calculator as in", "It uses the same sums as the calculator in")
    extra = '<p class="hint" id="cp-extra"></p>' if spec.get("extra") else ""
    gilts = ' data-gilts="../data/gilts.json"' if spec["key"] == "gilt" else ""
    return f'''
<section class="cp" id="calc" data-cp="{spec["key"]}"{gilts} aria-label="{_cp_html.escape(spec["h1"])}">
<div class="cp-short"><h2>Short answer</h2><p>{spec["short"]}</p><p><strong>Worked example:</strong> <span id="cp-short-ex">Turn on JavaScript to see the worked example and use the calculator.</span></p></div>
<p class="cp-figs"><span>{figs}</span></p>
<div class="cp-grid">
<form id="cp-form" class="cp-in" novalidate aria-labelledby="cp-in-h"><h2 id="cp-in-h">Your figures</h2>
{notes_in}{main}
{advh}
<div class="cp-btns"><button class="btn" type="submit">Calculate</button><button class="btn btn-alt" type="reset">Reset</button></div>
</form>
<div class="cp-out" id="cp-results"><h2 class="sr">Your result</h2>
<div aria-live="polite"><p class="cp-label">{spec["head_label"]}</p><div id="cp-head"><span class="cp-head-na">–</span></div><p id="cp-sub"></p></div>
<div class="cp-cards" id="cp-cards"></div>{extra}
<h3 id="cp-chart-h">{spec["chart"]}</h3><div class="cp-chart" id="cp-chart" aria-describedby="cp-chart-desc"></div><ul class="cp-legend" id="cp-legend" aria-label="Chart key"></ul><p class="sr" id="cp-chart-desc"></p>
<p class="cp-caution"><strong>{spec["caution"][0]}</strong> {spec["caution"][1]}</p>
</div>
</div>
<div class="cp-sec"><h2 id="cp-table-h">The same sums as a table</h2><p class="cp-note">{spec["table"]}</p><div class="table-scroll" id="cp-table"></div></div>
<div class="cp-sec" id="cp-sens"></div>
<div class="cp-sec"><h2>This estimate assumes</h2><ul class="cp-assume">{assume}</ul>{notes_out}</div>
<p class="cp-actions"><a href="#calc" id="cp-copy">Copy a link to this result</a><a href="#calc" id="cp-print">Print this result</a></p><p id="cp-copy-msg" role="status" hidden></p>
{data}
</section>
<div class="cp-sec cp-about"><h2>About this calculator</h2>{intro}</div>
'''

def _cp_hint_date(block, pat, fallback):
    m = _c32_re.search(pat, block, _c32_re.S)
    return m.group(1) if m else fallback

_CP_EX = "Example figures only, not real rates or offers. Change them to your own."
_CP = {
"calculators/compound-interest.html": dict(key="compound", h1="Compound interest calculator",
  short="Compound interest pays interest on the interest already added, so growth builds on itself. Simple interest is paid only on the amount you first put in.",
  figs=f"{_CP_EX} Calculator reviewed {_CP_REVIEWED}.",
  fields=[("gr-amt", False, "The amount you start with."), ("gr-rate", False, "The yearly rate before any tax."), ("gr-years", False, "How long the money stays in."), ("gr-freq", True, "How often the account adds interest. Monthly gives a slightly higher AER.")],
  head_label="With compound interest", chart="How your money grows: compound vs simple interest",
  caution=("Rates can change.", "Most savings rates aren't fixed for ever, so real growth won't be this smooth. Tax may be due on interest above your Personal Savings Allowance."),
  table="Year by year, at your rate, with no deposits or withdrawals.",
  assume=["A fixed interest rate for the whole time.", "No tax on the interest.", "No withdrawals or extra deposits.", "Figures are before any inflation.", "The lower and higher lines are your rate minus and plus 1 percentage point."]),
"calculators/mortgage-repayment.html": dict(key="mortgage", h1="Mortgage repayment calculator",
  short="Your monthly payment depends on the loan, the interest rate and the term. A longer term lowers the payment but usually means more interest overall. Overpaying shortens the term.",
  figs=f"{_CP_EX} Calculator reviewed {_CP_REVIEWED}.",
  fields=[("mort-amt", False, "How much you borrow."), ("mort-rate", False, "The yearly rate on your deal."), ("mort-years", False, "How long the mortgage lasts."), ("mort-type", False, "Repayment clears the loan; interest-only doesn't."), ("mort-over", True, "An extra amount on top of each monthly payment.")],
  adv_label="Overpayments", head_label="Monthly payment", chart="Outstanding balance by year",
  caution=("Deals end and rates change.", "When a fixed or tracker deal ends your payment will change, so treat this as a guide, not your actual payments."),
  table="Year by year: the interest you pay, how much of the loan you repay, and what's left.",
  assume=["The rate stays the same for the whole term (in reality deals end and rates change).", "Interest is calculated monthly at one-twelfth of the annual rate.", "Overpayments are added on top of the monthly payment and reduce the term, not the payment.", "Fees, early repayment charges and overpayment limits (often 10% a year) are ignored.", "For interest-only, the loan must be repaid in full at the end of the term."]),
"calculators/take-home-pay.html": dict(key="takehome", h1="Take-home pay calculator",
  short="Take-home pay is your gross pay minus Income Tax, National Insurance, your pension contribution and any student loan repayment.",
  figs=f"Tax figures: 2026/27 tax year, England, Wales and Northern Ireland. Figures checked {CHECKED}.",
  fields=[("tp-sal", False, "Your pay before anything is taken off."), ("tp-pen", False, "What you pay in, as a % of qualifying earnings."), ("tp-plan", False, "The plan shown on your payslip or loan statement."), ("tp-scheme", True, "Ask your employer if you're not sure. Relief at source is common.")],
  adv_label="Pension scheme type", head_label="Take-home pay", chart="Where your monthly pay goes",
  caution=("Your payslip can differ.", "A different tax code, benefits, salary sacrifice, bonuses or Scottish rates will change the figures."),
  table="Your monthly payslip, and the same over a year.",
  assume=["England, Wales or Northern Ireland tax bands.", "Tax code 1257L with no other income, benefits or allowances.", "Steady monthly pay for the whole year.", "NI category A.", "You're in the pension scheme and the employer pays 3% of qualifying earnings.", "It doesn't include higher-rate pension relief claimed through a tax return, salary sacrifice, Scottish rates or tax-year part-years."]),
"calculators/platform-fees.html": dict(key="fees", h1="Platform fees calculator",
  short="A percentage fee grows as your pot grows, while a flat fee stays the same in pounds. Which costs less depends on the size of your pot and how it grows.",
  figs=f"{_CP_EX} Calculator reviewed {_CP_REVIEWED}.",
  fields=[("fee-start", False, "A single lump sum invested at the start."), ("fee-years", False, "How long you stay invested."), ("fee-growth", False, "An assumption, not a forecast."), ("fee-pct", False, "A yearly fee charged as a % of the pot."), ("fee-flat", False, "A fixed yearly fee in pounds.")],
  head_label="Your pot with the percentage fee", chart="Your pot over time, with and without fees",
  caution=("Growth isn't steady.", "Real returns go up and down and can be negative, but fees are taken every year. Your capital is at risk."),
  table="Year by year, with no platform fee, the percentage fee and the flat fee.",
  assume=["A single lump sum, with no further contributions or withdrawals.", "Growth compounds once a year at a steady rate (real returns vary and can be negative).", "The percentage fee is taken on the year-end value.", "The flat fee is taken at each year end.", "Fund charges, dealing costs, inflation and tax are ignored."]),
"calculators/pension-start-age.html": dict(key="pension", h1="Pension start age calculator",
  short="The earlier you start, the longer your contributions have to grow. Charges and inflation both reduce what the pot is worth by 67.",
  figs=f"{_CP_EX} Calculator reviewed {_CP_REVIEWED}.",
  fields=[("pen-start", False, "The age you start paying in."), ("pen-monthly", False, "Including tax relief, paid until 67."), ("pen-growth", False, "An assumption, not a forecast."), ("pen-fee", True, "Platform and fund charges together."), ("pen-infl", True, "Used to show the pot in today's money.")],
  adv_label="Charges and inflation", head_label="Pension pot at 67", chart="Your pot by age: lower, middle and higher growth",
  caution=("Growth isn't steady.", "Investments can fall as well as rise, and you may get back less than you pay in. Your capital is at risk."),
  table="Age by age, with your growth, charges and inflation.",
  assume=["Contributions are paid at the end of each month and include tax relief.", "Growth and charges compound monthly at a steady rate: (1 + growth) × (1 − charges) a year.", "\u201cToday's money\u201d divides by inflation over the years saved.", "Contributions don't rise.", "Tax on withdrawal is ignored.", "The lower and higher lines are your growth rate minus and plus 2 percentage points."]),
"calculators/gilt-vs-savings.html": dict(key="gilt", h1="Gilt vs savings calculator", extra=True,
  short="A gilt held to maturity repays £100 for each £100 nominal. That gain is free of Capital Gains Tax, but the coupons are taxed, so a low-coupon gilt can match a higher savings rate after tax.",
  figs=f"Gilt list and example from DMO data, close of business {d(GI['closeOfBusiness'])}. Tax rates for 2026/27, plus the savings rates announced for 2027/28.",
  fields=[("gilt-pick", True, "Fills in the coupon and maturity date.", True), ("gilt-price", False, "The price per £100 nominal, before accrued interest."), ("gilt-coupon", False, "The yearly interest per £100 nominal, paid in two halves."), ("gilt-mat", False, "When the gilt repays £100."), ("gilt-band", False, "The rate you pay on savings interest.")],
  notes_out=(r'<p class="hint"><strong>How it works:</strong>.*?</p>',),
  adv_label="Pick a gilt in issue", head_label="Equivalent gross savings rate (AER)", chart="Net yield and equivalent savings rate, by tax rate",
  caution=("Prices move every day.", "If you sell before maturity you get the market price, which could be lower than you paid. This is not a recommendation to buy."),
  table="Each coupon until maturity, per £100 nominal, and what you keep after tax at your rate.",
  assume=["You buy today and hold to maturity.", "You pay the clean price plus accrued interest (the dirty price).", "Each coupon is taxed at your chosen rate, and the gain to £100 is untaxed (CGT-exempt).", "Ex-dividend periods, dealing costs and the Accrued Income Scheme aren't modelled."]),
"calculators/balance-transfer.html": dict(key="bt", h1="Balance transfer calculator",
  short="A balance transfer can cut the interest you pay, but there's usually a one-off fee. It only helps if the interest you'd avoid is more than the fee.",
  figs=f"{_CP_EX} Calculator reviewed {_CP_REVIEWED}.",
  fields=[("bt-bal", False, "What you owe on your current card."), ("bt-apr", False, "From your statement."), ("bt-fee", False, "Charged once, as a % of the balance moved."), ("bt-months", False, "How long the 0% offer lasts."), ("bt-pay", False, "The same payment on either card.")],
  head_label="Difference (interest minus fee)", chart="Balance by month: current card vs 0% transfer",
  caution=("Check the terms.", "A late or missed payment can end some 0% offers early, and anything left when the offer ends is charged at the card's normal rate."),
  table="Month by month, making the same payment on either card.",
  assume=["Your current card's APR stays the same and is charged monthly.", "No new spending goes on either card.", "You're accepted for the full transfer.", "The fee is added to the new balance.", "Your actual offer, fee and 0% period depend on the lender's assessment of you."]),
"calculators/annuity-income.html": dict(key="annuity", h1="Annuity income calculator",
  short="An annuity turns part or all of your pension pot into a guaranteed income for life. What you get depends on your age, the type you choose and current rates.",
  figs=f"Reference rates: Hargreaves Lansdown annuity rate table, quotes dated {AN_QD}, checked {AN_CHK}.",
  fields=[("an-pot", False, "Your total pension pot."), ("an-age", False, "Your age when you buy."), ("an-life", False, "Joint life keeps paying your partner."), ("an-esc", False, "Rising income starts lower."), ("an-g", True, "Keeps paying for a set time even if you die early."), ("an-tfc", True, "Taking cash first leaves less to buy income.")],
  adv_label="Guarantee and tax-free cash", head_label="Estimated income per year (before tax)", chart="Estimated yearly income at each published age",
  notes_out=(r'<p class="src">Reference rates:.*?</p>',), data=(r'<script type="application/json" id="an-data">.*?</script>',),
  caution=("This is not a quote.", "Rates change often, and your own quote depends on your health, postcode and provider. It is likely to be lower for small pots."),
  table="Step by step, from your pot to the yearly and monthly income.",
  assume=["The published figure for the nearest age at or below yours.", "That figure is applied in proportion to the amount you'd use.", "Tax-free cash is 25% of the pot, up to the Lump Sum Allowance of £268,275.", "Nothing the source doesn't publish is adjusted for, so other combinations show \u201cnot available\u201d."]),
"calculators/ev-charging.html": dict(key="ev", h1="EV charging cost calculator",
  short="Your cost per mile is the price of electricity divided by the miles you get from each kWh, so where you charge, and at what rate, makes the biggest difference.",
  figs="Home and public rates are examples. Price-cap reference: Ofgem, checked {CHK}.",
  fields=[("ev-miles", False, "Roughly how far you drive in a year."), ("ev-eff", False, "Your car's average; lower in winter."), ("ev-home", False, "Your home tariff's rate."), ("ev-public", False, "What you pay at public chargers."), ("ev-share", False, "How much of your charging is done at home.")],
  notes_in=(r'<p class="hint">Example defaults:.*?</p>',),
  head_label="Charging cost per year", chart="Yearly cost by share of charging done at home",
  caution=("Real costs are a little higher.", "Charging losses aren't included, and efficiency falls in cold weather and at motorway speeds."),
  table="Step by step, for a year.",
  assume=["Charging losses (often several per cent) are ignored, so real costs will be a little higher.", "Your efficiency stays the same all year.", "Insurance, servicing, tax and depreciation aren't included."]),
"calculators/home-battery.html": dict(key="battery", h1="Home battery payback calculator",
  short="A battery saves money by storing cheap-rate electricity and using it instead of peak-rate electricity. Payback is how long those savings take to cover the installed cost.",
  figs="Cheap rate and efficiency are examples. Price-cap reference: Ofgem, checked {CHK}.",
  fields=[("bat-kwh", False, "The capacity you can actually use."), ("bat-cheap", False, "Your off-peak rate."), ("bat-peak", False, "The rate you'd otherwise pay."), ("bat-cycles", False, "How many full charge and discharge cycles a year."), ("bat-cost", False, "Your quote, including fitting."), ("bat-eff", True, "Energy you get back for each kWh stored."), ("bat-life", True, "How long you expect it to last."), ("bat-degr", True, "How much capacity it loses each year.")],
  notes_in=(r'<p class="hint">Defaults:.*?</p>',),
  adv_label="Efficiency, lifespan and wear", head_label="Payback (with degradation)", chart="Total saved vs installed cost",
  caution=("Tariffs change.", "If the gap between your cheap and peak rates narrows, the saving shrinks and payback takes longer."),
  table="Year by year, with the capacity loss you entered.",
  assume=["Each cycle fully charges at the cheap rate (energy bought = capacity ÷ efficiency) and fully discharges into your own use at the peak rate.", "You have enough peak-time demand to use it.", "Battery capacity falls each year by the degradation rate.", "Tariffs stay the same.", "Standing charges, tariff changes, maintenance, inverter replacement and the time value of money are ignored."]),
"calculators/inflation-and-cash.html": dict(key="inflation", h1="Inflation and cash calculator",
  short="If prices rise faster than the interest on your savings, your money buys less each year, even if the number in the account goes up.",
  figs=f"The latest UK CPI figure used on this site is {_c32_cpi_txt}. The defaults are examples. Calculator reviewed {_CP_REVIEWED}.",
  fields=[("rv-amt", False, "The cash you have today."), ("rv-infl", False, "How fast prices rise each year."), ("rv-rate", False, "The interest your cash earns."), ("rv-years", False, "How far ahead to look.")],
  head_label="Real value (today's money)", chart="What your money buys over time",
  caution=("Inflation isn't steady.", "It changes from year to year, so treat these as examples, not a forecast."),
  table="Year by year, in pounds and in today's money.",
  assume=["Steady inflation and interest, compounded yearly.", "Figures are before tax.", "The lower and higher lines are your inflation rate minus and plus 1 percentage point."]),
"calculators/broadband-speed.html": dict(key="speed", h1="Broadband speed calculator",
  short="The speed you need depends on what happens at the same time in your home, not on how many devices you own.",
  figs=f"Planning figures are ours, not official numbers. Calculator reviewed {_CP_REVIEWED}.",
  fields=[("sp-people", False, "Everyone who uses the connection."), ("sp-hd", False, "HD video playing at the same time."), ("sp-uhd", False, "4K video playing at the same time."), ("sp-calls", False, "Video calls at the same time."), ("sp-games", False, "Online games at the same time.")],
  head_label="Speed to look for", chart="What makes up the speed",
  caution=("This is a rough guide.", "Real needs vary by service, device and Wi-Fi coverage. Check what's available at your address before choosing."),
  table="Step by step.",
  assume=["HD stream 5 Mbps, 4K stream 25 Mbps, video call 3 Mbps, online gaming 3 Mbps (our planning figures, not official numbers).", "Plus 1 Mbps per person for browsing, messages and background updates.", "Then 50% headroom for peaks and Wi-Fi losses.", "Big downloads (such as games) just finish faster on faster connections."]),
}
# Thumbnail for each calculator on the index (decorative)
_CP_PIC = {
 "line": '<svg viewBox="0 0 120 50" aria-hidden="true"><path d="M6 44 L40 36 L72 24 L114 6" fill="none" stroke="#0f4c45" stroke-width="3" stroke-linecap="round"/><path d="M6 44 L40 40 L72 34 L114 26" fill="none" stroke="#d9822b" stroke-width="2.4" stroke-dasharray="5 4" stroke-linecap="round"/></svg>',
 "down": '<svg viewBox="0 0 120 50" aria-hidden="true"><path d="M6 6 C40 10 80 24 114 44" fill="none" stroke="#0f4c45" stroke-width="3" stroke-linecap="round"/><path d="M6 6 C30 12 60 30 84 44" fill="none" stroke="#d9822b" stroke-width="2.4" stroke-dasharray="5 4" stroke-linecap="round"/></svg>',
 "bars": '<svg viewBox="0 0 120 50" aria-hidden="true"><rect x="8" y="30" width="16" height="16" rx="2" fill="#176b60"/><rect x="31" y="22" width="16" height="24" rx="2" fill="#176b60"/><rect x="54" y="14" width="16" height="32" rx="2" fill="#d9822b"/><rect x="77" y="10" width="16" height="36" rx="2" fill="#176b60"/><rect x="100" y="4" width="14" height="42" rx="2" fill="#176b60"/></svg>',
 "stack": '<svg viewBox="0 0 120 50" aria-hidden="true"><rect x="4" y="16" width="62" height="20" fill="#0f4c45"/><rect x="66" y="16" width="22" height="20" fill="#d9822b"/><rect x="88" y="16" width="12" height="20" fill="#b98a1e"/><rect x="100" y="16" width="16" height="20" fill="#7fb3a9"/></svg>',
}
_CP_CHART = {"compound": ("line", "Line chart"), "mortgage": ("down", "Balance line"), "takehome": ("stack", "Pay split bar"), "fees": ("line", "Line chart"), "pension": ("line", "Scenario lines"),
 "gilt": ("bars", "Bars by tax rate"), "bt": ("down", "Balance lines"), "annuity": ("bars", "Bars by age"), "ev": ("bars", "Bars by home share"), "battery": ("line", "Payback line"), "inflation": ("down", "Real value lines"), "speed": ("stack", "Speed split bar")}
