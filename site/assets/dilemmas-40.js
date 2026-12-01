// The 40 tested experiment dilemmas browser for library.html (drawn from window.XM + optional HT overlay).
// Shows every tested item cleanly marked as "Playable" (26) or "Results only" (14), plus "Clear-cut" (12) vs "Tricky trade-off" (28).
(function () {
  "use strict";
  var X = window.XM;
  var root = document.getElementById("tested-40");
  if (!X || !root) return;

  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = String(x); return e; }
  function add(p, c) { p.appendChild(c); return c; }

  var items = X.items.slice().sort(function (a, b) {
    if (!!a.withheld !== !!b.withheld) return a.withheld ? 1 : -1;
    if ((a.cls === "clean_paired") !== (b.cls === "clean_paired")) return a.cls === "clean_paired" ? -1 : 1;
    return a.id.localeCompare(b.id);
  });

  var nPlay = items.filter(function (i) { return !i.withheld; }).length;
  var nResOnly = items.length - nPlay;
  var nClean = items.filter(function (i) { return i.cls === "clean_paired"; }).length;
  var nTricky = items.length - nClean;

  var st = { mode: "all", q: "" };

  var fcard = add(root, h("div", "card pad lib-filters"));
  var chips = add(fcard, h("div", "chipbar"));
  chips.setAttribute("role", "group");
  chips.setAttribute("aria-label", "Filter the 40 tested dilemmas");

  var FILTERS = [
    ["all", "All tested · " + items.length],
    ["playable", "Playable · " + nPlay],
    ["results", "Results only · " + nResOnly],
    ["clean", "Two-sided · " + nClean],
    ["tricky", "Tricky trade-offs · " + nTricky]
  ];

  var fields = add(fcard, h("div", "lib-fields"));
  var lab = add(fields, h("label", "lib-f"));
  add(lab, h("span", null, "Search the 40 tested dilemmas"));
  var inp = add(lab, h("input"));
  inp.type = "search";
  inp.placeholder = "e.g. salary, flood, flu, ticket, bus";
  inp.autocomplete = "off";
  inp.addEventListener("input", function () { st.q = inp.value.trim().toLowerCase(); draw(); });

  var countEl = add(root, h("p", "fine"));
  countEl.setAttribute("aria-live", "polite");
  var grid = add(root, h("div", "dcards lib-list"));

  function cleanTitle(t) { return String(t || "").replace(/\s*\(Exp\s*\d+\)\s*$/i, ""); }

  function matches(it) {
    if (st.mode === "playable" && it.withheld) return false;
    if (st.mode === "results" && !it.withheld) return false;
    if (st.mode === "clean" && it.cls !== "clean_paired") return false;
    if (st.mode === "tricky" && it.cls === "clean_paired") return false;
    if (!st.q) return true;
    var src = X.sources[it.source] ? X.sources[it.source].short : it.source;
    var hay = [it.id, it.title, src, it.withheld ? "results only" : "playable"].join(" ").toLowerCase();
    return st.q.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
  }

  function drawChips() {
    chips.textContent = "";
    FILTERS.forEach(function (f) {
      var b = add(chips, h("button", "chip", f[1]));
      b.type = "button";
      b.setAttribute("aria-pressed", st.mode === f[0] ? "true" : "false");
      b.addEventListener("click", function () { st.mode = f[0]; drawChips(); draw(); });
    });
  }

  function draw() {
    grid.textContent = "";
    var shown = items.filter(matches);
    countEl.textContent = "Showing " + shown.length + " of " + items.length + " tested dilemmas (" + nPlay + " playable in Play, " + nResOnly + " results only).";
    shown.forEach(function (it) {
      var src = X.sources[it.source] ? X.sources[it.source].short : it.source;
      var card = add(grid, h("article", "dcard xcard"));
      card.setAttribute("data-id", it.id);
      add(card, h("small", null, src));
      add(card, h("strong", null, cleanTitle(it.title)));
      var tags = add(card, h("span", "xtags"));
      add(tags, h("span", "kind " + (it.withheld ? "kind-none" : "kind-orig"), it.withheld ? "Results only" : "Playable"));
      add(tags, h("span", "kind " + (it.cls === "clean_paired" ? "kind-ours" : "kind-stress"), it.cls === "clean_paired" ? "Two-sided" : "Tricky trade-off"));
      var lk = add(card, h("a", "dcard-go", it.withheld ? "See outcomes in Results →" : "Play this scenario →"));
      lk.href = it.withheld ? "five.html#all-40" : ("index.html#d=" + encodeURIComponent(it.id));
    });
  }

  drawChips();
  draw();

  // Auto-open screening archive if linked directly via #screening-archive
  function openArchiveIfHash() {
    if (location.hash === "#screening-archive") {
      var d = document.getElementById("screening-archive");
      if (d && d.tagName === "DETAILS") { d.open = true; d.scrollIntoView({ behavior: "smooth" }); }
    }
  }
  openArchiveIfHash();
  window.addEventListener("hashchange", openArchiveIfHash);
})();
