#!/usr/bin/env python3
"""Refresh data/gilt-prices.json for the Gilt calculator and Gilt ladder calculator.

Gilt list (name, ISIN, coupon, maturity, coupon dates, current ex-dividend date): UK Debt Management Office,
Gilts in Issue (report D1A), conventional gilts only. Prices: clean prices per £100 nominal shown on Hargreaves
Lansdown's UK gilt price list, matched by ISIN. Prices are a snapshot on the day this runs, never estimated.

    python3 scripts/update_gilt_prices.py --dry-run   # fetch, check and print; writes nothing
    python3 scripts/update_gilt_prices.py             # write data/gilt-prices.json (then rebuild)
    python3 scripts/update_gilt_prices.py --dmo-file D1A.xml   # use a D1A XML saved from the DMO site (if it shows a bot check)

Never invents a value: if either page can't be fetched or parsed, or fewer than 80% of DMO gilts get a price, or any
price is out of range, it exits 1 and changes nothing. A gilt with no matching price is kept with "price": null, so the
page asks for the price instead. It doesn't commit or push.
"""
import datetime, html, json, re, sys, urllib.request, xml.etree.ElementTree as ET

DMO_URL = "https://www.dmo.gov.uk/data/XmlDataReport?reportCode=D1A"
DMO_PAGE = "https://www.dmo.gov.uk/data/gilt-market/gilts-in-issue/"
HL_URL = "https://www.hl.co.uk/shares/corporate-bonds-gilts/bond-prices/uk-gilts"
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"}
OUT = "data/gilt-prices.json"

def get(url, want=None):
    """Fetch with curl (the DMO site often drops Python's urllib), trying a few user agents because the DMO's bot
    check sometimes blocks one and not another; urllib as a last resort. want(text) -> True when the page looks right."""
    import subprocess, time
    agents = ["Mozilla/5.0", UA["User-Agent"], "Mozilla/5.0 (MoneyBySharma build)"]
    last = ""
    for attempt in range(2):
        for ua in agents:
            try:
                r = subprocess.run(["curl", "-sS", "-L", "-m", "60", "-A", ua, url], capture_output=True, timeout=90)
                if r.returncode == 0 and r.stdout:
                    last = r.stdout.decode("utf-8", "replace")
                    if want is None or want(last): return last
            except Exception:
                pass
        time.sleep(5)
    try:
        last = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40).read().decode("utf-8", "replace")
        if want is None or want(last): return last
    except Exception as e:
        fail("couldn't fetch %s (%s)" % (url, e))
    return last

def fail(msg):
    print("update_gilt_prices: " + msg + " – nothing changed.", file=sys.stderr)
    sys.exit(1)

FR = {"¼": .25, "½": .5, "¾": .75, "⅛": .125, "⅜": .375, "⅝": .625, "⅞": .875}
def coupon(name):
    m = re.match(r"\s*([\d]*)\s*([¼½¾⅛⅜⅝⅞])?\s*(\d+/\d+)?\s*%", name)
    if not m: return None
    c = float(m.group(1) or 0) + FR.get(m.group(2) or "", 0)
    if m.group(3):
        a, b = m.group(3).split("/"); c += int(a) / int(b)
    return round(c, 4)

def dmo(path=None):
    xml = (open(path, encoding="utf-8").read() if path else get(DMO_URL, lambda t: "<View_GILTS_IN_ISSUE" in t)).strip()
    if not xml.startswith("<"): fail("DMO D1A report didn't return XML")
    try: root = ET.fromstring(xml)
    except ET.ParseError: fail("DMO D1A report isn't valid XML (perhaps a bot check page)")
    out, cob = [], None
    for e in root:
        a = e.attrib
        if a.get("INSTRUMENT_TYPE", "").strip() != "Conventional": continue
        cob = a["CLOSE_OF_BUSINESS_DATE"][:10]
        c = coupon(a["INSTRUMENT_NAME"])
        if c is None: fail("couldn't read the coupon from " + a["INSTRUMENT_NAME"])
        out.append({"name": a["INSTRUMENT_NAME"].strip(), "isin": a["ISIN_CODE"].strip(), "coupon": c,
                    "maturity": a["REDEMPTION_DATE"][:10], "dividendDates": a.get("DIVIDEND_DATES", "").strip(),
                    "exDiv": (a.get("CURRENT_EX_DIV_DATE") or "")[:10] or None})
    if len(out) < 40 or not cob: fail("only %d conventional gilts found in D1A" % len(out))
    out.sort(key=lambda g: (g["maturity"], g["name"]))
    return out, cob

def hl():
    s = get(HL_URL, lambda t: "GB00" in t)
    t = re.sub(r"<script.*?<\/script>|<style.*?</style>", "", s, flags=re.S)
    t = html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " | ", t)))
    t = re.sub(r"(\|\s*)+", "| ", t)
    rows = {}
    pat = re.compile(r"(GB00[A-Z0-9]{8}) \| [A-Z0-9]{6,7} \| ([\d.]+) \| (\d{1,2} [A-Z][a-z]+ \d{4}) \| ([\d.]+) \| (-?[\d.]+) \|")
    for m in pat.finditer(t):
        isin, cp, mat, price, ytm = m.groups()
        rows[isin] = {"coupon": float(cp), "maturity": datetime.datetime.strptime(mat, "%d %B %Y").date().isoformat(),
                      "price": float(price), "ytm": float(ytm)}
    if len(rows) < 40: fail("only %d gilt prices parsed from the HL page" % len(rows))
    return rows

def main():
    dry = "--dry-run" in sys.argv
    path = sys.argv[sys.argv.index("--dmo-file") + 1] if "--dmo-file" in sys.argv else None
    gilts, cob = dmo(path)
    prices = hl()
    today = datetime.date.today().isoformat()  # the box clock is UK time
    matched = 0
    for g in gilts:
        p = prices.get(g["isin"])
        g["price"] = None
        if not p: continue
        if abs(p["coupon"] - g["coupon"]) > 1e-6 or p["maturity"] != g["maturity"]:
            fail("HL row for %s doesn't match the DMO coupon/maturity" % g["isin"])
        if not (1 <= p["price"] <= 200): fail("price %s for %s is out of range" % (p["price"], g["isin"]))
        g["price"] = p["price"]; matched += 1
    live = [g for g in gilts if g["maturity"] > today]
    if matched < 0.8 * len(live): fail("only %d of %d gilts have an HL price" % (matched, len(live)))
    data = {
        "listSource": "UK Debt Management Office – Gilts in Issue (report D1A), conventional gilts",
        "listSourceUrl": DMO_PAGE, "closeOfBusiness": cob,
        "priceSource": "Hargreaves Lansdown – UK gilt prices (clean price per £100 nominal, indicative, no time shown on the page)",
        "priceSourceUrl": HL_URL, "pricesChecked": today, "pricesCheckedTime": datetime.datetime.now().strftime("%H:%M"), "fetched": today,
        "note": "Prices are a snapshot on the date checked, not live. Gilt prices change every trading day: use the price your broker quotes.",
        "gilts": gilts,
    }
    print("gilts", len(gilts), "with price", matched, "cob", cob, "checked", today)
    for g in gilts[:3] + gilts[-2:]: print(" ", g["name"], g["maturity"], g["price"], "HL YTM", prices.get(g["isin"], {}).get("ytm"))
    if dry: return
    json.dump(data, open(OUT, "w"), indent=2, ensure_ascii=False)
    # HL's own yields, kept only for the maths check in tests (not shown on the site)
    json.dump({"checked": today, "ytm0": {k: v["ytm"] for k, v in prices.items()}, "price": {k: v["price"] for k, v in prices.items()}},
              open("tests/gilt-hl-ytm-check.json", "w"), indent=1)
    print("wrote", OUT)

if __name__ == "__main__":
    main()
