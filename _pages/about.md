---
layout: about
title: About
permalink: /

# The home page, top to bottom (_layouts/about.liquid lays it out):
#   first screen: name (from _config.yml), role, thesis, now, links, affiliation (small print), photo at the right;
#   selected papers: first-author papers only, each with a figure taken from the paper itself;
#   the body of this file: the acknowledgement only. No paragraph ties the papers together: the owner chose on
#   2026-11-25 to let the two cards stand on their own (a thread there reads as a fixed route from the papers to
#   the next step, and the route is his to settle);
#   news (from _news) beside open source, essays (from the posts), teaching and service, contact.
#   Under the first screen runs the crayon line; its words are in _data/words.yml.
# How the words are written (2026-12-26): each one says what a visitor gets out of it, in plain words, not only what
# there is; no maxims about himself; the three languages are written each on its own, not translated.
# The Research Intern half of the role line goes when the MSRA internship ends (so do the README sentence and the
# `about` lines of _data/words.yml, shown at the foot of every essay).

# What a search result shows of the Chinese and the Japanese page (the English one uses `description` and `title_suffix`
# of _config.yml), and `share_*`, what stands under the card when someone sends the address: one says who he is, the
# other gives a reason to open it.
share_en: An agent is learning to get over a hill on this page, and its environment is yours. Drop a coin and see what it learns.
share_zh: 这一页上有个 Agent 正在学着翻坡找旗子，它的环境归你管。丢一枚硬币，看它学成什么样。
share_ja: このページでは、エージェントが坂を越えて旗へ行くことを学んでいます。環境はあなた次第。コインを一枚落としてみてください。
search_title_zh: 陈彦筠 Yanjun Chen | 强化学习环境，香港理工大学
search_title_ja: Yanjun Chen 陳彦筠 | 強化学習の環境、香港理工大学
description_zh: 陈彦筠（Yanjun Chen），香港理工大学博士生，研究长程 Agent 的强化学习（RL）环境。论文、文章和开源项目都在这里。
description_ja: Yanjun Chen（陳彦筠）、香港理工大学の博士候補者。長期タスクに取り組むエージェントのための強化学習（RL）環境を研究しています。論文、エッセイ、オープンソースはこちら。

role: >
  <span lang="en"><span class="role-part"><strong>PhD Candidate</strong>, <a href="https://www.polyu.edu.hk/">The Hong Kong Polytechnic University</a> (expected 2028)</span> <span class="sep" aria-hidden="true">·</span> <span class="role-part"><strong>Research Intern</strong>, Microsoft Research Asia, Singapore</span></span><span lang="zh"><span class="role-part"><strong>博士生</strong>，<a href="https://www.polyu.edu.hk/">香港理工大学</a>（预计 2028 年毕业）</span> <span class="sep" aria-hidden="true">·</span> <span class="role-part"><strong>研究实习生</strong>，微软亚洲研究院（新加坡）</span></span><span lang="ja"><span class="role-part"><strong>博士候補者</strong>、<a href="https://www.polyu.edu.hk/">香港理工大学</a>（2028 年修了予定）</span> <span class="sep" aria-hidden="true">·</span> <span class="role-part"><strong>リサーチインターン</strong>、Microsoft Research Asia（シンガポール）</span></span>
# A no-break space before each dot: a line that wraps ends with it, never starts with it.
affiliation: >
  <span lang="en"><a href="https://www.polyu.edu.hk/en/comp/">Department of Computing</a>&nbsp;<span class="sep" aria-hidden="true">·</span> advised by Prof. <a href="https://www4.comp.polyu.edu.hk/~cswjli/">Wenjie Li (Maggie)</a> and Prof. <a href="https://scholar.google.com.hk/citations?user=Z7u9yEoAAAAJ&hl=zh-CN">Wei Zhang</a>&nbsp;<span class="sep" aria-hidden="true">·</span> joint with EIT, Ningbo</span><span lang="zh"><a href="https://www.polyu.edu.hk/en/comp/">计算学系</a>&nbsp;<span class="sep" aria-hidden="true">·</span> 师从 <a href="https://www4.comp.polyu.edu.hk/~cswjli/">Wenjie Li (Maggie)</a> 教授与 <a href="https://scholar.google.com.hk/citations?user=Z7u9yEoAAAAJ&hl=zh-CN">Wei Zhang</a> 教授&nbsp;<span class="sep" aria-hidden="true">·</span> 与东方理工（EIT，宁波）联合培养</span><span lang="ja"><a href="https://www.polyu.edu.hk/en/comp/">コンピューティング学科</a>&nbsp;<span class="sep" aria-hidden="true">·</span> 指導教員は <a href="https://www4.comp.polyu.edu.hk/~cswjli/">Wenjie Li (Maggie)</a> 教授と <a href="https://scholar.google.com.hk/citations?user=Z7u9yEoAAAAJ&hl=zh-CN">Wei Zhang</a> 教授&nbsp;<span class="sep" aria-hidden="true">·</span> 東方理工（EIT、寧波）との共同育成</span>
# The thesis: what he works on, and no more (the owner's pick, 2026-12-26, evening). Two went before it that day: a maxim
# ("An agent becomes what its environment teaches it"), and a purpose ("so that agents come out of them with real
# skills"), whose Chinese sounded odd to him and whose "skills" may be read as the skill files of an agent. It says
# nothing about what the field has or has not done, and names no method. The same sentence opens the GitHub profile
# README, is the meta description in _config.yml (the others are above) and the `about` of _data/words.yml: change them
# together, then draw the cards again (home_cards.py). A `thesis-line` is a piece that stays whole where the line wraps.
thesis: >
  <span lang="en"><span class="thesis-line">I work on <strong>RL environments</strong></span> <span class="thesis-line">for long-horizon agents.</span></span><span lang="zh"><span class="thesis-line">我研究长程 Agent 的</span> <span class="thesis-line"><strong>RL 环境</strong>。</span></span><span lang="ja"><span class="thesis-line">長期タスクに取り組むエージェントのための</span><span class="thesis-line"><strong>RL 環境</strong>を研究しています。</span></span>
# What he is working on now, as his own direction (never the topic of the internship). It names no particular method
# and draws no contrast with what others do.
now: >
  <span lang="en">Working out how these environments can keep getting better with training. I am also going through every stage of making a model myself, from pretraining to RL.</span><span lang="zh">在琢磨这些环境怎样才能越训越好。模型从预训练到 RL 这一整条路，我正在亲手走一遍。</span><span lang="ja">こうした環境を、訓練とともにどう良くしていくかを探っています。事前学習から RL まで、モデルができるまでの全工程も、いま自分の手で通っています。</span>
photo: prof_pic.jpg
# The content platforms (the Chinese ones and YouTube), after the academic links of the first screen. WeChat has no
# address, so it is text only. A label that reads the same in all three languages carries no lang spans.
platforms:
  - href: https://www.xiaohongshu.com/user/profile/640ae5a5000000000f011e55
    label: <span lang="en">Xiaohongshu</span><span lang="zh">小红书</span><span lang="ja">小紅書</span>
  - href: https://space.bilibili.com/8378592
    label: <span lang="en">Bilibili</span><span lang="zh">B站</span><span lang="ja">bilibili</span>
  - href: https://www.youtube.com/@battam
    label: YouTube
  - href: https://www.zhihu.com/people/yanjunchen1111
    label: <span lang="en">Zhihu</span><span lang="zh">知乎</span><span lang="ja">Zhihu</span>
  - label: '<span lang="en">WeChat: BattamLab</span><span lang="zh">公众号：BattamLab</span><span lang="ja">WeChat：BattamLab</span>'

# First-author papers only (essays have their own block). The figure is the paper's own Figure 1, never a redrawn one.
# `finding`: the idea the paper turns on (what everyone assumed, what is true instead, what that makes possible), in
# plain words a visitor who cannot read the title can follow; not a walk through the procedure. `note`: the evidence,
# a result or what others made of it, each claim linked to where it can be checked. Never a sentence that leads from
# one paper to the other. Papers under review carry no venue name. `try`: a game of the paper's idea on the line at the top
# of the page (assets/js/games).
papers:
  - title: "The Trace Is the State: Unbiased Credit Assignment for LLM Agent Teams"
    image: paper-trace-fig1.png
    width: 1600
    height: 915
    alt: "Figure 1 of the paper: credit from predicted counterfactuals, beside credit from executed counterfactuals when the trace is the state"
    venue: ICLR 2027
    arxiv: "2603.06859"
    code: https://github.com/EIT-EAST-Lab/C3
    try: whose
    film: c3
    finding: >
      <span lang="en">In the physical world a past step is gone, so a critic guesses what another move would have brought. When everything an agent team reads is in the trace, the trace is the state: go back to any message, change it, and run on to the end. What a message was worth no longer has to be guessed.</span><span lang="zh">现实里走过的一步回不去，换个做法会怎样，只能训 critic 去猜。可一队 Agent 只要读到的都写在 trace 里，trace 就是 state，想回到哪一步都行，把那句话换掉，再真跑到底。每句话值多少，不用再猜。</span><span lang="ja">現実では過ぎた一手に戻れず、別の手ならどうなったかは critic に推測させるしかありません。けれどエージェントのチームなら、読むものがすべて trace に書かれていれば、trace がそのまま state です。どの発言にも戻れて、言葉を替えて最後まで本当に走らせられます。一言ごとの価値を、もう推測しなくて済みます。</span>
    note: >
      <span lang="en">Trained on credit found this way, a two-agent team reaches 82.8% on MATH500. The stronger baseline, MAGRPO, reaches 74.5%.</span><span lang="zh">用这样跑出来的功劳去训练，双 Agent 团队在 MATH500 上做到 82.8%，两个 baseline 里更强的 MAGRPO 是 74.5%。</span><span lang="ja">こうして求めた貢献度で訓練した二体のチームは MATH500 で 82.8%。比較した中で強いほうのベースライン MAGRPO は 74.5% です。</span>
  - title: "The Accuracy Paradox in RLHF: When Better Reward Models Don't Yield Better Language Models"
    image: paper-paradox-fig1.png
    width: 1600
    height: 799
    alt: "Figure 1 of the paper: language model performance over reward model accuracy and training steps, highest at moderate accuracy"
    venue: EMNLP 2024
    arxiv: "2410.06554"
    code: https://github.com/EIT-NLP/AccuracyParadox-RLHF
    try: teachers
    finding: >
      <span lang="en">The reward model is the scorer in the environment, and the most accurate scorer is not the best teacher. Moderately accurate ones trained better language models than highly accurate ones did.</span><span lang="zh">环境里负责打分的是 reward model，可它不是越准越好。准确率中等的，训出来的语言模型反而更好。</span><span lang="ja">環境の中で採点を受け持つのが reward model ですが、正確なほど良いとは限りません。正確さがほどほどのもので訓練した言語モデルのほうが、良い結果になりました。</span>
    note: >
      <span lang="en">Princeton's <a href="https://arxiv.org/abs/2503.15477"><em>What Makes a Reward Model a Good Teacher?</em></a> (NeurIPS 2025) opens with this finding and asks why. <a href="https://arxiv.org/abs/2606.21795"><em>Discretizing Reward Models</em></a>, from CMU and Meta, builds on it. The ACL 2025 tutorial <a href="https://synth-data-acl.github.io/"><em>Synthetic Data in the Era of LLMs</em></a> gives it a full slide.</span><span lang="zh">普林斯顿的 <a href="https://arxiv.org/abs/2503.15477"><em>What Makes a Reward Model a Good Teacher?</em></a>（NeurIPS 2025）第一页就从这个发现问起，去回答为什么。CMU 和 Meta 的 <a href="https://arxiv.org/abs/2606.21795"><em>Discretizing Reward Models</em></a> 接着往下做。ACL 2025 的教程 <a href="https://synth-data-acl.github.io/"><em>Synthetic Data in the Era of LLMs</em></a> 用一整页讲它。</span><span lang="ja">プリンストンの <a href="https://arxiv.org/abs/2503.15477"><em>What Makes a Reward Model a Good Teacher?</em></a>（NeurIPS 2025）はこの発見から始まり、その理由に答えようとします。CMU と Meta の <a href="https://arxiv.org/abs/2606.21795"><em>Discretizing Reward Models</em></a> はその先へ進めました。ACL 2025 のチュートリアル <a href="https://synth-data-acl.github.io/"><em>Synthetic Data in the Era of LLMs</em></a> は、スライド一枚を割いて取り上げています。</span>

# Co-authored papers, one line each under the thread.
coauthored:
  - title: "FastDSAC: Unlocking the Potential of Maximum Entropy RL in High-Dimensional Humanoid Control"
    venue: NeurIPS 2026
    arxiv: "2603.12612"
  - title: "Reasoning Beyond Language: A Comprehensive Survey on Latent Chain-of-Thought Reasoning"
    venue: EMNLP 2026 Findings
    arxiv: "2505.16782"
  - title: "Unveiling the Key Factors for Distilling Chain-of-Thought Reasoning"
    venue: ACL 2025 Findings
    arxiv: "2502.18001"

# What each one is good for, before what it is.
open_source:
  - name: C3
    href: https://github.com/EIT-EAST-Lab/C3
    text: >
      <span lang="en">Works out how much credit each message in an agent team has earned. The code of <em>The Trace Is the State</em>, with a quickstart that needs no GPU.</span><span lang="zh">算出一队 Agent 里每句话各有多少功劳，<em>The Trace Is the State</em> 的代码。没有 GPU 也能先跑通示例。</span><span lang="ja">エージェントのチームで、メッセージ一つひとつの貢献を計算する。<em>The Trace Is the State</em> のコード。サンプルは GPU なしで動きます。</span>
  - name: AccuracyParadox-RLHF
    href: https://github.com/EIT-NLP/AccuracyParadox-RLHF
    text: >
      <span lang="en">How a reward model's accuracy shapes the language model it trains. The experiments of <em>The Accuracy Paradox in RLHF</em>.</span><span lang="zh">reward model 准一点、差一点，训出来的语言模型会差多少。<em>The Accuracy Paradox in RLHF</em> 的实验代码。</span><span lang="ja">reward model の正確さが、訓練される言語モデルをどう左右するか。<em>The Accuracy Paradox in RLHF</em> の実験コード。</span>
  - name: VmaxRL
    href: https://github.com/Battam1111/VmaxRL
    film: vmaxrl
    text: >
      <span lang="en">An RL engine in JAX that trains eight seeds together on one GPU, at 9.34x the throughput of eight Brax processes (A100, HumanoidWalk). No seed changes another's numbers.</span><span lang="zh">JAX 写的 RL 引擎，八个 seed 在一张显卡上一起训，吞吐是开八个 Brax 进程的 9.34 倍（A100，HumanoidWalk），彼此一个数都不影响。</span><span lang="ja">JAX 製の RL エンジン。GPU 一枚で八つのシードを同時に訓練します。スループットは Brax を八プロセス並べたときの 9.34 倍（A100、HumanoidWalk）で、互いの数値には影響しません。</span>
  - name: OmniSeek
    href: https://github.com/Battam1111/omniseek
    text: >
      <span lang="en">Lets Claude Code, Cursor and Codex look where web search cannot reach, from Bilibili and Zhihu to papers and what people say in podcasts and videos. Runs on your own computer.</span><span lang="zh">让 Claude Code、Cursor、Codex 去网页搜索够不到的地方找东西，比如 B 站、贴吧、知乎、论文，还有播客和视频里说过的话。在自己电脑上跑。</span><span lang="ja">Claude Code、Cursor、Codex が、Web 検索では届かないところまで探せるようになります。Bilibili や Zhihu、論文、ポッドキャストや動画の中の発言まで。自分のパソコンで動きます。</span>
  - name: Myco
    href: https://github.com/Battam1111/Myco
    text: >
      <span lang="en">Memory meant to outlast the model. When a new one arrives, it still knows you and what you decided together.</span><span lang="zh">想让 Agent 换了模型、过了很久，也还记得你，记得你做过的决定。</span><span lang="ja">モデルが代わっても、あなたのことと、一緒に決めたことを覚えている。そんな記憶をエージェントに持たせる試み。</span>

social: true

# News on the home page: milestones only (essays have their own block), the latest first. `limit` is how many there are to
# choose from: beside Open Source the column shows as many whole items as that list is tall, and with nothing beside it
# (a narrow screen) the first five. _sass/site/_pages.scss does the fitting; there is no number to keep in step.
announcements:
  enabled: true
  limit: 12
---

<div lang="en" markdown="1">

<p class="acknowledgement"><small><em>Thanks to Xiaoyu Shen and Dawei Zhu, who have guided me all along. Much of how I do research, I learned from them.</em></small></p>

</div>

<div lang="zh" markdown="1">

<p class="acknowledgement"><small><em>感谢 Xiaoyu Shen 老师和 Dawei Zhu 师兄一直带着我，我做研究的方式，很多是跟他们学来的。</em></small></p>

</div>

<div lang="ja" markdown="1">

<p class="acknowledgement"><small><em>いつも導いてくださる Xiaoyu Shen 先生と Dawei Zhu 先輩に感謝します。研究の進め方の多くは、お二人から学びました。</em></small></p>

</div>
