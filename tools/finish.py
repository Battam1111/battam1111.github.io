# What is done to the built site before it is published, so that a page opens quickly: deploy.yml runs it on _site, right
# after `jekyll build`, for the preview and for the public site alike.
#
#   Type. Every face is cut to what the pages use, so no page carries a letter it does not need: of the Latin faces,
#   ASCII and whatever else of the face occurs anywhere in the built pages and scripts, in the weights and sizes the
#   stylesheet asks for (Latin Extended only if a page has such a letter); of the Chinese and Japanese ones, the
#   characters of the headings, the navigation, the name and the badges, which are all that is set in a face of ours.
#   Those come in up to three files, told apart by unicode-range, and a page fetches only what it has: the name, the rest
#   of the home page, all other headings. A character that is missing falls through to the next face of
#   --font-display (Songti SC, Microsoft YaHei, ...), never to a blank box. A file has a hash of itself in its name.
#   Styles. The stylesheet is written into each page, so the first screen can be drawn from the first answer of the server,
#   which carries about 14 KB; so each page gets only the rules it can ever need, in two parts. In the head, the rules
#   about classes that occur in the page. At its end, before any script runs, those about classes that only a script can
#   put there: an open film, a game, the button back to the top. A rule about a class whose name occurs neither in the
#   page nor in any script is left out. The styles of the figures (figs.css) are only for the essays that have some:
#   their link stands right before the first figure, so it holds up nothing above it.
#   Covers. The cover of a film (assets/video/<film>/<language>.jpg) is 720x1280 and weighs 110 to 175 KB; a page shows it
#   60 pixels wide on a paper card and 264 to 300 in an essay, so <language>-180.webp and <language>-540.webp are made from
#   it here. They are in no repo: a cover that is replaced brings its small ones along by itself.
#   Notices. Every script of ours starts with the notice its license asks for (LICENSE.md, where the line is taken from).
#
#   pip install fonttools brotli pillow && python tools/finish.py _site
# Sources of the faces: tools/fontsrc/ (assets/LICENSES.md says where each comes from).
import hashlib
import io
import re
import sys
import unicodedata
from html.parser import HTMLParser
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from PIL import Image

SOURCES = Path(__file__).resolve().parent / "fontsrc"
SHAPING = ["kern", "mark", "mkmk", "ccmp", "locl"]
# face: what is kept of its axes, and the features the stylesheet or the text relies on
LATIN = {
    "inter-latin": ({"wght": (400, 650)}, ["calt", "tnum"]),
    "inter-italic-latin": ({"wght": 400}, ["calt", "tnum"]),
    "newsreader-latin": ({"opsz": (18, 60)}, ["liga", "rvrn", "tnum"]),
    "jetbrains-mono-latin": ({"wght": (400, 500)}, []),  # without its ligatures, which weigh as much as the letters
}
CJK = {"noto-serif-sc-display": ("NotoSerifSC-SemiBold.ttf", "zh"), "noto-serif-jp-display": ("NotoSerifJP-SemiBold.ttf", "ja")}
ASCII = {chr(i) for i in range(32, 127)}
WIDE = re.compile(r"[\u2e80-\u2fdf\u3000-\u30ff\u3190-\u31ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\ufe30-\ufe4f\uff00-\uffef]")

# What is set in --font-display or worth covering: headings, the navigation, the name, the venue badges, the titles of the
# essays and of the films (those are in the JSON of _includes/films.liquid until a film is opened).
TAGS = {"h1", "h2", "h3", "nav", "abbr", "title"}
CLASSES = {"site-title", "home-name", "name-zh", "pub-badge", "site-nav", "thesis", "cast__title", "shelf__title", "paper-card__film"}
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}


class Headings(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.chars = [], set()

    def handle_starttag(self, tag, attrs):
        if tag not in VOID:
            a = dict(attrs)
            inside = bool(self.stack) and self.stack[-1][1]
            self.stack.append((tag, inside or tag in TAGS or a.get("id") == "films" or bool(CLASSES & set((a.get("class") or "").split()))))

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break

    def handle_data(self, data):
        if self.stack and self.stack[-1][1]:
            self.chars.update(WIDE.findall(data))


def headings(html):
    h = Headings()
    h.feed(html)
    h.close()
    return h.chars


def cut(source, chars, features, axes=None):
    # Not stamped with the time of the build: the same letters give the same file, so its name stays, and whoever has been
    # here before does not fetch it again after every deploy.
    font = TTFont(source, recalcTimestamp=False)
    if axes and "fvar" in font:
        font = instancer.instantiateVariableFont(font, axes)
        font.flavor, whole = None, io.BytesIO()
        font.save(whole)
        font = TTFont(io.BytesIO(whole.getvalue()), recalcTimestamp=False)
    # Figures of one width are for the figures. The feature of Inter also widens the space, the hyphen and the brackets, and
    # a sentence with a number in it falls apart ("two - digit"): only the ten figures keep it.
    figures = {name for code, name in font.getBestCmap().items() if 48 <= code <= 57}
    for record in font["GSUB"].table.FeatureList.FeatureRecord if "GSUB" in font else []:
        for i in record.Feature.LookupListIndex if record.FeatureTag == "tnum" else []:
            for table in font["GSUB"].table.LookupList.Lookup[i].SubTable:
                table = getattr(table, "ExtSubTable", table)
                table.mapping = {a: b for a, b in table.mapping.items() if a in figures}
    options = subset.Options(layout_features=features, hinting=False, name_IDs=[0, 1, 2, 3, 4, 5, 6])
    s = subset.Subsetter(options)
    s.populate(text="".join(sorted(chars)))
    s.subset(font)
    font.flavor, out = "woff2", io.BytesIO()
    font.save(out)
    return out.getvalue()


def blocks(css):
    """The statements of a (compressed) stylesheet, one after another: (what stands before the braces, what is in them or None)."""
    out, start, depth, brace = [], 0, 0, 0
    for i, c in enumerate(css):
        if c == "{":
            depth += 1
            brace = brace if depth > 1 else i
        elif c == "}":
            depth -= 1
            if not depth:
                out.append((css[start:brace], css[brace + 1 : i]))
                start = i + 1
        elif c == ";" and not depth:
            out.append((css[start : i + 1], None))
            start = i + 1
    return out


def apart(selectors):
    """A list of selectors taken apart at the commas that are not inside brackets."""
    out, start, depth = [], 0, 0
    for i, c in enumerate(selectors):
        depth += (c in "([") - (c in ")]")
        if c == "," and not depth:
            out.append(selectors[start:i])
            start = i + 1
    return out + [selectors[start:]]


def classes(selector):
    """The classes a selector is about. What is in :is(), :not() and the like is not looked at: a rule may then come early, or
    stay, that need not, never the other way round."""
    for _ in range(3):
        selector = re.sub(r"\([^()]*\)", "", selector)
    return set(re.findall(r"\.(-?[A-Za-z_][\w-]*)", selector))


def pick(css, wanted, rest=False):
    """The rules of a stylesheet whose selector is wanted, in their order and their layers; with rest, what is no rule too."""
    out = []
    for head, body in blocks(css):
        name = re.sub(r"/\*.*?\*/", "", head, flags=re.S).strip()
        if body is not None and re.match(r"@(layer|media|supports)\b", name):
            inside = pick(body, wanted, rest)
            out.append(f"{head}{{{inside}}}" if inside else "")
        elif name.startswith("@"):
            out.append((head if body is None else f"{head}{{{body}}}") if rest else "")
        else:
            keep = [s for s in apart(name) if wanted(classes(s))]
            out.append(f"{','.join(keep)}{{{body}}}" if keep else "")
    return "".join(out)


def spread(chars):  # as the value of unicode-range
    runs = []
    for n in sorted(map(ord, chars)):
        if runs and n == runs[-1][1] + 1:
            runs[-1][1] = n
        else:
            runs.append([n, n])
    return ",".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in runs)


def main():
    root = Path(sys.argv[1] if len(sys.argv) > 1 else "_site")
    if not (root / "index.html").exists():
        sys.exit(f"{root} holds no built site (run jekyll build first)")
    pages = {p: p.read_text(encoding="utf-8") for p in sorted(root.rglob("*.html"))}
    lang = lambda p: (p.relative_to(root).parts[0] if p.relative_to(root).parts[0] in ("zh", "ja") else "en")
    needs = {p: headings(html) for p, html in pages.items()}
    fonts, css = root / "assets" / "fonts", (root / "assets" / "css" / "main.css").read_text(encoding="utf-8")
    fonts.mkdir(parents=True, exist_ok=True)

    def write(name, data, count):
        name = f"{name}.{hashlib.sha256(data).hexdigest()[:8]}.woff2"
        (fonts / name).write_bytes(data)
        print(f"{name}: {count} characters, {len(data)} bytes")
        return name

    # ---------- Type ----------
    # name of the face in the stylesheet -> [(its file, the characters that are in it; None: any page may need it)]
    scripts, faces = "\n".join(js.read_text(encoding="utf-8") for js in sorted((root / "assets" / "js").rglob("*.js"))), {}
    text = {c for c in "".join(pages.values()) + scripts if not unicodedata.combining(c)}
    for name, (axes, features) in LATIN.items():
        for face in (name, name + "-ext"):
            source = SOURCES / f"{face}.woff2"
            chars = text & {chr(c) for c in TTFont(source).getBestCmap()}
            faces[face] = [(write(face, cut(source, chars | ASCII, SHAPING + features, axes), len(chars)), None)] if chars else []
    for face, (source, own) in CJK.items():
        everywhere = set().union(*(needs[p] for p in pages if lang(p) in (own, "en")), set("，。、：；！？（）「」『』《》〈〉【】・…ー—～"))
        name = set().union(*(needs[p] for p in pages if lang(p) == "en")) if own == "zh" else set()
        home = needs[root / own / "index.html"] - name
        faces[face] = [(write(f"{face}-{part}", cut(SOURCES / source, chars, SHAPING + ["palt", "vpal"]), len(chars)), chars) for part, chars in (("name", name), ("home", home), ("rest", everywhere - name - home)) if chars]
    rules = []  # each @font-face as (its text, the characters it is for)
    for block in re.findall(r"@font-face\{[^}]*\}", css):
        face = re.search(r"/assets/fonts/([\w-]+)\.woff2", block)[1]
        for file, chars in faces[face]:
            rule = block.replace(f"{face}.woff2", file)
            rules.append((re.sub(r"unicode-range:[^;}]*", "unicode-range:" + spread(chars), rule) if chars else rule, chars))
    css = re.sub(r"@font-face\{[^}]*\}", "", css)
    order = re.match(r"(?:@charset[^;]*;)?\s*@layer [\w, ]+;", css)[0]  # the order of the cascade layers stays the first thing said
    whole = order + "".join(r for r, _ in rules) + css[len(order):]
    (root / "assets" / "css" / "main.css").write_text(whole, encoding="utf-8")

    # ---------- Styles ----------
    figs = (root / "assets" / "css" / "figs.css").read_bytes()
    link = f'<link rel="stylesheet" href="/assets/css/figs.css?v={hashlib.sha256(figs).hexdigest()[:8]}">'
    said, sizes = set(re.findall(r"[\w-]+", scripts)), []
    for p, html in pages.items():
        for face, files in faces.items():
            if files:
                html = html.replace(f"/assets/fonts/{face}.woff2", f"/assets/fonts/{files[0][0]}")
        here = {c for a, b in re.findall(r'\sclass=(?:"([^"]*)"|([^\s">]+))', html) for c in (a or b).split()} | {"js"}  # "js" is put there before anything is drawn (head.liquid)
        known = here | said | set(re.findall(r"[\w-]+", html))
        style = order + "".join(r for r, chars in rules if chars is None or chars & needs[p]) + pick(css[len(order):], lambda c: c <= here, rest=True)
        late = pick(css[len(order):], lambda c: c <= known and not c <= here)
        html = html.replace("</main>", f"</main><style>{late}</style>", 1)
        sizes.append(len(style))
        html, n = re.subn(r'<link rel="stylesheet" href="/assets/css/main\.css[^>]*>', lambda m: f"<style>{style}</style>", html, count=1)
        if not n and "<body" in html and "http-equiv=\"refresh\"" not in html:
            sys.exit(f"{p}: no link to main.css to write the stylesheet in the place of")
        html = re.sub(r'<link rel="stylesheet" href="/assets/css/figs\.css[^>]*>', "", html)
        body = html.find('id="markdown-content"')
        first = body >= 0 and re.search(r'<\w+[^>]*\sclass="(?=[ge]f\b)(?![^"]*(?:gf-film|\benv\b))', html[body:])  # the film and the crayon line have their styles in main.css
        if first:
            at = body + first.start()
            html = html[:at] + link + html[at:]
        p.write_text(html, encoding="utf-8")
    print(f"{len(pages)} pages finished; the styles at the head of a page: {min(sizes)} to {max(sizes)} characters of the {len(whole)}")

    # ---------- Covers ----------
    covers = sorted((root / "assets" / "video").glob("*/*.jpg"))
    for cover in covers:
        with Image.open(cover) as im:
            for wide, quality in ((180, 70), (540, 72)):
                small = im.convert("RGB").resize((wide, round(wide * im.height / im.width)), Image.LANCZOS)
                small.save(cover.with_name(f"{cover.stem}-{wide}.webp"), quality=quality, method=6)
    print(f"{len(covers)} covers of films, each in two small sizes")

    # ---------- Notices ----------
    # Whoever passes our code on has to pass its notice on (LICENSE.md), so every script of ours carries it to the reader.
    whose = re.search(r"^Required Notice: .+$", (Path(__file__).resolve().parents[1] / "LICENSE.md").read_text(encoding="utf-8"), re.M)[0]
    for script in sorted((root / "assets" / "js").rglob("*.js")):
        code = script.read_text(encoding="utf-8")
        if whose not in code and script.name != "count.js":
            script.write_text(f"/*!\n{whose}\nPolyForm Noncommercial License 1.0.0: https://polyformproject.org/licenses/noncommercial/1.0.0\n*/\n{code}", encoding="utf-8")


if __name__ == "__main__":
    main()
