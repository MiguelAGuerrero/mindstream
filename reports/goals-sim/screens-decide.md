# Screens of “Decide something”, as the app shows them today

Recorded from the real implementation (Goals slice 5, master at 3d88188) by driving the engine through the shipped routine with placeholder answers: lists of 2 at the first level (3 options), none deeper. 36 screens. Each screen is one step; the person answers the field (if any) and taps the button. Before these: the Start a goal wizard (aim, kind, done enough, limits, earlier goal, plan preview); its aim answers screen 1 automatically.

## 1. What do you need to decide? Say it in a sentence.
- ends with: your aim
- field: Your aim
- button: Next

## 2. What are you really deciding about “<your aim 1>”, and why does it matter?
- starts from: your aim
- ends with: your question
- field: Your question
- button: Next

## 3. Open up the options
- what it's for: What you’re really after, then every way to go, including none.
- starts from: your question
- ends with: the option, what matters
- button: Begin

## 4. [Open up the options] What are you really after with “<your question 1>”? Why does that matter? Ask why once more.
- starts from: your question
- ends with: what matters
- field: What matters
- button: Next

## 5. [Open up the options] List every way you could go, including doing nothing and doing both.
- ends with: the option
- field: The option
- button: Next

## 6. [Open up the options] If none of those were allowed, what would you do?
- ends with: the option
- field: The option
- button: Next

## 7. [Open up the options] Has anyone faced something like this? What did they do?
- ends with: the option
- field: The option
- button: Next

## 8. Put “<what matters 1>” in order, most important first, before you look at “<the option 1>, <the option 2> and <the option 3>” again.
- starts from: what matters, the option
- button: Next

## 9. [“<the option 1>”] Try it on
- what it's for: One option pictured as an ordinary week, and what you’d need to know.
- starts from: this option
- ends with: what you found
- button: Begin

## 10. [“<the option 1>” › Try it on] Picture choosing “<the option 1>”. What would an ordinary week look like?
- starts from: the option
- ends with: what you found
- field: What you found
- button: Next

## 11. [“<the option 1>” › Try it on] What would you need to know or try to be sure? Find it out, or try it small, and note what you learn.
- ends with: what you found
- field: What you found
- button: Next

## 12. [“<the option 1>” › Try it on] Who has chosen “<the option 1>”? What would they tell you?
- starts from: the option
- ends with: what you found
- field: What you found
- button: Next

## 13. [“<the option 2>”] Try it on
- what it's for: One option pictured as an ordinary week, and what you’d need to know.
- starts from: this option
- ends with: what you found
- button: Begin

## 14. [“<the option 2>” › Try it on] Picture choosing “<the option 2>”. What would an ordinary week look like?
- starts from: the option
- ends with: what you found
- field: What you found
- button: Next

## 15. [“<the option 2>” › Try it on] What would you need to know or try to be sure? Find it out, or try it small, and note what you learn.
- ends with: what you found
- field: What you found
- button: Next

## 16. [“<the option 2>” › Try it on] Who has chosen “<the option 2>”? What would they tell you?
- starts from: the option
- ends with: what you found
- field: What you found
- button: Next

## 17. [“<the option 3>”] Try it on
- what it's for: One option pictured as an ordinary week, and what you’d need to know.
- starts from: this option
- ends with: what you found
- button: Begin

## 18. [“<the option 3>” › Try it on] Picture choosing “<the option 3>”. What would an ordinary week look like?
- starts from: the option
- ends with: what you found
- field: What you found
- button: Next

## 19. [“<the option 3>” › Try it on] What would you need to know or try to be sure? Find it out, or try it small, and note what you learn.
- ends with: what you found
- field: What you found
- button: Next

## 20. [“<the option 3>” › Try it on] Who has chosen “<the option 3>”? What would they tell you?
- starts from: the option
- ends with: what you found
- field: What you found
- button: Next

## 21. How does each of “<the option 1>, <the option 2> and <the option 3>” do on what matters most? Where does each one really lose?
- starts from: the option
- ends with: what cuts against it
- field: What cuts against it
- button: Next

## 22. Which of “<the option 1>, <the option 2> and <the option 3>” would be hard to undo? List them, or leave it empty.
- starts from: the option
- ends with: the options that are hard to undo
- field: The options that are hard to undo (one per line)
- button: Next

## 23. [“<the options that are hard to undo 1>”] Find the weak spots
- what it's for: Months from now it went wrong: what happened, and what everything rests on.
- starts from: this option
- ends with: your doubt, what it all rests on, the next step
- button: Begin

## 24. [“<the options that are hard to undo 1>” › Find the weak spots] Jump ahead: it’s months from now and “<the options that are hard to undo 1>” turned out wrong. What happened? Write the story.
- starts from: your claim
- ends with: your doubt
- field: Your doubt
- button: Next

## 25. [“<the options that are hard to undo 1>” › Find the weak spots] What are you taking for granted, about how things work or what matters?
- ends with: what you’re taking for granted
- field: What you’re taking for granted
- button: Next

## 26. [“<the options that are hard to undo 1>” › Find the weak spots] Of “<what you’re taking for granted 1>”, which would sink the whole thing if it were false?
- starts from: what you’re taking for granted
- ends with: what it all rests on
- field: What it all rests on
- button: Next

## 27. [“<the options that are hard to undo 1>” › Find the weak spots] Take each of those: what early sign would tell you, and what’s the smallest check you could do now?
- ends with: the next step
- field: The next step
- button: Next

## 28. Choose
- what it's for: What matters first, then your call, its reason, and the next thing to do.
- starts from: the option, what matters, what you found, what cuts against it, your doubt, what it all rests on
- ends with: your decision, the next step
- button: Begin

## 29. [Choose] With “<what matters 1>” first and “<what you found 1>, <what you found 1> and <what you found 1>” beside you, which of “<the option 1>, <the option 2> and <the option 3>” comes out ahead?
- starts from: what matters, what you found, the option
- button: Next

## 30. [Choose] Weigh “<what cuts against it 1>”, “<your doubt 1>”, and what it all rests on, “<what it all rests on 1>”. Does it still come out ahead?
- starts from: what cuts against it, your doubt, what it all rests on
- button: Next

## 31. [Choose] Your call, and the one-line reason.
- ends with: your decision
- field: Your decision
- button: Next

## 32. [Choose] What’s the very next thing you’ll do about it?
- ends with: the next step
- field: The next step
- button: Next

## 33. What would make you come back and change “<your decision 1>”?
- starts from: your decision
- ends with: what would change your mind
- field: What would change your mind
- button: Next

## 34. What would you change?
- what it's for: How you went about it: what to keep doing, and what to do differently.
- ends with: what worked in how you went about it, what you’d do differently
- button: Begin

## 35. [What would you change?] What worked in how you went about this, that you’d forget to do next time?
- ends with: what worked in how you went about it
- field: What worked in how you went about it
- button: Next

## 36. [What would you change?] What would you do differently next time?
- ends with: what you’d do differently
- field: What you’d do differently
- button: Finish
