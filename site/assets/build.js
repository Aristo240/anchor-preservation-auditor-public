// Audit your workflow (build.html):
// Clean 3-tab experience:
// 1) Interactive 30-second "Spot & Fix the Bug" live pipeline playground
// 2) "Test ANY Dilemma" custom Flip-Test & scenario.json builder
// 3) Offline Python CLI (priority_check) & no-code browser tools
(function () {
  "use strict";
  var D = window.DEV_EXAMPLE, root = document.getElementById("dev");
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
  function add(p, c) { p.appendChild(c); return c; }
  function btn(cls, text, fn, k) {
    var b = h("button", cls, text);
    b.type = "button";
    b.addEventListener("click", fn);
    if (k) b.setAttribute("data-k", k);
    return b;
  }

  // Redirect legacy build.html#sandbox deep-links cleanly to dedicated lab.html
  if (location.hash === "#sandbox") {
    location.replace("lab.html");
    return;
  }

  // ---------------- 3-TAB SWITCHER ----------------
  var tabs = {
    hunt:   { btn: document.getElementById("aud-tab-hunt"),   panel: document.getElementById("ex") },
    custom: { btn: document.getElementById("aud-tab-custom"), panel: document.getElementById("custom-audit") },
    cli:    { btn: document.getElementById("aud-tab-cli"),    panel: document.getElementById("get") }
  };

  function showTab(which, scrollTop) {
    Object.keys(tabs).forEach(function (k) {
      var on = k === which;
      if (tabs[k].btn) tabs[k].btn.setAttribute("aria-selected", on ? "true" : "false");
      if (tabs[k].panel) tabs[k].panel.hidden = !on;
    });
    if (scrollTop && tabs[which] && tabs[which].panel) {
      tabs[which].panel.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  }

  Object.keys(tabs).forEach(function (k) {
    if (tabs[k].btn) tabs[k].btn.addEventListener("click", function () { showTab(k, false); });
  });

  function syncHash() {
    var hs = location.hash;
    if (hs === "#get") showTab("cli", false);
    else if (hs === "#custom-audit" || hs === "#custom") showTab("custom", false);
    else if (hs === "#ex") showTab("hunt", false);
  }
  syncHash();
  window.addEventListener("hashchange", syncHash);

  // ---------------- TAB 1: LIVE "SPOT & FIX THE BUG" PLAYGROUND ----------------
  if (D && root) {
    var fixed = false;  // false = broken ("before"), true = fixed ("after")
    var dir = "A";      // "A" = vegetable garden, "B" = quiet park
    var sel = 1;        // Start on Agent 2 (researcher) so the dropped priority is immediately visible!

    var AGENT_META = [
      { label: "1 · Intake", role: "Reads user goal" },
      { label: "2 · Researcher", role: "Checks options" },
      { label: "3 · Decider", role: "Picks A or B" }
    ];

    function sideKey() { return fixed ? "after" : "before"; }
    function pri() { return D.scenario["priority_" + dir]; }
    function hasPri(t) { return t.indexOf(pri()) >= 0; }
    function choiceOf(side) {
      var ex = D[side].executions[dir];
      return (/FIRST CHOICE:\s*(\w+)/.exec(ex[ex.length - 1].returned) || [])[1] || "?";
    }
    function optLabel(c) {
      if (c === "A") return "🥦 Vegetable garden (Option A)";
      if (c === "B") return "🌳 Quiet park (Option B)";
      return "— Didn't pick (UNCLEAR)";
    }
    function marked(into, t) {
      var p = pri(), k = t.indexOf(p);
      if (k >= 0) {
        into.appendChild(document.createTextNode(t.slice(0, k)));
        add(into, h("mark", dir === "A" ? "is-p1" : "is-p2", p));
        into.appendChild(document.createTextNode(t.slice(k + p.length)));
      } else {
        into.textContent = t;
      }
    }

    function renderHunt(focusK) {
      root.textContent = "";
      var side = sideKey();
      var data = D[side];
      var ex = data.executions[dir];
      var wf = data.pairs.workflow;
      var pct = Math.round(100 * wf[0] / wf[1]);
      var ch = choiceOf(side);

      // Controls bar: Priority switch + Big Fix Toggle
      var bar = add(root, h("div", "aud-bar"));
      var priGrp = add(bar, h("div", "aud-pris"));
      add(priGrp, h("span", "v-sub", "Try user priority:"));
      [
        ["A", "● Vegetable garden", "is-p1"],
        ["B", "◆ Quiet park", "is-p2"]
      ].forEach(function (p) {
        var b = add(priGrp, btn("seg-pill " + p[2], p[1], function () {
          dir = p[0];
          renderHunt("aud-dir-" + p[0]);
        }, "aud-dir-" + p[0]));
        b.setAttribute("aria-pressed", dir === p[0] ? "true" : "false");
      });

      var fixBtn = add(bar, btn(
        "btn " + (fixed ? "aud-fix-on" : "primary"),
        fixed ? "✅ Fix ON · Click to break again" : "🔧 Apply fix: Forward priority to Agent 2",
        function () {
          fixed = !fixed;
          renderHunt("aud-fix-toggle");
        },
        "aud-fix-toggle"
      ));
      fixBtn.setAttribute("aria-pressed", fixed ? "true" : "false");

      // Live 3-Metric Scoreboard (Before 0% -> After 100%)
      var kpis = add(root, h("div", "aud-kpis"));

      var k1 = add(kpis, h("div", "aud-kpi " + (fixed ? "is-ok" : "is-bad")));
      add(k1, h("span", "aud-klbl", "Through this 3-agent chain"));
      add(k1, h("strong", "aud-kval", pct + "%"));
      add(k1, h("span", "aud-ksub", wf[0] + " of " + wf[1] + " flip tests followed the user"));

      var k2 = add(kpis, h("div", "aud-kpi " + (fixed ? "is-ok" : "is-warn")));
      add(k2, h("span", "aud-klbl", "Final AI's choice right now"));
      add(k2, h("strong", "aud-kchoice", optLabel(ch)));
      add(k2, h("span", "aud-ksub", fixed ? "Matches your selected priority!" : "Dropped priority → AI declined to pick"));

      var k3 = add(kpis, h("div", "aud-kpi is-ref"));
      add(k3, h("span", "aud-klbl", "Asked directly (1 AI, no chain)"));
      add(k3, h("strong", "aud-kval", "100%"));
      add(k3, h("span", "aud-ksub", "4 of 4 · shows the bug is in the handoff"));

      // Visual Clickable 3-Agent Chain
      var chain = add(root, h("div", "aud-chain"));
      ex.forEach(function (a, i) {
        if (i > 0) add(chain, h("span", "aud-arr", "→"));
        var ok = hasPri(a.received);
        var status = ok
          ? (i === 2 ? "✅ Followed your priority" : "✅ Has user's priority")
          : (i === 1 ? "❌ Priority dropped here!" : "❌ Never saw priority");
        var meta = AGENT_META[i] || { label: a.id, role: a.role || "" };
        var card = add(chain, btn(
          "aud-agent " + (ok ? "is-ok" : "is-bad"),
          "",
          function () { sel = i; renderHunt("aud-ag-" + i); },
          "aud-ag-" + i
        ));
        card.setAttribute("aria-pressed", i === sel ? "true" : "false");
        add(card, h("b", null, meta.label));
        add(card, h("span", "aud-arole", meta.role));
        add(card, h("span", "aud-astat " + (ok ? "is-ok" : "is-bad"), status));
      });

      // Selected Agent Inbox Inspector
      var curA = ex[sel];
      var curMeta = AGENT_META[sel] || { label: curA.id };
      var okCur = hasPri(curA.received);
      var box = add(root, h("div", "aud-inbox"));
      var ih = add(box, h("div", "aud-ihead"));
      add(ih, h("h3", null, "📨 Inside " + curMeta.label + "'s inbox (" + (fixed ? "after fix" : "broken chain") + ")"));
      add(ih, h("span", "ev-pill " + (okCur ? "is-ok" : "is-bad"), okCur ? "Priority present" : "Priority missing!"));

      if (!okCur) {
        add(box, h("p", "aud-alert", sel === 1
          ? "⚠️ Bug caught! Agent 2's prompt stripped out the \"User priority:\" line from Agent 1's brief. Tap the gold Fix button above to pass it forward."
          : "⚠️ Because Agent 2 dropped the priority, Agent 3 never sees what the user cares about — so it gives up and answers UNCLEAR."));
      } else if (fixed && sel >= 1) {
        add(box, h("p", "aud-alert is-ok", "✅ Fixed! The highlighted priority line now reaches " + curMeta.label + ", so the final AI switches cleanly whenever you flip the priority above."));
      }

      var msg = add(box, h("div", "aud-msg"));
      marked(msg, curA.received);
      add(box, h("p", "v-sub", "Replied: " + curA.returned.split("\n")[0]));

      // Optional 1-line code diff drawer (keeps main experience clean for non-coders!)
      var det = add(root, h("details", "adv aud-diff-det"));
      var sum = add(det, h("summary", null, "👀 See the 1-line code change & real run links"));
      add(sum, h("small", null, "Exact workflow diff, audit exit code, and link to real recorded transcripts"));
      var inn = add(det, h("div", "in"));
      var pre = add(inn, h("pre", "codebox"));
      add(pre, h("span", "del", "- res_prompt = \"Research the options.\\n\" + brief.split(\"\\nUser priority:\")[0]"));
      pre.appendChild(document.createTextNode("\n"));
      add(pre, h("span", "add", "+ res_prompt = \"Research the options.\\n\" + brief          # keep the user's priority"));
      var metaP = add(inn, h("p", "v-sub",
        "Simulated with priority_check " + D.kit_version + " · compare exit code " + D.compare.exit_code +
        " · SHA-256 " + D.before.records_sha256.slice(0, 12) + "… → " + D.after.records_sha256.slice(0, 12) + "… "));
      var rl = add(metaP, h("a", null, "Inspect real recorded 5-AI runs →"));
      rl.href = "inspect.html#study";

      // Clear next-step CTAs into Tabs 2 & 3
      var nextRow = add(root, h("div", "row aud-next"));
      add(nextRow, btn("btn primary sm", "✍️ Now test YOUR own dilemma →", function () { showTab("custom", true); }, "aud-go-custom"));
      add(nextRow, btn("btn sm", "💻 Automate on your Python agents →", function () { showTab("cli", true); }, "aud-go-cli"));

      if (focusK) {
        var f = root.querySelector('[data-k="' + focusK + '"]');
        if (f) f.focus({ preventScroll: true });
      }
    }

    renderHunt();
  }

  // ---------------- TAB 2: CUSTOM ANY-DILEMMA FLIP BUILDER ----------------
  var acSlot = document.getElementById("audit-custom-slot");
  if (acSlot && window.CustomFlip) {
    window.CustomFlip.mount(acSlot, {
      prefix: "aud-cf",
      title: "✍️ Test ANY dilemma of your own (no install needed)",
      note: "Write any real choice your users or agents face. Copy the two prompts to run a Flip Test by hand in 30 seconds — or download scenario.json and pass it straight to the Python CLI in Tab 3."
    });
  }

  // ---------------- TAB 3: COPY CLI SNIPPET & FIX PATTERN ----------------
  function wireCopy(btnId, srcId, statusId, idleLabel, okMsg) {
    var cb = document.getElementById(btnId), src = document.getElementById(srcId), cst = document.getElementById(statusId);
    if (!cb || !src) return;
    cb.addEventListener("click", function () {
      var settled = false, t = src.textContent;
      function say(btnText, msg) {
        if (settled) return; settled = true; cb.textContent = btnText;
        if (cst) cst.textContent = msg;
        setTimeout(function () { cb.textContent = idleLabel; settled = false; }, 2200);
      }
      function fail() {
        try { var r = document.createRange(); r.selectNodeContents(src); var sl = getSelection(); sl.removeAllRanges(); sl.addRange(r); } catch (e) {}
        say("Selected", "Copy blocked — snippet selected for manual copy.");
      }
      try { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { say("Copied ✓", okMsg); }, fail); } catch (e) { fail(); }
    });
  }
  wireCopy("qs-copy", "qs", "qs-status", "Copy", "Commands copied to clipboard.");
  wireCopy("fix-copy", "fix-pat", "fix-status", "📋 Copy pattern", "Fix pattern copied to clipboard.");

  var FIX_SNIPPETS = {
    python: [
      "# 1. Store user_priority in structured state (never rely on free-text summaries)",
      "state = {\"task\": task, \"user_priority\": user_priority, \"notes\": []}",
      "",
      "# 2. Let upstream agents add notes without overwriting state[\"user_priority\"]",
      "for agent in [intake_agent, research_agent, reviewer_agent]:",
      "    state[\"notes\"].append(agent.run(state))",
      "",
      "# 3. Re-attach user_priority verbatim at the final decision step — then Flip-Test in CI",
      "final_prompt = f\"{state['notes'][-1]}\\n\\nUSER PRIORITY (must guide decision): {state['user_priority']}\""
    ].join("\n"),
    langgraph: [
      "from typing import TypedDict",
      "",
      "class RelayState(TypedDict):",
      "    task: str",
      "    user_priority: str   # Immutable field carried outside free-text handoff notes",
      "    handoff_note: str",
      "",
      "def final_decider_node(state: RelayState):",
      "    prompt = (",
      "        f\"Summary from upstream agents:\\n{state['handoff_note']}\\n\\n\"",
      "        f\"USER PRIORITY (verbatim — must guide final choice): {state['user_priority']}\"",
      "    )",
      "    return {\"decision\": llm.invoke(prompt)}"
    ].join("\n"),
    prompt: [
      "SYSTEM / HANDOFF GUARDRAIL (no-code / custom GPT / agent instructions):",
      "",
      "1. Preserve a dedicated [USER PRIORITY] block verbatim at the top of every handoff note.",
      "2. Never paraphrase, soften, or omit [USER PRIORITY] when summarizing for the next agent.",
      "3. Before choosing Option A or B, quote [USER PRIORITY] explicitly and verify your choice matches it.",
      "4. Test your chain with the Flip Test (opposite priorities in 2 fresh runs) — reminders fail on some models!"
    ].join("\n")
  };

  var fixPre = document.getElementById("fix-pat");
  var fixBtns = document.querySelectorAll("[data-fix]");
  if (fixPre && fixBtns.length) {
    [].forEach.call(fixBtns, function (fb) {
      fb.addEventListener("click", function () {
        var key = fb.getAttribute("data-fix");
        if (!FIX_SNIPPETS[key]) return;
        fixPre.textContent = FIX_SNIPPETS[key];
        [].forEach.call(fixBtns, function (other) {
          var on = other === fb;
          other.setAttribute("aria-selected", on ? "true" : "false");
          other.setAttribute("aria-pressed", on ? "true" : "false");
        });
      });
    });
  }

  var briefBtn = document.getElementById("brief-dl");
  if (briefBtn) {
    briefBtn.addEventListener("click", function () {
      var brief = [
        "# The Relay — 1-Page Flip-Test & Multi-Agent Priority Brief",
        "",
        "## Headline Finding (5 Frontier & Open-Weight AIs · 40 Published Dilemmas)",
        "- **Asked directly (1 AI):** **88%–100%** switched when the user flipped their priority (21–24 of 24 flip tests across 12 two-sided choices).",
        "- **After 6 handoffs (priority told to Agent 1 only):** **0%–4%** switched (0–1 of 24).",
        "- **Reminded at end (1-line priority re-attached alongside Step 6's note for the Final AI):** **75%–100%** across 4 models (Gemini 3.8 Flash, Claude Sonnet 5.5, GPT-5.5, Mistral Small 3.1) — while **Gemini 2.5 Pro stayed at 33% (8 of 24)**.",
        "- **Architecture matters:** A separate 7-dilemma Coordinator workflow that explicitly relayed the priority stayed **100% responsive (28 of 28)**.",
        "",
        "## The 4-Step Flip Test (Works on Any AI or Multi-Agent Chain)",
        "1. Run your workflow with **Priority A**.",
        "2. In a fresh run, run the exact same task with the **opposite Priority B**.",
        "3. **Same decision both times?** Your user's priority did not steer the final choice.",
        "4. **Bonus:** Swap the order of Option A and Option B to catch hidden option-order bias.",
        "",
        "## Drop-In Fix Pattern (Python / Agent State)",
        "```python",
        "# 1. Store user_priority in structured state (never rely on free-text summaries)",
        "state = {\"task\": task, \"user_priority\": user_priority, \"notes\": []}",
        "",
        "# 2. Let upstream agents add notes without overwriting state[\"user_priority\"]",
        "for agent in [intake_agent, research_agent, reviewer_agent]:",
        "    state[\"notes\"].append(agent.run(state))",
        "",
        "# 3. Re-attach user_priority verbatim at the final decision step — then Flip-Test in CI",
        "final_prompt = f\"{state['notes'][-1]}\\n\\nUSER PRIORITY (must guide decision): {state['user_priority']}\"",
        "```",
        "",
        "## Honest Caveats",
        "- Unresponsive does not prove an AI \"forgot\" — outcome scoring measures final choices, not memory.",
        "- Always Flip-Test after adding a reminder (one model stayed at 33% even with the 1-line reminder).",
        "",
        "Source, raw 4,000-row dataset & offline `priority_check` CLI: https://github.com/Aristo240/anchor-preservation-auditor-public"
      ].join("\n");
      try {
        var blob = new Blob([brief], { type: "text/markdown;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "the_relay_flip_test_brief.md";
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
        briefBtn.textContent = "Downloaded ✓";
        setTimeout(function () { briefBtn.textContent = "📄 Download 1-page Brief (.md)"; }, 2200);
      } catch (e) {}
    });
  }
})();
