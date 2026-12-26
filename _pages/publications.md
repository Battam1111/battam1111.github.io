---
layout: page
permalink: /publications/
title: Publications
title_zh: 论文
title_ja: 論文
description: "All of Yanjun Chen's papers, peer-reviewed and preprints, on RL environments, reward models, credit assignment, and reinforcement learning."
description_zh: 陈彦筠的全部论文，正式发表的和预印本都在，方向是 RL 环境、reward model、credit assignment 和强化学习。
description_ja: 陳彦筠の全論文。査読論文とプレプリント。RL 環境、reward model、credit assignment、強化学習について。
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
