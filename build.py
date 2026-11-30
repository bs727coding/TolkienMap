"""
Build ONE self-contained HTML file from this project, for submitting or sharing.

    python build.py

Writes:  dist/Small Beginnings, Great Endings.html

Everything goes inside that one file: styles, scripts, the content in data.js,
every image in maps/, and the fonts. It opens with a double-click and works
offline. Re-run this after any change to data.js (or anything else).

The first run downloads the two fonts (Cormorant Garamond, IM Fell English;
both under the SIL Open Font License) into fonts/. After that, building needs
no internet.
"""
import base64
import json
import mimetypes
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FONT_DIR = ROOT / "fonts"
FONT_CSS = FONT_DIR / "fonts.css"
OUT = ROOT / "dist" / "Small Beginnings, Great Endings.html"

GOOGLE_CSS = ("https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@"
              "0,400;0,500;0,600;0,700;1,400;1,600&family=IM+Fell+English:ital@0;1&display=swap")
# A modern browser user agent makes Google serve compact .woff2 files.
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"
KEEP_SUBSETS = {"latin", "latin-ext"}   # English plus accents (é, û, ä, …)


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def download_fonts():
    """Save the needed font files to fonts/ with a local fonts.css."""
    print("Downloading fonts (first build only)...")
    FONT_DIR.mkdir(exist_ok=True)
    css = fetch(GOOGLE_CSS).decode("utf-8")
    # Google lists one @font-face per weight, but Cormorant is a variable font:
    # every weight points at the same file. Merge those into one rule with a
    # weight range so each file is stored (and embedded) only once.
    faces = {}
    for subset, block in re.findall(r"/\* ([\w-]+) \*/\s*(@font-face\s*\{.*?\})", css, re.S):
        if subset not in KEEP_SUBSETS:
            continue
        url = re.search(r"url\((https://[^)]+\.woff2)\)", block).group(1)
        weight = int(re.search(r"font-weight:\s*(\d+)", block).group(1))
        if url in faces:
            faces[url]["weights"].append(weight)
        else:
            faces[url] = dict(block=block, subset=subset, weights=[weight],
                              family=re.search(r"font-family:\s*'([^']+)'", block).group(1),
                              style=re.search(r"font-style:\s*(\w+)", block).group(1))
    out = []
    for url, f in faces.items():
        name = f"{f['family'].replace(' ', '')}{'-Italic' if f['style'] == 'italic' else ''}-{f['subset']}.woff2"
        path = FONT_DIR / name
        if not path.exists():
            path.write_bytes(fetch(url))
        lo, hi = min(f["weights"]), max(f["weights"])
        block = re.sub(r"font-weight:\s*\d+", f"font-weight: {lo}" + (f" {hi}" if hi != lo else ""), f["block"])
        out.append(block.replace(url, name))
    FONT_CSS.write_text("/* Fonts from Google Fonts, SIL Open Font License. Used by build.py. */\n"
                        + "\n".join(out) + "\n", encoding="utf-8")


def data_uri(path):
    mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    if path.suffix.lower() == ".svg":
        mime = "image/svg+xml"
    elif path.suffix.lower() == ".woff2":
        mime = "font/woff2"
    return f"data:{mime};base64,{base64.b64encode(path.read_bytes()).decode('ascii')}"


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def safe_script(js):
    # A literal "</script" inside inlined code would end the <script> tag early.
    return js.replace("</script", "<\\/script")


def main():
    if not FONT_CSS.exists():
        try:
            download_fonts()
        except Exception as e:  # offline: still build, with fallback serif fonts
            print(f"  Could not download fonts ({e}); building with fallback fonts.")

    fonts_css = ""
    if FONT_CSS.exists():
        fonts_css = re.sub(r"url\(([^)]+\.woff2)\)",
                           lambda m: f"url({data_uri(FONT_DIR / m.group(1))})",
                           FONT_CSS.read_text(encoding="utf-8"))

    html = read("index.html")

    # Fonts: drop the Google Fonts links; embed the font files instead.
    html = re.sub(r'\s*<!-- Fonts:.*?-->', "", html, flags=re.S)
    html = re.sub(r'\s*<link rel="preconnect"[^>]*>', "", html)
    html = re.sub(r'\s*<link rel="stylesheet" href="https://fonts\.googleapis\.com[^>]*>', "", html)

    css = fonts_css + "\n" + read("styles.css")
    html = html.replace('<link rel="stylesheet" href="styles.css">',
                        ("<style>\n" + css + "\n</style>"))

    # Every image in maps/ is embedded, so custom backgrounds work too.
    assets = {f"maps/{p.name}": data_uri(p) for p in sorted((ROOT / "maps").iterdir())
              if p.is_file() and p.suffix.lower() in {".svg", ".png", ".jpg", ".jpeg", ".webp", ".gif"}}
    swap = ("\n;(function(){var A=" + json.dumps(assets) + ";"
            "var D=window.STORY_DATA;if(!D||!D.maps)return;"
            "D.maps.forEach(function(m){var b=m.background;"
            "if(b&&b.src){var k=b.src.replace(/^\\.\\//,'');if(A[k])b.src=A[k];}});})();\n")

    html = html.replace('<script src="data.js"></script>',
                        ("<script>\n" + safe_script(read("data.js") + swap) + "\n</script>"))
    html = html.replace('<script src="app.js"></script>',
                        ("<script>\n" + safe_script(read("app.js")) + "\n</script>"))

    leftovers = re.findall(r'(?:src|href)="(?!https?:|data:|#)[^"]+"', html)
    if leftovers:
        print("Warning: these files were not embedded:", ", ".join(sorted(set(leftovers))))

    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(html, encoding="utf-8", newline="\n")
    print(f"Built: {OUT}  ({OUT.stat().st_size / 1024:.0f} KB)")



if __name__ == "__main__":
    sys.exit(main())
