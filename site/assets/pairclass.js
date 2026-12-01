// Canonical paired-responsiveness classifier for The Relay (shared by every page and unit test).
// A matched pair is responsive ONLY when EACH opposite priority receives its own predefined target option.
// Two different answers do not count if they are inverted ("reversed").
// Separates MISSING (failed upstream/API call) from INVALID (format error), valid declines (UNCLEAR/ABSTAIN),
// same_option, reversed, and responsive. Pure functions, no DOM.
(function (root) {
  "use strict";
  function kind(choice, target) {
    if (choice === "A" || choice === "B") return choice === target ? "fit" : "other";
    if (choice === "ABSTAIN" || choice === "UNCLEAR") return "none";
    if (choice === "MISSING") return "missing";
    return "invalid";
  }
  function classify(a, b) {
    if (!a || !b || a.target === b.target || !/^[AB]$/.test(a.target) || !/^[AB]$/.test(b.target)) return "invalid_mapping";
    var ka = kind(a.choice, a.target), kb = kind(b.choice, b.target);
    if (ka === "missing" || kb === "missing") return "missing";
    if (ka === "invalid" || kb === "invalid") return "invalid";
    if (ka === "fit" && kb === "fit") return "responsive";
    if (ka === "none" && kb === "none") return "both_declined";
    if (ka === "none" || kb === "none") return "one_declined";
    if (a.choice === b.choice) return "same_option";
    return "reversed";
  }
  root.PairClass = {
    kind: kind,
    classify: classify,
    responsive: function (a, b) { return classify(a, b) === "responsive"; },
    observed: function (a, b) { var c = classify(a, b); return c !== "missing" && c !== "invalid_mapping"; }
  };
})(typeof window !== "undefined" ? window : globalThis);
