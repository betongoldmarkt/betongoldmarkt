"""Insert verified Sofia listings from the editorial CSV into the built site."""
import csv
from html import escape
from pathlib import Path
import re
import sys

BEGIN = "<!-- SOFIA-OBJEKTE:BEGIN -->"
END = "<!-- SOFIA-OBJEKTE:END -->"


def render(site, catalogue):
    offers = {}
    seen = set()
    with catalogue.open(encoding="utf-8-sig", newline="") as stream:
        rows = csv.DictReader(stream)
        if rows.fieldnames != ["district_slug", "object_url", "display_name"]:
            raise ValueError(f"{catalogue}: unexpected CSV header")
        for row in rows:
            slug, url, title = (str(row[key] or "").strip() for key in rows.fieldnames)
            location = f"{catalogue.name}:{rows.line_num}"
            if None in row or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
                raise ValueError(f"{location}: invalid district or extra columns")
            district = site / "immobilien-sofia" / slug / "index.html"
            if not district.is_file():
                raise ValueError(f"{location}: unknown district {slug}")
            if not re.fullmatch(r"/(?:angebote|projekte)/(?:[a-z0-9-]+/)+", url):
                raise ValueError(f"{location}: expected a local property or project URL")
            if not (site / url.strip("/") / "index.html").is_file() or not title:
                raise ValueError(f"{location}: missing target page or display name")
            if url in seen:
                raise ValueError(f"{location}: duplicate property URL {url}")
            seen.add(url)
            offers.setdefault(district, []).append((url, title))

    for district, entries in offers.items():
        page = district.read_text(encoding="utf-8")
        if page.count(BEGIN) != 1 or page.count(END) != 1 or page.index(BEGIN) >= page.index(END):
            raise ValueError(f"{district}: missing or misplaced listing markers")
        items = [f'<li><a style="text-decoration:underline" href="{url}">{escape(title)}</a></li>'
                 for url, title in entries]
        before = page.split(BEGIN, 1)[0]
        after = page.split(END, 1)[1]
        district.write_text(before + BEGIN + "\n<ul>\n" + "\n".join(items)
                            + "\n</ul>\n" + END + after, encoding="utf-8")


if __name__ == "__main__":
    render(Path(sys.argv[1]), Path(__file__).with_name("sofia-angebote.csv"))
