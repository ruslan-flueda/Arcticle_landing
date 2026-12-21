"""Export the local site for offline review. Never rewrites the site itself."""
from base64 import b64encode
from pathlib import Path
import json
import re

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
MIME = {".ttf": "font/ttf", ".png": "image/png", ".jpg": "image/jpeg", ".mp4": "video/mp4", ".gif": "image/gif"}


def inline_styles(match):
    path = ROOT / match[1]

    def asset_url(url):
        file = (path.parent / url[1]).resolve().relative_to(ROOT)
        return f'url("{file.as_posix()}")'

    css = re.sub(r"""url\(['"]([^'"]+)['"]\)""", asset_url, path.read_text())
    return f"<style>{css}</style>"


def bundle(path):
    html = path.read_text()
    html = re.sub(r'<link\s+rel="preload"[^>]*>', "", html)
    html = re.sub(r'<link\s+rel="stylesheet"\s+href="([^"]+)"\s*/?>', inline_styles, html)
    # Inline scripts lose defer, so run them in document order after the markup.
    scripts = []

    def collect(match):
        source = (ROOT / match[1]).read_text()
        scripts.append(f"<script>{source}</script>")
        return ""

    html = re.sub(r'<script\s+defer\s+src="([^"]+)"></script>', collect, html)
    return html.replace("</body>", "\n".join(scripts) + "</body>")


def export():
    pages = {path.name: bundle(path) for path in ROOT.glob("*.html")}
    files = set(re.findall(r'"(assets/[^"]+)"', "\n".join(pages.values())))
    assets = {}
    for file in sorted(files):
        path = ROOT / file
        data = b64encode(path.read_bytes()).decode("ascii")
        assets[file] = f"data:{MIME[path.suffix]};base64,{data}"

    payload = json.dumps({"pages": pages, "assets": assets}, ensure_ascii=False)
    template = (HERE / "shell.html").read_text()
    shell = template.replace("/*SCRIPT*/", (HERE / "review.js").read_text())
    output = HERE / "Arcticle-review.html"
    output.write_text(shell.replace("/*DATA*/", payload.replace("<", r"\u003c")))
    print(output)


if __name__ == "__main__":
    export()
