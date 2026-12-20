---
layout: post
lang: en
title: "Do Humans Still Need to Learn?"
date: 2026-12-20
description: "Making people grind through a subject from scratch just to solve a work problem has largely stopped being necessary. AI is taking over the utility of learning, and what is left for people is learning for its own sake."
tags: [learning, agents, memory]
categories: [essays]
---

When people talk about writing code lately, the line I hear most is this. First we stopped writing it by hand, then we mostly stopped reviewing it, and now we neither write it nor read it. It sounds like laziness, but anyone who has actually done the work knows that agents now change code and run experiments faster than a human brain can follow, and much of the time there is little point in trying to keep up.

Following that thread, I have been turning one question over for a while. If the only goal is to do the work well and solve the problem, do humans really still need to learn?

I do not mean reading for pleasure or picking something up out of interest. I mean learning for work. From what I have seen lately, making people grind through a subject from scratch just to solve a work problem has largely stopped being necessary. AI is taking over the utility and function of learning piece by piece, and it does so more steadily, and much faster, than we do.

## Learning is a compromise

In [Taken to the End, Big Bench Is Compressing the World in Reverse](/blog/2026/big-bench-world-compression/) I made a point that is worth picking up again. People treat lifelong learning as something lofty, and we half-consciously assume AI should be the same: living its life while rewriting the weights in its own head through continual learning. Look at it from another angle, though, and the reason humans must keep learning turns out to be a compromise.

Our lives are finite, and one brain can hold only so much; we are born unable to know everything. The world we face is enormous, so we spend a long time stuffing it in bit by bit, slowly carving what we meet again and again into our neural connections. That cost is hard to shorten, and it cannot be copied to anyone else. Even if someone spends ten years mastering a field, the next newcomer still has to start again from page one.

Models have none of these biological limits. In principle, given enough compute and data, a model can take in most of what humanity knows during training. It does not have to learn the way a person does, slowly rewriting one set of weights over a lifetime.

## Three layers of learning: short, medium and long

Where AI pulls ahead of us in learning is how flexible its learning is. It does not depend on the single path of changing weights. It already runs three layers, short, medium and long, and the three are not separate: they connect and work together.

{% include figs/do-humans-need-to-learn/layers.en.html %}

The short layer is in-context learning. Nothing in the weights changes, and you do not even need long-term memory. Put the current background, requirements and a few hands-on tricks into the context, and the model can work from them straight away. The cycle is minutes long, light, and gone when you are done.

The medium layer is memory, which I like to call crystallized intelligence, or a structured store of knowledge. The details that come up in daily work, the pitfalls you hit, the experience you work out, all get written down and settle into a lasting system. Open a fresh session next time, or move to a new generation of the underlying model later, and the accumulated experience is still there, ready to use. People have books and notes too, but a note does not take effect by itself: whoever reads it still has to learn it again with their own brain, and the next person has to start over. What AI writes into memory can be read in next time and put straight to work, and one piece of experience can serve many agents at once.

The long layer is batched continual learning, that is, updating the model's weights. The high-quality experience and trajectories that the medium layer distills from real work need not stay in external memory forever. They can go into the next big round of weight training and become part of the model itself. And lately you can clearly feel that even the pace of these long-term weight updates is speeding up.

Put the three together: context for the short term, crystallized intelligence for the medium term, weight updates for the long term. AI has found a very steady way to iterate, and is even starting to head toward RSI (recursive self-improvement). Compared with a human brain that can only chew through things slowly, on a long cycle that cannot be copied, the two are no longer moving at the same speed.

## Outsourcing learning to AI

In our own daily work we already do this.

In the past, when I took over an unfamiliar direction, or faced dozens of documents and a pile of new papers, my first instinct was to clear a few days, read everything from start to finish, take notes, digest it, and only then begin. Now I increasingly do the reverse. I hand the material straight to AI and let it read and organize first, distilling the useful experience and techniques into crystallized intelligence, or extracting them directly into the context for the agents doing the work. After a while you realize that AI is already doing the learning that work requires, and then immediately uses what it learned to finish the job.

Similar signs show up in many other fields. Even in mathematics, about as purely brain-bound as a field gets, some people now let AI explore and break down very hard problems first, sort out how everything fits together and explain each step clearly, and finally have AI teach it to humans so that they learn it.

Of course, this raises an obvious worry. If all knowledge is outsourced to AI, and I neither read papers nor review code, will I end up understanding nothing? I wrestled with this seriously not long ago. After handing the work to agents, there was a stretch when I could not explain the details of my own project. But I gradually came to see that outsourcing the learning in work does not mean a person can no longer understand anything. There is no need to cram masses of trivial material into your own head. When you really want to understand something, or need to make a key judgment yourself, have AI break it down and teach it back to you.

{% include figs/do-humans-need-to-learn/split.en.html %}

As for the beginner stage, or basic education, and whether people still need some raw brain training of their own: my sense is that it may still matter a little in the short term, but only for a while. Working through raw material page by page is simply too slow and too inefficient to keep up with AI. When it comes to work, I think it is almost inevitable that this raw human way of learning gets left behind.

## Learning for itself

Follow this trend, and the paradigm of both work and learning will probably change with it. People will no longer need to read papers, memorize documentation, or chase every article and update for the sake of work.

Will people still learn, then? I think so, only for a different reason: not for work but for itself, or put plainly, to entertain the self. Perhaps simply for fun, for the pleasure of thinking something through, or to give the brain some exercise, without carrying any practical weight of work.

This is a lot like what happened to physical labor. Before cars and trains spread, walking long distances and doing heavy work were real skills for making a living. Then vehicles and machines took them over, and nobody had to walk tens of miles anymore. Yet people did not stop running; the purpose simply changed to exercise and enjoyment in parks and gyms. Learning will most likely go the same way. The utilitarian part is peeled off to AI, and what remains for people is the part done purely for their own joy.

## The moat of the transition

That said, none of this arrives in one step tomorrow. At least for now, and for a while yet, real-world work is still highly fragmented. Large amounts of firsthand experience, unwritten rules and context have not been gathered in one place, and a general-purpose model cannot reach this scattered information on its own.

So in this transition, crystallized intelligence becomes especially important. Whoever can keep distilling the information scattered through daily work, build a crystallized-intelligence system that actually runs, and let their own agents grow more capable the more they are used, will probably hold the most real moat between people for some time to come.

As for us, once learning is no longer a chore we must grind through to make a living, if we still sit down to learn something, it will most likely be because we truly enjoy it.
