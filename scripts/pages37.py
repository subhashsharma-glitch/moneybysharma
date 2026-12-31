# pages37.py - Home battery and EV hubs (published).
# Exec'd before the search index so the hubs join search and the sitemap, like the Gilts hub.
# Not in GUIDES, so no sign-up form. Top-nav "Home battery" and "EV" links are in scripts/build.py (NAVG).

def _hub(fn, title, desc, crumb, h1, lead, intro, disclaimer, cards):
    pages[fn] = page(fn, title, desc, ph(crumb, h1, lead) + W(intro + disclaimer + cards))

_hub(
    "home-battery-hub.html",
    "Home Battery: UK Guides and Calculator – MoneyBySharma",
    "A short hub for UK home batteries: the energy guide, four supporting articles, and the home battery payback calculator. Information only, not financial advice.",
    "Home battery",
    "Home battery",
    "Home batteries, gathered in one place: the energy guide, four short articles and a calculator.",
    """
<p>A home battery stores electricity, often cheap-rate or solar power, to use later. These pages explain how payback is worked out, time-of-use tariffs, the Smart Export Guarantee, and costs, VAT and quotes. The calculator lets you estimate first-year saving, payback and net gain, using figures you enter.</p>
""",
    """
<p class="hint"><strong>This is information, not financial advice.</strong> It does not take your circumstances into account and is not a personal recommendation to buy, install or use any battery, tariff, installer or other product. Costs, tariffs and VAT rules can change. If in doubt, speak to an FCA-authorised adviser.</p>
""",
    """
<div class="grid g3">
<a class="card" href="energy.html"><span class="tag">Guide</span><h2 style="margin:.4rem 0">Energy bills, solar and batteries</h2><p>How the price cap works, what to compare in a deal, and the numbers behind solar panels and home batteries. We don't recommend suppliers.</p><span class="btn">Read the guide →</span></a>
<a class="card" href="home-battery-payback-explained.html"><span class="tag">Article</span><h2 style="margin:.4rem 0">How home battery payback is worked out</h2><p>A payback figure sounds precise, but it is only as good as the five or six numbers behind it. Here are the sums, step by step, and which inputs move the answer most.</p><span class="btn">Read the article →</span></a>
<a class="card" href="home-battery-time-of-use-tariffs.html"><span class="tag">Article</span><h2 style="margin:.4rem 0">Time-of-use tariffs and home batteries: what to check</h2><p>A home battery that charges on cheap electricity only makes sense on a tariff that has a cheap rate. Here is how those tariffs work and what to look at before you rely on one.</p><span class="btn">Read the article →</span></a>
<a class="card" href="home-battery-smart-export-guarantee.html"><span class="tag">Article</span><h2 style="margin:.4rem 0">The Smart Export Guarantee and home batteries</h2><p>The Smart Export Guarantee pays you for some electricity you send to the grid. A battery changes what you export and what counts. Here is how it works.</p><span class="btn">Read the article →</span></a>
<a class="card" href="home-battery-cost-vat-quotes.html"><span class="tag">Article</span><h2 style="margin:.4rem 0">Home battery costs, VAT and what to check in a quote</h2><p>A battery's price is the biggest number in any payback sum. Here is what the Energy Saving Trust says about costs, how VAT on installation is due to change, and what to ask about in a quote.</p><span class="btn">Read the article →</span></a>
<a class="card" href="home-battery-octopus-powerwall-3.html"><span class="tag">Guide</span><h2 style="margin:.4rem 0">Octopus + Tesla Powerwall 3: which tariff and settings to choose</h2><p>Intelligent Octopus Go, Octopus Flux or Agile with solar, a Powerwall 3 and an export tariff: how each works, the battery settings that go with it, live Octopus rates and a yearly cost estimator.</p><span class="btn">Read the guide →</span></a>
<a class="card" href="home-battery-export-price-planner.html"><span class="tag">Tool</span><h2 style="margin:.4rem 0">Octopus export price planner</h2><p>See what Octopus pays for each half hour of export, find the highest-paying window and get a rough estimate for your battery. Live prices from Octopus. Information only.</p><span class="btn">Open the planner →</span></a>
<a class="card" href="home-battery-export-planner-providers.html"><span class="tag">Tool</span><h2 style="margin:.4rem 0">Export price planner: compare providers</h2><p>Pick an energy provider, see the export tariffs it lists, and see what each pays for electricity you send to the grid. Starts with EDF and Octopus Energy. Information only.</p><span class="btn">Open the planner →</span></a>
<a class="card" href="calculators/home-battery.html"><span class="tag">Calculator</span><h2 style="margin:.4rem 0">Home battery payback calculator</h2><p>Estimate first-year saving, payback and net gain for a home battery, using the same price-cap peak rate and example figures as our energy guide. Illustration only, not advice.</p><span class="btn">Open the calculator →</span></a>
<a class="card" href="calculators/solar-battery.html"><span class="tag">Calculator</span><h2 style="margin:.4rem 0">Solar + battery calculator</h2><p>Estimate solar generation, how much is used at home or exported, and the yearly saving and simple payback for solar only, a battery only, and solar + battery, month by month. Illustration only, not advice.</p><span class="btn">Open the calculator →</span></a>
<a class="card" href="calculators/tariff-battery-checker.html"><span class="tag">Calculator</span><h2 id="s-tariff-battery-checker" style="margin:.4rem 0">Tariff and battery checker (CSV)</h2><p>Compare UK electricity tariffs — including Ofgem price cap, Economy 7, Intelligent Go-style, Cosy and historical Agile — and simulate battery sizes from your own usage CSV, 100% in your browser.</p><span class="btn">Open the calculator →</span></a>
</div>
""",
)

_hub(
    "ev-hub.html",
    "EV: UK Guides and Calculator – MoneyBySharma",
    "A short hub for UK electric cars and charging: the main guide, four supporting articles, and the EV charging cost calculator. Information only, not financial advice.",
    "EV",
    "EV",
    "Electric cars and charging, gathered in one place: the main guide, four short articles and a calculator.",
    """
<p>Charging an electric car at home and in public is priced very differently. These pages explain cost per mile, home versus public charging, EV and off-peak tariffs, and what a charging calculator leaves out. The calculator lets you estimate home and public charging costs, using figures you enter.</p>
""",
    """
<p class="hint"><strong>This is information, not financial advice.</strong> It does not take your circumstances into account and is not a personal recommendation to buy any car, charger, tariff or other product. Prices and tax rules can change. If in doubt, speak to an FCA-authorised adviser.</p>
""",
    """
<div class="grid g3">
<a class="card" href="electric-cars.html"><span class="tag">Guide</span><h2 style="margin:.4rem 0">Electric cars, explained</h2><p>Running costs, tax rules and where things are heading – facts and example figures, with no brands recommended.</p><span class="btn">Read the guide →</span></a>
<a class="card" href="ev-charging-cost-per-mile-explained.html"><span class="tag">Article</span><h2 style="margin:.4rem 0">EV charging cost per mile, explained</h2><p>Cost per mile is one division. The hard part is choosing the right two numbers. Here is how it works, and why your real figure may differ from a calculator's.</p><span class="btn">Read the article →</span></a>
<a class="card" href="ev-home-vs-public-charging-cost.html"><span class="tag">Article</span><h2 style="margin:.4rem 0">Home vs public EV charging: cost per mile</h2><p>Home charging and public charging are priced very differently. Here are the published prices, the VAT difference and what that does to a year's charging bill.</p><span class="btn">Read the article →</span></a>
<a class="card" href="ev-tariffs-off-peak-charging.html"><span class="tag">Article</span><h2 style="margin:.4rem 0">EV tariffs and off-peak charging</h2><p>An EV tariff makes electricity cheaper at certain hours, usually overnight. Whether it saves you money depends on the rest of your home's use too. Here is how to think it through.</p><span class="btn">Read the article →</span></a>
<a class="card" href="ev-charging-calculator-limits.html"><span class="tag">Article</span><h2 style="margin:.4rem 0">What an EV charging calculator leaves out</h2><p>A charging calculator answers one question: what does the electricity cost? It does not answer what the car costs to run. Here is what is missing, with sources.</p><span class="btn">Read the article →</span></a>
<a class="card" href="calculators/ev-charging.html"><span class="tag">Calculator</span><h2 style="margin:.4rem 0">EV charging cost calculator</h2><p>Estimate home and public electric-car charging costs, using the same example rates and price-cap reference figure as our electric cars guide. Illustration only, not a tariff or advice.</p><span class="btn">Open the calculator →</span></a>
</div>
""",
)
