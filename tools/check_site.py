"""Stops a build whose pages carry one of two faults that have been live before: a link with nothing in it, and
an opening quotation mark turned the wrong way.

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
2026-12-10. The fix in the source is to type the curly marks themselves. What counts: a closing double quote
that directly follows a CJK character or CJK punctuation and is directly followed by a Latin letter.

Usage: python tools/check_site.py <built site dir>     (one line per finding; exit 1 if there is any)
"""
import pathlib
import re
import sys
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
NOT_TEXT = re.compile(r"<script.*?</script>|<style.*?</style>", re.S)
WRONG_WAY_QUOTE = re.compile(r"[　-〿＀-￯一-鿿぀-ヿ]”[A-Za-z]")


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

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "a" and "href" in a and empty_link(a["href"] or ""):
            self.found.append(f'<a href="{a["href"] or ""}">')
        name = a.get("name") or a.get("property")
        if tag == "meta" and name in HANDLE_METAS and (a.get("content") or "").strip() in ("", "@"):
            self.found.append(f'<meta {name} content="{a.get("content") or ""}">')


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__.strip().splitlines()[-1], file=sys.stderr)
        return 2
    root = pathlib.Path(sys.argv[1])
    pages = sorted(root.rglob("*.html"))
    if not pages:
        print(f"no pages under {root}", file=sys.stderr)
        return 2
    links = quotes = 0
    for page in pages:
        html = page.read_text(encoding="utf-8", errors="replace")
        name = page.relative_to(root).as_posix()
        finder = Finder()
        finder.feed(html)
        for found in finder.found:
            print(f"{name}: empty link {found}")
        links += len(finder.found)
        text = NOT_TEXT.sub(" ", html)
        for m in WRONG_WAY_QUOTE.finditer(text):
            print(f"{name}: wrong-way quote in {text[max(0, m.start() - 10):m.end() + 20]!r}")
            quotes += 1
    print(f"{len(pages)} pages, {links} empty links, {quotes} wrong-way quotes")
    return 1 if links or quotes else 0


if __name__ == "__main__":
    sys.exit(main())
