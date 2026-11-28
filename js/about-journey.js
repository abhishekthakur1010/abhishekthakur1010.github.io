/* About — journey timeline: rail tabs, prev/next, arrow keys, swipe,
   and per-chapter photo switching. No dependencies. */
(function () {
  "use strict";
  var root = document.querySelector("[data-journey]");
  if (!root) return;
  var section = root.closest(".journey");
  var stops = Array.prototype.slice.call(root.querySelectorAll(".jr-stop"));
  var slides = Array.prototype.slice.call(root.querySelectorAll(".jr-slide"));
  var rail = root.querySelector(".jr-rail");
  var nEl = section.querySelector(".jr-n");
  var prev = section.querySelector(".jr-prev");
  var next = section.querySelector(".jr-next");
  var current = 0;

  function go(i, focus) {
    if (i < 0 || i >= slides.length || i === current) return;
    current = i;
    stops.forEach(function (s, k) {
      var on = k === i;
      s.classList.toggle("is-active", on);
      s.setAttribute("aria-selected", on ? "true" : "false");
      s.tabIndex = on ? 0 : -1;
    });
    slides.forEach(function (s, k) {
      var on = k === i;
      s.classList.toggle("is-active", on);
      if (on) s.removeAttribute("aria-hidden");
      else s.setAttribute("aria-hidden", "true");
    });
    nEl.textContent = i + 1;
    prev.disabled = i === 0;
    next.disabled = i === slides.length - 1;
    var stop = stops[i];
    if (focus) stop.focus({ preventScroll: true });
    // keep the active stop visible in the horizontal (mobile) rail
    if (rail.scrollWidth > rail.clientWidth) {
      var li = stop.parentNode;
      rail.scrollTo({ left: li.offsetLeft - 16, behavior: "smooth" });
    }
  }

  stops.forEach(function (s, k) {
    s.addEventListener("click", function () { go(k); });
    s.addEventListener("keydown", function (e) {
      var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (e.key === "Home") { e.preventDefault(); go(0, true); }
      else if (e.key === "End") { e.preventDefault(); go(stops.length - 1, true); }
      else if (d) { e.preventDefault(); go(current + d, true); }
    });
  });
  prev.addEventListener("click", function () { go(current - 1); });
  next.addEventListener("click", function () { go(current + 1); });
  prev.disabled = true;

  // the chapter index (and #c1..#c5 in the URL) opens that chapter
  function fromHash(h) {
    var i = slides.findIndex(function (s) { return "#" + s.id === h; });
    if (i < 0) return false;
    go(i);
    return true;
  }
  document.querySelectorAll('a[href^="#c"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      // while the story is locked the gate handles the click
      if (e.defaultPrevented || !fromHash(a.getAttribute("href"))) return;
      e.preventDefault();
      history.replaceState(null, "", a.getAttribute("href"));
      root.scrollIntoView({ block: "start" });
    });
  });
  fromHash(location.hash);

  // swipe on the photo
  var x0 = null, y0 = null;
  root.querySelector(".jr-stage").addEventListener("touchstart", function (e) {
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
  }, { passive: true });
  root.querySelector(".jr-stage").addEventListener("touchend", function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(current + (dx < 0 ? 1 : -1));
    x0 = null;
  });

  // small photo strip inside each caption swaps the big photo
  slides.forEach(function (slide) {
    var big = slide.querySelector(".jr-img");
    var btns = Array.prototype.slice.call(slide.querySelectorAll(".jr-more-btn"));
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        var src = b.querySelector("img").getAttribute("src");
        if (big.getAttribute("src") === src) return;
        btns.forEach(function (o) { o.classList.toggle("is-on", o === b); });
        big.classList.add("is-swapping");
        setTimeout(function () {
          big.onload = function () { big.classList.remove("is-swapping"); };
          big.src = src;
        }, 180);
      });
    });
  });
})();
