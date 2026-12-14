# MoneyBySharma

UK personal-finance **information** site (not advice). Static HTML/CSS/JS, served by GitHub Pages from `main`.

- Refresh data (Bank of England Bank Rate, DMO gilts in issue): `python3 scripts/fetch_data.py`
- Rebuild pages: `python3 scripts/build.py`
- Calculator tests: `node tests/calc.test.js`
- Savings rates: edit `data/savings-rates.json` (schema: `data/savings-rates.schema.json`). Set `"status": "live"` only when every row is real and sourced.
- `CNAME` is set to `moneybysharma.co.uk`, but the custom domain is not yet switched on in Pages settings.
- Octopus rates (Octopus + Powerwall 3 page): `python3 scripts/update_octopus_rates.py` rewrites `data/octopus-rates-F.json` from Octopus's public API (region F). It is stdlib only and leaves the file untouched on any fetch failure. `.github/workflows/octopus-rates.yml` runs it at 17:30 and 20:30 UTC daily (Agile next-day prices appear about 4pm to 8pm UK) and commits the JSON and the page together. The page reads the JSON at runtime and keeps a dated copy baked in as a fallback.
