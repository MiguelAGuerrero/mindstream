# Goals: the starter library and its checkpoints

**Status:** proposed, 2026-11-30. Nothing is built. Companion to `docs/goals-design.md` (the tool) and roadmap Revision 47 (Miguel's decisions). The research behind it is in four reports:
- `reports/goals-starters-research-inquiry.md`
- `reports/goals-starters-research-argument.md`
- `reports/goals-starters-research-making.md`
- `reports/goals-starters-research-refining.md`

**Reviewed:** an independent review (`reports/goals-design-review.md`) found that the skeleton in §5 does not work on today's engine: a call hands back only what its routine's plain steps give, so what comes from an open place (the piece, the open questions) never reaches the goal above, and an open place gives its routine the parent's input, not the piece's own. Its recommendations are not yet applied; see the roadmap's Revision 47.

**How sure the grounding is.** The research agents could not open source pages: the session's network blocked them (Wikipedia, PubMed, DTIC, the Design Council, lizlerman.com and others). Every method below is grounded in search summaries of its sources, not in the sources read in full. The reports list the URLs to check. The prompts are ours: they put the methods into plain words and are meant to be tried, not treated as settled.

## Contents

1. What this library is
2. How the starters speak
3. Changes to the vocabulary the research asks for
4. The map: which starter turns what into what
5. The skeleton: Reach a goal
6. The starters, by family
7. Checkpoints
8. ThinkPad's moves and these starters
9. What this changes in `goals-design.md`
10. Open questions

---

## 1. What this library is

A springboard, not a method to follow. Every starter is a routine you can run as it is, copy and change, or replace with your own for the same output. The skeleton (§5) is a starter too: once you start from it, it is yours, and changing how it recurses is respected; it is never reset to this version.

Each starter takes some typed values and gives others, so it can fill any open place that asks for what it gives. The types are the nouns; the starters are the verbs. Over time a person's library becomes their way of working, in their words.

The starters are written to work across disciplines: an essay, a song, a site, a painting, a research report, a decision about your life. The discipline shows up in what you type, not in the steps.

## 2. How the starters speak

Miguel: "natural, intuitive, casual language that guides the user's thinking towards producing the output that they want", with the techniques embedded, not named.

- **Second person, plain words, one question per step.** "Before you look anything up, write down what you expect to find", not "Form a hypothesis".
- **No method names, no jargon.** Never "critique", "iterate", "prototype", "scope", "steelman", "premortem", "hypothesis-driven". The type a step gives is shown beside it (the vocabulary is the one place the structure shows), but the words of the step stay casual.
- **Each step gives something.** A step's question is answered by a value you can see and pass on. A step that gives nothing is a reminder ("Leave the small stuff until the big stuff stops moving") and is kept rare.
- **The opinions are in the wording.** Where practice has a stance (write your guess before looking; describe before you judge; compare to nothing, not to perfect), the prompt takes it, and the "grounded in" line under each starter says where it came from.
- **Small and finishable.** Every starter ends in something you have, and every making step ends with "what's next?" so the work is easy to pick up again.

## 3. Changes to the vocabulary the research asks for

`goals-design.md` §3 proposed about twenty types. The research suggests five changes (all proposed):

1. **Add *strength*: what is working.** Every critique practice found names what works before what fails; without a type for it, critique routines only ever give counterpoints and doubts, and what was working gets lost (making report, design note 1). Family: Notice.
2. **A claim says how sure you are, from a short list:** a hunch, leaning, pretty sure, near certain. Free-form sureness words are read very differently by different people (argument report, design change 1). It is part of the claim's words, chosen, not a new type.
3. **Keep *data* and *experiment result* apart.** A tally is data; an experiment result is what a test you set up showed. The YouTube example called "11 of 30 sponsored" an experiment result; it is data (inquiry report, point 5). Fixed in `goals-design.md` §13.
4. **Reading can give a *source*.** Following a claim back to where it started gives another source; reading starters give `{source}` as well as finding, quote and doubt (inquiry report, point 2).
5. **Common qualifiers.** The research kept reaching for the same few "type · word" pairs. They are offered as choices, not typed:
   - `question · sub`, `question · open`, `question · revised`, `question · crux` (what would change your mind)
   - `claim · revised`, `claim · reconciled`
   - `criterion · done` (what "done enough" means), `criterion · limit` (time, size, materials)
   - `assumption · load-bearing`, `doubt · method`, `counterpoint · big`, `counterpoint · small`, `draft · revised`

## 4. The map

Which starter turns what into what. A person's own routine can stand in for any row.

| Family | Starter | Takes | Gives |
|---|---|---|---|
| Ask | Find the real question | aim | question |
| | Break it down | question | question · sub |
| | Guess first | question | hypothesis, question · crux |
| Find | Where to look | question | source |
| | Read it | source | finding, quote, doubt, source |
| | Ask someone | source (a person), question | finding, quote |
| | Count it | question, criterion | data, finding |
| | Try it small | hypothesis | experiment result, finding |
| | Put findings together | finding | finding, counterpoint, question · open |
| Argue | Say it plainly | finding | claim, assumption, question · crux |
| | Back it up | claim, finding | evidence, doubt |
| | Argue the other side | claim | counterpoint, claim · revised |
| | Find the weak spots | claim or decision | doubt, assumption · load-bearing, next step |
| | Make them fit | finding, claim, counterpoint | claim · reconciled, counterpoint, question · open |
| Decide | Open up the options | question | option, criterion |
| | Choose | option, criterion | decision, next step |
| Make | Shape it | aim | outline, criterion · done, criterion · limit, doubt |
| | Get a rough one out | outline (optional), criterion · limit | draft, next step |
| | Sketch to figure it out | question | drawing, finding |
| | Look at it fresh | draft, criterion · done | strength, counterpoint, doubt |
| | Make it better | draft, counterpoint, strength | draft · revised, decision |
| | Call it done | draft, criterion · done | piece, next step |
| Notice | Still the right goal? | question or aim, finding, counterpoint | question · revised |
| | What would you change? | (the run) | doubt · method, strength |

Every type in `goals-design.md` §3 has at least one starter that gives it, except *picture* (a photo is taken, not made by questions; *Sketch to figure it out* gives drawings) and *impression*, which several starters give as a side output.

## 5. The skeleton: Reach a goal

The recursive routine every goal starts from unless you choose another. It holds the structure; each open place (▤) is filled with a starter or your own routine. It works for making and for finding out: a research document fills it with Ask and Find starters, a song with Make starters.

**Reach a goal** · takes aim · gives piece, question · open

1. **What are you making or finding out, and what's it for?** Say it in one sentence a friend would get. → `{outline}` *(its first line)*
2. ▤ **shape it** → `{criterion · done}`, `{criterion · limit}`, `{question}` *(default: Shape it for making, Find the real question for finding out)*
3. **Imagine it's done and it didn't work out. What went wrong?** → `{doubt}`
4. **What are the few smaller pieces? If one person could do it in one go, don't split it.** → `{question · sub}` or `{outline}` items *(none: this goal is small enough; step 5 passes straight through)*
5. **For each piece:** ▤ its way, if it has one; otherwise **Reach a goal** on it, one level down → collects what each gives
6. ▤ **put it together** → `{finding}` or `{draft}`, `{counterpoint}`, `{question · open}` *(default: Make them fit)*
7. **Still the right goal?** → `{question · revised}` *(none, or one)*
8. **For each `{question · revised}`: Reach a goal** on it *(none: passes straight through)*
9. **For each `{question · open}` you can still take on in your limits:** ▤ its way → more results
10. ▤ **finish** → `{piece}`, `{next step}` *(default: Call it done; what is still open goes into the piece)*
11. **What would you change?** → `{doubt · method}`, `{strength}`; **for each `{doubt · method}`: change the step it's about**

*Grounded in:* the shared shape of the process models (open up, then narrow down; making is how you find out what you're making; check against the aim at the end; loops, not a line: Wallas, the Double Diamond, Dorst and Cross, Schön); the premortem (step 3); a stopping rule for splitting (step 4, issue trees); four ways to handle disagreement (step 6, Pluye); asking whether the question is still right (step 7, Argyris); the after-action review (step 11).

Steps 7 and 11 are checkpoints B and E (§7) written into the routine itself, so they are the person's to change or delete, as Miguel asked of integration.

## 6. The starters, by family

Each starter: what it takes and gives, its steps, and what it is grounded in. Types in braces.

### Ask

**Find the real question** · takes aim · gives question
1. Write down every question you have about this. Don't answer or judge any of them yet. → `{question}`
2. Take one yes-or-no question and turn it into a how or why; take one open question and make it yes-or-no. Which is more useful?
3. Pick the three that matter most, and say why those. → `{question}` (three)
4. Finish this: "I want to find out ___ so that ___." → `{question}` (the one)
5. Could you start on it this week? If not, it's too big; if it barely matters, it's too small.

*Grounded in:* writing many questions before choosing (the Question Formulation Technique); problem framing.

**Break it down** · takes question · gives question · sub
1. What exactly are you trying to find out, and what do you already know?
2. Could you answer it by looking in one place or asking one person? Then don't split it. → nothing (the base case)
3. What smaller questions would you need answered first? → `{question · sub}`
4. Do any overlap? Is anything missing that would leave the big one still open?
5. Have you answered something like this before? What did you ask then?

*Grounded in:* Pólya's "solve a smaller problem first"; issue trees (pieces that don't overlap and leave nothing out).

**Guess first** · takes question · gives hypothesis, question · crux
1. Before you look anything up, write down what you expect to find. → `{hypothesis}`
2. What else could be true instead? Write at least one other answer. → `{hypothesis}`
3. For each, what would you expect to see if it were right?
4. What would you have to see to change your mind? → `{question · crux}`
5. How sure are you: a hunch, leaning, pretty sure, near certain?

*Grounded in:* writing the expectation down before looking (preregistration); keeping rival answers alive (strong inference; competing hypotheses).

### Find

**Where to look** · takes question · gives source
1. Who would know this first-hand: who saw it, made it, measured it, or lives with it? → `{source}`
2. Where would the original be: the study, the recording, the document, the thing itself? → `{source}`
3. Is there a good overview someone already wrote? Check what it points to. → `{source}`
4. Could you look for yourself instead of reading about it?
5. Which of these can you get to this week?

*Grounded in:* primary before secondary sources; observing directly.

**Read it** · takes source · gives finding, quote, doubt, source
1. Before you dig in: who made this, and what do others say about them? Who pays for it?
2. What's its main point, in one line? → `{finding}`
3. Copy their exact words on that point, with where you found them. → `{quote}`
4. Where did they get it? Follow it back to where it started, if you can. → `{source}`
5. Does anyone independent of them say the same, or the opposite?
6. What makes you doubt it? → `{doubt}`

*Grounded in:* checking a source from the outside before reading it closely (lateral reading; SIFT); tracing claims to their origin.

**Ask someone** · takes source (a person), question · gives finding, quote
1. What do you want to learn from them, in one line?
2. Ask about something that actually happened: "Tell me about the last time you…", not "Would you…?"
3. What did they do or see, as opposed to what they think? → `{finding}`
4. Write down anything they said that you'd want to quote exactly. → `{quote}`
5. Who else did they mention you should talk to? → `{source}`

*Grounded in:* asking about specific past events rather than opinions or predictions (inquiry report, point 6).

**Count it** · takes question, criterion · gives data, finding
1. Before you start: what exactly counts as a yes? Write the rule so someone else could use it. → `{criterion}`
2. Where will your examples come from, and what might that leave out?
3. How many will you look at? Decide now, before you see anything.
4. Keep a column for "unclear". Don't drop those.
5. Count. → `{data}`
6. What does the count say, in one line? → `{finding}`

*Grounded in:* systematic observation: rule and sample fixed before counting; watching for convenient samples.

**Try it small** · takes hypothesis · gives experiment result, finding
1. Which of your guesses, if wrong, would sink the whole thing?
2. What's the smallest, quickest way to check it?
3. Before you run it: what result would mean you were wrong?
4. Run it. What happened, in plain numbers or words? → `{experiment result}`
5. Was that what you expected? What does it change? → `{finding}`

*Grounded in:* testing the riskiest assumption first, cheaply, with the pass mark set in advance.

**Put findings together** · takes finding · gives finding, counterpoint, question · open
1. Put what you found side by side. Where do they agree?
2. Where do they disagree? Write each disagreement down as it is. Don't settle it yet. → `{counterpoint}`
3. Which findings would look the same whichever answer is true? Set those aside.
4. In one or two sentences, what do the rest say together? → `{finding}`
5. If your strongest finding turned out wrong, would that change the answer?
6. What's still unanswered? → `{question · open}`

*Grounded in:* synthesis across sources; setting aside evidence that fits every answer (diagnosticity, competing hypotheses).

### Argue

**Say it plainly** · takes finding · gives claim, assumption, question · crux
1. From what you found, what's the one thing you'd now say is true? Say it so a friend would get it. → `{claim}`
2. How sure are you: a hunch, leaning, pretty sure, near certain?
3. Does it hold everywhere, or only for some people, cases or times? Say where it stops.
4. Which findings is it resting on, and why do they back it up rather than just sit next to it? → `{assumption}`
5. What would you need to see to stop believing it? → `{question · crux}`

*Grounded in:* stating claims with their limits and how sure you are; the link between evidence and claim (Toulmin's warrant).

**Back it up** · takes claim, finding · gives evidence, doubt
1. What's the best thing you've got that backs this up? → `{evidence}`
2. For each: if you were wrong, would you still expect to see it? If yes, it isn't really backing. Cross it off or mark it weak.
3. Where does each piece come from? Do several of them trace back to the same place? → `{doubt}`
4. Is it about the same kind of thing you're claiming, or something nearby? → `{doubt}`
5. All told, is the backing strong, middling or thin?

*Grounded in:* "would you see this even if you were wrong?" (diagnosticity); independence of sources.

**Argue the other side** · takes claim · gives counterpoint, claim · revised
1. Who'd disagree with this, and why would they think they're right? → `{counterpoint}`
2. Put their case in the words they'd use, so well they'd nod. No digs.
3. Where do you actually agree with them?
4. If the evidence had come out the other way, would you have trusted it as much? → `{doubt}`
5. Which of their points still stand after your best answer? Keep those. → `{counterpoint}`
6. Does your claim need to shrink to survive them? Rewrite it, or leave it. → `{claim · revised}` (none or one)

*Grounded in:* restating the other side fairly before answering it (Rapoport's rules); considering the opposite.

**Find the weak spots** · takes claim or decision · gives doubt, assumption · load-bearing, next step
1. Jump ahead: it's months from now and this turned out wrong. What happened? Write the story. → `{doubt}`
2. What are you taking for granted, about how things work or what matters? → `{assumption}`
3. Which of those would sink the whole thing if false? → `{assumption · load-bearing}`
4. Which of those could actually turn out false?
5. For each: what early sign would tell you, and what's the smallest check you could do now? → `{next step}`

*Grounded in:* the premortem (hindsight, not "what could go wrong"); load-bearing assumptions and signposts.

**Make them fit** · takes finding, claim, counterpoint · gives claim · reconciled, counterpoint, question · open
1. Lay the results side by side. On each point: agree, partly agree, disagree, or one just doesn't say?
2. For each disagreement: are they really about the same thing, measured the same way? → `{doubt}`
3. Could both be true, for different people, places, times or setups? → `{claim · reconciled}` (none or one)
4. If you can't tell, what question would settle it? → `{question · open}`
5. If you set one aside, say why. If you keep both, say so: that's allowed. → `{counterpoint}` (kept for the piece)

*Grounded in:* four ways to handle results that disagree: reconcile, look further, keep both, or set one aside with a reason (Pluye).

### Decide

**Open up the options** · takes question · gives option, criterion
1. What are you really after here? Why does that matter? Ask "why" once more. → `{criterion}`
2. List every way you could go, including doing nothing and doing both. → `{option}`
3. If none of those were allowed, what would you do? → `{option}`
4. Has anyone faced something like this? What did they do? → `{option}`, `{source}`

**Choose** · takes option, criterion · gives decision, next step
1. Which few things matter most for this choice? Rank them before looking at the options. → `{criterion}`
2. How does each option do on each one? Where does it really lose? → `{counterpoint}`
3. Could you undo it easily if it goes badly? If yes, pick the good-enough one and go. If no, run Find the weak spots first. → (none or one sub-goal)
4. Your call, and the one-line reason. → `{decision}`
5. What would make you come back and change it? → `{question · crux}`

*Grounded in:* criteria before options; distrusting yes-or-no framings; reversible versus one-way decisions; naming what would make you revisit.

### Make

**Shape it** · takes aim · gives outline, criterion · done, criterion · limit, source, doubt
1. What are you making, and who's it for? One plain sentence. → `{outline}`
2. Name two or three things you've seen, heard or used that have something you want. What exactly? → `{source}`
3. Set some limits: how much time, how big, what you'll use and won't. → `{criterion · limit}`
4. What are the few big parts, in order? Three to five is plenty, and it's a guess you can change. → `{outline}`
5. Which part are you least sure about? → `{doubt}`
6. How will you know it's done enough? Name one or two things it has to do. → `{criterion · done}`

*Grounded in:* references and constraints before making; "done" set at the start. Optional: many people draft first and outline afterwards, so no starter requires it.

**Get a rough one out** · takes outline (optional), criterion · limit · gives draft, next step
1. How long will you give this first go? Pick a time you could actually manage today.
2. What's the roughest whole version, start to finish, that fits in that time?
3. Go make it. Rough is the point: leave gaps, mark them "[fix later]", use stand-ins. Add a link when you're back. → `{draft}`
4. Where did you stop, and what would you do next? → `{next step}`
5. Anything surprise you while making it? → `{impression}`

*Grounded in:* complete-but-rough first versions in a fixed time; lowering the bar; stopping where you know what comes next.

**Sketch to figure it out** · takes question · gives drawing, finding
1. What are you trying to figure out by sketching: a layout, an order, a feel, how parts connect?
2. Make three to six tiny, fast versions: boxes, arrows, stick figures, a hummed line. A minute or two each, no erasing. → `{drawing}` (several)
3. Put them side by side. Which one has something? What is it? → `{strength}`
4. Make one more that takes the best bits from the others. → `{drawing}`
5. What does it show you that you didn't know? → `{finding}`

*Grounded in:* thumbnails and quick studies; several versions, then one.

**Look at it fresh** · takes draft, criterion · done · gives strength, counterpoint, doubt
1. Put it away for a while, overnight if you can, so you come back like a stranger. *(a wait: see below)*
2. Go through once without fixing anything. What's working? What would you hate to lose? → `{strength}`
3. Say what's actually there, plainly, as if to someone who can't see or hear it. → `{finding}`
4. Check it against what you said it's for. Where does it fall short? → `{counterpoint}`
5. Where did you get bored, lost or confused? Write the spot, not the fix. → `{counterpoint}`
6. What can't you judge yourself? What would you ask someone else? → `{doubt}`

*Grounded in:* describe before judging, and name what works first (Lerman's Critical Response Process; describe-first critique); time away (the drawer, incubation); keeping problems apart from fixes.

The wait in step 1 is an engine wait ("It's happened" to carry on). By the lifecycle rule it is listed on Home as resting ("Look at it fresh: resting since yesterday"), found again after a reload, and ended by "Look now" or setting the goal aside; it is not unfinished work.

**Make it better** · takes draft, counterpoint, strength · gives draft · revised, decision
1. Sort your problems: which are about the whole (what it's for, the order, something missing), which are small (a word, a colour, a note)? → `{counterpoint · big}`, `{counterpoint · small}`
2. Pick the single biggest one. What are two or three ways you could deal with it? → `{option}`
3. Choose one, and say why. → `{decision}`
4. Make the change on a copy, so the old one is still there. → `{draft · revised}`
5. Did it fix it? Did it break anything on your "keep" list? → `{counterpoint}`
6. Leave the small stuff until the big stuff stops moving.

*Grounded in:* big before small; one problem at a time; revising on a copy.

**Call it done** · takes draft, criterion · done · gives piece, next step
1. Look at what you said "done enough" means. Does it do those things? → `{finding}`
2. Compare it to not having made it, not to the perfect version. Is it better than nothing?
3. What's still bugging you? Which of those would anyone else notice? → `{counterpoint}`
4. Put the rest on a list for next time. → `{next step}`
5. Put it where it goes: send, post, print, hang, play it for someone. Add the link. → `{piece}`

*Grounded in:* done judged against an intention set at the start; shipping; leftovers become the next version.

### Notice

**Still the right goal?** · takes question or aim, finding, counterpoint · gives question · revised
1. What surprised you so far? → `{impression}`
2. Say what you're after again, in your own words, now. Has it drifted?
3. Why did you want this in the first place? Does what you've found change that?
4. Is there a nearby question or piece that's more interesting, more doable, or more useful? → `{question · revised}` (none or one)
5. If you switch, what carries over? If you stay, say why in a line.

*Grounded in:* asking whether the question itself is right, not only the answer (Argyris's double-loop learning); the aim moving as you make (Dorst and Cross).

**What would you change?** · takes the run · gives strength, doubt · method
1. What worked that you'd forget to do next time? → `{strength}` (kept in the routine)
2. What would you do differently? → `{doubt · method}`
3. For each: change the step it's about, now. (Shows the step, with Change this step.)
4. What's still puzzling you? → `{question · open}`

*Grounded in:* the after-action review (what was meant, what happened, why, what next); reviewing successes, not only failures.

## 7. Checkpoints

Miguel: "guidance and nudging at checkpoints where the UI can almost present a stepper or a wizard of sorts to gather input from the user to help them shape or restructure their current strategy."

The research's sharpest point: a checkpoint laid over every routine is the same instrumentation Miguel rejected for integration, in a new form, and prompts that always appear lose their effect and turn into box-ticking (refining report, §5). So the checkpoints split in two:

- **Inside the routine** (the person owns them): putting it together (B) and the end (E) are steps 7 and 11 of the skeleton. They can be reworded or deleted like any step.
- **Offered by the app** only at moments a routine cannot see: a piece coming back (A), being stuck (C), stopping (D). Each one restructures the strategy, not the content.

| | When | What it can change | How it shows |
|---|---|---|---|
| **A. A piece came back** | A sub-goal hands its output up, before the next sibling starts | A step of the routine the remaining siblings use; the routine for the remaining siblings; the remaining pieces (drop, reword, reorder, add) | One line: "Piece done. Anything to change before the next one?" with **Keep going** as the default; opens only if tapped |
| **B. Putting it together** | After step 6 of the skeleton | The break-down step; the question (`{question · revised}`) | Ordinary steps (7) |
| **C. I'm stuck** | The person taps "I'm stuck" on any step | Splits the step; swaps the routine at this place (fitting ones first); or sets the goal aside with the question that's blocking it | A short stepper |
| **D. Stopping for now** | Set aside, or leaving the run | Nothing in the routine; saves where you got to and the very next thing | Three fields, all optional, under a minute |
| **E. What would you change?** | The end of a goal | Steps of any routine used, each change with its reason | Ordinary steps (11); the app offers it only if the routine has no such step |

**A. A piece came back.** The screen first shows what came back and what you expected, so you don't have to remember. Then:
1. Is this what you thought you'd get? (yes / not quite / no, and a line)
2. What worked here that you'd want to do again? → offers Change this step on the routine just used
3. Anything you'd do differently on the next one? → edits the step for the pieces not yet started, or swaps their routine
4. Do the pieces left still make sense? → drop, reword, reorder or add; ends by naming the next piece

**C. I'm stuck.** Each answer is an ending of its own; "Back to the step" closes it with nothing changed.
1. What did you expect to happen here, and what's happening instead? → a `{doubt}` on the step, shown again at E
2. Could this be split into something you could do in a few minutes? → the step becomes two, or a sub-goal for just this part
3. Would a different way fit better? → lists routines that fit this place first; swap for this goal or from now on
4. Or set it aside: what would you need answered first? → `{question · open}`; the goal is set aside (with Undo) and Home shows that question as its next thing

**D. Stopping for now.**
1. Where did you get to? (filled in with the step and the last output; change it if you like)
2. What's the very next thing you'll do when you're back? → Home's row shows it
3. Anything in your head you'd lose overnight? → a note on the step

**Rules for every checkpoint** (from the refining report, §7):
1. One question per screen, with "2 of 3".
2. Three or four questions at most: length costs more than frequency.
3. Show, don't ask to remember: read back the expectation, the outputs and earlier notes.
4. Every question can be skipped; "Nothing to change" ends it, as an answer.
5. Leaving halfway keeps the answers given and drops back to the run; nothing is half-applied.
6. Every answer shows its change (the edited step, the swapped routine) before applying it, with Undo after.
7. End on the next step, never on a blank.
8. Fade: skipped several times running, A shrinks to its one line, and can be turned off for that routine. (The threshold is a guess; no study was found.)
9. Ask what worked, not only what went wrong.
10. Never suggest the answer: it lists your routines and values to choose from; it proposes no content.

**Lifecycle.** A checkpoint is something started, so it is declared in `src/goals/lifecycle.js` with its endings (done, "Nothing to change", Back to the step, left halfway), and `e2e/leave-halfway.cjs` gets a flow for walking away from each.

## 8. ThinkPad's moves and these starters

Proposed, not decided: ThinkPad's moves (`src/thinkpad/moves.js`) and these starters are the same operations, and the research suggests changes to both. If Miguel agrees, a move's prompt and the matching starter's first step say the same thing.

| ThinkPad move | Starter | Change the research suggests to the move |
|---|---|---|
| Clarify | Say it plainly | Add "how sure are you?" |
| Doubt | Find the weak spots | Lead with hindsight: "Say it turned out wrong: why?" |
| Support | Back it up | Add "would you see this even if you were wrong?" |
| Branch | Open up the options / Argue the other side | Nothing argues the other side fairly; a new move, or wording on Branch |
| Reframe | Still the right goal? | — |
| Resolve | Choose | Add "what would make you come back to this?" |

Changing ThinkPad's moves is a separate decision, recorded separately.

## 9. What this changes in `goals-design.md`

- §3: *strength* added; sureness from a short list; the common qualifiers (§3 above).
- §5: the skeleton is *Reach a goal* (§5 above); *Research a topic* in §13 is a person's copy of it with Ask and Find starters in its open places.
- §8: checkpoints A, C, D join "Change this step" as the ways refinement happens during the work.
- §11: checkpoints, and a resting wait, join the lifecycle table.
- §13: "11 of 30 sponsored" is data, not an experiment result (fixed).

## 10. Open questions

1. **Add *strength* as a type**, or use `impression · keep`? (Proposed: add it.)
2. **The sureness list:** a hunch, leaning, pretty sure, near certain. Right words?
3. **Checkpoint A by default:** on, as a one-line offer that fades (proposed), or off until turned on?
4. **ThinkPad's moves:** align them with these starters (§8)?
5. **Verify the grounding:** allow the blocked hosts so the sources can be read in full, or accept search-summary grounding for a first version? (Proposed: accept it for now; the prompts will be tested by use anyway.)
