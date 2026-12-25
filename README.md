# Alibi

**Right answer. Wrong method.**

Try it: https://suryabhattiprol.github.io/alibi/

A pupil who believes 0.45 is bigger than 0.5, because 45 is bigger than 5, can score 20 out of 21 on a decimals quiz.
Alibi shows which wrong methods your worksheet lets through, and the fewest questions that would catch them.

## Use it

1. Upload a worksheet (PDF, Word `.docx` or text), or type the questions. Check what was read.
2. **What it misses** lists the mistakes a pupil could make and still score well, and the extra question that catches each.
3. **Improved worksheet** prints your sheet with those questions, plus an answer key.
4. **Check a pupil's answers** takes what one pupil wrote and suggests which wrong method explains it.

Scanned pages and photos are not read.

## How it works

- Ten wrong methods, each a small function: five for comparing decimals, five for subtraction.
- **Would be missed:** the sheet asks for the skill, and the wrong method still scores 90% or more.
- **Never tested:** no question needs that skill. A sheet with no borrowing is not a fault.
- **Caught:** the method gets the sheet, or an added question, visibly wrong. One miss can also be a slip, so check by asking the pupil.
- "Fewest" is the exact minimum within Alibi's pool of candidate questions, not all possible questions.
- No AI, no server, no account. Nothing you paste leaves the browser.

## Run it

```
npm start     # http://localhost:4180
npm test
```

## Audit

16 small activity sets from Illustrative Mathematics (CC BY 4.0): none let an asked-for wrong method through, and 12 of 15
subtraction sets never ask for a borrow across a zero. Small sample, one publisher. See [audit/RESULTS.md](audit/RESULTS.md).

## Research it builds on

- J. S. Brown and R. R. Burton, [Diagnostic models for procedural bugs in basic mathematical skills](https://doi.org/10.1207/s15516709cog0202_4), 1978 (BUGGY).
- V. Steinle and K. Stacey, [Further evidence of conceptual difficulties with decimal notation](https://merga.net.au/wp-content/uploads/DOCS/common/Uploaded%20files/Annual%20Conference%20Proceedings/2002%20Annual%20Conference%20Proceedings/RP_Steinle_Stacey_2002.pdf), 2002. Their Decimal Comparison Test uses carefully chosen items to diagnose thinking.
- Vermeulen and others, [on which subtraction items reveal borrowing errors](https://doi.org/10.3389/feduc.2020.537531), 2020.
- [MalruleLib](https://arxiv.org/abs/2601.03217), 2026: a library of executable misconceptions.

None of the ideas of modelling wrong methods or designing diagnostic questions is new. What we did not find is a tool
that takes a teacher's existing worksheet and shows what it cannot tell apart.

## Limits

- No teacher or pupil has tried it.
- The wrong methods are modelled, not observed. Real pupils mix methods and slip.
- Practice sheets are not always meant to diagnose.
- Decimal comparison and subtraction only.

PDF reading uses [PDF.js](https://github.com/mozilla/pdf.js) (Apache 2.0, in `vendor/`). Built with an AI coding agent. MIT licence.
