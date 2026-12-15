document.getElementById("year").textContent = new Date().getFullYear();

const root = document.documentElement;
const hero = document.querySelector(".hero");
const track = document.querySelector(".marquee-track");
const marquee = document.querySelector(".marquee");
const fillEl = document.querySelector("[data-fill]");
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));

// split the intro line into words so they can light up one by one
let words = [];
if (fillEl) {
  fillEl.innerHTML = fillEl.textContent.trim().split(/\s+/)
    .map((w) => `<span class="w">${w}</span>`).join(" ");
  words = [...fillEl.querySelectorAll(".w")];
}

// reveal blocks as they enter the screen, staggering siblings
document.querySelectorAll(".channels .reveal").forEach((el, i) => el.style.setProperty("--i", i));
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
} else {
  document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in"));
}

// everything tied to scroll position
let ticking = false;
function update() {
  ticking = false;
  const y = window.scrollY;
  const vh = window.innerHeight;
  const max = document.documentElement.scrollHeight - vh;
  root.style.setProperty("--scroll", max > 0 ? clamp(y / max).toFixed(4) : 0);
  // hero: black-and-white to colour, zoom in, name drifts away
  const span = hero.offsetHeight - vh;
  hero.style.setProperty("--p", clamp(y / span).toFixed(4));

  // marquee slides sideways as the page moves
  if (track) {
    const r = marquee.getBoundingClientRect();
    const t = clamp((vh - r.top) / (vh + r.height));
    const half = track.scrollWidth / 2;
    track.style.setProperty("--mx-shift", `${(-t * half * 0.6).toFixed(1)}px`);
  }

  // intro sentence fills in word by word
  if (words.length) {
    const r = fillEl.getBoundingClientRect();
    const t = clamp((vh * 0.85 - r.top) / (vh * 0.5 + r.height));
    const n = Math.round(t * words.length);
    words.forEach((w, i) => w.classList.toggle("on", i < n));
  }
}
function onScroll() {
  if (!ticking) { ticking = true; requestAnimationFrame(update); }
}
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll);
update();

// the light and the photo follow the pointer on desktop
if (window.matchMedia("(hover: hover) and (min-width: 761px)").matches) {
  const stage = document.querySelector(".stage");
  const photo = document.querySelector(".poster-photo");
  const shade = document.querySelector(".poster-shade");
  stage.addEventListener("pointermove", (e) => {
    const x = e.clientX / window.innerWidth;
    const y = e.clientY / window.innerHeight;
    shade.style.setProperty("--sx", `${(x * 100).toFixed(1)}%`);
    shade.style.setProperty("--sy", `${(y * 100).toFixed(1)}%`);
    photo.style.setProperty("--tx", `${((x - 0.5) * -22).toFixed(1)}px`);
    photo.style.setProperty("--ty", `${((y - 0.5) * -14).toFixed(1)}px`);
  });
}

// ---- intro: count to 100, then the curtain opens and the hero starts ----
(function () {
  const loader = document.getElementById("loader");
  const num = document.getElementById("count");
  const start = () => document.body.classList.add("ready");
  if (!loader || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    if (loader) loader.remove();
    start();
    return;
  }
  document.documentElement.style.overflow = "hidden";
  const t0 = performance.now();
  const dur = 1500;
  (function tick(now) {
    const k = Math.min(1, (now - t0) / dur);
    num.textContent = Math.round(100 * (1 - Math.pow(1 - k, 2.2)));
    if (k < 1) return requestAnimationFrame(tick);
    loader.classList.add("done");
    setTimeout(() => { start(); document.documentElement.style.overflow = ""; }, 350);
    setTimeout(() => loader.remove(), 1300);
  })(t0);
})();

// ---- filmstrip: vertical scroll drives the strip sideways, frames turn to colour in the middle ----
(function () {
  const reel = document.querySelector(".reel");
  if (!reel) return;
  const track = reel.querySelector(".reel-track");
  const frames = [...reel.querySelectorAll(".frame")];
  let dist = 0;
  function size() {
    dist = Math.max(0, track.scrollWidth - window.innerWidth);
    reel.style.height = `${window.innerHeight + dist}px`;
  }
  function step() {
    const r = reel.getBoundingClientRect();
    const p = clamp(-r.top / (reel.offsetHeight - window.innerHeight));
    track.style.setProperty("--rx", `${(-p * dist).toFixed(1)}px`);
    const mid = window.innerWidth / 2;
    frames.forEach((f) => {
      const b = f.getBoundingClientRect();
      f.classList.toggle("lit", b.left < mid + b.width * 0.35 && b.right > mid - b.width * 0.35);
    });
  }
  size(); step();
  window.addEventListener("load", () => { size(); step(); });
  window.addEventListener("resize", () => { size(); step(); });
  window.addEventListener("scroll", () => requestAnimationFrame(step), { passive: true });
})();

// ---- cursor ring and magnetic button (mouse devices only) ----
if (window.matchMedia("(hover: hover) and (min-width: 761px)").matches) {
  const ring = document.querySelector(".cursor");
  let x = 0, y = 0, rx = 0, ry = 0, seen = false;
  window.addEventListener("pointermove", (e) => {
    x = e.clientX; y = e.clientY;
    if (!seen) { seen = true; rx = x; ry = y; ring.classList.add("on"); }
    ring.classList.toggle("big", !!e.target.closest("a, button"));
  });
  document.addEventListener("pointerleave", () => ring.classList.remove("on"));
  (function loop() {
    rx += (x - rx) * 0.18; ry += (y - ry) * 0.18;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    requestAnimationFrame(loop);
  })();

  const cta = document.querySelector(".cta");
  if (cta) {
    cta.addEventListener("pointermove", (e) => {
      const b = cta.getBoundingClientRect();
      const dx = (e.clientX - (b.left + b.width / 2)) / b.width;
      const dy = (e.clientY - (b.top + b.height / 2)) / b.height;
      cta.style.translate = `${(dx * 14).toFixed(1)}px ${(dy * 10).toFixed(1)}px`;
    });
    cta.addEventListener("pointerleave", () => { cta.style.translate = ""; });
  }
}
