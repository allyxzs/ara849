#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif do ARA 849 (álbum de família)."""
import os
from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = "/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf"
SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif%s.ttf"


def fonte(tam, negrito=False, serif=False):
    return ImageFont.truetype((SERIF if serif else F) % ("-Bold" if negrito else ""), tam)


EPOCAS = {
    "1900": {"ceu": "#a8bfd0", "casa": "#9a948a", "telh": "#7a5a3e", "arv": "#6a7d4f",
             "chao": "#8a6f4d", "pele": "#c99a72", "roupa": "#4a3f3a", "claro": "#e6dcc4"},
    "1920": {"ceu": "#8fb8d8", "casa": "#a39a8c", "telh": "#8a5f36", "arv": "#55803f",
             "chao": "#97754f", "pele": "#d2a07a", "roupa": "#5a3d5e", "claro": "#f0e8d4"},
    "1940": {"ceu": "#a5cae5", "casa": "#b1a893", "telh": "#835a34", "arv": "#406335",
             "chao": "#a37b4d", "pele": "#d0946a", "roupa": "#444a5c", "claro": "#ded6c1"},
    "1960": {"ceu": "#6fb0e0", "casa": "#a8a294", "telh": "#9a6a3c", "arv": "#3f8a3a",
             "chao": "#a07a4e", "pele": "#cf9a6e", "roupa": "#c24a3a", "claro": "#f4f0e2"},
}
CINZA = {"ceu": "#c4c4c4", "casa": "#a8a8a8", "telh": "#606060", "arv": "#585858",
         "chao": "#808080", "pele": "#9e9e9e", "roupa": "#4a4a4a", "claro": "#d6d6d6"}


def cena(d, x, y, w, h, pal):
    d.rectangle([x, y, x + w, y + h * 0.75], fill=pal["ceu"])
    d.ellipse([x + w * 0.78, y + h * 0.06, x + w * 0.92, y + h * 0.26], fill=pal["claro"])
    d.rectangle([x + w * 0.08, y + h * 0.38, x + w * 0.48, y + h * 0.75], fill=pal["casa"])
    d.polygon([(x + w * 0.05, y + h * 0.4), (x + w * 0.28, y + h * 0.22), (x + w * 0.51, y + h * 0.4)],
              fill=pal["telh"])
    d.ellipse([x + w * 0.64, y + h * 0.26, x + w * 0.9, y + h * 0.6], fill=pal["arv"])
    d.rectangle([x, y + h * 0.75, x + w, y + h], fill=pal["chao"])
    for i, chave in enumerate(["roupa", "claro"]):
        cx = x + w * (0.58 + i * 0.15)
        d.ellipse([cx - 12, y + h * 0.54, cx + 12, y + h * 0.54 + 24], fill=pal["pele"])
        d.rounded_rectangle([cx - 14, y + h * 0.54 + 24, cx + 14, y + h * 0.94], 6, fill=pal[chave])


def foto(d, x, y, w, h, pal, legenda):
    d.rectangle([x - 8, y - 8, x + w + 8, y + h + 42], fill="#fffdf6")
    cena(d, x, y, w, h, pal)
    for cx, cy, pts in [
        (x - 10, y - 10, [(0, 0), (36, 0), (0, 36)]),
        (x + w + 10, y - 10, [(0, 0), (-36, 0), (0, 36)]),
        (x - 10, y + h + 44, [(0, 0), (36, 0), (0, -36)]),
        (x + w + 10, y + h + 44, [(0, 0), (-36, 0), (0, -36)]),
    ]:
        d.polygon([(cx + px, cy + py) for px, py in pts], fill="#2e2a24")
    d.text((x + w / 2, y + h + 22), legenda, font=fonte(17, serif=True),
           fill="#6a5638", anchor="mm")


def quadro(epoca):
    img = Image.new("RGB", (960, 600), "#3d2c1c")
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([28, 22, 932, 578], 8, fill="#e9dfc8")
    d.text((64, 44), "Álbum de Família · ARA 849", font=fonte(29, True, serif=True), fill="#5a3d22")
    d.text((748, 52), "127.0.0.1:8490", font=fonte(17), fill="#8a7350")
    # abas de época
    for i, e in enumerate(["1900", "1920", "1940", "1960"]):
        x = 64 + i * 128
        ativa = e == epoca
        d.rounded_rectangle([x, 96, x + 118, 136], 9,
                            fill="#f7efda" if ativa else "#d8cbb2", outline="#b8a888")
        d.text((x + 59, 116), f"anos {e}", font=fonte(17, ativa, serif=True),
               fill="#5a3d22", anchor="mm")
    d.rounded_rectangle([64, 132, 896, 548], 6, fill="#f7efda", outline="#b8a888")
    foto(d, 96, 162, 356, 250, CINZA, "retrato na varanda, 1942 (P&B)")
    foto(d, 508, 162, 356, 250, EPOCAS[epoca], f"paleta de {epoca} · confiança 74%")
    d.text((96, 478), "Por que estas cores? céu sóbrio de filme de guerra · vestido utilitário",
           font=fonte(17, serif=True), fill="#4a3826")
    d.text((96, 506), "do racionamento (52% — roupa é o palpite mais fraco) · pele sem cosmético.",
           font=fonte(17, serif=True), fill="#4a3826")
    return img


def main():
    os.makedirs(os.path.join(RAIZ, "assets"), exist_ok=True)
    quadro("1940").save(os.path.join(RAIZ, "assets", "print.png"))
    quadros = [quadro(e).resize((720, 450)) for e in
               ["1940", "1940", "1900", "1900", "1920", "1920", "1960", "1960", "1940", "1940"]]
    quadros[0].save(os.path.join(RAIZ, "assets", "demo.gif"), save_all=True,
                    append_images=quadros[1:], duration=520, loop=0)
    print("print.png e demo.gif gerados")


if __name__ == "__main__":
    main()
