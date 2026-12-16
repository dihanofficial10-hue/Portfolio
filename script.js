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

// ---- intro: count up the days since 2006-06-02, then the curtain opens and the hero starts ----
(function () {
  const loader = document.getElementById("loader");
  const num = document.getElementById("count");
  const start = () => { document.body.classList.add("ready"); window.dispatchEvent(new Event("portfolio-ready")); };
  if (!loader || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    if (loader) loader.remove();
    start();
    return;
  }
  document.documentElement.style.overflow = "hidden";
  // whole days from the birthday (2006-06-02) to today, so the number grows by one every day
  const now = new Date();
  const days = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2006, 5, 2)) / 86400000);
  const t0 = performance.now();
  const dur = 2200;
  (function tick(now) {
    const k = Math.min(1, (now - t0) / dur);
    num.textContent = Math.round(days * (1 - Math.pow(1 - k, 3))).toLocaleString("en-US");
    if (k < 1) return requestAnimationFrame(tick);
    loader.classList.add("done");
    setTimeout(() => { start(); document.documentElement.style.overflow = ""; }, 350);
    setTimeout(() => loader.remove(), 1300);
  })(t0);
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

// ---- popups: share (QR code), welcome card and toasts ----
(function () {
  const html = document.documentElement;
  const toastEl = document.getElementById("toast");
  const hasPopover = "showPopover" in HTMLElement.prototype;
  let toastTimer, hideTimer;

  function toast(msg) {
    toastEl.textContent = msg;
    clearTimeout(toastTimer); clearTimeout(hideTimer);
    if (hasPopover) { try { if (toastEl.matches(":popover-open")) toastEl.hidePopover(); toastEl.showPopover(); } catch (e) {} }
    void toastEl.offsetWidth;
    toastEl.classList.add("show");
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("show");
      hideTimer = setTimeout(() => { if (hasPopover) { try { toastEl.hidePopover(); } catch (e) {} } }, 400);
    }, 2400);
  }

  function openModal(d) {
    if (!d || d.open) return;
    d.classList.remove("closing");
    d.showModal();
    html.classList.add("modal-open");
    const card = d.querySelector(".modal-card");
    card.tabIndex = -1;
    card.focus({ preventScroll: true });
  }
  function closeModal(d) {
    if (!d.open || d.classList.contains("closing")) return;
    d.classList.add("closing");
    const end = () => { if (d.open) d.close(); d.classList.remove("closing"); };
    d.addEventListener("animationend", end, { once: true });
    setTimeout(end, 450);
  }
  document.querySelectorAll("dialog.modal").forEach((d) => {
    d.addEventListener("cancel", (e) => { e.preventDefault(); closeModal(d); });
    d.addEventListener("click", (e) => { if (e.target === d) closeModal(d); });
    d.addEventListener("close", () => {
      if (!document.querySelector("dialog.modal[open]")) html.classList.remove("modal-open");
    });
    d.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => closeModal(d)));
  });
  document.querySelectorAll("[data-open]").forEach((b) => {
    b.addEventListener("click", () => openModal(document.getElementById(b.dataset.open)));
  });

  // share: QR code drawn on a canvas so it can also be saved as a PNG
  const share = document.getElementById("share-modal");
  const canvas = document.getElementById("qr");
  const pageUrl = () => location.href.split("#")[0].split("?")[0];
  function drawQR() {
    const url = pageUrl();
    document.getElementById("qr-url").textContent = url;
    if (typeof qrcode !== "function") return false;
    const qr = qrcode(0, "M");
    qr.addData(url); qr.make();
    const n = qr.getModuleCount(), quiet = 3, cell = Math.max(4, Math.floor(600 / (n + quiet * 2)));
    const size = cell * (n + quiet * 2);
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#efe7d8"; ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "#0a0707";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) ctx.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
    }
    return true;
  }
  document.querySelector('[data-open="share-modal"]').addEventListener("click", () => {
    if (!drawQR()) canvas.closest(".qr-wrap").hidden = true;
  });

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
    try {
      const t = document.createElement("textarea");
      t.value = text; t.style.position = "fixed"; t.style.opacity = "0";
      share.appendChild(t); t.select();
      const ok = document.execCommand("copy"); t.remove(); return ok;
    } catch (e) { return false; }
  }
  const copyBtn = document.getElementById("copy-link");
  copyBtn.addEventListener("click", async () => {
    const ok = await copyText(pageUrl());
    toast(ok ? "Link copied" : "Couldn't copy. Copy the link shown above.");
    if (ok) { copyBtn.textContent = "Copied"; setTimeout(() => { copyBtn.textContent = "Copy link"; }, 1800); }
  });
  document.getElementById("save-qr").addEventListener("click", () => {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "dihan-randila-qr.png";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast("QR code saved");
    });
  });
  const nativeBtn = document.getElementById("native-share");
  if (navigator.share) {
    nativeBtn.hidden = false;
    nativeBtn.addEventListener("click", () => {
      navigator.share({ title: "Dihan Randila", url: pageUrl() }).catch(() => {});
    });
  }

  // welcome card: once every 3 days, a few seconds after the intro ends
  const welcome = document.getElementById("welcome-modal");
  function maybeWelcome() {
    setTimeout(() => {
      if (document.querySelector("dialog.modal[open]")) return;
      try {
        const last = Number(localStorage.getItem("welcome-shown") || 0);
        if (Date.now() - last < 3 * 86400000) return;
        localStorage.setItem("welcome-shown", String(Date.now()));
      } catch (e) {}
      openModal(welcome);
    }, 7000);
  }
  if (document.body.classList.contains("ready")) maybeWelcome();
  else window.addEventListener("portfolio-ready", maybeWelcome, { once: true });
})();
