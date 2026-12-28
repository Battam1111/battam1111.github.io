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
  -> tools/finish.py cuts the fonts to what the pages use, writes the stylesheet into each page and makes the small covers
     of the films (sections 13 and 16)
  -> tools/check_site.py fails the build on what has been live before: an empty link, a wrong-way opening quote, what
     makes a page slow, and three more (they are listed at its top)
  -> JamesIves/github-pages-deploy-action publishes _site/ to the gh-pages branch
  -> GitHub Pages serves gh-pages at https://battam1111.github.io
```

Watch a run: `gh run watch --exit-status <id>`. The **Deploy** step occasionally fails on a
GitHub Pages auth hiccup; re-run with `gh run rerun <id> --failed`. Push over HTTPS, not SSH
(SSH is flaky here): `git push https://github.com/Battam1111/battam1111.github.io.git main`.

The live `/` URL is **Fastly-cached**; to confirm a fresh deploy, fetch `/index.html` (bypasses
the `/` edge cache) or append a cache-buster query. The site is live once its page says
`<meta name="version" content="<first 8 characters of the commit>">` (about 80 s after the push); the run's last step,
IndexNow, waits for that same mark and then tells the search engines, so do not wait for the run to finish.

The empty-link check is there because of what happened: from 2026-11-25 to 2026-12-07 the four first-screen links
(email, Scholar, GitHub, X) were live as `mailto:`, `https://github.com/` and so on, because the template read keys
that `_config.yml` did not have. The preview build runs the same check, so it shows there first.

The same step looks for an opening quote turned the wrong way. kramdown makes a straight `"` curly by what stands
before it, and after Chinese or Japanese text it chooses the closing mark: `，"When` came out as `，”When` in the
Chinese and Japanese versions of one note, live from 2026-11-04 to 2026-12-10. In a Chinese or Japanese note, type
the curly marks (“ ”) yourself around every quotation, in whatever letters.

## 3. Versions (automatic)

Nothing to bump by hand. GitHub Pages lets a browser keep a file for ten minutes, so whatever is loaded beside a page has
its content in its address:

- scripts and pictures: `bust_file_cache` (a hash of the file);
- the fonts: a hash of the cut file in its name, `figs.css`: a hash of it in its link, both from `tools/finish.py`;
- the stylesheet is inside the page.

`.github/workflows/deploy.yml` writes `asset_version: <commit id>` into `_version.yml` and builds with
`--config _config.yml,_version.yml`; `head.liquid` puts it into `<meta name="version">`, which says which build is live.
(al-folio's own `bust_css_cache` is broken in this setup: it hashes the pre-Sass source and always emits an empty MD5.)

## 4. The custom layer (hand-built; never treat as al-folio cruft)

These files are the actual craft. Everything else is largely vanilla al-folio.

| File | What it is |
|------|-----------|
| `_sass/site/*.scss` | The whole stylesheet, in cascade layers (section 5): design tokens (colour, type, spacing, motion), base typography, the header and phone menu, the components (dated rows, publication entries, filter, copy and back-to-top buttons, footer), the pages (home, publications, an essay), the crayon line and what stands on it (`_line.scss`: the line of the home page, the characters, the list of essays, the head and foot of an essay, the screening room, the 404 page), the two instruments (`_viz.scss`) and all motion (`_motion.scss`). |
| `assets/js/site.js` | Every behaviour of the site, no library: theme button (system / light / dark, with the circular reveal), phone menu, publication panels (Abs / Bib), copy buttons, back to top, the contents rail of a post, footer visit counter (asked for only when the reader comes near the foot). Theme detection itself is the inline script in `head.liquid` (runs before the CSS, so no flash). |
| `assets/js/line.js`, `_includes/line.liquid`, `films.liquid`, `_data/words.yml`, `_data/films.yml` | The crayon line that runs through the site, no library: the dot under the first screen that learns in the reader's browser, one character per essay, the films opened in place (section 5, "The crayon line"). |
| `assets/js/crayon.js`, `_sass/site/_crayon-inks.scss` | How everything here is drawn: the crayon, its shader, the pen, the person, the blue dot and the thirteen characters; and the twelve colours, light and dark (`--ck-*`). Neither is written here. Their source is the repo `Battam1111/WonkyCrayon`, which the films are drawn with too; `bundle.py` there puts both files together, so a change is made there and brought over whole: `python bundle.py <here>/assets/js/crayon.js <here>/_sass/site/_crayon-inks.scss ':root[data-theme="dark"], .cinema'` (the screening room, `.cinema`, is dark in either theme). |
| `assets/js/figs.js`, `_includes/figs/` | The figures of the essays. A figure is ordinary HTML with its words and its data in it, laid out by the browser; `figs.js` goes over its shapes in crayon. A chart is no exception (`.ch` in `_note-figs.scss`): places are written in the units of the chart and the stylesheet makes percentages of them, so it needs no library and no redrawing (until 2026-12-27 two charts loaded 835 KB of Vega). |
| `assets/js/bibsearch.js` | The Publications filter and the year chart built from the entries on the page. |
| `assets/js/count.js` | GoatCounter's own script, unchanged, served from here (section 8). |
| `tools/finish.py` | What is done to the built site at every build so that it opens quickly: the fonts and the styles of each page, the small covers of the films (sections 13 and 16). |
| `_includes/icons/*.svg`, `_plugins/icons.rb` | Inline SVG icons. Templates include them directly; the plugin swaps the `<i class="fa-...">` / `<i class="ai ai-...">` markup that the content files and jekyll-socials still write for the same SVGs. A new icon class needs a line in `SiteIcons::ICONS`. |
| `tools/fontsrc/` | The fonts, whole; each build cuts its own from them into `assets/fonts/` (section 13). Licences in `assets/LICENSES.md`. |
| `_layouts/about.liquid` | Custom homepage (v30, the line since v31). First screen: two columns, the words at the left (name, role, thesis, "now", the links, the affiliation as small print) and the portrait at the right, as tall as the words (280px wide on a wide screen, 256px on a low one); right under both the crayon line with the sentence that says what it is, all of it on one laptop screen, down to a window 662px high. Below 880px the portrait stands beside the name alone (40% of the screen, up to 220px) and the rest runs under them. Then Selected papers (first-author papers only, each with the paper's own Figure 1, never a redrawn one, a plain sentence on what it found and the evidence under it), the co-authored list and the acknowledgement (no paragraph ties the papers together: the owner chose on 2026-11-25 to let the cards stand on their own), News (milestones from `_news`) beside Open source, Essays (those with a film, each by its character, straight from the posts, and under them how they are drawn, with the way to the WonkyCrayon repo), **Teaching & Service**, teaching beside reviewing, and contact. The two pairs are equal columns that start and end on the same lines however long either list is (News shows as many items as the other list is tall). News and Open source stand before the essays since 2026-12-28: somebody hiring looks for the code first, and found it four screens down. Every word comes from `_pages/about.md`. Not the stock al-folio about layout. |
| `_layouts/page.liquid`, `_layouts/post.liquid` | A page with a trilingual `<h1>`; an essay: its title and its character standing on the line, the text, two more essays to read and who wrote it (`essay-*.liquid`, `cast-cell.liquid`). The `single-post` class keeps the essay's styles off the homepage. |
| `_includes/head.liquid` | The content security policy, the theme before anything is drawn, the version of the build, the rules by which the next page is made ready (section 16), per-language canonical and hreflang links. |
| `_includes/header.liquid` | Navbar with always-render brand (mobile drawer fix) + trilingual nav + the EN/中/日 language pill (links to this page in each language). |
| `_includes/footer.liquid` | Trilingual footer + the GoatCounter visit counter (the number is fetched by `site.js`). |
| `_includes/metadata.liquid` | SEO: absolute-URL OpenGraph, `summary_large_image` Twitter card, a share card found by the page's name (`assets/og/<slug>.<lang>.jpg`), homepage **Person** JSON-LD (affiliation/alumniOf/jobTitle/knowsAbout/sameAs), per-page and per-language titles and descriptions. |
| `_plugins/read-time.rb` | The minutes an essay takes to read, counted before anything is rendered, so every page shows the same number. |
| `_plugins/lang-blocks.rb` | Keeps only the build's own language in each page and in each post body (section 6). |
| `sitemap.xml` | Every page in every language, each entry naming all versions with hreflang (replaces jekyll-sitemap). The build also serves it as `pages.xml`, and as the plain list `pages.txt`: Google never managed to read `/sitemap.xml` here (`tools/addresses.py`). |
| `tools/moved.tsv` | The addresses this site once had and where their content is now, one per line; the build makes a page at each that leads there (`tools/addresses.py`). Give a page another address, or take one away: add a line. |
| `tools/short.tsv` | The short addresses, `battam1111.github.io/<name>`, for where a link has to be typed: each opens its page in the reader's own language (`tools/addresses.py`), or a file, or a page elsewhere. A film with an essay needs one, and the build stops without it; a film that leads elsewhere has one under its own name (`/c3`, `/vmaxrl`). |
| `tools/cv/` | The CV->PDF pipeline (see section 7). Source, run manually; not part of the Jekyll build. |
| `_data/socials.yml` | Email, ORCID, Scholar, GitHub, X. |
| `_bibliography/papers.bib` | Real publications. |
| `_news/*.md`, `_posts/*.md`, `_pages/{about,blog,publications,404}.md` | Real content. |

## 5. The stylesheet

Two SCSS files have Jekyll front matter, so Jekyll compiles those two: `assets/css/main.scss`, which after the build is
written into every page (section 16), and `assets/css/figs.scss`, the drawings of the essays, which only an essay loads.
`main.scss` `@use`s the partials of `_sass/site/`; `_order.scss` comes first and fixes the order of the CSS cascade layers:
`@layer reset, tokens, base, layout, components, pages, motion, utilities;` Each partial wraps its rules in one of them, so
a later layer wins regardless of selector weight, and nothing needs `!important` (the print and reduced-motion
blocks are the only exceptions). Styles that are not in a layer (all of `figs.scss`: `_note-figs.scss`,
`_essay-figs.scss`, `_crayon-figs.scss`; and `_frame-figs.scss`, what a figure is set in) beat every layer: that is how the
figures of the essays keep their own look.

- Colours, fonts, sizes and spacing are custom properties in `_tokens.scss` (light on `:root`, dark on
  `:root[data-theme="dark"]`); components use only the variables. Light is paper, dark is the blackboard of the films;
  the drawings use the same twelve crayons as the films (`--ck-*`, in `_crayon-inks.scss`). Accent colour (blue): links, the current
  navigation item, focus, a few marks. Second colour (`--hot`, the orange of the films): the two bold words of the
  thesis and the warm parts of the figures, nothing else. Contrast: `--ink` and `--ink-2` at least 7:1 on `--bg` and `--surface`, `--ink-3` and links
  at least 4.5:1.
- Chinese and Japanese pages (`:root:lang(zh|ja)`) get a narrower measure (38em), more leading (1.85), their own
  system sans stack after Inter, strict line breaking, and are never slanted (`font-synthesis-style: none` on
  `em`/`i`/`cite`: Latin titles inside keep Inter's real italic, CJK glyphs stay upright).
- `font-variant-numeric: tabular-nums` is safe on a sentence with a number in it: as Inter comes, that feature also widens
  the space, the hyphen and the brackets ("two - digit"), so `tools/finish.py` leaves it to the ten figures.
- jekyll-minifier's CSS compression is off (`_config.yml`): cssminify2 strips the spaces `calc()` and `clamp()` need
  around `+`; Sass's `style: compressed` already minifies.
- The home page's one-paragraph thesis is the `thesis` field of the front matter of `_pages/about.md` (three
  languages in one string): set in the display face, its bold words in `--hot`, its pieces (`thesis-line`) kept whole where the line wraps. Its Chinese and Japanese characters come
  from the heading subset, so `thesis` is in the class list of `tools/finish.py`.
- Lines are few on purpose: a hairline opens each section of the home page and each year of the Publications
  page; rows and entries inside are separated by space alone.

### Motion (`_sass/site/_motion.scss`)

Everything that moves is an addition: an older browser, "reduce motion" and print get the same page standing
still. Only the theme reveal involves a script. Words never fade in: until 2026-12-27 the first screen and each section
did, which hid what had already come and kept a layer of its own for every section (section 16).

- Between pages and between languages: the browser's cross-document view transition (`@view-transition`). The page
  body (`.site-main`) is its own layer, leaving before the new one arrives, both of them quickly; the top bar belongs to
  the root layer and looks still.
- Theme button: when the colours really change, `site.js` starts a same-document view transition and the new theme
  opens as a circle from the button (`data-theme-switch` on `<html>` while it runs).
- On scroll (`animation-timeline: scroll()`, inside `@supports`): the top bar is bare at the top of a page and gains its
  backing and hairline over the first 72px; a post shows reading progress along the bar's lower edge.
- The character of an essay glides from the list to the head of the essay and back (`line.js` names the canvas `who` for
  the length of the transition). The drawings move by themselves only once, when they have come into view and the
  scrolling has stopped, and again when they are pointed at; the dot of the home page lives while it is in view and
  rests when it has learned. The mark in the top bar blinks five times and then only when it is pointed at.
- Keyframes name only a "from" state and fill backwards, so nothing keeps a transform (and with it a stacking
  context) after it has arrived.
- A drawing far down the page is drawn when the reader comes near it: scroll through a page before taking a full-page
  screenshot of it.

### The crayon line (`assets/js/line.js`, `_sass/site/_line.scss`)

One line of crayon runs through the site: the line is the environment, and everything drawn stands on it.

- The script has two parts: the small environment and its learner (Sarsa(λ) with tile coding, the mountain car of Sutton
  and Barto on any ground), and what the drawings do on a page. It looks for its own markup (`data-env`, `data-who`,
  `data-line`, `data-film`) and does nothing without it. The crayon and the characters (2D shapes turned into crayon by
  one WebGL shader; without WebGL they are shown flat) come before it in `crayon.js`, which is a file of its own because
  it seldom changes: a reader who has been here before does not fetch it again whenever `line.js` does.
- **The line plays by itself.** Everything on it is drawn once: the ground in four trembles, the dot in seven poses, the
  person at the flag, the coin, the crayon, each a small picture. The way of the dot is worked out two seconds ahead, one
  position every 1/30 s (`shots`), and handed to the browser as an animation of `transform`, which its compositor plays
  whatever the page is busy with. The script wakes ten times a second to add to it, to learn a little and to change the
  words, and sleeps once the dot has learned (the last 20 tries all got there). With a coin on the way it practises until
  the dot rests: a coin that is dropped after it has learned is only ever found by practising. No piece of this holds the
  page for long: the first pictures are drawn one after another, the ground first, and a slice of learning stops after
  8 ms and goes on behind whatever is waiting (`first`, `drill`). Only a ground being redrawn and a hand on the crayon
  are drawn frame by frame (`follow`). A game takes the canvas under it, and `.env__live`, the
  layer with the pictures, is put away for as long.
- Three things that bring the work back to the main thread, each found the hard way: an animation on an element that is
  not shown, one on a shape inside an SVG, and two at once on the same property of one element. If the saving is gone,
  record a trace with `blink.animations` and read `compositeFailed`.
- An essay gets its character from its film (`who` in `_data/films.yml`), or from `character:` in its front matter when
  it has no film. The characters are `CAST` in `crayon.js`; a new essay needs a new one, drawn in the WonkyCrayon repo.
- The words under the line and the line's status are in `_data/words.yml`; the line can be put into an essay as a figure
  with `{% include line.liquid figure=true %}`.
- A film opens in place, with all the others under it (`_includes/films.liquid` writes the list into every page). Its
  address on this site is `<any page>#film=<slug>`; a ground the reader drew is `/#ground=<65 letters>`.
- What readers do with it is counted once per page view as GoatCounter events: `line-draw`, `line-redraw`, `line-coin`,
  `line-share`, `film-<slug>`; the games add `play-<game>`.
- With "reduce motion" nothing moves: the dot learns out of sight and then stands where its last try got it, which is the
  flag unless there is a coin on the way.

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
  trained pupil, `#rules=` a room and its rules, `#sums=` eight times (the owner's own, whom every other reader
  races, are `MINE` in `sums.js`).
- Counted as GoatCounter events, once per page view: `play-<game>`, and a few more per game (`tell(` in its file). Nothing
  about the player is recorded.
- A browser with "reduce motion" plays them too: the hops go, the moves stay.
- Nothing runs before it has been read: a game that starts a clock waits for its "Begin", the second sentence of a pair
  comes a moment after the first, and the buttons at the end sleep for 1.8 s after a last tap on the pads.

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
counting script (`_includes/scripts.liquid`) and the footer counter
(`goatcounter_show_counter: true`, rendered in `_includes/footer.liquid`, filled in by `assets/js/site.js`). The script is
GoatCounter's own, unchanged, served from here (`assets/js/count.js`): the address it usually comes from, `gc.zgo.at`,
answered 4 of 34 probes in mainland China on 2026-12-26, and a page does not count as loaded until every script on it has
come. The receiving end stays compatible with it (https://www.goatcounter.com/help/countjs-host). The footer number is
fetched client-side from `https://battam1111.goatcounter.com/counter/TOTAL.json` and inlined as
plain text (no widget border). Dashboard: https://battam1111.goatcounter.com/ . The counter is
**unique sessions** (same IP+UA within 8h = 1), not raw pageviews. Requires "Allow adding visitor
counts on your website" enabled in GoatCounter site settings. Since 2026-12-26 the total also contains the events of
the crayon line and the films (section 5): GoatCounter adds every path up, events included.

**Where readers come from.** The apps of most platforms do not say, so the link does: put `?ref=x` behind any address
of the site (before a `#`), with a word of its own for each platform. `site.js` counts it once, as the event `from-x`, and
takes it out of the address bar, so that it does not travel on with a link the reader shares. Page counts are not split by
it (`count.js` counts under the canonical address). Who comes by a short address is counted under its name (`from-smart`).

## 9. Content inventory (where each user-facing string lives)

| Surface | File(s) |
|---------|---------|
| Homepage first screen (role, affiliation, thesis, "now", Chinese platforms, photo) | `_pages/about.md` front matter. "now" is the owner's own direction, never the topic of the internship |
| What a search result shows, and a shared link | Search, English: `description` and `title_suffix` in `_config.yml`; Chinese and Japanese: `description_zh`, `search_title_zh` and their `_ja` in `_pages/about.md`. Under a shared link: `share_en`, `share_zh`, `share_ja` there. The card's picture carries the thesis: `assets/og/home.*.jpg` and `assets/img/og-card.png` are drawn again when it changes (`home_cards.py`, outside this repo) |
| Homepage selected papers, co-authored list, open source | `_pages/about.md` front matter (`papers`, `coauthored`, `open_source`); `finding` is the idea a paper turns on in plain words (what everyone assumed, what is true instead, what that makes possible), not its procedure, `note` the evidence with its links; a paper's figure is `assets/img/<name>.png`, rendered from the paper's own figure file at 1600px wide |
| Homepage acknowledgement | `_pages/about.md` body (trilingual `<div lang>` blocks) |
| Homepage section headings + Teaching & Service table | `_layouts/about.liquid` |
| Homepage essays | the posts that have a film: the one with `home_feature: true` comes first; the others follow, the newest first. Under each title, one picture out of the essay: `line` of its film in `_data/films.yml`, a scene or a quote, never a maxim |
| News timeline | `_news/*.md` (one file per item, inline trilingual spans): first what happened (`news__lead`), then which paper (`news__what`). Milestones only (papers, positions, awards); essays are not news. How many the home page shows is not set anywhere: as many whole items as Open source is tall, the first five when nothing stands beside it (`_sass/site/_pages.scss`, `.home-two`); `announcements.limit` in `_pages/about.md` is how many there are to choose from |
| Essays (at `/blog/`, called Notes until 2026-12-26) | `_posts/<date>-<slug>.md` (English), `_posts/zh/` and `_posts/ja/` (same file name); figures `_includes/figs/<slug>/<name>.<lang>.html`, or a single `<name>.html` that picks its words by `page.lang` when the numbers in it are the same in all three (the two charts of Crooked Environments), their styles `_sass/site/_essay-figs.scss`, `_note-figs.scss`; its share cards `assets/og/<slug>.{zh,en}.jpg` (1200x630, made with the film by the self-media window; the build fails without them) |
| Where the title of an essay may break | `_data/title_breaks.yml`. Japanese: a line for every essay, because Safari does not find the phrases of a Japanese title itself. Chinese: a line for a title with more than eight characters in a row, which a phone would break at its last one. Without the line it needs, `tools/check_site.py` stops the build |
| Which essay comes first under "Read next" | `read_next: <slug>` in the front matter of an essay that ends by naming the one it goes on in; the others show the two before them |
| Films | `_data/films.yml`: title, character and length of each, and what its four files are; an essay in that list shows its film by itself, a paper or project links it with `film: <slug>`. The cover carries the title, as it does wherever the film is posted: a new title means a new cover (`assets/video/<slug>/{zh,en}.jpg`), whose small sizes the build makes (section 16) |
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
- **Header CSP** (`head.liquid`): `'self'`, and GoatCounter for the count and the footer number. Nothing else is loaded
  from anywhere else, and `tools/check_site.py` stops a build whose pages ask for a script of somebody else's server.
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

**v32 (2026-12-27)**: a site that does not stutter and opens at once (section 16). Out went Vega and its three companions
with `vega-setup.js`, the `third_party_libraries` of `_config.yml` and the CSP exception for them, the script
in `tools/fonts/` that cut the headings' fonts (`tools/finish.py` does its work and more), the entrance of the first screen, the sections that arrived on scroll, and
the frosted glass of the top bar.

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

Self-hosted, no Google Fonts connection, and cut at every build to what the built pages really use (247 KB for the English
home page before, about 65 after). Latin: Inter (upright 400 to 650, italic 400), Newsreader (weight 600, optical sizes 18
to 60; headings), JetBrains Mono (code, without its ligatures), each with a second file for letters outside Latin-1, which
is only made when a page has such a letter. Chinese and Japanese body text uses the reader's system fonts. Chinese and
Japanese **headings** use Noto Serif SC / JP at 600, cut to the characters of the headings, the navigation, the name, the
badges, and the titles of the essays and the films, in up to three files each (the name; the rest of the home page; all
other headings), of which a page fetches only those it needs.

- The whole faces are in `tools/fontsrc/` (Noto as static 600 instances of google/fonts' variable files, TrueType
  outlines). `tools/` is not published, so without the next step the text is in the reader's own faces (Songti SC on a
  Mac, Microsoft YaHei on Windows...), never in blank boxes; a character missing from a cut falls back the same way.
- `tools/finish.py _site` cuts them, names each file after its content, and writes the names into the pages. The files
  carry no time of the build, so a deploy that changes no letter leaves the names as they are. The preview
  and the deploy both run it after `jekyll build`, with `fonttools==4.56.0`, `brotli==1.1.0` and, for the covers of the
  films (section 16), `pillow==12.2.0` (pinned in `deploy.yml`).
- A new weight, a heavier italic or a smaller optical size in the stylesheet has to be let through in `LATIN` there: what
  is not kept is shown at the nearest one that is.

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
  `README.md`, `LICENSE.md`, `.gitattributes`, `.gitignore`. GitHub labels the whole repo with the license whose bare text
  it finds at the top, so the MIT text of al-folio is in `LICENSES/` (until 2026-12-27 it stood at the top, and
  everything here passed for MIT); `LICENSE.md` says which files are under which license. Whatever is added from somebody
  else goes into `assets/LICENSES.md`; the notice at the head of our scripts is put there by `tools/finish.py`.
- **Crawlers**: `robots.txt`, `sitemap.xml`, its copies `pages.xml` and `pages.txt` (the names given to Google), and
  `b7d3bf4ebb505c273f1876f024b317a2.txt` (the IndexNow key: the file has to carry the key as its name).
- **Old addresses**: every address in `tools/moved.tsv`. Search engines and assistants keep old copies for months.
- **Short addresses**: every name in `tools/short.tsv` that has been given out. People have it in films, posts and notes.
- **Readers' links**: everything under `assets/` is served at that path, and other sites link to some of it
  (`assets/pdf/cv.pdf`, `assets/img/og-card.png`, the films under `assets/video/`). A file there keeps its name once
  it has been live: `og-card.png` was the share card of every page until 2026-12-26 and now holds the home page's card. The figures of a note live in `_includes/figs/<the note's slug>/`, named after the note.

What is ours to name is `tools/`, which is not published: lower-case words joined by underscores, one folder per
job, no version numbers in a name (the history is in git).

- `tools/cv/`: the CV sources, its build and its check (section 7).
- `tools/fonts/`: the fonts the CV is set in.
- `tools/fontsrc/`: the whole faces of the site, which `finish.py` cuts (section 13).
- `tools/finish.py`, `tools/check_site.py`: at the top of `tools/`, because the deploy runs them on the whole built site.

A new program goes into the folder of the job it does, or into a new folder named for a new job. Dated working
material, drafts, screenshots and anything with contact details do not come into this repo at all (section 14).

## 16. Speed

By 2026-12-26 the home page had become a little sluggish. What was found, what is done about it, and what keeps it so.
`tools/check_site.py` (its sixth fault) stops a build that brings most of it back.

**While it is open.** A page that rests should cost nothing, and what moves should not need the page.

- What moves on and on is an animation of `transform` or `opacity` that the browser's compositor plays by itself (section
  5, "The crayon line"). It does not stop when the page is busy, and it goes at the pace of the screen.
- No animation without an end in a stylesheet: a mark of 22 pixels blinking in the top bar cost every page a tenth of a
  processor for as long as it was open.
- Nothing is tied to the scroll that has to be worked out again for every frame: no blur of what lies behind, no arrival
  of sections. While the page scrolls the drawings hold still.
- A drawing more than 900px away from the window is not drawn yet.

**When it opens.** The first answer of a server carries about 14 KB; what is in it is on the screen after one round trip,
and every further one takes a tenth of a second or more from far away.

- `tools/finish.py` writes into the head of each page the part of the stylesheet its first screens need, and the part only a
  script can call for (an open film, a game) at its end. The styles of the drawings come with the first drawing.
- The first screen is laid out alone and the rest a moment later: to set a whole Chinese page in type takes longer than
  everything else together, a fifth of a second on a laptop. `data-first` on `<html>` says so (`head.liquid`; not for a
  link into the page, a reload or the way back), `_base.scss` says what waits (`content-visibility`), and `site.js` lays
  it out piece by piece once the type is there, then takes the attribute away and tells whoever has measured the page
  (`laidout`). What a script measures at the start must not lie in a part that waits, or it is laid out then and there.
- What stands behind our own faces until they have come is, on Windows, the one the text is set in anyway: a second and a
  third Chinese face, opened only for a heading and a small label, cost as much again.
- The two faces of the first screen are asked for with the page; every face is cut to the letters in use (section 13).
- The portrait goes first (`fetchpriority`); a film shows a cover of the size it is shown at (`<name>-180.webp`,
  `-540.webp`), which `tools/finish.py` makes of the whole one at every build, so the two cannot differ.
- No script holds up anything, none comes from elsewhere, and the line starts as soon as its first strokes are done.
- The page behind a link is made ready while the pointer rests on it or the finger goes down (`speculationrules`).

**Measuring.** On a laptop with an integrated graphics chip, at the width people use, old and new taking turns: one reading
alone says nothing, the machine is never idle. Read the processor time of the browser's processes only without the
slow-down switch of the developer tools, which uses a core by itself, and take a page with nothing on it as the floor.
A browser without a screen has a window about a hundred pixels shorter than the page it is asked to show, and what moves
in the part that does not fit is counted as frames dropped: make the window larger first (`Browser.setWindowBounds`).
And see that a page told to scroll has scrolled.
