---
layout: default
permalink: /blog/
title: Essays
title_zh: 文章
title_ja: エッセイ
description: On agents, reinforcement learning, and people. Most come with a one-minute film.
description_zh: 写 AI、强化学习，也写人。多数配了一支一分钟短片。
description_ja: AI と強化学習、そして人について。多くに一分の短編（英語）が付いています。
nav: true
nav_order: 1
pagination:
  enabled: true
  collection: posts
  permalink: /page/:num/
  per_page: 30 # one page: a character, a title and a line each, ten essays at the end of 2026
  sort_field: date
  sort_reverse: true
  trail:
    before: 1 # The number of links before the current page
    after: 3 # The number of links after the current page
---

<div class="post">

  <header class="post-header">
    <h1 class="post-title">
      <span lang="en">{{ page.title }}</span>
      {% if page.title_zh %}<span lang="zh">{{ page.title_zh }}</span>{% endif %}
      {% if page.title_ja %}<span lang="ja">{{ page.title_ja }}</span>{% endif %}
    </h1>
    {% if page.description %}
      <p class="post-description">
        <span lang="en">{{ page.description }}</span>
        {% if page.description_zh %}<span lang="zh">{{ page.description_zh }}</span>{% endif %}
        {% if page.description_ja %}<span lang="ja">{{ page.description_ja }}</span>{% endif %}
      </p>
    {% endif %}
  </header>

  <ul class="shelf">
    {% for post in paginator.posts %}
      <li data-acts><canvas data-who="{% include essay-who.liquid post=post %}" data-turn="{{ forloop.index0 }}" aria-hidden="true"></canvas><div class="shelf__body"><a class="shelf__title" href="{{ post.url | relative_url }}">{{ post.title }}</a><span class="shelf__text">{{ post.description }}</span><span class="cast__meta">{% include essay-date.liquid date=post.date %} · {% include essay-meta.liquid post=post %}</span></div></li>
    {% endfor %}
  </ul>

{% if page.pagination.enabled %}
{% include pagination.liquid %}
{% endif %}

</div>
