#!/usr/bin/env python3
"""Builds the static pages from src/ into the repository root.

Run: python3 tools/build.py
Templates use {{icon:name}}, {{figure:name}}, {{header}}, {{footer}}, {{wa}} placeholders.
"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"

WA_NUMBER = "918824814318"
WA = "https://wa.me/" + WA_NUMBER

# Pixel icons from the Savaro Marketing design system (24 x 24, ink).
ICONS = {
    "arrow": "M2 10L16 10L16 8L14 8L14 6L12 6L12 4L16 4L16 6L18 6L18 8L20 8L20 10L22 10L22 14L20 14L20 16L18 16L18 18L16 18L16 20L12 20L12 18L14 18L14 16L16 16L16 14L2 14Z",
    "megaphone": "M2 8L10 8L10 10L4 10L4 14L10 14L10 16L14 16L14 18L10 18L10 22L4 22L4 16L2 16ZM6 16L6 20L8 20L8 16ZM10 6L14 6L14 8L10 8ZM14 4L18 4L18 2L20 2L20 22L18 22L18 20L14 20L14 18L18 18L18 6L14 6ZM22 8L24 8L24 16L22 16Z",
    "store": "M2 4L4 4L4 8L8 8L8 4L4 4L4 2L20 2L20 4L16 4L16 8L20 8L20 4L22 4L22 10L20 10L20 22L4 22L4 10L2 10ZM6 10L6 20L8 20L8 12L14 12L14 20L18 20L18 10ZM10 4L10 8L14 8L14 4ZM10 14L10 20L12 20L12 14Z",
    "pencil": "M2 16L4 16L4 20L8 20L8 22L2 22ZM4 14L6 14L6 16L4 16ZM6 12L8 12L8 14L6 14ZM6 16L8 16L8 18L6 18ZM8 10L10 10L10 12L8 12ZM8 18L10 18L10 20L8 20ZM10 8L12 8L12 10L10 10ZM10 16L12 16L12 18L10 18ZM12 6L14 6L14 8L12 8ZM12 14L14 14L14 16L12 16ZM14 4L16 4L16 6L14 6ZM14 12L16 12L16 14L14 14ZM16 2L20 2L20 4L16 4ZM16 6L18 6L18 8L16 8ZM16 10L18 10L18 12L16 12ZM18 8L22 8L22 10L18 10ZM20 4L22 4L22 6L20 6ZM22 6L24 6L24 8L22 8Z",
    "document": "M4 2L16 2L16 4L18 4L18 6L16 6L16 8L18 8L18 6L20 6L20 22L4 22ZM6 4L6 20L18 20L18 10L14 10L14 4ZM8 12L16 12L16 14L8 14ZM8 16L16 16L16 18L8 18Z",
    "utensils": "M2 2L4 2L4 8L6 8L6 2L8 2L8 8L10 8L10 2L12 2L12 10L8 10L8 22L6 22L6 10L2 10ZM14 4L16 4L16 2L20 2L20 22L16 22L16 12L14 12Z",
    "target": "M2 6L4 6L4 18L2 18ZM4 4L6 4L6 6L4 6ZM4 18L6 18L6 20L4 20ZM6 2L18 2L18 4L6 4ZM6 8L8 8L8 16L6 16ZM6 20L18 20L18 22L6 22ZM8 6L16 6L16 8L8 8ZM8 16L16 16L16 18L8 18ZM10 10L14 10L14 14L10 14ZM16 8L18 8L18 16L16 16ZM18 4L20 4L20 6L18 6ZM18 18L20 18L20 20L18 20ZM20 6L22 6L22 18L20 18Z",
    "chat": "M2 2L22 2L22 16L10 16L10 18L8 18L8 20L6 20L6 22L4 22L4 16L2 16ZM4 4L4 14L20 14L20 4ZM6 8L10 8L10 10L6 10ZM12 8L16 8L16 10L12 10Z",
    "phone": "M6 2L18 2L18 22L6 22ZM8 4L8 16L16 16L16 4ZM8 18L8 20L10 20L10 18ZM14 18L14 20L16 20L16 18Z",
    "mail": "M2 4L22 4L22 20L2 20ZM4 8L4 18L20 18L20 8L18 8L18 6L6 6L6 8ZM6 8L8 8L8 10L6 10ZM8 10L10 10L10 12L8 12ZM10 12L14 12L14 14L10 14ZM14 10L16 10L16 12L14 12ZM16 8L18 8L18 10L16 10Z",
    "calendar": "M2 4L6 4L6 2L8 2L8 4L16 4L16 2L18 2L18 4L22 4L22 22L2 22ZM4 6L4 8L6 8L6 6ZM4 10L4 20L20 20L20 10ZM6 12L10 12L10 14L6 14ZM6 16L10 16L10 18L6 18ZM8 6L8 8L16 8L16 6ZM12 12L16 12L16 14L12 14ZM18 6L18 8L20 8L20 6Z",
    "pin": "M4 6L6 6L6 14L4 14ZM6 4L8 4L8 6L6 6ZM6 14L8 14L8 16L6 16ZM8 2L16 2L16 4L8 4ZM8 16L10 16L10 18L8 18ZM10 8L14 8L14 12L10 12ZM10 18L14 18L14 22L10 22ZM14 16L16 16L16 18L14 18ZM16 4L18 4L18 6L16 6ZM16 14L18 14L18 16L16 16ZM18 6L20 6L20 14L18 14Z",
    "menu": "M2 4L22 4L22 8L2 8ZM2 10L22 10L22 14L2 14ZM2 16L22 16L22 20L2 20Z",
}

def icon(name, cls="icon"):
    extra = ' class="arrow"' if name == "arrow" else f' class="{cls}"'
    return f'<svg viewBox="0 0 24 24"{extra} aria-hidden="true"><path d="{ICONS[name]}"/></svg>'

# Figures: map fixed colours to theme classes so they follow paper/arcade.
FIG_MAP = {
    "camel": {"#1E40AF": "p-b", "#5B7BFA": "p-a"},
    "peacock": {"#1E40AF": "p-b", "#5B7BFA": "p-a"},
    "elephant": {"#5B7BFA": "p-b", "#A9BAFF": "p-a"},
}
FIG_ALT = {
    "camel": "A camel built from thirteen block pieces.",
    "peacock": "A peacock built from thirteen block pieces.",
    "elephant": "An elephant built from twenty-four block pieces, every piece in place.",
}

def figure(name, attrs=""):
    svg = (ROOT / "assets/img/figures" / f"{name}.svg").read_text().strip()
    for colour, cls in FIG_MAP[name].items():
        svg = svg.replace(f'fill="{colour}"', f'class="{cls}"')
    svg = svg.replace('fill="#E8A33D"', 'class="p-m"')
    svg = svg.replace('<svg xmlns="http://www.w3.org/2000/svg"',
                      f'<svg xmlns="http://www.w3.org/2000/svg" class="fig" role="img" aria-label="{FIG_ALT[name]}" {attrs}'.rstrip(), 1)
    return svg

def render(text):
    partials = {p.stem: p.read_text() for p in (SRC / "partials").glob("*.html")}
    for _ in range(2):
        text = re.sub(r"\{\{(header|footer|chrome)\}\}", lambda m: partials[m.group(1)], text)
    text = re.sub(r"\{\{icon:([a-z]+)\}\}", lambda m: icon(m.group(1)), text)
    text = re.sub(r"\{\{figure:([a-z]+)(?:\s+([^}]*))?\}\}", lambda m: figure(m.group(1), m.group(2) or ""), text)
    text = text.replace("{{wa}}", WA)
    return text

for page in SRC.glob("*.html"):
    out = ROOT / page.name
    out.write_text(render(page.read_text()))
    print("built", out.relative_to(ROOT))
