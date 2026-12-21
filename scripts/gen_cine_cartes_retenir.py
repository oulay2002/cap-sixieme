#!/usr/bin/env python3
"""
Cap Sixième — Cartes « À retenir » de fin d'épisode pour Ciné Zézé.

Pour chaque épisode, prend les 3 points de la scène « retenir » (cine_zeze/episodes.json)
et dessine une carte 854x480 sur l'image de l'épisode, floutée :
  cine_zeze/cartes_retenir/<epId>.jpg
scripts/build_cine_mp4.js ajoute ensuite cette carte (10 s) à la fin de la vidéo.

Prérequis : pip install pillow fonttools brotli
Usage :
  python scripts/gen_cine_cartes_retenir.py            # tous les épisodes
  python scripts/gen_cine_cartes_retenir.py ep04_edhc  # un seul
"""
import io, json, os, re, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
from fontTools.ttLib import TTFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W, H = 854, 480

def font(name, size, weight=None):
    f = TTFont(os.path.join(ROOT, "fonts", name)); f.flavor = None
    buf = io.BytesIO(); f.save(buf); buf.seek(0)
    pf = ImageFont.truetype(buf, size)
    if weight:
        try: pf.set_variation_by_axes([weight])
        except Exception: pass
    return pf

def clean(p):
    p = p.replace("'", "\u2019").replace("\u2192", "\u203a")
    p = re.sub(r"(\w) (\d)", lambda m: m.group(1) + "\u00a0" + m.group(2), p)
    return re.sub(r"(\S) ([:;!?\u00b7])", lambda m: m.group(1) + "\u00a0" + m.group(2), p)

def carte(ep, out):
    pts = [clean(p) for p in next(s for s in ep["scenes"] if s["type"] == "retenir")["points"]]
    cands = [os.path.join(ROOT, "cine_zeze", "hd_frames", ep["id"] + "_s6.jpg"),
             os.path.join(ROOT, "images_cine", ep["id"] + "_s6.jpg"),
             os.path.join(ROOT, ep["image"].lstrip("./"))]
    bg = Image.open(next(c for c in cands if os.path.exists(c))).convert("RGB").resize((W, H))
    bg = ImageEnhance.Brightness(bg.filter(ImageFilter.GaussianBlur(7))).enhance(0.55)
    d = ImageDraw.Draw(bg)
    title, num = font("baloo2-var-latin.woff2", 38, 800), font("baloo2-var-latin.woff2", 22, 800)
    body = font("atkinson-700-latin.woff2", 21)
    px0, px1 = 56, W - 56; textx = px0 + 70; maxw = px1 - 28 - textx

    def wrap(t):
        lines, cur = [], ""
        for w in t.split(" "):
            test = (cur + " " + w).strip()
            if d.textlength(test, font=body) <= maxw: cur = test
            else: lines.append(cur); cur = w
        return lines + ([cur] if cur else [])

    blocks = [wrap(p) for p in pts]; lh, gap = 27, 14
    th = sum(len(b) * lh for b in blocks) + gap * (len(blocks) - 1)
    ph = 70 + th + 30; py0 = (H - ph) // 2
    d.rounded_rectangle([px0, py0, px1, py0 + ph], radius=22, fill=(255, 253, 247), outline=(255, 153, 51), width=3)
    d.text((W // 2, py0 + 38), "À retenir", font=title, fill=(232, 112, 0), anchor="mm")
    y = py0 + 72
    for i, b in enumerate(blocks):
        cy = y + lh // 2
        d.ellipse([px0 + 28, cy - 15, px0 + 58, cy + 15], fill=(0, 140, 69))
        d.text((px0 + 43, cy + 1), str(i + 1), font=num, fill="white", anchor="mm")
        for j, l in enumerate(b):
            d.text((textx, y + j * lh + lh // 2), l, font=body, fill=(30, 41, 59), anchor="lm")
        y += len(b) * lh + gap
    bg.save(out, quality=90)
    print("OK", os.path.relpath(out, ROOT))

def main():
    eps = json.load(open(os.path.join(ROOT, "cine_zeze", "episodes.json"), encoding="utf8"))
    want = sys.argv[1:]
    os.makedirs(os.path.join(ROOT, "cine_zeze", "cartes_retenir"), exist_ok=True)
    for ep in eps:
        if want and ep["id"] not in want: continue
        carte(ep, os.path.join(ROOT, "cine_zeze", "cartes_retenir", ep["id"] + ".jpg"))

if __name__ == "__main__":
    main()
