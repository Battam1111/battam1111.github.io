---
layout: page
permalink: /publications/
title: Publications
title_zh: 论文
title_ja: 論文
description: "Complete list of Yanjun Chen's papers: peer-reviewed publications and preprints on training environments, reward models, credit assignment, and reinforcement learning."
description_zh: 陈彦筠的论文完整列表：训练环境、reward model、credit assignment 与强化学习方向，含经同行评议的发表与预印本。
description_ja: 陳彦筠の論文一覧：訓練環境、reward model、credit assignment、強化学習をめぐる査読論文とプレプリント。
nav: true
nav_order: 2
---

<!-- _pages/publications.md -->

<!-- Bibsearch Feature -->

{% include bib_search.liquid %}

## <span lang="en">Peer-reviewed</span><span lang="zh">同行评议论文</span><span lang="ja">査読論文</span>

<div class="publications">

{% bibliography --query @*[pub_type=peer_reviewed] %}

</div>

## <span lang="en">Preprints</span><span lang="zh">预印本</span><span lang="ja">プレプリント</span>

<div class="publications">

{% bibliography --query @*[pub_type=preprint] %}

</div>
