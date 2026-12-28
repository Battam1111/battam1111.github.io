# Addresses: the last thing done to the built site (deploy.yml runs it on _site, after the pages have been checked).
#
#   Moved pages. An address that was public once stays in use: search engines and assistants keep old copies for months,
#   and people keep links. Each line of moved.tsv (old address, tab, where its content is now) becomes a small page that
#   names the new one and goes there at once. Give a page another address, or take one away: add a line there.
#   Short addresses. battam1111.github.io/smart opens the essay in the reader's own language, for where a link cannot be
#   clicked and has to be typed. Each line of short.tsv becomes a small page that carries the title and the share card of
#   the page it opens, and tells it which short address the reader came by (assets/js/site.js counts that). It may also
#   lead to a file, or away from this site; a film without an essay has one by itself, under its own name. A shortening
#   service would do the same from an address that is not ours, and every link given out would end with it.
#   The list of pages, under a second name. Google never read /sitemap.xml of this site ("Couldn't fetch" from 2026-09-29
#   to 2026-12-27), as on many sites of GitHub Pages. Some got theirs read once the same file had another name or was a
#   plain list (https://github.com/orgs/community/discussions/199426); as far as they say, all of those had a domain of
#   their own, so on github.io this is a try. robots.txt names pages.xml, the same file, and pages.txt is the plain list.
#   sitemap.xml stays: Bing reads it, and so do our own tools. New pages reach Google by asking for each of them.
#
#   python tools/addresses.py _site
import json
import re
import sys
from html import escape
from pathlib import Path

HERE = Path(__file__).parent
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
# No referrer: a page that is opened from here is opened for the first time (assets/js/line.js asks).
SHORT = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="referrer" content="no-referrer">
{card}
<link rel="canonical" href="{page}">
<script>
(function () {{
{go}
}})();
</script>
<noscript><meta http-equiv="refresh" content="0; url={to}"></noscript>
</head>
<body><p><a href="{to}">{to}</a></p></body>
</html>
"""
OURS = """  var to = {pages}, q = location.search;
  if (!/[?&]ref=/.test(q)) q += (q ? "&" : "?") + "ref={name}";
  location.replace((to[(navigator.language || "").slice(0, 2).toLowerCase()] || to.en) + q + (location.hash || "{part}"));"""
# Nobody counts there, so it is counted on the way, by the rules of count.js: not at home, not for a robot, not for who opted out.
AWAY = """  try {{
    if (location.origin === "{host}" && !navigator.webdriver && localStorage.getItem("skipgc") !== "t")
      navigator.sendBeacon("https://battam1111.goatcounter.com/count?p=from-{name}&t=from-{name}&e=true");
  }} catch (e) {{}}
  location.replace("{to}");"""


def rows(name):
    return [line.split("\t") for line in (HERE / name).read_text(encoding="utf-8").splitlines()
            if line.strip() and not line.startswith("#")]


def built(site, address):
    return site / (address.strip("/") + "/index.html" if address.endswith("/") and address != "/" else address.strip("/") or "index.html")


def spot(site, table, address, to):
    """The file for a new address, once it is sure that there is a page to lead to and that the address is free."""
    if to.startswith("/") and not built(site, to).exists():
        sys.exit(f"{table} sends {address} to {to}, and there is no such page")
    place = built(site, address)
    if place.exists():
        sys.exit(f"{table} gives {address} away, but the site still has a page there")
    place.parent.mkdir(parents=True, exist_ok=True)
    return place


def short(site, name, to):
    """The page behind a short address."""
    page, hash_, part = to.partition("#")
    if not (page.startswith("/") and page.endswith("/")):  # a file of ours, or somebody else's page
        full = escape(to if "://" in to else HOST + to)
        return SHORT.format(card="<title>Yanjun Chen 陈彦筠</title>", page=full, to=full, go=AWAY.format(host=HOST, name=name, to=to))
    pages = {"en": page} | {tongue: f"/{tongue}{page}" for tongue in ("zh", "ja") if built(site, f"/{tongue}{page}").exists()}
    head = built(site, page).read_text(encoding="utf-8").partition("</head>")[0]
    tags = re.findall(r'<title>[^<]+</title>|<meta (?:name="description"|name="twitter:|property="og:)[^>]*>', head)
    if sum("og:" in t for t in tags) < 5:
        sys.exit(f"short.tsv: no share card found on {page} for /{name}")
    return SHORT.format(card="\n".join(tags), page=escape(HOST + page), to=escape(HOST + to),
                        go=OURS.format(pages=json.dumps(pages), name=name, part=hash_ + part))


def main():
    site = Path(sys.argv[1])
    moved, brief = rows("moved.tsv"), rows("short.tsv")
    for film in re.split(r"^- slug: ", (HERE.parent / "_data" / "films.yml").read_text(encoding="utf-8"), flags=re.M)[1:]:
        slug, away = film.split()[0], re.search(r"^  href: (\S+)", film, re.M)
        if away:
            brief.append([slug, away[1]])
        elif not any(f"/{slug}/" in to for _, to in brief):
            sys.exit(f"short.tsv has no short address for the essay of {slug}")
    for old, new in moved:
        spot(site, "moved.tsv", old, new).write_text(PAGE.format(to=escape(HOST + new), host=HOST), encoding="utf-8", newline="\n")
    for name, to in brief:
        spot(site, "short.tsv", f"/{name}/", to.partition("#")[0]).write_text(short(site, name, to), encoding="utf-8", newline="\n")
    listed = (site / "sitemap.xml").read_text(encoding="utf-8")
    (site / "pages.xml").write_text(listed, encoding="utf-8", newline="\n")
    urls = re.findall(r"<loc>([^<]+)</loc>", listed)
    (site / "pages.txt").write_text("\n".join(urls) + "\n", encoding="utf-8", newline="\n")
    print(f"{len(moved)} old addresses lead to where their content is now, {len(brief)} short ones to their pages; "
          f"{len(urls)} pages listed in pages.xml and pages.txt")


if __name__ == "__main__":
    main()
