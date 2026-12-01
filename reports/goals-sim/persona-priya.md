# Persona: Priya, a literature review in "Find something out"

Judged against the screens in `screens-find.md` (Goals slice 5, `3d88188`) and what `README.md` says is true today. Screen
numbers are the recording's. Where I checked the code to read a screen right, I say so.

## Persona

Priya, 21, kinesiology undergraduate. Assignment: "A 2,000-word research document on the state of fitness advice on
YouTube", due in two weeks. She writes on a laptop (Google Docs, her tutor's literature-review template: Introduction,
themes, debates, gaps, conclusion, references) and uses her phone between classes. She is diligent and short of time. She
will list 4 sub-questions and read 3 to 5 sources for each: two or three YouTube videos, one guideline (ACSM/WHO), one
or two peer-reviewed papers or reviews. She needs every claim cited, APA style.

## The walk

### How the walk scales

The recording is 124 screens for 2 sub-questions × 2 sources, plus 1 open question chased. Its structure:

| Part | Screens | Recording |
|---|---|---|
| Start a goal wizard (aim, kind, done enough, limits, plan; no "done before" on her first goal) | 5 | not counted |
| Opening: real question, guess, early worries, list sub-questions (2 to 15; 1 is filled by the aim) | 14 | 14 |
| Each sub-question: Look into it (16, 17), Find and read + Where to look (18 to 23), Put findings together (38 to 44) | 15 | |
| … plus each source: Read it (24 to 30) | 7 | |
| Middle: Make them fit (74 to 79), Say it plainly (80 to 84), 85 to 87 | 14 | 14 |
| Each open question she chooses to chase: one more Look into it | 15 + 7 per source | 29 |
| Write it up (117 to 121), What would you change (122 to 124) | 8 | 8 |

Priya's realistic walk:

- **Lean** (3 sub-questions × 3 sources, chases nothing): 5 + 14 + 3×36 + 14 + 8 = **149 screens**.
- **Likely** (4 sub-questions × 4 sources, chases one open question with 3 sources): 5 + 14 + 4×43 + 14 + 36 + 8 =
  **249 screens**.
- **If she splits one sub-question at screen 17** into two smaller ones: +~70. Splitting does not replace the parent's
  own reading: `goal-look` runs the smaller questions, *then* still runs Find and read and Put findings together for the
  parent (`src/engine/libraryContent.ts`, around line 120). So "split it" makes more work, not tidier work.

Of the ~249, about **95 have a text box**. The rest are "Begin" screens for a way of working (about 45: 2, 8, 16, 18, 19,
24/31 per source, 38, 74, 80, 117, 122) and prompts with no box (about 110: 4, 5, 11, 13, 23, 25, 27, 28, 29 per source,
39, 41, 42 …). Roughly **three taps in five keep nothing she types.**

Across two weeks: 10 to 12 sittings of 20 to 25 screens. The screen count is not the real cost (reading 16 sources is);
the cost is that the same seven-screen block comes round **16 times**, and from about the sixth source she is tapping
Next through it from memory.

### Wizard (5 screens)

- *What do you want to end up with?* She types "A 2,000-word research document on the state of fitness advice on
  YouTube".
- *Making / Finding out / Deciding:* she hesitates. She is making a document, but most of the work is finding out. She
  picks Finding out because the line "A question you need answered" sounds like research. Nothing tells her that
  "Making" would give her drafting help and "Finding out" gives the write-up only four screens at the end.
- *Done enough:* "2,000 words ±10%, at least 12 sources, APA, submitted 15 Dec". *Time:* "about 15 hours over two
  weeks". In the recorded walk neither answer is shown to her again; screen 86's "within your limits" does not fill
  them in.
- Plan preview: a list of steps in plain words. It reads well, but there is no count ("about 40 screens per
  sub-question"), so she cannot plan her fortnight from it.

### Opening: screens 2 to 15 (14 screens, once)

- **3** "Write down every question you have about '*A 2,000-word research document on…*'": her aim is not a question, so
  the filled-in words read oddly. She dumps 10 questions anyway. This is useful: it is the brainstorm her tutor's template
  skips.
- **4, 5** have no box. Screen 5 ("Pick the three that matter most, and say why") needs one: she picks three, and at
  **15** she has to type them again, as four, because nothing carried them over. **First "why am I retyping this?"**
- **6** "I want to find out ___ so that ___": she writes "how sound popular YouTube fitness advice is, compared with
  current evidence, so that I can say where viewers are most likely to be misled". Good, concrete, and it becomes the
  thesis.
- **7** (too big / too small) is the useful prompt a tutor would give. No box, so if she changes the question she has to
  go Back to 6. Not obvious.
- **9, 10** Guess first: "training advice mostly fine; fat-loss and supplement advice worse; sponsors drive supplement
  picks", and the alternative "advice is mostly sound across the board; the problem is overclaiming". Both go into "your
  guess". **11** and **13** have no box: her confidence ("leaning") is asked for and thrown away.
- **14** "Imagine your answer turns out wrong a year from now. Why?": "my sample of videos is biased by my own
  algorithm". The best prompt in the opening. It comes back at 84.
- **15** sub-questions, one per line:
  1. What do the most-viewed fitness videos actually advise?
  2. How does the training advice compare with ACSM/WHO guidelines?
  3. How does fat-loss and nutrition advice compare with the evidence?
  4. How often is advice tied to sponsorship or products, and does it change what is recommended?

### Each sub-question: screens 16 to 23, then 38 to 44 (15 screens × 4 = 60)

- **16** "Look into it", starts from *this question*, ends with *what you found, what cuts against it, the open
  questions*. Clear. The path shows her sub-question in quotes. Good.
- **17** "Could one look, or one person, answer '…'? If not, list the smaller questions." *Starts from: your question.*
  She is on a sub-question, and 16 said "this question"; 17, 18 and 19 say "your question". "Your question" was the
  thesis at 6. **Second confusion: which question?** She leaves 17 empty for all four (she does not want more work).
- **18, 19** are two Begin screens in a row ("Find and read", then "Where to look"), each with its own "what it's for".
  On a phone it is tap, tap, before anything happens.
- **20 to 22** are three boxes, each "The source": first-hand (who measured it), the original, an overview. These are
  good prompts for academic work: they push her to the meta-analysis behind the influencer's claim. But she has four or
  five sources for this sub-question, and the screens give three single-line boxes with no "one per line" hint. She puts
  "Schoenfeld 2017 meta-analysis; Ralston 2017" in one box and does not know whether that counts as one source or two.
  The screen does not say. (The recording only shows one value per box becoming one Read it.)
- **23** "Which of these can you get to this week? Cross off the rest." **There is no box and nothing to tick.** She
  cannot cross anything off. Every source she named comes back as a Read it, including the paywalled paper she knew she
  could not get. **The method fights her here.**
- **38 to 44** Put findings together. **39** "Put '<finding 1> and <finding 2> and <finding 3> and <finding 4>' side
  by side": her four one-line findings are run together in one quoted sentence. With four sources that is a paragraph
  in quotes, wrapped on a phone. It is readable on the laptop and hard on the phone. **40** (disagreements, "don't settle
  it yet") is excellent for a lit review: "Nippard says 10+ sets/week; ACSM says 2 to 4 sets per muscle 2×/week. Not the
  same population: trained lifters vs general public". **41** ("would look the same whichever answer is true") she does
  not understand. **42** brings her doubts back: good. **43** gives her synthesis sentence for the theme section. **44**
  gives open questions.

### Each source: Read it, screens 24 to 30 (7 screens × 16 = 112)

What she types, for "Jeff Nippard, 'The Most Scientific Way to Build Muscle'":
- **25** Who made it / who pays: no box. For a YouTuber this is the right question (sponsors, his app). For
  "Schoenfeld et al. 2017, *J Sports Sci*" it is the wrong one; she wants journal, peer review, funding/COI statement.
  She sees this screen 16 times.
- **26** Main point, one line: kept. Good.
- **27** "Copy their exact words on that point, with where you found them." **No box.** This is the one screen an
  academic needs most (the quote and the citation, with page number or timestamp), and the app does not keep it. She
  pastes it into Google Docs instead and never trusts the app with it again.
- **28, 29** (follow it back; anyone independent) have no box. They are good critical-appraisal prompts, and for an
  influencer they lead her to the paper. The paper is then not in her source list unless she goes back to 20 to 22.
- **30** Doubt: kept.

So each source keeps two lines (point and doubt). The citation, the quote, the funder and the trail to the original are
all asked for and lost.

### Middle: screens 74 to 87 (14 screens, once)

- **75** lays all her findings against her guess. With four sub-questions this is "<14 to 20 findings, joined with
  'and'> beside '<guess 1> and <guess 2>'". The findings are flattened across sub-questions with no grouping. On a
  phone this screen is a wall. She scrolls, gives up reading it, and answers from memory.
- **76 to 79** Make them fit. **77** "Could both be true, for different people … or setups?" is very good: it gives her
  the "trained vs untrained" reconciliation that becomes her best paragraph.
- **80 to 84** Say it plainly. **81** gives her claim (her thesis, sharpened). **82** "Add it to what you said" has no
  box. She has to go Back to 81 to add "pretty sure", which she does not realise. **83** "Was '<guess>' right?" is
  satisfying: the guess she made a week ago comes back. **84** brings back the early worry about the algorithm sample.
  This is the strongest moment of the walk: her own doubt from day 1 becomes her limitations paragraph.
- **85** Is it still the right question? She writes nothing. A new question would be a separate goal, and she has no
  time for one.
- **86, 87** chase or leave open. She can see each chased question costs ~36 screens, so she chases one ("Do logged-out
  viewers get the same top results?") or none. The rest go to 87, ready-made for her "gaps and future research"
  paragraph.

### Chased question: screens 88 to 116 (~36 screens)

The same Look into it again. The path now starts with the chased question, at the same depth as the sub-questions, so
she cannot tell from the path that this is round two.

### Write it up: screens 117 to 121, then 122 to 124

- **117** starts from *your claim, what you found, what cuts against it, the questions left open, what would change your
  mind*. **This is the clearest moment of "Starts from / Ends with" in the whole walk.** It maps almost exactly onto her
  tutor's template: claim = intro and thesis, findings = themes, cuts against = debates, left open = gaps, change your
  mind = limitations.
- **118 to 120** are prompts with no box, each quoting the values back. 118 quotes the claim plus every finding in one
  sentence. The material is all there, but as one run-on list, not by sub-question (her section headings), and with no
  sources attached to findings. She cannot tell which finding came from which paper, so she cannot cite from this
  screen.
- **121** "Put it where it goes, and add the link": she writes the 2,000 words in Google Docs over two evenings and
  pastes the link. That is honest about where writing happens, and the outputs keep the link.
- **122 to 124** What would you change: "I'd skip the who-pays screen for papers and keep citations somewhere".
  **Nothing happens to that answer:** next time the routine is the same.

### Where am I?

On a phone at screen 25 of sub-question 3, source 4, the breadcrumb reads `Goals › "How does fat-loss … evidence?" ›
Look into it › Find and read › "Helms et al. 2014 review" › Read it`. That is three or four wrapped lines above the
aim, which is itself a long H1. She can work out *which source*. She cannot see *how many are left* (source 4 of 5?
sub-question 3 of 4?). "The whole plan" shows the generic routine ("For each of the smaller questions: Look into it"),
not her own sub-questions and sources, ticked off. Home's row shows only the step's words ("Before you dig in: who made
'Helms et al. 2014 review'…"), which locates the source but not the sub-question. The nesting is legible one level
deep. With a split at 17 (Look into it › "smaller q" › Look into it) it would not be: the same label appears twice in
the path and nothing tells the two levels apart.

## Where she'd give up or work around it

1. **Citations (27).** The first time she looks for her quotes and does not find them, she starts a Google Doc or
   ThinkPad page for "sources + quotes" and treats Goals as a checklist beside it. From then on the app holds the
   reasoning and her doc holds the evidence, and the two drift apart.
2. **Source 6 or so (day 4).** The seven-screen Read it block for a peer-reviewed review she has already read. She taps
   Next ×5, types one line at 26 and one at 30. The prompts she valued at first are now noise.
3. **Screen 23.** She cannot drop the paywalled source. She leaves its fields empty and taps through its seven screens.
4. **Screen 75 on the phone.** Too much quoted text. She saves the synthesis for the laptop.
5. **Day 10 with two sub-questions left.** She realises she will not finish all ~249 screens and write 2,000 words.
   The likely workaround is to answer the last sub-question's sources in one box each, or Set aside the goal and write
   from her doc. There is no "skip the rest of this sub-question" and no "I'm done reading, go to the write-up".
6. **Changing the method** (skip 25 for papers, add a citation box) means Look underneath, then the Routines editor,
   with names in braces. She will not do that two days before a deadline.

## Strengths

1. **The thinking prompts are good research method, in plain words.** 6 (find out ___ so that ___), 7 (too big/too
   small), 14 (why would it be wrong), 20 to 22 (first-hand, the original, an overview), 28 and 29 (follow it back,
   independent confirmation), 40 (write the disagreement down, don't settle it), 77 (could both be true for different
   people). Together they are a better appraisal method than her tutor's template, and none of them uses jargon.
2. **Her own earlier words come back at the right time.** Guess (9, 10) returns at 75 and 83. Early worry (14) returns
   at 84. Doubts (30) return at 42. Open questions (44) return at 86 and in the write-up. This is "the app holding
   context" working: she would not have remembered her day-1 guess on day 9.
3. **Open questions and conflicts are produced as ordinary answers** (40, 44, 78, 87), not as an afterthought. That
   gives her a gaps section and a debates section for free, and "keep both and say so" (79) is permission an anxious
   student needs.
4. **"Starts from / Ends with" at the joins** (16, 38, 74, 80, 117) shows how her reading becomes her write-up. 117 in
   particular maps onto the lit-review structure.
5. **Always something small to do.** Every screen is answerable in a minute between classes, and Home tells her where
   she stopped. Set aside keeps everything.

## Weaknesses and limits (ranked)

1. **Citations and quotes are asked for and not kept (27, also 25, 28).** For academic work this is the most serious
   lapse: a finding without its source cannot be used in the document. And 118 cannot say which finding came from
   which source.
2. **Repetition at scale.** ~249 screens. The seven-screen Read it block (24 to 30) runs 16 times, and the same
   questions are put to a sponsored YouTuber and a peer-reviewed meta-analysis. Three in five screens keep nothing.
   The method is right once and wears thin by the fifth time.
3. **Screens that ask for something with no box** (4, 5, 11, 13, 23, 25, 27 to 29, 39, 41, 82, 118 to 120). Some are
   rightly "think about this". But 5 (pick three), 13 and 82 (how sure), 23 (cross off) and 27 (exact words) ask her to
   *write* or *choose*, and the answer is lost. 23 promises a cross-off that cannot happen. 82 says "add it to what you
   said" when what she said is on the previous screen.
4. **No sense of progress or position (every nested screen, worst at 24 to 37 and 75).** The path says where she is
   but not how much is left. The plan is generic, not hers. That makes it hard to budget two weeks. §1 promises "the
   tree of goals, what flows between them, and where you are"; the screens give a breadcrumb.
5. **Sources do not fit the boxes (20 to 22).** Three single-value boxes for 3 to 5 sources, no "one per line", and no
   way to add a source found mid-reading (via 28) to the list being read.
6. **Findings flattened across sub-questions (75, 81, 118).** Her document is organised by theme (sub-question), but the
   synthesis screens quote every finding as one list. The per-sub-question syntheses from 43 are mixed in with the
   per-source points from 26, all called "what you found".
7. **"Your question" vs "this question" (17, 18, 19 and their repeats).** Inside a sub-question, "starts from: your
   question" points at the thesis. A small wording issue that makes her doubt where she is.
8. **Splitting at 17 adds work instead of dividing it,** and nesting Look into it inside Look into it puts the same label
   twice in the path.
9. **The write-up is four screens with nothing to type until a link (117 to 121), and "Making something" vs "Finding
   out" is a forced choice for a research *document*.** The 2,000 words, most of her two weeks, happen outside, and the
   app does not help her draft, structure or check them against "done enough".
10. **Her reflection (123, 124) and her limits (wizard) go nowhere.** The method she said to change is unchanged next
    time. The limits are never shown when she decides what to chase (86).

## Moments she'd change the method

| Where | What she'd want | Kind of change (§14.2) | Today |
|---|---|---|---|
| 25, each paper | "For papers: journal, peer-reviewed?, funding/COI" instead of "who pays" | a different way for this kind of source (Read a paper vs Read a video, as in §13) | Look underneath → Routines |
| 27 | A box: "Quote + citation (author, year, page/timestamp)", kept with the finding | ask something extra / keep the answer | none; a separate doc |
| 24 to 30 | "Read these 4 quickly: point + doubt only" | batch / shorter way of reading | tap Next through |
| 18, 19 | One Begin, not two | merge steps | none |
| 23 | Tick which sources to keep | turn the prompt into a choice | none; leave later boxes empty |
| 5 → 15 | Carry the three she picked as the starting sub-questions | ask once, reuse | retype |
| 17 | "No" without a screen, or ask only when the question looks big | skip from now on | leave empty |
| mid-walk, day 10 | "Enough reading: go to Make them fit" | end a list early | none; Set aside or plough on |
| 13, 82 | Keep the confidence next to the guess/claim | keep the answer | type it inside 9 or 81 |
| 124 | "Do this next time" actually changes next time | checkpoint → wizard 2 | nothing happens |

What she'd want the app to *ask*: "What kind of source is this: a video, a paper, a guideline, an article?" (then read
it the right way); "What's the citation?"; "Which sub-question is this finding for?" (it knows; it should show it);
"You have N sources left and M days; read them all, or the best two?"; at 117, "Which sub-question is each section?".

## Suggestions

1. **Keep the citation.** Give 27 a box ("Their exact words, and where: author, year, page or time") and carry it with
   the finding, so 118 can show each finding with its source. For academic research this one change matters more than
   all the others.
2. **Read a source by its kind** (the §13 design already has Read a video / Read a paper). Ask at 24 "What is it?" and
   use a paper-shaped Read it (journal, design, sample, funding/COI, main result, exact words, doubt) or a video-shaped
   one (who, what they sell, claim, exact words, does it cite, doubt). Removes the mismatch at 25 and teaches appraisal
   better.
3. **Give every "write it" prompt a box or turn it into a "think" line.** 5, 13, 23 (ticks), 27, 82. Merge pure Begin
   screens into the first step of their way (18+19, 24's Begin into 25) to cut ~40 taps.
4. **Show progress in her own terms.** Under the path, "Sub-question 3 of 4 · source 4 of 5". Let "The whole plan" show
   her sub-questions and sources with ticks. Show the same on Home's row.
5. **Let her stop a list early and say so** ("Enough sources for this one", "Go to putting it together"), keeping what
   was done. This is the lifecycle rule applied to a For each: anything she can start, she can end.
6. **Group findings by sub-question** on 75, 81 and 118 (the 43 synthesis per sub-question, with its sources), so the
   write-up screens read as her section headings.
7. **Make the write-up a step she can do partly in the app:** an outline built from 117's inputs (claim, one section per
   sub-question with its synthesis and citations, debates, gaps, limits), copyable into her doc, and "done enough" from
   the wizard shown at 121.
8. **Make "splitting" divide, not add** (at 17: if she lists smaller questions, skip the parent's own Find and read, or
   ask), and label nested levels distinctly in the path.
9. **Slice 6 should start with the moments in the table above.** "Skip this for papers", "add a box here", "merge" and
   "end this list" are what a real student reaches for, and today the only route (Routines) is the technical one §14
   says Goals never needs.

Against the app's aims: **concrete thinking**: strong (the prompts are concrete and well chosen). **Always something
achievable**: yes, screen by screen, but not across the fortnight (no sense of how much is left, no way to cut the
reading short). **The app holding context**: strong for guesses, doubts and open questions; weak for the evidence
itself (citations, quotes, which finding came from where). **One step at a time**: carried to the point of fragmenting
(two Begins in a row, boxless prompts, 16 identical blocks). **Inputs/outputs without jargon**: the words are plain and
mostly helpful, and best at 117. "Your question" inside a sub-question and the flattened "what you found" are where it
blurs.
