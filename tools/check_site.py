"""Stops a build whose pages carry one of seven faults: a link with nothing in it, an opening quotation mark turned the
wrong way (both have been live before), a share card that is not there, a film whose length is not the one shown, a
title that a phone would break in the wrong place, what makes a page slow, and a page that does not tell search engines
whose it is.

1. Empty links. A template reads a handle or an address from _config.yml or _data. When the key is not there the link still
renders, as "mailto:", "https://github.com/", "https://x.com/" or "https://scholar.google.com/citations?user=".
Four such links were live on the home page from 2026-11-25 to 2026-12-07, and neither the preview nor the deploy
noticed. deploy.yml runs this on the built site before anything is uploaded or published, so a build like that
fails and the live site stays as it was.

What counts as empty:
  - an <a> whose href is the empty string or only a scheme ("mailto:", "tel:");
  - an <a> whose href ends with "=" (a query parameter with no value);
  - an <a> whose href is only the front of a profile address, with no handle after it (PROFILE_FRONTS);
  - a twitter:site or twitter:creator meta tag whose content is empty or just "@".

2. Wrong-way quotes. kramdown turns a straight double quote into a curly one by looking at what stands before
it, and after Chinese or Japanese text it picks the closing mark. A note that writes `，"When ...` therefore
shows `，”When ...`. The Chinese and Japanese versions of one note were live like that from 2026-11-04 to
2026-12-10, and two older essays until 2026-12-28 (Chinese inside the marks, which the first version of this check did not
look at). The fix in the source is to type the curly marks themselves. What counts: a closing double quote with no
opening one before it in the same paragraph.

3. Share cards. A page names its card (og:image) by its own name, assets/og/<name>.<language>.jpg, so a new essay needs
its card with it: without one, a link to the essay is shared with no picture and nothing here would say so.

4. Lengths of films. A link to a film says how long it is (0:57), from _data/films.yml. A film that was replaced by a
longer or shorter one shows here. The preview build has empty stand-ins for the films; those are passed over.

5. Titles. The title at the head of an essay has its places to break from _data/title_breaks.yml: every Japanese one, and a
Chinese one with more than eight characters in a row (nine fill a column of a phone, and the last one stood alone on its
line until 2026-12-28). A new essay without the line it needs, or a title that was changed in one of the two places
only, shows here.

6. What makes pages slow. Each of these was live until 2026-12-27, added a little at a time: a script from somebody else's
server (the counter's does not answer in mainland China, and the drawings waited for it; two charts took 835 KB of
libraries); an animation without an end in a stylesheet (it wakes the page at every frame for as long as it is open); a
stylesheet that holds up the first screen (tools/finish.py writes it into the page); a film without its small covers
(tools/finish.py makes them of its cover); a home page that needs more than HOME_KB for its first screens.

7. Whose page it is. Search engines and assistants read it from the application/ld+json block of _includes/metadata.liquid;
nobody sees it on the page, so a broken one would stay. What counts: no block, one that is not JSON, one of the wrong
kind for its page (KINDS), or a value with nothing in it (a key of _config.yml that went away).

Usage: python tools/check_site.py <built site dir>     (one line per finding; exit 1 if there is any)
"""
import gzip
import json
import pathlib
import re
import struct
import sys
from html import unescape
from html.parser import HTMLParser

PROFILE_FRONTS = (
    "https://github.com",
    "https://x.com",
    "https://twitter.com",
    "https://huggingface.co",
    "https://www.linkedin.com/in",
    "https://scholar.google.com/citations",
    "https://orcid.org",
    "https://www.researchgate.net/profile",
    "https://www.zhihu.com/people",
    "https://space.bilibili.com",
    "https://www.xiaohongshu.com/user/profile",
)
HANDLE_METAS = ("twitter:site", "twitter:creator")
NOT_TEXT = re.compile(r"<script.*?</script>|<style.*?</style>|<pre.*?</pre>|<code.*?</code>", re.S)
PARAGRAPH = re.compile(r"</?(?:p|li|h[1-6]|td|th|div|figcaption|blockquote|dd|dt|section|ul|ol|table|tr)\b[^>]*>")


def empty_link(href: str) -> bool:
    h = href.strip()
    if h == "" or h.lower() in ("mailto:", "tel:"):
        return True
    if h.endswith("="):
        return True
    return h.rstrip("/?") in PROFILE_FRONTS


class Finder(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.found = []
        self.card = ""
        self.film = None
        self.lengths = []

    def handle_data(self, data):
        m = re.search(r"\b(\d+):(\d\d)$", data.strip())
        if self.film and m:
            self.lengths.append((self.film, int(m[1]) * 60 + int(m[2])))

    def handle_endtag(self, tag):
        if tag == "a":
            self.film = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "a" and "data-film" in a:
            self.film = a["href"]
        if tag == "meta" and a.get("property") == "og:image":
            self.card = a.get("content") or ""
        if tag == "a" and "href" in a and empty_link(a["href"] or ""):
            self.found.append(f'<a href="{a["href"] or ""}">')
        name = a.get("name") or a.get("property")
        if tag == "meta" and name in HANDLE_METAS and (a.get("content") or "").strip() in ("", "@"):
            self.found.append(f'<meta {name} content="{a.get("content") or ""}">')


def seconds(film: pathlib.Path):
    """The length of an mp4 from its movie header; None for a file that is not there or is an empty stand-in."""
    data = film.read_bytes() if film.is_file() else b""
    i = data.find(b"mvhd")
    if i < 0:
        return None
    if data[i + 4]:
        scale, length = struct.unpack(">IQ", data[i + 24 : i + 36])
    else:
        scale, length = struct.unpack(">II", data[i + 16 : i + 24])
    return length / scale


def unbroken_title(html: str, language: str) -> str:
    """What is wrong with the title at the head of a Chinese or Japanese essay; empty when it is right."""
    head = re.search(r'<h1 class="?post-title"?>(.*?)</h1>', html, re.S)
    title = re.search(r"<title>(.*?)</title>", html, re.S)
    if not head or not title:
        return "no title at the head of the essay"
    shown, plain = (unescape(re.sub(r"<[^>]+>", "", t)).replace("\u00a0", " ").strip() for t in (head[1], title[1]))
    if "<wbr" not in head[1]:
        # In a row: up to a space or the punctuation, that included. A Latin letter is half as wide.
        rows = re.findall(r"[^\s\u3001\u3002\uff01\uff0c\uff1a\uff1b\uff1f]+[\u3001\u3002\uff01\uff0c\uff1a\uff1b\uff1f]*", shown)
        longest = max(sum(1 if ord(c) > 0x2E80 else 0.5 for c in row) for row in rows)
        needs_it = language == "ja" or longest > 8
        return f"no places to break in {shown!r}: give it a line in _data/title_breaks.yml" if needs_it else ""
    return "" if plain.startswith(shown) else f"_data/title_breaks.yml says {shown!r}, the post says {plain!r}"


HOME_KB = 200
HOMES = ("index.html", "zh/index.html", "ja/index.html")
KINDS = ((r"(zh/|ja/)?index\.html", ["WebSite", "ProfilePage"]), (r"(zh/|ja/)?blog/\d{4}/[^/]+/index\.html", ["BlogPosting"]),
         (r".*", ["WebPage"]))


def empty_values(x, at: str = ""):
    if x in (None, "", [], {}):
        yield at
    elif isinstance(x, (dict, list)):
        for key, value in x.items() if isinstance(x, dict) else enumerate(x):
            yield from empty_values(value, f"{at}.{key}".lstrip("."))


def unnamed(name: str, html: str) -> str:
    """What is wrong with the block that says whose page this is (the seventh fault); empty when it is right."""
    block = re.search(r'<script type="?application/ld\+json"?>(.*?)</script>', html, re.S)
    if not block:
        return "nothing tells search engines whose page this is"
    try:
        says = json.loads(block[1])
    except ValueError as e:
        return f"what search engines read about this page is broken: {e}"
    kinds, due = [part["@type"] for part in says.get("@graph", [says])], next(k for p, k in KINDS if re.fullmatch(p, name))
    empty = ", ".join(empty_values(says))
    return f"search engines read {kinds} here, not {due}" if kinds != due else f"search engines read nothing for {empty}" if empty else ""


def slow(root: pathlib.Path, name: str, html: str):
    """What makes this page slow (the sixth fault)."""
    for src in re.findall(r'<script[^>]*\ssrc="?((?:https?:)?//[^"\s>]+)', html):
        yield f"a script from elsewhere: {src}"
    head = html.split("</head>")[0]
    for link in re.findall(r'<link[^>]*rel="?stylesheet[^>]*>', head):
        yield f"a stylesheet that holds up the first screen: {link}"
    for style in re.findall(r"<style[^>]*>(.*?)</style>", html, re.S):
        if re.search(r"animation[\w-]*:[^;}]*\binfinite\b", style):
            yield "an animation without an end in its styles"
    for cover in set(re.findall(r'"?(/assets/video/[^"\s>]+-(?:180|540)\.webp)', html)):
        if not (root / cover[1:]).is_file():
            yield f"no small cover {cover}: is the cover it is made of there, {re.sub(r'-[0-9]+[.]webp$', '.jpg', cover)}?"
    if name in HOMES:
        faces = re.findall(r"@font-face\{[^}]*?(/assets/fonts/[\w.-]+)", html)
        scripts = re.findall(r'<script[^>]*\ssrc="?(/assets/js/[^"?\s>]+)', html)
        kb = sum(len(gzip.compress(data)) for data in [html.encode(), *((root / f[1:]).read_bytes() for f in scripts + faces)]) / 1024
        if kb > HOME_KB:
            yield f"{kb:.0f} KB of page, type and scripts, more than {HOME_KB}"


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__.strip().splitlines()[-1], file=sys.stderr)
        return 2
    root = pathlib.Path(sys.argv[1])
    pages = sorted(root.rglob("*.html"))
    if not pages:
        print(f"no pages under {root}", file=sys.stderr)
        return 2
    links = quotes = cards = lengths = titles = slows = nameless = 0
    films = {}
    for page in pages:
        html = page.read_text(encoding="utf-8", errors="replace")
        if '<meta http-equiv="refresh"' in html:  # an old address that leads on (tools/addresses.py), made after this check
            continue
        name = page.relative_to(root).as_posix()
        finder = Finder()
        finder.feed(html)
        for found in finder.found:
            print(f"{name}: empty link {found}")
        links += len(finder.found)
        card = root / finder.card.split("/", 3)[-1]
        if finder.card and not card.is_file():
            print(f"{name}: no share card {finder.card}")
            cards += 1
        for src, shown in finder.lengths:
            if src not in films:
                films[src] = seconds(root / src.lstrip("/"))
            if films[src] is not None and round(films[src]) != shown:
                print(f"{name}: {src} is {films[src]:.1f} seconds long, the page says {shown}")
                lengths += 1
        for block in PARAGRAPH.split(NOT_TEXT.sub(" ", html)):
            text, unclosed = unescape(re.sub(r"<[^>]+>", "", block)), 0
            for m in re.finditer("[\u201c\u201d]", text):
                unclosed += 1 if m[0] == "\u201c" else -1
                if unclosed < 0:
                    print(f"{name}: wrong-way quote in {text[max(0, m.start() - 10):m.end() + 20]!r}")
                    quotes, unclosed = quotes + 1, 0
        essay = re.match(r"(zh|ja)/blog/\d{4}/[^/]+/", name)
        wrong = unbroken_title(html, essay[1]) if essay else ""
        if wrong:
            print(f"{name}: {wrong}")
            titles += 1
        for why in slow(root, name, html):
            print(f"{name}: {why}")
            slows += 1
        why = unnamed(name, html)
        if why:
            print(f"{name}: {why}")
            nameless += 1
    print(f"{len(pages)} pages, {links} empty links, {quotes} wrong-way quotes, {cards} missing share cards, {lengths} wrong film lengths, {titles} titles without their breaks, {slows} things that make a page slow, {nameless} that do not say whose they are")
    return 1 if links or quotes or cards or lengths or titles or slows or nameless else 0


if __name__ == "__main__":
    sys.exit(main())
