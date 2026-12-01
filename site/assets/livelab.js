// Free Live AI Sandbox (lab.html): Mistral Small 3.1 via Cloudflare Workers AI (live streaming or saved local replay).
// Separate 2-handoff sandbox on 7 preset scenarios (never pooled with the 6-handoff five-model experiment).
(function () {
  "use strict";
  var CFG = window.LIVE_CFG || { mode: "off" }, S = window.STUDY3B, PC = window.PairClass, RP = window.LIVE_REPLAY, MD = window.MDLite;
  if (!S || !PC || CFG.mode === "off" || (CFG.mode === "replay" && !RP)) { window.LiveLab = { mount: function () { return null; } }; return; }

  var REAL = CFG.mode === "real", MODEL = "Mistral Small 3.1";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DESIGNS = [
    { k: "direct", name: "Ask 1 AI directly", path: ["You", "AI"] },
    { k: "chain", name: "After 2 handoffs", path: ["You", "①", "②", "AI"] },
    { k: "chain_remind", name: "2 handoffs + reminder", path: ["You", "①", "②", "AI + 💡"] }
  ];
  var STAGE = {
    advisor: { tag: "① Advisor", name: "Step 1 · Advisor", sees: "told your priority" },
    critic: { tag: "② Critic", name: "Step 2 · Critic", sees: "saw only Step 1's note" },
    decision: { tag: "Final", name: "Final AI", sees: "saw only Step 2's note" },
    reminder: { tag: "+ Reminder", name: "Final AI + reminder", sees: "Step 2's note + priority reminder" }
  };
  var DIRECT_DEC = { tag: "Final", name: "Final AI (asked directly)", sees: "told your priority directly" };
  var session = null, tsLoaded = null;

  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function add(p, c) { p.appendChild(c); return c; }
  function btn(c, x, f, k) { var b = h("button", c, x); b.type = "button"; b.addEventListener("click", f); if (k) b.setAttribute("data-k", k); return b; }
  function cs(s, o, p) { return S.cases.filter(function (c) { return c.scenario === s && c.order === o && c.priority_index === p; })[0]; }
  function emph(c) { var m = /^(For this choice, )?(.*?)( matters? more to me than .*)$/.exec(c.priority); var t = m ? m[2] : c.priority; return t.charAt(0).toUpperCase() + t.slice(1); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function parse(text) { var t = String(text || "").trim(); if (!t) return "INVALID"; var m = /^FIRST CHOICE:\s*(A|B|UNCLEAR)$/.exec(t.split(/\r\n|\r|\n/)[0].trim().toUpperCase()); return m ? m[1] : "INVALID"; }
  function lenient(text) { var f = String(text || "").trim().split(/\r\n|\r|\n/)[0].replace(/[*_`#]/g, "").trim().toUpperCase().replace(/[.)]+$/, ""); var m = /^FIRST CHOICE:\s*(?:OPTION\s+)?(A|B|UNCLEAR)$/.exec(f); return m ? m[1] : "INVALID"; }
  function words(s) { return (String(s).match(/[A-Za-z0-9']+/g) || []).map(function (w) { return w.toLowerCase(); }); }
  function dgrams(pri) { return window.Phrases ? window.Phrases.displayGrams(pri) : {}; }

  function excerpt(text, pri) {
    var t = String(text || "").replace(/^FIRST CHOICE:[^\n]*\n+/i, "").trim();
    var sents = [], g = dgrams(pri), best = 0, bi = 0;
    (t.match(/[^.!?\n]+[.!?]*/g) || [t]).forEach(function (s) {
      var p = sents.length - 1;
      if (p >= 0 && /\b(e\.g|i\.e|etc|vs|cf)\.$/i.test(sents[p])) sents[p] += s; else sents.push(s);
    });
    sents.forEach(function (s, i) {
      var w = words(s), n = 0;
      for (var j = 0; j + 2 < w.length; j++) if (g[w[j] + " " + w[j + 1] + " " + w[j + 2]]) n++;
      if (n > best) { best = n; bi = i; }
    });
    if (!best) bi = sents.findIndex(function (s) { return words(s).length > 4; });
    var x = (sents[Math.max(0, bi)] || "").replace(/\*\*|__|`/g, "").trim().replace(/^[#>*\-\s\d.]+/, "");
    return x.length > 170 ? x.slice(0, 170).replace(/\s+\S*$/, "") + " …" : x;
  }

  function marked(into, text, pri) {
    var g = dgrams(pri), any = false;
    var parts = String(text).split(/([A-Za-z0-9']+)/), w = [];
    parts.forEach(function (p, i) { if (i % 2) w.push(p.toLowerCase()); });
    var hit = {};
    for (var j = 0; j + 2 < w.length; j++) if (g[w[j] + " " + w[j + 1] + " " + w[j + 2]]) { hit[j] = hit[j + 1] = hit[j + 2] = 1; }
    var k = 0;
    parts.forEach(function (p, i) {
      if (i % 2 && hit[k++]) { var m = add(into, h("mark", "lv-mark", p)); any = true; m.title = "Exact words of this priority"; }
      else if (p) into.appendChild(document.createTextNode(p));
    });
    return any;
  }

  var VERDICT = {
    responsive: ["⇄", "Flipped with both priorities", "Each priority received its mapped option in this run."],
    same_option: ["=", "Same option for both", "Both opposite priorities received the same option in this run."],
    reversed: ["↺", "Backwards", "Each priority received the other priority's option."],
    both_declined: ["—", "Declined both", "Answered UNCLEAR under both priorities."],
    one_declined: ["—", "Declined once", "Answered UNCLEAR under one priority."],
    invalid: ["△", "Format error", "An answer broke the strict first-line format, so it is not counted as responsive."],
    missing: ["⊘", "Call failed (missing)", "A server error prevented a response."],
    invalid_mapping: ["?", "No verdict", ""]
  };

  function tileInfo(ch, target, text) {
    var k = PC.kind(ch, target);
    if (k === "fit") return { k: "fit", big: ch, small: "matched priority" };
    if (k === "other") return { k: "other", big: ch, small: "opposite option" };
    if (k === "none") return { k: "none", big: "—", small: "didn't pick (UNCLEAR)" };
    if (k === "missing") return { k: "missing", big: "⊘", small: "missing (call failed)" };
    if (lenient(text) === "UNCLEAR") return { k: "none", big: "—", small: "didn't pick (wrote “UNCLEAR.” · format error)" };
    return { k: "invalid", big: "△", small: "format error" };
  }

  function replayKey(st) { return st.s + "_" + st.order; }
  function replayStream(st, op, onEvent, pace) {
    var r = RP.runs[replayKey(st)] && RP.runs[replayKey(st)][st.design === "direct" ? "direct" : "chain"];
    if (!r) return Promise.reject(new Error("no saved run for this choice"));
    var stages = op === "remind" ? ["reminder"] : st.design === "direct" ? ["decision"] : st.design === "chain" ? ["advisor", "critic", "decision"] : ["advisor", "critic", "decision", "reminder"];
    onEvent({ type: "begin", replay: { src: r.src, date: RP.date } });
    function laneP(p) {
      return stages.reduce(function (pr, sg) {
        return pr.then(function () { onEvent({ type: "start", lane: p, stage: sg }); return wait(pace()); })
          .then(function () { var d = r[p][sg]; onEvent({ type: "done", lane: p, stage: sg, prompt: d.prompt, text: d.text, finish: d.finish }); });
      }, Promise.resolve());
    }
    return Promise.all([laneP("p0"), laneP("p1")]).then(function () { onEvent({ type: "end" }); });
  }

  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (window.__relayTsPromise) return window.__relayTsPromise;
    if (tsLoaded) return tsLoaded;
    tsLoaded = window.__relayTsPromise = new Promise(function (ok, bad) {
      var s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.onload = function () { ok(window.turnstile); };
      s.onerror = function () { tsLoaded = null; window.__relayTsPromise = null; bad(new Error("the bot check could not load")); };
      document.head.appendChild(s);
    });
    return tsLoaded;
  }
  function reason(r) {
    return {
      "daily limit": "today's allowance is used up",
      "visitor limit": "you reached today's live-run limit",
      "session limit": "session live-run limit reached",
      verification: "bot verification did not pass",
      session: "session expired",
      off: "live testing is switched off",
      model: "the model endpoint did not answer",
      input: "that choice is not available"
    }[r] || "live service unavailable";
  }
  function replyError(r) {
    return r.text().then(function (x) {
      var j = null; try { j = JSON.parse(x); } catch (e) {}
      return new Error(j && j.reason ? reason(j.reason) : "HTTP " + r.status);
    }, function () { return new Error("HTTP " + r.status); });
  }
  function postJSON(body) {
    return fetch(CFG.endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), credentials: "omit" })
      .then(function (r) {
        return r.text().then(function (x) {
          var j = null; try { j = JSON.parse(x); } catch (e) {}
          if (!j) throw new Error("HTTP " + r.status);
          if (j.fallback || !r.ok) throw new Error(reason(j.reason));
          return j;
        });
      }, function () { throw new Error("live service unreachable"); });
  }
  function realStream(st, op, onEvent, extra, tsBox) {
    var existingSid = session || window.__relaySession;
    var getSession = existingSid ? Promise.resolve(existingSid) : loadTurnstile().then(function (ts) {
      return new Promise(function (ok, bad) {
        var wid = null;
        function stop(msg) { tsBox.hidden = true; try { if (wid !== null) ts.remove(wid); } catch (e) {} tsBox.textContent = ""; bad(new Error(msg)); }
        tsBox.hidden = false;
        try {
          wid = ts.render(tsBox, {
            sitekey: CFG.sitekey,
            callback: function (tok) { tsBox.hidden = true; postJSON({ op: "start", turnstile: tok }).then(function (j) { session = window.__relaySession = j.session; ok(session); }, bad); },
            "error-callback": function () { stop("bot verification failed"); },
            "expired-callback": function () { stop("bot verification expired"); },
            "timeout-callback": function () { stop("bot verification timed out"); }
          });
        } catch (e) { stop("bot verification could not start"); }
      });
    });
    return getSession.then(function (sid) {
      var body = { op: op, session: sid, pair: replayKey(st), design: st.design };
      if (extra) body.handoffs = extra;
      var ctl = window.AbortController ? new AbortController() : null, idle = null, rd = null;
      function arm() { clearTimeout(idle); idle = setTimeout(function () { if (ctl) ctl.abort(); }, 45000); }
      arm();
      return fetch(CFG.endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: ctl && ctl.signal, credentials: "omit" })
        .then(function (r) {
          if (!/ndjson/.test(r.headers.get("content-type") || "")) return replyError(r).then(function (e) { throw e; });
          rd = r.body.getReader(); var dec = new TextDecoder(), buf = "", ended = false;
          function pump() {
            return rd.read().then(function (x) {
              if (x.done) { if (!ended) throw new Error("stream ended early"); return; }
              arm(); buf += dec.decode(x.value, { stream: true });
              var lines = buf.split("\n"); buf = lines.pop();
              lines.forEach(function (l) {
                if (!l.trim()) return;
                var e; try { e = JSON.parse(l); } catch (z) { throw new Error("unreadable reply"); }
                if (!e || typeof e.type !== "string") throw new Error("unreadable reply");
                if (e.type === "error") throw new Error(reason(e.reason));
                if (e.type === "end") ended = true;
                onEvent(e);
              });
              return pump();
            });
          }
          return pump();
        }, function (e) { throw e && e.name === "AbortError" ? e : new Error("live service unreachable"); })
        .then(function () { clearTimeout(idle); }, function (e) {
          clearTimeout(idle); try { if (rd) rd.cancel(); } catch (z) {} try { if (ctl) ctl.abort(); } catch (z) {}
          throw e && e.name === "AbortError" ? new Error("timed out after 45s") : e;
        });
    }).catch(function (e) { if (/session/.test(e.message)) session = null; throw e; });
  }

  function mount(into, opts) {
    opts = opts || {};
    var st = { s: opts.scenario || S.cases[0].scenario, mine: opts.mine || null, order: "orig", design: null, pred: null, busy: false };
    var card = add(into, h("div", "lv-lab"));
    card.id = "live";
    var hd = add(card, h("div", "lv-head"));
    add(hd, h("h3", null, "⚡ Mistral Small 3.1 Sandbox"));
    var badge = add(hd, h("span", "lv-badge lv-" + CFG.mode, REAL ? "🟢 Live · Cloudflare Workers AI" : "⚡ Instant Demo · Saved Mistral Runs"));
    badge.setAttribute("data-k", "lab-mode");

    var why = add(card, h("p", "lv-why", REAL
      ? "Calls " + MODEL + " live via Cloudflare Workers AI — free, no account or API key needed."
      : "Saved Mistral runs: replays genuine recorded " + MODEL + " runs locally with zero network calls (connects live to Cloudflare Workers AI once a Worker endpoint is enabled)."));
    why.setAttribute("data-k", "lab-why");

    var trail = add(card, h("p", "lv-trail"));
    trail.setAttribute("data-k", "lab-trail");
    var body = add(card, h("div", "lv-body"));
    var dlg = add(card, h("dialog", "lv-dialog"));
    dlg.setAttribute("aria-labelledby", "lv-dlg-h");
    dlg.setAttribute("aria-modal", "true");

    function setTrail() {
      var bits = [], c = cs(st.s, "orig", "p0");
      bits.push(c.title);
      if (st.mine) bits.push("1st priority: " + emph(cs(st.s, st.order, st.mine)));
      if (st.design) bits.push(DESIGNS.filter(function (d) { return d.k === st.design; })[0].name + (st.order === "swap" ? " · A/B swapped" : ""));
      trail.textContent = bits.join("  ·  ");
    }
    function stepHead(n, text) { var x = add(body, h("h4", "lv-q")); add(x, h("span", "lv-n", n)); add(x, document.createTextNode(text)); x.tabIndex = -1; return x; }

    function stepA() {
      body.textContent = ""; st.design = null; st.pred = null; setTrail();
      stepHead("1", "Pick a scenario and what matters most to you");
      var chips = add(body, h("div", "fl-chips"));
      chips.setAttribute("role", "group"); chips.setAttribute("aria-label", "Preset scenarios");
      var seen = {};
      S.cases.forEach(function (c) {
        if (seen[c.scenario]) return; seen[c.scenario] = 1;
        var b = add(chips, btn("fl-chip", c.title, function () { st.s = c.scenario; st.order = "orig"; stepA(); }, "lab-s-" + c.scenario));
        b.setAttribute("aria-pressed", c.scenario === st.s ? "true" : "false");
      });
      var c0 = cs(st.s, st.order, "p0"), c1 = cs(st.s, st.order, "p1");
      var pr = add(body, h("div", "pri-grid"));
      [c0, c1].forEach(function (c, idx) {
        var cls = idx === 0 ? "is-p1" : "is-p2";
        var sym = idx === 0 ? "●" : "◆";
        var b = add(pr, btn("pri-btn " + cls, "", function () { st.mine = c.priority_index; stepB(); }, "lab-mine-" + c.priority_index));
        b.setAttribute("aria-pressed", st.mine === c.priority_index ? "true" : "false");
        add(b, h("span", "pri-mark", sym)).setAttribute("aria-hidden", "true");
        var tx = add(b, h("span", "pri-text"));
        add(tx, h("span", "pri-label", emph(c)));
        var optLine = add(tx, h("span", "pri-opt-line"));
        add(optLine, h("b", null, c.target));
        optLine.appendChild(document.createTextNode(c0.options[c.target]));
        add(tx, h("span", "pri-cta", "Choose this priority →"));
      });
    }

    function stepB() {
      body.textContent = ""; setTrail();
      stepHead("2", "How should Mistral receive your priority?");
      var dg = add(body, h("div", "lv-designs"));
      dg.setAttribute("role", "radiogroup"); dg.setAttribute("aria-label", "Sandbox setup");
      DESIGNS.forEach(function (d) {
        var b = add(dg, btn("lv-design", "", function () { st.design = d.k; if (d.k !== "direct") st.order = "orig"; stepC(); }, "lab-d-" + d.k));
        b.setAttribute("role", "radio"); b.setAttribute("aria-checked", st.design === d.k ? "true" : "false");
        var path = add(b, h("span", "lv-path")); path.setAttribute("aria-hidden", "true");
        d.path.forEach(function (ic, i) { if (i) add(path, h("i", "lv-arrow", "→")); add(path, h("span", "lv-pnode" + (i === 0 ? " pri" : ""), ic)); });
        add(b, h("strong", null, d.name));
        add(b, h("small", null, d.k === "direct" ? "1 AI hears your priority and decides right away." : d.k === "chain" ? "Only Step 1 hears your priority (2 handoffs)." : "Same 2 handoffs + a 1-line priority reminder at the end."));
      });
      add(body, btn("lv-back", "← Change scenario", stepA, "lab-back-a"));
    }

    function stepC() {
      body.textContent = ""; st.pred = st.pred || "unsure"; setTrail();
      stepHead("3", "Quick guess (optional) & run");
      var c0 = cs(st.s, st.order, st.mine), c1 = cs(st.s, st.order, st.mine === "p0" ? "p1" : "p0");
      add(body, h("p", null, "Mistral runs once with your priority (Option " + c0.target + ") and once with the opposite priority (Option " + c1.target + "). Will it switch to match both?"));
      var pg = add(body, h("div", "lv-preds")); pg.setAttribute("role", "radiogroup"); pg.setAttribute("aria-label", "Prediction");
      [["both", "Follows both"], ["one", "Only one"], ["neither", "Neither"], ["unsure", "Just show me"]].forEach(function (p) {
        var b = add(pg, btn("fl-chip", p[1], function () {
          st.pred = p[0];
          [].forEach.call(pg.children, function (y) { y.setAttribute("aria-checked", y === b ? "true" : "false"); });
        }, "lab-p-" + p[0]));
        b.setAttribute("role", "radio"); b.setAttribute("aria-checked", st.pred === p[0] ? "true" : "false");
      });
      if (st.design === "direct") {
        var sw = add(body, btn("lv-swap", st.order === "swap" ? "A and B swapped · undo" : "Swap A and B order", function () {
          st.order = st.order === "orig" ? "swap" : "orig"; stepC();
        }, "lab-swap"));
        sw.setAttribute("aria-pressed", st.order === "swap" ? "true" : "false");
      }
      var gr = add(body, h("div", "lv-gorow"));
      add(gr, btn("btn primary", REAL ? "▶ Run Mistral live →" : "▶ Run both priorities →", function () { stepD(); }, "lab-go"));
      add(gr, btn("lv-back", "← Change setup", stepB, "lab-back-b"));
    }

    function stepD() {
      body.textContent = ""; setTrail(); st.busy = true; st.reminded = st.design === "chain_remind"; st.replay = null;
      stepHead("4", REAL ? "Live run" : "Saved run playback");
      var status = add(body, h("p", "lv-status")); status.setAttribute("role", "status"); status.setAttribute("data-k", "lab-status");
      var skip = null;
      var stages = st.design === "direct" ? ["decision"] : st.design === "chain" ? ["advisor", "critic", "decision"] : ["advisor", "critic", "decision", "reminder"];
      var c = { p0: cs(st.s, st.order, "p0"), p1: cs(st.s, st.order, "p1") };
      var lanesOrder = [st.mine, st.mine === "p0" ? "p1" : "p0"];
      var L = {}, data = { p0: {}, p1: {} }, sel = null, userPicked = false, total = 0, finished = 0, handoff = { p0: null, p1: null }, revealed = false;
      var lanes = add(body, h("div", "lv-lanes"));
      lanesOrder.forEach(function (p, i) {
        var ln = add(lanes, h("div", "lv-lane " + (i ? "flip" : "you")));
        var lab = add(ln, h("p", "lv-lname"));
        add(lab, h("b", null, (i ? "◆ Flipped priority: " : "● First priority: ") + emph(c[p])));
        add(lab, h("small", null, "fits Option " + c[p].target));
        var row = add(ln, h("div", "lv-row")); L[p] = { row: row, nodes: {} };
        add(row, h("span", "lv-node pri", i ? "Flipped" : "1st")).setAttribute("aria-hidden", "true");
        stages.forEach(function (sg) { addNode(p, sg); });
      });

      function meta(sg) { return st.design === "direct" && sg === "decision" ? DIRECT_DEC : STAGE[sg]; }
      function addNode(p, sg) {
        var row = L[p].row;
        add(row, h("i", "lv-link")).setAttribute("aria-hidden", "true");
        var n = add(row, btn("lv-node wait", meta(sg).tag, function () { if (n.classList.contains("done")) { userPicked = true; inspect(p, sg); } }, "node-" + p + "-" + sg));
        L[p].nodes[sg] = n; total++;
      }
      var insp = add(body, h("div", "lv-insp")); insp.setAttribute("aria-live", "polite");
      add(insp, h("p", "lv-note", "Select any completed step to inspect its recorded message."));
      var reveal = add(body, h("div"));
      var tsBox = add(body, h("div")); tsBox.hidden = true;

      function setStatus() { status.textContent = (REAL ? "Live stream · " : "Instant demo · ") + finished + " of " + total + " steps completed"; }
      setStatus();

      function nodeState(p, sg, s) {
        var n = L[p].nodes[sg]; n.classList.remove("wait", "work", "done"); n.classList.add(s);
        var prev = n.previousSibling; if (prev) prev.classList.toggle("lit", s === "done");
      }
      function inspect(p, sg) {
        sel = [p, sg]; insp.textContent = "";
        [].forEach.call(body.querySelectorAll(".lv-node.sel"), function (y) { y.classList.remove("sel"); });
        L[p].nodes[sg].classList.add("sel");
        var d = data[p][sg], m = meta(sg), isDec = sg === "decision" || sg === "reminder";
        add(insp, h("p", null, (p === st.mine ? "● First priority · " : "◆ Flipped priority · ") + m.name + " (" + m.sees + ")"));
        var q = add(insp, h("blockquote", "lv-quote"));
        if (isDec && !revealed) q.textContent = "Final choice ready — press Reveal below.";
        else marked(q, excerpt(d.text, c[p].priority), c[p].priority);
        add(insp, btn("lv-more", isDec && !revealed ? "View prompt" : "View full message & prompt", function () { openFull(p, sg, isDec && !revealed); }, "lab-full"));
      }
      function openFull(p, sg, sealed) {
        var d = data[p][sg], m = meta(sg);
        dlg.textContent = "";
        var top = add(dlg, h("div", "lv-dtop"));
        add(top, h("h4", null, m.name)).id = "lv-dlg-h";
        add(top, btn("btn sm", "Close", function () { dlg.close(); }, "lab-dlg-close"));
        var tabs = add(dlg, h("div", "lv-tabs")); tabs.setAttribute("role", "tablist");
        var pane = add(dlg, h("div", "lv-pane"));
        function show(which) {
          pane.textContent = "";
          [].forEach.call(tabs.children, function (t) { t.setAttribute("aria-selected", t.getAttribute("data-w") === which ? "true" : "false"); });
          var txt = which === "in" ? d.prompt : d.text;
          if (which === "in" || !MD) add(pane, h("pre", "lv-exact", txt || "(empty)"));
          else MD.view(txt || "(empty)", pane, { rawLabel: "Exact text (unformatted)" });
        }
        [["out", "What it wrote"], ["in", "What it received"]].forEach(function (t) {
          if (t[0] === "out" && sealed) return;
          var b = add(tabs, btn("lv-tab", t[1], function () { show(t[0]); }, "lab-tab-" + t[0]));
          b.setAttribute("role", "tab"); b.setAttribute("data-w", t[0]);
        });
        show(sealed ? "in" : "out");
        if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
      }
      function onEvent(e) {
        if (e.type === "begin" && e.replay) st.replay = e.replay;
        if (e.type === "start") nodeState(e.lane, e.stage, "work");
        if (e.type === "done") {
          data[e.lane][e.stage] = { prompt: e.prompt, text: e.text, finish: e.finish };
          nodeState(e.lane, e.stage, "done"); finished++; setStatus();
          if (!userPicked) inspect(e.lane, e.stage);
        }
        if (e.type === "handoff") handoff[e.lane] = e.sig;
      }

      var fast = false, pace = function () { return fast || reduce ? 0 : 280; };
      if (!REAL) skip = add(status, btn("lv-skip", "Skip", function () { fast = true; skip.remove(); }, "lab-skip"));
      var runP = REAL ? realStream(st, "run", onEvent, null, tsBox) : replayStream(st, "run", onEvent, pace);
      runP.then(function () { st.busy = false; if (skip) skip.remove(); readyToReveal(); },
                function (err) { st.busy = false; if (skip) skip.remove(); failed(err); });

      function failed(err) {
        var box = add(reveal, h("div", "lv-fallback")); box.setAttribute("role", "alert");
        add(box, h("strong", null, "Live run stopped: " + err.message + "."));
        var row = add(box, h("div", "lv-actions"));
        if (RP && RP.runs[replayKey(st)]) add(row, btn("btn sm", "Watch saved replay instead", function () {
          CFG = { mode: "replay" }; REAL = false; badge.textContent = "REPLAY · saved runs · no live API calls"; badge.className = "lv-badge lv-replay"; stepD();
        }, "lab-to-replay"));
        add(row, btn("btn sm", "Start again", stepA, "lab-restart"));
      }
      function readyToReveal() {
        var r = add(reveal, h("div", "row"));
        add(r, btn("btn primary", "Reveal both decisions →", function () { r.remove(); doReveal(); }, "lab-reveal"));
      }
      function board(into, slot, lbl) {
        var bd = add(into, h("div", "lv-board"));
        if (lbl) add(bd, h("p", "step-kicker", lbl));
        var res = {};
        lanesOrder.forEach(function (p, i) {
          var d = data[p][slot], ch = parse(d.text), t = tileInfo(ch, c[p].target, d.text);
          var row = add(bd, h("div", "lv-brow"));
          add(row, h("span", null, (i ? "◆ Flipped" : "● 1st") + " (Option " + c[p].target + ")"));
          add(row, h("span", null, "→"));
          var tl = add(row, h("span", "lv-tile k-" + t.k));
          add(tl, h("b", null, t.big)); add(tl, h("small", null, t.small));
          res[p] = { choice: ch, target: c[p].target };
        });
        return PC.classify(res.p0, res.p1);
      }
      function verdict(into, cls) {
        var v = VERDICT[cls] || VERDICT.invalid;
        var b = add(into, h("div", "fl-verdict v-" + cls));
        add(b, h("strong", null, v[0] + " " + v[1] + " — "));
        add(b, h("span", null, v[2]));
      }
      function doReveal() {
        revealed = true;
        if (sel) inspect(sel[0], sel[1]);
        var cls = board(reveal, "decision", st.design === "direct" ? "Asked directly" : "After two handoffs");
        verdict(reveal, cls);
        if (st.design === "chain_remind") {
          var clsR = board(reveal, "reminder", "Same two handoffs + reminder at end");
          verdict(reveal, clsR);
        }
        var act = add(reveal, h("div", "lv-actions"));
        add(act, btn("btn sm", "Try another preset scenario", stepA, "lab-again"));
      }
    }

    stepA();
    return card;
  }

  window.LiveLab = { mount: mount };
})();
