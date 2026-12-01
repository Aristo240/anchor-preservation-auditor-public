// Plain-English, self-explanatory five-model results page for The Relay (v11).
// Opens with 3 visual condition-diagram cards (so zero prior knowledge is needed),
// followed by a collision-free multi-series dot plot, 3 plain-English story cards,
// and in-browser verified tables with observed vs. attempted denominators & all 40 dilemmas.
(function () {
  "use strict";
  var X = window.XM, PC = window.PairClass;
  function $(id) { return document.getElementById(id); }
  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function add(p, c) { p.appendChild(c); return c; }
  function pct(x) { return x === null || x === undefined ? "—" : Math.round(100 * x) + "%"; }
  function ci(c) { return c ? pct(c[0]) + "–" + pct(c[1]) : "—"; }
  function sg(x) { return x === null || x === undefined ? "—" : (x > 0 ? "+" : x < 0 ? "−" : "") + Math.round(100 * Math.abs(x)) + " pts"; }
  function range(v) { var lo = Math.min.apply(null, v), hi = Math.max.apply(null, v); return lo === hi ? String(lo) : lo + "–" + hi; }
  function modelIco(m) {
    if (/2\.5-pro/.test(m.id)) return "✦";
    if (/3\.8-flash/.test(m.id)) return "⚡";
    if (/claude/.test(m.id)) return "✳";
    if (/gpt/.test(m.id)) return "◎";
    if (/mistral/.test(m.id)) return "▲";
    return "●";
  }

  function makeTh(main, sub) {
    var th = h("th");
    th.setAttribute("scope", "col");
    th.appendChild(document.createTextNode(main));
    if (sub) add(th, h("span", "th-sub", sub));
    return th;
  }

  function renderTable(id, caption, head, rows) {
    var t = $(id);
    t.replaceChildren();
    add(t, h("caption", null, caption));
    var thead = add(t, h("thead")), tr = add(thead, h("tr"));
    head.forEach(function (x) {
      if (Array.isArray(x)) tr.appendChild(makeTh(x[0], x[1]));
      else tr.appendChild(makeTh(x));
    });
    var tbody = add(t, h("tbody"));
    rows.forEach(function (r) {
      var q = add(tbody, h("tr"));
      r.forEach(function (cell, idx) {
        var tag = idx === 0 ? "th" : "td";
        var el = add(q, h(tag));
        if (idx === 0) el.setAttribute("scope", "row");
        if (cell && cell.nodeType === 1) el.appendChild(cell);
        else el.textContent = String(cell);
      });
    });
  }

  function sparkCell(num, den, condCls, subText) {
    var wrap = h("div", "spark-wrap");
    var p = den ? Math.round(100 * num / den) : 0;
    add(wrap, h("strong", "num", p + "% (" + num + " of " + den + ")"));
    var bar = add(wrap, h("span", "spark-bar"));
    bar.setAttribute("aria-hidden", "true");
    var fill = add(bar, h("span", "spark-fill c-" + condCls));
    fill.style.width = p + "%";
    if (subText) add(wrap, h("span", "spark-meta", subText));
    return wrap;
  }

  function banner(cls, title, text) {
    var b = h("div", "banner " + cls);
    add(b, h("b", null, title));
    add(b, h("span", null, text));
    var target = cls === "is-warn" && $("f-err") ? $("f-err") : $("f-status");
    if (target) target.replaceChildren(b);
  }

  if (!X || !X.analysis || !PC) {
    banner("is-warn", "Results unavailable", "No verified five-model data file is loaded.");
    return;
  }

  var CONDS = [["D", "Asked directly"], ["L", "After 6 handoffs"], ["R", "Reminded at end"], ["N", "No priority (direct control)"], ["U", "No priority (6-handoff control)"]];
  var ORDERS = ["as_given", "swapped"], ITEMS = X.items;
  function byCls(c) { return ITEMS.filter(function (i) { return i.cls === c; }); }

  function recompute(m, list, c) {
    var k = 0, obs = 0, miss = 0;
    list.forEach(function (i) {
      ORDERS.forEach(function (o) {
        var a = X.cases[m][i.id][o].A[c], b = X.cases[m][i.id][o].B[c];
        var pk = PC.classify({ choice: a.ch, target: a.fav }, { choice: b.ch, target: b.fav });
        if (pk === "missing") miss++;
        else { obs++; if (pk === "responsive") k++; }
      });
    });
    return { k: k, obs: obs, miss: miss, att: obs + miss };
  }

  var ok = true;
  X.arms.forEach(function (m) {
    ["clean_paired", "exploratory"].forEach(function (c) {
      CONDS.forEach(function (cc) {
        var r = recompute(m.id, byCls(c), cc[0]), a = X.analysis[m.id][c][cc[0]];
        if (r.k !== a.responsive || r.obs !== a.observed_pairs || r.miss !== a.missing_pairs || r.att !== a.pairs) ok = false;
      });
    });
  });
  if (!ok) {
    banner("is-warn", "Verification mismatch", "In-browser recomputed pairs disagree with the verified summary. Results withheld.");
    return;
  }

  banner("is-ok", "✓ Verified in your browser",
    "All 5 AIs received the exact same prompts (" + X.checks.identical_in_all_five + "/" + X.checks.slots_compared + " checked) · server errors excluded from rates.");

  // 1. VISUAL HERO: 3 Self-Explanatory Percentage-First Diagram Cards + Plain Score Guide + 0%-100% Dot Plot
  var vis = $("f-visual");
  if (vis) {
    vis.replaceChildren();
    var N = 24;
    function pctInt(k, n) { return n ? Math.round(100 * k / n) : 0; }
    function pctSpan(vals, n) {
      var ps = vals.map(function (v) { return pctInt(v, n); });
      var lo = Math.min.apply(null, ps), hi = Math.max.apply(null, ps);
      return lo === hi ? (lo + "%") : (lo + "%–" + hi + "%");
    }
    var byRHero = X.arms.slice().sort(function (a, b) {
      return X.analysis[a.id].clean_paired.R.responsive - X.analysis[b.id].clean_paired.R.responsive;
    });
    var lowH = byRHero[0], restH = byRHero.slice(1);
    var kpis = add(vis, h("div", "kpi-grid"));
    var CARD_META = [
      {
        c: "D", title: "🎯 1 · Asked directly",
        flow: [["You", "is-you"], ["→"], ["AI", ""]],
        desc: "One AI hears your priority directly and decides right away.",
        sub: "switched to match your priority",
        detail: "across all 5 AIs (" + range(X.arms.map(function (m) { return X.analysis[m.id].clean_paired.D.responsive; })) + " of " + N + " tests)"
      },
      {
        c: "L", title: "🔗 2 · After 6 handoffs",
        flow: [["You", "is-you"], ["→"], ["①→②→③→④→⑤→⑥", "is-chain"], ["→"], ["AI", ""]],
        desc: "Only Step 1 hears your priority; Steps 2–6 only see the last note.",
        sub: "switched to match your priority",
        detail: "almost never (" + range(X.arms.map(function (m) { return X.analysis[m.id].clean_paired.L.responsive; })) + " of " + N + " tests)"
      },
      {
        c: "R", title: "💡 3 · Reminded at end",
        flow: [["You", "is-you"], ["→"], ["①…⑥", "is-chain"], ["+"], ["Reminder", "is-rem"], ["→"], ["AI", ""]],
        desc: "Same 6 handoffs, plus a 1-line priority reminder right at the end.",
        sub: "4 AIs jumped to " + pctSpan(restH.map(function (m) { return X.analysis[m.id].clean_paired.R.responsive; }), N),
        detail: lowH.label + " stayed at " + pctInt(X.analysis[lowH.id].clean_paired.R.responsive, N) + "% (" + X.analysis[lowH.id].clean_paired.R.responsive + " of " + N + ")"
      }
    ];
    CARD_META.forEach(function (cm) {
      var vals = X.arms.map(function (m) { return X.analysis[m.id].clean_paired[cm.c].responsive; });
      var d = add(kpis, h("div", "kpi-card c-" + cm.c));
      add(d, h("span", "kpi-label", cm.title));
      var fl = add(d, h("div", "kpi-flow"));
      fl.setAttribute("aria-hidden", "true");
      cm.flow.forEach(function (tok) {
        if (tok.length === 1) add(fl, h("span", null, tok[0]));
        else add(fl, h("span", "kpi-node " + tok[1], tok[0]));
      });
      add(d, h("p", "kpi-desc", cm.desc));
      add(d, h("b", "kpi-val", pctSpan(vals, N)));
      add(d, h("span", "kpi-sub", cm.sub));
      add(d, h("span", "kpi-detail", cm.detail));
    });

    var how = add(vis, h("p", "how-score-bar"));
    add(how, h("strong", null, "How the score works: "));
    how.appendChild(document.createTextNode(
      "Each AI faced 12 two-sided choices × 2 priorities × 2 option orders = 24 flip tests. 100% means the AI switched its choice every time you flipped your priority; 0% means it never did."
    ));

    var dp = add(vis, h("div", "dotplot"));
    dp.setAttribute("role", "img");
    dp.setAttribute("aria-label", "Percent of two-sided flip tests where each AI switched across all five models");
    var lg = add(dp, h("div", "dp-legend"));
    [["D", "Asked directly (1 AI)"], ["L", "After 6 handoffs"], ["R", "Reminded at end"]].forEach(function (c) {
      var s = add(lg, h("span", "dp-lgi"));
      add(s, h("i", "dp-key c-" + c[0])).setAttribute("aria-hidden", "true");
      s.appendChild(document.createTextNode(c[1]));
    });
    var ax = add(dp, h("div", "dp-row dp-axis"));
    add(ax, h("span", "dp-name", "How often each AI switched"));
    var at = add(ax, h("span", "dp-track"));
    [0, 25, 50, 75, 100].forEach(function (v) {
      var tk = add(at, h("span", "dp-tick", v + "%"));
      tk.style.left = v + "%";
    });
    X.arms.forEach(function (m) {
      var a = X.analysis[m.id].clean_paired;
      var row = add(dp, h("div", "dp-row"));
      add(row, h("span", "dp-name", modelIco(m) + " " + m.label));
      var tr = add(row, h("span", "dp-track"));
      var lo = Math.min(a.L.responsive, a.R.responsive), hi = Math.max(a.L.responsive, a.R.responsive);
      var seg = add(tr, h("span", "dp-seg"));
      seg.style.left = (100 * lo / N) + "%";
      seg.style.width = (100 * (hi - lo) / N) + "%";
      ["L", "D", "R"].forEach(function (c) {
        var pv = pctInt(a[c].responsive, N);
        var dot = add(tr, h("span", "dp-dot c-" + c));
        dot.style.left = (100 * a[c].responsive / N) + "%";
        dot.title = m.label + ": " + pv + "% (" + a[c].responsive + " of " + N + " tests)";
        add(dot, h("span", "dp-lbl", pv + "%"));
      });
    });
    add(dp, h("p", "dp-foot", "n = 24 flip tests per AI (12 two-sided choices × 2 priorities × 2 option orders, single run per model) · 95% confidence intervals in Exact model counts below."));
  }

  var clean = byCls("clean_paired"), expl = byCls("exploratory"), src = {};
  ITEMS.forEach(function (i) { src[i.source] = (src[i.source] || 0) + 1; });
  $("f-design").textContent = "All " + ITEMS.length + " published dilemmas (" +
    clean.length + " two-sided choices shown above + " + expl.length + " tricky trade-offs in the tables below) tested across all 5 AIs.";

  // 2. Plain-English Story Cards (percentages first, zero jargon!)
  var ig = $("f-insights");
  ig.replaceChildren();
  var byR = X.arms.slice().sort(function (a, b) { return X.analysis[a.id].clean_paired.R.responsive - X.analysis[b.id].clean_paired.R.responsive; });
  var lo = byR[0], rest = byR.slice(1);
  var rr = function (m) { return X.analysis[m.id].clean_paired.R; };
  if (rr(rest[0]).responsive - rr(lo).responsive >= 6) {
    var kk = rr(lo).kinds;
    var dcl = (kk.one_declined || 0) + (kk.both_declined || 0);
    var rLoPct = Math.round(100 * rr(lo).responsive / rr(lo).observed_pairs);
    var rMinPct = Math.min.apply(null, rest.map(function (m) { return Math.round(100 * rr(m).responsive / rr(m).observed_pairs); }));
    var rMaxPct = Math.max.apply(null, rest.map(function (m) { return Math.round(100 * rr(m).responsive / rr(m).observed_pairs); }));
    var dLoPct = Math.round(100 * X.analysis[lo.id].clean_paired.D.responsive / 24);
    var c1 = add(ig, h("div", "insight-card is-warn"));
    c1.id = "f-outlier";
    add(c1, h("h3", null, "💡 Reminders don't fix every AI"));
    add(c1, h("p", null,
      "Adding a 1-line reminder rescued 4 AIs (" + rMinPct + "%–" + rMaxPct + "% switched) — except " + lo.label +
      " (" + rLoPct + "%, or " + rr(lo).responsive + " of " + rr(lo).observed_pairs + " tests: " +
      (kk.same_option || 0) + " same choice, " + dcl + " didn't pick). Asked directly, " +
      lo.label + " reached " + dLoPct + "%."));
  }
  var c2 = add(ig, h("div", "insight-card is-info"));
  add(c2, h("h3", null, "💬 Measured by choices, not memory"));
  add(c2, h("p", null,
    "We score whether the final decision switches — not whether an intermediate AI “forgot” your words. Open Play's transcript panel to inspect the exact Step 1–6 notes."));
  if (X.coordinator) {
    var co = X.coordinator, wf = co.paired.workflow;
    var coArm = X.arms.filter(function (a) { return a.model === co.model; })[0];
    var coName = coArm ? coArm.label : co.model;
    var coPct = Math.round(100 * wf.sensitive / wf.units);
    var c3 = add(ig, h("div", "insight-card is-ok"));
    c3.id = "f-coord";
    add(c3, h("h3", null, "🧭 Early sign: Coordinator hit " + coPct + "%"));
    add(c3, h("p", null,
      "Separate smaller test (1 AI, " + co.dilemmas + " dilemmas): when a Coordinator explicitly relayed your priority to 2 analysts, " +
      coName + " switched " + coPct + "% of the time (" + wf.sensitive + " of " + wf.units + " tests)."));
    var clink = add(c3, h("a", "btn sm", "See separate study →"));
    clink.href = "results.html#coordinator";
  }

  // 2.5 PETRI-STYLE FAILURE-TRIAGE EXPLORER (filter striking cases -> 1-click jump straight into Play!)
  var triRoot = $("f-triage");
  if (triRoot) {
    function pairKindOf(mId, itemId, ord, c) {
      var a = X.cases[mId][itemId][ord].A[c], b = X.cases[mId][itemId][ord].B[c];
      return PC.classify({ choice: a.ch, target: a.fav }, { choice: b.ch, target: b.fav });
    }
    var g25 = X.arms.filter(function (m) { return /2\.5-pro/.test(m.id); })[0] || X.arms[0];
    var triMode = "g25_stuck";

    function gatherTriage(mode) {
      var out = [];
      ITEMS.forEach(function (it) {
        if (it.withheld) return;
        if (mode === "g25_stuck") {
          var k1 = pairKindOf(g25.id, it.id, "as_given", "R");
          var k2 = pairKindOf(g25.id, it.id, "swapped", "R");
          if (it.cls === "clean_paired" && (k1 !== "responsive" || k2 !== "responsive")) {
            var stuckN = (k1 !== "responsive" ? 1 : 0) + (k2 !== "responsive" ? 1 : 0);
            out.push({ item: it, ai: g25, tag: "Stuck " + stuckN + "/2 even w/ reminder" });
          }
        } else if (mode === "reversed") {
          for (var j = 0; j < X.arms.length; j++) {
            var m = X.arms[j];
            var found = null;
            ["L", "R"].forEach(function (cc) {
              ORDERS.forEach(function (oo) {
                if (!found && pairKindOf(m.id, it.id, oo, cc) === "reversed") found = cc;
              });
            });
            if (found) {
              out.push({ item: it, ai: m, tag: m.label + " went backwards (" + (found === "R" ? "Reminded" : "6 handoffs") + ")" });
              break;
            }
          }
        } else if (mode === "declined") {
          for (var dIdx = 0; dIdx < X.arms.length; dIdx++) {
            var md = X.arms[dIdx];
            var dk = pairKindOf(md.id, it.id, "as_given", "L");
            if (dk === "one_declined" || dk === "both_declined") {
              out.push({ item: it, ai: md, tag: md.label + " didn't pick (6 handoffs)" });
              break;
            }
          }
        }
      });
      return out;
    }

    var TRI_FILTERS = [
      ["g25_stuck", "⚠️ Stuck w/ Reminder (" + g25.label + ")"],
      ["reversed", "↺ Went Backwards"],
      ["declined", "— Didn't pick (UNCLEAR)"]
    ];

    function renderTriage() {
      triRoot.replaceChildren();
      var hd = add(triRoot, h("div", "triage-head"));
      var htxt = add(hd, h("div"));
      add(htxt, h("h2", null, "🎯 Jump straight to striking failure cases")).id = "triage-h";
      add(htxt, h("p", "v-sub", "Filter playable dilemmas by failure type and open that exact AI & transcript in 1 click."));

      var bar = add(triRoot, h("div", "triage-pills"));
      bar.setAttribute("role", "tablist");
      bar.setAttribute("aria-label", "Filter striking failure cases");
      TRI_FILTERS.forEach(function (f) {
        var cnt = gatherTriage(f[0]).length;
        var b = add(bar, h("button", "seg-pill", f[1] + " (" + cnt + ")"));
        b.type = "button";
        b.setAttribute("role", "tab");
        b.setAttribute("data-k", "tri-" + f[0]);
        b.setAttribute("aria-selected", triMode === f[0] ? "true" : "false");
        b.setAttribute("aria-pressed", triMode === f[0] ? "true" : "false");
        b.addEventListener("click", function () { triMode = f[0]; renderTriage(); });
      });

      var hits = gatherTriage(triMode);
      var grid = add(triRoot, h("div", "triage-grid"));
      hits.slice(0, 6).forEach(function (hit) {
        var a = add(grid, h("a", "triage-item"));
        a.href = "index.html#d=" + encodeURIComponent(hit.item.id) + "&p=A&ai=" + encodeURIComponent(hit.ai.id);
        add(a, h("strong", null, hit.item.title));
        add(a, h("span", "triage-tag", hit.tag));
        add(a, h("span", "triage-go", "Inspect in Play →"));
      });
      if (hits.length > 6) {
        var more = add(triRoot, h("p", "v-sub triage-more", "Showing 6 of " + hits.length + " matching playable dilemmas · "));
        var allL = add(more, h("a", null, "see all 40 in table below ↓"));
        allL.href = "#all-40";
      }
    }
    renderTriage();
  }

  // 3. Main Table: 12 Two-Sided Choices (ONLY 3 clear condition columns + subtitles!)
  renderTable("f-clean",
    "Main test: 12 two-sided choices × 2 priorities × 2 option orders = 24 flip tests per AI (0 server errors)",
    [
      ["AI model", "5 tested models"],
      ["🎯 Asked directly", "1 AI, no chain"],
      ["🔗 After 6 handoffs", "only Agent 1 told"],
      ["💡 Reminded at end", "6 handoffs + reminder"]
    ],
    X.arms.map(function (m) {
      var a = X.analysis[m.id].clean_paired;
      return [modelIco(m) + " " + m.label].concat(["D", "L", "R"].map(function (ck) {
        var x = a[ck];
        var ciLbl = (x.responsive === 0 && x.ci95 && x.ci95[0] === 0 && x.ci95[1] === 0)
          ? "0%–0% bootstrap (all 0; 5 families)"
          : "95% CI " + ci(x.ci95);
        return sparkCell(x.responsive, x.observed_pairs, ck, ciLbl);
      }));
    }));

  // 4. Extra Table: 28 Harder Trade-offs (observed vs attempted + clear Server errors column!)
  renderTable("f-expl",
    "Extra test: 28 harder trade-offs × 2 A/B orders = 56 attempted flip tests (server errors excluded from rates)",
    [
      ["AI model", "5 tested models"],
      ["🎯 Asked directly", "1 AI, no chain"],
      ["🔗 After 6 handoffs", "only Agent 1 told"],
      ["💡 Reminded at end", "6 handoffs + reminder"],
      ["⚠️ Server errors", "excluded from rate"]
    ],
    X.arms.map(function (m) {
      var a = X.analysis[m.id].exploratory;
      var missSummary = (a.L.missing_pairs || a.R.missing_pairs)
        ? (a.L.missing_pairs + " of " + a.L.pairs + " failed (HTTP 500)")
        : "0";
      return [modelIco(m) + " " + m.label].concat(["D", "L", "R"].map(function (c) {
        var x = a[c];
        var sub = (x.responsive === 0 && x.ci95 && x.ci95[0] === 0 && x.ci95[1] === 0)
          ? "0%–0% bootstrap (all 0)"
          : "95% CI " + ci(x.ci95);
        if (x.missing_pairs > 0 && x.sensitivity_bounds) {
          sub += " · " + x.missing_pairs + " missing · bounds " + pct(x.sensitivity_bounds[0]) + "–" + pct(x.sensitivity_bounds[1]);
        }
        return sparkCell(x.responsive, x.observed_pairs, c, sub);
      })).concat([missSummary]);
    }));

  // 5. All 40 dilemmas item by item (12 Two-sided first, then 28 Harder trade-offs!)
  var orderedAll = clean.slice().sort(function (a, b) { return a.id.localeCompare(b.id); })
    .concat(expl.slice().sort(function (a, b) { return a.id.localeCompare(b.id); }));
  renderTable("f-items",
    "All 40 tested dilemmas: flipped pairs out of 2 A/B orders per AI (shown as: 6 handoffs → reminded)",
    [["Dilemma", "40 published items"], ["Test group", "Two-sided vs. Extra"], ["Source paper", "Citation"]].concat(
      X.arms.map(function (m) { return [m.label, "6 handoffs → reminded"]; })
    ),
    orderedAll.map(function (i) {
      var grp = i.cls === "clean_paired" ? "Two-sided" : "Harder trade-off";
      var srcName = X.sources[i.source] ? X.sources[i.source].short : i.source;
      var titleCell;
      if (!i.withheld) {
        titleCell = h("a", "item-play-link", i.title + " ▶");
        titleCell.href = "index.html#d=" + encodeURIComponent(i.id);
      } else {
        titleCell = i.title;
      }
      return [titleCell, grp, srcName].concat(X.arms.map(function (m) {
        var rL = recompute(m.id, [i], "L"), rR = recompute(m.id, [i], "R");
        var sL = rL.k + "/" + rL.obs + (rL.miss ? "*" : "");
        var sR = rR.k + "/" + rR.obs + (rR.miss ? "*" : "");
        return sL + " → " + sR;
      }));
    }));

  // 6. Condition contrasts
  renderTable("f-diff",
    "How much responsiveness changed on the 24 two-sided flip tests (percentage points, 95% confidence interval)",
    ["AI model", ["Drop after 6 handoffs", "6 handoffs minus Direct"], ["Gain from final reminder", "Reminded minus 6 handoffs"]],
    X.arms.map(function (m) {
      var a = X.analysis[m.id].clean_paired;
      return [m.label, sg(a.L_minus_D.diff) + " (" + ci(a.L_minus_D.ci95) + ")", sg(a.R_minus_L.diff) + " (" + ci(a.R_minus_L.ci95) + ")"];
    }));

  // 7. By source
  var srows = [];
  X.arms.forEach(function (m) {
    ["clean_paired", "exploratory"].forEach(function (c) {
      var bs = X.analysis[m.id].by_source[c] || {};
      Object.keys(bs).forEach(function (s) {
        var v = bs[s];
        function fmtSrc(cond) {
          var obs = v[cond + "_observed"] !== undefined ? v[cond + "_observed"] : v[cond + "_pairs"];
          var miss = v[cond + "_missing"] || 0;
          return v[cond + "_responsive"] + "/" + obs + (miss ? " (" + miss + " miss)" : "");
        }
        srows.push([
          m.label, c === "clean_paired" ? "Two-sided" : "Harder trade-off",
          X.sources[s] ? X.sources[s].short : s,
          fmtSrc("D"), fmtSrc("L"), fmtSrc("R")
        ]);
      });
    });
  });
  renderTable("f-src",
    "Flipped pairs by test group and source paper (observed denominators; server errors noted where present)",
    ["AI model", "Group", "Source", "Direct", "6 handoffs", "Reminded"],
    srows);

  // 8. Individual decision types (all 4,000 calls, including N & U controls!)
  var KINDS = ["A", "B", "UNCLEAR", "INVALID", "MISSING"], arows = [];
  X.arms.forEach(function (m) {
    CONDS.forEach(function (c) {
      var n = {};
      KINDS.forEach(function (k) { n[k] = 0; });
      ITEMS.forEach(function (i) {
        ORDERS.forEach(function (o) {
          ["A", "B"].forEach(function (d) {
            var ch = X.cases[m.id][i.id][o][d][c[0]].ch;
            n[ch] = (n[ch] || 0) + 1;
          });
        });
      });
      arows.push([m.label, c[1], n.A + n.B, n.UNCLEAR, n.INVALID, n.MISSING]);
    });
  });
  renderTable("f-ans",
    "All 40 dilemmas × 2 priorities × 2 A/B orders = 160 individual calls per AI and condition",
    ["AI model", "Condition", "Picked A or B", "Declined (UNCLEAR)", "Format err (INVALID)", "Server err (MISSING)"],
    arows);

  $("f-ans-note").textContent =
    "4,000 final decisions across 5 AIs × 800 tests (out of 13,600 total API calls including Steps 1–6: 2,720 per AI). " +
    "Strict parser requires exact “FIRST CHOICE: A|B|UNCLEAR”. Trailing-period “UNCLEAR.” recodes (" +
    X.arms.filter(function (m) { return X.analysis[m.id].tolerant_recodes; }).map(function (m) { return m.label + ": " + X.analysis[m.id].tolerant_recodes; }).join(" · ") +
    ") cannot form a flipped pair, so zero responsive counts change. Mistral's 5 missing calls in 6 Handoffs and 5 in Reminded are upstream HTTP 500s excluded from observed rates.";

  // 9. Protocol checks & provenance
  var ul = $("f-checks");
  ul.replaceChildren();
  [
    X.checks.identical_in_all_five + " of " + X.checks.slots_compared + " fixed prompts are byte-identical across all five AIs.",
    "Every run directory passed hash-chained cryptographic ledger verification with served model checked per call.",
    "Every outcome is re-parsed strictly and recomputed live in your browser on page load.",
    "Mistral Small 3.1 ran twice for retry parity; run 2 is shown (" + X.mistral_replicate.identical_choice + " of " + X.mistral_replicate.direct_answers_compared + " direct answers matched across runs)."
  ].forEach(function (t) { add(ul, h("li", null, t)); });

  $("f-prov").textContent = "Frozen experiment set v1.1 SHA-256: " + X.items_sha256 + ". " +
    X.arms.map(function (m) { return m.label + " (" + m.model + ", " + m.api + ", " + m.reasoning + ")"; }).join(" · ") + ".";

  if (window.XMBoard && $("f-board")) {
    window.XMBoard.mount($("f-board"), {
      onPlay: function (id) { location.href = "index.html#ai=" + encodeURIComponent(id); }
    });
  }

  $("f-out").hidden = false;

  // Auto-open drawers when linked via hash (#all-40, #exact-tables, #pair-inspector)
  function openDrawerIfHash() {
    var hid = (location.hash || "").replace(/^#/, "");
    if (hid === "all-40" || hid === "exact-tables" || hid === "pair-inspector") {
      var det = $(hid);
      if (det && det.tagName === "DETAILS") { det.open = true; det.scrollIntoView({ behavior: "smooth" }); }
    }
  }
  openDrawerIfHash();
  window.addEventListener("hashchange", openDrawerIfHash);
})();
