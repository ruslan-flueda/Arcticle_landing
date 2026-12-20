"""Offline checks for finished HTML, linked files and the two CSS layouts."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import re

ROOT = Path(__file__).resolve().parents[1]


access_script = (ROOT / "scripts/early-access.js").read_text()
access = re.search(r"/\* HTML \*/\s*`(.*?)`", access_script, re.S).group(1)


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.ids = set()
        self.references = []
        self.labels = []
        self.headings = 0
        self.stack = []
        html = path.read_text(encoding="utf-8")
        assert "data-initial" not in html
        assert html.count("data-access") == 1
        self.feed(re.sub(r"<noscript.*?</noscript\s*>", access, html, flags=re.S))
        self.close()
        assert not self.stack, self.stack
        assert self.headings == 1
        assert set(self.labels) <= self.ids

    def handle_starttag(self, tag, attrs):
        if tag not in ("meta", "link", "img", "input", "source", "br"):
            self.stack.append(tag)
        attrs = dict(attrs)
        if "id" in attrs:
            assert attrs["id"] not in self.ids
            self.ids.add(attrs["id"])
        for attr in ("aria-labelledby", "aria-describedby"):
            self.labels.extend(attrs.get(attr, "").split())
        for attr in ("src", "srcset", "href", "poster"):
            if attr in attrs:
                self.references.append(attrs[attr])
        if tag == "h1":
            self.headings += 1
        if tag == "img":
            assert "alt" in attrs
        if tag == "form":
            assert "action" not in attrs
        if tag == "input":
            assert "name" not in attrs and "aria-label" in attrs

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)

    def handle_endtag(self, tag):
        assert self.stack.pop() == tag, (self.path, tag, self.getpos())


pages = {path.name: Page(path) for path in ROOT.glob("*.html")}
assert set(pages) == {"about.html", "index.html", "faq.html"}
# Navigation and team names stay readable even without JS.
teams = set()
for page in pages.values():
    markup = page.path.read_text()
    teams.update(" ".join(team.split()) for team in re.findall(
        r'<ul class="team">(.*?)</ul>', markup, re.S
    ))
assert len(teams) == 1, "Team listings differ"

used = set()
for page in pages.values():
    for ref in page.references:
        url = urlsplit(ref)
        assert not url.scheme and not url.netloc and not url.path.startswith("/")
        target = url.path or page.path.name
        assert (ROOT / target).stat().st_size, ref
        used.add((ROOT / target).resolve())
        if url.fragment:
            assert url.fragment in pages[target].ids, ref

for path in (ROOT / "styles").rglob("*.css"):
    css = path.read_text(encoding="utf-8")
    assert css.count("{") == css.count("}")
    for url in re.findall(r"""url\(['"]([^'"]+)['"]\)""", css):
        file = (path.parent / url).resolve()
        assert file.stat().st_size
        used.add(file)

for folder, pattern in [("styles", "*.css"), ("scripts", "*.js")]:
    for file in (ROOT / folder).rglob(pattern):
        assert file.resolve() in used, file
assets = {p.resolve() for p in (ROOT / "assets").rglob("*") if p.is_file() and not p.name.startswith(".")}
assert not assets - used, assets - used
print(f"OK: {len(pages)} pages, {len(assets)} assets, internal links and accessibility references")
