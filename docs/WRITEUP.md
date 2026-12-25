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

Paste the questions. Alibi runs ten wrong methods over them and lays the results out as a line-up: one row per method,
one column per question. Methods that slip through are stamped "Got away". Press **Expose it** and Alibi finds the fewest
questions that catch them. For the sample decimals quiz, five methods get through and two added questions catch all five:
0.3 against 0.30, and 0.3 against 0.25. They are a short check to mark on its own: mixed into the total score, one miss
still looks like 95%.

## How we built it

Plain JavaScript, no server and no AI model. Each wrong method is a small function on digit strings, so 0.30 keeps its zero.
The search tries one question, then two, and so on, so its answer is the minimum within its pool. Tests check the search
against brute force on random sheets, and four of the five subtraction methods matched a separate Python version on 3,000 random whole-number sums.

## Challenges

- **Not every clean score is a blind spot.** A sheet with no borrowing is not faulty, so "Never asked" is reported separately.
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
