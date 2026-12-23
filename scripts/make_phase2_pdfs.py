# Pocket Town Phase 2 printables (MoneyBySharma Kids Corner). No names anywhere: blank lines for handwriting on paper.
# Run:  python3 make_phase2_pdfs.py            (writes PDFs next to this script in ./printables)
# Style matches scripts/make_kids_pdfs.py: reportlab, Times headings, teal #0f4c45, orange #d9822b, mint #e7f2ef.
import os
import math
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "printables")
TEAL, ORANGE, MINT = HexColor("#0f4c45"), HexColor("#d9822b"), HexColor("#e7f2ef")
INK = HexColor("#1a1a1a")
GREY = HexColor("#6b7c79")
PALE_ORANGE = HexColor("#fbe9d6")
AUTHOR = "MoneyBySharma Kids Corner"
FOOT = "MoneyBySharma Kids Corner · moneybysharma.co.uk/kids-corner/pocket-town/"
SERIF, SERIF_B, SERIF_I = "Times-Roman", "Times-Bold", "Times-Italic"
SANS, SANS_B = "Helvetica", "Helvetica-Bold"

def new(name, title, pagesize=A4):
    c = canvas.Canvas(os.path.join(OUT, name), pagesize=pagesize)
    c.setTitle(title); c.setAuthor(AUTHOR); c.setCreator(AUTHOR); c.setSubject("Pocket Town printable. Print-only, nothing saved.")
    return c

# ---------------- MoneyBySharma logo (vector, matches assets/favicon.svg and .logo in style.css) ----------------
from reportlab.pdfbase.ttfonts import TTFont
pdfmetrics.registerFont(TTFont("LibSerif-Bold", "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf"))
pdfmetrics.registerFont(TTFont("LibSerif-BoldItalic", "/usr/share/fonts/truetype/liberation/LiberationSerif-BoldItalic.ttf"))

def logo_width(size=18, fs=13):
    w = pdfmetrics.stringWidth("Money", "LibSerif-Bold", fs) + pdfmetrics.stringWidth("By", "LibSerif-BoldItalic", fs) \
        + pdfmetrics.stringWidth("Sharma", "LibSerif-Bold", fs)
    return size + size * 0.28 + w

def logo(c, cx, cy, size=18, fs=13):
    """Draw the M mark + 'MoneyBySharma' wordmark centred on (cx, cy). size = mark side in pt."""
    total = logo_width(size, fs)
    x0 = cx - total / 2
    k = size / 32.0
    oy = cy - size / 2
    X = lambda x: x0 + x * k
    Y = lambda y: oy + (32 - y) * k
    c.saveState()
    # rounded square mark
    c.setFillColor(TEAL); c.setStrokeColor(TEAL)
    c.roundRect(x0, oy, size, size, 8 * k, fill=1, stroke=0)
    # white M
    p = c.beginPath(); p.moveTo(X(8), Y(22)); p.lineTo(X(8), Y(11)); p.lineTo(X(16), Y(18)); p.lineTo(X(24), Y(11)); p.lineTo(X(24), Y(22))
    c.setStrokeColor(HexColor("#ffffff")); c.setLineWidth(2.6 * k); c.setLineCap(1); c.setLineJoin(1)
    c.drawPath(p, fill=0, stroke=1)
    # orange dot
    c.setFillColor(ORANGE); c.circle(X(24), Y(8), 2.6 * k, fill=1, stroke=0)
    # wordmark: Money (teal bold) By (orange bold italic) Sharma (teal bold)
    tx = x0 + size + size * 0.28
    base = cy - fs * 0.35
    c.setFillColor(TEAL); c.setFont("LibSerif-Bold", fs); c.drawString(tx, base, "Money")
    tx += pdfmetrics.stringWidth("Money", "LibSerif-Bold", fs)
    c.setFillColor(ORANGE); c.setFont("LibSerif-BoldItalic", fs); c.drawString(tx, base, "By")
    tx += pdfmetrics.stringWidth("By", "LibSerif-BoldItalic", fs)
    c.setFillColor(TEAL); c.setFont("LibSerif-Bold", fs); c.drawString(tx, base, "Sharma")
    c.restoreState()

def footer(c, W, page=None, pages=None):
    c.setStrokeColor(ORANGE); c.setLineWidth(1.2); c.line(36, 40, W - 36, 40)
    c.setFillColor(TEAL); c.setFont(SANS, 8); c.drawString(36, 28, FOOT)
    c.drawRightString(W - 36, 28, f"Page {page} of {pages}" if page else "Print-only · nothing saved")

def topbar(c, W, H):
    c.setFillColor(TEAL); c.rect(0, H - 14, W, 14, fill=1, stroke=0)

def wrap(c, text, x, y, font, size, width, leading, colour=INK, centre=None):
    c.setFillColor(colour); c.setFont(font, size)
    for ln in simpleSplit(text, font, size, width):
        if centre is None: c.drawString(x, y, ln)
        else: c.drawCentredString(centre, y, ln)
        y -= leading
    return y

def checkbox(c, x, y, s=12):
    c.setStrokeColor(TEAL); c.setLineWidth(1.2); c.setFillColor(HexColor("#ffffff"))
    c.roundRect(x, y, s, s, 2, fill=1, stroke=1)

def dashed(c, on=True):
    c.setDash(4, 3) if on else c.setDash()

# ---------------- simple avatar icons (line drawings) ----------------
def avatar_icon(c, aid, cx, cy, r):
    c.saveState()
    c.setStrokeColor(TEAL); c.setFillColor(MINT); c.setLineWidth(1.3)
    if aid == "acorn":
        c.setFillColor(HexColor("#f3dcc0")); c.circle(cx, cy - r * 0.15, r * 0.75, fill=1, stroke=1)
        c.setFillColor(TEAL); c.wedge(cx - r * 0.85, cy - r * 0.1, cx + r * 0.85, cy + r * 0.95, 0, 180, fill=1, stroke=0)
        c.restoreState(); return
    if aid == "kite":
        p = c.beginPath(); p.moveTo(cx, cy + r); p.lineTo(cx + r * 0.75, cy + r * 0.1); p.lineTo(cx, cy - r * 0.8); p.lineTo(cx - r * 0.75, cy + r * 0.1); p.close()
        c.drawPath(p, fill=1, stroke=1)
        c.line(cx, cy - r * 0.8, cx + r * 0.3, cy - r * 1.2)
        c.restoreState(); return
    if aid == "lantern":
        c.roundRect(cx - r * 0.6, cy - r * 0.7, r * 1.2, r * 1.3, 3, fill=1, stroke=1)
        c.setFillColor(ORANGE); c.circle(cx, cy - r * 0.05, r * 0.28, fill=1, stroke=0)
        c.setStrokeColor(TEAL); c.arc(cx - r * 0.4, cy + r * 0.4, cx + r * 0.4, cy + r * 1.1, 0, 180)
        c.restoreState(); return
    if aid == "compass":
        c.circle(cx, cy, r * 0.9, fill=1, stroke=1)
        c.setFillColor(ORANGE)
        p = c.beginPath(); p.moveTo(cx, cy + r * 0.65); p.lineTo(cx + r * 0.22, cy); p.lineTo(cx, cy - r * 0.65); p.lineTo(cx - r * 0.22, cy); p.close()
        c.drawPath(p, fill=1, stroke=1)
        c.restoreState(); return
    # animals: round head + ears
    if aid in ("fox", "owl", "hedgehog", "squirrel", "badger"):
        c.setFillColor(MINT)
        for s in (-1, 1):
            p = c.beginPath(); p.moveTo(cx + s * r * 0.75, cy + r * 0.35); p.lineTo(cx + s * r * 0.85, cy + r * 1.05); p.lineTo(cx + s * r * 0.2, cy + r * 0.75); p.close()
            c.drawPath(p, fill=1, stroke=1)
    if aid == "robin":
        c.setFillColor(HexColor("#f3dcc0"))
    c.circle(cx, cy, r * 0.85, fill=1, stroke=1)
    if aid == "robin":
        c.setFillColor(ORANGE); c.circle(cx, cy - r * 0.25, r * 0.45, fill=1, stroke=0)
    if aid == "frog":
        c.setFillColor(MINT)
        for s in (-1, 1): c.circle(cx + s * r * 0.45, cy + r * 0.7, r * 0.28, fill=1, stroke=1)
    if aid == "ladybird":
        c.setStrokeColor(TEAL); c.line(cx, cy - r * 0.85, cx, cy + r * 0.85)
        c.setFillColor(TEAL)
        for dx, dy in ((-0.4, 0.2), (0.4, 0.2), (-0.35, -0.35), (0.35, -0.35)):
            c.circle(cx + dx * r, cy + dy * r, r * 0.1, fill=1, stroke=0)
    if aid == "tortoise":
        c.setStrokeColor(TEAL)
        for dx, dy in ((-0.35, 0.1), (0.35, 0.1), (0, -0.35), (0, 0.4)):
            c.circle(cx + dx * r, cy + dy * r, r * 0.2, fill=0, stroke=1)
    if aid == "hedgehog":
        c.setStrokeColor(TEAL)
        for a in range(20, 170, 25):
            x1 = cx + r * 0.85 * math.cos(math.radians(a)); y1 = cy + r * 0.85 * math.sin(math.radians(a))
            x2 = cx + r * 1.1 * math.cos(math.radians(a)); y2 = cy + r * 1.1 * math.sin(math.radians(a))
            c.line(x1, y1, x2, y2)
    if aid == "owl":
        c.setFillColor(HexColor("#ffffff"))
        for s in (-1, 1): c.circle(cx + s * r * 0.32, cy + r * 0.15, r * 0.26, fill=1, stroke=1)
    if aid == "badger":
        c.setFillColor(TEAL)
        for s in (-1, 1): c.rect(cx + s * r * 0.42 - r * 0.1, cy - r * 0.3, r * 0.2, r * 0.9, fill=1, stroke=0)
    if aid == "squirrel":
        c.setStrokeColor(TEAL); c.arc(cx + r * 0.3, cy - r * 0.9, cx + r * 1.25, cy + r * 0.9, -80, 170)
    if aid not in ("ladybird", "tortoise"):
        c.setFillColor(TEAL)
        for s in (-1, 1): c.circle(cx + s * r * (0.32 if aid != "owl" else 0.32), cy + r * (0.15 if aid == "owl" else 0.18), r * 0.08, fill=1, stroke=0)
        if aid == "fox":
            p = c.beginPath(); p.moveTo(cx - r * 0.12, cy - r * 0.25); p.lineTo(cx + r * 0.12, cy - r * 0.25); p.lineTo(cx, cy - r * 0.4); p.close(); c.drawPath(p, fill=1, stroke=0)
    c.restoreState()

AVATARS = [("fox", "Fox"), ("owl", "Owl"), ("hedgehog", "Hedgehog"), ("robin", "Robin"), ("otter", "Otter"), ("badger", "Badger"),
           ("squirrel", "Squirrel"), ("frog", "Frog"), ("tortoise", "Tortoise"), ("ladybird", "Ladybird"), ("acorn", "Acorn"),
           ("kite", "Kite"), ("lantern", "Lantern"), ("compass", "Compass")]

STAMPS = [("Shopkeeper's Till", "Corner Shop"), ("Save-Up Race", "Piggy Hill"), ("Need, Want or Wait?", "Piggy Hill"),
          ("Coin Maths Rush", "Number Lab"), ("Coin Mystery", "Detective Lane"), ("Trick Spotter", "Detective Lane"),
          ("Ages 7 to 11 page", "Stories and drawings to colour in")]

# ---------------- 1. Passport ----------------
def passport():
    W, H = A4
    c = new("money-explorer-passport.pdf", "Money Explorer Passport")
    # page 1: cover
    c.setStrokeColor(TEAL); c.setLineWidth(4); c.rect(24, 24, W - 48, H - 48, fill=0, stroke=1)
    c.setStrokeColor(ORANGE); c.setLineWidth(1.5); c.rect(32, 32, W - 64, H - 64, fill=0, stroke=1)
    c.setFillColor(TEAL); c.rect(32, H - 150, W - 64, 118, fill=1, stroke=0)
    c.setFillColor(HexColor("#ffffff")); c.setFont(SERIF_B, 34); c.drawCentredString(W / 2, H - 92, "Money Explorer")
    c.setFont(SERIF_B, 30); c.drawCentredString(W / 2, H - 128, "Passport")
    c.setFillColor(TEAL); c.setFont(SERIF_I, 15); c.drawCentredString(W / 2, H - 178, "Pocket Town · Kids Corner · Ages 7 to 11")
    # piggy
    px, py = W / 2, H - 270
    c.setFillColor(HexColor("#f7c9d3")); c.setStrokeColor(TEAL); c.setLineWidth(2)
    c.circle(px, py, 52, fill=1, stroke=1)
    for s in (-1, 1):
        p = c.beginPath(); p.moveTo(px + s * 40, py + 28); p.lineTo(px + s * 50, py + 62); p.lineTo(px + s * 18, py + 46); p.close(); c.drawPath(p, fill=1, stroke=1)
    c.setFillColor(TEAL)
    for s in (-1, 1): c.circle(px + s * 18, py + 10, 4, fill=1, stroke=0)
    c.setFillColor(HexColor("#efaabb")); c.ellipse(px - 20, py - 26, px + 20, py - 4, fill=1, stroke=1)
    c.setFillColor(TEAL)
    for s in (-1, 1): c.ellipse(px + s * 9 - 3, py - 20, px + s * 9 + 3, py - 10, fill=1, stroke=0)
    c.setFillColor(ORANGE); c.roundRect(px - 16, py + 46, 32, 6, 2, fill=1, stroke=0)
    c.setFillColor(TEAL); c.setFont(SERIF_I, 12); c.drawCentredString(W / 2, H - 345, "Your guide: Pocket the piggy")
    # name line
    c.setFillColor(INK); c.setFont(SERIF_B, 18); c.drawString(80, H - 420, "Name:")
    c.setStrokeColor(TEAL); c.setLineWidth(1.2); c.line(140, H - 424, W - 80, H - 424)
    c.setFillColor(GREY); c.setFont(SANS, 9); c.drawString(140, H - 438, "Write your name on paper with a pencil.")
    # rules box
    bx, by, bw, bh = 70, H - 610, W - 140, 130
    c.setFillColor(MINT); c.setStrokeColor(TEAL); c.setLineWidth(1.2); c.roundRect(bx, by, bw, bh, 10, fill=1, stroke=1)
    c.setFillColor(TEAL); c.setFont(SERIF_B, 16); c.drawString(bx + 16, by + bh - 26, "Pocket Town rules")
    c.setFillColor(INK); c.setFont(SANS, 12)
    for i, t in enumerate(["1.  No rush. Take your time.", "2.  It's OK to try again.", "3.  Ask a grown-up if you're not sure."]):
        c.drawString(bx + 20, by + bh - 52 - i * 22, t)
    c.setFillColor(TEAL); c.setFont(SANS, 9)
    logo(c, W / 2, 122, size=26, fs=19)
    c.drawCentredString(W / 2, 52, "Print-only · nothing saved · moneybysharma.co.uk/kids-corner/pocket-town/")
    c.showPage()

    # page 2: avatar + stamps
    topbar(c, W, H)
    c.setFillColor(TEAL); c.setFont(SERIF_B, 26); logo(c, W / 2, H - 38, size=18, fs=13)
    c.drawCentredString(W / 2, H - 80, "My Money Explorer Passport")
    c.setFillColor(INK); c.setFont(SERIF_B, 14); c.drawString(50, H - 112, "Name:")
    c.setStrokeColor(TEAL); c.line(95, H - 115, W - 50, H - 115)
    c.setFillColor(TEAL); c.setFont(SERIF_B, 16); c.drawString(50, H - 144, "Pick a character")
    c.setFillColor(INK); c.setFont(SANS, 10); c.drawString(180, H - 143, "Tick the one you like best.")
    cols = 7; cw = (W - 100) / cols
    for i, (aid, lab) in enumerate(AVATARS):
        col, row = i % cols, i // cols
        cx = 50 + cw * col + cw / 2
        cy = H - 186 - row * 74
        avatar_icon(c, aid, cx, cy, 20)
        c.setFillColor(INK); c.setFont(SANS, 9); c.drawCentredString(cx, cy - 33, lab)
        checkbox(c, cx - 6, cy - 50, 11)
    c.setFillColor(TEAL); c.setFont(SERIF_B, 16); c.drawString(50, H - 356, "My stamps")
    c.setFillColor(INK); c.setFont(SANS, 10); c.drawString(135, H - 355, "Draw or stick a stamp each time you try a game.")
    bw, bh = (W - 100 - 24) / 3, 116
    for i, (g, z) in enumerate(STAMPS):
        col, row = i % 3, i // 3
        x = 50 + col * (bw + 12); y = H - 374 - bh - row * (bh + 12)
        c.setFillColor(HexColor("#ffffff")); c.setStrokeColor(TEAL); c.setLineWidth(1.4)
        c.roundRect(x, y, bw, bh, 8, fill=1, stroke=1)
        c.setFillColor(MINT); c.roundRect(x, y + bh - 26, bw, 26, 8, fill=1, stroke=0)
        c.rect(x, y + bh - 26, bw, 10, fill=1, stroke=0)
        c.setStrokeColor(TEAL); c.roundRect(x, y, bw, bh, 8, fill=0, stroke=1)
        size = 11 if pdfmetrics.stringWidth(g, SERIF_B, 11) < bw - 12 else 9.5
        c.setFillColor(TEAL); c.setFont(SERIF_B, size); c.drawCentredString(x + bw / 2, y + bh - 18, g)
        c.setStrokeColor(ORANGE); c.setLineWidth(1.2); dashed(c); c.circle(x + bw / 2, y + 48, 30, fill=0, stroke=1); dashed(c, False)
        c.setFillColor(GREY); c.setFont(SANS, 8.5); c.drawCentredString(x + bw / 2, y + 8, z)
    # 7th stamp is in row 3 col 1; put the rules note beside it
    x = 50 + 1 * (bw + 12); y = H - 374 - bh - 2 * (bh + 12)
    rw = bw * 2 + 12
    c.setFillColor(PALE_ORANGE); c.setStrokeColor(ORANGE); c.setLineWidth(1.2); c.roundRect(x, y, rw, bh, 8, fill=1, stroke=1)
    c.setFillColor(TEAL); c.setFont(SERIF_B, 14); c.drawString(x + 14, y + bh - 24, "Pocket Town rules")
    c.setFillColor(INK); c.setFont(SANS_B, 11.5)
    for i, t in enumerate(["No rush.", "Try again.", "Ask a grown-up."]):
        c.drawString(x + 18, y + bh - 50 - i * 20, "•  " + t)
    footer(c, W, 2, 2)
    c.save()

# ---------------- 2. Certificate ----------------
def certificate():
    W, H = landscape(A4)
    c = new("money-explorer-certificate.pdf", "Money Explorer Certificate", (W, H))
    c.setStrokeColor(TEAL); c.setLineWidth(6); c.rect(22, 22, W - 44, H - 44, fill=0, stroke=1)
    c.setStrokeColor(ORANGE); c.setLineWidth(2); c.rect(32, 32, W - 64, H - 64, fill=0, stroke=1)
    c.setStrokeColor(TEAL); c.setLineWidth(0.8); c.rect(38, 38, W - 76, H - 76, fill=0, stroke=1)
    # corner dots
    c.setFillColor(ORANGE)
    for x, y in ((32, 32), (W - 32, 32), (32, H - 32), (W - 32, H - 32)): c.circle(x, y, 5, fill=1, stroke=0)
    logo(c, W / 2, H - 66, size=22, fs=16)
    c.setFillColor(TEAL); c.setFont(SERIF_B, 40); c.drawCentredString(W / 2, H - 118, "Money Explorer Certificate")
    c.setFillColor(TEAL); c.setFont(SERIF_I, 15); c.drawCentredString(W / 2, H - 142, "Pocket Town · Kids Corner · Ages 7 to 11")
    c.setStrokeColor(ORANGE); c.setLineWidth(1.5); c.line(W / 2 - 120, H - 153, W / 2 + 120, H - 153)
    c.setFillColor(INK); c.setFont(SERIF, 17); c.drawCentredString(W / 2, H - 184, "This certificate is awarded to")
    c.setStrokeColor(TEAL); c.setLineWidth(1.2); c.line(W / 2 - 220, H - 224, W / 2 + 220, H - 224)
    c.setFillColor(GREY); c.setFont(SANS, 9); c.drawCentredString(W / 2, H - 237, "Write the name on paper.")
    c.setFillColor(INK); c.setFont(SERIF, 15); c.drawCentredString(W / 2, H - 264, "for exploring money in Pocket Town and having a go.")
    # games tried
    c.setFillColor(TEAL); c.setFont(SERIF_B, 15); c.drawCentredString(W / 2, H - 292, "Games I tried (tick them)")
    games = ["Shopkeeper's Till", "Save-Up Race", "Need, Want or Wait?", "Coin Maths Rush", "Coin Mystery", "Trick Spotter"]
    cw = 230; x0 = W / 2 - cw * 1.5 + 20
    for i, g in enumerate(games):
        col, row = i % 3, i // 3
        x = x0 + col * cw; y = H - 322 - row * 28
        checkbox(c, x, y - 2, 13)
        c.setFillColor(INK); c.setFont(SANS, 12); c.drawString(x + 20, y, g)
    c.setFillColor(TEAL); c.setFont(SERIF_B, 13); c.drawString(x0, H - 390, "Levels I tried:")
    lx = x0 + 100
    for lab in ("7–8", "9–10", "11+"):
        checkbox(c, lx, H - 393, 13)
        c.setFillColor(INK); c.setFont(SANS, 12); c.drawString(lx + 20, H - 390, lab)
        lx += 80
    # date / signed
    y = 92
    c.setFillColor(INK); c.setFont(SERIF_B, 14)
    c.drawString(90, y, "Date:"); c.setStrokeColor(TEAL); c.line(130, y - 3, 330, y - 3)
    c.drawString(W - 350, y, "Signed:"); c.line(W - 300, y - 3, W - 90, y - 3)
    c.setFillColor(TEAL); c.setFont(SANS, 8.5); c.drawCentredString(W / 2, 50, FOOT + "  ·  Print-only · nothing saved")
    c.save()

# ---------------- 3. Play shop price list ----------------
SHOP = [("Fruit and veg", [("Apple", "20p"), ("Banana", "15p"), ("Carrot", "10p"), ("Orange", "25p")]),
        ("Snacks and drinks", [("Bun", "40p"), ("Carton of juice", "60p"), ("Bag of popcorn", "50p"), ("Biscuit", "30p")]),
        ("Toys", [("Bouncy ball", "£1"), ("Toy car", "£2"), ("Bubble wand", "75p"), ("Puzzle", "£3")]),
        ("Stationery", [("Pencil", "25p"), ("Rubber", "30p"), ("Notebook", "£1.25"), ("Pack of crayons", "£1.50")])]

def price_list():
    W, H = A4
    c = new("play-shop-price-list.pdf", "Play Shop Price List")
    topbar(c, W, H)
    logo(c, W / 2, H - 36, size=18, fs=13)
    c.setFillColor(ORANGE); c.roundRect(W / 2 - 190, H - 108, 380, 52, 10, fill=1, stroke=0)
    c.setFillColor(INK); c.setFont(SERIF_B, 30); c.drawCentredString(W / 2, H - 92, "Corner Shop Price List")
    c.setFillColor(TEAL); c.setFont(SERIF_I, 12); c.drawCentredString(W / 2, H - 124, "A pretend shop for playing at home. All prices are made up.")
    top = H - 142
    colw = (W - 72 - 16) / 2
    rowh = 30
    block_h = 5 * rowh + 30 + 18
    for i, (cat, items) in enumerate(SHOP):
        col, row = i % 2, i // 2
        x = 36 + col * (colw + 16)
        y = top - row * block_h 
        c.setFillColor(TEAL); c.rect(x, y - 24, colw, 24, fill=1, stroke=0)
        c.setFillColor(HexColor("#ffffff")); c.setFont(SERIF_B, 14); c.drawString(x + 10, y - 17, cat)
        yy = y - 24
        for j, (n, p) in enumerate(items):
            c.setFillColor(MINT if j % 2 == 0 else HexColor("#ffffff"))
            c.rect(x, yy - rowh, colw, rowh, fill=1, stroke=0)
            c.setFillColor(INK); c.setFont(SANS, 13); c.drawString(x + 10, yy - 20, n)
            c.setFont(SANS_B, 13); c.drawRightString(x + colw - 10, yy - 20, p)
            yy -= rowh
        # blank row
        c.setFillColor(HexColor("#ffffff")); c.rect(x, yy - rowh, colw, rowh, fill=1, stroke=0)
        c.setStrokeColor(GREY); c.setLineWidth(0.8); dashed(c); c.line(x + 72, yy - 22, x + colw - 70, yy - 22); c.line(x + colw - 55, yy - 22, x + colw - 10, yy - 22); dashed(c, False)
        c.setFillColor(GREY); c.setFont("Helvetica-Oblique", 9.5); c.drawString(x + 10, yy - 12, "Write your own:")
        yy -= rowh
        c.setStrokeColor(TEAL); c.setLineWidth(1.2); c.rect(x, yy, colw, y - yy, fill=0, stroke=1)
    # shopping list + till notes
    st = top - 2 * block_h - 6; sb = 150
    lw = (W - 72 - 16) * 0.58
    c.setFillColor(HexColor("#ffffff")); c.setStrokeColor(TEAL); c.setLineWidth(1.2)
    c.roundRect(36, sb, lw, st - sb, 8, fill=1, stroke=1)
    c.setFillColor(TEAL); c.setFont(SERIF_B, 14); c.drawString(48, st - 22, "My shopping list")
    c.setFillColor(GREY); c.setFont("Helvetica-Oblique", 8.5); c.drawRightString(36 + lw - 12, st - 22, "price")
    c.setStrokeColor(GREY); c.setLineWidth(0.8)
    yy = st - 48
    while yy > sb + 12:
        c.line(48, yy, 36 + lw - 70, yy); c.line(36 + lw - 55, yy, 36 + lw - 12, yy)
        yy -= 24
    tx = 36 + lw + 16
    c.setFillColor(PALE_ORANGE); c.setStrokeColor(ORANGE); c.roundRect(tx, sb, W - 36 - tx, st - sb, 8, fill=1, stroke=1)
    c.setFillColor(TEAL); c.setFont(SERIF_B, 14); c.drawString(tx + 12, st - 22, "Shopkeeper's notes")
    c.setFillColor(INK); c.setFont(SANS, 10)
    for i, t in enumerate(["Customer pays:", "Change to give:", "Coins I used:"]):
        y = st - 52 - i * 40
        c.drawString(tx + 12, y, t)
        c.setStrokeColor(TEAL); c.line(tx + 12, y - 18, W - 48, y - 18)
    # coins to practise
    yb = 62
    c.setFillColor(MINT); c.setStrokeColor(TEAL); c.roundRect(36, yb, W - 72, 78, 8, fill=1, stroke=1)
    c.setFillColor(TEAL); c.setFont(SERIF_B, 13); c.drawString(48, yb + 58, "Coins to practise with")
    c.setFillColor(INK); c.setFont(SANS, 10.5)
    lines = ["Ages 7–8: 1p, 2p, 5p, 10p and 20p. Buy one thing and pay with the exact coins.",
             "Ages 9–10: add 50p, £1 and £2. Pay with a £1 or £2 coin and give the change.",
             "Ages 11+: buy two or three things, add them up, and give change from a £5 note."]
    for i, t in enumerate(lines): c.drawString(48, yb + 40 - i * 14, t)
    footer(c, W)
    c.save()

# ---------------- 4. Coin cut-outs ----------------
def heptagon(c, cx, cy, r, rot=90):
    p = c.beginPath()
    for k in range(7):
        a = math.radians(rot + k * 360 / 7)
        x, y = cx + r * math.cos(a), cy + r * math.sin(a)
        p.moveTo(x, y) if k == 0 else p.lineTo(x, y)
    p.close(); c.drawPath(p, fill=1, stroke=1)

COIN_STYLE = {  # label: (shape, fill, ring)
    "1p": ("circle", "#d9956a", None), "2p": ("circle", "#d9956a", None),
    "5p": ("circle", "#dfe3e6", None), "10p": ("circle", "#dfe3e6", None),
    "20p": ("hept", "#dfe3e6", None), "50p": ("hept", "#dfe3e6", None),
    "£1": ("circle", "#e9d38a", "#dfe3e6"), "£2": ("circle", "#dfe3e6", "#e9d38a"),
}
# diameters in mm (approx. real sizes), scaled up a little for small fingers
SIZE_MM = {"1p": 22, "2p": 27, "5p": 20, "10p": 26, "20p": 23, "50p": 29, "£1": 25, "£2": 30}

def coin(c, label, cx, cy, scale=1.25):
    shape, fill, ring = COIN_STYLE[label]
    r = SIZE_MM[label] * scale * 72 / 25.4 / 2
    c.setStrokeColor(TEAL); c.setLineWidth(1.3); dashed(c)
    c.setFillColor(HexColor(fill))
    if shape == "circle": c.circle(cx, cy, r, fill=1, stroke=1)
    else: heptagon(c, cx, cy, r)
    dashed(c, False)
    if ring:
        c.setStrokeColor(HexColor(ring)); c.setLineWidth(5)
        c.circle(cx, cy, r * 0.72, fill=0, stroke=1)
    c.setFillColor(INK); c.setFont(SANS_B, 16 if r > 34 else 14)
    c.drawCentredString(cx, cy - 5, label)
    return r

def cut_label(c, x, y, text="cut"):
    pass

def scissors_note(c, W, y):
    c.setFillColor(TEAL); c.setFont(SANS, 9.5)
    c.drawCentredString(W / 2, y, "Dashed lines show where to cut. Ask a grown-up to help with scissors.")

def coin_cut_outs():
    W, H = A4
    c = new("uk-coin-cut-outs.pdf", "UK Coin Cut-outs (play money)")
    # page 1: coins
    topbar(c, W, H)
    logo(c, W / 2, H - 36, size=18, fs=13)
    c.setFillColor(TEAL); c.setFont(SERIF_B, 28); c.drawCentredString(W / 2, H - 76, "UK Coin Cut-outs")
    c.setFillColor(INK); c.setFont(SERIF_B, 13); c.drawCentredString(W / 2, H - 96, "PLAY MONEY — NOT REAL")
    c.setFillColor(TEAL); c.setFont(SERIF_I, 11); c.drawCentredString(W / 2, H - 112, "Cut out the coins and use them to play shop or solve coin puzzles.")
    rows = [["1p", "2p", "5p"], ["10p", "20p", "50p"], ["£1", "£2"]]
    ys = [H - 200, H - 365, H - 530]
    for row, y in zip(rows, ys):
        n = len(row)
        for i, lab in enumerate(row):
            cx = W * (i + 1) / (n + 1) if n == 3 else W * (i + 1) / 3
            coin(c, lab, cx, y)
            # second copy of each coin, offset
    # extra copies: smaller coins get a second copy so play shops have change
    extras = [("1p", W * 0.2, H - 680), ("2p", W * 0.4, H - 680), ("5p", W * 0.6, H - 680), ("10p", W * 0.8, H - 680)]
    for lab, cx, cy in extras: coin(c, lab, cx, cy)
    scissors_note(c, W, 56)
    footer(c, W, 1, 2)
    c.showPage()
    # page 2: more coins + notes
    topbar(c, W, H)
    logo(c, W / 2, H - 36, size=18, fs=13)
    c.setFillColor(TEAL); c.setFont(SERIF_B, 26); c.drawCentredString(W / 2, H - 74, "More Coins and Play Notes")
    c.setFillColor(INK); c.setFont(SERIF_B, 13); c.drawCentredString(W / 2, H - 94, "PLAY MONEY — NOT REAL")
    more = [["20p", "50p", "£1", "£2"]]
    for i, lab in enumerate(more[0]):
        coin(c, lab, W * (i + 1) / 5, H - 180)
    notes = [("£5", "#bfe3ea", "five pounds"), ("£10", "#f3c08a", "ten pounds"), ("£20", "#d9c6ea", "twenty pounds")]
    nw, nh = 330, 136
    y = H - 266
    for lab, col, words in notes:
        x = (W - nw) / 2
        c.setFillColor(HexColor(col)); c.setStrokeColor(TEAL); c.setLineWidth(1.3); dashed(c)
        c.roundRect(x, y - nh, nw, nh, 8, fill=1, stroke=1); dashed(c, False)
        c.setStrokeColor(TEAL); c.setLineWidth(0.8); c.roundRect(x + 10, y - nh + 10, nw - 20, nh - 20, 5, fill=0, stroke=1)
        c.setFillColor(INK); c.setFont(SERIF_B, 40); c.drawString(x + 26, y - 62, lab)
        c.setFont(SERIF_I, 14); c.drawString(x + 26, y - 86, words)
        c.setFont(SANS_B, 11); c.drawRightString(x + nw - 24, y - 34, "PLAY MONEY")
        c.setFont(SANS_B, 11); c.drawRightString(x + nw - 24, y - 48, "NOT REAL")
        c.setFillColor(TEAL); c.circle(x + nw - 50, y - nh + 42, 20, fill=0, stroke=1)
        c.setFillColor(INK); c.setFont(SANS_B, 12); c.drawCentredString(x + nw - 50, y - nh + 38, lab)
        y -= nh + 30
    scissors_note(c, W, 56)
    footer(c, W, 2, 2)
    c.save()

# ---------------- 5. Savings goal tracker ----------------
def savings_tracker():
    W, H = A4
    c = new("savings-goal-tracker.pdf", "My Savings Goal Tracker")
    topbar(c, W, H)
    logo(c, W / 2, H - 36, size=18, fs=13)
    c.setFillColor(TEAL); c.setFont(SERIF_B, 28); c.drawCentredString(W / 2, H - 76, "My Savings Goal Tracker")
    c.setFillColor(TEAL); c.setFont(SERIF_I, 12); c.drawCentredString(W / 2, H - 96, "Pick a goal, save a little at a time, and colour a step each time you save.")
    # goal box
    gx, gy, gw, gh = 36, H - 206, 250, 96
    c.setStrokeColor(TEAL); c.setLineWidth(1.4); c.setFillColor(MINT); c.roundRect(gx, gy, gw, gh, 8, fill=1, stroke=1)
    c.setFillColor(TEAL); c.setFont(SERIF_B, 13); c.drawString(gx + 12, gy + gh - 20, "My goal")
    c.setStrokeColor(TEAL); c.setLineWidth(0.9)
    c.line(gx + 12, gy + 40, gx + gw - 12, gy + 40); c.line(gx + 12, gy + 16, gx + gw - 12, gy + 16)
    # sums
    sx = gx + gw + 20
    c.setFillColor(INK); c.setFont(SANS, 13)
    for i, t in enumerate(["Total needed:  £", "Save each week:  £", "How many weeks?"]):
        y = H - 132 - i * 32
        c.drawString(sx, y, t)
        wdt = pdfmetrics.stringWidth(t, SANS, 13)
        c.setStrokeColor(TEAL); c.line(sx + wdt + 4, y - 3, W - 40, y - 3)
    # track: 20 stepping stones, 4 rows of 5, snaking
    c.setFillColor(TEAL); c.setFont(SERIF_B, 15); c.drawString(36, H - 238, "My saving steps")
    c.setFillColor(INK); c.setFont(SANS, 10); c.drawString(150, H - 237, "Colour one stone each time you add to your savings.")
    cols, rows = 5, 4
    left, right = 80, W - 80
    step_x = (right - left) / (cols - 1)
    top_y = H - 300
    row_h = 96
    r = 30
    pts = []
    for rr in range(rows):
        order = range(cols) if rr % 2 == 0 else reversed(range(cols))
        for cc in order:
            pts.append((left + cc * step_x, top_y - rr * row_h))
    # path
    c.setStrokeColor(ORANGE); c.setLineWidth(3); dashed(c)
    p = c.beginPath(); p.moveTo(*pts[0])
    for pt in pts[1:]: p.lineTo(*pt)
    c.drawPath(p, fill=0, stroke=1); dashed(c, False)
    for i, (x, y) in enumerate(pts, 1):
        c.setFillColor(HexColor("#ffffff")); c.setStrokeColor(TEAL); c.setLineWidth(1.6)
        c.circle(x, y, r, fill=1, stroke=1)
        c.setFillColor(TEAL); c.setFont(SANS_B, 12); c.drawCentredString(x, y - 4, str(i))
    # start / goal labels
    c.setFillColor(TEAL); c.setFont(SERIF_B, 11)
    c.drawCentredString(pts[0][0], pts[0][1] + r + 8, "Start")
    c.drawCentredString(pts[-1][0] + 0, pts[-1][1] - r - 16, "Goal!")
    # milestones + reflection
    yb = 56
    bh = 118
    mw = 240
    c.setFillColor(MINT); c.setStrokeColor(TEAL); c.setLineWidth(1.2); c.roundRect(36, yb, mw, bh, 8, fill=1, stroke=1)
    c.setFillColor(TEAL); c.setFont(SERIF_B, 13); c.drawString(48, yb + bh - 20, "Milestones")
    c.setFillColor(INK); c.setFont(SANS, 10.5)
    for i, t in enumerate(["Step 5: a quarter of the way!", "Step 10: halfway there!", "Step 15: nearly there!", "Step 20: I reached my goal!"]):
        c.drawString(48, yb + bh - 42 - i * 18, t)
    rx = 36 + mw + 14
    c.setFillColor(PALE_ORANGE); c.setStrokeColor(ORANGE); c.roundRect(rx, yb, W - 36 - rx, bh, 8, fill=1, stroke=1)
    c.setFillColor(TEAL); c.setFont(SERIF_B, 13); c.drawString(rx + 12, yb + bh - 20, "Need, Want or Wait?")
    c.setFillColor(INK); c.setFont(SANS, 10)
    yy = wrap(c, "Did something tempt you along the way? Was it a need, a want, or something to wait a day on?", rx + 12, yb + bh - 38, SANS, 10, W - 36 - rx - 24, 13)
    c.setStrokeColor(TEAL); c.setLineWidth(0.8)
    for k in range(2): c.line(rx + 12, yy - 6 - k * 20, W - 48, yy - 6 - k * 20)
    footer(c, W)
    c.save()

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    passport(); certificate(); price_list(); coin_cut_outs(); savings_tracker()
    print("printables written to", OUT)
