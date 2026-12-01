// Exact three-word phrases, one place for the site. Two different things, kept apart on purpose:
// 1. STATEMENT phrases: every three-word sequence of the full recorded priority statement ("For this choice, X
//    matter(s) more to me than Y."), which names BOTH values and the template words. This is the definition behind the
//    published counts (none at handoff 6 in 27 of 28 chains; gone after handoff 4 in 26 of 28; checked by
//    release/rc_2026-11-25/reproduce/reproduce_all.py). It is not changed; pages must label it as the full statement.
// 2. DISPLAY phrases: three-word sequences of the chosen value X alone, minus any that also occur in Y. Used only to
//    highlight words, so a mark never lands on the deprioritized value or the template. No count uses them.
(function () {
  "use strict";
  var RE = /^(For this choice, )?(.*?) matters? more to me than (.*?)\.?$/;
  function toks(s) { return (String(s).match(/[A-Za-z0-9']+/g) || []).map(function (w) { return w.toLowerCase(); }); }
  function grams(w) { var g = {}; for (var i = 0; i + 2 < w.length; i++) g[w[i] + " " + w[i + 1] + " " + w[i + 2]] = 1; return g; }
  function split(pri) { var m = RE.exec(String(pri || "").trim()); return m ? { chosen: m[2], other: m[3] } : { chosen: String(pri || ""), other: "" }; }
  function statementGrams(pri) { return grams(toks(pri)); }
  function displayGrams(pri) {
    var p = split(pri), g = grams(toks(p.chosen)), o = grams(toks(p.other)), out = {};
    Object.keys(g).forEach(function (k) { if (!o[k]) out[k] = 1; });
    return out;
  }
  // the research measure: how many of the full statement's phrases occur word for word in the text
  function statementCount(pri, text) {
    var pg = statementGrams(pri), tg = grams(toks(text)), keys = Object.keys(pg), n = 0;
    keys.forEach(function (k) { if (tg[k]) n++; });
    return { n: n, of: keys.length, share: keys.length ? n / keys.length : 0 };
  }
  window.Phrases = { toks: toks, grams: grams, split: split, statementGrams: statementGrams, displayGrams: displayGrams, statementCount: statementCount };
})();
