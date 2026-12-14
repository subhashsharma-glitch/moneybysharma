# Makes the Kids Corner printables for the ages 7-11 page (no names anywhere, in the page text or the PDF metadata).
# Run by hand when a sheet changes:  python3 scripts/make_kids_pdfs.py
# Colour-in line art: scripts/content/kids-colour-art/<slug>.png.  Book text and pictures: data/kids-corner.json + kids-corner/ages-7-11/images/.
import json, os
from PIL import Image
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader, simpleSplit
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "kids-corner/ages-7-11/printables")
TEAL, ORANGE, MINT = HexColor("#0f4c45"), HexColor("#d9822b"), HexColor("#e7f2ef")
AUTHOR = "MoneyBySharma Kids Corner"
def sheet(slug, title):
    im = Image.open(os.path.join(ROOT, "scripts/content/kids-colour-art", slug + ".png")).convert("L")
    W, H = A4
    c = canvas.Canvas(os.path.join(OUT, f"colour-in-{slug}.pdf"), pagesize=A4)
    c.setTitle(f"Colour in: {title}"); c.setAuthor(AUTHOR); c.setCreator(AUTHOR)
    c.setFillColor(TEAL); c.rect(0, H-14, W, 14, fill=1, stroke=0)
    c.setFont("Times-Bold", 30); c.drawCentredString(W/2, H-62, f"Colour in: {title}")
    c.setFillColor(ORANGE); c.setFont("Times-Italic", 13); c.drawCentredString(W/2, H-84, "Inspired by a drawing in Kids Corner")
    c.setStrokeColor(ORANGE); c.setLineWidth(1.5); c.line(W/2-60, H-94, W/2+60, H-94)
    bw, bh = W-72, H-94-12-54; s = min(bw/im.width, bh/im.height); iw, ih = im.width*s, im.height*s
    c.drawImage(ImageReader(im), (W-iw)/2, 54+(bh-ih)/2, iw, ih)
    c.setFillColor(TEAL); c.setFont("Times-Roman", 10); c.drawCentredString(W/2, 28, "MoneyBySharma Kids Corner · moneybysharma.co.uk/kids-corner/ages-7-11/")
    c.save()
def book():
    kc = json.load(open(os.path.join(ROOT, "data/kids-corner.json")))
    b = kc["book"]; img = lambda f: ImageReader(os.path.join(ROOT, "kids-corner/ages-7-11", f))
    W, H = landscape(A4); n = len(b["pages"])
    c = canvas.Canvas(os.path.join(OUT, b["pdf"]), pagesize=(W, H))
    c.setTitle(b["title"] + " (picture book)"); c.setAuthor(AUTHOR); c.setCreator(AUTHOR)
    c.setFillColor(TEAL); c.rect(0, 0, W, H, fill=1, stroke=0)
    iw = W-90; ih = iw*675/1200; c.drawImage(img(b["cover"]), 45, H-45-ih, iw, ih)
    c.setFillColor(HexColor("#ffffff")); c.setFont("Times-Bold", 28); c.drawCentredString(W/2, 92, b["title"])
    c.setFillColor(ORANGE); c.setFont("Times-Italic", 14); c.drawCentredString(W/2, 68, b["credit"])
    c.setFillColor(HexColor("#ffffff")); c.setFont("Helvetica", 8); c.drawCentredString(W/2, 38, "moneybysharma.co.uk · Kids Corner")
    c.showPage()
    for j, pg in enumerate(b["pages"], 1):
        c.setFillColor(MINT); c.rect(0, 0, W, H, fill=1, stroke=0)
        iw = W*0.48; ih = iw*pg["h"]/pg["w"]; c.drawImage(img(pg["img"]), 36, (H-ih)/2-8, iw, ih)
        tx = 36+iw+28; tw = W-tx-36
        c.setFillColor(ORANGE); c.setFont("Times-Bold", 11); c.drawString(tx, H-62, f"Page {j}")
        y = H-86; c.setFillColor(HexColor("#1b2b29")); c.setFont("Helvetica", 12.5)
        for para in pg["text"]:
            for ln in simpleSplit(para, "Helvetica", 12.5, tw):
                c.drawString(tx, y, ln); y -= 17
            y -= 7
        if j == n:
            c.setFillColor(TEAL); c.setFont("Times-Bold", 26); c.drawString(tx, y-14, b["end"])
        c.setStrokeColor(ORANGE); c.setLineWidth(1.2); c.line(36, 40, W-36, 40)
        c.setFillColor(TEAL); c.setFont("Helvetica", 8); c.drawString(36, 28, "moneybysharma.co.uk · Kids Corner"); c.drawRightString(W-36, 28, f"Page {j} of {n}")
        c.showPage()
    c.save()
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    kc = json.load(open(os.path.join(ROOT, "data/kids-corner.json")))
    for lv in kc["levels"]:
        for p in lv["posts"]: sheet(p["slug"], p["title"])
    book()
    print("printables written to", OUT)
