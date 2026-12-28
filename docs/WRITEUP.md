# Alibi: right answer, wrong method

**Track:** App/Software Development

**Live:** https://suryabhattiprol.github.io/alibi/
**Code:** https://github.com/suryabhattiprol/alibi

## The problem

Ten out of ten looks like understanding. It may not be. A pupil who reads decimals as whole numbers believes 0.45 beats 0.5,
because 45 beats 5. On the 21-question sample quiz in Alibi, which we wrote to show the effect, that pupil scores 20, because on most pairs the wrong method gives the right answer.
The teacher sees a good mark, and the lesson moves on.

This is well studied. Steinle and Stacey gave a Decimal Comparison Test to more than 3,000 students in Grades 4 to 10,
with items chosen to tell different kinds of decimal thinking apart. A sheet written for practice need not do that.

## Inspiration

Researchers choose questions to separate right thinking from wrong thinking.
We wanted to know, for any sheet a teacher already has: what could a pupil get wrong in their head and still get right on paper?

## The solution

A teacher uploads the worksheet they already have (PDF or Word) or types it in. Alibi reads the questions, runs ten wrong
methods over them, and says in plain words which mistakes the sheet would miss and which extra question catches each one.
It then prints the worksheet with those questions and an answer key that notes what a particular wrong answer may mean.
When the work comes back, the teacher can type in one pupil's answers and see which wrong method explains them.

## How we built it

Plain JavaScript, no server and no AI model. PDF text is read with PDF.js, Word files are unzipped in the browser, and
questions are rebuilt from their position on the page. Each wrong method is a small function on digit strings, so 0.30 keeps its zero.
The search tries one question, then two, and so on, so its answer is the minimum within its pool. Tests check the search
against brute force on random sheets, and four of the five subtraction methods matched a separate Python version on 3,000 random whole-number sums.

## How we tested and revised it

We built Alibi on 28 December 2026.

- **Engine.** 16 automated tests cover the wrong methods, the search for extra questions, reading lines from files and
  explaining a pupil's answers.
- **Files.** We uploaded one Word file and one PDF that we made ourselves, and checked the questions read against them.
  Other layouts may not read as well, so the app shows what it read and lets the teacher correct it.
- **Honesty of the results.** An early version treated a sheet that never needs borrowing as if a method had slipped
  through. It is now reported separately as "Never tested".
- **Design.** The first version read like a presentation of the idea. After feedback we rebuilt it around a teacher's
  task: upload, check what was read, see the gaps, print. Later rounds removed text and decoration.
- **Real material.** The audit below ran the engine over published activities, and did not find what we first expected.

## Challenges

- **Not every clean score is a blind spot.** A sheet with no borrowing is not faulty, so "Never tested" is reported separately.
- **One wrong answer is not a diagnosis.** It can be a slip. Alibi tells the teacher where to look, not what a child thinks.

## Evaluation

We ran the engine over 16 small activity sets (84 questions) from Illustrative Mathematics K-5 (CC BY 4.0).
**No set let an asked-for wrong method score 90% or more.** Two things did stand out:

- 12 of the 15 subtraction sets never ask for a borrow across a zero, so these sets cannot show that habit. Three of the 12
  involve no borrowing at all.
- In the one comparison set, four of the five wrong methods miss only a single question, 0.3 against 0.30. Without it they
  would score full marks.

These are short activities, not printed worksheets, from one publisher, with one comparison set. They say nothing about how
common blind spots are in general. Method, exclusions and hand checks are in `audit/`.

## Limits and next steps

No teacher or pupil has tried Alibi, and the wrong methods are modelled rather than observed. The next step is a small trial:
a teacher adds Alibi's questions to a sheet they were going to set anyway, then asks each pupil who misses one to explain.
If those explanations do not match the method Alibi named more often than not, the naming is not useful.

## Credits

Brown and Burton's BUGGY (1978) modelled subtraction bugs to diagnose them. Vermeulen and others (2020) showed that the
digits in a subtraction item affect what it can reveal. MalruleLib (2026) catalogues executable misconceptions. We did not find
a tool that audits a teacher's existing worksheet. An AI coding agent helped build this project. The app itself uses no AI.
