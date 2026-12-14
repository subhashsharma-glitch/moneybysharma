#!/usr/bin/env python3
"""Refresh data/octopus-rates-F.json from Octopus Energy's public API (region F: Yorkshire, incl. York).

Stdlib only. Run from the repo root:  python3 scripts/update_octopus_rates.py
 - Every figure comes straight from https://api.octopus.energy/v1/products/ (no keys needed).
 - Import rates are incl. VAT; export rates carry no VAT.
 - On ANY fetch or parse failure the script exits non-zero and leaves the JSON file untouched.
 - If nothing but the timestamp would change, the file is left alone (no noisy commits).
 - Agile: average price for each UK half-hour of the day over the last 28 complete UK days of published prices.
Used by .github/workflows/octopus-rates.yml (daily after Octopus publishes next-day Agile prices) and by hand.
"""
import json, os, re, sys, time, urllib.request, urllib.error, datetime as dt
from zoneinfo import ZoneInfo

API = "https://api.octopus.energy/v1"
REGION = "F"
UK = ZoneInfo("Europe/London")
UTC = dt.timezone.utc
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "octopus-rates-F.json")
AGILE_DAYS = 28

# role -> (exact Octopus display_name, is_variable). The newest available product with that name is used,
# so a new product version (e.g. AGILE-24-10-01 -> a later code) is picked up automatically.
IMPORTS = {
    "agile":     ("Agile Octopus", True),
    "iog":       ("Intelligent Octopus Go", True),
    "iog_fixed": ("Intelligent Octopus Go 12M Fixed", False),
    "flux":      ("Octopus Flux Import", True),
    "go":        ("Octopus Go", True),
}
EXPORTS = {
    "agile_out": ("Agile Outgoing Octopus", True),
    "flux_out":  ("Octopus Flux Export", True),
    "out_var":   ("Outgoing Octopus", True),
    "out_prime": ("Prime Outgoing Octopus 12M Fixed", False),
    "out_seg":   ("Octopus Outgoing Smart Export Guarantee", False),
}

def get(url, tries=3):
    last = None
    for n in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "moneybysharma-rates/1.0 (+https://moneybysharma.co.uk)", "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.load(r)
        except Exception as e:  # network, HTTP, JSON
            last = e; time.sleep(2 * (n + 1))
    raise RuntimeError(f"fetch failed: {url}: {last}")

def pages(url):
    out = []
    while url:
        d = get(url); out += d["results"]; url = d.get("next")
    return out

def iso(t): return dt.datetime.fromisoformat(t.replace("Z", "+00:00"))

def find_product(products, name, variable, now):
    c = [p for p in products if p["display_name"] == name and p["is_variable"] == variable and not p["is_business"]
         and iso(p["available_from"]) <= now and (not p["available_to"] or iso(p["available_to"]) > now)]
    if not c: raise RuntimeError(f"product not found: {name}")
    return sorted(c, key=lambda p: iso(p["available_from"]))[-1]

def tariff_for(code):
    d = get(f"{API}/products/{code}/")
    for k in ("single_register_electricity_tariffs", "dual_register_electricity_tariffs", "four_rate_ev_electricity_tariffs"):
        t = (d.get(k) or {}).get("_" + REGION)
        if t:
            dd = t.get("direct_debit_monthly") or next(iter(t.values()))
            return d, dd["code"], k
    raise RuntimeError(f"no region {REGION} tariff for {code}")

def rate_at(rows, t):
    for r in rows:
        if iso(r["valid_from"]) <= t and (not r["valid_to"] or t < iso(r["valid_to"])): return r["value_inc_vat"]
    raise RuntimeError("no rate covers " + t.isoformat())

def current(rows, now):
    return rate_at(rows, now)

def day_slots(rows, uk_date):
    """48 half-hour prices (p/kWh) for a UK calendar day, in UK local time order."""
    start = dt.datetime.combine(uk_date, dt.time(0, 0), UK)
    out = []
    for i in range(48):
        t = (start.astimezone(UTC) + dt.timedelta(minutes=30 * i))  # UTC walk; on DST days slots still map to local clock times below
        local = dt.datetime.combine(uk_date, dt.time(i // 2, 30 * (i % 2)), UK).astimezone(UTC)
        out.append(round(rate_at(rows, local), 4))
    return out

def bands(slots):
    """Collapse 48 slots into [{from,to,p}] runs."""
    out, s = [], 0
    for i in range(1, 49):
        if i == 48 or slots[i] != slots[s]:
            f = lambda n: "%02d:%02d" % ((n // 2) % 24, 30 * (n % 2))
            out.append({"from": f(s), "to": f(i), "p": slots[s]}); s = i
    return out

def standing(code_prod, tcode, now):
    rows = pages(f"{API}/products/{code_prod}/electricity-tariffs/{tcode}/standing-charges/")
    return round(current(rows, now), 4)

def main():
    now = dt.datetime.now(UTC)
    uk_today = now.astimezone(UK).date()
    products = pages(f"{API}/products/?is_business=false&page_size=200&available_at=" + now.strftime("%Y-%m-%dT%H:%M:%SZ"))
    imp, exp = {}, {}
    window_from = (now - dt.timedelta(days=AGILE_DAYS + 3)).strftime("%Y-%m-%dT%H:%M:%SZ")
    window_to = (now + dt.timedelta(days=2)).strftime("%Y-%m-%dT%H:%M:%SZ")
    agile_meta = {}
    for role, (name, var) in list(IMPORTS.items()) + list(EXPORTS.items()):
        is_exp = role in EXPORTS
        p = find_product(products, name, var, now)
        detail, tcode, kind = tariff_for(p["code"])
        base = f"{API}/products/{p['code']}/electricity-tariffs/{tcode}"
        e = {"product_code": p["code"], "tariff_code": tcode, "display_name": p["display_name"], "available_from": p["available_from"],
             "is_variable": p["is_variable"], "term_months": p.get("term"), "description": (detail.get("description") or "").strip()}
        if is_exp:
            e["standing_p_day"] = 0.0
        else:
            try: e["standing_p_day"] = standing(p["code"], tcode, now)
            except RuntimeError: raise
        if role == "agile" or role == "agile_out":
            rows = pages(f"{base}/standard-unit-rates/?page_size=1500&period_from={window_from}&period_to={window_to}")
            by_day = {}
            for r in rows:
                s = iso(r["valid_from"]).astimezone(UK)
                by_day.setdefault(s.date(), {})[s.hour * 2 + s.minute // 30] = r["value_inc_vat"]
            full = sorted(d for d, v in by_day.items() if len(v) == 48)
            use = [d for d in full if d <= uk_today + dt.timedelta(days=1)][-AGILE_DAYS:]
            if len(use) < 14: raise RuntimeError("not enough Agile days: " + role)
            prof = [round(sum(by_day[d][i] for d in use) / len(use), 4) for i in range(48)]
            allv = [x for d in use for x in by_day[d].values()]
            e["slots"] = prof
            e["stats"] = {"mean": round(sum(allv) / len(allv), 2), "min": round(min(allv), 2), "max": round(max(allv), 2), "days": len(use)}
            e["period"] = {"from": use[0].isoformat(), "to": use[-1].isoformat()}
            last_pub = max(iso(r["valid_to"]) for r in rows if r["valid_to"])
            e["published_until"] = last_pub.astimezone(UK).strftime("%Y-%m-%d %H:%M")
            # the rates published for the next UK day, if they are out yet (48 half-hours)
            tomorrow = uk_today + dt.timedelta(days=1)
            e["next_day_published"] = tomorrow in by_day and len(by_day[tomorrow]) == 48
            if e["next_day_published"]:
                t = by_day[tomorrow]; e["next_day"] = {"date": tomorrow.isoformat(), "slots": [round(t[i], 4) for i in range(48)]}
        elif kind == "four_rate_ev_electricity_tariffs":
            day = pages(f"{base}/day-unit-rates/")
            night = pages(f"{base}/night-unit-rates/")
            m = re.search(r"between\s+(\d\d):(\d\d)\s*-\s*(\d\d):(\d\d)", detail.get("description") or "")
            if not m: raise RuntimeError("cannot read the off-peak window for " + p["code"])
            a, b = int(m[1]) * 2 + int(m[2]) // 30, int(m[3]) * 2 + int(m[4]) // 30
            dr, nr = round(current(day, now), 4), round(current(night, now), 4)
            e["slots"] = [nr if (a <= i or i < b) else dr for i in range(48)] if a > b else [nr if a <= i < b else dr for i in range(48)]
            e["day_p"], e["night_p"] = dr, nr
            e["offpeak_window"] = "%02d:%02d-%02d:%02d" % (int(m[1]), int(m[2]), int(m[3]), int(m[4]))
        else:
            ps = (dt.datetime.combine(uk_today, dt.time(0, 0), UK) - dt.timedelta(hours=2)).astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
            pe = (dt.datetime.combine(uk_today + dt.timedelta(days=1), dt.time(0, 0), UK) + dt.timedelta(hours=2)).astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
            rows = pages(f"{base}/standard-unit-rates/?page_size=200&period_from={ps}&period_to={pe}")
            e["slots"] = day_slots(rows, uk_today)
        if "slots" in e and role not in ("agile", "agile_out"): e["bands"] = bands(e["slots"])
        (exp if is_exp else imp)[role] = e
    uk_now = now.astimezone(UK)
    data = {
        "schema": 1, "region": REGION, "region_name": "Yorkshire (includes York)",
        "source": "https://api.octopus.energy/v1/products/",
        "updated_at": uk_now.isoformat(timespec="minutes"),
        "rates_for_uk_date": uk_today.isoformat(),
        "agile_period": imp["agile"]["period"],
        "note": "Import rates are p/kWh including VAT, standing charges p/day including VAT, export rates p/kWh (no VAT). slots = 48 half-hours from 00:00 UK local time.",
        "import": imp, "export": exp,
    }
    # keep the file as is when only the timestamp would change
    try: old = json.load(open(OUT))
    except Exception: old = None
    def core(d): return None if d is None else {k: v for k, v in d.items() if k != "updated_at"}
    if core(old) == core(data):
        print("octopus rates unchanged (" + data["rates_for_uk_date"] + ")"); return 0
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    tmp = OUT + ".tmp"
    with open(tmp, "w") as f: json.dump(data, f, indent=1, sort_keys=False); f.write("\n")
    os.replace(tmp, OUT)
    print("octopus rates written", data["updated_at"])
    return 0

if __name__ == "__main__":
    try: sys.exit(main())
    except Exception as ex:
        print("octopus rates NOT updated:", ex, file=sys.stderr); sys.exit(1)
