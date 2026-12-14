# pages40.py - "Octopus + Tesla Powerwall 3: which tariff and settings to choose" (PREVIEW, 14 Dec 2026).
# Requested by Max (Chief of Staff) for Subhash; preview only: noindex, off the sitemap, out of site search.
# Exec'd from build.py AFTER the search index is built (so it stays out of search), like the other preview pages.
# Rates: data/octopus-rates-F.json, written by scripts/update_octopus_rates.py (refreshed daily by .github/workflows/octopus-rates.yml).
# The page loads that JSON at runtime (assets/octopus-powerwall.js) so it stays current without a rebuild; the same JSON is
# baked into the page as a dated fallback, which is why the workflow commits this page's HTML together with the JSON.
# Going live (after Subhash approves): move the exec line in build.py to before the search index (next to pages37), delete the PREVIEW_PAGES/noindex lines at the bottom,
# and drop the 'Draft preview' card. The page then joins search and the sitemap.
import json as _json
_OP = "home-battery-octopus-powerwall-3.html"
_OPD = _json.load(open("data/octopus-rates-F.json"))
_OPCHK = "14 December 2026"
def _ol(u, t): return f'<a href="{u}">{t}</a>'
_OCT = {
 "flux": "https://octopus.energy/smart/flux/", "iog": "https://octopus.energy/smart/intelligent-octopus-go/",
 "agile": "https://octopus.energy/smart/agile/", "out": "https://octopus.energy/smart/outgoing/",
 "mpan": "https://octopus.energy/help-and-faqs/articles/how-do-i-get-an-export-mpan/",
 "tc": "https://octopus.energy/policies/smart-tariffs-terms-and-condition/", "iflux": "https://octopus.energy/intelligent-flux-faqs/",
 "api": "https://api.octopus.energy/v1/products/",
 "pw3": "https://energylibrary.tesla.com/docs/Public/EnergyStorage/Powerwall/3/Datasheet/en-uk/Powerwall-3-Datasheet-EN.pdf",
 "tesla": "https://www.tesla.com/support/energy/powerwall/mobile-app/advanced-settings"}
_baked = _json.dumps(_OPD, separators=(",", ":")).replace("</", "<\\/")
pages[_OP] = page(_OP,
 "Octopus and Tesla Powerwall 3: Which Tariff and Settings to Choose – MoneyBySharma",
 "Intelligent Octopus Go, Octopus Flux or Agile with a Tesla Powerwall 3, solar and an export tariff: how each works, which Tesla app settings go with it, live Octopus rates for Yorkshire and a simple yearly cost estimator. Information only.",
 ph('<a href="home-battery-hub.html">Home battery</a> › Octopus and Powerwall 3', "Octopus + Tesla Powerwall 3: which tariff and settings to choose",
    "For homes with solar, a Tesla Powerwall 3 and an export tariff. How the Octopus options differ, what to set in the Tesla app for each, and a simple estimate of the yearly cost. Information only, not advice.")
 + W('''
<style>.oct-cards{display:none;gap:.7rem;margin:.6rem 0}.oct-card{background:#e7f2ef;border-radius:10px;padding:.8rem .9rem}.oct-card h4{margin:0 0 .2rem;font-family:Georgia,serif;color:#0f4c45;font-size:1rem}.oct-card .big{font-family:Georgia,serif;font-size:1.6rem;color:#0f4c45;margin:.1rem 0 .4rem}.oct-card dl{margin:0;display:grid;grid-template-columns:1fr auto;gap:.15rem .8rem;font-size:.9rem}.oct-card dt{color:#4a5a57}.oct-card dd{margin:0;text-align:right}@media(max-width:720px){.oct-cards{display:grid}.oct-tbl{display:none}}</style>
<div class="card" style="background:#fff7ec;border-left:5px solid #d9822b;margin:1rem 0"><p style="margin:0"><strong>Draft preview.</strong> This page is not published yet. It is hidden from search engines and not in the sitemap.</p></div>
<p class="hint"><strong>This is information, not financial advice.</strong> MoneyBySharma is not authorised or regulated by the Financial Conduct Authority (FCA). Nothing here is a personal recommendation to choose any tariff, supplier, battery or installer. Tariffs, rates and eligibility rules change, and your own use will differ from our example. Check Octopus Energy's own pages before you switch.</p>

<h2 id="who">Who this page is for</h2>
<p>You have, or are about to have, solar panels and a Tesla Powerwall 3, and you are weighing up the Octopus Energy tariffs that suit a battery: Intelligent Octopus Go (for an electric car), Octopus Flux, and Agile Octopus. We compare how each one works, what to set on the battery, and roughly what each might cost over a year for a home like yours. We use region F (Yorkshire, which includes York). Other regions have different rates.</p>
<p>New to batteries and tariffs? Start with <a href="home-battery-time-of-use-tariffs.html">time-of-use tariffs and home batteries</a> and <a href="home-battery-smart-export-guarantee.html">the Smart Export Guarantee</a>.</p>

<h2 id="picker">Which option fits which situation</h2>
<div class="grid g3">
<div class="card"><span class="tag">You have an EV</span><h3 style="margin:.4rem 0">Intelligent Octopus Go + an Outgoing tariff</h3>
<p>Octopus gives your whole home a low "night" rate between 23:30 and 05:30, and smart-charges a compatible car or charger at low rates for up to six hours a day. The rest of the day is at the higher day rate, so a battery mainly helps by covering your evening use. Your export rate is separate. Octopus lists which export tariffs it can be paired with (see the gotchas below).</p>
<p class="hint">Fits when: a supported EV or home charger does most of your charging at home.</p></div>
<div class="card"><span class="tag">Solar + battery</span><h3 style="margin:.4rem 0">Octopus Flux</h3>
<p>One combined import and export tariff with three prices a day: a low rate from 02:00 to 05:00, a high rate from 16:00 to 19:00, and a middle rate the rest of the time. The idea is to fill the battery in the early hours and send energy to the grid in the 16:00 to 19:00 peak, when the export rate is highest. Octopus says you schedule the battery yourself. You need solar and a home battery to join.</p>
<p class="hint">Fits when: you have solar and a battery, and you are happy to run the battery on a fixed daily pattern.</p></div>
<div class="card"><span class="tag">Half-hourly prices</span><h3 style="margin:.4rem 0">Agile Octopus + Agile Outgoing Octopus</h3>
<p>Import and export prices change every half-hour, following wholesale prices, and are published for the next day (Octopus says between 4pm and 8pm). Import is capped at 100p/kWh. Prices can be very low at times and high in the evening peak. Octopus says it suits people who can shift a lot of their use, for example with solar and a battery.</p>
<p class="hint">Fits when: you are comfortable with prices that move daily, and your battery can be scheduled around them.</p></div>
</div>
<p style="margin-top:1rem"><strong>A note on Octopus Go and Cosy.</strong> Octopus Go is the original EV tariff with a cheap window from 00:30 to 05:30, and Cosy Octopus is described by Octopus as a heat pump tariff. We show the Go rates in the table below for reference, but we do not model either, because Intelligent Octopus Go and Flux are the usual choices for a home with an EV, solar and a battery.</p>
<p class="hint">Intelligent Octopus Flux is a different tariff from Octopus Flux: Octopus controls your battery instead of you. Octopus's FAQ lists Tesla among the compatible batteries, but says the tariff is currently only for customers who bought their solar and battery from Octopus. See ''' + _ol(_OCT["iflux"], "Intelligent Octopus Flux FAQ") + ''' (checked ''' + _OPCHK + ''').</p>

<h2 id="rates">The rates we checked</h2>
<div class="card" style="background:#e7f2ef;margin:.5rem 0 1rem"><p id="oct-stamp" style="margin:0" aria-live="polite">Loading the latest rates…</p></div>
<h3>Import tariffs (include VAT)</h3>
<div id="oct-rates-import"><noscript><p>The rate tables need JavaScript.</p></noscript></div>
<h3>Export tariffs (no VAT on export payments)</h3>
<div id="oct-rates-export"></div>
<p id="oct-agile-note" class="hint"></p>
<p class="hint">Source: ''' + _ol(_OCT["api"], "Octopus Energy public API") + ''' (products and their electricity tariffs for region F), read by a script that refreshes the page's data each day after Octopus publishes next-day Agile prices. Tariff codes are the exact ones used. The IOG, Flux, Prime and Outgoing fixed rates are fixed until Octopus changes them. "12M Fixed" products have an exit fee, see Octopus's product page before relying on one.</p>

<h2 id="settings">What to set in the Tesla app for each option</h2>
<p>These are the four settings that matter for a tariff: how the battery decides when to charge and discharge, whether it may charge from the grid, whether it may export stored energy, and how much it keeps back for a power cut. We describe them in general terms. Tesla's own words for them vary by app version and country, and when we prepared this page we could not open Tesla's support page to check the exact option names, so please confirm them on ''' + _ol(_OCT["tesla"], "Tesla Support: Powerwall app, Advanced settings") + '''. We only quote the Powerwall 3 specification from Tesla's ''' + _ol(_OCT["pw3"], "Powerwall 3 datasheet") + ''' (13.5 kWh usable, up to 5 kW charge power for a single unit, 89% solar-to-battery-to-home efficiency).</p>
<div class="grid g3">
<div class="card"><h3 style="margin:.2rem 0 .5rem">Intelligent Octopus Go + Outgoing</h3><ul>
<li><strong>Battery mode:</strong> follow the tariff, with the cheap window set to 23:30–05:30. Why: the day rate is far higher than the night rate, so the battery earns its keep by covering the evening.</li>
<li><strong>Grid charging:</strong> on if you want the battery topped up in the night window, because night power is cheap. Off keeps it solar-only.</li>
<li><strong>Export:</strong> spare solar only is usually enough. Why: a flat export rate is much lower than the day import rate, so stored energy is usually worth more used at home.</li></ul></div>
<div class="card"><h3 style="margin:.2rem 0 .5rem">Octopus Flux</h3><ul>
<li><strong>Battery mode:</strong> follow the tariff, with the cheap period 02:00–05:00 and the peak 16:00–19:00. Why: those two prices drive the saving. Octopus suggests charging in the first and discharging in the second.</li>
<li><strong>Grid charging:</strong> on, so the battery can fill in the 02:00–05:00 window when solar was short. Why: that rate is about 10p below the middle rate.</li>
<li><strong>Export:</strong> allow battery export if you want it to sell into the 16:00–19:00 peak, when the Flux export rate is highest. Choose spare solar only if you would rather keep the energy for the evening.</li></ul></div>
<div class="card"><h3 style="margin:.2rem 0 .5rem">Agile + Agile Outgoing</h3><ul>
<li><strong>Battery mode:</strong> fixed time periods do not map neatly onto half-hourly prices. We could not confirm a built-in way for the Tesla app to follow Agile prices (unverified), so you may need a manual schedule, or a different tariff.</li>
<li><strong>Grid charging:</strong> on only if you can control when it charges. Charging at the wrong half-hour can cost more than it saves.</li>
<li><strong>Export:</strong> allow battery export only if your schedule targets the highest-paid half-hours, because Agile Outgoing varies a lot through the day.</li></ul></div>
</div>
<div class="card" style="margin-top:1rem"><p style="margin:0"><strong>Backup reserve (the share of the battery kept back for power cuts) is the same on every option.</strong> Set it by how much power-cut cover you want, not by the tariff. Every percent you hold back is energy the tariff cannot use. For example, a 20% reserve on a 13.5 kWh battery keeps 2.7 kWh back and leaves 10.8 kWh to work with.</p></div>
<p class="hint">Settings above are general guidance and a description of the model on this page, not instructions from Octopus or Tesla. The Powerwall's mode names, and whether it can take a tariff with these exact periods, are for Tesla to confirm.</p>
<p>On Intelligent Octopus Go, Octopus's page talks about connecting a car or charger in the Octopus app and does not mention batteries, so treat the Powerwall as something you schedule yourself in the Tesla app. (Octopus's ''' + _ol(_OCT["tc"], "smart tariff terms") + ''' also say you give Octopus control of your registered low-carbon equipment and agree not to join third-party demand-response schemes while on the tariff.)</p>

<h2 id="calc">Estimate your yearly cost on each option</h2>
<p class="hint">Illustration only. The inputs start at generic example figures, not anyone's real bills. Change them to yours. The estimate is for one "average day" repeated for the year, so it smooths out summer and winter.</p>
<div style="margin-top:.8rem">
<form id="oct-form" class="cp-in" style="max-width:38rem" novalidate aria-labelledby="oct-in-h" data-rates="data/octopus-rates-F.json"><h3 id="oct-in-h" style="margin-top:0">Your figures</h3>
<div class="cp-f"><label for="oct-use">Home electricity use (kWh per day, not counting the EV)</label><input id="oct-use" type="number" min="0" step="0.5" value="10"></div>
<div class="cp-f"><label for="oct-solar">Solar generation</label><div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.5rem"><input id="oct-solar" type="number" min="0" step="50" value="3500"><select id="oct-solar-unit" aria-label="Solar unit"><option value="year" selected>kWh a year</option><option value="day">kWh a day</option></select></div></div>
<div class="cp-f"><label for="oct-batt">Battery size, usable (kWh)</label><input id="oct-batt" type="number" min="0" step="0.5" value="13.5"><p class="cp-hint">A Powerwall 3 is 13.5 kWh usable (Tesla datasheet). Use 0 for no battery.</p></div>
<div class="cp-f"><label for="oct-ev">Electric car charging (optional)</label><div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.5rem"><input id="oct-ev" type="number" min="0" step="100" value="7000"><select id="oct-ev-unit" aria-label="EV unit"><option value="miles" selected>miles a year</option><option value="kwh">kWh a year</option></select></div></div>
<div class="cp-f"><label for="oct-iog-export">Export tariff paired with Intelligent Octopus Go</label><select id="oct-iog-export"></select></div>
<details class="cp-adv"><summary>Assumptions you can change</summary>
<div class="cp-f"><label for="oct-mpk">Car efficiency (miles per kWh)</label><input id="oct-mpk" type="number" min="0.5" step="0.1" value="3.5"><p class="cp-hint">Octopus's own Intelligent Octopus Go page uses 3.5 as typical.</p></div>
<div class="cp-f"><label for="oct-eta">Battery round-trip efficiency (%)</label><input id="oct-eta" type="number" min="50" max="100" value="89"><p class="cp-hint">89% is the Powerwall 3 datasheet's solar-to-battery-to-home figure. We use it for grid charging too.</p></div>
<div class="cp-f"><label for="oct-kw">Battery charge and discharge power (kW)</label><input id="oct-kw" type="number" min="0.5" step="0.5" value="5"><p class="cp-hint">Datasheet: charge power configurable up to 5 kW for one unit.</p></div>
<div class="cp-f"><label for="oct-evkw">Car charger power (kW)</label><input id="oct-evkw" type="number" min="1" step="0.5" value="7"></div>
<div class="cp-f"><label><input id="oct-grid" type="checkbox" checked> Battery may charge from the grid</label></div>
<div class="cp-f"><label><input id="oct-bexp" type="checkbox" checked> Battery may export to the grid when that pays</label></div>
</details>
<div class="cp-btns"><button class="btn" type="submit">Update estimate</button><button class="btn btn-alt" type="reset">Reset</button></div>
</form>
<div class="cp-out" id="oct-results" aria-live="polite" style="margin-top:1.1rem"><h3 style="margin-top:0">Estimated yearly cost</h3><p id="oct-result-sum" class="hint">Loading…</p>
<div id="oct-result-wrap"><div class="oct-cards" id="oct-result-cards"></div><div class="table-scroll oct-tbl"><table id="oct-result"><caption class="sr">Estimated yearly cost on each option</caption><thead><tr><th scope="col">Option</th><th scope="col">Bought</th><th scope="col">Exported</th><th scope="col">Standing</th><th scope="col">Net a year</th><th scope="col">Battery saves</th></tr></thead><tbody id="oct-result-body"></tbody></table></div></div>
<p class="hint">"Saved by the battery" is the same home with no battery on the same tariff, minus the figure shown. These are estimates, not quotes. The option with the lowest figure for these inputs is not necessarily the right one for you: eligibility, risk and your car, meter and installer all matter.</p>
</div></div>

<h3 id="assumptions">How the estimate works</h3>
<ul>
<li><strong>One average day, repeated for 365 days.</strong> Solar and home use are spread across the day with fixed shapes: solar peaks around midday between 07:00 and 17:00; home use is lowest overnight and highest from 16:00 to 22:00. Real days, and real seasons, differ a lot.</li>
<li><strong>Solar covers your home first.</strong> Spare solar can fill the battery or be exported.</li>
<li><strong>The battery fills from the cheapest source and empties into the most valuable use,</strong> once a day, limited by its size, power and efficiency. It only moves energy when it gains at least 2p per kWh after losses (a rough allowance for wear and margin). Switch off the grid charging and export tick-boxes to see the difference.</li>
<li><strong>The car</strong> charges in the cheapest half-hours of the day on every option, up to your charger's power. On Intelligent Octopus Go that is the 23:30–05:30 window. We ignore solar charging the car.</li>
<li><strong>Agile</strong> uses the average price for each half-hour over the period shown in the rates box. A real battery schedule that chases each day's prices could do better or worse. Agile and Agile Outgoing prices change daily, so the next month may look very different.</li>
<li><strong>Standing charges</strong> are included for import (rates in the table above). No limit on export power is applied, although your connection may have one. Not included: the cost of the equipment, exit fees, smart-meter or switching delays, or any discounts or credits.</li>
</ul>

<h3 id="example">Worked example</h3>
<p id="oct-example" class="hint">Loading…</p>
<p class="hint">The example uses the default inputs above: 10 kWh a day of home use, 3,500 kWh of solar a year, a 13.5 kWh battery and 7,000 EV miles a year at 3.5 miles per kWh (2,000 kWh). It repeats the same sums as the calculator, with the rates shown at the top of this page.</p>

<h2 id="gotchas">Things to check before you switch</h2>
<ul>
<li><strong>You need an export MPAN before you can be paid for exporting.</strong> An export MPAN is not assigned to a home automatically: it is created for your generating equipment. Octopus says you need your installer's MCS certificate and the DNO confirmation, and that the network operator usually takes one to four weeks to create it. (''' + _ol(_OCT["mpan"], "Octopus: How do I get an export MPAN?") + ''', checked ''' + _OPCHK + ''')</li>
<li><strong>Flux and Intelligent Octopus Go are separate tariffs and cannot be combined.</strong> Octopus's terms say Octopus Flux is a combined import and export tariff, and that you cannot be on any other tariff while on it, apart from Octopus Power Pack export. To join Flux you need smart meters for import and export, solar and a home battery, your G98 or G99 certificate and your MCS certificate. (''' + _ol(_OCT["tc"], "Octopus smart tariff terms, section 2.7") + ''' and ''' + _ol(_OCT["flux"], "Octopus Flux") + ''', checked ''' + _OPCHK + ''')</li>
<li><strong>Switching takes time.</strong> Octopus says it generally takes around 14 days to connect to a smart meter before a Flux switch can complete, and the export MPAN can take one to four weeks on top, with a few days either side to apply and enrol. (''' + _ol(_OCT["flux"], "Octopus Flux") + ''' and ''' + _ol(_OCT["out"], "Outgoing Octopus") + ''', checked ''' + _OPCHK + ''')</li>
<li><strong>Intelligent Octopus Go has eligibility rules.</strong> It is for customers with a battery-electric or plug-in hybrid car that charges mainly at the home Octopus supplies. You must download the Octopus app and register your car or charger within 7 days of signing up, and keep at least one such device registered, or you can be moved to another tariff. Octopus says it cannot guarantee a car or charger will be compatible, and you must not join third-party demand-response schemes while on the tariff. (''' + _ol(_OCT["tc"], "Octopus smart tariff terms, section 2.3") + ''' and ''' + _ol(_OCT["iog"], "Intelligent Octopus Go") + ''', checked ''' + _OPCHK + ''')</li>
<li><strong>Export tariffs can only be paired with certain import tariffs.</strong> Octopus's terms list the Octopus Outgoing Smart Export Guarantee, Outgoing Octopus, Prime Outgoing Octopus and Agile Outgoing Octopus as compatible with Intelligent Octopus Go. (''' + _ol(_OCT["tc"], "Octopus smart tariff terms, section 2.3.1.2") + ''', checked ''' + _OPCHK + ''')</li>
<li><strong>Agile prices move.</strong> Rates for the next day are set between 4pm and 8pm, unit rates are capped at 100p/kWh including VAT, and Octopus says Agile suits people who can shift a lot of their use. You need a smart meter. (''' + _ol(_OCT["agile"], "Agile Octopus") + ''', checked ''' + _OPCHK + ''')</li>
<li><strong>With Flux you schedule the battery yourself.</strong> Octopus says so on its Flux page. Its own suggestion is to charge between 02:00 and 05:00 and discharge between 16:00 and 19:00.</li>
</ul>

<h2 id="sources">Sources and dates checked</h2>
<ul class="src-list">
<li>''' + _ol(_OCT["api"], "Octopus Energy public API: products, tariffs, unit rates and standing charges") + ''' for region F. The date and time of the last check is shown above the rates, and refreshed each day.</li>
<li>''' + _ol(_OCT["iog"], "Octopus Energy: Intelligent Octopus Go") + ''', ''' + _ol(_OCT["flux"], "Octopus Flux") + ''', ''' + _ol(_OCT["agile"], "Agile Octopus") + ''', ''' + _ol(_OCT["out"], "Outgoing Octopus") + ''' (all checked ''' + _OPCHK + ''').</li>
<li>''' + _ol(_OCT["tc"], "Octopus Energy: Smart tariffs terms and conditions") + ''' (IOG terms updated 11 November 2026; Flux terms updated 15 February 2024), ''' + _ol(_OCT["mpan"], "Octopus: How do I get an export MPAN?") + ''', ''' + _ol(_OCT["iflux"], "Intelligent Octopus Flux FAQ") + ''' (checked ''' + _OPCHK + ''').</li>
<li>''' + _ol(_OCT["pw3"], "Tesla: Powerwall 3 datasheet (UK, 2026)") + ''' (checked ''' + _OPCHK + ''').</li>
</ul>
<p class="hint">See also: <a href="home-battery-hub.html">Home battery hub</a>, <a href="calculators/home-battery.html">Home battery payback calculator</a>, <a href="ev-tariffs-off-peak-charging.html">EV tariffs and off-peak charging</a>.</p>
<script type="application/json" id="oct-baked">''' + _baked + '''</script>
'''), scripts=("octopus-powerwall.js",))
# Preview only: noindex, not in the sitemap, not in site search (this file is exec'd after the search index is built).
PREVIEW_PAGES.add(_OP)
pages[_OP] = pages[_OP].replace('<link rel="icon"', '<meta name="robots" content="noindex"><link rel="icon"', 1)
# Link from the Home battery hub (preview branch only, until the page is approved).
_hub = pages["home-battery-hub.html"]
_card = '<a class="card" href="' + _OP + '"><span class="tag">Guide</span><h2 style="margin:.4rem 0">Octopus + Tesla Powerwall 3: which tariff and settings to choose</h2><p>Intelligent Octopus Go, Octopus Flux or Agile with solar, a Powerwall 3 and an export tariff: how each works, the battery settings that go with it, live Octopus rates and a yearly cost estimator.</p><span class="btn">Read the guide →</span></a>\n</div>\n'
if _card not in _hub:
    _i = _hub.rfind("</div>\n")
    pages["home-battery-hub.html"] = _hub[:_i] + _card + _hub[_i + len("</div>\n"):]
