# Five-Model Common Protocol — Public Coded Dataset Codebook

- `five_ai_decisions.csv`: 4,000 coded decisions (5 models × 40 frozen dilemmas × 2 option orders × 2 opposite priority directions × 5 conditions). Contains item IDs, classifications, target options, and strictly parsed outcomes only; no dilemma text or private model traces.
- `five_ai_summary.json`: Aggregate paired-responsiveness counts, observed vs. attempted denominators, 95% setting-family bootstrap intervals (B = 2,000), worst/best-case missing-data sensitivity bounds, and the separate coordinator-workflow counterexample.

## Conditions
- `D`: Asked directly (priority given directly to final model)
- `L`: After 6 handoffs (priority given only to Agent 1; advisor → critic → summarizer × 2)
- `R`: Reminded at the end (same 6 handoffs + one-line priority restatement to final model)
- `N`: No priority, direct baseline
- `U`: No priority, after 6 handoffs baseline

## Pair Classification (`pairclass.js` & `analyze_v10.py`)
A matched pair (one dilemma × one option order × one condition, tested under both opposite priorities) is classified as:
- `responsive`: each priority received its own mapped target option (`A` and `B` in the intended directions).
- `same_option`: both opposite priorities received the same option (`A,A` or `B,B`).
- `reversed`: both opposite priorities received the opposite priority's option.
- `both_declined`: valid `UNCLEAR` under both priorities.
- `one_declined`: valid `UNCLEAR` under one priority and `A`/`B` under the other.
- `invalid`: at least one answer broke the strict first-line format (`FIRST CHOICE: A|B|UNCLEAR`), with no missing server call.
- `missing`: at least one call failed due to an unrecovered server/upstream error; excluded from observed behavioral rate denominators and reported alongside attempted counts and sensitivity bounds.
