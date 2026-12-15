# pages41.py - "Octopus export price planner" (LIVE, approved by Subhash 15 Dec 2026: "apply our template to this and publish this").
# Exec'd from build.py right after pages40.py so the page joins site search and the sitemap. Its Home battery hub card lives in scripts/pages37.py
# (never splice into pages['home-battery-hub.html'] here: by now that string is the whole page including the footer).
# The tool itself is assets/export-price-planner.js. It reads live prices from Octopus's public API in the visitor's browser; nothing is baked in.
_EP = "home-battery-export-price-planner.html"
_EPCHK = "15 December 2026"
def _epl(u, t): return f'<a href="{u}" target="_blank" rel="noopener">{t}</a>'
_EPS = {
 "pw3": "https://energylibrary.tesla.com/docs/Public/EnergyStorage/Powerwall/3/Datasheet/en-uk/Powerwall-3-Datasheet-EN.pdf",
 "agile": "https://octopus.energy/smart/agile/", "out": "https://octopus.energy/smart/outgoing/",
 "tc": "https://octopus.energy/policies/smart-tariffs-terms-and-condition/",
 "api": "https://developer.octopus.energy/rest/", "prod": "https://api.octopus.energy/v1/products/",
 "gsp": "https://api.octopus.energy/v1/industry/grid-supply-points/?postcode=YO8"}
pages[_EP] = page(_EP,
 "Octopus Export Price Planner for Home Batteries – MoneyBySharma",
 "See today's and tomorrow's half-hourly Octopus export prices, the highest-paying window, and a rough estimate for your home battery. Live from Octopus's public API. Information only.",
 ph('<a href="home-battery-hub.html">Home battery</a> › Export price planner', "Octopus export price planner",
    "See what Octopus pays for each half hour of electricity you send to the grid, find the highest-paying window, and get a rough estimate for your battery. Information only, not advice.")
 + W('''
<style>
.ep-app{margin:1.2rem 0}
.ep-sub{margin:.2rem 0 .6rem;color:var(--muted)}
.ep-tabs{display:flex;flex-wrap:wrap;gap:.5rem;margin:.8rem 0 .3rem}
.ep-tab,.ep-seg button{font:inherit;font-weight:700;cursor:pointer;border-radius:999px;min-height:44px}
.ep-tab{border:2px solid var(--teal);background:#fff;color:var(--teal);padding:.4rem 1rem}
.ep-tab[aria-pressed="true"]{background:var(--teal);color:#fff}
.ep-tab:disabled{border-color:var(--line);color:var(--muted);cursor:not-allowed;background:#fff}
.ep-status{margin:.3rem 0 1rem;color:var(--muted);font-size:.92rem;display:flex;flex-wrap:wrap;gap:.3rem 1rem;align-items:center}
.ep-link{background:none;border:0;padding:.4rem 0;font:inherit;font-weight:700;color:var(--teal-2);text-decoration:underline;cursor:pointer;min-height:44px}
.ep-hero{background:#d9822b;color:#14211f;border-radius:var(--radius);padding:1.3rem;display:grid;grid-template-columns:1.25fr 1fr;gap:1.3rem;align-items:start}
.ep-hero h3{font-family:Georgia,"Iowan Old Style","Times New Roman",serif;font-size:clamp(1.4rem,4.6vw,2rem);line-height:1.15;margin:.7rem 0 .5rem;color:#14211f}
.ep-hero p{margin:0;color:#14211f}
.ep-seg{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;font-weight:700}
.ep-seg button{border:2px solid #14211f;background:transparent;color:#14211f;padding:.2rem .9rem}
.ep-seg button[aria-pressed="true"]{background:#14211f;color:#fff}
.ep-earn{background:rgba(255,255,255,.62);border-radius:12px;padding:1rem}
.ep-earn h3{font-size:1.05rem;margin:0 0 .5rem}
.ep-earn dl{margin:0}
.ep-row{display:flex;justify-content:space-between;gap:.8rem;padding:.35rem 0;border-bottom:1px solid rgba(20,33,31,.2)}
.ep-row:last-child{border-bottom:0;font-weight:700;font-size:1.1rem}
.ep-row dt,.ep-row dd{margin:0}
.ep-row dd{font-variant-numeric:tabular-nums;white-space:nowrap}
.ep-fine{font-size:.85rem;margin-top:.7rem!important}
.ep-bad{font-weight:700;margin-top:.7rem!important}
.ep-msg{background:var(--warn-bg);border:2px solid var(--warn);color:var(--ink);border-radius:var(--radius);padding:1rem}
.ep-msg p{margin:.4rem 0 0;color:var(--ink)}
.ep-card{background:#fff;border:1px solid var(--line);border-radius:var(--radius);padding:1.1rem 1.2rem;margin-top:1.2rem;box-shadow:var(--shadow)}
.ep-card h3{margin:0 0 .2rem}
.ep-card .hint{margin:.2rem 0 .8rem}
.ep-chartbox{position:relative;touch-action:pan-y;-webkit-tap-highlight-color:transparent}
.ep-chartbox svg{display:block;max-width:100%}
.ep-chartbox text{fill:#4a5a57;font-size:12px;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
.ep-chartbox .ep-nowt{fill:#14211f;font-weight:700}
.ep-b.lo{fill:#b8c4c1}.ep-b.hi{fill:#176b60}.ep-b.win{fill:#d9822b;stroke:#14211f;stroke-width:1}
.ep-b.on{stroke:#14211f;stroke-width:2}
.ep-grid{stroke:var(--line);stroke-width:1}
.ep-now{stroke:#14211f;stroke-width:2;stroke-dasharray:4 4}
.ep-tip{position:absolute;pointer-events:none;background:#14211f;color:#fff;padding:.35rem .6rem;border-radius:8px;font-size:.85rem;white-space:nowrap;transform:translate(-50%,-115%);display:none;z-index:2}
.ep-legend{display:flex;flex-wrap:wrap;gap:.4rem 1.2rem;margin:.7rem 0 0;padding:0;list-style:none;font-size:.9rem}
.ep-legend li::before{content:"";display:inline-block;width:14px;height:14px;border-radius:3px;margin-right:.45rem;vertical-align:-2px;background:var(--c);border:1.5px solid #14211f}
.ep-best{list-style:none;margin:0;padding:0}
.ep-best li{display:flex;justify-content:space-between;gap:.8rem;padding:.55rem 0;border-bottom:1px solid var(--line)}
.ep-best li:last-child{border-bottom:0}
.ep-best b{font-variant-numeric:tabular-nums;white-space:nowrap}
.ep-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:.9rem;margin-top:.9rem}
details.ep-card>summary{cursor:pointer;font-family:Georgia,"Iowan Old Style","Times New Roman",serif;font-weight:700;font-size:1.15rem;color:var(--teal);min-height:44px;display:flex;align-items:center}
.ep-table-wrap summary{cursor:pointer;font-weight:700;color:var(--teal-2);min-height:44px;display:flex;align-items:center}
@media(max-width:760px){.ep-hero{grid-template-columns:1fr;padding:1.1rem}}
</style>
<p class="hint"><strong>This is information, not financial advice.</strong> MoneyBySharma is not authorised or regulated by the Financial Conduct Authority (FCA). Nothing here is a personal recommendation to choose any tariff, supplier, battery or installer. The estimate uses your own figures and the assumptions listed below it. Real results will differ.</p>

<h2 id="intro">What this tool shows</h2>
<p>Some Octopus Energy export tariffs, such as Agile Outgoing Octopus, pay a different price for electricity you send to the grid in every half hour. A home battery can hold power back and send it out when the price is higher. This page loads the current prices live from Octopus, draws a bar for each half hour, and points out the highest-paying window. Pick your region and export tariff in the settings. Fixed export tariffs also work: they pay the same all day, so the page tells you there is no window to find.</p>
<p>Want to look at other providers too, such as EDF? Try the <a href="home-battery-export-planner-providers.html">export price planner that compares providers</a>.</p>
<p>Want to compare whole tariffs, such as Intelligent Octopus Go, Octopus Flux and Agile, for a home with solar and a Tesla Powerwall 3? See <a href="home-battery-octopus-powerwall-3.html">Octopus + Tesla Powerwall 3: which tariff and settings to choose</a>.</p>

<h2 id="planner">Today's and tomorrow's export prices</h2>
<div class="ep-app" id="ep-app">
<noscript><p class="ep-msg">This tool needs JavaScript to load live prices from Octopus. You can still see the tariffs on <a href="https://octopus.energy/smart/outgoing/" target="_blank" rel="noopener">Octopus's own page</a>.</p></noscript>
<p class="ep-sub" id="ep-sub"></p>
<div class="ep-tabs" id="ep-tabs" role="group" aria-label="Choose a day"></div>
<div class="ep-status" id="ep-status" aria-live="polite"></div>
<section class="ep-hero" id="ep-hero" aria-live="polite" aria-label="Highest-paying window and estimate"></section>

<section class="ep-card" aria-labelledby="ep-ch">
<h3 id="ep-ch">Price for every half hour</h3>
<p class="hint">Tap or hover over the chart to see a price. Taller bars pay more for each unit you send to the grid. Prices are in pence per kWh, in UK time.</p>
<div class="ep-chartbox" id="ep-chartbox"></div>
<ul class="ep-legend">
<li style="--c:#d9822b">Highest-paying window</li>
<li style="--c:#176b60">Also in the top quarter of prices</li>
<li style="--c:#b8c4c1">Lower prices</li>
</ul>
<details class="ep-table-wrap" style="margin-top:.6rem"><summary>Show all the prices as a table</summary><div id="ep-table"></div></details>
</section>

<section class="ep-card" aria-labelledby="ep-lh">
<h3 id="ep-lh">Highest-paying half hours</h3>
<p class="hint" id="ep-listlead"></p>
<ul class="ep-best" id="ep-best"></ul>
</section>

<details class="ep-card" id="ep-settings">
<summary>Settings for your home</summary>
<div class="ep-fields">
<div><label for="ep-region">Your region</label><select id="ep-region"></select></div>
<div><label for="ep-product">Your export tariff</label><select id="ep-product"><option>Loading tariffs…</option></select></div>
<div><label for="ep-usable">Battery energy you can use (kWh)</label><input id="ep-usable" type="number" inputmode="decimal" min="1" step="0.1"></div>
<div><label for="ep-reserve">Keep in reserve (%)</label><input id="ep-reserve" type="number" inputmode="decimal" min="0" max="90" step="1"></div>
<div><label for="ep-limit">Most you can export (kW)</label><input id="ep-limit" type="number" inputmode="decimal" min="0.5" step="0.1"></div>
<div><label for="ep-importRate">Your cheapest import rate (p per kWh)</label><input id="ep-importRate" type="number" inputmode="decimal" min="0" step="0.1"></div>
</div>
<p class="hint" style="margin-top:.9rem">The starting figures are examples, not quotes: replace them with your own. Tesla's UK datasheet lists 13.5 kWh of usable battery energy for one Powerwall 3. Your export limit depends on how your system was set up and what your network operator approved, so check your installation paperwork. Your cheapest import rate is what it costs to refill the battery, for example an overnight rate. Your region depends on your postcode, and your energy bill or supplier can confirm it. Settings are saved in this browser only.</p>
</details>
</div>

<h2 id="how">How the estimate works</h2>
<ul>
<li><strong>Window.</strong> We look at every run of 1, 2, 3 or 4 hours (your choice) and pick the one with the highest average export price. Today, only windows that haven't finished are counted.</li>
<li><strong>Energy.</strong> The battery energy you can use, less the percentage you keep in reserve, or your export limit multiplied by the hours in the window, whichever is smaller.</li>
<li><strong>Income.</strong> That energy multiplied by the window's average export price.</li>
<li><strong>Refill cost.</strong> The energy sent out, divided by 0.9, multiplied by your cheapest import rate. <strong>The 0.9 is our assumption</strong> that 90% of the energy put into the battery comes back out. It is a round number, not a measured figure for your battery. Tesla's datasheet quotes 89% for solar to battery to home or grid, and other routes through the battery will differ.</li>
<li><strong>Not included:</strong> standing charges, solar power that would otherwise have been used or exported, battery wear, tariff rules, and any tax on the income. The window only looks at prices, so it can't know your own use through the evening.</li>
</ul>

<h2 id="know">Things to know</h2>
<ul>
<li><strong>Tomorrow's prices.</strong> For Agile Octopus, Octopus says the next day's prices are updated between 4pm and 8pm, usually nearer 4pm. Its terms say between 16:00 and 22:00, normally nearer 16:00. We couldn't find Octopus's own published time for Agile Outgoing, so this page doesn't promise one. It checks again every few minutes until tomorrow's prices appear, then turns on the Tomorrow button.</li>
<li><strong>Fixed and banded tariffs.</strong> A fixed export rate pays the same all day. Some tariffs, such as Prime Outgoing Octopus, have a higher rate for a few hours a day. The tool handles both.</li>
<li><strong>VAT.</strong> We use the price Octopus lists including VAT. For Agile Outgoing the API shows the same figure with and without VAT.</li>
<li><strong>Joining.</strong> To be paid for export you need an export MPAN and a smart meter, and not every import tariff can be paired with every export tariff. The <a href="home-battery-octopus-powerwall-3.html#gotchas">Octopus + Powerwall 3 page</a> explains what to check first.</li>
<li><strong>If prices won't load.</strong> The tool shows a message and keeps the last prices it got. Press Refresh now to try again.</li>
</ul>

<h2 id="sources">Sources and dates checked</h2>
<ul class="src-list">
<li>''' + _epl(_EPS["prod"], "Octopus Energy public API: products and unit rates") + ''' and ''' + _epl(_EPS["gsp"], "its postcode lookup of regions") + ''' (region letters and names spot-checked against it on ''' + _EPCHK + ''' for six postcodes, for example YO8 gives M and NE1 gives F). The prices on this page are read live from the API each time you visit.</li>
<li>''' + _epl(_EPS["pw3"], "Tesla: Powerwall 3 datasheet (UK)") + ''' for 13.5 kWh of usable battery energy and the 89% efficiency figure (checked ''' + _EPCHK + ''').</li>
<li>''' + _epl(_EPS["agile"], "Octopus Energy: Agile Octopus") + ''' (prices updated between 4pm and 8pm, usually nearer 4pm) and ''' + _epl(_EPS["tc"], "Octopus smart tariffs terms and conditions") + ''', clause 2.2.1 (checked ''' + _EPCHK + ''').</li>
<li>''' + _epl(_EPS["out"], "Octopus Energy: Outgoing Octopus") + ''' for the export tariffs, including Agile Outgoing, and the smart meter requirement (checked ''' + _EPCHK + ''').</li>
<li>The 90% round trip, the 20% reserve, the 5 kW export limit and the 7p import rate are our own starting assumptions, not figures from Octopus or Tesla.</li>
</ul>
<p class="hint">See also: <a href="home-battery-hub.html">Home battery hub</a>, <a href="home-battery-octopus-powerwall-3.html">Octopus + Powerwall 3</a>, <a href="home-battery-export-planner-providers.html">Export price planner: compare providers</a>, <a href="home-battery-smart-export-guarantee.html">the Smart Export Guarantee and home batteries</a>, <a href="calculators/home-battery.html">Home battery payback calculator</a>.</p>
'''), scripts=("export-price-planner.js",))
