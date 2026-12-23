# pages43.py – Weekly topics Weeks 13–24 draft pages (exec'd from build.py). Weeks 16–24 added 23 December 2026.
#   Week 13 (Sun 24 Jan 2027): opportunity-cost.html – Opportunity cost
#   Week 14 (Sun 31 Jan 2027): inflation.html – Inflation: why cash on its own slowly shrinks
#   Week 15 (Sun 7 Feb 2027):  cutting-costs.html – Small cuts, big difference
# W1324_LIVE = False -> PREVIEW: noindex, nofollow + visible preview banner, kept out of sitemap.xml and site search,
#   and weekly-topics.html keeps "Page coming soon" for these three (see _wt_file in pages20.py).
#   Set W1324_LIVE = True (in build.py) to publish: banner and noindex removed, pages join the sitemap and search,
#   and weekly-topics.html links them automatically. Nothing is added to the main menu either way.
# Official figures checked 23 December 2026: ONS CPI 3.6% (12 months to November 2026, released 16 December 2026);
#   Bank of England Bank Rate 4% (held 17 December 2026; next decision 4 February 2027); inflation target 2%.
_W_LIVE = globals().get("W1324_LIVE", False)
_W_CHK = "23 December 2026"
_W_FILES = {
 "opportunity-cost.html": ("Week 13", "Sun 24 Jan 2027"),
 "inflation.html": ("Week 14", "Sun 31 Jan 2027"),
 "cutting-costs.html": ("Week 15", "Sun 7 Feb 2027"),
}
_ONS_CPI = "https://www.ons.gov.uk/economy/inflationandpriceindices/timeseries/d7g7/mm23"
_ONS_BUL = "https://www.ons.gov.uk/economy/inflationandpriceindices/bulletins/consumerpriceinflation/november2026"
_BOE_RATE = "https://www.bankofengland.co.uk/monetary-policy/the-interest-rate-bank-rate"
_BOE_INFL = "https://www.bankofengland.co.uk/monetary-policy/inflation"
_UNIT = "https://www.gov.uk/government/publications/unit-pricing-information-for-consumers/unit-pricing-information-for-consumers"
_OFCOM_END = "https://www.ofcom.org.uk/phones-and-broadband/service-quality/companies-must-tell-customers-about-their-best-deals"

def _w_banner(fn):
    if _W_LIVE: return ""
    wk, dt = _W_FILES[fn]
    return (f'<div class="wrap"><div class="w1315-banner" role="note" style="background:#e7f2ef;color:#1a1a1a;border-left:5px solid #d9822b;'
            f'border-radius:10px;padding:.7rem 1rem;margin:.85rem 0 0;font-size:.95rem;line-height:1.45">'
            f'<strong style="color:#0f4c45">Preview only (noindex):</strong> Draft for {wk} ({dt}) — not live yet.</div></div>')

def _w_toc(items):
    return '<aside><div class="card toc"><h3>On this page</h3>' + "".join(f'<a href="#{i}">{t}</a>' for i, t in items) + '<a href="#sources">Sources</a></div></aside>'

def _w_page(fn, crumb, h1, lead, title, desc, body, toc):
    pages[fn] = page(fn, title, desc, _w_banner(fn) + ph(crumb, h1, lead) + W('<style>#sources+ul a{overflow-wrap:anywhere}</style><div class="cols"><div>\n' + body + '\n</div>' + _w_toc(toc) + '</div>'))

_WK_CRUMB = '<a href="weekly-topics.html">Weekly topics</a>'

# ------------------------------------------------------------------ Week 13: Opportunity cost
_w13 = f'''
<p>Every pound you spend is a pound that can't do something else. That's the whole idea of <strong>opportunity cost</strong>. It isn't a fee anyone charges you. It's simply the most valuable other thing you gave up when you chose to use your money, or your time, in one way rather than another.</p>
<p>Once you start noticing it, everyday choices look a bit different. The question stops being only "Can I afford this?" and becomes "What else could this money do for me?"</p>

<h2 id="what">What opportunity cost means</h2>
<p>Say you have £50 spare this month. You could buy a takeaway and a trip to the cinema, put it towards a bill, add it to your savings, or pay a bit extra off a debt. Whichever you pick, the opportunity cost is the value of the most valuable option you didn't choose.</p>
<ul>
<li><strong>It applies to time as well as money.</strong> An evening spent on one thing is an evening not spent on another.</li>
<li><strong>It's about the most valuable alternative</strong>, not every option. You can't do everything, so you compare against the strongest alternative.</li>
<li><strong>There's no single right answer.</strong> Enjoying your money is part of life. The point is to choose on purpose, knowing what you're giving up.</li>
</ul>

<h2 id="compare">Compare choices, not just prices</h2>
<p>A price tag tells you what something costs today. It doesn't tell you what that money could have done instead. Comparing choices means looking at both sides:</p>
<ol>
<li><strong>What do I get?</strong> The enjoyment, usefulness or convenience of the thing.</li>
<li><strong>What do I give up?</strong> The most valuable other use of the same money: clearing an expensive debt, building savings, or reaching a goal sooner.</li>
<li><strong>Is it a one-off or a habit?</strong> A one-off treat is easy to weigh up. A small daily habit is where opportunity cost quietly grows.</li>
</ol>

<h2 id="coffee">A small habit, added up</h2>
<p>Our <a href="budgeting-emergency-fund.html#leaks">budgeting and emergency fund guide</a> uses this illustration: a £4 coffee five days a week is £4 × 5 × 52 = <strong>£1,040 a year</strong>.</p>
<div class="note"><p style="margin:0"><strong>£4 × 5 days × 52 weeks = £1,040 a year.</strong> It's only an illustration. Your own habit might be lunches out, a subscription you've forgotten, or delivery fees.</p></div>
<p>Nobody is saying you shouldn't enjoy a coffee. The useful step is to see the yearly figure, then decide whether that money is doing what you'd most like it to do.</p>

<h2 id="example">Worked example: three uses for £1,040 a year</h2>
<p>Here's the same £1,040 looked at three ways. <strong>These are worked examples with made-up rates, not promises or recommendations.</strong> Real interest rates, fees and tax depend on your own situation and change over time.</p>
<table><thead><tr><th>Choice</th><th>Example assumption</th><th>What £1,040 does in a year</th></tr></thead><tbody>
<tr><td><strong>A. Keep spending it</strong> on the habit</td><td>No change</td><td>You enjoy the habit. Nothing is saved or paid off, and the money can't also be used elsewhere.</td></tr>
<tr><td><strong>B. Put it towards expensive debt</strong></td><td>Debt charging 20% a year (example rate)</td><td>Clearing £1,040 of debt avoids roughly £1,040 × 20% = <strong>£208</strong> of interest over the next year.</td></tr>
<tr><td><strong>C. Save it</strong></td><td>Savings paying 4% a year (example rate), before any tax</td><td>After a year you'd have about £1,040 × 1.04 = <strong>£1,081.60</strong>, so about <strong>£41.60</strong> of interest.</td></tr>
</tbody></table>
<p>In this example, the opportunity cost of choice A is biggest when the strongest alternative is clearing expensive debt (about £208 of interest avoided), and smaller when the strongest alternative is saving (about £41.60 of interest). That's why the same £1,040 can matter very differently depending on your situation. If you have costly debt, paying it down is often the most valuable use of spare money. If you have no expensive debt, saving towards a goal or an emergency fund may be.</p>
<p>Over several years the gap grows, because interest builds on interest. See <a href="power-of-compounding.html">the power of compounding</a>, or try your own figures in the <a href="calculators/compound-interest.html">compound interest calculator</a>.</p>

<h2 id="use">How to use it in everyday decisions</h2>
<ul>
<li><strong>Turn habits into yearly amounts.</strong> Multiply a weekly cost by 52, or a monthly cost by 12, so small spends are easier to compare.</li>
<li><strong>Ask "what else?"</strong> before a bigger purchase: what would this money do if I saved it or used it to clear debt?</li>
<li><strong>Give treats a place in your budget.</strong> Planning for them means you can enjoy them without guilt. See <a href="budgeting-emergency-fund.html">budgeting and an emergency fund</a>.</li>
<li><strong>Think about time too.</strong> Sometimes paying a little more saves hours; sometimes doing it yourself saves money. Both are valid, as long as you choose knowingly.</li>
</ul>

<h2 id="bottom">The bottom line</h2>
<p>Opportunity cost is a simple habit of mind: every pound has more than one possible job. Compare choices, not just prices, and you'll find it easier to spend on what matters to you and keep more for your goals.</p>

<h2 id="sources">Sources</h2>
<ul>
<li>MoneyBySharma – <a href="budgeting-emergency-fund.html#leaks">Budgeting and an emergency fund</a>: "A £4 coffee five days a week is £4 × 5 × 52 = £1,040 a year (illustration)".</li>
<li>The 20% debt rate and 4% savings rate in the worked example are <strong>example figures chosen for illustration</strong>, not quoted rates.</li>
</ul>
<p>Related guides: <a href="budgeting-emergency-fund.html">Budgeting and an emergency fund</a> · <a href="power-of-compounding.html">The power of compounding</a> · <a href="calculators/compound-interest.html">Compound interest calculator</a> · <a href="weekly-topics.html">All weekly topics</a></p>
<p><em>Information only — not financial advice.</em></p>
'''
_w_page("opportunity-cost.html", f'{_WK_CRUMB} › Week 13', "Opportunity cost: every pound has more than one job",
  "Why every pound you spend is a pound that can't do something else, and how to compare choices, not just prices. Information only — not financial advice.",
  "Opportunity Cost Explained in Plain English (UK) – MoneyBySharma",
  "Opportunity cost in plain English: every pound you spend is a pound that can't do something else. Compare choices, not just prices, with a simple £1,040-a-year worked example.",
  _w13, [("what","What opportunity cost means"),("compare","Compare choices, not just prices"),("coffee","A small habit, added up"),("example","Worked example: three uses for £1,040"),("use","Using it in everyday decisions"),("bottom","The bottom line")])

# ------------------------------------------------------------------ Week 14: Inflation
_w14 = f'''
<p>Money sitting still isn't really sitting still. If prices rise faster than your savings grow, the same pounds buy a little less each year. This page is a plain-English introduction to <strong>inflation</strong> for beginners. For the longer story, including a 100-year chart, see <a href="cash-vs-inflation.html">Cash vs inflation</a>. To try your own numbers, use the <a href="calculators/inflation-and-cash.html">inflation and cash calculator</a>.</p>

<div class="card feature" style="margin:0 0 1.5rem"><h2 style="margin-top:0" id="go-deeper">Go deeper</h2>
<p><a href="cash-vs-inflation.html"><strong>Cash vs inflation</strong></a>: why cash alone can lose buying power over time, with the 100-year picture.<br>
<a href="calculators/inflation-and-cash.html"><strong>Inflation and cash calculator</strong></a>: see what your own savings could be worth in today's money.<br>
<a href="savings.html"><strong>Savings</strong></a>: the main types of savings account and how interest is taxed.</p></div>

<h2 id="what">What is inflation?</h2>
<p><strong>Inflation</strong> is the rate at which prices rise over time. If inflation is 3%, something that cost £100 a year ago costs about £103 now. Your money hasn't gone anywhere, but it buys a little less. That's called losing <strong>buying power</strong>.</p>

<h2 id="cpi">What CPI measures</h2>
<p>The main UK measure of inflation is the <strong>Consumer Prices Index (CPI)</strong>, published by the Office for National Statistics (ONS). The ONS tracks the prices of a large "basket" of everyday goods and services, such as food, fuel, clothing and household bills, and works out how much the cost of that basket has changed. The <strong>CPI annual rate</strong> is how much prices have risen compared with the same month a year earlier.</p>
<p>The latest official figure: <strong>CPI rose by 3.6% in the 12 months to November 2026</strong>, unchanged from October (ONS, released 16 December 2026). The next release, for December 2026, is due on 20 January 2027.</p>

<h2 id="target">The 2% target</h2>
<p>The government sets the Bank of England a target of keeping CPI inflation at <strong>2%</strong> a year. The Bank's Monetary Policy Committee uses <strong>Bank Rate</strong>, its main interest rate, to help bring inflation back to that target over time. Bank Rate also affects the interest rates banks and building societies offer on savings and charge on loans.</p>
<p>Right now, inflation is above the target. Bank Rate is <strong>4%</strong>: the Bank held it at 4% on 17 December 2026, and its next decision is due on 4 February 2027 (Bank of England).</p>
<table><thead><tr><th>Figure</th><th>Latest</th><th>Official source</th></tr></thead><tbody>
<tr><td>CPI inflation, 12 months to November 2026</td><td><strong>3.6%</strong></td><td><a href="{_ONS_CPI}">ONS – CPI annual rate (D7G7)</a> (checked {_W_CHK})</td></tr>
<tr><td>Inflation target</td><td><strong>2%</strong></td><td><a href="{_BOE_INFL}">Bank of England – Inflation and the 2% target</a> (checked {_W_CHK})</td></tr>
<tr><td>Bank Rate</td><td><strong>4%</strong></td><td><a href="{_BOE_RATE}">Bank of England – Bank Rate</a> (checked {_W_CHK})</td></tr>
</tbody></table>

<h2 id="real">Real return: your savings rate minus inflation</h2>
<p>The interest rate on your savings is the <strong>nominal</strong> rate. What matters for buying power is the <strong>real</strong> return: roughly your savings rate minus inflation.</p>
<div class="note"><p style="margin:0"><strong>Real return ≈ savings rate − inflation rate.</strong> It's a handy rule of thumb, not an exact calculation, and it doesn't allow for tax on interest.</p></div>
<p><strong>Worked example (illustrative savings rates, not offers):</strong></p>
<table><thead><tr><th>Example account</th><th>Savings rate</th><th>CPI inflation</th><th>Rough real return</th></tr></thead><tbody>
<tr><td>Account paying above inflation</td><td>4.0%</td><td>3.6%</td><td>4.0 − 3.6 = <strong>+0.4%</strong></td></tr>
<tr><td>Account paying below inflation</td><td>1.5%</td><td>3.6%</td><td>1.5 − 3.6 = <strong>−2.1%</strong></td></tr>
<tr><td>Current account paying nothing</td><td>0%</td><td>3.6%</td><td>0 − 3.6 = <strong>−3.6%</strong></td></tr>
</tbody></table>

<h2 id="shrinks">Why cash earning below inflation buys less over time</h2>
<p>Take <strong>£1,000</strong> and assume inflation stays at 3.6% for a year (an assumption, not a forecast):</p>
<ul>
<li>A year later, the same shopping would cost about £1,000 × 1.036 = <strong>£1,036</strong>.</li>
<li>If the £1,000 earned <strong>1.5%</strong>, it would grow to £1,015. That's less than £1,036, so it buys less than before: in today's money, about £1,015 ÷ 1.036 ≈ <strong>£980</strong>.</li>
<li>If it earned <strong>4%</strong>, it would grow to £1,040, slightly more than £1,036: about <strong>£1,004</strong> in today's money.</li>
</ul>
<p>Nobody takes the money away. Prices simply creep up, and cash that doesn't keep pace falls behind a little each year. Over many years, those small gaps add up. To see this with your own amounts, rates and number of years, use the <a href="calculators/inflation-and-cash.html">inflation and cash calculator</a>.</p>

<h2 id="not-never">This isn't "never hold cash"</h2>
<p>Cash still has important jobs, and losing a little buying power can be a fair price for them:</p>
<ul>
<li><strong>Your emergency fund.</strong> Money for surprises, such as a boiler breakdown or a gap in income, needs to be safe and easy to reach, not exposed to ups and downs. See <a href="budgeting-emergency-fund.html#emergency">building an emergency fund</a>.</li>
<li><strong>Short-term goals.</strong> Money you'll need soon, such as for a holiday, a car or a house deposit in the next few years, is usually better kept somewhere stable.</li>
<li><strong>Everyday spending.</strong> Bills and day-to-day costs need to be in an account you can use.</li>
</ul>
<p>The question is less "cash or not?" and more "is my cash earning a fair rate for its job, and is money I won't need for many years just sitting still?" Our <a href="savings.html">savings guide</a> explains easy access, notice and fixed-rate accounts, and <a href="cash-vs-inflation.html">Cash vs inflation</a> looks at longer-term money.</p>

<h2 id="bottom">The bottom line</h2>
<p>Inflation slowly shrinks what cash can buy. Knowing the CPI rate, the 2% target and your own savings rate lets you work out your rough real return, while still keeping cash where cash is the right tool.</p>

<h2 id="sources">Sources</h2>
<ul>
<li>ONS – CPI annual rate, all items (series D7G7): 3.6% in the 12 months to November 2026, released 16 December 2026; next release 20 January 2027: <a href="{_ONS_CPI}">{_ONS_CPI}</a> (checked {_W_CHK})</li>
<li>ONS – Consumer price inflation, UK: November 2026 (statistical bulletin): <a href="{_ONS_BUL}">{_ONS_BUL}</a> (checked {_W_CHK})</li>
<li>Bank of England – Bank Rate 4%, held 17 December 2026; next decision due 4 February 2027; current inflation 3.6%, target 2%: <a href="{_BOE_RATE}">{_BOE_RATE}</a> (checked {_W_CHK})</li>
<li>Bank of England – Inflation and the 2% target: <a href="{_BOE_INFL}">{_BOE_INFL}</a> (checked {_W_CHK})</li>
</ul>
<p>Related: <a href="cash-vs-inflation.html">Cash vs inflation</a> · <a href="calculators/inflation-and-cash.html">Inflation and cash calculator</a> · <a href="savings.html">Savings</a> · <a href="weekly-topics.html">All weekly topics</a></p>
<p><em>Information only — not financial advice.</em></p>
'''
_w_page("inflation.html", f'{_WK_CRUMB} › Week 14', "Inflation: why cash on its own slowly shrinks",
  "A beginner's guide to inflation: what CPI measures, the 2% target, the latest official figure, and why cash earning less than inflation buys less over time. Information only — not financial advice.",
  "Inflation Explained: Why Cash on Its Own Slowly Shrinks (UK) – MoneyBySharma",
  "Inflation in plain English for UK beginners: what CPI measures, the Bank of England's 2% target, the latest ONS figure, and real returns on cash. Information only — not financial advice.",
  _w14, [("go-deeper","Go deeper"),("what","What is inflation?"),("cpi","What CPI measures"),("target","The 2% target"),("real","Real return"),("shrinks","Why cash can buy less"),("not-never","This isn't “never hold cash”"),("bottom","The bottom line")])

# ------------------------------------------------------------------ Week 15: Small cuts, big difference
_w15 = f'''
<p>Saving money doesn't have to mean giving up everything you enjoy. Often the biggest wins come from a few bills that leave your account every month without much thought. Trim those, tidy up the small habits, and the savings repeat month after month.</p>

<h2 id="big">Start with the big recurring bills</h2>
<p>A recurring bill is one you pay again and again, so a saving on it keeps coming back. These four are worth checking first:</p>
<div class="grid g2">
<div class="card"><h3><a href="energy.html">Energy</a></h3><p>Check whether you're on a standard variable tariff or a fix, and compare the unit rates and standing charges, not just the headline. Our energy guide explains how the price cap works.</p></div>
<div class="card"><h3><a href="broadband-phones.html">Broadband and phone</a></h3><p>Check your contract end date. Prices can change when a deal ends, and it's worth checking what speed you actually need before renewing.</p></div>
<div class="card"><h3><a href="insurance-basics.html">Insurance</a></h3><p>Compare renewal prices with last year's, and check you're not paying for cover you don't need. See <a href="insurance-basics.html">insurance basics</a> for the key words.</p></div>
<div class="card"><h3><a href="home-insurance-renewal.html">Home insurance renewal</a></h3><p>Our own story: a renewal that rose about 20%, and how comparing quotes and one phone call cut £160 from the price. Your results will be different.</p></div>
</div>
<ul>
<li><strong>Know your renewal dates.</strong> Put them in your calendar so you can compare before a contract rolls over.</li>
<li><strong>Ask.</strong> A polite call to your current provider, with a comparable quote to hand, can be worth making.</li>
<li><strong>Compare like with like.</strong> Check excesses, contract length, exit fees and what's included, not just the price.</li>
</ul>

<h2 id="subscriptions">Then check subscriptions</h2>
<p>Streaming, apps, memberships and delivery passes can be easy to forget. Once or twice a year, go through your bank statements and list every regular payment. For each one, ask: did I use it recently, and would I sign up for it again today? If not, cancelling or pausing it is a quick win, and you can rejoin later if you miss it. Watch out for trials that turn into paid subscriptions. See the subscriptions section of our <a href="deals.html#subscriptions">deals page</a>.</p>

<h2 id="unit">Compare unit prices, not shelf prices</h2>
<p>The <strong>unit price</strong> is the price per kilo, litre or item. GOV.UK explains that unit prices let you compare different pack sizes, and that the biggest pack isn't always the cheapest per unit. You'll usually find the unit price on the shelf label under the price, or beside the item online. See <a href="deals.html#genuine">how to spot a genuine deal</a>.</p>

<h2 id="loyalty">Understand loyalty prices</h2>
<p>Some shops show a lower price for loyalty scheme members. Loyalty prices usually apply only if you scan or use your card or app each time you shop, and some personalised prices have to be unlocked before you shop. Always check both the regular price and the member price on the label, and compare the unit price with other shops. Our <a href="deals.html#genuine">deals page</a> explains the loyalty price rules in more detail.</p>

<h2 id="example">Worked example: how small cuts add up</h2>
<p><strong>This is an illustration with made-up amounts, not a savings claim.</strong> What you could save depends on your own bills and deals.</p>
<table><thead><tr><th>Example change</th><th>Example saving</th><th>Over a year</th></tr></thead><tbody>
<tr><td>A recurring household bill</td><td>£12 a month</td><td>£144</td></tr>
<tr><td>An unused subscription</td><td>£8 a month</td><td>£96</td></tr>
<tr><td>Switching to better-value pack sizes</td><td>£5 a month</td><td>£60</td></tr>
<tr><td><strong>Total</strong></td><td><strong>£25 a month</strong></td><td><strong>£300</strong></td></tr>
</tbody></table>
<p>Because these are recurring costs, the saving repeats next year too, as long as the cheaper arrangement continues. Money you save can go towards your goals or an emergency fund: see <a href="budgeting-emergency-fund.html#leaks">plug the leaks</a> in our budgeting guide.</p>

<h2 id="habits">Small habits that help</h2>
<ul>
<li>Make a list before you shop, and stick to it.</li>
<li>Check bank statements monthly for anything you don't recognise or no longer use.</li>
<li>Plan for yearly costs, such as insurance, the MOT and Christmas, by saving a little each month.</li>
<li>Review your big bills once a year, even if nothing seems to have changed.</li>
</ul>

<h2 id="bottom">The bottom line</h2>
<p>Start with the big recurring bills, then subscriptions, then everyday shopping habits like unit prices and loyalty prices. Small cuts, repeated every month, can make a big difference over a year.</p>

<h2 id="sources">Sources</h2>
<ul>
<li>GOV.UK – Unit pricing: information for consumers: <a href="{_UNIT}">{_UNIT}</a> (checked {_W_CHK})</li>
<li>MoneyBySharma – <a href="deals.html#genuine">Deals and savings: how to spot a genuine deal</a> (unit prices, loyalty price rules).</li>
<li>MoneyBySharma – <a href="home-insurance-renewal.html">How we cut our home insurance by £160 with one phone call</a> (our own experience in October 2026).</li>
<li>The amounts in the worked example are <strong>illustrative figures</strong>, not typical or promised savings.</li>
</ul>
<p>Related guides: <a href="energy.html">Energy</a> · <a href="broadband-phones.html">Broadband &amp; phones</a> · <a href="insurance-basics.html">Insurance basics</a> · <a href="home-insurance-renewal.html">Home insurance renewal</a> · <a href="deals.html">Deals and savings</a> · <a href="budgeting-emergency-fund.html">Budgeting and an emergency fund</a> · <a href="weekly-topics.html">All weekly topics</a></p>
<p><em>Information only — not financial advice.</em></p>
'''
_w_page("cutting-costs.html", f'{_WK_CRUMB} › Week 15', "Small cuts, big difference",
  "Start with the big recurring bills, then subscriptions, unit prices and loyalty prices. Small savings that repeat every month can add up over a year. Information only — not financial advice.",
  "Small Cuts, Big Difference: Cutting Everyday Costs (UK) – MoneyBySharma",
  "How to cut everyday costs in plain English: start with energy, broadband, insurance and phone bills, then subscriptions, unit prices and loyalty prices.",
  _w15, [("big","Start with the big recurring bills"),("subscriptions","Check subscriptions"),("unit","Compare unit prices"),("loyalty","Understand loyalty prices"),("example","Worked example"),("habits","Small habits that help"),("bottom","The bottom line")])

if False:  # moved to the end of this file so Weeks 16-24 are included
    for _f in _W_FILES:
        PREVIEW_PAGES.add(_f)
        if 'name="robots"' not in pages[_f]:
            pages[_f] = pages[_f].replace('<link rel="icon"', '<meta name="robots" content="noindex, nofollow"><link rel="icon"', 1)
print("weekly topics weeks 13-15:", len(_W_FILES), "pages", "(LIVE)" if _W_LIVE else "(preview, noindex, nofollow)")

# ==================================================================== Weeks 16–24 (added 23 December 2026 on weeks-13-37-preview)
#   16 easy-access-money.html · 17 income-streams.html · 18 money-plan.html · 19 time-in-the-market.html · 20 asset-allocation.html
#   21 investment-fees.html · 22 avoiding-big-losses.html · 23 money-and-emotions.html · 24 get-rich-slowly.html
# Official figures checked 23 December 2026:
#   FSCS deposit protection £120,000 per eligible person, per authorised firm (since 1 December 2025).
#   Trading allowance £1,000 a tax year (GOV.UK). Personal Savings Allowance £1,000 basic / £500 higher / £0 additional rate (GOV.UK).
#   Auto-enrolment minimum contributions: employer 3%, you 5%, total 8% (GOV.UK). ISA allowance £20,000 (2026/27, GOV.UK).
#   Cash ISA limit: the planned cut to £12,000 for under-65s from 6 April 2027 was dropped at Budget 2026; the limit stays £20,000
#   for all savers over 18 (Budget 2026 OOTLAR 2.5; SI 2026/1218, made 18 November 2026, revokes SI 2026/1018).
_W_FILES.update({
 "easy-access-money.html": ("Week 16", "Sun 14 Feb 2027"),
 "income-streams.html": ("Week 17", "Sun 21 Feb 2027"),
 "money-plan.html": ("Week 18", "Sun 28 Feb 2027"),
 "time-in-the-market.html": ("Week 19", "Sun 7 Mar 2027"),
 "asset-allocation.html": ("Week 20", "Sun 14 Mar 2027"),
 "investment-fees.html": ("Week 21", "Sun 21 Mar 2027"),
 "avoiding-big-losses.html": ("Week 22", "Sun 28 Mar 2027"),
 "money-and-emotions.html": ("Week 23", "Sun 4 Apr 2027"),
 "get-rich-slowly.html": ("Week 24", "Sun 11 Apr 2027"),
})
_FSCS = "https://www.fscs.org.uk/what-we-cover/banks-building-societies-credit-unions/deposit-limit/"
_TRADE = "https://www.gov.uk/guidance/tax-free-allowances-on-property-and-trading-income"
_PSA = "https://www.gov.uk/apply-tax-free-interest-on-savings/how-much-is-tax-free"
_AE = "https://www.gov.uk/workplace-pensions/what-you-your-employer-and-the-government-pay"
_ISA = "https://www.gov.uk/individual-savings-accounts"
_OOTLAR = "https://www.gov.uk/government/publications/budget-2026-overview-of-tax-legislation-and-rates-ootlar/budget-2026-overview-of-tax-legislation-and-rates-ootlar"
_SI1218 = "https://www.legislation.gov.uk/uksi/2026/1218/made"
_FCA_HR = "https://www.fca.org.uk/investsmart/high-risk-investments"
_MH_EF = "https://www.moneyhelper.org.uk/en/savings/types-of-savings/emergency-savings-how-much-is-enough"
_MH_SI = "https://www.moneyhelper.org.uk/en/savings/how-to-save/should-i-save-or-invest"
_MH = "https://www.moneyhelper.org.uk/en"
_JPM = "https://am.jpmorgan.com/us/en/asset-management/adv/insights/retirement-insights/guide-to-retirement/"
_C = f"(checked {_W_CHK})"

# ------------------------------------------------------------------ Week 16: Keep money you can get at
_w16 = f'''
<p>Some money has a job that has nothing to do with growing: being there when you need it. A broken boiler, a car repair or a gap in income can arrive without warning. If you can reach some savings quickly, you can deal with the surprise without borrowing. This week is about <strong>keeping money you can get at</strong>.</p>

<h2 id="emergency">How big should an emergency fund be?</h2>
<p>An <strong>emergency fund</strong> is savings kept aside for unexpected costs or a sudden drop in income. MoneyHelper suggests aiming for <strong>3 to 6 months' essential outgoings</strong>. Essential outgoings are the costs you couldn't easily stop, such as rent or mortgage, bills, food and travel to work.</p>
<div class="note"><p style="margin:0"><strong>Example:</strong> if your essential outgoings are £1,200 a month, 3 months is £3,600 and 6 months is £7,200. It's an illustration; your own figure depends on your costs and how steady your income is.</p></div>
<p>If that feels far away, start smaller. Even a modest amount can cover many everyday surprises, and you can build it up over time. See <a href="budgeting-emergency-fund.html#emergency">building an emergency fund</a> in our budgeting guide.</p>

<h2 id="types">Easy access, notice and fixed accounts</h2>
<table><thead><tr><th>Type</th><th>How quickly you can get your money</th><th>Things to check</th></tr></thead><tbody>
<tr><td><strong>Easy access</strong></td><td>Usually straight away, or within a day or so</td><td>Some limit how many withdrawals you can make each year. Rates can change.</td></tr>
<tr><td><strong>Notice</strong></td><td>After a set notice period, such as 30, 60 or 90 days</td><td>Taking money out early may mean losing interest or not being allowed.</td></tr>
<tr><td><strong>Fixed-rate bond</strong></td><td>At the end of a fixed term, such as 1 or 2 years</td><td>Money is usually locked away until the term ends, or early withdrawal isn't allowed or costs interest.</td></tr>
</tbody></table>
<p>For an emergency fund, being able to reach the money matters more than squeezing out a little extra interest, so easy access is usually the natural home for it. Notice and fixed accounts can suit money you know you won't need for a while. Our <a href="savings.html#types">savings guide</a> explains each type in more detail.</p>

<h2 id="aer">What AER means</h2>
<p><strong>AER</strong> stands for <strong>Annual Equivalent Rate</strong>. It's the interest you'd earn over a year once compounding is taken into account, so you can compare accounts that pay interest at different intervals, such as monthly or yearly. When you compare savings accounts, compare the AER, and check whether a rate includes a temporary bonus that will end.</p>

<h2 id="fscs">How your savings are protected</h2>
<p>The <strong>Financial Services Compensation Scheme (FSCS)</strong> protects deposits if a UK-authorised bank, building society or credit union fails. Since 1 December 2025, the limit is <strong>£120,000 per eligible person, per authorised firm</strong>. Some banks share a banking licence, so check which brands are covered together. Temporary high balances, such as money from selling a home, can be covered up to £1.4 million for up to six months. Source: <a href="{_FSCS}">FSCS – Deposit protection limit</a> {_C}.</p>

<h2 id="not-invested">Why the emergency fund shouldn't be invested</h2>
<p>Investments can fall in value, and falls often come at the worst times, such as during a recession when jobs are less secure. If you had to sell after a fall, you could get back less than you put in, just when you need the money. Cash in a savings account doesn't fall in value in pounds, although inflation can reduce what it buys over time. For emergency money, certainty and quick access matter more than growth. MoneyHelper explains the difference between saving and investing: <a href="{_MH_SI}">MoneyHelper – Should I save or invest?</a></p>

<h2 id="bottom">The bottom line</h2>
<p>Keep your emergency fund somewhere safe, protected and easy to reach. Aim over time for 3 to 6 months' essential outgoings, understand the AER when you compare accounts, and leave investing for money you won't need for a long time.</p>

<h2 id="sources">Sources</h2>
<ul>
<li>MoneyHelper – Emergency savings: how much is enough?: <a href="{_MH_EF}">{_MH_EF}</a> {_C}</li>
<li>MoneyHelper – Should I save or invest?: <a href="{_MH_SI}">{_MH_SI}</a> {_C}</li>
<li>FSCS – Deposit protection limit (£120,000 per eligible person, per authorised firm, from 1 December 2025): <a href="{_FSCS}">{_FSCS}</a> {_C}</li>
</ul>
<p>Related guides: <a href="budgeting-emergency-fund.html">Budgeting and an emergency fund</a> · <a href="savings.html">Savings</a> · <a href="bank-accounts.html#fscs">FSCS protection</a> · <a href="weekly-topics.html">All weekly topics</a></p>
<p><em>Information only — not financial advice.</em></p>
'''
_w_page("easy-access-money.html", f'{_WK_CRUMB} › Week 16', "Keep money you can get at",
  "Emergency funds, easy access, notice and fixed savings, what AER means and how FSCS protection works. Information only — not financial advice.",
  "Keep Money You Can Get At: Emergency Funds and Easy Access Savings (UK) – MoneyBySharma",
  "Keep money you can get at: how big an emergency fund to aim for, easy access vs notice vs fixed savings, what AER means, FSCS protection and why emergency money isn't invested.",
  _w16, [("emergency","How big should an emergency fund be?"),("types","Easy access, notice and fixed"),("aer","What AER means"),("fscs","How your savings are protected"),("not-invested","Why not invest the emergency fund?"),("bottom","The bottom line")])

# ------------------------------------------------------------------ Week 17: More than one income
_w17 = f'''
<p>For many people, money comes from one payslip. But some people also earn a little from something on the side: selling things they've made, freelance work, tutoring, or renting out a driveway or a room. This week looks at what <strong>side income</strong> can involve, the tax basics, and how to avoid the scams that promise easy money.</p>

<h2 id="what">What side income can look like</h2>
<ul>
<li><strong>Selling skills or time:</strong> freelance design, writing, repairs, tutoring, pet sitting or gardening.</li>
<li><strong>Selling things:</strong> handmade items, crafts, or unwanted belongings. Selling your own unwanted possessions is usually different from buying things to sell for profit.</li>
<li><strong>Renting something out:</strong> a parking space, storage space or a room in your home.</li>
<li><strong>Savings interest:</strong> not earned income, but it can still be taxable above your allowances.</li>
</ul>
<p>Side income takes time and effort, and it isn't guaranteed. Treat adverts promising large, easy earnings with suspicion.</p>

<h2 id="trading">Tax basics: the £1,000 trading allowance</h2>
<p>GOV.UK says you can get up to <strong>£1,000 each tax year</strong> in tax-free allowances for trading income (and a separate £1,000 for property income). This is called the <strong>trading allowance</strong>.</p>
<ul>
<li>If your <strong>gross</strong> trading income (before expenses) is <strong>£1,000 or less</strong> in a tax year, you may not have to tell HMRC, but there are circumstances when you must register for Self Assessment and declare it.</li>
<li>If your gross trading income is <strong>more than £1,000</strong>, you can use the allowance instead of deducting expenses, or deduct expenses instead. You'll usually need to report the income to HMRC, for example through Self Assessment.</li>
<li>Keep records of what you earn.</li>
</ul>
<p>Rules depend on your circumstances, so check GOV.UK or ask HMRC if you're unsure. Source: <a href="{_TRADE}">GOV.UK – Tax-free allowances on property and trading income</a> {_C}.</p>

<h2 id="psa">Savings interest and the Personal Savings Allowance</h2>
<p>The <strong>Personal Savings Allowance (PSA)</strong> is how much interest you can earn outside ISAs without paying tax on it. GOV.UK gives:</p>
<table><thead><tr><th>Income Tax band</th><th>Personal Savings Allowance</th></tr></thead><tbody>
<tr><td>Basic rate</td><td><strong>£1,000</strong></td></tr>
<tr><td>Higher rate</td><td><strong>£500</strong></td></tr>
<tr><td>Additional rate</td><td><strong>£0</strong></td></tr>
</tbody></table>
<p>Interest inside an ISA doesn't count towards the allowance and isn't taxed. See <a href="savings.html#tax">how savings interest is taxed</a>. Source: <a href="{_PSA}">GOV.UK – Tax on savings interest: how much is tax free</a> {_C}.</p>

<h2 id="scams">Watch out for get-rich-quick and job scams</h2>
<p>People looking for extra income are a common target for scammers. Warning signs include:</p>
<ul>
<li><strong>Promises of high returns with little or no risk.</strong> If it sounds too good to be true, it probably is.</li>
<li><strong>Job offers that ask you to pay upfront</strong> for training, equipment or "admin fees", or to receive money into your account and pass it on (which can make you a money mule).</li>
<li><strong>Pressure to act quickly</strong> or keep it secret.</li>
<li><strong>Contact out of the blue</strong> by text, social media or messaging apps offering "easy online tasks".</li>
</ul>
<p>Check the firm on the FCA register before sending money, and read our <a href="scams-fraud.html">scams and fraud guide</a> for more warning signs and how to report a scam.</p>

<h2 id="bottom">The bottom line</h2>
<p>Extra income can help, but keep records, know the £1,000 trading allowance and your Personal Savings Allowance, tell HMRC when you need to, and be wary of anyone promising easy money.</p>

<h2 id="sources">Sources</h2>
<ul>
<li>GOV.UK – Tax-free allowances on property and trading income (£1,000 trading allowance): <a href="{_TRADE}">{_TRADE}</a> {_C}</li>
<li>GOV.UK – Tax on savings interest: how much is tax free (Personal Savings Allowance £1,000 / £500 / £0): <a href="{_PSA}">{_PSA}</a> {_C}</li>
</ul>
<p>Related guides: <a href="scams-fraud.html">Scams and fraud</a> · <a href="savings.html#tax">Savings and tax</a> · <a href="pay-tax-payslip.html">Pay, tax and your payslip</a> · <a href="weekly-topics.html">All weekly topics</a></p>
<p><em>Information only — not financial advice.</em></p>
'''
_w_page("income-streams.html", f'{_WK_CRUMB} › Week 17', "More than one income",
  "What side income can look like, the £1,000 trading allowance, savings interest and the Personal Savings Allowance, and how to spot income scams. Information only — not financial advice.",
  "More Than One Income: Side Income, Tax Basics and Scams (UK) – MoneyBySharma",
  "More than one income in plain English: what side income can look like, the £1,000 trading allowance, the Personal Savings Allowance, and how to avoid get-rich-quick and job scams.",
  _w17, [("what","What side income can look like"),("trading","The £1,000 trading allowance"),("psa","Savings interest and the PSA"),("scams","Get-rich-quick and job scams"),("bottom","The bottom line")])

# ------------------------------------------------------------------ Week 18: Make a money plan and stick to it
_w18 = f'''
<p>It's easier to make progress with money when you know where you're heading. A <strong>money plan</strong> doesn't need to be complicated. It's a short, written list of your goals and the order you'll tackle things in, plus a simple way to keep going when life gets busy.</p>

<h2 id="order">A sensible order</h2>
<ol>
<li><strong>Set your goals.</strong> Write down what you want your money to do, with amounts and rough dates: a holiday, a home deposit, clearing a debt, retiring.</li>
<li><strong>Make a budget.</strong> Know what comes in and what goes out, so you can see what's spare each month. See <a href="budgeting-emergency-fund.html">budgeting and an emergency fund</a>.</li>
<li><strong>Build an emergency fund.</strong> Aim over time for 3 to 6 months' essential outgoings, kept somewhere easy to reach. See <a href="easy-access-money.html">keep money you can get at</a>.</li>
<li><strong>Clear expensive debt.</strong> Paying off high-interest borrowing, such as credit cards or overdrafts, can save more than savings would earn. See <a href="credit-cards.html">credit cards</a> and <a href="credit-scores-debt-help.html">credit scores and debt help</a>.</li>
<li><strong>Then pensions and ISAs.</strong> For longer-term goals, a workplace pension often includes employer contributions, and ISAs shelter savings and investments from UK tax. See <a href="pensions.html">pensions</a> and <a href="cash-isas.html">cash ISAs</a>.</li>
</ol>
<p>This order is a general guide, not a rule for everyone. Your own situation, such as a pension with generous employer contributions, may change the priorities.</p>

<h2 id="write">Write it down</h2>
<p>A plan you can see is easier to follow. Keep it simple: your goals, how much you'll put aside each month, and where it will go. Reviewing it on paper, or in a note on your phone, helps you spot when something has drifted.</p>

<h2 id="payday">Set standing orders for payday</h2>
<p>Moving money on payday, before you have a chance to spend it, is often called <strong>paying yourself first</strong>. A standing order can send a set amount to your savings, emergency fund or debt overpayment automatically each month. Starting small is fine; the habit matters.</p>

<h2 id="review">Review it once a year</h2>
<p>Life changes: pay, bills, family and goals. Once a year, or after a big change, check:</p>
<ul>
<li>Are your goals still the same?</li>
<li>Is your budget still realistic?</li>
<li>Is your emergency fund where you want it to be?</li>
<li>Are you still paying more than you need to on bills or debts?</li>
</ul>
<p>The start of a new tax year in April is a natural time to review.</p>

<h2 id="bottom">The bottom line</h2>
<p>Set goals, budget, build an emergency fund, clear expensive debt, then look at pensions and ISAs. Write it down, automate it on payday, and review it once a year.</p>

<h2 id="sources">Sources</h2>
<ul>
<li>MoneyHelper – Budget planner: <a href="https://www.moneyhelper.org.uk/en/everyday-money/budgeting/budget-planner">https://www.moneyhelper.org.uk/en/everyday-money/budgeting/budget-planner</a> {_C}</li>
<li>MoneyHelper – Emergency savings: how much is enough?: <a href="{_MH_EF}">{_MH_EF}</a> {_C}</li>
</ul>
<p>Related guides: <a href="budgeting-emergency-fund.html">Budgeting and an emergency fund</a> · <a href="easy-access-money.html">Keep money you can get at</a> · <a href="pensions.html">Pensions</a> · <a href="cash-isas.html">Cash ISAs</a> · <a href="weekly-topics.html">All weekly topics</a></p>
<p><em>Information only — not financial advice.</em></p>
'''
_w_page("money-plan.html", f'{_WK_CRUMB} › Week 18', "Make a money plan and stick to it",
  "Goals, budget, emergency fund, clearing expensive debt, then pensions and ISAs: a simple order, written down, automated on payday and reviewed once a year. Information only — not financial advice.",
  "Make a Money Plan and Stick to It (UK) – MoneyBySharma",
  "How to make a money plan and stick to it: set goals, budget, build an emergency fund, clear expensive debt, then pensions and ISAs. Write it down, automate on payday and review yearly.",
  _w18, [("order","A sensible order"),("write","Write it down"),("payday","Standing orders for payday"),("review","Review once a year"),("bottom","The bottom line")])

# ------------------------------------------------------------------ Week 19: Time in the market
_w19 = f'''
<p>When markets are jumpy, it's tempting to try to sell before a fall and buy back before a rise. That's called <strong>timing the market</strong>. The trouble is that nobody knows for sure when markets will rise or fall, and getting it wrong can be costly. <strong>Time in the market</strong> means staying invested over the long term instead.</p>

<h2 id="example">An example from our pensions guide</h2>
<p>Our <a href="pensions.html#timing">pensions guide</a> shares this illustration:</p>
<blockquote class="note"><p style="margin:0">J.P. Morgan Asset Management's "Guide to Retirement 2026" illustrates this with the US S&amp;P 500 Total Return index. $10,000 invested from 2 January 2006 to 31 December 2025 grew to <strong>$80,619 (11.0% a year)</strong> if fully invested, but only <strong>$35,866 (6.6% a year)</strong> if you'd missed the 10 best days and <strong>$21,177 (3.8% a year)</strong> if you'd missed the 20 best days. It also notes that six of the 10 best days came within two weeks of the 10 worst days.</p></blockquote>
<p>These are US market figures in dollars, gross of fees, and past performance is not a guide to future returns. The example shows why missing a handful of strong days, which often come close to big falls, can make a large difference over 20 years.</p>

<h2 id="risk">Markets fall as well as rise</h2>
<p>Investments can go down as well as up, and you may get back less than you put in. Falls are a normal part of investing, even though they can feel alarming at the time. Over long periods, markets have recovered from past falls, but there's no guarantee about the future.</p>

<h2 id="monthly">Regular monthly investing</h2>
<p>Many people invest a fixed amount every month, for example through a workplace pension. This is sometimes called <strong>pound-cost averaging</strong>. When prices are lower, the same monthly amount buys more units; when prices are higher, it buys fewer. It doesn't remove risk, but it avoids having to guess the right moment to invest.</p>

<h2 id="horizon">Only invest money you won't need for 5+ years</h2>
<p>Because investments can fall, money you'll need soon is usually better kept in savings. A common rule of thumb is to invest only money you won't need for at least five years, so there's time to ride out falls. Keep your emergency fund in easy-access savings: see <a href="easy-access-money.html">keep money you can get at</a>.</p>

<h2 id="bottom">The bottom line</h2>
<p>Trying to time the market is very hard. For long-term money, staying invested and investing regularly has often mattered more than trying to pick the perfect moment. Only invest money you won't need for 5+ years, and remember investments can fall as well as rise.</p>

<h2 id="sources">Sources</h2>
<ul>
<li>J.P. Morgan Asset Management – <a href="{_JPM}">Guide to Retirement 2026</a> (US edition), "Impact of being out of the market", data as of 31 December 2025, as quoted on our <a href="pensions.html#timing">pensions guide</a>.</li>
<li>MoneyHelper – Should I save or invest?: <a href="{_MH_SI}">{_MH_SI}</a> {_C}</li>
</ul>
<p>Related guides: <a href="pensions.html#timing">Pensions: time in the market vs timing the market</a> · <a href="investments.html">Investing basics</a> · <a href="power-of-compounding.html">The power of compounding</a> · <a href="weekly-topics.html">All weekly topics</a></p>
<p><em>Information only — not financial advice. Investments can fall as well as rise, and you may get back less than you put in.</em></p>
'''
_w_page("time-in-the-market.html", f'{_WK_CRUMB} › Week 19', "Time in the market beats timing it",
  "Why trying to time the market is so hard, what missing a few strong days can cost, regular monthly investing, and only investing money you won't need for 5+ years. Information only — not financial advice.",
  "Time in the Market Beats Timing It (UK) – MoneyBySharma",
  "Time in the market beats timing it: the J.P. Morgan example of missing the strongest days, why markets fall as well as rise, regular monthly investing and a 5+ year horizon.",
  _w19, [("example","An example from our pensions guide"),("risk","Markets fall as well as rise"),("monthly","Regular monthly investing"),("horizon","Only invest money for 5+ years"),("bottom","The bottom line")])

# ------------------------------------------------------------------ Week 20: Eggs in one basket
_w20 = f'''
<p>"Don't put all your eggs in one basket" is an old saying, and it fits money well. If everything you have depends on one company, one country or one type of asset, one piece of bad news can hurt a lot. Spreading money out is called <strong>diversification</strong>.</p>

<h2 id="spread">Spread money across many companies, countries and types of asset</h2>
<ul>
<li><strong>Many companies:</strong> if one company does badly, others may do better.</li>
<li><strong>Many countries:</strong> economies don't all rise and fall at the same time.</li>
<li><strong>Different types of asset:</strong> shares (company ownership), bonds (loans to governments or companies), property and cash behave differently in different conditions.</li>
</ul>
<p>Spreading money doesn't remove risk, and investments can still fall, but it can reduce the impact of any single investment doing badly.</p>

<h2 id="funds">What funds and index funds do</h2>
<p>A <strong>fund</strong> pools money from many investors to buy a range of investments, so even a small amount can be spread widely. An <strong>index fund</strong> (or tracker fund) aims to follow a market index, such as a list of large companies, rather than a manager picking investments. Index funds usually have lower charges than actively managed funds, but they still rise and fall with the market. See <a href="investments.html#index">index funds</a> in our investing guide.</p>

<h2 id="mix">Your mix depends on how long until you need the money</h2>
<p>The balance between higher-risk investments, such as shares, and lower-risk holdings, such as bonds and cash, is sometimes called <strong>asset allocation</strong>. In general:</p>
<ul>
<li><strong>Money needed soon</strong> is usually kept in cash, because a fall just before you need it could be costly.</li>
<li><strong>Money for the long term</strong> can usually ride out more ups and downs, so some people hold more in investments that can grow but swing in value.</li>
</ul>
<p>How much risk feels right also depends on you. This page doesn't recommend any specific investment.</p>

<h2 id="bottom">The bottom line</h2>
<p>Spread your money across many companies, countries and types of asset. Funds and index funds make spreading easier, and your mix should reflect how long until you need the money and how you feel about risk.</p>

<h2 id="sources">Sources</h2>
<ul>
<li>MoneyHelper – Should I save or invest?: <a href="{_MH_SI}">{_MH_SI}</a> {_C}</li>
<li>MoneyBySharma – <a href="investments.html#risk">Investing basics: risk and spreading</a>.</li>
</ul>
<p>Related guides: <a href="investments.html">Investing basics</a> · <a href="pensions.html">Pensions</a> · <a href="weekly-topics.html">All weekly topics</a></p>
<p><em>Information only — not financial advice. Investments can fall as well as rise, and you may get back less than you put in.</em></p>
'''
_w_page("asset-allocation.html", f'{_WK_CRUMB} › Week 20', "Don't put all your eggs in one basket",
  "Spreading money across companies, countries and types of asset, what funds and index funds do, and how your mix depends on when you'll need the money. Information only — not financial advice.",
  "Don't Put All Your Eggs in One Basket: Diversification Explained (UK) – MoneyBySharma",
  "Diversification in plain English: spread money across many companies, countries and asset types, what funds and index funds do, and how your mix depends on your timeframe.",
  _w20, [("spread","Spread your money"),("funds","Funds and index funds"),("mix","Your mix and your timeframe"),("bottom","The bottom line")])

# ------------------------------------------------------------------ Week 21: Fees eat returns
_w21 = f'''
<p>Investment fees are often shown as small percentages, so they're easy to overlook. But because fees are taken year after year, and the money they take would otherwise have kept growing, they can add up to a large amount over decades. This week looks at the main types of fee and why the <strong>total cost</strong> matters.</p>

<h2 id="types">The main types of fee</h2>
<ul>
<li><strong>Platform fees:</strong> what an investment platform charges for holding your account. Platforms usually charge either a percentage of your pot each year (often tiered, sometimes capped) or a flat fee in pounds.</li>
<li><strong>Fund charges (OCF):</strong> the <strong>ongoing charges figure</strong> is the yearly cost of running a fund, shown as a percentage.</li>
<li><strong>Dealing fees:</strong> charges for buying or selling investments, sometimes a flat amount per trade.</li>
</ul>
<p>Our <a href="investments.html#fees">investing guide</a> explains platform fees in more detail.</p>

<h2 id="examples">Two examples from this site</h2>
<p><strong>These are illustrations with assumed growth rates, not predictions.</strong></p>
<table><thead><tr><th>Example</th><th>Without the extra 1% cost</th><th>With 1% a year taken off growth</th><th>Difference</th></tr></thead><tbody>
<tr><td>£10,000 over 30 years, from our <a href="investments.html#fees">investing guide</a></td><td>5% a year: about <strong>£43,219</strong></td><td>4% a year: about <strong>£32,434</strong></td><td>about <strong>£10,785</strong> less</td></tr>
<tr><td>£10,000 over 30 years, from our <a href="power-of-compounding.html">compounding guide</a> chart</td><td>7% a year: about <strong>£76,100</strong></td><td>6% a year: about <strong>£57,400</strong></td><td>about <strong>£18,700</strong> less</td></tr>
</tbody></table>
<p>Both examples show the same idea: a 1% yearly difference can cost thousands over 30 years, and the gap is bigger when growth is higher. Real returns vary and can be negative.</p>

<h2 id="compare">Compare total cost</h2>
<p>Look at all the costs together, not just one of them: platform fee + fund charges + dealing fees + any other charges. A low platform fee can be outweighed by higher fund charges, and the other way round. Charges are shown in a fund's key information document and on platform fee pages.</p>

<h2 id="bottom">The bottom line</h2>
<p>Fees eat into returns quietly, year after year. Knowing the main types of fee and comparing total cost can help you keep more of any growth for yourself.</p>

<h2 id="sources">Sources</h2>
<ul>
<li>MoneyBySharma – <a href="investments.html#fees">Investing basics: fees quietly add up</a> (£10,000 over 30 years: about £43,219 at 5% vs about £32,434 at 4%).</li>
<li>MoneyBySharma – <a href="power-of-compounding.html">The power of compounding</a> chart: £10,000 over 30 years grows to about £76,100 at 7% a year, but only about £57,400 if a 1% yearly fee cuts growth to 6%.</li>
</ul>
<p>Related guides: <a href="investments.html#fees">Investing basics</a> · <a href="calculators/platform-fees.html">Platform fee calculator</a> · <a href="power-of-compounding.html">The power of compounding</a> · <a href="weekly-topics.html">All weekly topics</a></p>
<p><em>Information only — not financial advice. Investments can fall as well as rise, and you may get back less than you put in.</em></p>
'''
_w_page("investment-fees.html", f'{_WK_CRUMB} › Week 21', "Fees eat returns",
  "Platform fees, fund charges (OCF) and dealing fees, how a 1% yearly cost can add up over 30 years, and why comparing total cost matters. Information only — not financial advice.",
  "Fees Eat Returns: Platform Fees, Fund Charges and Dealing Fees (UK) – MoneyBySharma",
  "Fees eat returns: platform fees, fund charges (OCF) and dealing fees explained, with site examples of how a 1% yearly cost adds up over 30 years. Compare total cost.",
  _w21, [("types","The main types of fee"),("examples","Two examples from this site"),("compare","Compare total cost"),("bottom","The bottom line")])

# ------------------------------------------------------------------ Week 22: Big losses and borrowing
_w22 = f'''
<p>Losing money hurts, and big losses hurt in a way that isn't obvious at first: the gain you need to recover is always bigger than the loss itself. Add borrowing, and losses can grow even faster. This week looks at the maths and the risks.</p>

<h2 id="recovery">Recovery maths</h2>
<p>If an investment falls, it has to rise by a larger percentage to get back to where it started, because the rise is measured from a smaller amount.</p>
<table><thead><tr><th>If the value falls by</th><th>£1,000 becomes</th><th>Gain needed to get back to £1,000</th></tr></thead><tbody>
<tr><td>10%</td><td>£900</td><td>about <strong>11.1%</strong></td></tr>
<tr><td>25%</td><td>£750</td><td>about <strong>33.3%</strong></td></tr>
<tr><td>50%</td><td>£500</td><td><strong>100%</strong></td></tr>
<tr><td>75%</td><td>£250</td><td><strong>300%</strong></td></tr>
<tr><td>80%</td><td>£200</td><td><strong>400%</strong></td></tr>
</tbody></table>
<p>Our <a href="power-of-compounding.html">compounding guide</a> notes that the Nasdaq-100 fell 83% when the tech bubble burst around 2000. Big falls have happened, which is one reason to be careful with money you can't afford to lose.</p>

<h2 id="borrowing">Borrowing to invest makes losses bigger</h2>
<p>If you invest borrowed money and the investment falls, you still owe the loan plus interest. A 20% fall on £10,000 of your own money loses £2,000. If you had invested £10,000 of your own money plus £10,000 borrowed, the same 20% fall loses £4,000, and you'd still owe the £10,000 loan plus interest. (Illustration.)</p>
<p>Borrowing can also <strong>force you to sell</strong> at a bad time, for example if a lender asks for more security after prices fall, locking in the loss.</p>

<h2 id="credit-card">Never invest on a credit card</h2>
<p>Credit card borrowing is usually expensive, and investment returns are never guaranteed. Using a credit card to invest means paying interest whatever happens to the investment. See <a href="credit-cards.html">credit cards</a>.</p>

<h2 id="fca">FCA warnings on high-risk investments</h2>
<p>The Financial Conduct Authority (FCA) warns about high-risk investments, which can be hard to sell, may not be protected by the FSCS, and can lead to losing all your money. Be especially careful with offers promising high or guaranteed returns. Read the FCA's guidance: <a href="{_FCA_HR}">FCA – Understanding high-risk investments</a>. Also be wary of scams: see <a href="scams-fraud.html">scams and fraud</a>.</p>

<h2 id="bottom">The bottom line</h2>
<p>Big losses need even bigger gains to recover. Borrowing to invest magnifies losses and can force you to sell, so never invest on a credit card, and take FCA warnings on high-risk investments seriously.</p>

<h2 id="sources">Sources</h2>
<ul>
<li>MoneyBySharma – <a href="power-of-compounding.html">The power of compounding</a>: "the Nasdaq-100 fell 83% when the tech bubble burst around 2000"; recovery figures in its chart.</li>
<li>FCA – Understanding high-risk investments: <a href="{_FCA_HR}">{_FCA_HR}</a> {_C}</li>
</ul>
<p>Related guides: <a href="power-of-compounding.html">The power of compounding</a> · <a href="investments.html#risk">Investing basics: risk</a> · <a href="credit-cards.html">Credit cards</a> · <a href="scams-fraud.html">Scams and fraud</a> · <a href="weekly-topics.html">All weekly topics</a></p>
<p><em>Information only — not financial advice. Investments can fall as well as rise, and you may get back less than you put in.</em></p>
'''
_w_page("avoiding-big-losses.html", f'{_WK_CRUMB} › Week 22', "Why big losses hurt, and borrowing to invest",
  "Recovery maths after a fall, why borrowing to invest makes losses bigger and can force you to sell, and FCA warnings on high-risk investments. Information only — not financial advice.",
  "Why Big Losses Hurt, and Borrowing to Invest (UK) – MoneyBySharma",
  "Why big losses hurt: recovery maths (a 50% fall needs a 100% gain), how borrowing to invest magnifies losses, why never to invest on a credit card, and FCA high-risk investment warnings.",
  _w22, [("recovery","Recovery maths"),("borrowing","Borrowing to invest"),("credit-card","Never invest on a credit card"),("fca","FCA warnings"),("bottom","The bottom line")])

# ------------------------------------------------------------------ Week 23: Money and emotions
_w23 = f'''
<p>Money decisions aren't made by calculators. They're made by people, and people feel fear, excitement and worry. Those feelings are normal, but they can push us into decisions we later regret. This week is about noticing emotions around money and putting simple habits in place so they don't take over.</p>

<h2 id="feelings">Feelings that can steer money decisions</h2>
<ul>
<li><strong>Fear:</strong> worrying about losses can lead to selling at the worst moment or never starting a plan.</li>
<li><strong>Greed:</strong> chasing big gains can lead to taking risks you don't understand.</li>
<li><strong>Following the crowd:</strong> doing something because everyone else seems to be, without checking if it suits you.</li>
<li><strong>FOMO (fear of missing out):</strong> jumping in because prices have already risen or friends are talking about it.</li>
<li><strong>Panic selling:</strong> selling after a fall, which turns a paper loss into a real one and can mean missing a recovery.</li>
</ul>

<h2 id="rules">Decide your rules in advance</h2>
<p>It's easier to make calm decisions before emotions run high. Write down your goals, how long your money is invested for, and what you'll do if markets fall, while things are calm. When markets are volatile, you can go back to your own rules instead of reacting in the moment.</p>

<h2 id="automate">Automate what you can</h2>
<p>Standing orders on payday and regular monthly payments into savings or a pension mean your plan carries on without a decision every month. Automation won't remove risk, but it can reduce the temptation to stop or change course because of short-term news.</p>

<h2 id="sleep">Sleep on big decisions</h2>
<p>Big money decisions rarely need to be made in minutes. Give yourself time, read the details, and talk it through with someone you trust. Be wary of anyone who says you must decide right now.</p>

<h2 id="scams">Scammers use urgency</h2>
<p>Scammers often create pressure: "act now", "your account is at risk", "this offer ends today". Urgency stops people thinking clearly or checking. If a message rushes you, pause, and contact the organisation yourself using details from its official website or app. See <a href="scams-fraud.html#flags">warning signs</a> in our scams guide.</p>

<h2 id="help">Where to get impartial guidance</h2>
<p><a href="{_MH}">MoneyHelper</a> is the government-backed service offering impartial money guidance, including on budgeting, saving and debt. If you're struggling with debt, talking to a debt charity early can help.</p>

<h2 id="bottom">The bottom line</h2>
<p>Fear, greed, following the crowd, FOMO and panic selling can all lead to poor decisions. Decide your rules in advance, automate regular payments, sleep on big decisions, and be suspicious of anyone who rushes you.</p>

<h2 id="sources">Sources</h2>
<ul>
<li>MoneyHelper – impartial money guidance: <a href="{_MH}">{_MH}</a> {_C}</li>
<li>MoneyBySharma – <a href="scams-fraud.html">Scams and fraud</a>.</li>
</ul>
<p>Related guides: <a href="scams-fraud.html">Scams and fraud</a> · <a href="time-in-the-market.html">Time in the market beats timing it</a> · <a href="money-plan.html">Make a money plan</a> · <a href="weekly-topics.html">All weekly topics</a></p>
<p><em>Information only — not financial advice.</em></p>
'''
_w_page("money-and-emotions.html", f'{_WK_CRUMB} › Week 23', "Money and emotions",
  "Fear, greed, following the crowd, FOMO and panic selling, and simple habits that help: decide your rules in advance, automate, and sleep on big decisions. Information only — not financial advice.",
  "Money and Emotions: Fear, FOMO and Panic Selling (UK) – MoneyBySharma",
  "Money and emotions in plain English: fear, greed, following the crowd, FOMO and panic selling, plus deciding rules in advance, automating, sleeping on big decisions and scam urgency.",
  _w23, [("feelings","Feelings that steer decisions"),("rules","Decide your rules in advance"),("automate","Automate what you can"),("sleep","Sleep on big decisions"),("scams","Scammers use urgency"),("help","Impartial guidance"),("bottom","The bottom line")])

# ------------------------------------------------------------------ Week 24: Get rich slowly
_w24 = f'''
<p>Building financial security is usually slow and steady rather than quick and dramatic. Regular saving, time and compound growth do a lot of the work, as long as you keep going. This week is about <strong>paying your future self</strong>.</p>

<h2 id="first">Pay yourself first</h2>
<p>Paying yourself first means putting money aside for savings, goals or your future as soon as you're paid, before spending on other things. A standing order on payday makes it automatic. Even small amounts can build up over time.</p>

<h2 id="auto">Workplace pensions and auto-enrolment</h2>
<p>Most employees are automatically enrolled into a workplace pension. GOV.UK shows the minimum contributions: your employer pays at least <strong>3%</strong>, you pay <strong>5%</strong>, and the total minimum is <strong>8%</strong>. Your employer's contribution is extra money on top of your pay, so opting out usually means giving it up.</p>
<p>Source: <a href="{_AE}">GOV.UK – Workplace pensions: what you, your employer and the government pay</a> {_C}. See also <a href="pensions.html#workplace">workplace pensions</a>.</p>

<h2 id="isa">ISAs and the £20,000 allowance</h2>
<p>An ISA lets you save or invest without paying UK tax on the interest, income or growth. In the 2026 to 2027 tax year, the maximum you can save in ISAs is <strong>£20,000</strong> (GOV.UK).</p>
<p><strong>Cash ISA limit from April 2027:</strong> a cut to £12,000 for savers under 65 had been planned from 6 April 2027. At Budget 2026 (28 October 2026) the government said it will keep the cash ISA limit at <strong>£20,000 for all savers over 18</strong> from April 2027, and regulations made on 18 November 2026 revoke the earlier cut. The overall ISA allowance stays £20,000.</p>
<p>Sources: <a href="{_ISA}">GOV.UK – Individual Savings Accounts</a>; <a href="{_OOTLAR}">GOV.UK – Budget 2026 overview of tax legislation and rates, section 2.5</a>; <a href="{_SI1218}">legislation.gov.uk – The Individual Savings Account (Amendment and Revocation) Regulations 2026 (SI 2026/1218)</a> {_C}. More in <a href="cash-isas.html#budget">Cash ISAs</a>.</p>

<h2 id="compound">Give compounding time</h2>
<p>Compounding means earning growth on earlier growth as well as on what you put in. The longer money stays invested or saved, the more time compounding has to work, although investment growth is never guaranteed. See <a href="power-of-compounding.html">the power of compounding</a>.</p>

<h2 id="taxyear">Why this week is timely</h2>
<p>Week 24 starts on Sunday 11 April 2027, just after the 2026/27 tax year ends on 5 April 2027. It's a natural moment to review your savings, pension and ISA plans for the new tax year.</p>

<h2 id="bottom">The bottom line</h2>
<p>Pay yourself first, make the most of workplace pension contributions, understand your ISA allowance, and give compounding time. Slow and steady progress can add up.</p>

<h2 id="sources">Sources</h2>
<ul>
<li>GOV.UK – Workplace pensions: what you, your employer and the government pay (minimum 3% employer, 5% you, 8% total): <a href="{_AE}">{_AE}</a> {_C}</li>
<li>GOV.UK – Individual Savings Accounts (£20,000 allowance, 2026 to 2027): <a href="{_ISA}">{_ISA}</a> {_C}</li>
<li>GOV.UK – Budget 2026: overview of tax legislation and rates (OOTLAR), section 2.5, retaining the cash ISA limit at £20,000 for all savers over 18 from April 2027: <a href="{_OOTLAR}">{_OOTLAR}</a> {_C}</li>
<li>legislation.gov.uk – SI 2026/1218, The Individual Savings Account (Amendment and Revocation) Regulations 2026, made 18 November 2026, coming into force 6 April 2027, revoking SI 2026/1018: <a href="{_SI1218}">{_SI1218}</a> {_C}</li>
</ul>
<p>Related guides: <a href="power-of-compounding.html">The power of compounding</a> · <a href="cash-isas.html">Cash ISAs</a> · <a href="pensions.html">Pensions</a> · <a href="weekly-topics.html">All weekly topics</a></p>
<p><em>Information only — not financial advice. Investments can fall as well as rise, and you may get back less than you put in.</em></p>
'''
_w_page("get-rich-slowly.html", f'{_WK_CRUMB} › Week 24', "Get rich slowly and pay your future self",
  "Pay yourself first, workplace pension auto-enrolment, the ISA allowance and compounding, at the start of the new tax year. Information only — not financial advice.",
  "Get Rich Slowly and Pay Your Future Self (UK) – MoneyBySharma",
  "Get rich slowly and pay your future self: paying yourself first, auto-enrolment minimum contributions, the £20,000 ISA allowance and cash ISA limit from April 2027, and compounding.",
  _w24, [("first","Pay yourself first"),("auto","Auto-enrolment"),("isa","ISAs and the £20,000 allowance"),("compound","Give compounding time"),("taxyear","Why this week is timely"),("bottom","The bottom line")])

# ------------------------------------------------------------------ weekly-topics.html calendar on the preview branch
# Preview: weeks 13-24 link to their draft pages with a "Preview" tag; weeks 25-37 (locked 23 Dec 2026) are appended;
#   weekly-topics.html gets a "Preview only (noindex)" banner + noindex, nofollow. index.html is left unchanged.
# Live (W1324_LIVE = True): nothing here runs; pages20.py links weeks 13-24 automatically once their pages exist.
_W_2537 = [
 (25, "2027-04-18", "Cash ISAs &amp; the new 2027/28 rules", "cash-isas.html"),
 (26, "2027-04-25", "Choosing a bank account", "bank-accounts.html"),
 (27, "2027-05-02", "Sunk cost: knowing when to walk away", None),
 (28, "2027-05-09", "Mortgages in plain English", "mortgages.html"),
 (29, "2027-05-16", "UK gilts and tax-smart saving", "gilts-hub.html"),
 (30, "2027-05-23", "Don&#x27;t compare yourself to others", None),
 (31, "2027-05-30", "Home &amp; everyday insurance basics", "insurance-basics.html"),
 (32, "2027-06-06", "Cutting broadband &amp; phone bills", "broadband-phones.html"),
 (33, "2027-06-13", "Discipline beats being clever", None),
 (34, "2027-06-20", "Home batteries &amp; solar payback", "home-battery-hub.html"),
 (35, "2027-06-27", "Electric cars: real charging costs", "ev-hub.html"),
 (36, "2027-07-04", "Thinking in odds, not certainties", None),
 (37, "2027-07-11", "Money basics for students", "students.html"),
]
if True:  # weeks 25-37 rows are added in preview and live builds alike
    import datetime as _wdt, html as _whtml, re as _wre
    _wt = pages["weekly-topics.html"]
    _tag = ('<span class="wt-preview" style="display:inline-block;font-size:.75rem;font-weight:700;color:#1a1a1a;background:#e7f2ef;'
            'border:1px solid #0f4c45;border-radius:999px;padding:.1rem .5rem;vertical-align:middle;margin-left:.25rem">Preview</span>')
    _linked = 0
    for _f, (_wk, _dt) in (_W_FILES.items() if not _W_LIVE else []):
        _n = int(_wk.split()[1])
        _pat = _wre.compile(r'(<span class="wt-n">Week ' + str(_n) + r'</span>.*?<span class="wt-topic">)(.*?) <span class="wt-soon">Page coming soon</span>(</span>)', _wre.S)
        _wt, _k = _pat.subn(lambda m: m.group(1) + f'<a href="{_f}">' + m.group(2) + '</a> ' + _tag + m.group(3), _wt, count=1)
        assert _k == 1, f"weekly-topics row for {_wk} not found"
        _linked += 1
    def _w_mon(iso): return _wdt.date.fromisoformat(iso).strftime("%-d %b %Y")
    _extra = ""
    for _n, _iso, _topic, _page in _W_2537:
        if _page: assert _page in pages or __import__("os").path.exists(_page), _page
        _t = f'<a href="{_page}">{_topic}</a>' if _page else f'{_topic} <span class="wt-soon">Page coming soon</span>'
        _extra += (f'<li class="wt-row" data-mon="{_iso}"><span class="wt-n">Week {_n}</span><span class="wt-d">Week starting <time datetime="{_iso}">Sun {_w_mon(_iso)}</time></span>'
                   f'<span class="wt-topic">{_t}</span><span class="wt-badge" aria-hidden="true">This week</span></li>')
    assert _wt.count('</ol>') >= 1
    _wt = _wt.replace('</ol>', _extra + '</ol>', 1)
    if not _W_LIVE: _wt = _wt.replace('<main id="main">', '<main id="main"><div class="wrap"><div class="w1324-banner" role="note" style="background:#e7f2ef;color:#1a1a1a;border-left:5px solid #d9822b;'
        'border-radius:10px;padding:.7rem 1rem;margin:.85rem 0 0;font-size:.95rem;line-height:1.45"><strong style="color:#0f4c45">Preview only (noindex):</strong> '
        'Drafts for Weeks 13–24 are linked below with a "Preview" tag, and Weeks 25–37 are shown ahead of planning. Not live yet.</div></div>', 1)
    if not _W_LIVE: _wt = _wt.replace('<p class="hint">Each week starts on the Sunday shown (UK time). The current week is highlighted. Topics marked "Page coming soon" don\'t have a guide on this site yet.</p>',
        '<p class="hint">Each week starts on the Sunday shown (UK time). The current week is highlighted. Topics marked "Page coming soon" don\'t have a guide on this site yet. Topics marked "Preview" link to draft guides that aren\'t live yet.</p>', 1)
    if not _W_LIVE and 'name="robots"' not in _wt:
        _wt = _wt.replace('<link rel="icon"', '<meta name="robots" content="noindex, nofollow"><link rel="icon"', 1)
    pages["weekly-topics.html"] = _wt
    print(f"weekly-topics: {_linked} draft weeks linked with Preview tags; weeks 25-37 added" + ("" if not _W_LIVE else " (live)"))

# ------------------------------------------------------------------ preview isolation / guide sign-up card for all 12 draft pages
if not _W_LIVE:
    for _f in _W_FILES:
        PREVIEW_PAGES.add(_f)
        if 'name="robots"' not in pages[_f]:
            pages[_f] = pages[_f].replace('<link rel="icon"', '<meta name="robots" content="noindex, nofollow"><link rel="icon"', 1)
GUIDES.extend(f for f in _W_FILES if f not in GUIDES)  # same sign-up card as the other weekly-topic guides
print("weekly topics weeks 13-24:", len(_W_FILES), "pages", "(LIVE)" if _W_LIVE else "(preview, noindex, nofollow)")
