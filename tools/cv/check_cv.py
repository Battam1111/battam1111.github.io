"""Assertion gate for the built CV PDFs. Run after build_cv.py; nonzero exit on
any failure, so it can sit in a && chain before git push.

Covers all three artifacts: the public English CV, the English apply variant,
and the Chinese apply variant (the latter two only when the private config that
names their paths is present).

Newline-safe: text-layer substring checks must never span a rendered line break,
so anchors are single words or short spans.
"""
import html as htmllib
import json
import pathlib
import re
import subprocess
import sys

import fitz
from fontTools.ttLib import TTFont
from pdfminer.high_level import extract_text
from pypdf import PdfReader

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = pathlib.Path(__file__).parent.resolve()
REPO = ROOT.parent.parent
FONT_DIR = ROOT.parent / "fonts"
PUBLIC = REPO / "assets" / "pdf" / "cv.pdf"
HTML_EN = ROOT / "cv.html"
HTML_ZH = ROOT / "cv_zh.html"
BIB = REPO / "_bibliography" / "papers.bib"
PRIVATE_CFG = REPO.parent / "03_private" / "cv_contact_private.json"

# Contact values come ONLY from the private config; hardcoding either of them
# here would put them straight into the public repo, which is exactly what this
# gate exists to prevent (and exactly the mistake a previous revision made).
_CFG = json.loads(PRIVATE_CFG.read_text(encoding="utf-8")) if PRIVATE_CFG.exists() else {}
PHONE_MARK = _CFG.get("phone_tel", "")[-8:-4] if _CFG.get("phone_tel") else None
WECHAT_MARK = _CFG.get("wechat") or None
ZH_SUBSETS = [
    "NotoSerifSC-Regular-zh.woff2",
    "NotoSerifSC-Bold-zh.woff2",
]
# Text-ish extensions worth scanning for leaked contact strings. Binaries and
# sourcemaps are skipped: their digit runs are noise, not contact details.
SCAN_EXTS = {".py", ".html", ".css", ".md", ".yml", ".yaml", ".json", ".txt", ".js", ".ts"}


def common_checks(doc, text, text_pypdf, known_font_keys, pages) -> dict:
    fonts = [f for pg in doc for f in pg.get_fonts(full=True)]
    return {
        "pua_zero": sum(1 for c in text + text_pypdf if 0xE000 <= ord(c) <= 0xF8FF) == 0,
        "type3_zero": sum(1 for f in fonts if f[2] == "Type3") == 0,
        "fonts_known": all(any(k in f[3] for k in known_font_keys) for f in fonts),
        "grayscale": all(
            ((s["color"] >> 16 & 255) == (s["color"] >> 8 & 255) == (s["color"] & 255))
            for pg in doc
            for b in pg.get_text("dict")["blocks"]
            for l in b.get("lines", [])
            for s in l["spans"]
        ),
        f"pages_{pages}": doc.page_count == pages,
    }


# The CV is one page, set to written guidance (sources at the top of cv.css); the Chinese CV
# is the English one translated line for line on the same stylesheet, so both are held to the
# same format. The measurable parts of the guidance are checked here, so a later edit cannot
# drift back: no text under 10pt, half an inch clear on every side, one way of writing dates.
MIN_PT = 10.0
MIN_MARGIN_PT = 36.0  # 0.5in
EN_MONTH = r"(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)"
# What differs between the two languages: the section heads, how a date range is written
# ("Sep 2024 – Present" / "2024.09 – 至今"; never "to", "至" or a hyphen), the internship line.
L10N = {
    "en": {
        "heads": ("EDUCATION", "EXPERIENCE", "SELECTED PUBLICATIONS", "OPEN SOURCE", "SKILLS"),
        "date_ok": rf"{EN_MONTH} \d{{4}} – (?:Present|{EN_MONTH} \d{{4}}|\d{{4}} \(expected\))",
        "date_bad": rf"\d{{4}} (?:to|-) (?:present|Present|{EN_MONTH})",
        "msra": ("Microsoft Research Asia", "Research Intern"),
    },
    "zh": {
        "heads": ("教育背景", "实习经历", "代表论文", "开源项目", "专业技能"),
        "date_ok": r"\d{4}\.\d{2} – (?:至今|\d{4}\.\d{2}|\d{4}（预计）)",
        "date_bad": r"\d{4}\.\d{2}\s*(?:至|-|—|~)\s*(?:今|\d{4})",
        "msra": ("微软亚洲研究院", "研究实习生"),
    },
}


def audit(path: pathlib.Path, lang: str, expect_phone: bool) -> dict:
    loc = L10N[lang]
    text = extract_text(str(path))
    text_pypdf = "\n".join((pg.extract_text() or "") for pg in PdfReader(str(path)).pages)
    doc = fitz.open(str(path))
    flat = text.replace("‑", "-").replace("‐", "-")
    # Whitespace-collapsed copy: multi-word anchors survive a rendered line break.
    one_line = re.sub(r"\s+", " ", flat)
    spans = [
        s
        for pg in doc
        for b in pg.get_text("dict")["blocks"]
        for l in b.get("lines", [])
        for s in l["spans"]
        if s["text"].strip()
    ]
    page = doc[0].rect
    at = [one_line.find(h) for h in loc["heads"]]
    exp = paper_expectations((HTML_EN if lang == "en" else HTML_ZH).read_text(encoding="utf-8"),
                             BIB.read_text(encoding="utf-8"))
    checks = common_checks(doc, text, text_pypdf, ("TimesNewRoman", "NotoSerifSC"), 1)
    checks.update({
        "min_font_10pt": all(s["size"] >= MIN_PT - 0.05 for s in spans),
        "margins_half_inch": all(
            s["bbox"][0] >= MIN_MARGIN_PT - 0.5
            and s["bbox"][1] >= MIN_MARGIN_PT - 0.5
            and s["bbox"][2] <= page.width - MIN_MARGIN_PT + 0.5
            and s["bbox"][3] <= page.height - MIN_MARGIN_PT + 0.5
            for s in spans
        ),
        # Date ranges: three of them, all written the one way.
        "date_ranges": len(re.findall(loc["date_ok"], one_line)) >= 3
        and re.search(loc["date_bad"], one_line) is None,
        # The sections, in this order.
        "sections_in_order": all(i >= 0 for i in at) and at == sorted(at),
        # Papers, every expectation worked out from papers.bib (paper_expectations), so an
        # acceptance is one bib edit and this gate follows by itself (until 12-20 the venues
        # were typed here and edited by hand on each acceptance, 9c4155f and bd6d029):
        # one "[arXiv]" tag per preprint the CV lists; each listed paper's title, and a live link
        # from it to that paper on arXiv and to no other; each listed peer-reviewed paper's venue
        # as the CV writes it; and the one line that names every other peer-reviewed paper.
        "arxiv_tags": text.count("[arXiv]") == exp["arxiv"],
        "titles_linked": {m[1] for pg in doc for ln in pg.get_links()
                          if (m := re.search(r"arxiv\.org/abs/([\d.]+)", ln.get("uri") or ""))} == exp["ids"],
        "titles_listed": all(k in one_line for k in exp["titles"]),
        "venues_listed": all(k in one_line for k in exp["venues"]),
        "coauth_line": all(k in one_line for k in exp["line"] + ["Google Scholar"]),
        "zh_name": "陈彦筠" in text,
        "orcid_absent": "0009-0001" not in text,
        # The internship: the lab and the role, nothing about the work.
        "experience_msra": all(k in one_line for k in loc["msra"]),
    })
    if PHONE_MARK and WECHAT_MARK:
        checks["phone_matches_variant"] = (PHONE_MARK in text) == expect_phone
        checks["wechat_matches_variant"] = (WECHAT_MARK in text) == expect_phone
    doc.close()
    return checks


def check_zh_font_coverage() -> dict:
    """Every non-ASCII character in cv_zh.html must exist in every CJK subset.

    Guards the one silent failure mode of the subset pipeline: editing the HTML
    without re-running make_zh_fonts.py renders the new characters as tofu (or
    as a system-font fallback that also breaks the font assertion).
    """
    html = HTML_ZH.read_text(encoding="utf-8")
    html = re.sub(r"<(style|script)[^>]*>.*?</\1>", " ", html, flags=re.S | re.I)
    wanted = {ord(c) for c in re.sub(r"<[^>]+>", " ", html) if ord(c) > 0x7F}
    result = {}
    for name in ZH_SUBSETS:
        path = FONT_DIR / name
        if not path.exists():
            result[f"font_{name}"] = False
            continue
        cmap = set(TTFont(str(path)).getBestCmap())
        result[f"font_{name}"] = wanted.issubset(cmap)
    return result


def _braced(text: str, start: int) -> int:
    """Index just past the brace that closes the one opened right before `start`."""
    depth, i = 1, start
    while depth:
        depth += {"{": 1, "}": -1}.get(text[i], 0)
        i += 1
    return i


def parse_bib(text: str) -> list:
    """Minimal papers.bib reader: [{key, title, authors, arxiv}], authors as "First Last".

    Enough for the fields this gate compares; not a general BibTeX parser.
    """
    entries = []
    for head in re.finditer(r"@\w+\{([^,\s]+),", text):
        body = text[head.end():_braced(text, head.end()) - 1]
        fields, pos = {}, 0
        while (m := re.compile(r"(\w+)\s*=\s*\{").search(body, pos)):
            end = _braced(body, m.end())
            fields[m.group(1).lower()] = body[m.end():end - 1]
            pos = end
        authors = []
        for name in fields.get("author", "").split(" and "):
            last, _, first = (p.strip() for p in name.partition(","))
            authors.append(f"{first} {last}" if first else last)
        entries.append({
            "key": head.group(1),
            "title": fields.get("title", "").replace("{", "").replace("}", ""),
            "authors": authors,
            "arxiv": fields.get("arxiv", ""),
        })
    return entries


def _plain(fragment: str) -> str:
    """HTML fragment -> plain text with CV typography (nbsp, non-breaking hyphen) undone."""
    text = htmllib.unescape(re.sub(r"<[^>]+>", "", fragment))
    text = text.replace("‑", "-").replace("‐", "-").replace("’", "'")
    return re.sub(r"\s+", " ", text).strip()


def _title_key(title: str) -> str:
    return re.sub(r"[^a-z0-9]", "", title.lower())


def paper_expectations(cv_html: str, bib_text: str) -> dict:
    """What the CV must show of the papers, from papers.bib and the CV's own title links.

    A paper is listed when its title is one of the CV's title links. Listed preprints carry an
    [arXiv] tag; listed peer-reviewed papers carry their venue as the CV writes it ("ICLR 2027",
    "Findings of EMNLP 2026"); every peer-reviewed paper not listed is named in the co-authored
    line, a conference as venue and year ("ROBIO 2026", "NAACL 2025"), a journal by its abbr
    ("IEEE TVT", "Measurement").
    """
    entries = []
    for head in re.finditer(r"@(\w+)\{([^,\s]+),", bib_text):
        body = bib_text[head.end():_braced(bib_text, head.end()) - 1]
        fields, pos = {"kind": head.group(1).lower()}, 0
        while (m := re.compile(r"(\w+)\s*=\s*\{").search(body, pos)):
            end = _braced(body, m.end())
            fields[m.group(1).lower()] = re.sub(r"\s+", " ", body[m.end():end - 1]).strip()
            pos = end
        fields["title"] = fields.get("title", "").replace("{", "").replace("}", "")
        entries.append(fields)
    listed = {_title_key(_plain(t).rstrip(".")) for t in re.findall(r'class="title">([^<]*)<', cv_html)}
    out = {"arxiv": 0, "ids": set(), "titles": [], "venues": [], "line": []}
    for e in entries:
        abbr, year = e.get("abbr", ""), e.get("year", "")
        conf = re.sub(r"\s+(Findings|SRW)$", "", abbr)
        reviewed = e.get("pub_type") == "peer_reviewed"
        if _title_key(e["title"]) in listed:
            out["titles"].append(re.split(r":", e["title"], maxsplit=1)[0])
            out["ids"].add(e.get("arxiv", ""))
            if reviewed:
                out["venues"].append(f"Findings of {conf} {year}" if abbr.endswith("Findings") else f"{abbr} {year}")
            else:
                out["arxiv"] += 1
        elif reviewed:
            out["line"].append(abbr if e["kind"] == "article" else f"{conf} {year}")
    return out


def check_cv_authors(cv_html: str, bib_text: str) -> tuple:
    """Every author name a CV prints must match papers.bib, in order, up to "et al.".

    Each non-plain <li> in an <ol class="pubs"> is matched to a bib entry by its title,
    and the arXiv id its title links to must be that entry's. Returns (problems,
    papers_checked, names_checked).
    An entry that prints no author names (the Chinese CV lists titles only) is
    still matched, so a paper missing from the bib is reported either way.
    """
    bib = parse_bib(bib_text)
    by_title = {_title_key(e["title"]): e for e in bib}
    problems, papers, names_checked = [], 0, 0
    for block in re.findall(r'<ol class="pubs">(.*?)</ol>', cv_html, re.S):
        for attrs, li in re.findall(r"<li([^>]*)>(.*?)</li>", block, re.S):
            if 'class="plain"' in attrs:
                continue
            link = re.search(r'<a href="https://arxiv\.org/abs/(\d{4}\.\d{4,5})" class="title">(.*?)</a>', li, re.S)
            if not link:
                problems.append(f"no title that links to arXiv: {_plain(li)[:60]!r}")
                continue
            head, title = li[: link.start()], _plain(link[2]).rstrip(".")
            entry = by_title.get(_title_key(title))
            if entry is None:
                problems.append(f"no bib entry for {title[:60]!r}")
                continue
            if entry["arxiv"] != link[1]:
                problems.append(f"{entry['key']}: the title links to {link[1]}, the bib says {entry['arxiv']}")
            papers += 1
            names = [n.strip() for n in _plain(head).rstrip(".").split(",") if n.strip()]
            truncated = bool(names) and names[-1].startswith("et al")
            if truncated:
                names = names[:-1]
            if not names:
                continue
            ref = entry["authors"]
            for i, name in enumerate(names):
                names_checked += 1
                if i >= len(ref) or name != ref[i]:
                    want = ref[i] if i < len(ref) else "<none>"
                    problems.append(f"{entry['key']}: author {i + 1} is {name!r}, bib has {want!r}")
            if not truncated and len(names) != len(ref):
                problems.append(f"{entry['key']}: lists {len(names)} of {len(ref)} authors without et al.")
    return problems, papers, names_checked


def check_repo_no_contact() -> tuple:
    """No contact fragment may sit in ANY tracked text file of this repo.

    This is the gate that makes "forgot to run the grep" impossible. An earlier
    revision hardcoded a phone fragment and the WeChat id here as assertion
    markers and pushed them to a public repo; nothing mechanical caught it.
    Markers are derived from the private config (never written down here), and
    the report names file:line only, never the matched value, so a failure can
    be pasted into a terminal or CI log without leaking what it found.

    Returns (status, hits) with status in {"PASS", "FAIL", "SKIP"}.
    """
    phone = _CFG.get("phone_tel") or ""
    markers = [("phone_full", phone), ("phone_fragment", phone[-8:-4] if phone else "")]
    markers.append(("wechat", _CFG.get("wechat") or ""))
    markers = [(kind, value) for kind, value in markers if value]
    if not markers:
        return "SKIP", []

    try:
        listing = subprocess.run(
            ["git", "ls-files", "-z"],
            cwd=str(REPO), check=True, capture_output=True, text=True, encoding="utf-8",
        ).stdout
    except (OSError, subprocess.CalledProcessError) as exc:
        # Cannot enumerate the repo, so cannot make the guarantee. Never pass silently.
        return "FAIL", [f"<git ls-files failed: {type(exc).__name__}>"]

    hits = []
    for rel in listing.split("\0"):
        if not rel or pathlib.Path(rel).suffix.lower() not in SCAN_EXTS:
            continue
        try:
            body = (REPO / rel).read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        for lineno, line in enumerate(body.splitlines(), 1):
            for kind, value in markers:
                if value in line:
                    hits.append(f"{rel}:{lineno}:{kind}")
    return ("FAIL", hits) if hits else ("PASS", [])


def main() -> int:
    cfg = json.loads(PRIVATE_CFG.read_text(encoding="utf-8")) if PRIVATE_CFG.exists() else {}
    if len(sys.argv) == 3 and sys.argv[1] == "--draft":
        # Drafts from `build_cv.py --draft <dir>`, checked the same way.
        draft = pathlib.Path(sys.argv[2]).resolve()
        jobs = [("DRAFT-en", draft / "cv_draft.pdf", lambda p: audit(p, "en", False))]
        if cfg.get("apply_out"):
            jobs.append(("DRAFT-apply-en", draft / "cv_draft_apply.pdf", lambda p: audit(p, "en", True)))
            jobs.append(("DRAFT-apply-zh", draft / "cv_draft_apply_zh.pdf", lambda p: audit(p, "zh", True)))
    else:
        jobs = [("PUBLIC-en", PUBLIC, lambda p: audit(p, "en", False))]
        if cfg.get("apply_out"):
            jobs.append(("APPLY-en", pathlib.Path(cfg["apply_out"]), lambda p: audit(p, "en", True)))
        if cfg.get("apply_out_zh"):
            jobs.append(("APPLY-zh", pathlib.Path(cfg["apply_out_zh"]), lambda p: audit(p, "zh", True)))

    ok = True
    for label, path, fn in jobs:
        if not path.exists():
            print(f"{label}: MISSING {path}")
            ok = False
            continue
        failed = {k: v for k, v in fn(path).items() if not v}
        print(f"{label}: {'PASS' if not failed else 'FAIL ' + str(sorted(failed))}")
        ok = ok and not failed

    if HTML_ZH.exists():
        failed = {k for k, v in check_zh_font_coverage().items() if not v}
        print(f"ZH-FONTS: {'PASS' if not failed else 'FAIL ' + str(sorted(failed)) + ' (re-run make_zh_fonts.py)'}")
        ok = ok and not failed

    bib_text = BIB.read_text(encoding="utf-8")
    for label, html_path in (("AUTHORS-en", HTML_EN), ("AUTHORS-zh", HTML_ZH)):
        if not html_path.exists():
            continue
        problems, papers, names = check_cv_authors(html_path.read_text(encoding="utf-8"), bib_text)
        print(f"{label}: {'PASS' if not problems else 'FAIL'} ({papers} papers, {names} names checked)")
        for problem in problems:
            print(f"  {problem}")
        ok = ok and not problems

    status, hits = check_repo_no_contact()
    if status == "SKIP":
        print("REPO-CONTACT: SKIP (private config absent; no markers to scan for)")
    else:
        print(f"REPO-CONTACT: {status}" + (f" {sorted(hits)}" if hits else ""))
        ok = ok and status == "PASS"

    print("CV CHECK:", "ALL PASS" if ok else "FAILED")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
