# Addresses: the last thing done to the built site (deploy.yml runs it on _site, after the pages have been checked).
#
#   Moved pages. An address that was public once stays in use: search engines and assistants keep old copies for months,
#   and people keep links. Each line of moved.tsv (old address, tab, where its content is now) becomes a small page that
#   names the new one and goes there at once. Give a page another address, or take one away: add a line there.
#   The list of pages, under a second name. Google never read /sitemap.xml of this site ("Couldn't fetch" from 2026-09-29
#   to 2026-12-27), as on many sites of GitHub Pages. Some got theirs read once the same file had another name or was a
#   plain list (https://github.com/orgs/community/discussions/199426); as far as they say, all of those had a domain of
#   their own, so on github.io this is a try. robots.txt names pages.xml, the same file, and pages.txt is the plain list.
#   sitemap.xml stays: Bing reads it, and so do our own tools. New pages reach Google by asking for each of them.
#
#   python tools/addresses.py _site
import re
import sys
from html import escape
from pathlib import Path

HOST = "https://battam1111.github.io"
PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Yanjun Chen 陈彦筠</title>
<link rel="canonical" href="{to}">
<meta http-equiv="refresh" content="0; url={to}">
</head>
<body>
<p>This page has moved to <a href="{to}">{to}</a>.</p>
<p>Yanjun Chen (陈彦筠), PhD candidate at The Hong Kong Polytechnic University, works on reinforcement learning environments for long-horizon agents: <a href="{host}/">homepage</a>, <a href="{host}/publications/">publications</a>, <a href="{host}/assets/pdf/cv.pdf">CV</a>.</p>
</body>
</html>
"""


def main():
    site = Path(sys.argv[1])
    rows = [line.split("\t") for line in (Path(__file__).parent / "moved.tsv").read_text(encoding="utf-8").splitlines()
            if line.strip() and not line.startswith("#")]
    for old, new in rows:
        target = site / (new.strip("/") + "/index.html" if new.endswith("/") and new != "/" else new.strip("/") or "index.html")
        place = site / (old.strip("/") + "/index.html" if old.endswith("/") else old.strip("/"))
        if not target.exists():
            sys.exit(f"moved.tsv sends {old} to {new}, and there is no such page")
        if place.exists():
            sys.exit(f"moved.tsv gives {old} away, but the site still has a page there")
        place.parent.mkdir(parents=True, exist_ok=True)
        place.write_text(PAGE.format(to=escape(HOST + new), host=HOST), encoding="utf-8", newline="\n")
    listed = (site / "sitemap.xml").read_text(encoding="utf-8")
    (site / "pages.xml").write_text(listed, encoding="utf-8", newline="\n")
    urls = re.findall(r"<loc>([^<]+)</loc>", listed)
    (site / "pages.txt").write_text("\n".join(urls) + "\n", encoding="utf-8", newline="\n")
    print(f"{len(rows)} old addresses lead to where their content is now; {len(urls)} pages listed in pages.xml and pages.txt")


if __name__ == "__main__":
    main()
