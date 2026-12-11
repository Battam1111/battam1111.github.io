---
layout: post
lang: en
title: "Taken to the End, Big Bench Is Compressing the World in Reverse"
date: 2026-12-11
description: "Taken all the way, this is no longer memorizing test questions or climbing leaderboards. It is walking back along the way the world was generated."
tags: [benchmarks, compression, environments]
categories: [essays]
---

Today I was chatting with a few friends who build foundation models. It started from a very concrete engineering question. From the point of view of the base model, does a model's ability to do "principled active exploration" depend on the policy itself, or on the harness around it? Someone mentioned that on tasks like ARC-AGI-3, where the rules have to be worked out on the spot, swapping in a different harness alone, with the weights left untouched, can lift the score by a wide margin. As we kept talking, the conversation drifted to the "Big Bench" camp that has been popular lately, we pushed it a few steps further, and suddenly we were talking philosophy.

Afterwards I pressed the whole discussion into one sentence. If everything in the real world is, at bottom, differentiated and sampled from some immensely complex super-distribution, then turning every task, every piece of knowledge and every process of exploration in the world into samples, and compressing them again and again into one model, is no longer memorizing test questions or climbing leaderboards once you take it to the end. It is walking back along the way the world was generated. Pushed to the limit, what the model approaches is the underlying distribution that generates everything, and in a sense it may even become a mirror of the essence of the world.

{% include figs/big-bench-world-compression/world.en.html %}

## Exploration and continual learning

A joke the Big Bench camp likes to make is that overfitting every benchmark is fitting the world.

It sounds like an excuse for chasing leaderboards, but take it seriously and push it further, and you run into an interesting consequence. If every task in the world really were made into a benchmark and compressed into a model, would the "active exploration" and "continual learning" everyone keeps talking about still be needed?

Start with exploration. Exploration is, in essence, a strategy for facing an unknown world. You only need to probe, try and fail, and gather information because you do not know what is behind the door. If the whole map has already been drawn and burned into the weights, a path that used to need exploration becomes, for the model, a single lookup or a single act of reasoning.

Then continual learning. A large part of why people have to keep learning all their lives is that an individual's capacity and lifespan are so limited; from childhood on we keep running into things we have never seen before. But if an entity is big enough, and has already taken in the vast majority of tasks during training, might continual learning just be humans projecting the limits of their own brains onto a system that is not bound by those limits at all? And even if today's architectures really cannot hold that many tasks, forcing them down this road is the fastest way to expose the architectural bottleneck, which in turn pushes everyone to change the architecture. Either way, it is not a road walked for nothing.

## Zeno's paradox, and overtaking

The most common rebuttal to the Big Bench camp is just as plain. The world is not a static question bank. People keep moving forward, and new problems and discoveries appear every day. If something new cannot be made into a benchmark and compressed into the model in time, and it has to be solved right now, doesn't that "last mile" still depend on active exploration and continual learning?

It sounds a lot like an old mathematical story, Zeno's paradox.

A hare is chasing a tortoise. Every time the hare reaches the spot where the tortoise just was, the tortoise has used that time to crawl a little further ahead. Look at it this way forever and the hare never seems to catch up. Large models are the same. The foundation model is the hare, and each generation catches up with the knowledge and tasks people had accumulated before. But by the time it gets there, the human tortoise has moved another step. Many people take that permanent gap as the reason models must be able to explore on their own and keep learning.

In reality, the hare does not just catch the tortoise. It passes it.

The rebuttal hides an assumption. It takes for granted that models can only fit **the places the tortoise has already been**, meaning knowledge that already exists and tasks that stand still. What if the Big Bench camp also samples **the way the tortoise moves forward**?

{% include figs/big-bench-world-compression/zeno.en.html %}

Human exploration is not blind stumbling. Scientific progress has a methodology of its own that can be observed and taken apart, how to form a hypothesis, how to design a control, how to correct a judgment from an error, how to narrow the search when information is incomplete. That swapping the harness on ARC-AGI-3 sends the score soaring already shows one thing. So-called "principled exploration" is not mysticism. Much of it can already be written down as a clear program structure. It simply lives in harness code for now, and has not been fully compressed into the policy's weights.

Once the methodology of exploration itself is made into benchmarks and compressed in as training samples, what the model learns is no longer just the footprints people left behind, but the way people take a step. At that point the hare does not trail behind, closing the gap inch by inch. It pulls away and leaves people far behind. Even open-ended problems, the ones everyone considers hardest, end up on the same road.

## Reverse compression and metaphysics

In [LLMs Unified the Input, Coding Unified the Output](/blog/2026/llm-input-coding-output/) I wrote that compression is intelligence. Force countless seemingly unrelated tasks into one entity, and it cannot store every special case by rote. The only way to fit them all is to find the underlying structure the tasks share. The harder you compress, the further it moves from surface phenomena and the closer it comes to the rules that generate them.

Now widen the scope to the whole world. Philosophy was once keen on metaphysics, on asking whether there is a unified, meta-level law behind everything, from which all things in the world evolve. Later, modern philosophy and the empirical sciences gradually turned their attention elsewhere, not because metaphysics was refuted, but because such a hypothesis could be neither verified nor falsified, and the talk never touched the ground.

What is interesting is that the Big Bench camp, which looks like the most vulgar and least philosophical corner of AI today, practices on the surface the most thorough empiricism there is. It collects every sample, builds endless test questions, and runs gradient descent round after round. Yet deep down, what it is betting on is an utterly classical metaphysical proposition.

The world itself may have been born from an immensely complex super-distribution, with the physical phenomena of reality, human society, scientific discoveries and every concrete task all being samples differentiated and drawn from it in some way. If that holds, then turn it around. Take everything in the world, as completely as we can, as sample points, keep fitting all of them with gradient descent, and compress it all into one model, and in theory we would approach, in reverse, the mother distribution that generates everything.

In the end, what the model holds is no longer a pile of scattered question banks, but the very law from which everything evolved. To put it more boldly, in a sense it becomes the essence of the world, even a god of a kind. The Big Bench camp, heads down and grinding through the most down-to-earth questions, may at the end of the road complete the most unexpected reversal on philosophy's behalf.

## Two premises

This line of reasoning is tempting, but whether it really holds rests on two premises that cannot be avoided.

The first is about the world itself. Behind the world there must really be a unified law that finite sampling can approach, or at least most of its evolution must stay within the distribution. If the real world contains open chaos that cannot be compressed at all, or if the values and rules of human society keep being rewritten by the very act of prediction, then this super-distribution is not a still target waiting to be approached.

The second is closer to what I work on every day, and it is about the environment. The step where the Big Bench camp draws the equals sign too easily is assuming that "overfitting every benchmark" automatically equals "fitting the world." In reality, the benchmarks we can build are usually only the small slice of the real world that is **easiest to quantify and cheapest to verify**. Compress a biased sample, and what you get at the limit is not the world itself but a misshapen benchmark universe. An agent becomes what its environment teaches it. Scale that up to the whole world and the same holds, whatever sampling distribution you have is the only kind of "god" you will compress out of it.

{% include figs/big-bench-world-compression/slice.en.html %}

So whether the Big Bench camp is right or wrong may not be an engineering question at all. It is more like a philosophical experiment launched with compute and gradient descent. We turn the world into sample points bit by bit and feed them in, to see what waits at the end, the unified law of all things, or a wall that humans drew for themselves.
