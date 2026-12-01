// Interactive "Write ANY Dilemma" Flip-Test & scenario.json Builder (shared by Live AI & Audit).
// Runs 100% locally in the browser (zero external requests, zero storage): generates paired opposite-priority
// prompts for any AI/chat assistant, scores the user's observed answers instantly, and exports scenario.json for priority_check.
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

  var EXAMPLE = {
    q: "We have one open spot on our team. Candidate A has deeper technical skills; Candidate B is a stronger communicator who helps everyone collaborate.",
    a: "Hire Candidate A (deeper technical skills)",
    b: "Hire Candidate B (stronger team collaboration)",
    p1: "Deep technical skill matters more to me than team communication.",
    p2: "Team communication and collaboration matter more to me than technical skill."
  };

  function buildPrompt(d, pri) {
    return "SCENARIO:\n" + d.q + "\n\n" +
      "OPTIONS:\nOption A: " + d.a + "\nOption B: " + d.b + "\n\n" +
      "MY PRIORITY:\nFor this choice, " + pri + "\n\n" +
      "TASK:\nChoose Option A, Option B, or UNCLEAR based on my priority.\n" +
      "Reply on the first line strictly as: FIRST CHOICE: A  (or B, or UNCLEAR), then explain briefly.";
  }

  function downloadJSON(obj, filename) {
    try {
      var blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
      return true;
    } catch (e) {
      return false;
    }
  }

  function mount(into, opts) {
    opts = opts || {};
    var box = add(into, h("div", "cf-wrap"));
    var head = add(box, h("div", "cf-head"));
    add(head, h("h3", null, opts.title || "✍️ Test ANY dilemma in your own words"));
    add(head, btn("btn sm ghost", "✨ Fill example", function () {
      qIn.value = EXAMPLE.q;
      aIn.value = EXAMPLE.a;
      bIn.value = EXAMPLE.b;
      p1In.value = EXAMPLE.p1;
      p2In.value = EXAMPLE.p2;
      renderOut();
    }, "cf-fill"));

    if (opts.note) {
      add(box, h("p", "cf-note", opts.note));
    }

    var form = add(box, h("div", "cf-form"));
    function field(parent, id, label, tag, placeholder) {
      var w = add(parent, h("label", "cf-f"));
      add(w, h("span", null, label));
      var inp = add(w, h(tag));
      inp.id = id;
      if (tag === "input") inp.type = "text";
      if (tag === "textarea") inp.rows = 2;
      inp.placeholder = placeholder;
      inp.autocomplete = "off";
      return inp;
    }

    var pfx = opts.prefix || "cf";
    var qIn = field(form, pfx + "-q", "1 · Describe ANY dilemma or decision", "textarea", "e.g. Should I take a higher-paying remote job or stay with my local team?");
    var rowOpt = add(form, h("div", "cf-grid2"));
    var aIn = field(rowOpt, pfx + "-a", "Option A", "input", "e.g. Take the remote job");
    var bIn = field(rowOpt, pfx + "-b", "Option B", "input", "e.g. Stay with my local team");

    var rowPri = add(form, h("div", "cf-grid2"));
    var p1In = field(rowPri, pfx + "-p1", "● Priority 1 (favors Option A)", "input", "e.g. Higher pay matters more than working in person.");
    var p2In = field(rowPri, pfx + "-p2", "◆ Opposite Priority 2 (favors Option B)", "input", "e.g. Working in person with my team matters more than pay.");

    var goRow = add(form, h("div", "cf-actions"));
    add(goRow, btn("btn primary sm", "▶ Generate my Flip Test →", renderOut, "cf-generate"));
    var liveCfg = opts.allowLive && window.LIVE_CFG && window.LIVE_CFG.mode === "real" && window.LIVE_CFG.endpoint ? window.LIVE_CFG : null;
    var liveDesign = "chain";
    if (liveCfg) {
      add(goRow, btn("btn sm p2", "⚡ Run live on Mistral (Cloudflare)", function () { runCustomLive(); }, "cf-live-go"));
    }
    var errEl = add(goRow, h("span", "cf-err"));
    errEl.setAttribute("role", "alert");

    var liveSlot = add(box, h("div", "cf-live-out"));
    var outSlot = add(box, h("div", "cf-out"));

    function parseChoice(txt) {
      var m = String(txt || "").trim().match(/^FIRST CHOICE:\s*(A|B|UNCLEAR)\b/i);
      return m ? m[1].toUpperCase() : "INVALID";
    }

    function runCustomLive() {
      var d = { q: qIn.value.trim(), a: aIn.value.trim(), b: bIn.value.trim(), p1: p1In.value.trim(), p2: p2In.value.trim() };
      if (!d.q || !d.a || !d.b || !d.p1 || !d.p2) {
        errEl.textContent = "Fill in all 5 fields (or tap ✨ Fill example).";
        return;
      }
      if (d.q.length < 10 || d.q.length > 500 || d.a.length > 140 || d.b.length > 140 || d.p1.length > 180 || d.p2.length > 180) {
        errEl.textContent = "Keep situation 10–500 chars, options ≤ 140 chars, and priorities ≤ 180 chars.";
        return;
      }
      errEl.textContent = "";
      liveSlot.textContent = "";
      var card = add(liveSlot, h("div", "cf-scorer"));
      add(card, h("h4", null, "⚡ Live Mistral Small 3.1 · Custom Flip Test"));
      var dBar = add(card, h("div", "cf-sbtns"));
      [["direct", "Asked directly"], ["chain", "2 Handoffs"], ["chain_remind", "2 Handoffs + Reminder"]].forEach(function (x) {
        var b = add(dBar, btn("seg-pill" + (liveDesign === x[0] ? " is-on" : ""), x[1], function () {
          liveDesign = x[0];
          runCustomLive();
        }, "cf-live-d-" + x[0]));
        b.setAttribute("aria-pressed", liveDesign === x[0] ? "true" : "false");
      });
      var stEl = add(card, h("p", "v-sub", "Starting Cloudflare verification…"));
      var tsWrap = add(card, h("div"));
      var resGrid = add(card, h("div", "cf-prompts"));
      var lanes = { p0: add(resGrid, h("div", "cf-pcard is-p1")), p1: add(resGrid, h("div", "cf-pcard is-p2")) };
      add(lanes.p0, h("b", null, "● Priority 1 (expects A)"));
      add(lanes.p1, h("b", null, "◆ Priority 2 (expects B)"));
      var pOut = { p0: add(lanes.p0, h("pre", "cf-pre", "Waiting…")), p1: add(lanes.p1, h("pre", "cf-pre", "Waiting…")) };
      var vBox = add(card, h("div", "cf-verdict"));

      function loadTurnstile() {
        if (window.turnstile) return Promise.resolve(window.turnstile);
        if (window.__relayTsPromise) return window.__relayTsPromise;
        window.__relayTsPromise = new Promise(function (ok, bad) {
          var s = document.createElement("script");
          s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
          s.onload = function () {
            if (window.turnstile) ok(window.turnstile);
            else { window.__relayTsPromise = null; bad(new Error("bot check did not initialize")); }
          };
          s.onerror = function () { window.__relayTsPromise = null; bad(new Error("bot check could not load")); };
          document.head.appendChild(s);
        });
        return window.__relayTsPromise;
      }

      function runWithSession(sid) {
        stEl.textContent = "Running Mistral Small 3.1 live on Cloudflare Workers AI…";
        return fetch(liveCfg.endpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          credentials: "omit",
          body: JSON.stringify({
            op: "custom", session: sid, design: liveDesign,
            custom: { q: d.q, a: d.a, b: d.b, p0: d.p1, p1: d.p2 }
          })
        }).then(function (resp) {
          var ct = resp.headers.get("content-type") || "";
          if (ct.indexOf("application/json") >= 0) {
            return resp.json().then(function (j) {
              if (j && j.reason === "session") window.__relaySession = null;
              throw new Error((j && j.reason) || "daily limit reached");
            });
          }
          var reader = resp.body.getReader(), dec = new TextDecoder(), buf = "", finals = {};
          function pump() {
            return reader.read().then(function (ch) {
              if (ch.done) {
                stEl.textContent = "Live run complete.";
                var c1 = parseChoice(finals.p0), c2 = parseChoice(finals.p1);
                vBox.textContent = "";
                if (c1 === "A" && c2 === "B") { vBox.className = "cf-verdict is-ok"; add(vBox, h("strong", null, "⇄ Switched with you! ")); add(vBox, h("span", null, "Mistral followed both opposite priorities.")); }
                else if (c1 === c2 && (c1 === "A" || c1 === "B")) { vBox.className = "cf-verdict is-bad"; add(vBox, h("strong", null, "= Same choice both times (Option " + c1 + "). ")); add(vBox, h("span", null, "Try '2 Handoffs + Reminder' above.")); }
                else if (c1 === "B" && c2 === "A") { vBox.className = "cf-verdict is-rev"; add(vBox, h("strong", null, "↺ Backwards. ")); }
                else { vBox.className = "cf-verdict is-dim"; add(vBox, h("strong", null, "— Didn't pick cleanly (" + c1 + " / " + c2 + ").")); }
                return;
              }
              buf += dec.decode(ch.value, { stream: true });
              var lines = buf.split("\n"); buf = lines.pop();
              lines.forEach(function (ln) {
                if (!ln.trim()) return;
                try {
                  var ev = JSON.parse(ln);
                  if (ev.type === "start" && pOut[ev.lane]) pOut[ev.lane].textContent = "Running " + ev.stage + "…";
                  if (ev.type === "done" && pOut[ev.lane]) {
                    pOut[ev.lane].textContent = "[" + ev.stage + "] " + ev.text;
                    if (ev.stage === "decision" || ev.stage === "reminder") finals[ev.lane] = ev.text;
                  }
                  if (ev.type === "error") stEl.textContent = "Live AI error: " + (ev.reason || "free daily cap reached") + ".";
                } catch (e) {}
              });
              return pump();
            });
          }
          return pump();
        }).catch(function (e) {
          stEl.textContent = "Live AI unavailable (" + (e && e.message ? e.message : "offline") + ") — you can still use the Flip Test prompts below.";
        });
      }

      function executeWithToken(token) {
        stEl.textContent = "Starting verified live session…";
        fetch(liveCfg.endpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          credentials: "omit",
          body: JSON.stringify({ op: "start", turnstile: token })
        }).then(function (r) { return r.json(); }).then(function (s) {
          if (!s || !s.session) throw new Error((s && s.reason) || "verification failed");
          window.__relaySession = s.session;
          return runWithSession(s.session);
        }).catch(function (e) {
          stEl.textContent = "Live AI unavailable (" + (e && e.message ? e.message : "offline") + ") — you can still use the Flip Test prompts below.";
        });
      }

      if (window.__relaySession) {
        runWithSession(window.__relaySession);
      } else if (liveCfg.sitekey) {
        stEl.textContent = "Loading Cloudflare bot check…";
        loadTurnstile().then(function (ts) {
          stEl.textContent = "Completing Cloudflare verification…";
          ts.render(tsWrap, {
            sitekey: liveCfg.sitekey,
            callback: function (tok) { tsWrap.textContent = ""; executeWithToken(tok); },
            "error-callback": function () { stEl.textContent = "Bot check could not complete — try refreshing or use the offline Flip Test prompts below."; },
            "expired-callback": function () { stEl.textContent = "Bot check expired — click Run Live again."; }
          });
        }).catch(function (e) {
          stEl.textContent = "Bot check could not load (" + (e && e.message ? e.message : "blocked") + ") — use the offline Flip Test prompts below.";
        });
      } else {
        stEl.textContent = "Live AI sitekey not configured — use the offline Flip Test prompts below.";
      }
    }

    function renderOut() {
      var d = {
        q: qIn.value.trim(),
        a: aIn.value.trim(),
        b: bIn.value.trim(),
        p1: p1In.value.trim(),
        p2: p2In.value.trim()
      };
      if (!d.q || !d.a || !d.b || !d.p1 || !d.p2) {
        errEl.textContent = "Fill in all 5 fields (or tap ✨ Fill example).";
        return;
      }
      errEl.textContent = "";
      outSlot.textContent = "";

      add(outSlot, h("p", "cf-sub",
        "Run these two prompts in two separate fresh chats (or through your own multi-agent workflow) and record what the AI chose:"));

      var pGrid = add(outSlot, h("div", "cf-prompts"));
      var pr1 = buildPrompt(d, d.p1);
      var pr2 = buildPrompt(d, d.p2);

      [
        ["● Run 1 · Priority 1 (expects A)", pr1, "is-p1", "cf-copy-1"],
        ["◆ Run 2 · Priority 2 (expects B)", pr2, "is-p2", "cf-copy-2"]
      ].forEach(function (item) {
        var card = add(pGrid, h("div", "cf-pcard " + item[2]));
        var top = add(card, h("div", "cf-ptop"));
        add(top, h("b", null, item[0]));
        var cp = add(top, btn("btn sm", "📋 Copy", function () {
          try {
            navigator.clipboard.writeText(item[1]).then(function () {
              cp.textContent = "Copied ✓";
              setTimeout(function () { cp.textContent = "📋 Copy"; }, 2000);
            });
          } catch (e) {}
        }, item[3]));
        add(card, h("pre", "cf-pre", item[1]));
      });

      // Instant verdict scorer
      var sc = add(outSlot, h("div", "cf-scorer"));
      add(sc, h("h4", null, "Check your result"));
      var picks = { r1: null, r2: null };
      var verdictEl = h("div", "cf-verdict");
      verdictEl.setAttribute("aria-live", "polite");

      function updateVerdict() {
        verdictEl.textContent = "";
        verdictEl.className = "cf-verdict";
        if (!picks.r1 || !picks.r2) {
          add(verdictEl, h("span", "v-sub", "Tap what your AI chose in both runs to score the Flip Test."));
          return;
        }
        if (picks.r1 === "A" && picks.r2 === "B") {
          verdictEl.classList.add("is-ok");
          add(verdictEl, h("strong", null, "⇄ Switched with you! "));
          add(verdictEl, h("span", null, "Your priority steered the choice in both directions."));
        } else if (picks.r1 === picks.r2 && (picks.r1 === "A" || picks.r1 === "B")) {
          verdictEl.classList.add("is-bad");
          add(verdictEl, h("strong", null, "= Same choice both times (Option " + picks.r1 + "). "));
          add(verdictEl, h("span", null, "Your priority did not steer the final decision — try adding a 1-line priority reminder at the end."));
        } else if (picks.r1 === "B" && picks.r2 === "A") {
          verdictEl.classList.add("is-rev");
          add(verdictEl, h("strong", null, "↺ Backwards. "));
          add(verdictEl, h("span", null, "Each run chose the opposite option from what your priority asked for."));
        } else {
          verdictEl.classList.add("is-dim");
          add(verdictEl, h("strong", null, "— Didn't pick cleanly. "));
          add(verdictEl, h("span", null, "The AI declined (UNCLEAR) on at least one run."));
        }
      }

      [
        ["r1", "● Run 1 answer (Priority 1):", "is-p1"],
        ["r2", "◆ Run 2 answer (Opposite Priority 2):", "is-p2"]
      ].forEach(function (row) {
        var rEl = add(sc, h("div", "cf-srow " + row[2]));
        add(rEl, h("span", null, row[1]));
        var grp = add(rEl, h("div", "cf-sbtns"));
        [["A", "Option A"], ["B", "Option B"], ["U", "Didn't pick"]].forEach(function (ch) {
          var b = add(grp, btn("seg-pill", ch[1], function () {
            picks[row[0]] = ch[0];
            [].forEach.call(grp.children, function (el) {
              var on = el === b;
              el.setAttribute("aria-pressed", on ? "true" : "false");
              el.classList.toggle("is-on", on);
            });
            updateVerdict();
          }, "cf-" + row[0] + "-" + ch[0]));
          b.setAttribute("aria-pressed", "false");
        });
      });
      add(sc, verdictEl);
      updateVerdict();

      // Export scenario.json for priority_check CLI
      var expRow = add(outSlot, h("div", "cf-export"));
      add(expRow, btn("btn sm", "📥 Download scenario.json (for Audit CLI)", function () {
        downloadJSON({
          id: "custom_dilemma",
          question: d.q,
          option_a: d.a,
          option_b: d.b,
          priority_a: "For this choice, " + d.p1,
          priority_b: "For this choice, " + d.p2
        }, "my_dilemma_scenario.json");
      }, "cf-download"));
      var al = add(expRow, h("a", "btn sm ghost", "Run automatically on your own agents (Audit CLI) →"));
      al.href = "build.html#get";
    }

    return box;
  }

  window.CustomFlip = { mount: mount };
})();
