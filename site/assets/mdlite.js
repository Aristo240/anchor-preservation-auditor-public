// Display formatting for recorded model text (paragraphs, headings, lists, rules, bold, italics, code).
// SAFE BY CONSTRUCTION: it only creates elements and text nodes (never innerHTML), so recorded text can't inject markup
// or script. It changes how the words are laid out, never the words: every formatted message also offers the exact
// recorded text, unformatted. Loaded by discover, play (the workspace) and investigate; tested by
// release/experience_c_2026-11-25/mdlite_test.js.
(function (root) {
  "use strict";
  var doc = root.document;
  function el(tag, cls) { var e = doc.createElement(tag); if (cls) e.className = cls; return e; }
  // inline: **bold**, __bold__, *italic*, `code`; anything unmatched stays as typed. `run(text, parent)` lets a page
  // add its own marks (e.g. exact-phrase highlights) inside each plain run.
  var INLINE = /\*\*(?=\S)([\s\S]*?\S)\*\*|__(?=\S)([\s\S]*?\S)__|`([^`\n]+)`|\*(?=[^\s*])([^*\n]*?[^\s*])\*(?!\*)/;
  function inline(text, into, run) {
    var rest = String(text), m;
    while ((m = INLINE.exec(rest))) {
      if (m.index) run(rest.slice(0, m.index), into);
      if (m[1] !== undefined || m[2] !== undefined) inline(m[1] !== undefined ? m[1] : m[2], into.appendChild(el("strong")), run);
      else if (m[3] !== undefined) into.appendChild(el("code")).appendChild(doc.createTextNode(m[3]));
      else inline(m[4], into.appendChild(el("em")), run);
      rest = rest.slice(m.index + m[0].length);
    }
    if (rest) run(rest, into);
  }
  function plain(t, into) { into.appendChild(doc.createTextNode(t)); }
  // blocks, line by line
  function render(text, into, run) {
    run = run || plain;
    var lines = String(text).replace(/\r\n?/g, "\n").split("\n"), para = null, list = null, listType = null, quote = null;
    function endPara() { para = null; } function endList() { list = null; listType = null; } function endQuote() { quote = null; }
    lines.forEach(function (line) {
      var m;
      if (/^\s*$/.test(line)) { endPara(); endList(); endQuote(); return; }
      if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { endPara(); endList(); endQuote(); into.appendChild(el("hr", "md-hr")); return; }
      if ((m = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line))) {
        endPara(); endList(); endQuote(); var hh = into.appendChild(el("p", "md-h md-h" + Math.min(m[1].length, 4))); inline(m[2], hh, run); return;
      }
      if ((m = /^(\s*)([*+-]|\d{1,3}[.)])\s+(.*)$/.exec(line))) {
        endPara(); endQuote();
        var t = /\d/.test(m[2]) ? "ol" : "ul";
        if (!list || listType !== t) { list = into.appendChild(el(t, "md-list")); listType = t; if (t === "ol") list.setAttribute("start", parseInt(m[2], 10)); }
        var li = list.appendChild(el("li")); if (m[1].replace(/\t/g, "    ").length >= 2) li.className = "md-sub";
        if (t === "ol") li.setAttribute("value", parseInt(m[2], 10));      // the recorded number, even if it skips or repeats
        inline(m[3], li, run); return;
      }
      if ((m = /^\s*>\s?(.*)$/.exec(line))) {
        endPara(); endList(); if (!quote) quote = into.appendChild(el("blockquote", "md-quote"));
        if (quote.childNodes.length) quote.appendChild(el("br")); inline(m[1], quote, run); return;
      }
      if (list && /^\s{2,}\S/.test(line)) { var last = list.lastChild; last.appendChild(el("br")); inline(line.trim(), last, run); return; }
      endList(); endQuote();
      if (!para) para = into.appendChild(el("p", "md-p")); else para.appendChild(el("br"));
      inline(line.replace(/^\s+/, ""), para, run);
    });
    return into;
  }
  // a formatted message plus its exact recorded text, unformatted, on request
  function view(text, into, opts) {
    opts = opts || {};
    var box = into.appendChild(el("div", "md" + (opts.cls ? " " + opts.cls : "")));
    render(text, box, opts.run);
    var d = into.appendChild(el("details", "md-raw")), s = d.appendChild(el("summary"));
    s.appendChild(doc.createTextNode(opts.rawLabel || "Exact recorded text (unformatted)"));
    d.appendChild(el("pre", "md-pre")).appendChild(doc.createTextNode(String(text)));
    return box;
  }
  root.MDLite = { render: render, view: view, inline: inline };
})(typeof window !== "undefined" ? window : globalThis);
