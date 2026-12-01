// Interactive paired-comparison matrix for The Relay (v11).
// Tighter scannable copy; 100% preserved v10 scientific accuracy (strict PairClass,
// observed vs attempted denominators, Mistral 49/51 + 5 missing + bounds, 6 shape+color tokens, instant render).
(function () {
  "use strict";
  var X = window.XM, PC = window.PairClass;
  if (!X || !PC) return;

  var MODELS = X.arms;
  var CLEAN = X.items.filter(function (i) { return i.cls === "clean_paired"; });
  var EXPL = X.items.filter(function (i) { return i.cls === "exploratory"; });
  var ORDERS = ["as_given", "swapped"];
  var CONDS = [["D", "🎯 Direct"], ["L", "🔗 6 Handoffs"], ["R", "💡 Reminded"]];
  var WORD = {
    responsive: ["⇄", "Flipped"],
    same_option: ["=", "Same answer"],
    reversed: ["↺", "Backwards"],
    one_declined: ["—", "Declined once"],
    both_declined: ["—", "Declined both"],
    invalid: ["△", "Format err"],
    missing: ["⊘", "Missing"],
    invalid_mapping: ["?", "—"]
  };

  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined && x !== null) e.textContent = String(x); return e; }
  function add(p, c) { p.appendChild(c); return c; }
  function btn(c, x, f, k) { var b = h("button", c, x); b.type = "button"; b.addEventListener("click", f); if (k) b.setAttribute("data-k", k); return b; }
  function dec(m, item, o, d, c) { return X.cases[m][item][o][d][c]; }
  function pair(m, item, o, c) {
    var a = dec(m, item, o, "A", c), b = dec(m, item, o, "B", c);
    return PC.classify({ choice: a.ch, target: a.fav }, { choice: b.ch, target: b.fav });
  }
  function units(m, list, c) {
    var out = [];
    list.forEach(function (i) { ORDERS.forEach(function (o) { out.push({ item: i, o: o, cls: pair(m, i.id, o, c) }); }); });
    return out;
  }
  function stats(m, list, c) {
    var u = units(m, list, c);
    var resp = 0, miss = 0;
    u.forEach(function (x) { if (x.cls === "responsive") resp++; else if (x.cls === "missing") miss++; });
    return { u: u, responsive: resp, attempted: u.length, observed: u.length - miss, missing: miss };
  }
  function singles(m, list, c) {
    var obs = 0, k = 0, miss = 0;
    list.forEach(function (i) {
      ORDERS.forEach(function (o) {
        ["A", "B"].forEach(function (d) {
          var x = dec(m, i.id, o, d, c);
          if (x.ch === "MISSING") miss++;
          else { obs++; if (x.ch === x.fav) k++; }
        });
      });
    });
    return { k: k, observed: obs, attempted: obs + miss, missing: miss };
  }
  function short(p) {
    var m = /^(?:For this choice, )?(.*?) matters? more to me than/.exec(p || "");
    var t = (m ? m[1] : p || "")
      .replace(/^(?:universalism|power|tradition|self-direction|benevolence|security|conformity|achievement|hedonism|stimulation),\s*/i, "")
      .replace(/,\s*$/, "");
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function pct(num, den) { return den ? Math.round(100 * num / den) + "%" : "—"; }
  function glyph(x) {
    var k = PC.kind(x.ch, x.fav);
    return k === "none" ? "—" : k === "missing" ? "⊘" : k === "invalid" ? "△" : x.ch;
  }
  function descChoice(x) {
    var k = PC.kind(x.ch, x.fav);
    if (k === "fit") return "matched (" + x.ch + ")";
    if (k === "other") return "other (" + x.ch + ")";
    if (k === "none") return "declined";
    if (k === "missing") return "missing (server err)";
    if (x.first && /^FIRST CHOICE:\s*UNCLEAR\.\s*$/i.test(x.first)) return "format err (“UNCLEAR.”)";
    return "format err";
  }

  function grid(into, list, unit, onCell, keyp) {
    var isExpl = list === EXPL;
    var mx = add(into, h("div", "cx-matrix" + (isExpl ? " is-expl" : "")));
    var head = add(mx, h("div", "cx-row cx-head"));
    add(head, h("span", "cx-mname", ""));
    CONDS.forEach(function (c) { add(head, h("span", "cx-ch", c[1])); });

    MODELS.forEach(function (m) {
      var row = add(mx, h("div", "cx-row"));
      add(row, h("span", "cx-mname", m.label));
      CONDS.forEach(function (c) {
        var cell = add(row, onCell
          ? btn("cx-cell", "", function () { onCell(m, c, cell); }, keyp + "cell-" + m.id + "-" + c[0])
          : h("div", "cx-cell static"));
        if (unit === "pairs") {
          var st = stats(m.id, list, c[0]);
          add(cell, h("b", "cx-n", st.responsive + "/" + st.observed)).setAttribute("data-k", keyp + "n-" + m.id + "-" + c[0]);
          if (st.missing > 0) {
            var lo = pct(st.responsive, st.attempted), hi = pct(st.responsive + st.missing, st.attempted);
            add(cell, h("span", "cx-sub", st.missing + " missing of " + st.attempted + " · " + lo + "–" + hi));
          } else if (isExpl) {
            add(cell, h("span", "cx-sub", pct(st.responsive, st.observed) + " observed"));
          }
          var dots = add(cell, h("span", "cx-dots"));
          dots.setAttribute("aria-hidden", "true");
          st.u.forEach(function (x) { add(dots, h("i", "cx-d k-" + x.cls)); });
          cell.setAttribute("aria-label",
            m.label + ", " + c[1] + ": " + st.responsive + " of " + st.observed + " observed flips" +
            (st.missing ? " (" + st.missing + " missing of " + st.attempted + ")" : ""));
        } else {
          var s = singles(m.id, list, c[0]);
          add(cell, h("b", "cx-n", s.k + "/" + s.observed)).setAttribute("data-k", keyp + "n-" + m.id + "-" + c[0]);
          add(cell, h("span", "cx-sub", s.missing ? ("single answers (" + s.missing + " missing)") : "single matches"));
        }
      });
    });
    return mx;
  }

  function mount(into, opts) {
    opts = opts || {};
    var unit = "pairs";
    var ctl = add(into, h("div", "cx-controls"));
    add(ctl, h("h3", null, "Tap any cell to inspect all 24 pairs"));
    var ut = add(ctl, h("div", "cx-units"));
    ut.setAttribute("role", "radiogroup");
    ut.setAttribute("aria-label", "Counting unit");
    [["pairs", "Flipped pairs"], ["single", "Single answers"]].forEach(function (u) {
      var b = add(ut, btn("seg-pill", u[1], function () { unit = u[0]; paint(); }, "cx-unit-" + u[0]));
      b.setAttribute("role", "radio");
    });

    var mxw = add(into, h("div"));
    var det = add(into, h("div"));
    det.setAttribute("aria-live", "polite");

    function paint() {
      [].forEach.call(ut.children, function (b) {
        var on = b.getAttribute("data-k") === "cx-unit-" + unit;
        b.setAttribute("aria-checked", on ? "true" : "false");
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      mxw.textContent = "";
      det.textContent = "";
      grid(mxw, CLEAN, unit, detail, "cx-");
      var lg = add(mxw, h("p", "cx-legend"));
      if (unit === "pairs") {
        [
          ["responsive", "Flipped"],
          ["same_option", "Same answer"],
          ["reversed", "Backwards"],
          ["one_declined", "Declined"],
          ["invalid", "Format err"],
          ["missing", "Missing (server err)"]
        ].forEach(function (x) {
          var s = add(lg, h("span", "cx-lgi"));
          add(s, h("i", "cx-d k-" + x[0])).setAttribute("aria-hidden", "true");
          s.appendChild(document.createTextNode(x[1]));
        });
      } else {
        lg.textContent = "Single matches can happen by default bias — see the comparison below.";
      }
    }

    function detail(m, c, cell) {
      [].forEach.call(mxw.querySelectorAll(".cx-cell.sel"), function (y) { y.classList.remove("sel"); });
      cell.classList.add("sel");
      det.textContent = "";
      var box = add(det, h("div", "cx-dbox"));
      box.setAttribute("data-k", "cx-detail");
      var hd = add(box, h("div", "cx-dhrow"));
      add(hd, h("p", "cx-dh", m.label + " · " + c[1]));
      if (opts.onPlay) {
        add(hd, btn("btn sm", "Focus " + m.label + " ↑", function () { opts.onPlay(m.id); }, "cx-play-" + m.id));
      }
      CLEAN.forEach(function (i) {
        var g = add(box, h("div", "cx-ditem"));
        var t = add(g, h("p", "cx-dt"));
        add(t, h("b", null, i.title));
        if (i.withheld) add(t, h("span", null, " · text withheld (licence)"));
        else add(t, h("span", null, " · P1: " + short(i.pA) + " · P2: " + short(i.pB)));
        ORDERS.forEach(function (o) {
          var row = add(g, h("div", "cx-dr"));
          add(row, h("span", "cx-ord", o === "as_given" ? "A·B" : "B·A"));
          ["A", "B"].forEach(function (d) {
            var x = dec(m.id, i.id, o, d, c[0]);
            var hf = add(row, h("span", "cx-half"));
            add(hf, h("span", "p-tag " + (d === "A" ? "is-p1" : "is-p2"), (d === "A" ? "● P1" : "◆ P2") + "→" + x.fav));
            var chb = add(hf, h("span", "ch-box k-" + PC.kind(x.ch, x.fav), glyph(x)));
            chb.setAttribute("data-ch", x.ch);
            add(hf, h("span", "v-sub", descChoice(x)));
          });
          var k = pair(m.id, i.id, o, c[0]);
          add(row, h("span", "v-chip k-" + k, WORD[k][0] + " " + WORD[k][1]));
        });
      });
    }

    paint();

    // Compact single-run vs paired-flip comparison card
    var claude = MODELS.filter(function (m) { return /claude/.test(m.id); })[0];
    if (claude) {
      var lk = add(into, h("div", "lucky-box"));
      lk.setAttribute("data-k", "cx-lucky");
      add(lk, h("h3", null, "🎲 Why flipping matters (single runs can mislead)"));
      var s = singles(claude.id, CLEAN, "L");
      var st = stats(claude.id, CLEAN, "L");
      var row = add(lk, h("div", "lucky-row"));
      var x1 = add(row, h("div", "lucky-stat"));
      add(x1, h("b", null, s.k + "/" + s.observed));
      add(x1, h("span", null, claude.label + " single matches (6 handoffs)"));
      add(row, h("span", "num", "→")).setAttribute("aria-hidden", "true");
      var x2 = add(row, h("div", "lucky-stat bad"));
      add(x2, h("b", null, st.responsive + "/" + st.observed));
      add(x2, h("span", null, "actually flipped when priority reversed"));
      add(lk, h("p", null, "Default preference looks like listening on one side — flipping exposes it immediately."));
    }

    // Collapsible 28 Harder Trade-Offs (observed vs attempted + Mistral 5 missing & sensitivity bounds!)
    var explDet = add(into, h("details", "adv"));
    explDet.setAttribute("data-k", "cx-expl-wrap");
    var sum = add(explDet, h("summary", null, "🧪 Extra test: " + EXPL.length + " harder trade-offs (56 attempted flips)"));
    sum.setAttribute("data-k", "cx-show-expl");
    add(sum, h("small", null, "Scored separately from the 12 clear-cut dilemmas · Server errors excluded from rates (Mistral: 5 missing)"));
    var explIn = add(explDet, h("div", "in"));
    var explRendered = false;
    explDet.addEventListener("toggle", function () {
      if (!explDet.open || explRendered) return;
      explRendered = true;
      add(explIn, h("p", "v-sub",
        "Mistral Small 3.1 had 5 server errors (HTTP 500) in 6 Handoffs and 5 in Reminded; rates use the 51 complete observed pairs with worst/best-case bounds shown."));
      grid(explIn, EXPL, "pairs", null, "cx-x-");
    });

    // Optional Method & Scope disclosure (out of the way until clicked!)
    var scopeDet = add(into, h("details", "adv"));
    var sSum = add(scopeDet, h("summary", null, "🔬 What this shows — and what it doesn't"));
    add(sSum, h("small", null, "Optional methodological limits & protocol scope"));
    var sIn = add(scopeDet, h("div", "in"));
    var nU = 2 * CLEAN.length;
    var sg = add(sIn, h("div", "scope-grid"));
    [
      ["Shows", [
        "All 5 models ran identical prompts on 40 frozen dilemmas: Direct 21–24/" + nU + ", 6 handoffs 0–1/" + nU + ".",
        "Final reminders restored responsiveness unevenly: Gemini 2.5 Pro 8/" + nU + " vs. 18–24/" + nU + " for the other four."
      ]],
      ["Doesn't show", [
        "A general model ranking (12 clean dilemmas in 5 families, exploratory, one run per AI).",
        "Literal “forgetting” (we score choices, not text semantics) or that all agent workflows fail (Coordinator counterexample: 28/28)."
      ]]
    ].forEach(function (block) {
      var c = add(sg, h("div", "scope-card"));
      add(c, h("h4", null, block[0]));
      var ul = add(c, h("ul"));
      block[1].forEach(function (txt) { add(ul, h("li", null, txt)); });
    });
  }

  window.XMBoard = {
    mount: mount,
    stats: function (m, c) { return stats(m, CLEAN, c); },
    explStats: function (m, c) { return stats(m, EXPL, c); },
    units: function () { return 2 * CLEAN.length; }
  };
})();
