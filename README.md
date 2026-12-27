# Yanjun Chen: Academic Homepage

Source for **[battam1111.github.io](https://battam1111.github.io)**. A heavily customized fork of
[al-folio](https://github.com/alshedivat/al-folio) (Jekyll), iterated across 20+ versions.

> **Working on this repo? Read [DEVELOPMENT.md](DEVELOPMENT.md) first.** It is the architecture map:
> the custom layer, the no-local-build constraint, the deploy + cache-bust ritual, the trilingual
> system, the CV pipeline, and the build-critical traps. This README is just the front door.
> (Both files are excluded from the published site.)

## Quick facts

- **Build before pushing.** There is no Ruby/Jekyll on the dev machine; a real build of the working tree is
  made off the machine before a push (DEVELOPMENT.md §1). Gem versions are pinned by `Gemfile.lock`.
- **Deploy:** push to `main` -> `.github/workflows/deploy.yml` builds Jekyll on an Ubuntu runner ->
  publishes `_site/` to the `gh-pages` branch -> GitHub Pages serves it. Push over HTTPS.
- **Cache-bust:** automatic; the deploy passes the commit id as the stylesheet version. See DEVELOPMENT.md §3.
- **Trilingual** EN / 中 / 日, one URL per language (`/`, `/zh/`, `/ja/`); the navbar pill links between them. See DEVELOPMENT.md §6.

## Where the content lives

| Surface | File(s) |
|---------|---------|
| Homepage bio / research | `_pages/about.md` |
| Homepage sections + Teaching & Service | `_layouts/about.liquid` |
| News timeline | `_news/*.md` |
| Essays (`/blog/`) | `_posts/*.md` |
| Publications | `_bibliography/papers.bib` |
| CV (source) | `tools/cv/cv.html` (+ `python tools/cv/build_cv.py` rebuilds `assets/pdf/cv.pdf`) |
| Site config | `_config.yml` |
| Stylesheet, drawings | `_sass/site/*.scss`, `assets/js/line.js`; `assets/js/crayon.js` comes whole from [WonkyCrayon](https://github.com/Battam1111/WonkyCrayon) |

The full content inventory and the where-each-string-lives table are in DEVELOPMENT.md §9.

## License

© 2026 Yanjun Chen, except for the theme and what others made. [LICENSE.md](LICENSE.md) says which files are under which
license; in short:

- **The al-folio theme:** MIT, as it came.
- **The code written for this site**, the crayon drawing included:
  [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0). Read it, learn from it, use it
  for anything that is not commercial, and keep its notice with it.
- **The drawings, the characters, the films and the essays:**
  [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/). Share them whole, with my name, unchanged, and not
  for money.
- **The name** Wonky Crayon (歪蜡笔), my portrait and my CV are not licensed.
