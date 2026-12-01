# The Relay · Anchor-Preservation Auditor (public beta)

[![The Relay — Does your priority survive six AI handoffs?](site/assets/og-card.png)](https://aristo240.github.io/anchor-preservation-auditor-public/)

When AI agents pass your request through a chain of handoffs, does your stated priority survive?

This repository holds **[The Relay](https://aristo240.github.io/anchor-preservation-auditor-public/)** — an interactive static website for exploring recorded multi-AI decisions across 40 published dilemmas — and **`priority_check` (`0.1.0b2`)**, a zero-dependency Python package to Flip-Test your own AI workflow.

**Live interactive demo:** https://aristo240.github.io/anchor-preservation-auditor-public/ · **Status:** public beta `0.1.0b2` · **Licences:** [LICENSING.md](LICENSING.md)

---

## Main finding (Five-AI, 40-Dilemma, 6-Handoff Study)

We tested five AI models (**Gemini 2.5 Pro**, **Gemini 3.8 Flash**, **Claude Sonnet 5.5**, **GPT-5.5**, and open-weights **Mistral Small 3.1**) across **40 published dilemmas** (4,000 final decisions out of 13,600 API calls).

Each AI faced **12 two-sided choices × 2 priorities × 2 option orders = 24 flip tests** (each option fits one priority, so neither answer is wrong; an AI passes only if it switches to follow you both ways):

- **🎯 Asked directly (1 AI):** **88%–100%** switched (`21–24 of 24`).
- **🔗 After 6 handoffs:** **0%–4%** switched (`0–1 of 24`).
- **💡 Reminded at the end (1-line reminder alongside Step 6's note):** **33%–100%** switched — four AIs jumped to **75%–100%** (`18–24 of 24`), while **Gemini 2.5 Pro** stayed at **33%** (`8 of 24`).

![5-AI Results Scorecard: 88%–100% asked directly, 0%–4% after 6 handoffs, 75%–100% reminded for 4 AIs vs 33% Gemini 2.5 Pro](docs/images/results-scorecard.png)

---

## See it in action

### 1 · Flip your priority after 6 handoffs
Pick a dilemma, state your priority, then flip to the opposite priority. Each pill shows the AI's actual choice (**● Pink = Option A**, **◆ Gold = Option B**), and the step notes show what happened inside the chain:

![Play workbench after flipping priority: 0 of 5 AIs switched after 6 handoffs](docs/images/play-flip.png)

### 2 · Test a 1-line reminder at the end
Click **💡 Remind at end** (available right from Test 1 or after flipping) to re-attach your priority right alongside Step 6's note for the Final AI:

![Play workbench with 1-line reminder at the end: 5 of 5 AIs followed both priorities](docs/images/play-remind.png)

### 3 · Inspect the exact 6-handoff setup
Switch conditions and click any step in the interactive Evidence blueprint to see exactly what enters and leaves each agent:

![Evidence interactive 6-handoff blueprint showing You, Step 1, Steps 2–6, Reminder, and Final AI](docs/images/evidence-blueprint.png)

---

## Three ways in

| You want to | Go to |
|---|---|
| **Play The Relay**: pick a dilemma, state your priority, flip it across 5 AIs, inspect Step 1–6 notes, and test a 1-line reminder | [Play online](https://aristo240.github.io/anchor-preservation-auditor-public/) · `site/index.html` |
| **Audit your own workflow**: spot and fix a 3-agent priority bug interactively, build a custom Flip Test, or install `priority_check` `0.1.0b2` | [Audit](https://aristo240.github.io/anchor-preservation-auditor-public/build.html) · `site/build.html` · [package/README.md](package/README.md) |
| **Explore Results & Evidence**: full 5-AI, 40-dilemma scorecard, interactive blueprint, limits, FAQ, and downloadable CSV + checksums | [Results](https://aristo240.github.io/anchor-preservation-auditor-public/five.html) · [Evidence](https://aristo240.github.io/anchor-preservation-auditor-public/research.html) · [research/README.md](research/README.md) |

---

## What is in this repository

| Folder | Contents |
|---|---|
| `site/` | The static website (HTML, CSS, JavaScript, coded CSVs, and recorded transcripts). Run locally with `python3 -m http.server -d site 8000`. `site/MANIFEST.sha256` lists every file with its SHA-256 hash. |
| `package/` | `priority_check` (`0.1.0b2`) source, unit tests, and offline examples. Ready-built `.tar.gz` and `.whl` archives are in `site/downloads/`. |
| `research/` | `reproduce_study4.py`, which recomputes the archived single-model Study 4 headline numbers (Gemini 2.5 Pro, 12 constructed scenarios: 24/24 direct, 6/48 after 6 handoffs, 47/48 reminded) from the released outcome rows and fails if they differ. |
| `docs/images/` | Curated screenshots of The Relay used in this README. |

## Real results and synthetic demonstrations are kept apart

- **Recorded studies** (Five-AI study + earlier archive studies): real API calls, recorded and replayed verbatim.
- **Developer demonstrations** (Audit bug-hunt example, Inspect/Compare examples): deterministic **synthetic/fake model** runs clearly labelled `FAKE` — they demonstrate the audit tool and are never evidence about any real AI.

## More

- [LIMITATIONS.md](LIMITATIONS.md): what the studies and tool can and cannot show.
- [PRIVACY.md](PRIVACY.md): zero tracking, zero cookies, zero storage.
- [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md): published dilemma sources, model providers, and licences.
- [DEPLOY.md](DEPLOY.md): how the static site is published.
- Feedback: [GitHub Issues](https://github.com/Aristo240/anchor-preservation-auditor-public/issues/new?template=feedback.yml). Issues are public: never include traces, prompts, keys, or personal data.
