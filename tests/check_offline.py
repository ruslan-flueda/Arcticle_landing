"""Validate the optional self-contained review export."""
from base64 import b64decode
from pathlib import Path
import json
import re

root = Path(__file__).resolve().parents[1]
html = (root / "review/Arcticle-review.html").read_text()
payload = json.loads(html.split('id="data">', 1)[1].split("</script>", 1)[0])
assert set(payload["pages"]) == {"index.html", "about.html", "faq.html"}
assets = payload["assets"]
files = {p.relative_to(root).as_posix() for p in (root / "assets").rglob("*")
         if p.is_file() and not p.name.startswith(".")}
assert files == set(assets)
for name, data in assets.items():
    assert b64decode(data.split(",", 1)[1], validate=True) == (root / name).read_bytes()

for name, page in payload["pages"].items():
    assert 'rel="stylesheet"' not in page and 'rel="preload"' not in page
    assert "<script defer" not in page and page.count("<style>") == 5
    scripts = re.findall(r'<script defer src="([^"]+)"', (root / name).read_text())
    assert scripts and all((root / script).read_text() in page for script in scripts)
    assert page.index("section.innerHTML") < page.index("function collide(")
print(f"OK: three offline views and {len(files)} embedded files")
