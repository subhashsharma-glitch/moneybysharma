# pages42.py - "Export price planner: compare providers" (LIVE, approved by Subhash 15 Dec 2026: generic version with a provider picker, starting with EDF and Octopus).
# Exec'd from build.py right after pages41.py so the page joins site search and the sitemap. Its Home battery hub card lives in scripts/pages37.py
# (never splice into pages['home-battery-hub.html'] here: by now that string is the whole page including the footer).
# Provider layer = data/export-tariffs.json (baked into the page as a fallback) + assets/export-providers.js (adapters) + assets/export-planner-providers.js (the tool).
import json as _json
_EPP = "home-battery-export-planner-providers.html"
_EPPD = _json.load(open("data/export-tariffs.json"))
_EPPCHK = d(_EPPD["checked"])
def _eppl(u, t): return f'<a href="{u}" target="_blank" rel="noopener">{t}</a>'
_edf = [p for p in _EPPD["providers"] if p["id"] == "edf"][0]
_edfrows = "".join(
    f'<li><strong>{t["name"]}</strong>: {t["rate_p_per_kwh"]:g}p per kWh. ' + _eppl(t.get("rate_source_url") or t["source_url"], "EDF's page with this rate") + ", " + _eppl(t["terms_url"], "terms (PDF)") + f' (checked {d(t["checked"])}).</li>'
    for t in _edf["tariffs"])
_eppbaked = _json.dumps(_EPPD, separators=(",", ":")).replace("</", "<\\/")
pages[_EPP] = page(_EPP,
 "Export Price Planner: Compare Providers – MoneyBySharma",
 "Pick an energy provider, see its export tariffs, and see the half-hourly prices or flat rate with a rough home battery estimate. Starts with EDF and Octopus Energy. Information only.",
 ph('<a href="home-battery-hub.html">Home battery</a> › Export price planner: compare providers', "Export price planner: compare providers",
    "Pick an energy provider, see the export tariffs it lists, and see what each pays for electricity you send to the grid. Starts with EDF and Octopus Energy. Information only, not advice.")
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

.epp-fs{border:0;margin:.6rem 0 0;padding:0;min-width:0}
.epp-fs legend{font-weight:700;color:var(--ink);padding:0;margin-bottom:.5rem}
.epp-list{display:grid;gap:.6rem;grid-template-columns:1fr}
@media(min-width:760px){.epp-list{grid-template-columns:1fr 1fr}}
.epp-opt{position:relative;display:block;background:#fff;border:2px solid var(--line);border-radius:var(--radius);padding:.8rem .9rem .8rem 2.6rem;cursor:pointer;min-height:44px}
.epp-opt input{position:absolute;left:.85rem;top:.95rem;width:1.15rem;height:1.15rem;margin:0}
.epp-opt.on{border-color:var(--teal);background:var(--teal-50)}
.epp-opt:focus-within{outline:3px solid var(--teal-2);outline-offset:2px}
.epp-name{display:block;font-family:Georgia,"Iowan Old Style","Times New Roman",serif;font-weight:700;color:var(--teal);font-size:1.05rem}
.epp-meta{display:block;font-size:.85rem;font-weight:700;color:var(--ink);margin:.1rem 0 .25rem}
.epp-sum{display:block;font-size:.88rem;font-weight:400;color:var(--muted)}
.epp-step{font-family:Georgia,"Iowan Old Style","Times New Roman",serif;color:var(--teal);margin:1.4rem 0 .3rem}
.epp-h{font-weight:700;margin:.6rem 0 .2rem!important;color:var(--ink)!important}
#epp-info ul{margin:.2rem 0 .8rem;padding-left:1.2rem}
#epp-info li{margin:.25rem 0}
#epp-provnote p{margin:.4rem 0}
[hidden]{display:none!important}
</style>
<p class="hint"><strong>This is information, not financial advice.</strong> MoneyBySharma is not authorised or regulated by the Financial Conduct Authority (FCA). Nothing here is a personal recommendation to choose any tariff, supplier, battery or installer. Providers are listed in alphabetical order. The estimate uses your own figures and the assumptions listed below it. Real results will differ.</p>

<h2 id="intro">What this tool shows</h2>
<p>An export tariff pays you for electricity you send to the grid, for example from solar panels or a home battery. Some pay one rate all day. Others, such as Agile Outgoing Octopus, pay a different price in every half hour. Choose a provider, then one of its tariffs, and this page shows what it pays and who can join. For a time-varying tariff it also draws a bar for each half hour, points out the highest-paying window and gives a rough estimate for your battery.</p>
<p>We start with EDF and Octopus Energy. They publish their rates in different ways: Octopus's prices are read live from its public API each time you visit, while EDF has no public API, so we copy its published rates from EDF's website and show the date we checked. Looking only at Octopus? There is an <a href="home-battery-export-price-planner.html">Octopus-only export price planner</a>, and a wider guide to <a href="home-battery-octopus-powerwall-3.html">Octopus + Tesla Powerwall 3</a>.</p>

<div class="ep-app" id="epp-app">
<noscript><p class="ep-msg">This tool needs JavaScript. You can still see EDF's export tariffs on <a href="https://www.edfenergy.com/energy-efficiency/smart-export-tariff" target="_blank" rel="noopener">EDF's website</a> and Octopus's on <a href="https://octopus.energy/smart/outgoing/" target="_blank" rel="noopener">Octopus's website</a>.</p></noscript>
<h2 id="planner" class="epp-step">1. Choose a provider</h2>
<div class="ep-tabs" id="epp-providers" role="group" aria-label="Choose a provider"></div>
<div id="epp-provnote" class="hint" aria-live="polite"></div>

<h2 class="epp-step">2. Choose an export tariff</h2>
<div id="epp-tariffs" aria-live="polite"><p class="hint">Choose a provider above to see its export tariffs.</p></div>

<div id="epp-results" hidden>
<h2 class="epp-step">3. Prices and estimate</h2>
<p class="ep-sub" id="epp-sub"></p>
<div class="ep-tabs" id="epp-tabs" role="group" aria-label="Choose a day"></div>
<div class="ep-status" id="epp-status" aria-live="polite"></div>
<section class="ep-hero" id="epp-hero" aria-live="polite" aria-label="Highest-paying window and estimate"></section>

<section class="ep-card" aria-labelledby="epp-ch">
<h3 id="epp-ch">Price for every half hour</h3>
<p class="hint">Tap or hover over the chart to see a price. Taller bars pay more for each unit you send to the grid. Prices are in pence per kWh, in UK time.</p>
<div class="ep-chartbox" id="epp-chartbox"></div>
<ul class="ep-legend">
<li style="--c:#d9822b">Highest-paying window</li>
<li style="--c:#176b60">Also in the top quarter of prices</li>
<li style="--c:#b8c4c1">Lower prices (every bar is grey if the tariff pays one rate all day)</li>
</ul>
<details class="ep-table-wrap" style="margin-top:.6rem"><summary>Show all the prices as a table</summary><div id="epp-table"></div></details>
</section>

<section class="ep-card" id="epp-listcard" aria-labelledby="epp-lh">
<h3 id="epp-lh">Highest-paying half hours</h3>
<p class="hint" id="epp-listlead"></p>
<ul class="ep-best" id="epp-best"></ul>
</section>

<section class="ep-card" id="epp-info" aria-live="polite"></section>
</div>

<details class="ep-card" id="epp-settings">
<summary>Settings for your home</summary>
<div class="ep-fields">
<div id="epp-region-row"><label for="epp-region">Your region (for tariffs that vary by region)</label><select id="epp-region"></select></div>
<div><label for="epp-usable">Battery energy you can use (kWh)</label><input id="epp-usable" type="number" inputmode="decimal" min="1" step="0.1"></div>
<div><label for="epp-reserve">Keep in reserve (%)</label><input id="epp-reserve" type="number" inputmode="decimal" min="0" max="90" step="1"></div>
<div><label for="epp-limit">Most you can export (kW)</label><input id="epp-limit" type="number" inputmode="decimal" min="0.5" step="0.1"></div>
<div><label for="epp-importRate">Your cheapest import rate (p per kWh)</label><input id="epp-importRate" type="number" inputmode="decimal" min="0" step="0.1"></div>
</div>
<p class="hint" id="epp-region-note" style="margin-top:.9rem" hidden></p>
<p class="hint" style="margin-top:.9rem">The starting figures are examples, not quotes: replace them with your own. Tesla's UK datasheet lists 13.5 kWh of usable battery energy for one Powerwall 3. Your export limit depends on how your system was set up and what your network operator approved, so check your installation paperwork. Your cheapest import rate is what it costs to refill the battery, for example an overnight rate. The estimate only appears for tariffs whose price changes through the day. Settings are saved in this browser only.</p>
</details>
</div>

<h2 id="how">How the estimate works</h2>
<ul>
<li><strong>Window.</strong> We look at every run of 1, 2, 3 or 4 hours (your choice) and pick the one with the highest average export price. Today, only windows that haven't finished are counted.</li>
<li><strong>Energy.</strong> The battery energy you can use, less the percentage you keep in reserve, or your export limit multiplied by the hours in the window, whichever is smaller.</li>
<li><strong>Income.</strong> That energy multiplied by the window's average export price.</li>
<li><strong>Refill cost.</strong> The energy sent out, divided by 0.9, multiplied by your cheapest import rate. <strong>The 0.9 is our assumption</strong> that 90% of the energy put into the battery comes back out. It is a round number, not a measured figure for your battery. Tesla's datasheet quotes 89% for solar to battery to home or grid, and other routes through the battery will differ.</li>
<li><strong>Not included:</strong> standing charges, solar power that would otherwise have been used or exported, battery wear, tariff rules, and any tax on the income.</li>
</ul>

<h2 id="know">Things to know</h2>
<ul>
<li><strong>Not every tariff is open to you.</strong> Each tariff has its own rules, such as needing a smart meter that reads half-hourly, an MCS certificate, or being a customer of that supplier. Read the eligibility notes under the chart and the provider's own terms before you rely on a tariff.</li>
<li><strong>Fixed, variable and time-varying are different things.</strong> A fixed tariff holds its rate for a set term. A variable tariff can change after notice. A time-varying tariff pays a different price at different times of day. Only the last kind has a highest-paying window.</li>
<li><strong>EDF rates are copied by hand.</strong> We checked EDF's published rates on ''' + _EPPCHK + ''' and show that date on the page. We found no EDF export tariff on its website that pays different rates at different times of day, so EDF's tariffs are shown as one rate all day. If EDF changes a rate, this page will be out of date until we update it.</li>
<li><strong>Octopus tomorrow's prices.</strong> For Agile Octopus, Octopus says the next day's prices are updated between 4pm and 8pm, usually nearer 4pm. We couldn't find Octopus's own published time for Agile Outgoing, so this page doesn't promise one. It checks again every few minutes until tomorrow's prices appear.</li>
<li><strong>VAT.</strong> We use the price the provider lists. For Agile Outgoing the Octopus API shows the same figure with and without VAT.</li>
<li><strong>If prices won't load.</strong> The tool shows a message and keeps the last prices it got. Press Refresh now or Try again.</li>
</ul>

<h2 id="sources">Sources and dates checked</h2>
<ul class="src-list">
<li>''' + _eppl("https://www.edfenergy.com/energy-efficiency/smart-export-tariff", "EDF: Smart Export Guarantee tariffs") + ''' and ''' + _eppl("https://www.edfenergy.com/solar/solar-tariffs", "EDF: Solar tariffs") + ''' for the rates, and ''' + _eppl("https://www.edfenergy.com/eligibilityandfeatures?tab=battery-solar-heat-pump-tariffs", "EDF: eligibility and features") + ''' for who can join (all checked ''' + _EPPCHK + ''').</li>
<li>EDF tariffs included, with the rate EDF lists on ''' + _EPPCHK + ''':<ul>''' + _edfrows + '''</ul></li>
<li>EDF tariffs left out: ones EDF lists as withdrawn (for example Export 12m, Export Exclusive 12m V2 and Export+Earn), and anything for small businesses, which we haven't covered. We found no EDF export tariff with rates by time of day.</li>
<li>''' + _eppl("https://api.octopus.energy/v1/products/", "Octopus Energy public API: products and unit rates") + ''' and ''' + _eppl("https://octopus.energy/smart/outgoing/", "Octopus Energy: Outgoing Octopus") + ''', read live each time you visit. Region letters and names were spot-checked against ''' + _eppl("https://api.octopus.energy/v1/industry/grid-supply-points/?postcode=YO8", "Octopus's postcode lookup") + ''' on 15 December 2026 for six postcodes (for example YO8 gives M and NE1 gives F). Your energy bill can confirm your region.</li>
<li>''' + _eppl("https://octopus.energy/smart/agile/", "Octopus Energy: Agile Octopus") + ''' (prices updated between 4pm and 8pm, usually nearer 4pm) and ''' + _eppl("https://octopus.energy/policies/smart-tariffs-terms-and-condition/", "Octopus smart tariffs terms and conditions") + ''', clause 2.2.1 (checked 15 December 2026).</li>
<li>''' + _eppl("https://energylibrary.tesla.com/docs/Public/EnergyStorage/Powerwall/3/Datasheet/en-uk/Powerwall-3-Datasheet-EN.pdf", "Tesla: Powerwall 3 datasheet (UK)") + ''' for 13.5 kWh of usable battery energy and the 89% efficiency figure (checked 15 December 2026).</li>
<li>The 90% round trip, the 20% reserve, the 5 kW export limit and the 7p import rate are our own starting assumptions, not figures from any provider or from Tesla.</li>
</ul>
<p class="hint">See also: <a href="home-battery-hub.html">Home battery hub</a>, <a href="home-battery-export-price-planner.html">Octopus export price planner</a>, <a href="home-battery-octopus-powerwall-3.html">Octopus + Powerwall 3</a>, <a href="home-battery-smart-export-guarantee.html">the Smart Export Guarantee and home batteries</a>, <a href="calculators/home-battery.html">Home battery payback calculator</a>.</p>
<script type="application/json" id="epp-baked">''' + _eppbaked + '''</script>
'''), scripts=("export-providers.js", "export-planner-providers.js"))
