# Starter routines research: argument, judgment and integration

Date: 2026-11-30. Scope: seven operations from the Argue, Decide and Ask families of `docs/goals-design.md` §3, for the starter routines that Goals will offer. Each section gives established methods, their core moves, novice mistakes, and a draft of plain prompts with the types they give.

## How to read the sourcing

- **Every page fetch was blocked in this session.** The session's network did not resolve cia.gov, ipcc.ch, wikipedia.org, owl.purdue.edu, doi.org, pmc.ncbi.nlm.nih.gov, goodjudgment.com, themarginalian.org or a GitHub Pages copy of Klein's article. So **every claim below comes from web search summaries, not from reading the primary text**, unless it is marked *(background)*. *(background)* means general knowledge I hold and did not confirm in this session. The URLs point to the primary or most authoritative copy the search found. Check them before quoting anything.
- "Not found" means the search did not show it. It does not mean it does not exist.
- To check the primary texts, the session needs these hosts allowed: www.cia.gov, www.ipcc.ch, owl.purdue.edu, doi.org, pmc.ncbi.nlm.nih.gov.

---

## 1. findings → claim: say it plainly, with how sure you are

### Methods

| Method | Core move | Source |
|---|---|---|
| **Toulmin's model** (claim, grounds, warrant, qualifier, rebuttal, backing) | State the claim. Name the grounds that support it and the *warrant*, the reason those grounds support it. Add a *qualifier* ("most", "presumably") that says how far it holds. The rebuttal names where it would not hold. Purdue OWL treats claim, grounds and warrant as required and the other three as optional. | [Purdue OWL, Toulmin Argument](https://owl.purdue.edu/owl/general_writing/academic_writing/historical_perspectives_on_argumentation/toulmin_argument.html) (search summary); [SJSU handout](https://gcp-web.sjsu.edu/writingcenter/docs/handouts/Toulmin%20Model%20of%20Argumentative%20Writing.pdf). One summary attributes to Toulmin the idea that an argument is only as strong as its weakest warrant. |
| **Answer first** (Minto's pyramid; the military's "bottom line up front") | Put the single main point first, in one sentence. Group the support beneath it. | [untools: Minto Pyramid](https://untools.co/minto-pyramid/); [BLUF](https://en.wikipedia.org/wiki/BLUF_(communication)) (secondary sources only) |
| **Calibrated confidence** (IPCC AR5 uncertainty guidance; Kent's words of estimative probability; Tetlock's forecasting practice) | Rate the evidence (limited, medium or robust) and how far sources agree (low, medium or high), and say how confident you are from those two ratings. Tie "likely" and "probable" to numbers, because readers read the words very differently. Tetlock's best forecasters used fine-grained odds and updated them often. | [IPCC AR5 Guidance Note (Mastrandrea et al. 2010)](https://www.ipcc.ch/site/assets/uploads/2017/08/AR5_Uncertainty_Guidance_Note.pdf); [Kent, "Words of Estimative Probability" (1964)](https://www.cia.gov/resources/csi/studies-in-intelligence/archives/vol-8-no-4/words-of-estimative-probability); [Good Judgment, Ten Commandments](https://goodjudgment.com/philip-tetlocks-10-commandments-of-superforecasting/) (all search summaries) |
| **The crux** (CFAR's "double crux") | Name the fact that, if you came to believe it differently, would change your conclusion. | [LessWrong wiki: Double crux](https://www.lesswrong.com/w/double-crux); [Sabien 2017](https://www.lesswrong.com/posts/exa5kmvopeRyfJgCy/double-crux-a-strategy-for-resolving-disagreement) |

### Common novice mistakes

- Restating the findings instead of saying what they add up to. The "claim" is a summary with no assertion in it.
- Hedging everything ("it may be that…") or nothing. With no qualifier, the claim cannot be wrong in an informative way.
- Vague words for certainty. Kent's scheme was never adopted, and a 2019 survey found that readers did not use his scale even when they knew it (search summary). Words like "likely" mean different things to different readers.
- No warrant: the claim and the evidence sit side by side, and nothing says why one supports the other.
- No condition under which the claim would be dropped, so later evidence cannot move it.

### Draft prompts: *State a claim* · takes finding · gives claim, assumption, question · crux

1. Looking at what you found, what's the one thing you'd now say is true? Say it in a sentence a friend would get. → `{claim}`
2. How sure are you? Pick one: a hunch, leaning yes, pretty sure, near certain. If you'd put a number on it, what? → added to the `{claim}`'s text
3. Does it hold everywhere, or only for some people, cases or times? Say where it stops. → the `{claim}` is edited in place
4. Which findings is this resting on, and why do they back it up rather than just sit next to it? → `{assumption}` (the "why" is often an untested link)
5. What would you need to see to stop believing it? → `{question · crux}`

**Against ThinkPad's moves.** *Clarify* ("What do I actually mean here, in plain, specific terms?") matches step 1. Nothing in moves.js asks "how sure" (step 2) or "what would change your mind" (step 5). These are the two most-cited additions in this material.

---

## 2. claim → evidence: what supports it, and how strongly

### Methods

| Method | Core move | Source |
|---|---|---|
| **GRADE** (certainty of a body of evidence) | Rate certainty as high, moderate, low or very low. Rate it down for five problems: bias in how studies were done; inconsistent results across studies; indirectness, when the evidence is about a different population or question; imprecision, when results are too uncertain; and missing studies, when results that were never published may skew the picture. Rate it up for a large effect or a dose-response pattern. | [Cochrane GRADE](https://www.cochrane.org/node/106); [BMJ Best Practice: What is GRADE?](https://bestpractice.bmj.com/info/evidence/learn-ebm/what-is-grade/) (search summaries) |
| **Diagnosticity** (Heuer's Analysis of Competing Hypotheses) | List the rival explanations and check each piece of evidence against all of them. Evidence that fits every explanation tells you nothing, so drop it. Weigh what is *inconsistent* with each explanation, not what fits it. | [CIA Tradecraft Primer (2009)](https://www.cia.gov/resources/csi/static/955180a45afe3f5013772c313b16face/Tradecraft-Primer-apr09.pdf); [Analysis of competing hypotheses](https://en.wikipedia.org/wiki/Analysis_of_competing_hypotheses). The search summaries confirm that diagnosticity is the step Heuer weighted most and that evidence with no diagnosticity is dropped. The exact chapter 8 wording was not found. |
| **Quality of Information Check** (intelligence tradecraft) | Ask of each source: how reliable is it, is it first-hand, and could it be wrong or deceptive? | Tradecraft Primer table of contents (search summary). The steps were not seen. |
| **Toulmin's backing** | Ask why the warrant itself should be trusted. | Purdue OWL, above |

### Common novice mistakes

- Counting how many sources agree, without checking whether they all go back to the same original.
- Citing evidence that would also be there if the claim were false (no diagnosticity).
- Treating one vivid example as if it were a pattern.
- Using evidence about a different group, setting or question without noticing (indirectness).
- Looking only for support. Evidence is "what supports" in Mindstream's vocabulary, but judging its strength needs the rival explanation as well.

### Draft prompts: *Back it up* · takes claim, finding, source · gives evidence, doubt

1. What's the best thing you've got that backs this up? List it. → `{evidence}`
2. For each: if you were wrong, would you still expect to see this? If yes, it isn't really evidence for you. Cross it off or mark it weak. → the `{evidence}` list is edited
3. Where does each piece come from? Did you see it yourself, or is it someone repeating someone? Do several of them trace back to the same place? → `{doubt}`
4. Is it about the same kind of thing you're claiming, or something nearby? → `{doubt}`
5. All told, is the backing strong, middling or thin? → added to the `{claim}`'s text, or a `{doubt}`

**Against ThinkPad's moves.** *Support* ("What's my basis for this: evidence, an example, or a reason?") is step 1. Step 2, "would you see this anyway?", is the most valuable single addition the research suggests. It turns gathering support into testing.

---

## 3. claim → counterpoint: argue the other side well

### Methods

| Method | Core move | Source |
|---|---|---|
| **Consider the opposite** (Lord, Lepper & Preston 1984) | Ask yourself whether you would judge the evidence the same way if it had come out the other way. In the study, this worked better against biased judgment than telling people to "be fair and unbiased". | [Lord, Lepper & Preston 1984, JPSP 47(6)](https://www.causeweb.org/cause/node/7638) (abstract only) |
| **Rapoport's rules** (as stated by Dennett) and **steelmanning** | Restate the other view so well that its holder would say "I wish I'd put it that way". List where you agree and what you learned from it. Only then criticise it. | [Marginalian on Dennett, *Intuition Pumps* (2013)](https://www.themarginalian.org/2014/03/28/daniel-dennett-rapoport-rules-criticism/); [Principle of charity](https://en.wikipedia.org/wiki/Principle_of_charity) (search summaries). Who coined "steelman" is disputed, and the search did not settle it. |
| **Ideological Turing test** (Caplan 2011) | State the opposing view so well that its holders could not tell your version from one of theirs. | [Caplan, Econlog, June 2011](https://www.econlib.org/archives/2011/06/the_ideological.html) |
| **Devil's advocacy, Team A/Team B, red teaming** | Build the strongest case for another explanation, or take an adversary's point of view. These work best against a consensus that has formed too easily. | [CIA Tradecraft Primer](https://www.cia.gov/resources/csi/static/955180a45afe3f5013772c313b16face/Tradecraft-Primer-apr09.pdf) (contents and a secondary summary); [UK MoD Red Teaming Handbook, 3rd ed. (2021)](https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/1027158/20210625-Red_Teaming_Handbook.pdf). The search confirmed only the handbook's focus on a "red team mindset". |
| **Planting a naysayer** (Graff & Birkenstein, *They Say / I Say*) | Voice the skeptic's objection inside your own text, then answer it, or concede it. | [Illinois Writers' Workshop templates](https://writersworkshop.illinois.edu/resources-2/writer-resources/academic-writing/they-say-i-say-templates/) (search summary) |

### Common novice mistakes

- A strawman: the weakest version of the other side, easily knocked over.
- Treating the other side as a fact to correct rather than a point of view with its own reasons.
- Always answering the counterpoint away. Sometimes the right response is to concede it and narrow the claim.
- Only arguing about the conclusion, without seeing that the two sides value different things.

### Draft prompts: *Argue the other side* · takes claim · gives counterpoint, claim · revised

1. Who'd disagree with this, and why would they think they're right? → `{counterpoint}`
2. Put their case in the words they'd use, so well they'd nod. No digs. → `{counterpoint}` (edited)
3. Where do you actually agree with them? → `{claim · shared}`
4. If the evidence had come out the other way, would you have trusted it as much? → `{doubt}`
5. Which of their points still stands after your best answer? Keep those. → `{counterpoint}` (the ones left)
6. Does your claim need to shrink to survive them? Rewrite it, or leave it as it is. → `{claim · revised}` (none or one)

**Against ThinkPad's moves.** ThinkPad has no move for arguing the other side. *Doubt* attacks the claim from your own seat. The research separates two things: your doubt (what could make this wrong) and their counterpoint (a coherent opposing view, steelmanned). Consider a *Counter* move, or adding steelman wording to *Branch*.

---

## 4. claim or plan → doubt, assumption: premortem and hidden assumptions

### Methods

| Method | Core move | Source |
|---|---|---|
| **Premortem** (Klein, HBR, Sept 2007) | Imagine the plan has already failed, then each person writes down why. "Prospective hindsight" (Mitchell, Russo & Pennington 1989) makes reasons for failure easier to come up with than the usual question of what *might* go wrong. Kahneman has called it his favourite debiasing technique. | [Klein 2007 (copy)](https://wiki.duraspace.org/download/attachments/104563925/ProjectPremortem.pdf?api=v2); [Mitchell, Russo & Pennington 1989, JBDM 2(1)](https://colab.ws/articles/10.1002%2Fbdm.3960020103) (search summaries). The often-quoted figure of "30% more reasons" was **not found** in this search. |
| **Assumption-Based Planning** (Dewar, RAND 1993; Cambridge UP 2002) | List the assumptions the plan rests on. Find those that are *load-bearing* (the plan depends on them) and *vulnerable* (events could overturn them). For each one, set *signposts* (early signs it is failing) and hedges. | [RAND, Assumption-Based Planning](https://www.rand.org/pubs/commercial_books/CB399.html); [Cambridge excerpt](https://assets.cambridge.org/97805218/06534/excerpt/9780521806534_excerpt.pdf) |
| **Key Assumptions Check** (intelligence tradecraft) | Review your current line of thinking, write out every premise, challenge each one, and keep only those that must hold. It is best done at the start of a project. | [CIA Tradecraft Primer](https://www.cia.gov/resources/csi/static/955180a45afe3f5013772c313b16face/Tradecraft-Primer-apr09.pdf) (secondary summary) |
| **Assumption hunting** (Brookfield) | Assumptions come in three kinds: *causal* (how things work), *prescriptive* (what ought to happen) and *paradigmatic* (the worldview, the hardest to see). Exercises usually surface the causal ones, so work back from them to the deeper ones. | [Brandenburg et al. 2022, Frontiers in Education, quoting Brookfield 2017](https://www.frontiersin.org/articles/10.3389/feduc.2022.1036718/full) |
| Also: **SAST** (Mason & Mitroff) | Test an assumption by stating its opposite. | [Cambridge IfM](https://www.ifm.eng.cam.ac.uk/research/dstools/strategic-assumptions-surfacing-and-testing/) (secondary) |

### Common novice mistakes

- Asking "what could go wrong?", which gets polite, generic risks. The premortem's shift to "it failed, why?" is the point.
- Listing every assumption with the same weight. Only the load-bearing and vulnerable ones need action.
- Stopping at causal assumptions and never reaching the "ought" and worldview ones.
- Finding a doubt and doing nothing with it. ABP's signposts turn a doubt into something you watch for.

### Draft prompts: *Find the weak spots* · takes claim or decision · gives doubt, assumption, next step

1. Jump ahead: it's months from now and this turned out wrong, or the plan flopped. What happened? Write the story. → `{doubt}`
2. What are you taking for granted here: about how things work, about what *should* happen, about what matters? → `{assumption}`
3. Which of those would sink the whole thing if it were false? → `{assumption · load-bearing}`
4. Of those, which could actually turn out false, or change? → `{doubt}`
5. For each: what early sign would tell you it's going wrong, and what's the smallest check you could do now? → `{next step}`

**Against ThinkPad's moves.** *Doubt*'s prompt is "Why might this be wrong? What would have to be true for it to fail?". Its second half is already close to an assumption check. Recasting the first half as hindsight ("Say it turned out wrong: why?") is the change the premortem literature supports. *Experiment* ("smallest thing I could try") matches step 5.

---

## 5. Several results that disagree → a reconciled claim, or a sharper question

### Methods

| Method | Core move | Source |
|---|---|---|
| **Convergence coding matrix** (O'Cathain, Murphy & Nicholl, BMJ 2010) | Put each source's or method's findings on one page and mark each topic as **agree, partly agree, silent or disagree**. Look for disagreement on purpose; it does not mean the study went wrong. | [BMJ 2010;341:c4587](https://doi.org/10.1136/bmj.c4587) (search summary) |
| **Four ways to handle divergence** (Pluye et al. 2009) | **Reconciliation** (re-analyse until the results fit together), **initiation** (the conflict starts new inquiry), **bracketing** (keep both and report them as the range) and **exclusion** (set one aside, with a stated reason). | [Pluye, Grad, Levine & Nicolau 2009, IJMRA 3(1)](https://escholarship.mcgill.ca/downloads/hh63t219v). The names come from the abstract; **the definitions above are mine** and the full text was not read. |
| **Boundary conditions and moderators** (meta-analysis) | Two results that seem to conflict are often both true under different conditions. Ask *who, when, where and why* the effect holds. The condition that matters is often missing from the data. | [Gonzalez-Mulé & Aguinis 2018, J. Management](https://journals.sagepub.com/doi/10.1177/0149206317710723); [Aguinis, metaregression (PDF)](https://www.hermanaguinis.com/pdf/JOMmetaregression.pdf) |
| **Adversarial collaboration** (Mellers, Hertwig & Kahneman 2001) | The people who disagree agree in advance on a test that would settle it, and each says beforehand what result would change their mind. | [Psych. Science 12(4), PubMed 11476091](https://pubmed.ncbi.nlm.nih.gov/11476091) |
| **Integrative thinking** (Roger Martin) | Faced with two opposing options, do not just choose. Look at which features each treats as important and how each thinks cause and effect run, then build a new option that keeps the best of both. | [Integrative thinking](https://en.wikipedia.org/wiki/Integrative_thinking); [U of T Magazine](https://magazine.utoronto.ca/people/faculty-staff/integrative-thinking-roger-martin-book-the-opposable-mind/) |

### Common novice mistakes

- Averaging, or going with whichever result came last or is most vivid.
- Explaining the conflict away ("that study was bad") with no stated reason.
- Forcing a resolution when the honest result is "it depends, and I don't yet know on what". That is a sharper question.
- Taking silence for agreement: one source simply didn't cover the topic.
- Not checking whether the two results measured the same thing.

### Draft prompts: *Make them fit, or say why not* · takes finding, claim · gives claim · reconciled, counterpoint, question · open

1. Lay the results side by side. On each point, do they agree, partly agree, disagree, or does one just not say? → `{counterpoint}` (one per disagreement)
2. For each disagreement: are they really about the same thing, measured the same way? → `{doubt}`
3. Could both be true, for different people, places, times or setups? What would that difference be? → `{claim · reconciled}` (none or one)
4. If you can't tell, what's the question that would settle it? → `{question · open}`
5. If you're setting one aside, say why in a line. If you're keeping both, say so. That's allowed. → `{counterpoint}`, kept for the write-up

**Fit with goals-design §5.** The four ways to handle divergence map directly onto the patterns there: initiation gives `{question · open}`, bracketing gives a `{counterpoint}` kept in the piece's "what's still open" section, reconciliation gives `{claim · reconciled}`, and exclusion gives a `{doubt}` with its reason. *Weigh* in §13 should be built from these steps. "Keep both" should be a stated, legitimate outcome, not a failure to finish.

---

## 6. question → options; options and criteria → decision

### Methods

| Method | Core move | Source |
|---|---|---|
| **WRAP** (Heath & Heath, *Decisive*) | **W**iden your options, **R**eality-test your assumptions, **A**ttain distance before deciding, **P**repare to be wrong. Be wary of "whether or not" questions, which hide a single option. | [Heath brothers one-pager (PDF)](https://heathbrothers.com/wp-content/uploads/2013/03/The_WRAP_Process_one_pager.pdf); [McKinsey interview](https://www.mckinsey.com/capabilities/strategy-and-corporate-finance/our-insights/making-great-decisions). The "vanishing options" test ("what if you couldn't do any of these?") was **not found** in this search *(background)*. |
| **Nutt's study of organisational decisions** | Decisions framed as "whether or not" failed more often than decisions that weighed two or more options. About half of the organisational decisions studied failed. | [Nutt 1999, AME (CEBMa PDF)](https://cebma.org/assets/Uploads/Nutt-1999-gecomprimeerd.pdf); [OSU press release](https://news.osu.edu/half-of-business-decisions-fail-because-of-managements-blunders-new-study-finds/). The 52% vs 32% figures are **unverified** and come only from a Goodreads highlight. |
| **PrOACT** (Hammond, Keeney & Raiffa, *Smart Choices*) and **value-focused thinking** (Keeney) | Problem, Objectives, Alternatives, Consequences, Tradeoffs, plus uncertainty, risk tolerance and linked decisions. Values come first: work out what you actually care about, split ends from means, and generate options *from* the ends. "You can never choose an alternative you haven't considered." | [Shortform summary](https://www.shortform.com/summary/smart-choices-summary-john-s-hammond-ralph-l-keeney-howard-raiffa); [SPE: value-focused thinking](https://jpt.spe.org/value-focused-thinking-foundation-decision-quality); [LessWrong chapter summary](https://www.lesswrong.com/posts/CQHZZWZt99An8fmpT/value-focused-thinking-a-chapter-by-chapter-summary) (secondary) |
| **One-way and two-way doors** (Bezos, 2015 shareholder letter); **the 70% rule** (2017 letter) | Make irreversible decisions slowly and carefully. Make reversible ones fast. Most decisions can be made with about 70% of the information you wish you had. | [Business Insider on the 2015 letter](https://www.businessinsider.in/jeff-bezos-there-are-two-types-of-decisions-to-make-and-dont-confuse-them/articleshow/51706758.cms); [CNBC on the 2017 letter](https://www.cnbc.com/2017/04/12/amazon-jeff-bezos-2017-shareholder-letter.html) |
| **Outside view** (Kahneman & Lovallo 2003; Tetlock) and **decision quality vs outcome quality** (Duke, *Thinking in Bets*) | Start from how often things of this kind turn out well, then adjust for your case. Judge a decision by what you knew when you made it, not by how it turned out. | [HBS Working Knowledge, "Delusions of Success"](https://hbswk.hbs.edu/archive/delusions-of-success-how-optimism-undermines-executives-decisions); [Big Think, outcome-blind analysis](https://bigthink.com/?p=596085) |

### Common novice mistakes

- One option, framed as yes or no.
- Choosing criteria after the options, which lets you pick criteria that favour the one you already like.
- Means taken for ends ("a bigger flat" when the end is "a calmer evening").
- The same deliberation for every decision, reversible or not: too slow on the small ones, too quick on the irreversible ones.
- Judging an earlier choice by how it turned out.
- Never saying what would make you revisit the decision.

### Draft prompts

**Open up the options** · takes question · gives option, criterion

1. What are you really after here? And why does that matter to you? Ask "why" once more. → `{criterion}`
2. List every way you could go, including "do nothing" and "do both". → `{option}`
3. If none of those were allowed, what would you do? → `{option}`
4. Has anyone faced something like this? What did they do? → `{option}`, `{source}`

**Choose** · takes option, criterion · gives decision, assumption, next step

1. Which few things matter most for this choice? Rank them before looking at the options. → `{criterion}`
2. How does each option do on each one? Where does it really lose? → `{counterpoint}`
3. Can you undo it easily if it goes badly? If yes, pick the good-enough one and go. If no, slow down and do *Find the weak spots* first. → (a list of none or one, routed to a sub-goal)
4. Your call, and the one-line reason. → `{decision}`
5. What would make you come back and change it? → `{assumption}` or `{question · crux}` (a signpost)

**Against ThinkPad's moves.** *Branch* ("other ways to see or do this") is option generation. *Resolve* ("Given what I now see, what's my call?") is the decision. The research adds what comes before Resolve (criteria first, reversibility) and after it (what would make you revisit).

---

## 7. "Is this still the right question?": reframing when the evidence shifts

### Methods

| Method | Core move | Source |
|---|---|---|
| **Reframing** (Wedell-Wedellsborg, HBR Jan–Feb 2017; *What's Your Problem?* 2020) | Frame, reframe, move forward. Question the objective (people may hold different ones). Look at the cases where the problem *doesn't* happen. Look outside your current frame. His standard example: complaints about a "slow elevator" are reframed as a boring wait. | [Aspen Institute PDF copy](https://www.aspeninstitute.org/wp-content/uploads/2026/06/Are-You-Solving-the-Right-Problems_-Thomas-Wedell-Wedellsborg.pdf) (search summary) |
| **Frame creation** (Schön; Dorst) | Setting the problem means naming what you'll attend to. When a problem cannot be fully defined, make a new frame, a new standpoint, and test it by acting on it. | [Cambridge, design frames review](https://www.cambridge.org/core/product/F7F29E374FDC7FF867918F429A9203F2) |
| **Pólya, *How to Solve It*** | Restate the problem in your own words. Did you use all the data? If you're stuck, solve a related, easier problem first. | [HMC summary](https://www.cs.hmc.edu/~keller/how_to_solve_it.html); [How to Solve It](https://en.wikipedia.org/wiki/How_to_Solve_It) |
| **Means and ends** (Keeney), see §6 | Asking "why does this matter?" moves you up to the real goal, which may need a different question. | as in §6 |

### Common novice mistakes

- Answering the question you first wrote down long after the evidence has moved away from it.
- The opposite: reframing every time something gets hard, so nothing is ever finished.
- Leaving out the surprising finding because it doesn't fit, when that finding is often the sign that the question has changed.
- Treating a sharper question as failure, when Mindstream counts it as a result.

### Draft prompts: *Still the right question?* · takes question, finding, counterpoint · gives question · revised

1. What surprised you so far? → `{impression}`
2. Say your question again in your own words, now. Has it drifted? → `{question}`
3. Why did you want to know this in the first place? Does what you've found change that? → `{criterion}`
4. Is there a nearby question that's more interesting, more answerable, or more useful? → `{question · revised}` (none or one)
5. If you switch, what from the old question carries over? If you stay, say why in a line. → `{finding}` carried over, or a note

**Fit with §5 and §13.** This is §13's step 6 (`{question · revised}`, a list of none or one). Prompt 5's "if you stay, say why" stops the step from being skipped without a thought, and stops reframing from becoming a way out. *Reframe* in moves.js ("a different framing of this whole thing") covers prompt 4.

---

## What this suggests for the app's design

1. **Claims need "how sure" and "what would change my mind".** Every tradition here (Toulmin's qualifier, IPCC confidence, Tetlock's granular odds, the crux) attaches these to a claim. Goals' `claim` type has neither. The smallest fix fits the existing "type · word" rule: a `{question · crux}` value, and the "how sure" answer kept in the claim's text. Since "naming is hard; choosing is easy", a short fixed scale to choose from (hunch, leaning, pretty sure, near certain) would follow Kent's lesson that free-form certainty words get misread. That is a product decision to record.
2. **Evidence needs a test, not just a list.** The diagnosticity question, "would you see this even if you were wrong?", is the most transferable idea found. It belongs in the *Back it up* starter, and perhaps in ThinkPad's *Support* prompt.
3. **Separate doubt from counterpoint.** The research treats your own doubt (the premortem) and a steelmanned opposing view as different operations. The vocabulary already separates them; ThinkPad's moves do not.
4. **"Keep both" is a legitimate result of integration.** Pluye's four strategies map directly onto §5's three patterns. Write *Weigh* so that bracketing (both kept, as a counterpoint in the piece) is an explicit choice.
5. **Decisions should record "revisit when".** ABP's signposts and the reversible/irreversible split suggest a decision value should carry its signpost. Reversibility is also a natural "list of zero or one" branch: if it can't be undone, run *Find the weak spots* first.
6. **Two possible gaps in the types.** Toulmin's *warrant* (why this evidence supports this claim) has no type; it is currently best caught as an `{assumption}`. *Signpost* (what to watch for) has none either; it is caught as `{question · crux}` or `{next step}`. Both can probably be handled with the "type · word" form rather than new types.
7. **Wording against ThinkPad's moves.** *Doubt*: lead with hindsight ("say it turned out wrong: why?"). *Support*: add "would you see this anyway?". *Resolve*: add "what would make you revisit?". *Branch*: add "do both" and "what if none of these were allowed?".

## Sources the search did not reach

- The full text of the CIA Tradecraft Primer, Heuer chapter 8, the IPCC note, Klein 2007, Pluye 2009 and O'Cathain 2010. Their hosts were blocked, so only search summaries were used.
- Nutt's 52%/32% figures, the "30%" prospective-hindsight figure, and the Heath brothers' "vanishing options" test: not found in this search.
