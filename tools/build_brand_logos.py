#!/usr/bin/env python3
"""Build the DeepBeta logo set and the site's favicons from the wordmark's own letters.

The wordmark is "DeepBeta." set in Inter Tight ExtraBold (800) with letter-spacing -0.03em, gold
with a green full stop (styles.css, .wordmark). This draws every logo from those letters, with the
font's kerning, as outlines, so the files need no font and match the site header exactly. The
symbol is the wordmark's first letter and its full stop, "D.", on a rounded tile.

    logo/deepbeta/svg/   the masters (outlined SVG)
    logo/deepbeta/png/   exports for documents and slides (transparent where there is no tile)
    favicon.ico, logo/icon-192.png, logo/apple-touch-icon.png, logo/deepbeta/svg/deepbeta-favicon.svg
                         the browser icons: the symbol, drawn larger in its tile so it reads at 16px

Inter Tight is under the SIL Open Font License (outlining it into a logo is allowed). Get the
variable font from https://github.com/google/fonts/tree/main/ofl/intertight, then:

    python tools/build_brand_logos.py "path/to/InterTight[wght].ttf"            # SVG + PNG + favicons
    python tools/build_brand_logos.py "path/to/InterTight[wght].ttf" --svg-only

Needs fontTools; the PNG step also needs Pillow and Playwright driving the installed Chrome.
"""
from __future__ import annotations

import argparse
import base64
import io
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "logo" / "deepbeta"

# colours: the styles.css tokens on dark; on light, the deeper pair of the earlier light logo
INK, PAPER = "#0a0a09", "#f3eee1"
GOLD, DOT = "#e3b341", "#2fbf71"
GOLD_DEEP, DOT_DEEP = "#b48616", "#1b6d4c"
BLACK, WHITE = "#0a0a09", "#ffffff"

TILE = 512.0
CAP_SHARE = 0.50          # the D's cap height as a share of the tile
RADIUS_SHARE = 0.2237     # the usual app-icon corner
FAVICON_CAP, FAVICON_RADIUS = 0.60, 0.18   # larger letters for 16-48 px


class Face:
    def __init__(self, path: Path):
        self.font = instantiateVariableFont(TTFont(path), {"wght": 800})
        self.upm = self.font["head"].unitsPerEm
        self.track = -0.03 * self.upm
        self.gs = self.font.getGlyphSet()
        self.cmap = self.font.getBestCmap()
        self.hmtx = self.font["hmtx"]
        gpos = self.font["GPOS"].table
        self.kern_lookups = [gpos.LookupList.Lookup[i] for i in sorted(
            {i for fr in gpos.FeatureList.FeatureRecord if fr.FeatureTag == "kern"
             for i in fr.Feature.LookupListIndex})]

    def kern(self, left: str, right: str) -> float:
        """Pair adjustment from GPOS 'kern': the first subtable that covers the pair applies."""
        for lk in self.kern_lookups:
            for st in lk.SubTable:
                if lk.LookupType == 9:
                    st = st.ExtSubTable
                if getattr(st, "LookupType", 2) != 2 or left not in st.Coverage.glyphs:
                    continue
                if st.Format == 1:
                    for rec in st.PairSet[st.Coverage.glyphs.index(left)].PairValueRecord:
                        if rec.SecondGlyph == right:
                            return getattr(rec.Value1, "XAdvance", 0) or 0
                    continue
                c1 = st.ClassDef1.classDefs.get(left, 0)
                c2 = st.ClassDef2.classDefs.get(right, 0)
                v = st.Class1Record[c1].Class2Record[c2].Value1
                return (getattr(v, "XAdvance", 0) or 0) if v else 0
        return 0

    def setline(self, text: str):
        """(glyph, x) as a browser sets them: advance + kerning + letter-spacing."""
        names = [self.cmap[ord(c)] for c in text]
        x, out = 0.0, []
        for i, g in enumerate(names):
            out.append((g, x))
            x += self.hmtx[g][0] + self.track
            if i + 1 < len(names):
                x += self.kern(g, names[i + 1])
        return out

    def glyph(self, name, dx, scale, ox, oy):
        """SVG path and bounds of one glyph; (ox, oy) is the baseline origin, y pointing down."""
        t = (scale, 0, 0, -scale, ox + dx * scale, oy)
        sp = SVGPathPen(self.gs, ntos=lambda v: ("%.2f" % v).rstrip("0").rstrip("."))
        bp = BoundsPen(self.gs)
        self.gs[name].draw(TransformPen(sp, t))
        self.gs[name].draw(TransformPen(bp, t))
        return sp.getCommands(), bp.bounds

    def ink(self, text, scale=1.0):
        bs = [b for g, dx in self.setline(text) if (b := self.glyph(g, dx, scale, 0, 0)[1])]
        return min(b[0] for b in bs), min(b[1] for b in bs), max(b[2] for b in bs), max(b[3] for b in bs)

    def cap(self):
        x0, y0, x1, y1 = self.ink("D")
        return y1 - y0

    def paths(self, text, scale, ox, oy, letters, dot):
        """[(fill, d)]: the letters in one path, the full stop in another."""
        groups: dict[str, list[str]] = {}
        for (g, dx), ch in zip(self.setline(text), text):
            d, _ = self.glyph(g, dx, scale, ox, oy)
            groups.setdefault(dot if ch == "." else letters, []).append(d)
        return [(f, " ".join(ds)) for f, ds in groups.items()]


def rrect(x, y, w, h, r):
    if r <= 0:
        return f"M{x} {y}H{x + w}V{y + h}H{x}Z"
    return (f"M{x + r:.2f} {y:.2f}H{x + w - r:.2f}A{r:.2f} {r:.2f} 0 0 1 {x + w:.2f} {y + r:.2f}"
            f"V{y + h - r:.2f}A{r:.2f} {r:.2f} 0 0 1 {x + w - r:.2f} {y + h:.2f}"
            f"H{x + r:.2f}A{r:.2f} {r:.2f} 0 0 1 {x:.2f} {y + h - r:.2f}"
            f"V{y + r:.2f}A{r:.2f} {r:.2f} 0 0 1 {x + r:.2f} {y:.2f}Z")


def fills(parts):
    return "".join(f'<path fill="{f}" d="{d}"/>' for f, d in parts)


def cut(w, h, tile_d, parts, colour):
    """One colour: the tile with the letters cut out (a mask, so overlapping contours stay solid)."""
    glyphs = " ".join(d for _, d in parts)
    return (f'<defs><mask id="db-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="{w:.2f}" height="{h:.2f}">'
            f'<rect width="{w:.2f}" height="{h:.2f}" fill="#fff"/><path fill="#000" d="{glyphs}"/></mask></defs>'
            f'<path fill="{colour}" mask="url(#db-cut)" d="{tile_d}"/>')


def doc(w, h, body):
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.2f} {h:.2f}" width="{w:.0f}" '
           f'height="{h:.0f}" role="img" aria-label="DeepBeta"><title>DeepBeta</title>{body}</svg>\n')
    return svg, w, h


def symbol_layout(face, tile, cap_share):
    """Scale and baseline origin that centre "D." across the tile and its cap height down it."""
    x0, _, x1, _ = face.ink("D.")
    s = tile * cap_share / face.cap()
    return s, (tile - (x1 - x0) * s) / 2 - x0 * s, (tile + face.cap() * s) / 2


def symbol(face, tile_fill, d_fill, dot_fill, knockout=None, cap_share=CAP_SHARE, radius=RADIUS_SHARE):
    s, ox, oy = symbol_layout(face, TILE, cap_share)
    parts = face.paths("D.", s, ox, oy, d_fill, dot_fill)
    tile = rrect(0, 0, TILE, TILE, TILE * radius)
    body = cut(TILE, TILE, tile, parts, knockout) if knockout else f'<path fill="{tile_fill}" d="{tile}"/>' + fills(parts)
    return doc(TILE, TILE, body)


def bare(face, text, letters, dot, cap_px):
    """Letters alone, tight to their ink."""
    s = cap_px / face.cap()
    x0, y0, x1, y1 = face.ink(text, s)
    return doc(x1 - x0, y1 - y0, fills(face.paths(text, s, -x0, -y0, letters, dot)))


def lockup(face, tile_fill, d_fill, dot_fill, letters, dot, knockout=None):
    """The symbol and the name side by side, the two D's on one baseline and of one height."""
    h = 200.0
    s_sym, ox_sym, oy = symbol_layout(face, h, CAP_SHARE)
    sym = face.paths("D.", s_sym, ox_sym, oy, d_fill, dot_fill)
    s = h * CAP_SHARE / face.cap()
    wx0, _, wx1, _ = face.ink("DeepBeta.", s)
    ox = h * 1.30 - wx0
    word = face.paths("DeepBeta.", s, ox, oy, letters, dot)
    tile = rrect(0, 0, h, h, h * RADIUS_SHARE)
    body = (cut(h, h, tile, sym, knockout) if knockout else f'<path fill="{tile_fill}" d="{tile}"/>' + fills(sym)) + fills(word)
    return doc(ox + wx1, h, body)


def build(face):
    """name -> ((svg, w, h), png width)."""
    return {
        # the symbol: app icon, avatar, favicon
        "deepbeta-symbol-dark":  (symbol(face, INK, GOLD, DOT), 1024),
        "deepbeta-symbol-light": (symbol(face, PAPER, GOLD_DEEP, DOT_DEEP), 1024),
        "deepbeta-symbol-gold":  (symbol(face, GOLD, INK, DOT_DEEP), 1024),
        "deepbeta-symbol-black": (symbol(face, None, None, None, knockout=BLACK), 1024),
        "deepbeta-symbol-white": (symbol(face, None, None, None, knockout=WHITE), 1024),
        # the "D." without its tile
        "deepbeta-mark-on-dark":  (bare(face, "D.", GOLD, DOT, 400), 1024),
        "deepbeta-mark-on-light": (bare(face, "D.", GOLD_DEEP, DOT_DEEP, 400), 1024),
        "deepbeta-mark-black":    (bare(face, "D.", BLACK, BLACK, 400), 1024),
        "deepbeta-mark-white":    (bare(face, "D.", WHITE, WHITE, 400), 1024),
        # the name
        "deepbeta-wordmark-on-dark":  (bare(face, "DeepBeta.", GOLD, DOT, 200), 2400),
        "deepbeta-wordmark-on-light": (bare(face, "DeepBeta.", GOLD_DEEP, DOT_DEEP, 200), 2400),
        "deepbeta-wordmark-black":    (bare(face, "DeepBeta.", BLACK, BLACK, 200), 2400),
        "deepbeta-wordmark-white":    (bare(face, "DeepBeta.", WHITE, WHITE, 200), 2400),
        # the symbol with the name
        "deepbeta-lockup-on-dark":  (lockup(face, GOLD, INK, DOT_DEEP, GOLD, DOT), 2400),
        "deepbeta-lockup-on-light": (lockup(face, INK, GOLD, DOT, INK, DOT_DEEP), 2400),
        "deepbeta-lockup-black":    (lockup(face, None, None, None, BLACK, BLACK, knockout=BLACK), 2400),
        "deepbeta-lockup-white":    (lockup(face, None, None, None, WHITE, WHITE, knockout=WHITE), 2400),
    }


def render(jobs):
    """Rasterise [(svg text, png path or None, w, h)] with Chrome; returns PNG bytes in order."""
    from playwright.sync_api import sync_playwright
    out = []
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome")
        for svg, dst, w, h in jobs:
            page = browser.new_page(viewport={"width": w, "height": h})
            data = base64.b64encode(svg.encode()).decode()
            page.set_content('<html><body style="margin:0;background:transparent">'
                             f'<img src="data:image/svg+xml;base64,{data}" style="width:{w}px;height:{h}px;display:block">')
            png = page.screenshot(omit_background=True, clip={"x": 0, "y": 0, "width": w, "height": h})
            if dst:
                dst.write_bytes(png)
            out.append(png)
            page.close()
        browser.close()
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("font", type=Path, help="InterTight[wght].ttf (the variable font)")
    ap.add_argument("--svg-only", action="store_true")
    args = ap.parse_args()

    face = Face(args.font)
    (OUT / "svg").mkdir(parents=True, exist_ok=True)
    variants = build(face)
    for name, ((svg, _, _), _) in variants.items():
        (OUT / "svg" / f"{name}.svg").write_text(svg, encoding="utf-8")
    favicon = symbol(face, INK, GOLD, DOT, cap_share=FAVICON_CAP, radius=FAVICON_RADIUS)
    (OUT / "svg" / "deepbeta-favicon.svg").write_text(favicon[0], encoding="utf-8")
    print(f"wrote {len(variants) + 1} SVG files to {OUT / 'svg'}")
    if args.svg_only:
        return

    from PIL import Image
    (OUT / "png").mkdir(exist_ok=True)
    jobs = [(svg, OUT / "png" / f"{name}.png", pw, round(pw * h / w))
            for name, ((svg, w, h), pw) in variants.items()]
    apple = symbol(face, INK, GOLD, DOT, radius=0)          # iOS rounds the corners itself
    jobs += [(favicon[0], ROOT / "logo" / "icon-192.png", 192, 192),
             (apple[0], ROOT / "logo" / "apple-touch-icon.png", 180, 180)]
    jobs += [(favicon[0], None, n, n) for n in (16, 32, 48)]
    pngs = render(jobs)
    # favicon.ico: each size drawn from the outlines at that size, not scaled down from a larger one
    ico = [Image.open(io.BytesIO(b)).convert("RGBA") for b in pngs[-3:]]
    ico[2].save(ROOT / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)], append_images=ico[:2])
    # the iOS icon has no transparency
    apple_png = ROOT / "logo" / "apple-touch-icon.png"
    Image.open(apple_png).convert("RGB").save(apple_png, optimize=True)
    print(f"wrote {len(variants)} PNG files to {OUT / 'png'}, favicon.ico, logo/icon-192.png, logo/apple-touch-icon.png")


if __name__ == "__main__":
    main()
