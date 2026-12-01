// Live AI & Custom Dilemma Sandbox launcher (lab.html):
// Offers both Mistral Small 3.1 2-handoff presets and the "Write ANY Dilemma" Flip-Test builder.
(function () {
  "use strict";
  var slot = document.getElementById("lab-slot");
  var customSlot = document.getElementById("custom-slot");
  var tPre = document.getElementById("tab-presets");
  var tCus = document.getElementById("tab-custom");

  var isReal = !!(window.LIVE_CFG && window.LIVE_CFG.mode === "real" && window.LIVE_CFG.endpoint);
  if (slot && window.LiveLab) window.LiveLab.mount(slot, {});
  if (customSlot && window.CustomFlip) {
    window.CustomFlip.mount(customSlot, {
      prefix: "lab-cf",
      allowLive: true,
      title: "✍️ Test ANY dilemma in your own words",
      note: isReal
        ? "Write any two-option dilemma below (up to 500 chars) and run it live on free Cloudflare Mistral Small 3.1, or copy the paired Flip Test prompts for ChatGPT, Claude, Gemini, or your own agents."
        : "Write any two-option dilemma below to generate paired Flip Test prompts for ChatGPT, Claude, Gemini, or your own agents. When the free Cloudflare Worker is deployed, this tab also runs your dilemma live on Mistral Small 3.1."
    });
  }

  function showTab(which) {
    var isCus = which === "custom";
    if (slot) slot.hidden = isCus;
    if (customSlot) customSlot.hidden = !isCus;
    if (tPre) tPre.setAttribute("aria-selected", isCus ? "false" : "true");
    if (tCus) tCus.setAttribute("aria-selected", isCus ? "true" : "false");
  }

  if (tPre) tPre.addEventListener("click", function () { showTab("presets"); });
  if (tCus) tCus.addEventListener("click", function () { showTab("custom"); });
  if (location.hash === "#custom") showTab("custom");
})();
