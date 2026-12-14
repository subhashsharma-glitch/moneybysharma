# pages38.py – Pocket Town (Phase 1). Map, avatar/badge shelf, three games, parent page, privacy note.
# Live: add the pages to KC_URLS (sitemap) and do not noindex them. Kids Corner stays out of the search index.
# Kids' Gallery is not a map zone; a plain link on the Pocket Town page points at the existing Kids Corner galleries.
import html as _pt_html
import json as _pt_json
import os as _pt_os
import re as _pt_re
from pathlib import Path as _PTPath

_PT_CANDIDATES = [
    _PTPath("/workspace/kids/pocket-town/content.json"),
    _PTPath("data/pocket-town.json"),
]
PT = None
PT_SRC = None
for _pt_p in _PT_CANDIDATES:
    if _pt_p.is_file():
        PT = _pt_json.loads(_pt_p.read_text(encoding="utf-8"))
        PT_SRC = str(_pt_p)
        break
assert PT, "Pocket Town data file not found (content.json or data/pocket-town.json)"
PT["placeholder"] = False
PT.pop("note", None)

# 14 Dec 2026 (Subhash): Kids Corner has ONE generic page for ages 7 to 11 and no child is named anywhere on the site's Kids Corner pages.
# Pocket's source file (/workspace/kids/pocket-town/content.json) may still carry the old gallery wording, so it is replaced here on every build
# (and the repo copy data/pocket-town.json is written from the cleaned version). Any other leftover name is swapped for "the kids" and reported.
_PT_AGE_HREF = "../ages-7-11/"
PT.setdefault("copy", {})["mapHint"] = "Tap a place to go there. Stories, drawings to colour in and the Challenge of the day are on the ages 7 to 11 page, from the link beside the map."
PT["copy"]["galleryLink"] = "Ages 7 to 11: stories and drawings to colour in"
PT.setdefault("hints", {})["gallery"] = "Want stories, drawings to colour in and a daily challenge? You can visit the ages 7 to 11 page any time."
PT["galleryLink"] = {
    "href": _PT_AGE_HREF,
    "label": "Ages 7 to 11: stories and drawings to colour in",
    "blurb": "A picture-book story, drawings to colour in, and the Challenge of the day.",
}
_PT_NAME_RE = _pt_re.compile(r"\b(?:Saachi|Vedaant|Arjun)(?:(?:,| and|,? and) (?:Saachi|Vedaant|Arjun))*(?:['’]s)?", _pt_re.I)
def _pt_nameless(o):
    if isinstance(o, str):
        n = _PT_NAME_RE.subn("the kids", o)
        if n[1]: print("WARN: Pocket Town source had a child's name; replaced with 'the kids':", o[:70])
        return n[0]
    if isinstance(o, list): return [_pt_nameless(x) for x in o]
    if isinstance(o, dict): return {k: _pt_nameless(v) for k, v in o.items()}
    return o
PT = _pt_nameless(PT)

# Keep the repo data file in sync when Pocket's workspace file is the source.
_PT_REPO = _PTPath("data/pocket-town.json")
if PT_SRC != str(_PT_REPO):
    _PT_REPO.write_text(
        _pt_json.dumps(PT, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )

_PT_PARENT_MD = _PTPath("/workspace/kids/pocket-town/parent-page.md")
_PT_PRIV_MD = _PTPath("/workspace/kids/pocket-town/privacy-note.md")


def _pt_esc(s):
    return _pt_html.escape(str(s or ""), quote=False)


def _pt_inline(s):
    """Escape, then apply a tiny set of Markdown inline marks (**bold**)."""
    s = _pt_esc(s)
    s = _pt_re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
    return s


def _pt_md_to_html(text, drop_first_h1=False):
    """Small Markdown: # / ## / ### headings, - lists, **bold**, paragraphs."""
    lines = text.replace("\r\n", "\n").strip().split("\n")
    out, para, ul = [], [], False
    skipped_h1 = False

    def flush_para():
        nonlocal para
        if para:
            out.append("<p>" + _pt_inline(" ".join(para)) + "</p>")
            para = []

    def flush_ul():
        nonlocal ul
        if ul:
            out.append("</ul>")
            ul = False

    for ln in lines:
        if ln.startswith("# "):
            flush_para(); flush_ul()
            if drop_first_h1 and not skipped_h1:
                skipped_h1 = True
                continue
            out.append("<h1>" + _pt_inline(ln[2:].strip()) + "</h1>")
        elif ln.startswith("## "):
            flush_para(); flush_ul()
            out.append("<h2>" + _pt_inline(ln[3:].strip()) + "</h2>")
        elif ln.startswith("### "):
            flush_para(); flush_ul()
            out.append("<h3>" + _pt_inline(ln[4:].strip()) + "</h3>")
        elif ln.startswith("- "):
            flush_para()
            if not ul:
                out.append("<ul>")
                ul = True
            out.append("<li>" + _pt_inline(ln[2:].strip()) + "</li>")
        elif ln.strip() == "":
            flush_para(); flush_ul()
        else:
            flush_ul()
            para.append(ln.strip())
    flush_para(); flush_ul()
    return "\n".join(out)


def _pt_md_title(text, fallback):
    for ln in text.replace("\r\n", "\n").split("\n"):
        if ln.startswith("# "):
            return ln[2:].strip()
    return fallback


_pt_copy = PT.get("copy") or {}
_pt_town = _pt_copy.get("townName") or "Pocket Town"
_pt_welcome = _pt_copy.get("welcome") or ""
_pt_practice = _pt_copy.get("practiceNote") or ""
_pt_grownups = _pt_copy.get("grownUps") or "For grown-ups"


# ---------- Privacy note (pages dict; written later by build.py) ----------
_pr = pages["privacy.html"]
if _PT_PRIV_MD.is_file():
    _priv_src = _PT_PRIV_MD.read_text(encoding="utf-8")
    _priv_html = _pt_md_to_html(_priv_src)
    _priv_html = _priv_html.replace("<h1>", "<h2>", 1).replace("</h1>", "</h2>", 1)
    _priv_html = _priv_html.replace("<h2>", '<h2 id="s-pocket-town">', 1)
else:
    _priv = PT.get("privacy") or {}
    _priv_html = (
        '<h2 id="s-pocket-town">' + _pt_esc(_priv.get("heading") or "Pocket Town (Kids Corner)") + "</h2>"
        "<p>" + _pt_esc(_priv.get("body") or "") + "</p>\n"
    )

# Replace any earlier preview insert so a rebuild stays a single section.
_pr = _pt_re.sub(
    r'<h2 id="s-pocket-town">.*?</h2>\n?<p>.*?</p>\n?',
    "",
    _pr,
    count=1,
    flags=_pt_re.S,
)

# Short intro nudge: use Pocket's own sentences, not invented wording.
_nudge_from_old_options = [
    " A home-page quiz can keep a streak in your browser; that is not sent to us. Pocket Town can save a chosen animal, badges and progress in your browser on this device only; that is not sent to us either.",
    " A home-page quiz can keep a streak in your browser; that is not sent to us.",
]
_nudge_core = "A home-page quiz can keep a streak in your browser; that is not sent to us."
_nudge_pt = (
    " If a child plays Pocket Town, a little progress can be saved in the browser on that device only. "
    "Nothing from Pocket Town is sent to us or to anyone else."
)
for _old in _nudge_from_old_options:
    if _old in _pr:
        _pr = _pr.replace(_old, " " + _nudge_core + _nudge_pt, 1)
        break
else:
    if _nudge_core in _pr and "Nothing from Pocket Town is sent to us" not in _pr:
        _pr = _pr.replace(_nudge_core, _nudge_core + _nudge_pt, 1)

_pr_anchor = _pt_re.search(
    r'<h2 id="s-daily-quiz-streak">Daily quiz streak</h2><p>.*?</p>\n', _pr
)
if not _pr_anchor:
    _pr_anchor = _pt_re.search(
        r'<h2 id="s-calculators">Calculators</h2><p>.*?</p>\n', _pr
    )
assert _pr_anchor, "privacy insert point not found"
_pr = _pr[:_pr_anchor.end()] + _priv_html + (_priv_html.endswith("\n") and "" or "\n") + _pr[_pr_anchor.end():]
pages["privacy.html"] = _pr


# (The old Kids Corner index card was removed: /kids-corner/ is now a redirect stub to Pocket Town, see pages30.py.)


# ---------- Pocket Town pages ----------
_pt_os.makedirs("kids-corner/pocket-town", exist_ok=True)

_PT_JSON = _pt_json.dumps(PT, ensure_ascii=False).replace("<", "\\u003c")
_PT_HEAD = '<link rel="stylesheet" href="assets/pocket-town.css">'

# One H1 and one welcome paragraph in the page hero. The JS map view must not repeat either.
_pt_lead = "<p>" + _pt_esc(_pt_welcome) + "</p>" if _pt_welcome else ""
if _pt_practice:
    _pt_lead += "<p>" + _pt_esc(_pt_practice) + "</p>"

# Clear link to the ages 7 to 11 page in the hero (works without JavaScript); the map also shows a card with the same link (assets/pocket-town.js).
_pt_lead += '<p class="pt-age-link"><a class="btn" href="kids-corner/ages-7-11/">\U0001F58D\uFE0F Ages 7 to 11: stories and drawings to colour in</a></p>'

_pt_noscript = (
    (_pt_practice + " " if _pt_practice else "")
    + "The map and the games use JavaScript on this page only. Nothing is sent anywhere. "
    + 'You can still read the <a href="../pocket-town/parent.html">' + _pt_esc(_pt_grownups) + "</a> page."
)

_pt_body = (
    '<span id="map" style="display:block;scroll-margin-top:6rem"></span>'
    '<div class="page-head"><div class="wrap"><div class="crumb">'
    '<a href="index.html">Home</a> › Kids Corner › '
    + _pt_esc(_pt_town)
    + "</div>"
    "<h1>" + _pt_esc(_pt_town) + "</h1>"
    + _pt_lead
    + "</div></div>"
    + W(
        '<div id="pt-app" class="pt-app">'
        "<noscript><p>" + _pt_noscript + "</p></noscript>"
        "</div>"
        '<script type="application/json" id="pt-data">' + _PT_JSON + "</script>"
    )
)

_h = page(
    "kids-corner/pocket-town/",
    f"{_pt_town} – Kids Corner – MoneyBySharma",
    (_pt_welcome or _pt_practice or f"{_pt_town} in Kids Corner. Progress stays on this device."),
    _pt_body,
    scripts=("pocket-town.js",),
)
_h = _h.replace("</head>", _PT_HEAD + "</head>", 1)
_h = _kc_fix(_h, 2)
open("kids-corner/pocket-town/index.html", "w", encoding="utf-8").write(_h)
KC_URLS.append("kids-corner/pocket-town/")

# Parent page from parent-page.md (preferred) or JSON
if _PT_PARENT_MD.is_file():
    _parent_src = _PT_PARENT_MD.read_text(encoding="utf-8")
    _parent_src = _pt_re.sub(r"^The Kids' Gallery .*$", 'The ages 7 to 11 page (a picture-book story, drawings to colour in and the Challenge of the day) is a separate page, not a place on the town map. You can reach it from the "Ages 7 to 11" link beside the map.', _parent_src, flags=_pt_re.M)
    _parent_src = _pt_nameless(_parent_src)
    _parent_title = _pt_md_title(_parent_src, f"{_pt_town} for grown-ups")
    _parent_inner = _pt_md_to_html(_parent_src, drop_first_h1=True)
else:
    _par = PT.get("parent") or {}
    _parent_title = _par.get("title") or f"{_pt_town} for grown-ups"
    _bits = ["<p>" + _pt_esc(_par.get("intro") or "") + "</p>"]
    for _gid, _g in (_par.get("games") or {}).items():
        _bits.append("<h2>" + _pt_esc(_g.get("title") or _gid) + "</h2>")
        if _g.get("talk"):
            _bits.append("<ul>" + "".join("<li>" + _pt_esc(t) + "</li>" for t in _g["talk"]) + "</ul>")
        if _g.get("tryAtHome"):
            _bits.append("<p>" + _pt_esc(_g["tryAtHome"]) + "</p>")
    if _par.get("screenNote"):
        _bits.append("<h2>On a screen</h2><p>" + _pt_esc(_par["screenNote"]) + "</p>")
    if _par.get("curriculum"):
        _bits.append("<h2>Curriculum</h2><p>" + _pt_esc(_par["curriculum"]) + "</p>")
    _parent_inner = "\n".join(_bits)

_parent_body = (
    '<div class="page-head"><div class="wrap"><div class="crumb">'
    '<a href="index.html">Home</a> › <a href="kids-corner/pocket-town/#map">Kids Corner</a> › '
    '<a href="kids-corner/pocket-town/">' + _pt_esc(_pt_town) + "</a> › "
    + _pt_esc(_pt_grownups)
    + "</div>"
    "<h1>" + _pt_esc(_parent_title) + "</h1>"
    "</div></div>"
    + W(
        _parent_inner
        + '<p style="margin:1.5rem 0 2rem"><a href="../pocket-town/">← '
        + _pt_esc(_pt_copy.get("backToMap") or "Back to the map")
        + "</a></p>"
    )
)
_hp = page(
    "kids-corner/pocket-town/parent.html",
    f"{_parent_title} – Kids Corner – MoneyBySharma",
    _parent_title + ". Progress stays on this device.",
    _parent_body,
)
_hp = _hp.replace("</head>", _PT_HEAD + "</head>", 1)
_hp = _kc_fix(_hp, 2)
open("kids-corner/pocket-town/parent.html", "w", encoding="utf-8").write(_hp)
KC_URLS.append("kids-corner/pocket-town/parent.html")

print("Pocket Town pages written from", PT_SRC, "placeholder=" + str(bool(PT.get("placeholder"))))


# ---------- Guard: no child is named on any Kids Corner page (14 Dec 2026, Subhash) ----------
# Fails the build rather than publish a name. Old per-child URLs are redirect stubs and carry no names.
_pt_bad = []
_NAMES = _pt_re.compile("|".join(("saa" + "chi", "ved" + "aant", "arj" + "un")), _pt_re.I)
for _root, _dirs, _files in _pt_os.walk("kids-corner"):
    for _f in _files:
        if _f.endswith((".html", ".json")):
            _p = _pt_os.path.join(_root, _f)
            if _NAMES.search(open(_p, encoding="utf-8", errors="replace").read()): _pt_bad.append(_p)
for _p in ("data/kids-corner.json", "data/pocket-town.json", "sitemap.xml"):
    if _pt_os.path.exists(_p) and _NAMES.search(open(_p, encoding="utf-8").read()): _pt_bad.append(_p)
if _pt_bad:
    raise SystemExit("Kids Corner must stay generic (no child names). Found a name in: " + ", ".join(_pt_bad))
print("kids corner name guard: ok (no child names in kids-corner/, data/kids-corner.json, data/pocket-town.json)")
