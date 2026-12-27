# Third-party assets

Everything else under `assets/` is the site's own, and not free for every use: its terms are in
[LICENSE.md](https://github.com/Battam1111/battam1111.github.io/blob/main/LICENSE.md) of the repository.

## Fonts (`assets/fonts/`)

All under the SIL Open Font License 1.1 (https://openfontlicense.org). The files below are in `tools/fontsrc/`, the Latin
ones as served by Google Fonts (2026-11). The published ones are cut from them at every build by `tools/finish.py`, to the
characters, weights and sizes the pages use, and carry a hash of their content in their names.

| File | Font | Copyright |
|------|------|-----------|
| `inter-latin.woff2`, `inter-latin-ext.woff2`, `inter-italic-latin.woff2`, `inter-italic-latin-ext.woff2` | Inter 4.001 (variable weight, upright and italic) | Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter) |
| `newsreader-latin.woff2`, `newsreader-latin-ext.woff2` | Newsreader 1.003 (optical-size axis kept, weight fixed at 600 with fontTools' instancer) | Copyright 2020 The Newsreader Project Authors (https://github.com/productiontype/Newsreader) |
| `jetbrains-mono-latin.woff2`, `jetbrains-mono-latin-ext.woff2` | JetBrains Mono 2.211 (weights 400 and 500) | Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono) |
| `NotoSerifSC-SemiBold.ttf`, `NotoSerifJP-SemiBold.ttf` (published as `noto-serif-sc-display-*`, `noto-serif-jp-display-*`) | Noto Serif SC and Noto Serif JP 2.003, weight 600 | (c) 2017-2024 Adobe (http://www.adobe.com/); from google/fonts `ofl/notoserifsc`, `ofl/notoserifjp` |

The CV is set in cuts of the same Noto Serif SC (`tools/fonts/`), under the same license.

The modified versions (subsets, a fixed weight) carry the original names only as the files' internal names; the
site declares them as "Noto Serif SC Display" and "Noto Serif JP Display".

## Scripts

| File | What | License |
|------|------|---------|
| `js/count.js` | GoatCounter's counting script (https://www.goatcounter.com), as served from https://gc.zgo.at/count.js on 2026-12-26; its receiving end stays compatible with it (https://www.goatcounter.com/help/countjs-host) | ISC |

## Icons (`_includes/icons/`, inlined into the pages)

- Brand marks (`google-scholar`, `github`, `x`, `orcid`, `xiaohongshu`, `bilibili`, `zhihu`, `wechat`): Simple Icons
  15.22.0 (https://simpleicons.org), CC0 1.0. The marks themselves remain trademarks of their owners.
- Line icons (`mail`, `location`, `cv`, `rss`, `sun`, `moon`, `auto`, `menu`, `close`, `search`, `calendar`,
  `hashtag`, `tag`, `copy`, `check`, `arrow-up`, `info`): drawn for this site, under the terms of its code (LICENSE.md).
