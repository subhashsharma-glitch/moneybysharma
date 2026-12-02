# pages38.py – PREVIEW: Pocket Town (Phase 1). Map, avatar/badge shelf, three games, parent page, privacy note.
# Do not add these URLs to KC_URLS or GUIDES. Keep them noindex and out of the sitemap while on preview.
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

_PT_PARENT_MD = _PTPath("/workspace/kids/pocket-town/parent-page.md")
_PT_PRIV_MD = _PTPath("/workspace/kids/pocket-town/privacy-note.md")


def _pt_esc(s):
    return _pt_html.escape(str(s or ""), quote=False)


def _pt_md_to_html(text):
    """Very small Markdown: # / ## headings, - lists, paragraphs. Enough for Pocket's shells."""
    lines = text.replace("\r\n", "\n").strip().split("\n")
    out, para, ul = [], [], False

    def flush_para():
        nonlocal para
        if para:
            out.append("<p>" + _pt_esc(" ".join(para)) + "</p>")
            para = []

    def flush_ul():
        nonlocal ul
        if ul:
            out.append("</ul>")
            ul = False

    for ln in lines:
        if ln.startswith("# "):
            flush_para(); flush_ul()
            out.append("<h2>" + _pt_esc(ln[2:].strip()) + "</h2>")
        elif ln.startswith("## "):
            flush_para(); flush_ul()
            out.append("<h2>" + _pt_esc(ln[3:].strip()) + "</h2>")
        elif ln.startswith("- "):
            flush_para()
            if not ul:
                out.append("<ul>")
                ul = True
            out.append("<li>" + _pt_esc(ln[2:].strip()) + "</li>")
        elif ln.strip() == "":
            flush_para(); flush_ul()
        else:
            flush_ul()
            para.append(ln.strip())
    flush_para(); flush_ul()
    return "\n".join(out)


def _pt_noindex(h):
    if 'name="robots"' not in h:
        h = h.replace('<link rel="icon"', '<meta name="robots" content="noindex"><link rel="icon"', 1)
    return h


# ---------- Privacy note (pages dict; written later by build.py) ----------
_pr = pages["privacy.html"]
if 'id="s-pocket-town"' not in _pr:
    if _PT_PRIV_MD.is_file():
        _priv_html = _pt_md_to_html(_PT_PRIV_MD.read_text(encoding="utf-8"))
        # First heading in the md is the section title; give it a stable id.
        _priv_html = _priv_html.replace("<h2>", '<h2 id="s-pocket-town">', 1)
    else:
        _priv = PT.get("privacy") or {}
        _priv_html = (
            '<h2 id="s-pocket-town">' + _pt_esc(_priv.get("heading") or "Pocket Town (Kids Corner)") + "</h2>"
            "<p>" + _pt_esc(_priv.get("body") or "") + "</p>\n"
        )
    _nudge_from = "A home-page quiz can keep a streak in your browser; that is not sent to us."
    _nudge_to = (
        _nudge_from
        + " Pocket Town can save a chosen animal, badges and progress in your browser on this device only; that is not sent to us either."
    )
    if _nudge_from in _pr and "badges and progress in your browser on this device only" not in _pr:
        _pr = _pr.replace(_nudge_from, _nudge_to, 1)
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


# ---------- Kids Corner index card (file already written by pages30) + gallery heading id ----------
_kc_index = _PTPath("kids-corner/index.html")
assert _kc_index.is_file(), "kids-corner/index.html missing; pages38 must run after pages30"
_kc_html = _kc_index.read_text(encoding="utf-8")
if 'id="pocket-town"' not in _kc_html:
    _card = (
        '<section class="card kc-hero" id="pocket-town" aria-labelledby="pt-index-h">'
        "<h2 id=\"pt-index-h\">Pocket Town</h2>"
        "<p>PLACEHOLDER: A map of games to try, with Pocket the piggy as your guide. "
        "The Kids’ Gallery stays on this page, under Meet the kids.</p>"
        '<p><a class="btn" href="pocket-town/">Open Pocket Town</a></p>'
        "</section>\n"
    )
    _kc_html = _kc_html.replace(
        '<section class="card kc-daily"',
        _card + '<section class="card kc-daily"',
        1,
    )
if 'id="meet-the-kids"' not in _kc_html:
    _kc_html = _kc_html.replace("<h2>Meet the kids</h2>", '<h2 id="meet-the-kids">Meet the kids</h2>', 1)
_kc_index.write_text(_kc_html, encoding="utf-8")


# ---------- Pocket Town pages (written directly, like other Kids Corner pages) ----------
_pt_os.makedirs("kids-corner/pocket-town", exist_ok=True)

_PT_JSON = _pt_json.dumps(PT, ensure_ascii=False).replace("<", "\\u003c")
_PT_HEAD = '<link rel="stylesheet" href="assets/pocket-town.css">'

_pt_welcome = (PT.get("copy") or {}).get("welcome") or "A map of money games for kids, with Pocket the piggy as a guide."

_pt_body = (
    '<div class="page-head"><div class="wrap"><div class="crumb">'
    '<a href="index.html">Home</a> › <a href="kids-corner/">Kids Corner</a> › Pocket Town</div>'
    "<h1>Pocket Town</h1>"
    "<p>" + _pt_esc(_pt_welcome) + "</p></div></div>"
    + W(
        '<div id="pt-app" class="pt-app">'
        "<p>PLACEHOLDER: Pocket Town needs JavaScript to open the map and the games. "
        "Nothing is sent anywhere. You can still read the "
        '<a href="../pocket-town/parent.html">grown-ups page</a>.</p>'
        "</div>"
        '<script type="application/json" id="pt-data">' + _PT_JSON + "</script>"
    )
)

_h = page(
    "kids-corner/pocket-town/",
    "Pocket Town – Kids Corner – MoneyBySharma",
    "Pocket Town in Kids Corner: a map of money games to try, with Pocket the piggy as a guide. Progress stays on this device.",
    _pt_body,
    scripts=("pocket-town.js",),
)
_h = _h.replace("</head>", _PT_HEAD + "</head>", 1)
_h = _kc_fix(_h, 2)
_h = _pt_noindex(_h)
open("kids-corner/pocket-town/index.html", "w", encoding="utf-8").write(_h)
PREVIEW_PAGES.add("kids-corner/pocket-town/index.html")
PREVIEW_PAGES.add("kids-corner/pocket-town/")

# Parent page
if _PT_PARENT_MD.is_file():
    _parent_inner = _pt_md_to_html(_PT_PARENT_MD.read_text(encoding="utf-8"))
    # The markdown starts with the page title; the template already has h1, so drop a duplicate first h2 if it matches.
    _parent_inner = _pt_re.sub(
        r"^<h2>Pocket Town for grown-ups</h2>\n?",
        "",
        _parent_inner,
        count=1,
    )
else:
    _par = PT.get("parent") or {}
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
    '<a href="index.html">Home</a> › <a href="kids-corner/">Kids Corner</a> › '
    '<a href="kids-corner/pocket-town/">Pocket Town</a> › For grown-ups</div>'
    "<h1>Pocket Town for grown-ups</h1>"
    "<p>Talk-about-it prompts and table-top follow-ups for the Pocket Town games.</p></div></div>"
    + W(
        _parent_inner
        + '<p style="margin:1.5rem 0 2rem"><a href="../pocket-town/">← Back to Pocket Town</a></p>'
    )
)
_hp = page(
    "kids-corner/pocket-town/parent.html",
    "Pocket Town for grown-ups – Kids Corner – MoneyBySharma",
    "Grown-up notes for Pocket Town in Kids Corner: talk prompts and table-top follow-ups. Progress stays on this device.",
    _parent_body,
)
_hp = _hp.replace("</head>", _PT_HEAD + "</head>", 1)
_hp = _kc_fix(_hp, 2)
_hp = _pt_noindex(_hp)
open("kids-corner/pocket-town/parent.html", "w", encoding="utf-8").write(_hp)
PREVIEW_PAGES.add("kids-corner/pocket-town/parent.html")

print("Pocket Town preview pages written from", PT_SRC, "placeholder=" + str(bool(PT.get("placeholder"))))
