document.getElementById("year").textContent = new Date().getFullYear();

const root = document.documentElement;
const hero = document.querySelector(".hero");
const track = document.querySelector(".marquee-track");
const marquee = document.querySelector(".marquee");
const fillEl = document.querySelector("[data-fill]");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
if ("IntersectionObserver" in window && !reduce) {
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
  if (reduce) return;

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
if (!reduce && window.matchMedia("(hover: hover) and (min-width: 761px)").matches) {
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
