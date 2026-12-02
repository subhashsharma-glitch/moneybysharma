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
PT["placeholder"] = False
PT.pop("note", None)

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


def _pt_noindex(h):
    if 'name="robots"' not in h:
        h = h.replace('<link rel="icon"', '<meta name="robots" content="noindex"><link rel="icon"', 1)
    return h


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


# ---------- Kids Corner index card (always refresh from current copy) ----------
_kc_index = _PTPath("kids-corner/index.html")
assert _kc_index.is_file(), "kids-corner/index.html missing; pages38 must run after pages30"
_kc_html = _kc_index.read_text(encoding="utf-8")
_card = (
    '<section class="card kc-hero" id="pocket-town" aria-labelledby="pt-index-h">'
    f'<h2 id="pt-index-h">{_pt_esc(_pt_town)}</h2>'
    f"<p>{_pt_esc(_pt_welcome)}</p>"
    f'<p><a class="btn" href="pocket-town/">{_pt_esc(_pt_town)}</a></p>'
    "</section>\n"
)
if 'id="pocket-town"' in _kc_html:
    _kc_html = _pt_re.sub(
        r'<section class="card kc-hero" id="pocket-town".*?</section>\n?',
        _card,
        _kc_html,
        count=1,
        flags=_pt_re.S,
    )
else:
    _kc_html = _kc_html.replace(
        '<section class="card kc-daily"',
        _card + '<section class="card kc-daily"',
        1,
    )
if 'id="meet-the-kids"' not in _kc_html:
    _kc_html = _kc_html.replace("<h2>Meet the kids</h2>", '<h2 id="meet-the-kids">Meet the kids</h2>', 1)
_kc_index.write_text(_kc_html, encoding="utf-8")


# ---------- Pocket Town pages ----------
_pt_os.makedirs("kids-corner/pocket-town", exist_ok=True)

_PT_JSON = _pt_json.dumps(PT, ensure_ascii=False).replace("<", "\\u003c")
_PT_HEAD = '<link rel="stylesheet" href="assets/pocket-town.css">'

# One H1 and one welcome paragraph in the page hero. The JS map view must not repeat either.
_pt_lead = "<p>" + _pt_esc(_pt_welcome) + "</p>" if _pt_welcome else ""
if _pt_practice:
    _pt_lead += "<p>" + _pt_esc(_pt_practice) + "</p>"

_pt_noscript = (
    (_pt_practice + " " if _pt_practice else "")
    + "The map and the games use JavaScript on this page only. Nothing is sent anywhere. "
    + 'You can still read the <a href="../pocket-town/parent.html">' + _pt_esc(_pt_grownups) + "</a> page."
)

_pt_body = (
    '<div class="page-head"><div class="wrap"><div class="crumb">'
    '<a href="index.html">Home</a> › <a href="kids-corner/">Kids Corner</a> › '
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
_h = _pt_noindex(_h)
open("kids-corner/pocket-town/index.html", "w", encoding="utf-8").write(_h)
PREVIEW_PAGES.add("kids-corner/pocket-town/index.html")
PREVIEW_PAGES.add("kids-corner/pocket-town/")

# Parent page from parent-page.md (preferred) or JSON
if _PT_PARENT_MD.is_file():
    _parent_src = _PT_PARENT_MD.read_text(encoding="utf-8")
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
    '<a href="index.html">Home</a> › <a href="kids-corner/">Kids Corner</a> › '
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
_hp = _pt_noindex(_hp)
open("kids-corner/pocket-town/parent.html", "w", encoding="utf-8").write(_hp)
PREVIEW_PAGES.add("kids-corner/pocket-town/parent.html")

print("Pocket Town preview pages written from", PT_SRC, "placeholder=" + str(bool(PT.get("placeholder"))))
