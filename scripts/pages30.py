# Kids Corner (exec'd from build.py after the search index). Data: data/kids-corner.json
# Pages live in sub-folders (kids-corner/ages-7-11/, ...), so relative links from page() get a ../ prefix.
# 14 Dec 2026 (Subhash): Kids Corner opens Pocket Town. The three per-child pages became ONE generic page for ages 7 to 11
# (kids-corner/ages-7-11/, no names anywhere). The old URLs (/kids-corner/, /saachi/, /vedaant/, /arjun/, the Planet Junglor book)
# are static redirect stubs: meta refresh + JS + canonical, noindex, not in the sitemap or the search index. GitHub Pages has no server redirects.
import os as _kc_os, re as _kc_re
KC = json.load(open("data/kids-corner.json"))
KC_CSS = '''<style>
.kc-hero{background:var(--teal-50);border-radius:var(--radius);padding:1.2rem 1.25rem;margin:1.5rem 0;border-left:6px solid var(--accent)}
.kc-kid{text-align:center}.kc-kid .kc-av{display:inline-flex;width:64px;height:64px;border-radius:50%;background:var(--teal);color:#fff;font-family:var(--serif);font-size:2rem;font-weight:700;align-items:center;justify-content:center;border:4px solid var(--accent)}
.kc-kid h3{margin:.6rem 0 .2rem}.kc-posts{display:grid;gap:1rem;margin:1rem 0 2rem}
.kc-post .kc-meta{font-size:.85rem;color:var(--muted)}.kc-soon{border:2px dashed var(--accent);background:var(--accent-50);text-align:center}
.kc-soon h3{color:var(--teal)}
@media(min-width:960px){.kc-gal{grid-template-columns:1fr 1fr}.kc-gal>:only-child{grid-column:1/-1}}
.kc-daily{margin:1.4rem 0 0;border-top:4px solid var(--accent);overflow-wrap:anywhere;overflow-x:hidden}
.kc-daily h2{margin:.45rem 0 .4rem;font-family:var(--serif);color:var(--teal)}
.kc-daily-text{font-size:1.15rem;margin:.3rem 0 .8rem}
.kc-daily-choices{display:flex;flex-direction:column;gap:.65rem;margin:0;padding:0;max-width:36rem}
.kc-daily-choice{display:block;width:100%;box-sizing:border-box;min-height:3rem;padding:.85rem 1rem;border-radius:12px;border:2px solid var(--teal);background:#fff;color:var(--teal);font:inherit;font-weight:700;text-align:left;cursor:pointer;overflow-wrap:anywhere;white-space:normal}
.kc-daily-choice:hover:not(:disabled){background:var(--teal-50)}
.kc-daily-choice:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.kc-daily-choice:disabled{cursor:default}
.kc-daily-choice.is-wrong{border-color:#9aa8a4;background:#f3f5f4;color:#4a5a57}
.kc-daily-choice.is-right{border-color:var(--teal);background:var(--teal);color:#fff}
.kc-daily-fb{margin:.8rem 0 0;padding:.8rem 1rem;border-radius:8px;overflow-wrap:anywhere;max-width:36rem;box-sizing:border-box}
.kc-daily-fb p{margin:0}
.kc-daily-fb.is-wrong{background:#fff4e8;border-left:4px solid var(--accent);color:#1e1206}
.kc-daily-fb.is-right{background:var(--teal-50);border-left:4px solid var(--teal);color:var(--teal)}
.kc-daily-answer-line{margin:.45rem 0 0;font-weight:700}
</style>'''
def _kc_fix(h, depth):
    pre = "../" * depth
    return _kc_re.sub(r'(\s(?:href|src|action)=")(?!https?:|mailto:|#|/|data:|\.\./)([^"]*)"', lambda m: f'{m.group(1)}{pre}{m.group(2)}"', h)
def _kc_write(fn, title, desc, body, depth, scripts=()):
    h = page(fn, title, desc, body, head=KC_CSS, scripts=scripts)
    h = _kc_fix(h, depth)
    _kc_os.makedirs(_kc_os.path.dirname(fn), exist_ok=True)
    open(fn + "index.html", "w").write(h)
# Challenge of the day (data/challenge-of-the-day.json). UK day-of-year mod 30.
import json as _kc_j
from zoneinfo import ZoneInfo as _kc_ZI
from datetime import datetime as _kc_dt
_KC_CH = _kc_j.load(open("data/challenge-of-the-day.json"))
assert len(_KC_CH) == 30, "need 30 daily challenges"
for _kc_it in _KC_CH:
    if _kc_it.get("type") != "riddle":
        continue
    _kc_ch = _kc_it.get("choices") or []
    assert len(_kc_ch) == 3, "each riddle needs 3 choices"
    assert sum(c == _kc_it.get("answer") for c in _kc_ch) == 1, "exactly one choice must match the answer"
    assert _kc_it.get("feedback_right") and _kc_it.get("feedback_wrong"), "each riddle needs feedback"
_kc_raw = _kc_j.dumps(_KC_CH, ensure_ascii=False, separators=(",", ":"))
if "</script" in _kc_raw.lower():
    raise SystemExit("challenge-of-the-day.json contains </script")
_kc_today = _kc_dt.now(_kc_ZI("Europe/London")).date()
_kc_item = _KC_CH[(_kc_today.timetuple().tm_yday % 30)]
_kc_kind = "Today's riddle" if _kc_item["type"] == "riddle" else "Today's challenge"
KC_DAILY = (
    '<section class="card kc-daily" id="kc-daily" aria-labelledby="kc-daily-h">'
    '<noscript><span class="tag">Challenge of the day</span>'
    f'<h2 id="kc-daily-h">{html.escape(_kc_kind)}</h2>'
    f'<p class="kc-daily-text">{html.escape(_kc_item["text"])}</p>'
    '<p class="hint">Turn on JavaScript to pick an answer or see today’s challenge.</p></noscript>'
    f'<script type="application/json" id="kc-daily-data">{_kc_raw}</script>'
    "</section>"
)
print("kids challenge of the day:", _kc_kind, "item", _kc_today.timetuple().tm_yday % 30)

KC_AGE_CSS = """<style>
.kc-jump ul{display:flex;flex-wrap:wrap;gap:.5rem;list-style:none;margin:1.2rem 0 0;padding:0}
.kc-jump a{display:inline-block;padding:.5rem .9rem;border-radius:999px;border:2px solid var(--teal);color:var(--teal);font-weight:700;text-decoration:none;min-height:2.5rem;box-sizing:border-box}
.kc-jump a:hover{background:var(--teal-50)}
.kc-sec{margin:2rem 0 0}.kc-sec>h2{margin-bottom:.3rem}
.kc-lvl{margin:1.4rem 0 .2rem;font-family:var(--serif);color:var(--teal)}
.kc-sheets{display:grid;grid-template-columns:1fr;gap:1rem;margin:.8rem 0 1.5rem}
@media(min-width:640px){.kc-sheets{grid-template-columns:1fr 1fr}}
@media(min-width:1000px){.kc-sheets{grid-template-columns:1fr 1fr 1fr}}
.kc-sheet{display:flex;flex-direction:column;gap:.5rem;min-width:0;overflow-wrap:anywhere}
.kc-sheet h4{margin:.2rem 0 0;font-family:var(--serif);color:var(--teal);font-size:1.15rem}
.kc-sheet p{margin:0}.kc-sheet .kc-pic{display:block;background:#fff;border:1px solid var(--line);border-radius:10px;padding:.4rem;box-sizing:border-box}
.kc-sheet .kc-pic img{display:block;width:100%;height:auto;max-height:22rem;object-fit:contain}
.kc-sheet .btn{margin-top:auto;text-align:center;align-self:flex-start}
.kc-story{display:grid;grid-template-columns:1fr;gap:1rem;align-items:center}
@media(min-width:760px){.kc-story{grid-template-columns:1fr 1.2fr}}
.kc-story img{display:block;width:100%;height:auto;border-radius:10px}
.kc-btns{display:flex;flex-wrap:wrap;gap:.6rem;margin:.6rem 0 0}
.kc-back{margin:2rem 0}
</style>"""
_AG = KC["page"]; _AGS = _AG["slug"]; _ABASE = f"kids-corner/{_AGS}/"
def _kc_sheet(p):
    full = f'{_ABASE}{p["img"]}'
    return (f'<article class="card kc-sheet" id="{p["slug"]}"><span class="tag">{html.escape(p.get("kind","Drawing"))}</span>'
            f'<a class="kc-pic" href="{full}" title="Open the drawing full size"><img src="{full}" alt="{html.escape(p["alt"])}" width="{p["w"]}" height="{p["h"]}" loading="lazy"></a>'
            f'<h4>{html.escape(p["title"])}</h4><p>{html.escape(p["summary"])}</p>'
            f'<a class="btn" href="{_ABASE}printables/{p["pdf"]}" download>🖍 Colour it in (PDF)</a></article>')
_BK = KC["book"]
_lv_html = "".join(
    f'<h3 class="kc-lvl" id="level-{lv["id"]}">{html.escape(lv["title"])}</h3><p class="hint" style="margin-top:0">{html.escape(lv["blurb"])}</p>'
    f'<div class="kc-sheets">{"".join(_kc_sheet(p) for p in lv["posts"])}</div>' for lv in KC["levels"])
_AGE_BODY = (
 '<div class="page-head"><div class="wrap"><div class="crumb"><a href="index.html">Home</a> › <a href="kids-corner/pocket-town/#map">Kids Corner</a> › Ages 7 to 11</div>'
 '<h1>Ages 7 to 11</h1><p>Read a story, colour in a drawing and try the Challenge of the day. Pick what you like and take your time.</p></div></div>'
 + W(f"""<nav class="kc-jump" aria-label="On this page"><ul><li><a href="#kc-daily">Challenge of the day</a></li><li><a href="#story">Read a story</a></li><li><a href="#colour-in">Colour in a drawing</a></li><li><a href="kids-corner/pocket-town/#map">Pocket Town</a></li></ul></nav>
{KC_DAILY}
<section class="kc-sec" id="story" aria-labelledby="story-h"><h2 id="story-h">Read a story</h2>
<div class="card kc-story"><img src="{_ABASE}{_BK["cover"]}" alt="{html.escape(_BK["cover_alt"])}" width="1200" height="675" loading="lazy"><div><span class="tag">{html.escape(_BK["kind"])}</span><h3 style="margin:.4rem 0">{html.escape(_BK["title"])}</h3><p>{html.escape(_BK["summary"])}</p>
<div class="kc-btns"><a class="btn" href="{_ABASE}{_BK["slug"]}/">📖 Read the picture book</a><a class="btn btn-alt" href="{_ABASE}printables/{_BK["pdf"]}" download>Download the story (PDF)</a></div></div></div></section>
<section class="kc-sec" id="colour-in" aria-labelledby="colour-in-h"><h2 id="colour-in-h">Colour in a drawing</h2>
<p>Every drawing has a colouring sheet to print, with a grown-up’s help. Start with the first level and move down when you are ready for more detail.</p>{_lv_html}</section>
<section class="card kc-hero kc-back" id="back-to-pocket-town" aria-labelledby="bpt-h"><h2 id="bpt-h" style="margin-top:0">Want some money games?</h2><p>Pocket Town is a little map with short games about coins, saving and choosing. Prices are made up and nothing is locked.</p><p style="margin-bottom:0"><a class="btn" href="kids-corner/pocket-town/#map">Go to Pocket Town</a></p></section>
<p class="hint" style="margin:1.5rem 0 2rem">Printables are for personal and classroom use.</p>"""))
_h = page(_ABASE, "Ages 7 to 11 – Kids Corner – MoneyBySharma",
 "Kids Corner for ages 7 to 11: a picture-book story to read, drawings to colour in with printable PDFs, and a Challenge of the day.",
 _AGE_BODY, head=KC_CSS + KC_AGE_CSS, scripts=("kc-challenge.js",))
_kc_os.makedirs(_ABASE, exist_ok=True)
open(_ABASE + "index.html", "w", encoding="utf-8").write(_kc_fix(_h, 2))
KC_URLS = [_ABASE]

_SITE = "https://moneybysharma.co.uk/"
def _kc_redirect(fn, target, canon):
    """Static redirect stub (GitHub Pages has no server redirects): meta refresh + JS (keeps any #hash) + canonical, noindex, off the sitemap and search."""
    t = html.escape(target, quote=True)
    page_html = ('<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        '<meta name="robots" content="noindex,follow"><title>Kids Corner – MoneyBySharma</title>'
        f'<link rel="canonical" href="{_SITE}{canon}"><meta http-equiv="refresh" content="0; url={t}">'
        f'<script>(function(){{var t={json.dumps(target)};if(location.hash&&t.indexOf("#")<0)t+=location.hash;location.replace(t)}})()</script>'
        '<style>body{font-family:system-ui,sans-serif;margin:0;padding:2rem 1.25rem;color:#1b2b29;background:#e7f2ef}h1{font-family:Georgia,serif;color:#0f4c45}a{color:#0f4c45;font-weight:700}</style></head>'
        '<body><h1>This page has moved</h1>'
        f'<p><a href="{t}">Carry on to Kids Corner</a></p></body></html>\n')
    _kc_os.makedirs(_kc_os.path.dirname(fn), exist_ok=True)
    open(fn, "w", encoding="utf-8").write(page_html)
KC_REDIRECTS = {
 "kids-corner/index.html": ("pocket-town/#map", "kids-corner/pocket-town/"),
 "kids-corner/saachi/index.html": (f"../{_AGS}/", _ABASE),
 "kids-corner/vedaant/index.html": (f"../{_AGS}/", _ABASE),
 "kids-corner/arjun/index.html": (f"../{_AGS}/", _ABASE),
 "kids-corner/vedaant/planet-junglor/index.html": (f"../../{_AGS}/{_BK['slug']}/", f"{_ABASE}{_BK['slug']}/"),
}
for _rf, (_rt, _rc) in KC_REDIRECTS.items(): _kc_redirect(_rf, _rt, _rc)

# ---------- Picture-book readers (post["book"]) ----------
BK_CSS = """<style>
.bk{max-width:900px;margin:1.2rem auto 2rem;perspective:1800px}
.bk-stage{position:relative}
.bk-pg{background:#fff;border:1px solid var(--line);border-radius:18px;box-shadow:var(--shadow);overflow:hidden;margin-bottom:1rem;transform-origin:left center;backface-visibility:hidden}
.js .bk-pg{display:none;margin:0}.js .bk-pg.on{display:block;animation:bkIn .55s cubic-bezier(.2,.7,.2,1)}
.js .bk-pg.on.back{animation-name:bkBack}
@keyframes bkIn{from{transform:rotateY(-75deg);opacity:0}to{transform:none;opacity:1}}
@keyframes bkBack{from{transform:rotateY(75deg);opacity:0;transform-origin:right center}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:reduce){.js .bk-pg.on{animation:none}}
.bk-pg img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;background:var(--teal-50)}
.bk-tx{padding:1.1rem 1.4rem 1.4rem;border-top:6px solid var(--accent)}
.bk-tx p{font-size:1.3rem;line-height:1.55;margin:.3rem 0 .7rem;color:var(--ink)}
@media(min-width:700px){.bk-tx p{font-size:1.45rem}}
.bk-cover .bk-tx{text-align:center;background:var(--teal);color:#fff;border-top-color:var(--accent)}
.bk-cover h2{color:#fff;font-size:clamp(1.9rem,6vw,3rem);margin:.2rem 0}.bk-cover .bk-by{color:#ffd6a8;font-family:var(--serif);font-style:italic;font-size:1.25rem}
.bk-end .bk-tx{text-align:center;background:var(--teal-50)}.bk-end h2{font-size:clamp(2.2rem,8vw,3.6rem);color:var(--teal);margin:.3rem 0}
.bk-nav{display:none;align-items:center;justify-content:space-between;gap:.6rem;margin-top:1rem}.js .bk-nav{display:flex}
.bk-nav .btn{min-width:6.5rem;font-size:1.05rem}.bk-nav .btn.prev{background:var(--teal);color:#fff}
.bk-dots{display:flex;flex-wrap:wrap;justify-content:center;gap:.35rem;align-items:center}
.bk-dots button{width:13px;height:13px;border-radius:50%;border:2px solid var(--teal);background:#fff;padding:0;cursor:pointer}
.bk-dots button[aria-current=true]{background:var(--accent);border-color:var(--accent);transform:scale(1.25)}
.bk-count{font-size:.9rem;color:var(--muted);text-align:center;margin:.4rem 0 0}.bk-hint{text-align:center;font-size:.85rem;color:var(--muted)}
</style>"""
BK_JS = r"""<script>(function(){document.documentElement.classList.add('js');
var P=[].slice.call(document.querySelectorAll('.bk-pg')),i=0,dots=document.querySelector('.bk-dots'),cnt=document.querySelector('.bk-count'),pv=document.querySelector('.bk-nav .prev'),nx=document.querySelector('.bk-nav .next');
P.forEach(function(_,n){var b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Go to page '+(n+1));b.onclick=function(){go(n)};dots.appendChild(b)});
function go(n,first){if(n<0||n>=P.length)return;var bk=n<i;P[i].classList.remove('on','back');i=n;P[i].classList.toggle('back',bk);P[i].classList.add('on');
[].forEach.call(dots.children,function(d,k){d.setAttribute('aria-current',k===i)});cnt.textContent=(i===0?'Cover':'Page '+i+' of '+(P.length-1));
pv.disabled=i===0;nx.disabled=i===P.length-1;if(!first){history.replaceState(null,'','#p'+i);var t=document.querySelector('.bk');if(t.getBoundingClientRect().top<0)t.scrollIntoView({behavior:'smooth'})}}
pv.onclick=function(){go(i-1)};nx.onclick=function(){go(i+1)};
document.addEventListener('keydown',function(e){if(/INPUT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='ArrowRight')go(i+1);if(e.key==='ArrowLeft')go(i-1)});
var sx=null,sy=0,st=document.querySelector('.bk-stage');st.addEventListener('touchstart',function(e){sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
st.addEventListener('touchend',function(e){if(sx===null)return;var dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy))go(dx<0?i+1:i-1);sx=null});
var h=parseInt((location.hash.match(/^#p(\d+)$/)||[])[1]||0,10);P[0].classList.add('on');go(h<P.length?h:0,true)})();</script>"""
_p = _BK; _b = _BK
if True:
    if True:
        base = _ABASE
        img = lambda f, a, w=1200, h=675, lazy=True: f'<img src="{base}{f}" alt="{html.escape(a)}" width="{w}" height="{h}"{" loading=lazy" if lazy else ""}>'
        secs = [f'<section class="bk-pg bk-cover on" aria-label="Cover">{img(_b["cover"], _b["cover_alt"], lazy=False)}<div class="bk-tx"><h2>{html.escape(_p["title"])}</h2><p class="bk-by">{html.escape(_b["credit"])}</p></div></section>']
        n = len(_b["pages"])
        for j, pg in enumerate(_b["pages"], 1):
            end = f'<h2 style="text-align:center">{html.escape(_b["end"])}</h2>' if j == n else ""
            secs.append(f'<section class="bk-pg{" bk-end" if j==n else ""}" aria-label="Page {j}">{img(pg["img"], pg["alt"], pg["w"], pg["h"])}<div class="bk-tx">' + "".join(f"<p>{html.escape(t)}</p>" for t in pg["text"]) + end + '</div></section>')
        dl = f'<p><a class="btn" href="{base}printables/{_p["pdf"]}" download>⬇ Download the picture book (PDF)</a></p>' if _p.get("pdf") else ""
        secs.append(f'<section class="bk-pg bk-end" aria-label="The end"><div class="bk-tx"><h2>{html.escape(_b["end"])}</h2><p>Thanks for reading {html.escape(_p["title"])}! Want to keep it? Download the printable picture book.</p>{dl}<p><a href="{base}">← Back to the ages 7 to 11 page</a> · <a href="kids-corner/pocket-town/#map">Pocket Town</a></p></div></section>')
        body = (f'<div class="page-head"><div class="wrap"><div class="crumb"><a href="index.html">Home</a> › <a href="kids-corner/pocket-town/#map">Kids Corner</a> › <a href="{base}">Ages 7 to 11</a> › {html.escape(_p["title"])}</div><h1>{html.escape(_p["title"])}</h1><p>A picture book from Kids Corner. Use the buttons, your arrow keys, or swipe to turn the pages.</p></div></div>'
                + W(f'<div class="bk"><div class="bk-stage" aria-live="polite">{"".join(secs)}</div><div class="bk-nav"><button class="btn prev" type="button">← Back</button><div><div class="bk-dots" role="group" aria-label="Pages"></div><p class="bk-count"></p></div><button class="btn next" type="button">Next →</button></div><p class="bk-hint">Tip: use ← → keys or swipe.</p></div>'))
        fn = f'{base}{_b["slug"]}/'
        h = page(fn, f'{_p["title"]} – a picture book – Kids Corner – MoneyBySharma', f'{_p["title"]}: {_p["summary"]}', body, head=KC_CSS + BK_CSS + BK_JS)
        h = _kc_fix(h, 3); _kc_os.makedirs(fn, exist_ok=True); open(fn + "index.html", "w", encoding="utf-8").write(h)
        KC_URLS.append(fn)
