# Audit results (run 2026-12-28)

Selection follows RULE.md and its Amendment 1. Numbers come from results.json.

## What was audited
16 sets, 84 items, all from one publisher: Illustrative Mathematics IM K-5 Math (CC BY 4.0).
1 comparison set (7 items) and 15 subtraction sets (77 items). A set is one activity or
warm-up block; 8 of the 15 subtraction sets are short "number talk" warm-ups. No practice-page
problem reached 4 bare items, so none of these is a printed worksheet in the usual sense.
Unread lines: 0.

Status: **blind** = the skill is asked and the wrong method still scores 90% or more;
**seen** = the set exposes the method; **untested** = the skill is never asked;
**n/a** = no question the method applies to (no decimals).

## Per-method counts

Decimal comparison (1 set):

| Wrong method | blind | seen | untested | n/a | score on the set |
|---|---|---|---|---|---|
| Decimals are whole numbers | 0 | 1 | 0 | 0 | 6/7 |
| Longer is bigger | 0 | 1 | 0 | 0 | 6/7 |
| Shorter is bigger | 0 | 1 | 0 | 0 | 6/7 |
| Only the front counts | 0 | 1 | 0 | 0 | 2/7 |
| The point is decoration | 0 | 1 | 0 | 0 | 6/7 |

Four of the five methods are wrong on exactly one item, 0.3 and 0.30. Without that item
each would score 6/6. This is one set and says nothing about comparison sheets in general.

Subtraction (15 sets):

| Wrong method | blind | seen | untested | n/a |
|---|---|---|---|---|
| Take small from big | 0 | 12 | 3 | 0 |
| Borrowing is free | 0 | 12 | 3 | 0 |
| Stuck means zero | 0 | 12 | 3 | 0 |
| Borrow past the zeros | 0 | 3 | 12 | 0 |
| Line up the last digits | 0 | 0 | 1 | 14 |

Sets with no borrowing at all (reported separately): 3, namely sub-01, sub-08 and sub-13.
They account for the 3 "untested" entries in the first three rows. 12 of 15 sets never ask
for a borrow across a zero.

## Outside the rule, not in the counts above
The cap of 15 subtraction sets left 3 qualifying decimal blocks (Grade 5 Unit 5 Lesson 16).
Graded for information only: the first three methods are seen on 3 of 3; "Borrow past the
zeros" seen 1, untested 2; "Line up the last digits" seen 2, untested 1. Because of the
processing order, the headline sets barely include decimal subtraction.

## Licence gate and sources
| Source | Outcome |
|---|---|
| IM K-5 (im.kendallhunt.com) | Used. robots.txt has no rules; pages state CC BY 4.0; IM terms bar automated access only if it overloads servers or circumvents controls. No separate Kendall Hunt terms page was found (only a privacy policy). |
| OpenStax Prealgebra 2e | Dropped. The book says it may not be ingested into large language models or generative AI offerings without written permission. One section page (5.1) was fetched to read this notice and then deleted; no items were taken. |
| EngageNY / Eureka (nysed.gov) | Dropped. robots.txt disallows ClaudeBot and anthropic-ai. No mirror was used. |
| Open Up Resources | Not used: would repeat IM content. |
| Core Knowledge Math | Passed the robots and terms check; no lesson material taken. Its K-5 unit titles appear to follow IM's (inferred, not verified), so it would likely double count. |

## Exclusions
| Reason | Comparison | Subtraction |
|---|---|---|
| Blocks examined | 79 | 168 |
| Blocks with 1 to 3 bare items (below the 4-item floor) | 0 | 27 |
| Expression inside a sentence or story | | 85 expressions |
| Worked equation, answer already printed | | 30 expressions |
| Statement with the symbol already printed | 15 expressions | |
| Fill in a number between two others | 5 expressions | |
| Fraction comparison | 7 expressions | |
| Order a list of 3 or more numbers | 7 blocks | |
| Worked example found by hand check | | 3 lines |
| Qualifying blocks beyond the cap | 0 | 3 |

The reason counts come from pattern matching in extract.py and are approximate. "Inside a
sentence" includes real questions such as "Find the value of 189 - 73 in your own way";
the rule takes only items standing on their own line. Cool-down questions are behind a
teacher sign-in and were not read. Items drawn only inside images cannot be read.

## Hand check
Compared by eye with the raw page HTML, not with a rendered browser view:

| Set | Layout | Result |
|---|---|---|
| com-01 | fill-in-the-blank list beside a number line | 7 of 7 match |
| sub-02 | bulleted mental-math warm-up | 4 of 4 match |
| sub-03 | numbered list after a worked figure | 5 of 5 match |
| sub-11 | grid of 15 sorting cards | 15 of 15 match |
| sub-12 | numbered list with work space | 6 of 6 match |
| Grade 2 Unit 2 Lesson 8, Activity 2 | worked example beside a list | **error found** |

The error: "65 - 28", the heading of an already solved example, had been taken as a question.
It was removed, which left 3 items, so that block no longer qualifies and the next one in
order became sub-15. The other subtraction sets were compared with the text extracted from
their blocks, which is a weaker check because it shares code with the extraction.

## Limits
One publisher, one comparison set, small sets (mostly 4 to 6 items). With 4 to 9 items a
single miss drops a method below 90%, so "blind" requires a perfect score and these counts
cannot be compared with longer worksheets. No claim about practice sheets in general follows.
An earlier informal look at other publishers' sheets is not included.

## Reproduce
    zsh audit/fetch.sh            # only if audit/cache/ is missing
    python3 -I audit/extract.py   # writes cache/items.json and sources.json
    node audit/run.mjs            # writes results.json
