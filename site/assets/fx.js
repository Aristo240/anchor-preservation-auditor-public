// The Relay (v11): Luminous gold mouse trail & gentle click bloom + button ripple.
// ON by default on desktop fine pointers; automatically disabled under prefers-reduced-motion: reduce;
// toggleable via footer button (#fx-toggle). Decorative only — drawn strictly behind content (never over text or data).
// Stores nothing (no cookies, no localStorage, no network calls).
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  var fine = window.matchMedia && window.matchMedia("(pointer: fine)");
  var pref = "on";

  function motionOK() { return !(reduce && reduce.matches); }
  function trailOK() { return motionOK() && pref === "on"; }

  function hdrPad() {
    var bar = document.querySelector(".rl-bar");
    var sticky = bar && /sticky|fixed/.test(getComputedStyle(bar).position);
    root.style.scrollPaddingTop = sticky ? (bar.offsetHeight + 14) + "px" : "";
  }
  hdrPad();
  window.addEventListener("resize", hdrPad);

  var btn = document.getElementById("fx-toggle");
  if (btn && (!fine || fine.matches)) btn.hidden = false;

  var cv = document.getElementById("fx-trail");
  var ctx = cv && cv.getContext ? cv.getContext("2d") : null;
  var parts = [], raf = 0, dpr = 1, last = null, made = 0;

  var CA = "255,193,79";   // warm luminous gold
  var CB = "251,146,60";   // amber ember
  var CC = "56,189,248";   // electric cyan click spark

  function size() {
    if (!cv) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = innerWidth * dpr;
    cv.height = innerHeight * dpr;
  }
  function clear() {
    parts = [];
    if (ctx && cv) ctx.clearRect(0, 0, cv.width, cv.height);
  }

  function apply() {
    var reduced = !!(reduce && reduce.matches);
    root.setAttribute("data-motion", reduced ? "off" : "on");
    if (btn) {
      btn.textContent = reduced
        ? "Gold trail: off (reduced motion)"
        : (pref === "on" ? "✨ Gold trail: on" : "Gold trail: off");
      btn.setAttribute("aria-pressed", trailOK() ? "true" : "false");
      btn.disabled = reduced;
    }
    if (!trailOK()) clear();
  }

  if (btn) {
    btn.addEventListener("click", function () {
      if (reduce && reduce.matches) return;
      pref = pref === "off" ? "on" : "off";
      apply();
    });
  }
  if (reduce && reduce.addEventListener) reduce.addEventListener("change", apply);

  function tick(t) {
    raf = 0;
    if (!ctx || !trailOK()) return clear();
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.globalCompositeOperation = "lighter";
    parts = parts.filter(function (p) { return t - p.t0 < p.life; });
    parts.forEach(function (p) {
      var k = (t - p.t0) / p.life;
      var a = (1 - k) * (1 - k) * 0.44;
      var r = p.r * (1 - k * 0.55) * dpr;
      var x = (p.x + p.vx * k * 15) * dpr;
      var y = (p.y + p.vy * k * 15) * dpr;
      var g = ctx.createRadialGradient(x, y, 0, x, y, r * 4.4);
      g.addColorStop(0, "rgba(" + p.c + "," + a + ")");
      g.addColorStop(0.55, "rgba(" + p.c + "," + (a * 0.35) + ")");
      g.addColorStop(1, "rgba(" + p.c + ",0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 4.4, 0, Math.PI * 2);
      ctx.fill();
    });
    if (parts.length) raf = requestAnimationFrame(tick);
  }

  function onMove(e) {
    if (!trailOK() || e.pointerType !== "mouse" || document.hidden) return;
    var now = performance.now();
    if (last && now - last.t < 15) return;
    var dx = last ? e.clientX - last.x : 0;
    var dy = last ? e.clientY - last.y : 0;
    last = { x: e.clientX, y: e.clientY, t: now };
    if (Math.abs(dx) + Math.abs(dy) < 2.5) return;
    parts.push({
      x: e.clientX, y: e.clientY,
      vx: -dx * 0.055, vy: -dy * 0.055,
      r: 1.8 + Math.random() * 1.8,
      life: 540 + Math.random() * 260,
      t0: now,
      c: (made++ % 3 === 2) ? CB : CA
    });
    if (parts.length > 52) parts.splice(0, parts.length - 52);
    if (!raf) raf = requestAnimationFrame(tick);
  }

  function onDown(e) {
    if (!trailOK() || e.pointerType !== "mouse" || document.hidden) return;
    var now = performance.now();
    for (var i = 0; i < 8; i++) {
      var ang = (i / 8) * Math.PI * 2;
      parts.push({
        x: e.clientX, y: e.clientY,
        vx: Math.cos(ang) * 1.75, vy: Math.sin(ang) * 1.75,
        r: 2.2 + Math.random() * 1.5,
        life: 620 + Math.random() * 220,
        t0: now,
        c: i % 3 === 0 ? CC : CA
      });
    }
    if (parts.length > 68) parts.splice(0, parts.length - 68);
    if (!raf) raf = requestAnimationFrame(tick);
  }

  if (cv && ctx && (!fine || fine.matches)) {
    size();
    window.addEventListener("resize", size);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("visibilitychange", function () { if (document.hidden) clear(); });
  } else if (cv) {
    cv.remove();
  }

  // Tactile soft ripple microinteraction on buttons
  document.addEventListener("click", function (e) {
    if (!motionOK()) return;
    var b = e.target.closest && e.target.closest(".btn, .pri-btn, .bet-chip");
    if (!b || b.disabled) return;
    if (getComputedStyle(b).overflow === "visible") return;
    var r = b.getBoundingClientRect();
    var s = document.createElement("span");
    s.className = "rl-ripple";
    var x = e.detail === 0 ? r.width / 2 : e.clientX - r.left;
    var y = e.detail === 0 ? r.height / 2 : e.clientY - r.top;
    s.style.left = x + "px";
    s.style.top = y + "px";
    b.appendChild(s);
    setTimeout(function () { s.remove(); }, 600);
  });

  window.__fx = { count: function () { return parts.length; }, motion: motionOK, trail: trailOK };
  apply();
})();
