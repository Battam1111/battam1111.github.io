---
layout: page
permalink: /publications/
title: Publications
title_zh: 论文
title_ja: 論文
description: "All of Yanjun Chen's papers, peer-reviewed and preprints. The first-author ones are mostly on reward models, credit assignment and reinforcement learning; with collaborators, also on language, speech, robotics and machine diagnosis."
description_zh: 陈彦筠的全部论文，正式发表的和预印本都在。一作的多半做 reward model、credit assignment 和强化学习；和别人合作的，还有语言、语音、机器人和机械故障诊断。
description_ja: 陳彦筠の全論文。査読論文とプレプリント。筆頭著者のものは主に reward model、credit assignment、強化学習について。共著には、言語、音声、ロボット、機械の故障診断もあります。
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
