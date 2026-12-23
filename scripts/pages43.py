# pages43.py – Weekly topics Weeks 13–15 (exec'd from build.py).
#   Week 13 (Sun 24 Jan 2027): opportunity-cost.html – Opportunity cost
#   Week 14 (Sun 31 Jan 2027): inflation.html – Inflation: why cash on its own slowly shrinks
#   Week 15 (Sun 7 Feb 2027):  cutting-costs.html – Small cuts, big difference
# W1315_LIVE = False -> PREVIEW: noindex, nofollow + visible preview banner, kept out of sitemap.xml and site search,
#   and weekly-topics.html keeps "Page coming soon" for these three (see _wt_file in pages20.py).
#   Set W1315_LIVE = True (in build.py) to publish: banner and noindex removed, pages join the sitemap and search,
#   and weekly-topics.html links them automatically. Nothing is added to the main menu either way.
# Official figures checked 23 December 2026: ONS CPI 3.6% (12 months to November 2026, released 16 December 2026);
#   Bank of England Bank Rate 4% (held 17 December 2026; next decision 4 February 2027); inflation target 2%.
_W_LIVE = globals().get("W1315_LIVE", False)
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

if not _W_LIVE:
    for _f in _W_FILES:
        PREVIEW_PAGES.add(_f)
        if 'name="robots"' not in pages[_f]:
            pages[_f] = pages[_f].replace('<link rel="icon"', '<meta name="robots" content="noindex, nofollow"><link rel="icon"', 1)
    GUIDES.extend(f for f in _W_FILES if f not in GUIDES)  # same sign-up card as the other weekly-topic guides
else:
    GUIDES.extend(f for f in _W_FILES if f not in GUIDES)
print("weekly topics weeks 13-15:", len(_W_FILES), "pages", "(LIVE)" if _W_LIVE else "(preview, noindex, nofollow)")
