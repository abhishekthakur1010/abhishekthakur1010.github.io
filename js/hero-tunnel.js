/* ===== EXPERIMENT: perspective tunnel hero =====
   Scroll progress (0..1) through .heroTunnel drives everything, so the
   sequence is fully reversible. Progress is eased toward the scroll position
   each frame (like the reference's spring) for a weighted, cinematic feel.
   No dependencies: CSS 3D transforms + rAF. */
(function () {
  var root = document.getElementById("heroTunnel");
  if (!root) return;

  var RM = window.matchMedia("(prefers-reduced-motion: reduce)");
  var MOBILE = window.matchMedia("(max-width: 767px)");
  var FINE = window.matchMedia("(pointer: fine)");
  var GA = (137.5 * Math.PI) / 180; // golden angle

  var cards = [].slice.call(root.querySelectorAll(".htCard"));
  var room = [].slice.call(root.querySelectorAll(".htLights, .htGrid, .htGlow, .htRing"));
  var intro = root.querySelector(".htIntro");
  var hint = root.querySelector(".htHint");
  var nameEl = root.querySelector(".htName");

  // split the name into letters (visual only; .htSr carries the text)
  var chars = [];
  [].forEach.call(nameEl.querySelectorAll(".htWord"), function (w) {
    var text = w.textContent.trim();
    w.textContent = "";
    for (var k = 0; k < text.length; k++) {
      var s = document.createElement("span");
      s.className = "htChar";
      s.textContent = text[k];
      w.appendChild(s);
      chars.push(s);
    }
  });

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  // timeline (fractions of the scroll track)
  var CARD_END = 0.74, CARD_SPAN = 0.3;
  var NAME_START = 0.56, NAME_STEP = 0.009, NAME_SPAN = 0.2;
  var LIGHTS_ON = [0.92, 1];

  // tunnel placement: golden-angle spokes with varied radii (as in the reference)
  var slots = cards.map(function (_, i) {
    var a = i * GA;
    return {
      cos: Math.cos(a),
      sin: Math.sin(a),
      rx: 0.28 + (i % 3) * 0.08,
      ry: 0.26 + (i % 2) * 0.09,
      rz: (i % 2 === 0 ? 1 : -1) * (3 + (i % 5) * 2),
      start: (i / Math.max(cards.length - 1, 1)) * (CARD_END - CARD_SPAN)
    };
  });

  // per-letter start pose, deterministic so it is identical on every visit
  var seeds = chars.map(function (_, j) {
    return {
      a: j * GA + 0.9,
      z: -900 - ((j * 389) % 1100),
      ry: (j % 2 ? 1 : -1) * (10 + ((j * 7) % 10)),
      rx: (j % 3 - 1) * 10
    };
  });

  var live = false, inView = true, raf = null;
  var target = 0, cur = 0, ptx = 0, pty = 0, px = 0, py = 0;
  var vw = 1440, vh = 900, mobile = false;

  function measure() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    mobile = MOBILE.matches;
    var head = document.querySelector(".topSection > header");
    root.style.setProperty("--ht-head", (head ? head.offsetHeight : 0) + "px");
  }

  function readScroll() {
    var rect = root.getBoundingClientRect();
    var track = rect.height - vh;
    target = track > 0 ? clamp(-rect.top / track, 0, 1) : 0;
  }

  function render(p) {
    var farZ = mobile ? -1200 : -1700, nearZ = mobile ? 350 : 500;
    var pan = mobile ? 0 : 40;

    // the room (dark background, grid, rings) dims away at the very end
    var lights = 1 - smooth(LIGHTS_ON[0], LIGHTS_ON[1], p);
    for (var r = 0; r < room.length; r++) room[r].style.opacity = lights.toFixed(3);
    var ink = Math.round(lerp(18, 255, lights));
    root.style.setProperty("--ht-name", "rgb(" + ink + "," + ink + "," + ink + ")");

    if (intro) {
      intro.style.opacity = (1 - smooth(0.03, 0.12, p)).toFixed(3);
      intro.style.transform = "translate(-50%,-50%) scale(" + lerp(0.94, 1.18, smooth(0, 0.12, p)).toFixed(3) + ")";
    }
    if (hint) hint.style.opacity = (1 - smooth(0.01, 0.06, p)).toFixed(3);

    // product cards: emerge deep in the tunnel, fly past the camera
    for (var i = 0; i < cards.length; i++) {
      var el = cards[i], s = slots[i];
      var t = (p - s.start) / CARD_SPAN;
      if (t <= 0 || t >= 1) {
        if (el.style.visibility !== "hidden") { el.style.visibility = "hidden"; el.style.opacity = 0; }
        continue;
      }
      var z = lerp(farZ, nearZ, t);
      var x = s.cos * vw * s.rx - px * pan;
      var y = s.sin * vh * s.ry - py * pan;
      var o = smooth(0, 0.18, t) * (1 - smooth(0.82, 0.98, t));
      el.style.visibility = "visible";
      el.style.opacity = o.toFixed(3);
      el.style.zIndex = Math.round(z + 2000);
      el.style.transform =
        "translate(-50%,-50%) translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px," + z.toFixed(1) + "px)" +
        " rotateZ(" + s.rz + "deg) rotateY(" + (-s.cos * 9).toFixed(2) + "deg)";
    }

    // name: letters converge from scattered depths into their resting place
    var spread = Math.min(vw, vh) * 0.3;
    for (var j = 0; j < chars.length; j++) {
      var sd = seeds[j];
      var raw = clamp((p - (NAME_START + j * NAME_STEP)) / NAME_SPAN, 0, 1);
      var c = chars[j].style;
      if (raw >= 1) {
        if (c.transform !== "none") { c.opacity = 1; c.transform = "none"; c.filter = "none"; }
        continue;
      }
      var k = 1 - easeOut(raw);
      c.opacity = smooth(0, 0.35, raw).toFixed(3);
      c.filter = raw > 0 ? "blur(" + (k * 4).toFixed(2) + "px)" : "none";
      c.transform =
        "translate3d(" + (Math.cos(sd.a) * spread * 2 * k).toFixed(1) + "px," +
        (Math.sin(sd.a) * spread * 1.3 * k).toFixed(1) + "px," + (sd.z * k).toFixed(1) + "px)" +
        " rotateX(" + (sd.rx * k).toFixed(2) + "deg) rotateY(" + (sd.ry * k).toFixed(2) + "deg)";
    }
  }

  function frame() {
    raf = null;
    cur += (target - cur) * 0.14;
    px += (ptx - px) * 0.08;
    py += (pty - py) * 0.08;
    var settled = Math.abs(target - cur) < 0.0004 && Math.abs(ptx - px) < 0.002 && Math.abs(pty - py) < 0.002;
    if (settled) { cur = target; px = ptx; py = pty; }
    render(cur);
    if (!settled) request();
  }
  function request() { if (live && inView && raf == null) raf = requestAnimationFrame(frame); }
  function onScroll() { readScroll(); request(); }
  function onResize() { measure(); readScroll(); request(); }
  function onPointer(e) {
    ptx = (e.clientX / vw - 0.5) * 2;
    pty = (e.clientY / vh - 0.5) * 2;
    request();
  }

  function clearInline() {
    cards.concat(room, chars, [intro, hint]).forEach(function (el) {
      if (!el) return;
      el.style.transform = el.style.opacity = el.style.filter = el.style.visibility = el.style.zIndex = "";
    });
    root.style.removeProperty("--ht-name");
  }

  function enable() {
    if (live) return;
    live = true;
    root.classList.add("htLive");
    measure();
    readScroll();
    cur = target; // no catch-up animation on load or reload mid-page
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    if (FINE.matches) window.addEventListener("pointermove", onPointer, { passive: true });
    render(cur);
  }
  function disable() {
    if (!live) return;
    live = false;
    root.classList.remove("htLive");
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("pointermove", onPointer);
    if (raf != null) { cancelAnimationFrame(raf); raf = null; }
    clearInline();
  }
  function apply() { RM.matches ? disable() : enable(); }

  // skip work entirely while the hero is off screen
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      if (inView) { readScroll(); request(); }
    }).observe(root);
  }

  (RM.addEventListener ? RM.addEventListener("change", apply) : RM.addListener(apply));
  (MOBILE.addEventListener ? MOBILE.addEventListener("change", onResize) : MOBILE.addListener(onResize));
  apply();
})();
