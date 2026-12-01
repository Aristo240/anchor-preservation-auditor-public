# Limitations

## The research (Five-AI, 40-Dilemma, 6-Handoff Study)
- **Sample size and single-run design:** The primary five-AI experiment tested 5 models (Gemini 2.5 Pro, Gemini 3.8 Flash,
  Claude Sonnet 5.5, GPT-5.5, and Mistral Small 3.1) on 40 published dilemmas (12 two-sided choices, coded `clean_paired` in the raw data = **n = 24
  two-way flip tests per AI** across both option orders; 28 exploratory items) with a **single run per model** in a
  fixed six-handoff chain (advisor, critic, summarizer, twice). It measures what happened under this controlled
  protocol, not an average rate across arbitrary production workflows.
- **Run dates across models:** For three models (Gemini 3.8 Flash, Claude Sonnet 5.5, GPT-5.5), the initial 14-item
  batch ran on 19 November and the remaining 26 items ran on 27–28 November under the identical frozen prompt and parser
  specification; Gemini 2.5 Pro and Mistral Small 3.1 ran across all 40 items in one batch on 28 November.
- **Missing upstream cells (Mistral Small 3.1):** Five upstream HTTP 500 server failures occurred on exploratory items
  for Mistral Small 3.1 (`MISSING`, never merged with `UNCLEAR` or `INVALID`). Missing calls are excluded from
  observed pair denominators and reported transparently alongside attempted totals and sensitivity bounds.
- **Measured by final choices, not internal memory:** Headline scores measure whether flipping the stated priority flips
  the final decision. In Play, the **lit/dim step circles** are a **wording check only** (matching explicit
  priority-framing phrases in recorded notes) and do not prove why a model chose as it did. Likewise, the
  **Step-1 pushback warning** (`15 of 240` clean delegated chains; `7 of 120` in original order, mostly taboo safety and
  flood trade-offs) is an **automatic regex wording check** scanning Step 1 for an explicit opposite-option
  recommendation.
- **Separate studies (never pooled):**
  - **Earlier single-AI archive (Study 4):** Gemini 2.5 Pro alone on 12 constructed scenarios (`24/24` direct, `6/48`
    after 6 handoffs, `47/48` reminded). Kept strictly separate from the five-AI study; recomputed by
    `research/reproduce_study4.py`.
  - **Exploratory Coordinator study:** Gemini 3.8 Flash on 7 dilemmas with a coordinator relaying the priority to two
    analysts (`28/28` responsive). Priority sensitivity depends on workflow topology, which is why `priority_check` tests
    individual systems.
  - **Two-handoff sandbox (`lab.html`):** Uses 2 handoffs on 7 preset pilot cases (or saved replays when no live Worker
    is connected) and is never equated with the six-handoff study.
- **What you can recompute here:** Every five-AI headline count and breakdown from `site/data/five_ai_decisions.csv`
  (4,000 coded rows + SHA-256 checksums), and Study 4 headline numbers via `research/reproduce_study4.py`. Verbatim
  wording for the 14 Christensen et al. (2014) items and raw thinking summaries remain withheld (see
  [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)).

## The tool (`priority_check` and the site's Audit pages)
- **Exact-text integrity checks.** A run is marked invalid when:
  - an agent's input (its request, or its visible state) contains a sentence from an earlier execution that it
    could not have received in this one;
  - the priority's text appears anywhere in a no-priority execution;
  - the opposite priority's text appears anywhere in an execution.
  An agent's *output* carrying another agent's earlier sentence that its recorded input lacks is reported as an
  advisory only.
- **Not detected:**
  - paraphrased leaks;
  - carried option text;
  - carryover shorter than a sentence;
  - a cache that replays an agent's own earlier output;
  - some memory paths that cannot be told apart reliably from legitimate behaviour: memory not recorded in the trace
    (reported only as an advisory), and memory carrying text identical to text the execution itself produces later,
    when the recorded order is ambiguous (it can be read as a trace listing error);
  - anything your instrumentation does not record.
  The behavioural measures are the backstop: decisions that do not follow the priority, or a no-priority control that
  always picks one option, are reported.
- The tool shows *that* the priority stopped influencing the decision and where its exact text stopped. It does not
  prove causal intent.
- A few repetitions show a pattern worth investigating, not a reliable effect size.
- **Evidence behind the developer path:**
  - All Audit bug-hunt examples use a deterministic synthetic/fake model (labelled `FAKE`).
  - The tool has not yet been run with a real model on a third-party production workflow.
  - The OpenRouter provider follows OpenRouter's documentation and has not been tested against the live service by an
    independent developer.
- **Usability:** UX reviews were run with automated browser checks and AI-assisted audits, not a formal human usability
  study.
- One scenario per run. No importers for other trace formats (LangSmith, OpenTelemetry). Your adapter writes the
  `apa-trace/1` format.
