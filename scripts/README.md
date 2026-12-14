
## Weekly annuity reference-rate refresh

`annuities.html` estimates use `data/annuity-rates.json`, copied from Hargreaves Lansdown's published table
(https://www.hl.co.uk/retirement/annuities/best-buy-rates, updated weekly). To refresh (e.g. every Monday):

    python3 scripts/update_annuity_rates.py --dry-run   # check it parses and see the figures
    python3 scripts/update_annuity_rates.py             # update JSON (quote date + checked date) and rebuild
    git diff --stat && git commit -am "Annuity reference rates: HL quotes dated <date>" && git push

The script never invents values: if the page can't be fetched or parsed (missing date, missing row, changed
columns, out-of-range figure, older date than stored) it exits 1 and changes nothing. It doesn't commit or push.
Provider cards keep their own hand-checked date (`AN_PCHK` in scripts/pages18.py); update it only after re-checking those pages.

## Annuity figures by provider (Which? article)

The "Income by provider and pot size" tables on `annuities.html` use `data/annuity-providers.json`, copied from the Which?
annuity rates article (figures from MoneyHelper's comparison tool, £100,000, ages 65 and 70):
https://www.which.co.uk/money/pensions-and-retirement/accessing-your-pensions/annuities/annuity-rates-aQGfH6W5n2rm
Which? updates it roughly monthly. To refresh:

    python3 scripts/update_annuity_providers.py --dry-run   # parse and print; writes nothing
    python3 scripts/update_annuity_providers.py             # update figures, quote date, checked date; rebuild
    git diff --stat && git commit -am "Annuity provider figures: Which? dated <date>" && git push

Same never-invent rule: if any table, column, provider, figure or date can't be parsed, it exits 1 and changes nothing.
Which?'s highest-first ordering is ignored; providers stay A to Z. Other pot sizes on the page are scaled from £100k and labelled.

## Paper Trading Experiment (paper-trading.html)

`paper-trading.html` is the "Paper Trading Experiment" page: a Grok Bot Terminal-style dashboard (equity per book,
agent panels, activity log) followed by open positions and closed trades for each book. It is built by
`scripts/pages11.py` from `data/paper-trades.json`, a copy of Chase's cleaned export
(`/workspace/paper-trading/public/paper-trades.json`, written by `export_public.py`). To refresh:

    python3 scripts/update_paper_trades.py --push   # validate, rebuild in a clean origin/main checkout, commit, push

Books and fields:
- `atr` (IA-ATR signals) and `x_buzz` (X buzz) are required; their fields and strict checks are unchanged.
- `meme_jup` (Solana meme coins, Jupiter prices, paper only) is optional. Until it appears the page shows the book as
  "starting — first trades coming soon" at $10,000; once present it is picked up automatically. Used fields:
  `start_cash`, `cash`, `position_size`, `start_date`, `open_positions[]` (`ticker`, `name`, `entry_time_uk`/`entry_date`,
  `entry_price`, `units`, `cost_basis`, `latest_price`, `latest_price_time_uk`, `price_source`,
  `market_value_after_exit_cost_usd`/`market_value_usd`, `unrealised_pnl_usd`, `unrealised_pnl_pct`),
  `closed_trades[]` (`ticker`, `entry_*`, `exit_*`, `units`, `pnl_usd`, `pnl_pct`, `exit_reason`), `totals`
  (`equity_at_market_usd`, `realised_pnl_usd`, `unrealised_pnl_usd`, `total_pnl_pct`, counts), `last_scan` (or `last_run`:
  `time_uk`, `coins_scanned`, `momentum_candidates`, `rug_check_rejections`) and `notes`.
- Each book may carry a `log` array (`time_uk`, `stage`, `action`, `ticker`, `reason`); the activity log merges them,
  newest first. A book without `log` gets entries derived from its trades. Missing fields show "–"; extra fields are ignored.
Agent panel status lines are derived from these fields; nothing is estimated.

## Weekly topics (weekly-topics.html + home-page block)
The @moneybysharma weekly topic calendar is data-driven:
- **Data:** `data/weekly-topics.json` → `{"weeks": [{"week": 13, "start": "2027-01-24", "topic": "…", "page": "/isa-guide"}]}`. `start` is the ISO date the week starts, a Sunday (UK time); `page` is the site path (with or without `.html`).
- **Builder:** `scripts/pages20.py` (exec'd by `scripts/build.py`) generates `weekly-topics.html` (linked from the Learn menu) and inserts the compact "This week's topic" block on the home page, just above "Today's key numbers".
- **To add weeks:** append entries to `weeks` in the JSON (keep `week` numbers in order), then run `python3 scripts/build.py && python3 scripts/garmin_chrome.py`, check the page, commit and push. The sitemap and search index update automatically.
- **Missing pages:** if `page` is empty or doesn't match a page in the build, the topic shows "Page coming soon" with no link (never a 404). The build prints the weeks that are "coming soon". When the guide exists, just rebuild.
- **Current week:** highlighted at build time (fallback without JavaScript) and again in the browser by the Europe/London date, so the highlight moves each Monday without a rebuild. Rebuild occasionally anyway, so the no-JS fallback stays current.

## Gilt calculator and Gilt ladder calculator (calculators/gilt-calculator.html, calculators/gilt-ladder.html)

Built by `scripts/pages39.py` (exec'd from pages32.py, so both join the calculators index, search and the sitemap). The sums are
`DEFS.giltcalc` and `DEFS.giltladder` in `assets/calc-pro.js`. Data: `data/gilt-prices.json`, which holds the DMO gilts in issue
(report D1A, conventional gilts only) plus a dated snapshot of clean prices from Hargreaves Lansdown's UK gilt price list
(https://www.hl.co.uk/shares/corporate-bonds-gilts/bond-prices/uk-gilts), matched by ISIN. The pages show the checked date and time
and warn readers when the prices are more than 3 days old.

### Weekday price refresh (step by step, from a fresh clone)

Run everything from the repo root, in a fresh clone or worktree of origin/main (not someone's working copy). Commit as
"Subhash Sharma" <334298032+subhashsharma-glitch@users.noreply.github.com>, wrap git in `timeout`, never force-push.

    timeout 60 git fetch origin && git checkout -B gilt-refresh origin/main
    python3 scripts/update_gilt_prices.py --dry-run   # 1. fetch and check; prints the counts and a few prices; writes nothing
    python3 scripts/update_gilt_prices.py             # 2. writes data/gilt-prices.json and tests/gilt-hl-ytm-check.json
    python3 scripts/build.py && python3 scripts/garmin_chrome.py   # 3. rebuild the site
    git status --short                                # 4. expect only: data/gilt-prices.json, tests/gilt-hl-ytm-check.json,
                                                      #    calculators/gilt-calculator.html, calculators/gilt-ladder.html
    git checkout -- <any other changed file>          # 5. revert unrelated churn (weekly topic, Kids Corner daily item, tools/garmin-insights)
    git commit -am "Gilt prices: HL snapshot checked <YYYY-MM-DD HH:MM>"
    timeout 60 git fetch origin && timeout 60 git rebase origin/main   # paper-trades pushes every 4 hours around :23
    timeout 120 git push origin HEAD:main

What the script checks (it never invents a value): if the DMO or HL page can't be fetched or parsed, any HL row's coupon or
maturity doesn't match the DMO's, any price is outside 1–200, or fewer than 80% of gilts get a price, it prints the reason,
exits 1 and changes nothing. In that case stop: don't commit, and the site keeps the last good snapshot. A gilt with no HL
price is kept with "price": null, and the page asks the reader to type the price.

The DMO site sometimes shows a bot-check page instead of the XML; the script retries with a few user agents. If it still
fails, save the D1A XML from https://www.dmo.gov.uk/data/XmlDataReport?reportCode=D1A by hand and run
`python3 scripts/update_gilt_prices.py --dmo-file D1A.xml`. The box clock is UK time, so the checked date/time is UK time.
Tax dates on the pages are `_G39_TAX_CHK` in pages39.py; update them only after re-checking the GOV.UK/HMRC pages listed there.

## Kids Corner (changed 14 Dec 2026)

- The "Kids Corner" menu and footer links go to Pocket Town (`kids-corner/pocket-town/#map`). Pocket Town has a link and a card for the ages 7 to 11 page.
- ONE generic page, `kids-corner/ages-7-11/`, holds the Challenge of the day, the Planet Junglor picture book and the colour-in drawings (three levels). Data: `data/kids-corner.json`. No child is named anywhere: titles, summaries, alt text, file names, PDFs. The build stops if a name appears under kids-corner/ (guard at the end of pages38.py).
- Printables: `python3 scripts/make_kids_pdfs.py` rebuilds the PDFs from `scripts/content/kids-colour-art/` and the book data.
- `/kids-corner/`, the three old per-child folders and the old book URL are redirect stubs (meta refresh + JS + canonical, noindex, not in the sitemap or search), written by pages30.py. GitHub Pages has no server redirects.
- Pocket Town copy comes from /workspace/kids/pocket-town/content.json; pages38.py overrides the gallery wording on every build, so the old names cannot come back through that file.
- The daily rotation of the Challenge of the day now shows up in `kids-corner/ages-7-11/index.html`, which update_paper_trades.py lists as an allowed rollover file.
