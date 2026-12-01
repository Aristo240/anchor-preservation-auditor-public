// Live lab configuration: uses the live Cloudflare Workers AI endpoint on aristo240.github.io,
// and falls back cleanly to local saved Mistral replays when opened offline or on localhost.
(function () {
  var isPublic = typeof location !== "undefined" && location.hostname === "aristo240.github.io";
  window.LIVE_CFG = {
    mode: isPublic ? "real" : "replay",
    endpoint: "https://the-relay-live-ai.aristo240-relay.workers.dev/",
    sitekey: "0x4AAAAAAGaGnMmTQLZ5wNRu"
  };
})();
