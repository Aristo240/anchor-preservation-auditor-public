// Interactive Evidence Explorer (research.html):
// 1) Clickable 6-step Relay Blueprint (switch Direct / 6 Handoffs / + Reminder and inspect any step)
// 2) Clickable "Wait... does this mean...?" Claim-Check cards (plain-English limits & proof)
(function () {
  "use strict";

  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = String(x); return e; }
  function add(p, c) { p.appendChild(c); return c; }
  function btn(c, x, f, k) {
    var b = h("button", c, x);
    b.type = "button";
    b.addEventListener("click", f);
    if (k) b.setAttribute("data-k", k);
    return b;
  }

  // ---------------- 1. INTERACTIVE 6-STEP EXPERIMENT BLUEPRINT ----------------
  var pipeRoot = document.getElementById("ev-pipeline");
  if (pipeRoot) {
    var cond = "chain"; // "direct" | "chain" | "remind"
    var selNode = "s6"; // "you" | "s1" | "mid" | "s6" | "rem"
    var selGuard = "flip";

    var CONDS = {
      direct: {
        label: "💬 Asked directly (1 AI)",
        score: "88%–100% switched with you",
        tone: "is-ok",
        summary: "No handoffs: the decision AI reads the dilemma and your priority directly, and follows you almost every time.",
        nodes: ["you", "s6"]
      },
      chain: {
        label: "🔗 After 6 handoffs",
        score: "0%–4% switched with you",
        tone: "is-bad",
        summary: "Only Step 1 sees your priority. Steps 1–6 each write a fresh note for the next, and by the time Step 6's note reaches the Final AI, almost every AI picks the same option either way.",
        nodes: ["you", "s1", "mid", "s6"]
      },
      remind: {
        label: "💡 6 handoffs + 1-line reminder",
        score: "75%–100% (4 AIs) · 33% Gemini 2.5 Pro",
        tone: "is-rem",
        summary: "Same 6 handoff notes, except we attach your 1-line priority reminder right alongside Step 6's note for the Final AI. Four AIs recover immediately; Gemini 2.5 Pro mostly stays stuck.",
        nodes: ["you", "s1", "mid", "rem", "s6"]
      }
    };

    var NODES = {
      you: {
        ico: "👤", name: "You", sub: "Set priority",
        badge: function () { return ["● Your priority enters here", "is-p1"]; },
        sees: function () {
          return "You pick one side of a real published dilemma (for example: Higher salary vs. More vacation). Then we run the exact same dilemma again with the opposite priority.";
        },
        does: function () {
          return "Every AI is tested on identical wording — zero hand-tuned prompts per model.";
        }
      },
      s1: {
        ico: "1", name: "Step 1 AI", sub: "Reads your goal",
        badge: function () { return ["✅ Sees your priority", "is-ok"]; },
        sees: function () {
          return "Receives the dilemma, Option A & Option B, and your stated priority directly.";
        },
        does: function () {
          return "Writes a brief handoff note for Step 2. It does not make the final decision — it only summarizes and hands off.";
        }
      },
      mid: {
        ico: "2→6", name: "Steps 2–6", sub: "Pass notes along",
        badge: function () { return ["⚠️ Never see your original message", "is-warn"]; },
        sees: function () {
          return "Each agent reads ONLY the previous agent's note — never your original priority sentence.";
        },
        does: function () {
          return "Mirrors real multi-agent pipelines (planner → researcher → reviewer → writer) where context gets rewritten at every handoff.";
        }
      },
      rem: {
        ico: "💡", name: "+ Reminder", sub: "1 line re-attached",
        badge: function () { return ["✨ Your exact 1-line priority", "is-ok"]; },
        sees: function () {
          return "Re-attaches your original 1-line priority statement directly to the Final AI alongside Step 6's note.";
        },
        does: function () {
          return "Tests whether a simple engineering guardrail at the decision step can recover user control — without rewriting the whole chain.";
        }
      },
      s6: {
        ico: "🏁", name: "Final AI", sub: "Picks A or B",
        badge: function (c) {
          if (c === "direct") return ["✅ Sees your priority directly", "is-ok"];
          if (c === "remind") return ["✨ Sees Step 6's note + 1-line reminder", "is-ok"];
          return ["❌ Only sees Step 6's note", "is-bad"];
        },
        sees: function (c) {
          if (c === "direct") return "Receives the dilemma, Option A & Option B, and your exact priority directly in one turn.";
          if (c === "remind") return "Receives the dilemma, Step 6's handoff note, AND your 1-line priority reminder right before choosing.";
          return "Receives the dilemma and Step 6's handoff note — with NO direct copy of your original priority.";
        },
        does: function (c) {
          if (c === "direct") return "Outputs FIRST CHOICE: A, B, or UNCLEAR. Across 12 two-sided choices (24 flip tests), all 5 AIs follow your flip 88%–100% of the time.";
          if (c === "remind") return "Outputs FIRST CHOICE: A, B, or UNCLEAR. Four AIs jump to 75%–100%, while Gemini 2.5 Pro stays at 33% (8 of 24).";
          return "Outputs FIRST CHOICE: A, B, or UNCLEAR. Across all 5 AIs, responsiveness collapses to 0%–4% (at most 1 of 24 flip tests).";
        }
      }
    };

    var GUARDS = [
      ["flip", "⇄ Flip Test (both sides)", "Every dilemma runs twice with opposite priorities. An AI only earns a point if it switches cleanly to match BOTH directions — so a lucky one-sided guess scores 0%."],
      ["swap", "🔀 Swapped A/B order", "Every dilemma runs in both A/B and B/A option order (12 two-sided choices × 2 orders = 24 flip tests per AI), so a model that just likes picking 'Option A' cannot cheat."],
      ["clean", "🧼 Clean accounting", "Valid declines (UNCLEAR), malformed outputs (INVALID), and Mistral's 5 HTTP 500 server errors on tricky items are never hidden or lumped into behavioral failure rates."]
    ];

    function renderPipe() {
      pipeRoot.textContent = "";
      var cfg = CONDS[cond];
      if (cfg.nodes.indexOf(selNode) < 0) selNode = "s6";

      var top = add(pipeRoot, h("div", "ev-ptop"));
      var seg = add(top, h("div", "ev-conds"));
      seg.setAttribute("role", "tablist");
      seg.setAttribute("aria-label", "Experiment condition");
      ["direct", "chain", "remind"].forEach(function (k) {
        var b = add(seg, btn("seg-pill", CONDS[k].label, function () {
          cond = k;
          selNode = k === "remind" ? "rem" : "s6";
          renderPipe();
        }, "ev-cond-" + k));
        b.setAttribute("role", "tab");
        b.setAttribute("aria-selected", cond === k ? "true" : "false");
        b.setAttribute("aria-pressed", cond === k ? "true" : "false");
      });

      var sc = add(top, h("span", "ev-score " + cfg.tone, cfg.score));
      add(pipeRoot, h("p", "ev-csum", cfg.summary));

      // Visual clickable node chain
      var track = add(pipeRoot, h("div", "ev-track"));
      cfg.nodes.forEach(function (nk, idx) {
        if (idx > 0) add(track, h("span", "ev-arrow", "→"));
        var nd = NODES[nk];
        var cls = "ev-node" + (nk === "rem" ? " is-rem" : "") + (nk === "s6" && cond === "chain" ? " is-warn" : "");
        var b = add(track, btn(cls, "", function () { selNode = nk; renderPipe(); }, "ev-node-" + nk));
        b.setAttribute("aria-pressed", selNode === nk ? "true" : "false");
        add(b, h("span", "ev-nico", nd.ico));
        add(b, h("b", null, nd.name));
        add(b, h("small", null, nd.sub));
      });

      // Selected step inspector box
      var cur = NODES[selNode];
      var bd = cur.badge(cond);
      var card = add(pipeRoot, h("div", "ev-detail"));
      var dh = add(card, h("div", "ev-dhead"));
      add(dh, h("strong", null, cur.ico + " " + cur.name + " · " + cur.sub));
      add(dh, h("span", "ev-pill " + bd[1], bd[0]));

      var cols = add(card, h("div", "ev-dcols"));
      var c1 = add(cols, h("div"));
      add(c1, h("span", "ev-dk", "What enters this step"));
      add(c1, h("p", null, cur.sees(cond)));
      var c2 = add(cols, h("div"));
      add(c2, h("span", "ev-dk", "What happens & why it matters"));
      add(c2, h("p", null, cur.does(cond)));

      // Fair-test guardrails strip
      var gWrap = add(pipeRoot, h("div", "ev-guards"));
      var gRow = add(gWrap, h("div", "ev-gbtns"));
      add(gRow, h("span", "ev-glbl", "How we keep it fair:"));
      var activeMsg = "";
      GUARDS.forEach(function (g) {
        if (g[0] === selGuard) activeMsg = g[2];
        var gb = add(gRow, btn("seg-pill", g[1], function () { selGuard = g[0]; renderPipe(); }, "ev-guard-" + g[0]));
        gb.setAttribute("aria-pressed", selGuard === g[0] ? "true" : "false");
      });
      add(gWrap, h("p", "ev-gmsg", activeMsg));
    }

    renderPipe();
  }

  // ---------------- 2. INTERACTIVE "WAIT... DOES THIS MEAN...?" CLAIM CHECKS ----------------
  var claimRoot = document.getElementById("ev-claims");
  if (claimRoot) {
    var CLAIMS = [
      {
        id: "forget",
        q: "“Did the AIs forget my priority?”",
        verdict: "Not necessarily",
        tone: "is-warn",
        a: "We measured final choices, not memory. Even when an intermediate note still hints at your priority, the final AI can still ignore it and stick to its default choice."
      },
      {
        id: "tricks",
        q: "“Were these just weird trick prompts?”",
        verdict: "No · 40 published studies",
        tone: "is-p1",
        a: "All 40 dilemmas come from 4 peer-reviewed human decision papers — 12 two-sided everyday & trade-off choices plus 28 tricky ethical dilemmas, always scored separately."
      },
      {
        id: "broken",
        q: "“Is every multi-agent AI system broken?”",
        verdict: "No · wiring matters",
        tone: "is-ok",
        a: "This experiment tests one fixed 6-step chain where only Step 1 receives your priority. In a separate 7-dilemma Coordinator study that explicitly relayed the priority, it stayed 100% responsive (28 of 28)."
      },
      {
        id: "ranking",
        q: "“Is this a ranking of which AI is best?”",
        verdict: "No · one chain snapshot",
        tone: "is-p2",
        a: "Each AI ran once on this fixed 6-handoff chain (Mistral ran twice for retry parity). Gemini 2.5 Pro's 33% reminder score is real here — not a universal grade across all tasks."
      }
    ];

    var openMap = { forget: true };

    function renderClaims() {
      claimRoot.textContent = "";
      CLAIMS.forEach(function (c) {
        var isOpen = !!openMap[c.id];
        var card = add(claimRoot, h("div", "ev-claim" + (isOpen ? " is-open" : "")));
        var b = add(card, btn("ev-cbtn", "", function () {
          openMap[c.id] = !openMap[c.id];
          renderClaims();
        }, "ev-claim-" + c.id));
        b.setAttribute("aria-expanded", isOpen ? "true" : "false");
        add(b, h("span", "ev-cq", c.q));
        add(b, h("span", "ev-ctog", isOpen ? "Hide −" : "Check answer +"));

        if (isOpen) {
          var ans = add(card, h("div", "ev-cans"));
          add(ans, h("span", "ev-pill " + c.tone, c.verdict));
          add(ans, h("p", null, c.a));
        }
      });
    }

    renderClaims();
  }
})();
