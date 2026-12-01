# Goals starter routines: research on inquiry operations

Scope: the eight inquiry operations in the brief (aim → question through findings → synthesis), for the Goals starter routines described in `docs/goals-design.md` §3 and §13. Date: 2026-11-30.

## How this was researched, and its limits

- **Every claim below comes from web search result summaries.** Fetching pages was blocked in this session: rightquestion.org, hapgood.us, math.berkeley.edu, people.math.harvard.edu and en.wikipedia.org all failed to resolve, so no primary text was read directly. Where a summary quoted a source, the wording is given as the summary reported it. To verify against primary text, those hosts have to be allowed in the session's network settings.
- URLs are the ones the search returned for each point. Where the search said it found nothing, this report says "not found in my search".
- The draft prompts are mine. They put the methods into plain words and are meant to be tested, not treated as settled.

---

## 1. aim → question (framing a good question)

**Methods**

- **Question Formulation Technique (Right Question Institute; Rothstein and Santana).** Start from a focus prompt. Produce as many questions as you can without stopping to discuss, judge or answer them, and turn statements into questions. Then improve them by switching between closed and open forms, prioritise three, and say why those three. (Search summary; sources: [Rothstein and Santana 2011](https://www.fisme.science.uu.nl/publicaties/literatuur/2011_rothstein_santana_questioning.pdf), [RQI "What is the QFT?"](https://rightquestion.org/what-is-the-qft/), [QFT one-pager](https://xplorlabs.org/wp-content/uploads/2025/04/QFT-One-Pager.pdf).)
- **Topic → question → significance (Booth, Colomb and Williams, *The Craft of Research*).** Fill in one sentence: "I am studying ___ because I want to find out what/why/how ___ in order to help my reader understand ___." It forces a topic to become a question and the question to have a reason. (Search summary of secondary writing-centre handouts: [CGU handout](https://my.cgu.edu/writing-rhetoric/wp-content/uploads/sites/9/2021/11/CGU-CWR-Research-Question-Workshop-Handout.pdf), [Baruch](https://blogs.baruch.cuny.edu/writingcenter/identifying-a-research-question-with-significance), [Washington College](https://washcoll.edu/people_departments/offices/writing-center/Files/Thinking%20Like%20a%20Researcher_updated%208_20.pdf).)
- **Reframing (Wedell-Wedellsborg, "Are You Solving the Right Problems?", HBR 2017).** Before analysing a problem, ask what problem you are really trying to solve. In the slow-elevator story, the fix that worked (a mirror) did not answer the problem as it was stated. Named practices that could be confirmed: "Analyze positive exceptions" and "Question the objective". (Search summary: [article PDF via Aspen Institute](https://www.aspeninstitute.org/wp-content/uploads/2026/06/Are-You-Solving-the-Right-Problems_-Thomas-Wedell-Wedellsborg.pdf), [InfoQ](https://www.infoq.com/articles/problem-reframing-method).)
- **Scoping "How might we" questions (design practice).** A question can be too broad ("redesign dessert") or too narrow ("a cone that doesn't drip"). Ladder it up or down to fix the scope, and do not build a solution into the question ("design an app to…"). (Search summary: [NN/g](https://www.nngroup.com/articles/how-might-we-questions/), [Salesforce Trailhead](https://trailhead.salesforce.com/content/learn/modules/challenge-framing-and-scoping/create-effective-how-might-we-statements).)

**What novices get wrong:** settling on the first question they write. Judging questions while still producing them. Asking a topic rather than a question. Building the answer or solution into the question. Scoping too broadly to act on, or so narrowly that nothing is left to find.

**Draft prompts** (aim → question)
1. Write down every question you have about this. Don't answer or judge any of them yet.
2. Take one yes/no question and turn it into a why or how question, and one open question into a yes/no one. Which version is more useful?
3. Pick the three that matter most. Why those three?
4. Finish this sentence: "I want to find out ___ so that ___."
5. Is this the real problem, or a symptom of something else? What would you ask if you couldn't fix it the obvious way?
6. Could you start on it this week? If not, is it too big? If it barely matters, is it too small?

---

## 2. question → smaller questions (decomposition)

**Methods**

- **Pólya, *How to Solve It*.** To understand a problem, ask: What is the unknown? What are the data? What is the condition? Then, to plan: Do you know a related problem? Could you solve a part of the problem? Could you keep only part of the condition? (Search summary: [Wikipedia](https://en.wikipedia.org/wiki/How_to_Solve_It), [Harvard transcription](https://people.math.harvard.edu/~knill/teaching/math21b2001/polya/index.html), [MTSU chart](https://www.mtsu.edu/faculty/dotts/docs/Polya-Problem-Solving-Chart.pdf).)
- **Issue trees and MECE (consulting practice).** Split a question into sub-questions that do not overlap and together cover it ("mutually exclusive, collectively exhaustive"). Check each pair of branches for overlap and ask what is missing. A common stopping rule: stop splitting a branch once one person could go and look into it directly this week, usually two or three levels down. (Search summary: [Think Insights playbook](https://thinkinsights.net/playbooks/problem-structuring-hypothesis-driven-consulting-playbook-issue-trees-mece), [Wikipedia: Issue tree](https://en.wikipedia.org/wiki/Issue_tree), [BYU consulting notes](https://byu-strategy.github.io/management-consulting/02-core-skills.html).)
- **Hypothesis trees.** A variant where each branch is something to prove or disprove with data. (Search summary, same sources.)

**What novices get wrong:** sub-questions that overlap or leave gaps. Splitting forever with no stopping rule. Splitting a question that could be answered directly. Producing sub-questions that are really topics.

**Draft prompts** (question → question · sub)
1. What exactly are you trying to find out, and what do you already know?
2. Could you answer it by looking in one place or asking one person? If so, don't split it.
3. What smaller questions would you need answered first?
4. Do any of them overlap? Is anything missing that would still leave the big question open?
5. Have you answered something like this before? What did you ask then?

**Design note:** §13's base case, "Can it be broken down? (none if not)", has no test for when to stop. The stopping rule in prompt 2 gives the person one.

---

## 3. question → hypothesis (stating an expectation before looking)

**Methods**

- **Preregistration (open-science practice).** Write predictions down before collecting or analysing data. This guards against hindsight bias ("I knew it all along"), and against the "garden of forking paths", where later choices quietly turn a confirmatory study into an exploratory one. Brief predictions are acceptable. (Search summary: [Experimentology ch. 11](https://langcog.github.io/experimentology-dev/011-prereg.html), [Psychonomic Society](https://featuredcontent.psychonomic.org/prediction-pre-specification-and-transparency/).)
- **Strong inference (Platt 1964, *Science*).** Draw up several alternative hypotheses, not one. Design a test that would exclude some of them, then repeat with what remains. (Search summary: [Platt 1964, WHOI copy](https://www.whoi.edu/cms/files/platt64sci_72743.pdf), [Wikipedia](https://en.wikipedia.org/wiki/Strong_inference).)
- **Hypothesis-driven issue trees.** Start from a best guess as a road map, then ask what analysis would prove or disprove it. (Search summary: sources in §2.)
- Popper's falsifiability: not found in my search (the query returned nothing on it).

**What novices get wrong:** holding only one hypothesis. Stating it too vaguely to be wrong. Writing it after seeing the evidence. Never saying what would count against it.

**Draft prompts** (question → hypothesis)
1. Before you look anything up, write down what you expect to find.
2. What else could be true instead? Write at least one other answer.
3. For each one, what would you expect to see if it were right?
4. What would you have to see to change your mind?
5. How sure are you, roughly: a hunch, fairly sure, or certain?

**Design note:** §13's Weigh step takes hypothesis and finding. Practice says to hold competing hypotheses and look for evidence against each one (see §8). The routine should allow several hypotheses, and Weigh should ask what goes against each.

---

## 4. question → source (deciding where to look)

**Methods**

- **Primary vs secondary (library guidance).** What makes a source primary or secondary is how close its author was to the event or work, not its format, and the same item can be primary in one discipline and secondary in another. There is no quality ranking between the two; match the type to the question. A secondary source's bibliography is a fast route to primary ones. (Search summary: [eCampusOntario, Choosing Sources](https://ecampusontario.pressbooks.pub/choosingsources/chapter/sources-to-meet-needs/), [Tarleton](https://tarleton.edu/library/?p=1275), [Indiana](https://guides.libraries.indiana.edu/essentials/primary).)
- **Find better coverage (SIFT, Caulfield).** Instead of settling for the first source, look for the best available coverage of the claim. (Search summary: [Caulfield, Web Literacy for Student Fact-Checkers, Four Moves](https://pressbooks.pub/webliteracy/chapter/four-strategies/).)
- **People as sources (*The Mom Test*, Fitzpatrick).** Ask people about their own lives and specific past events ("When was the last time…? Walk me through it"). Do not ask for opinions about your idea or about the future, because hypothetical questions get polite, worthless yeses. (Search summary: [McMaster copy](https://theforge.mcmaster.ca/wp-content/uploads/2024/02/The-Mom-Test.pdf), [mtlynch book report](https://mtlynch.io/book-reports/the-mom-test/).)
- Guidance on finding experts or doing informational interviews ("who would know"): not found in my search.

**What novices get wrong:** taking whatever comes up first. Using only secondary summaries when the original is reachable. Forgetting that people, records and their own observation are sources. Asking people for opinions rather than for what happened.

**Draft prompts** (question → source)
1. Who would know this first-hand: who saw it, made it, measured it, or lives with it?
2. Where would the original be: the study, the recording, the document, the thing itself?
3. Is there a good overview someone has already written? Check what it points to.
4. Could you look for yourself instead of reading about it?
5. If you ask a person, what did they actually do or see, not what they think?
6. Which of these can you reach this week?

---

## 5. source → finding, quote, doubt (reading critically)

**Methods**

- **Lateral reading (Wineburg and McGrew 2019, *Teachers College Record*).** In this study, professional fact checkers left an unfamiliar site after a quick scan and opened new tabs to see what others said about it. Historians and students stayed on the page and were taken in by logos and domain names. The fact checkers "arrived at more warranted conclusions in a fraction of the time". The sample was small and deliberately non-random (45 people). In a later study, two 75-minute lessons made a modest but significant difference. (Search summary: [Stanford purl](https://purl.stanford.edu/yk133ht8603), [Stanford GSE news](https://ed.stanford.edu/news/stanford-scholars-observe-experts-see-how-they-evaluate-credibility-information-online), [journal DOI](https://journals.sagepub.com/doi/10.1177/016146811912101102).)
- **SIFT (Caulfield, 2019).** Four moves: Stop; Investigate the source; Find better coverage; Trace claims, quotes and media to their original context. Most web content is not original, so go upstream to where a claim started. If you get lost, circle back and start again with better search terms. SIFT was meant to replace checklist approaches such as CRAAP, which Wineburg calls fit for "the web circa 2001". (Search summary: [Caulfield textbook](https://pressbooks.pub/webliteracy/chapter/four-strategies/), [hapgood.us SIFT post](https://hapgood.us/2019/06/19/sift-the-four-moves/), not read directly.)
- **Reading like a historian (Wineburg / Stanford History Education Group).** Four moves. Sourcing: who made it, when and why. Contextualising: the time and place it came from. Corroborating: what other accounts say. Close reading: the claims, the evidence and the word choice. (Search summary: [Connecticut DOE PDF](https://portal.ct.gov/-/media/sde/ct-core-standards/2016/04/reading_like_a_historian.pdf), [History News Network](https://historynewsnetwork.org/article/143637).)
- CRAAP (Currency, Relevance, Authority, Accuracy, Purpose): included only as the checklist that lateral reading was set against. A search for a direct critique of CRAAP found nothing beyond the Wineburg quote above.

**What novices get wrong:** judging a source from inside it (how it looks, its "About" page). Reading deeply before checking who is behind it. Accepting a quote or statistic secondhand without tracing it. Paraphrasing in a way that drifts from what was actually said.

**Draft prompts** (source → finding, quote, doubt)
1. Before you dig in: look up who made this and what others say about them. Who pays for it?
2. What is its main point, in one line? (finding)
3. Copy their exact words on that point, with where you found them. (quote)
4. Where did they get it? Follow it back to where it started, if you can.
5. Does anyone else, independent of them, say the same or the opposite?
6. What makes you doubt it? (doubt)

**Design note:** in practice, reading a source often gives *another source*: the original behind a claim, or better coverage. §13's *Read a video* gives finding, quote and doubt, but not source. Reading routines should be able to give `{source}` too, so that tracing upstream is a For each like any other.

---

## 6. question + criterion → data (systematic observation)

**Methods**

- **Operational definitions and coding schemes (behavioural observation).** Before observing, state exactly what must be seen to score each category. Categories should be explicit, exhaustive and mutually exclusive, and kept in a written codebook. (Search summary: [TU Delft lecture](https://ocw.tudelft.nl/wp-content/uploads/lecture_5_ERM_2010.pdf), [EBSCO observational methods](https://www.ebsco.com/research-starters/psychology/observational-methods-psychology-research).)
- **Observer bias, drift and reliability.** What an observer expects can lead to under- or over-reporting. Coders also drift and change how they apply the categories over time. The standard check is a second person coding the same items independently and comparing the results (for example with Cohen's kappa). (Search summary: [PMC IRR tutorial](https://pmc.ncbi.nlm.nih.gov/articles/PMC3402032), [SCOBe glossary](https://pure.uva.nl/ws/files/289513819/11135_2024_1969_MOESM1_ESM.pdf).)
- **Selection and survivorship bias.** A convenience sample ("who was available") is not representative. Looking only at what survived a filter makes results look better than they are. Plans made in advance reduce bias in what gets selected and reported. (Search summary: [Wikipedia: Selection bias](https://en.wikipedia.org/wiki/Selection_bias), [Wikipedia: Survivorship bias](https://en.wikipedia.org/wiki/Survivorship_bias), [Qualtrics](https://www.qualtrics.com/experience-management/research/selection-bias/).)
- Stopping rules and sample size for informal tallies: not found in my search.

**What novices get wrong:** deciding categories while counting. Counting what is easy to reach. Changing the rule halfway through. Dropping unclear cases silently. Stopping when the numbers look interesting.

**Draft prompts** (question, criterion → data)
1. Before you start: what exactly counts as a yes? Write the rule so someone else could apply it.
2. Where will your examples come from, and what might that leave out?
3. How many will you look at? Decide now, before you see any results.
4. Make a column for "unclear" and keep those cases. Don't drop them.
5. Halfway through: are you still applying the rule the same way?
6. If you can, ask someone else to count a few. Do you agree?

**Design note:** §13's *Sample and tally* takes a criterion first, which matches practice. The worked example's later fix ("search logged out") is a selection-bias repair; prompt 2 would have caught it before the run. Also, "Sponsorship disclosed in 11 of 30" is labelled an *experiment result*, but by §3's definitions it is *data* or a *finding*: nothing was tested. Starters should keep the two apart.

---

## 7. hypothesis → experiment result (small, cheap experiments)

**Methods**

- **Riskiest assumption test (Higham 2016; Lean Startup "leap of faith" assumptions).** Find the belief the idea cannot survive being wrong about, and run the smallest test of that one belief, ideally this week. (Search summary: [Hacker Noon, "The MVP is dead, long live the RAT"](https://hackernoon.com/the-mvp-is-dead-long-live-the-rat-233d5d16ab02), [Product Talk ch. 10](https://www.producttalk.org/ch-10-testing-assumptions.md), [Tilburg toolbox](https://www.tilburguniversity.edu/campus/entrepreneurship/toolbox/riskiest-assumptions).)
- **Test card and learning card (Strategyzer, *Testing Business Ideas*).** Before the test, write down what you believe, what you will do, what you will measure, and "we are right if…". Afterwards, record what you observed, what you learned and what you will do next. (Search summary; the "we are right if" cut-off was described by one practitioner as "a probe for reflection". [echai.ventures summary](https://echai.ventures/startingup/r/testing-business-ideas-a-field-guide-for-rapid-experimentation--bc-r122).)
- **Strong inference (Platt).** Choose the test that could rule out an alternative, not one that can only agree with you. (Search summary: §3 sources.)

**What novices get wrong:** testing the easy part rather than the risky one. Building too much before testing. Setting no pass mark in advance, so any result can be read as success. Designing a test that could not come out against them.

**Draft prompts** (hypothesis → experiment result)
1. Which of your guesses, if wrong, would sink the whole thing?
2. What's the smallest, quickest way to check it?
3. Before you run it: what result would mean you were wrong?
4. Run it. What actually happened, in plain numbers or words?
5. Was that what you expected? What will you do differently now?

---

## 8. findings → one finding + disagreements + open questions (synthesis)

**Methods**

- **Synthesis matrix (library guidance for literature reviews).** Organise by theme, not by source. Put the themes or sub-questions in rows and the sources in columns, with a column for your synthesis, so agreements and gaps can be seen. (Search summary: [JHU guide](https://guides.library.jhu.edu/lit-review/synthesize), [Sheffield](https://www.sheffield.ac.uk/study-skills/writing/critical/literature-review), [Duke](https://guides.library.duke.edu/litreviews/synthesize).)
- **Corroboration (reading like a historian).** Set accounts side by side to judge what is probable and where they disagree. (Search summary: §5 sources.)
- **Analysis of Competing Hypotheses (Heuer, *Psychology of Intelligence Analysis*, ch. 8).** List every plausible hypothesis and test each piece of evidence against each one. Weigh evidence by *diagnosticity*, that is, by whether it separates the hypotheses. Evidence consistent with all of them tells you little. Try to disprove the hypotheses rather than prove them, run a sensitivity check ("what if this key evidence is wrong?"), and name what to watch for next. (Search summary: [Wikipedia](https://en.wikipedia.org/wiki/Analysis_of_competing_hypotheses), [NATO STO report](https://www.sto.nato.int/publications/STO%20Meeting%20Proceedings/STO-MP-SAS-114/MP-SAS-114-ANN-G.pdf), [SANS](https://isc.sans.edu/diary/22460).)

**What novices get wrong:** summarising source by source instead of across them. Counting supporting evidence while ignoring evidence that fits every answer. Smoothing over disagreements. Leaving open questions out of the result.

**Draft prompts** (finding → finding, counterpoint, question · open)
1. Put what you found next to each other. Where do they agree?
2. Where do they disagree? Write each disagreement down as it is. Don't resolve it yet.
3. Which findings would look the same whichever answer is true? Set those aside.
4. In one or two sentences, what do the rest say together?
5. If your strongest finding turned out wrong, would that change the answer?
6. What's still unanswered?

**Design note:** §13's *Answer a question* steps 5 to 7 already match this (together → disagree → unanswered). The main gap is ACH's diagnosticity move (prompt 3), which keeps a pile of agreeable findings from passing as proof.

---

## Where practice disagrees with or should change the design

1. **Question framing should diverge before it converges.** Step 1 of *Research a topic* ("What do you want to know?" → one `{question}`) skips the move practice agrees on: produce many, then choose. An aim → question starter should give a list and then a selection (`{question}` → `{question · chosen}`).
2. **Reading should start outside the source.** Practice says check who is behind a source before reading it deeply, and trace claims upstream. Reading routines should give `{source}` (the original, or better coverage) as well as finding, quote and doubt.
3. **Use more than one hypothesis, and weigh against them.** Platt and Heuer both say to hold rival hypotheses and try to disprove them. Weigh should ask what goes against each hypothesis, and which findings fit every answer.
4. **Decomposition needs a stopping test**, such as "can one person look this up directly?". Without one, "none" has no criterion.
5. **Keep experiment result and data apart.** The worked example labels a tally as an experiment result. A starter's prompt 3 ("what result would mean you were wrong", decided in advance) is what makes something an experiment.
6. **People are sources, but they need their own reading routine** ("Ask a person": past specifics, not opinions). Nothing in §13 covers it, and the §3 vocabulary allows it.
