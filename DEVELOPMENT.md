# DEVELOPMENT — battam1111.github.io

Internal architecture map and working guide. **Not published** (listed in `_config.yml`
`exclude`). Read this first before changing anything. It exists so a fresh session (human
or AI) can work efficiently without re-deriving the custom layer.

This site started as a fork of [al-folio](https://github.com/alshedivat/al-folio) (Jekyll) and was iterated across
20+ versions. Since v28 the whole front end is the site's own: its own stylesheet (no Bootstrap, MDB, Font Awesome or
academicons), its own small scripts (no jQuery), self-hosted fonts and inline SVG icons. What is still al-folio is the
build side: the Jekyll plugins (jekyll-scholar, polyglot, imagemagick, socials, feed...) and their configuration.

---

## 1. Building before pushing

There is **no Ruby / Jekyll / Bundler on the dev machine** (Windows), so `bundle exec jekyll build` does not
run there. Two ways to see a real build:

- **Preview build on GitHub** (the normal way since 2026-11-21): the maintainer's preview script commits the working
  tree (uncommitted changes and unpublished drafts included) to the private repo `Battam1111/homepage-preview`, whose
  Actions run this very `deploy.yml` (there it uploads `_site` instead of deploying; a newer push cancels the run
  before it), then downloads the built site and serves it locally. One build recipe for preview and live. Use it
  before every push that touches Liquid, SCSS, plugins, `_config.yml` or a figure.
- **The deploy itself**: pushing to `main` builds and publishes. If it goes red, read the Actions log and fix
  forward (or revert the commit).

Do NOT trust "it looks right in the file" for anything that affects the Liquid/SCSS build. Grep-prove reference
safety before deleting templates/partials (an `{% include x %}` that points at a deleted file is a hard build break).

**Gem versions are pinned**: `Gemfile.lock` is committed, so the preview and the deploy build with the same plugins.
The dev machine has no Ruby, so after changing the `Gemfile` the lock is re-resolved by `bundle lock` in a workflow
pushed to the private preview repo only (it keeps every gem still wanted at its locked version); look at the
preview, commit the lock.

## 2. Deploy flow

```
push to main
  -> .github/workflows/deploy.yml
  -> ubuntu runner: bundle install + ImageMagick + `bundle exec jekyll build` (JEKYLL_ENV=production)
  -> tools/fonts/subset_cjk.py cuts the CJK heading fonts into _site (section 13)
  -> tools/check_site.py fails the build on an empty link or a wrong-way opening quote (both have been live before)
  -> JamesIves/github-pages-deploy-action publishes _site/ to the gh-pages branch
  -> GitHub Pages serves gh-pages at https://battam1111.github.io
```

Watch a run: `gh run watch --exit-status <id>`. The **Deploy** step occasionally fails on a
GitHub Pages auth hiccup; re-run with `gh run rerun <id> --failed`. Push over HTTPS, not SSH
(SSH is flaky here): `git push https://github.com/Battam1111/battam1111.github.io.git main`.

The live `/` URL is **Fastly-cached**; to confirm a fresh deploy, fetch `/index.html` (bypasses
the `/` edge cache) or append a cache-buster query. The site is live once its stylesheet link reads
`main.css?v=<first 8 characters of the commit>` (about 80 s after the push); the run's last step, IndexNow, waits
for that same link and then tells the search engines, so do not wait for the run to finish.

The empty-link check is there because of what happened: from 2026-11-25 to 2026-12-07 the four first-screen links
(email, Scholar, GitHub, X) were live as `mailto:`, `https://github.com/` and so on, because the template read keys
that `_config.yml` did not have. The preview build runs the same check, so it shows there first.

The same step looks for an opening quote turned the wrong way. kramdown makes a straight `"` curly by what stands
before it, and after Chinese or Japanese text it chooses the closing mark: `，"When` came out as `，”When` in the
Chinese and Japanese versions of one note, live from 2026-11-04 to 2026-12-10. In a Chinese or Japanese note, type
the curly marks (“ ”) yourself around a quotation in Latin letters.

## 3. Cache-bust (automatic)

al-folio's `bust_css_cache` filter is broken in this setup (it hashes the pre-Sass source and always emits an
empty MD5), so the stylesheet gets its version from the build instead:

- `.github/workflows/deploy.yml` writes `asset_version: <commit id>` into `_version.yml` and builds with
  `--config _config.yml,_version.yml`.
- `_includes/head.liquid` loads `main.css?v={{ site.asset_version }}`.

Nothing to bump by hand: every deploy gets a new version. Other assets use `bust_file_cache` (a hash of the file).

## 4. The custom layer (hand-built; never treat as al-folio cruft)

These files are the actual craft. Everything else is largely vanilla al-folio.

| File | What it is |
|------|-----------|
| `_sass/site/*.scss` | The whole stylesheet, in cascade layers (section 5): design tokens (colour, type, spacing, motion), base typography, the header and phone menu, the components (dated rows, publication entries, filter, copy and back-to-top buttons, footer), the pages (home, publications, an essay), the crayon line and what stands on it (`_line.scss`: the line of the home page, the characters, the list of essays, the head and foot of an essay, the screening room, the 404 page), the two instruments (`_viz.scss`) and all motion (`_motion.scss`). |
| `assets/js/site.js` | Every behaviour of the site, no library: theme button (system / light / dark, with the circular reveal), phone menu, publication panels (Abs / Bib) and "N more authors", copy buttons, back to top, the contents rail of a post, footer visit counter. Theme detection itself is the inline script in `head.liquid` (runs before the CSS, so no flash); the same script marks the first page of a visit (`intro`). |
| `assets/js/line.js`, `_includes/line.liquid`, `films.liquid`, `_data/words.yml`, `_data/films.yml` | The crayon line that runs through the site, no library: the dot under the first screen that learns in the reader's browser, one character per essay, the films opened in place (section 5, "The crayon line"). |
| `assets/js/bibsearch.js`, `assets/js/vega-setup.js` | The Publications filter and the year chart built from the entries on the page; the Vega-Lite charts of a post (redrawn on a theme change, axes and lettering from the design tokens). |
| `_includes/icons/*.svg`, `_plugins/icons.rb` | Inline SVG icons. Templates include them directly; the plugin swaps the `<i class="fa-...">` / `<i class="ai ai-...">` markup that the content files and jekyll-socials still write for the same SVGs. A new icon class needs a line in `SiteIcons::ICONS`. |
| `assets/fonts/`, `tools/fonts/subset_cjk.py`, `tools/fontsrc/` | Self-hosted fonts (section 13). Licences in `assets/LICENSES.md`. |
| `_layouts/about.liquid` | Custom homepage (v30, the line since v31). First screen: two columns, the words at the left (name, role, thesis, "now") and the portrait at the right (280px on a wide screen, 256px on a low one); under both, across the full width, the links and then the affiliation as small print; under those the crayon line, all of it on one laptop screen. Below 880px the portrait stands beside the name alone (40% of the screen, up to 220px) and the rest runs under them. Then Selected papers (first-author papers only, each with the paper's own Figure 1, never a redrawn one, a plain sentence on what it found and the evidence under it), the co-authored list and the acknowledgement (no paragraph ties the papers together: the owner chose on 2026-11-25 to let the cards stand on their own), Essays (those with a film, each by its character, straight from the posts), News (milestones from `_news`) beside Open source, **Teaching & Service**, contact. Every word comes from `_pages/about.md`. Not the stock al-folio about layout. |
| `_layouts/page.liquid`, `_layouts/post.liquid` | A page with a trilingual `<h1>`; an essay: its title and its character standing on the line, the text, two more essays to read and who wrote it (`essay-*.liquid`, `cast-cell.liquid`). The `single-post` class keeps the essay's styles off the homepage. |
| `_includes/head.liquid` | Per-language canonical and hreflang links, manual cache-bust, GoatCounter snippet, dark-mode FOUC fix, font preconnects. |
| `_includes/header.liquid` | Navbar with always-render brand (mobile drawer fix) + trilingual nav + the EN/中/日 language pill (links to this page in each language). |
| `_includes/footer.liquid` | Trilingual footer + the GoatCounter visit counter (the number is fetched by `site.js`). |
| `_includes/metadata.liquid` | SEO: absolute-URL OpenGraph, `summary_large_image` Twitter card, a share card found by the page's name (`assets/og/<slug>.<lang>.jpg`), homepage **Person** JSON-LD (affiliation/alumniOf/jobTitle/knowsAbout/sameAs), per-page and per-language titles and descriptions. |
| `_plugins/read-time.rb` | The minutes an essay takes to read, counted before anything is rendered, so every page shows the same number. |
| `_plugins/lang-blocks.rb` | Keeps only the build's own language in each page and in each post body (section 6). |
| `sitemap.xml` | Every page in every language, each entry naming all versions with hreflang (replaces jekyll-sitemap). |
| `tools/cv/` | The CV->PDF pipeline (see section 7). Source, run manually; not part of the Jekyll build. |
| `_data/socials.yml` | Email, ORCID, Scholar, GitHub, X. |
| `_bibliography/papers.bib` | Real publications. |
| `_news/*.md`, `_posts/*.md`, `_pages/{about,blog,publications,404}.md` | Real content. |

## 5. The stylesheet

`assets/css/main.scss` is the **only** SCSS file with Jekyll front matter, so it is the only one Jekyll compiles.
It `@use`s the partials of `_sass/site/`; `_order.scss` comes first and fixes the order of the CSS cascade layers:
`@layer reset, tokens, base, layout, components, pages, motion, utilities;` Each partial wraps its rules in one of them, so
a later layer wins regardless of selector weight, and nothing needs `!important` (the print and reduced-motion
blocks are the only exceptions). Styles that are not in a layer (the figure styles `_essay-figs.scss` and
`_note-figs.scss`, a page's `_styles`, Vega's injected styles) beat every layer: that is how the figures of the notes
keep their own look.

- Colours, fonts, sizes and spacing are custom properties in `_tokens.scss` (light on `:root`, dark on
  `:root[data-theme="dark"]`); components use only the variables. Light is paper, dark is the blackboard of the films;
  the drawings use the same twelve crayons as the films (`--ck-*`). Accent colour (blue): links, the current
  navigation item, focus, a few marks. Second colour (`--hot`, the orange of the films): the two bold words of the
  thesis and the warm parts of the figures, nothing else. Contrast: `--ink` and `--ink-2` at least 7:1 on `--bg` and `--surface`, `--ink-3` and links
  at least 4.5:1.
- Chinese and Japanese pages (`:root:lang(zh|ja)`) get a narrower measure (38em), more leading (1.85), their own
  system sans stack after Inter, strict line breaking, and are never slanted (`font-synthesis-style: none` on
  `em`/`i`/`cite`: Latin titles inside keep Inter's real italic, CJK glyphs stay upright).
- `font-variant-numeric: tabular-nums` only on elements that hold numbers alone (dates, years, counts): on running
  text Inter's tabular figures also widen the hyphen.
- jekyll-minifier's CSS compression is off (`_config.yml`): cssminify2 strips the spaces `calc()` and `clamp()` need
  around `+`; Sass's `style: compressed` already minifies.
- The home page's one-paragraph thesis is the `thesis` field of the front matter of `_pages/about.md` (three
  languages in one string): set in the display face, its bold words in `--hot`, its pieces (`thesis-line`) kept whole where the line wraps. Its Chinese and Japanese characters come
  from the heading subset, so `thesis` is in the class list of `tools/fonts/subset_cjk.py`.
- Lines are few on purpose: a hairline opens each section of the home page and each year of the Publications
  page; rows and entries inside are separated by space alone.

### Motion (`_sass/site/_motion.scss`)

Everything that moves is an addition: an older browser, "reduce motion" and print get the same page standing
still. Only the theme reveal and the first-visit entrance involve a script.

- Between pages and between languages: the browser's cross-document view transition (`@view-transition`). The page
  body (`.site-main`) is its own layer, leaving before the new one arrives; the top bar belongs to the root layer
  and looks still. Do not give the top bar a `view-transition-name`: a named element becomes a backdrop root and
  the bar's frosted backing stops blurring the page behind it.
- Theme button: when the colours really change, `site.js` starts a same-document view transition and the new theme
  opens as a circle from the button (`data-theme-switch` on `<html>` while it runs).
- First page of a visit (`intro` class, set once per session in `head.liquid`): the heading block and the columns
  arrive in sequence. Later pages arrive through the view transition instead.
- On scroll (`animation-timeline: view()` / `scroll()`, inside `@supports`): home sections, Publications entries,
  and a post's figures arrive as they enter; a Vega chart is drawn in from the left and is whole once
  it is fully on screen; the top bar is bare at the top of a page and gains its backing and hairline over the
  first 72px; a post shows reading progress along the bar's lower edge.
- The character of an essay glides from the list to the head of the essay and back (`line.js` names the canvas `who` for
  the length of the transition). The drawings move by themselves only once, when they come into view, and again when
  they are pointed at; the dot of the home page lives while it is in view and rests when it has learned.
- Keyframes name only a "from" state and fill backwards, so nothing keeps a transform (and with it a stacking
  context) after it has arrived.
- A full-page screenshot does not scroll, so anything arriving on scroll is caught before it arrives: take such
  screenshots with "reduce motion" on.

### The crayon line (`assets/js/line.js`, `_sass/site/_line.scss`)

One line of crayon runs through the site: the line is the environment, and everything drawn stands on it.

- The script has three parts in one file, so a page makes one request: the small environment and its learner (Sarsa(λ)
  with tile coding, the mountain car of Sutton and Barto on any ground), the crayon and the characters (2D shapes turned
  into crayon by one WebGL shader; without WebGL they are shown flat), and what they do on a page. It looks for its own
  markup (`data-env`, `data-who`, `data-line`, `data-film`) and does nothing without it.
- An essay gets its character from its film (`who` in `_data/films.yml`), or from `character:` in its front matter when
  it has no film. The characters are in `CAST`; a new essay needs a new one.
- The words under the line and the line's status are in `_data/words.yml`; the line can be put into an essay as a figure
  with `{% include line.liquid figure=true %}`.
- A film opens in place, with all the others under it (`_includes/films.liquid` writes the list into every page). Its
  address on this site is `<any page>#film=<slug>`; a ground the reader drew is `/#ground=<65 letters>`.
- What readers do with it is counted once per page view as GoatCounter events: `line-draw`, `line-redraw`, `line-coin`,
  `line-share`, `film-<slug>`; the games add `play-<game>`.
- With "reduce motion" the dot has already learned and stands at the flag, and nothing moves.

### The games on the line (`assets/js/games/`, `_sass/site/_play.scss`)

Small games behind a second action. The reader is the environment, or stands in for the agent, and every one ends on who
made the environment what it is ("Don't blame the dot. You put that coin there.").

| Game | Where | Way in | Address |
|---|---|---|---|
| `turn` Your turn | the line of the home page, and the small line in Crooked Environments | "Your turn" beside the status once the reader has seen the dot reach the flag; or a press on the dot | `/#turn` |
| `whose` Whose fault | the same line, flat | "Try It" on the card of The Trace Is the State (`try: whose` in `about.md`) | `/#whose` |
| `teachers` Three teachers | the same line, three of them, and in the end a hill | "Try It" on the card of The Accuracy Paradox (`try: teachers`) | `/#teachers` |
| `treat` Treat | the head of Is Credit Assignment Outdated? | the character beside the title | `<essay>#treat` |
| `rules` Set the rules | the head of Crooked Environments, Crooked Agents | the character beside the title | `<essay>#rules` |
| `sums` Eight sums | the head of Is Being Smart Still Worth Anything? | the character beside the title | `<essay>#sums` |

- Two tests before one is added: it must not work on anybody else's home page, and it must be possible to say what the
  reader believes on entering and which action of their own overturns it. No scores are kept and nothing is staged: every
  number on the screen is worked out in the browser while the reader looks on.
- A game is fetched when it is asked for: `kit.js` (numbers and arrows in crayon, the words beside the stage, the pads for
  thumbs, the stage at the head of an essay) and then its own file. Which essay has which game is in `_data/games.yml`;
  the words are in `_data/words.yml`, under `line.js.<name>` for the home page and `games.<name>` for the essays. Do not
  name a key there `no`, `yes`, `on` or `off`: YAML reads those as true or false.
- A game on the line is `play({ root, cv, s, w, geo, T, lang, link, leave })`, one at the head of an essay is
  `play({ head, T, lang, link, leave })`. Both return `{ close, peek }`: Escape closes, `peek()` is for the checks. What
  a reader sends to a friend travels in the address: `#turn=` a ground, a coin and points, `#whose=` a tower, `#treat=` a
  trained pupil, `#rules=` a room and its rules, `#sums=` eight times (the owner's own go into `MINE` in `sums.js`).
- Counted as GoatCounter events, once per page view: `play-<game>`, and a few more per game (`tell(` in its file). Nothing
  about the player is recorded.
- A browser with "reduce motion" plays them too: the hops go, the moves stay.

### The two instruments (`_sass/site/_viz.scss`)

Both are built by script from what the page already says, and bring no words of their own.

- Publications by year (`bibsearch.js`): one square per paper, a row per year, in the page header. Filled squares
  are the first section of the page, outlined ones the second; the legend repeats those two section headings in
  the language of the page. A square scrolls to its entry; the filter dims the squares it hides. Squares are
  buttons, not `#id` links, because the filter keeps its words in the URL hash.
- Contents rail of a post (`site.js`): the `h2` headings, the current one marked, in the margin left of the widest
  figure, so only from 1420px up; it lives inside the article box and never reaches the footer.

## 6. Trilingual system (EN / 中 / 日)

One URL per language (since v27.9): [jekyll-polyglot](https://github.com/untra/polyglot) builds every page
three times from the same source, English at `/`, Chinese under `/zh/`, Japanese under `/ja/` (`_config.yml`:
`languages`, `default_lang`, `exclude_from_localization`). The navbar pill links to the same page in each language.

- **Notes (posts) are one file per language**, polyglot's own way: `_posts/<date>-<slug>.md` in English and the same
  file name under `_posts/zh/` and `_posts/ja/`, each with `lang:` and its own `title` and `description`; the same
  URL makes them one note (section 9). They carry no language blocks.
- **Pages and news items**: wrap each translatable string in `<span lang="en">…</span><span lang="zh">…</span><span lang="ja">…</span>`,
  or for Markdown blocks `<div lang="en" markdown="1">…</div>` (so Kramdown still renders inside).
- **One language per page**: `<html lang>` is the build's language (`site.active_lang`), and
  `_plugins/lang-blocks.rb` drops from `<body>` every element whose `lang` is another language, exactly the
  elements that `_sass/site/_utilities.scss` still hides as a guard (`:root:lang(en) [lang]:not([lang="en"])`, and zh/ja).
  So **never put a `lang` attribute on anything that must show in every language**; it disappears from the other two builds.
- **Front matter**: page titles/descriptions use parallel keys `title` / `title_zh` / `title_ja`
  and `description` / `description_zh` / `description_ja` (see `_pages/blog.md`); `metadata.liquid`
  puts the build's own pair into `<title>`, the description and OpenGraph (a note's own `title` is already the build's).
- **Links**: write site links as usual (`/blog/`); polyglot prefixes them with `/zh` or `/ja` in those builds,
  except paths in `exclude_from_localization` (`/assets/`, feeds). A link that must point at a *given* language
  (the pill, hreflang, canonical) goes inside `{% static_href %}href="..."{% endstatic_href %}`.
- **Search engines**: each page is canonical for itself and names the three versions plus `x-default` (the
  English root) with hreflang, in `<head>` and in `sitemap.xml`. After each deploy the workflow submits every
  sitemap URL to IndexNow (Bing and the engines that share its index); the key is the `.txt` file at the site root.
- **Feed**: jekyll-feed writes one feed per language build (`/feed.xml`, `/zh/feed.xml`, `/ja/feed.xml`), each
  with that language's notes, titles and summaries included.
- **Standard**: translation is *同义转换 not 机翻*. Keep paper titles, venue names (EMNLP, NAACL…),
  arXiv IDs, and field-standard terms (RLHF, reward model, agent…) in English; translate the
  surrounding prose naturally. CJK headings fall through Newsreader to the Noto Serif SC/JP subsets (section 13) via `:lang()`.

## 7. CV -> PDF pipeline

The CV is **not** the al-folio in-page CV (that machinery was removed in v24). It is a standalone
pipeline under `tools/cv/`:

- `tools/cv/cv.html` + `tools/cv/cv.css` are the source of the English CV: **one page**, A4, one typeface (Times New Roman at 11pt, a system font, so build on a machine that has it; the Chinese name in the header is a self-hosted three-glyph Noto Serif SC subset), black on white. The format follows written guidance (the CMU graduate resume guide, Harvard's resume handbook for PhD students, the one-page template most CS students use); the sources and what each one fixes are listed at the top of `cv.css`. What goes on the page is said in the comment at the top of `cv.html`'s body.
- `tools/cv/cv_zh.html` is the Chinese CV: the English one translated line for line, on the same `cv.css` (the few rules Chinese text needs are at its foot). It is never published, only built as an apply file. Change `cv.html` and `cv_zh.html` together. Its Chinese glyphs come from two Noto Serif SC subsets cut from the file's own characters: after editing its text run `python tools/cv/make_zh_fonts.py` (the check fails on a missing character).
- `tools/cv/build_cv.py` renders `cv.html` via headless Playwright Chromium to `assets/pdf/cv.pdf` (and the two apply files, English and Chinese, from the private config).
- Trying a change: `python tools/cv/build_cv.py --draft <dir outside the repo>` writes drafts there and replaces nothing; `python tools/cv/check_cv.py --draft <dir>` checks them.
- Rebuild after editing: `python tools/cv/build_cv.py`, then `python tools/cv/check_cv.py`. Commit the regenerated `assets/pdf/cv.pdf`.
- `check_cv.py` holds both CVs to the same format: one page, no text under 10pt, half an inch clear on every side, only the known fonts embedded, date ranges as `Sep 2024 – Present`, the sections in order, the two `[arXiv]` tags live links. A line that does not fit is cut or shortened; the type and the margins do not shrink to make room.
- `tools/` is excluded from the published site; only the built `assets/pdf/cv.pdf` ships.

## 8. Analytics — GoatCounter

Privacy-friendly, cookieless. `_config.yml` -> `goatcounter_username: battam1111` enables the
tracking snippet (`_includes/head.liquid`) and the footer counter
(`goatcounter_show_counter: true`, rendered in `_includes/footer.liquid`, filled in by `assets/js/site.js`). The footer number is
fetched client-side from `https://battam1111.goatcounter.com/counter/TOTAL.json` and inlined as
plain text (no widget border). Dashboard: https://battam1111.goatcounter.com/ . The counter is
**unique sessions** (same IP+UA within 8h = 1), not raw pageviews. Requires "Allow adding visitor
counts on your website" enabled in GoatCounter site settings. Since 2026-12-26 the total also contains the events of
the crayon line and the films (section 5): GoatCounter adds every path up, events included.

## 9. Content inventory (where each user-facing string lives)

| Surface | File(s) |
|---------|---------|
| Homepage first screen (role, affiliation, thesis, "now", Chinese platforms, photo) | `_pages/about.md` front matter. "now" is the owner's own direction, never the topic of the internship |
| What a search result shows, and a shared link | Search, English: `description` and `title_suffix` in `_config.yml`; Chinese and Japanese: `description_zh`, `search_title_zh` and their `_ja` in `_pages/about.md`. Under a shared link: `share_en`, `share_zh`, `share_ja` there. The card's picture carries the thesis: `assets/og/home.*.jpg` and `assets/img/og-card.png` are drawn again when it changes (`home_cards.py`, outside this repo) |
| Homepage selected papers, co-authored list, open source | `_pages/about.md` front matter (`papers`, `coauthored`, `open_source`); `finding` is the idea a paper turns on in plain words (what everyone assumed, what is true instead, what that makes possible), not its procedure, `note` the evidence with its links; a paper's figure is `assets/img/<name>.png`, rendered from the paper's own figure file at 1600px wide |
| Homepage acknowledgement | `_pages/about.md` body (trilingual `<div lang>` blocks) |
| Homepage section headings + Teaching & Service table | `_layouts/about.liquid` |
| Homepage essays | the posts that have a film: the one with `home_feature: true` comes first; the others follow, the newest first. Under each title, one picture out of the essay: `line` of its film in `_data/films.yml`, a scene or a quote, never a maxim |
| News timeline | `_news/*.md` (one file per item, inline trilingual spans): first what happened (`news__lead`), then which paper (`news__what`). Milestones only (papers, positions, awards); essays are not news |
| Essays (at `/blog/`, called Notes until 2026-12-26) | `_posts/<date>-<slug>.md` (English), `_posts/zh/` and `_posts/ja/` (same file name); figures `_includes/figs/<slug>/<name>.<lang>.html`, their styles `_sass/site/_essay-figs.scss`, `_note-figs.scss`; its share cards `assets/og/<slug>.{zh,en}.jpg` (1200x630, made with the film by the self-media window; the build fails without them) |
| Where a Japanese title may break | `_data/ja_titles.yml`, one line per essay: Safari does not find the phrases of a Japanese title itself. A new essay needs its line; without one `tools/check_site.py` stops the build |
| Films | `_data/films.yml`: title, character and length of each, and what its four files are; an essay in that list shows its film by itself, a paper or project links it with `film: <slug>` |
| Publications list | `_bibliography/papers.bib` (rendered by the scholar `bib.liquid` template) |
| Nav labels, UI strings | `_includes/header.liquid`, `footer.liquid`; the words of the line, the films and the essay pages, and who wrote an essay, in `_data/words.yml` |
| CV text | `tools/cv/cv.html` (then rebuild the PDF) |
| Site meta / SEO defaults | `_config.yml` (description/keywords), `_includes/metadata.liquid` |

## 10. Gotchas

- **al-folio `bust_css_cache` is broken** -> the build sets `asset_version` (section 3).
- **`bib.liquid` and `archive.liquid` look unused but are build-critical.** `bib.liquid` is bound
  via `_config.yml` `scholar.bibliography_template: bib` (renders every `{% bibliography %}` and
  the homepage Selected Publications). `archive.liquid` is the default layout the active
  `jekyll-archives-v2` plugin uses to generate the `/blog/:year/` pages. Neither has a
  `layout:` front-matter reference, so a naive "unused layout" grep will wrongly flag them.
- **`figure.liquid` is build-critical**: it renders the homepage headshot and every bibliography thumbnail.
- **Never put a `lang` attribute on anything that must show in all three languages** (section 6); the icons, the
  language links and the theme button carry none.
- **Header CSP** (`head.liquid`): `'self'`, GoatCounter, and jsDelivr only on a page with `chart: vega_lite:`. A new
  third-party script, style, image or font needs its origin added there, or the browser blocks it.
- **Publication badges** (Altmetric, Dimensions, Scholar and InspireHEP counts) are no longer rendered or loaded:
  no entry of `papers.bib` uses them, and their scripts and images would need CSP exceptions.
- **CRLF**: `.gitattributes` normalizes text to LF (`* text=auto eol=lf`). The repo is canonical-LF
  (correct for the Linux GHA runner). If you see "LF will be replaced by CRLF" on an old file,
  it is harmless; `git add --renormalize .` clears it.
- **Live `/` is edge-cached**: verify deploys against `/index.html`.

## 11. v28: the front end rebuilt (what went)

Removed with the new stylesheet: Bootstrap, MDB, Font Awesome (SCSS and webfonts), academicons, scholar-icons,
jQuery, the Bootstrap scripts, the Google Fonts link, MathJax, Masonry, medium-zoom, the progress bar, the ninja-keys
search tree (search was already off), every unused `*-setup.js`, distillpub, tikzjax, the pygments themes, and the
layouts and includes nothing rendered (distill, book-review, book-shelf, course, profiles, none, disqus, giscus,
newsletter, latest_posts, related_posts, projects, video). The "dormant capabilities" list of section 12 below is
history: those features would now have to be wired again on purpose, with their origins added to the CSP.

**v29 (2026-11-21)**: the notes went to one file per language with their figures as includes (they had been one
file with three language blocks and the figures pasted in by a script outside the repo); the homepage news lists the
notes by itself. Out went what nothing read any more: the gems jekyll-get-json, jekyll-jupyter-notebook, jekyll-tabs,
jekyll-toc, jekyll-twitter-plugin, jemoji, classifier-reborn, css_parser, feedjira, httparty and ostruct; the plugins
`details.rb`, `external-posts.rb`, `google-scholar-citations.rb`, `inspirehep-citations.rb` with `_data/citations.yml`;
about 40 `_config.yml` keys of removed al-folio features; every third-party library but the four vega ones. Checked by
building before and after: the same pages, the same body HTML and visible text, apart from the news items and the
Chinese and Japanese heading ids.

**v31 (2026-12-26)**: the crayon line (section 5), the colours of the films, "Notes" renamed "Essays". Out went the
featured-note card and the dated list of notes on the home page, the byline with year and tags at the head of a post,
the per-post `og_image`, `poster` and `kicker` keys, the old share card and its source, the timed redirect of the 404 page.

## 12. v24 cleanup (what was removed, what was deliberately kept)

A structural cleanup removed verified-dead al-folio demo material. Removed: the in-page CV
subsystem (`_layouts/cv.liquid` + `_includes/cv/*` + Einstein `_data/cv.yml`), the GitHub-repo
stats island (`_includes/repository/*` + `_data/repositories.yml`), orphan demo includes
(`audio`, `calendar`, `course_schedule`, `courses`), demo assets (`relativity.html`, a demo
`.mp3`, `grain.svg`), and a dead FontAwesome v4-shim SCSS cluster. The Einstein demo `_data`
files still read by `bib.liquid` (`citations`, `coauthors`, `venues`) were emptied to stubs.

**Deliberately kept as dormant-but-available capabilities** (until v28, see section 11) (gated behind `{% if %}`, zero runtime
cost until a page opts in): the Distill scientific-article layout, the chart/diagram/map setup
scripts (chartjs/echarts/plotly/vega/leaflet/mermaid/diff2html/pseudocode/tikzjax/typograms),
comment systems (disqus/giscus), and newsletter. A future technical Note can use any of them
without re-wiring. The empty `_projects` collection + `_pages/projects.md` (`nav: false`) are a
deliberate placeholder.

## 13. Fonts

Self-hosted, no Google Fonts connection. Latin: Inter (variable 400 to 700, upright and italic), Newsreader (weight
600 with its optical-size axis; headings), JetBrains Mono (code), each as a Latin and a Latin Extended WOFF2 with
`unicode-range`; the two the first screen needs are preloaded in `head.liquid`. Chinese and Japanese body text uses
the reader's system fonts. Chinese and Japanese **headings** use Noto Serif SC / JP at 600, cut per build to the
characters the headings, navigation, name, badges, and the titles of the essays and the films use:

- Sources: `tools/fontsrc/NotoSerifSC-SemiBold.ttf`, `NotoSerifJP-SemiBold.ttf` (static 600 instances of google/fonts'
  variable files, TrueType outlines). `tools/` is not published.
- `tools/fonts/subset_cjk.py _site` writes `_site/assets/fonts/noto-serif-sc-display.woff2` and
  `noto-serif-jp-display.woff2` (about 55 KB each). The deploy runs it after `jekyll build`, with
  `fonttools==4.56.0` and `brotli==1.1.0` (pinned in `deploy.yml`; the preview build cuts with the same versions).
- The preview build runs the same step. By hand: `pip install fonttools==4.56.0 brotli==1.1.0` once, then
  `python tools/fonts/subset_cjk.py <built site dir>`. Without this step the headings fall back to the system serif
  (Songti SC, Hiragino Mincho...), never to blank boxes; a character missing from the subset falls back the same way.

## 14. Private material

The design-history corpus (peer analysis, rebuild manual, adversarial design critiques) lives
**outside this repo** at `../03_private/90_archive/2026-05-23_homepage_rebuild/` (a local sibling dir, not
git-tracked here). It was previously published by accident; it must never return to this public
repo. The current working state lives in `../CONTINUATION.md`, and what each sibling folder holds in `../README.md`
(both outside this repo).

## 15. Names and where things go

Most names in this repo are not ours to choose. What fixes each of them:

- **Jekyll**: `_config.yml`, `_pages/`, `_posts/`, `_news/`, `_projects/`, `_includes/`, `_layouts/`, `_plugins/`,
  `_sass/`, `_data/`, `Gemfile`, `Gemfile.lock`. A note is `_posts/<YYYY-MM-DD>-<slug>.md`, with hyphens: Jekyll reads
  the date and the slug from the file name, and the slug is the note's address. Its Chinese and Japanese versions
  carry the same name under `_posts/zh/` and `_posts/ja/` (jekyll-polyglot).
- **jekyll-scholar**: `_bibliography/papers.bib`.
- **GitHub**: the repo's own name (`<user>.github.io` is what makes it the user site), `.github/workflows/`,
  `README.md`, `LICENSE`, `.gitattributes`, `.gitignore`.
- **Crawlers**: `robots.txt`, `sitemap.xml`, and `b7d3bf4ebb505c273f1876f024b317a2.txt` (the IndexNow key: the file
  has to carry the key as its name).
- **Readers' links**: everything under `assets/` is served at that path, and other sites link to some of it
  (`assets/pdf/cv.pdf`, `assets/img/og-card.png`, the films under `assets/video/`). A file there keeps its name once
  it has been live: `og-card.png` was the share card of every page until 2026-12-26 and now holds the home page's card. The figures of a note live in `_includes/figs/<the note's slug>/`, named after the note.

What is ours to name is `tools/`, which is not published: lower-case words joined by underscores, one folder per
job, no version numbers in a name (the history is in git).

- `tools/cv/`: the CV sources, its build and its check (section 7).
- `tools/fonts/`: the fonts the tools themselves load, and `subset_cjk.py`, which cuts the heading fonts (section 13).
- `tools/fontsrc/`: the font sources `subset_cjk.py` reads.
- `tools/check_site.py`: at the top of `tools/`, because the deploy runs it on the whole built site.

A new program goes into the folder of the job it does, or into a new folder named for a new job. Dated working
material, drafts, screenshots and anything with contact details do not come into this repo at all (section 14).
