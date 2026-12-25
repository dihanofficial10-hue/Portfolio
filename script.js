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

// ---- intro: count the days, wait for a tap, then lightning, sound and the hero ----
(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const loader = document.getElementById("loader");
  const num = document.getElementById("count");
  const gate = document.getElementById("gate");
  const enterBtn = document.getElementById("enter");
  const quietBtn = document.getElementById("enter-quiet");
  const bgm = document.getElementById("bgm");
  const soundBtn = document.getElementById("sound");
  const boltCv = document.getElementById("bolt");
  const dustCv = document.getElementById("dust");
  const rand = (a, b) => a + Math.random() * (b - a);
  const start = () => { document.body.classList.add("ready"); window.dispatchEvent(new Event("portfolio-ready")); };
  if (!loader) { start(); return; }

  /* ---- canvases ---- */
  const bctx = boltCv.getContext("2d");
  const dctx = dustCv.getContext("2d");
  let W = 0, H = 0, dpr = 1;
  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    for (const cv of [boltCv, dustCv]) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  }
  size();
  window.addEventListener("resize", size);

  /* ---- sound: a synthesised thunder clap, and the music track ---- */
  let soundOn = false, ac = null, fadeRaf = 0;
  function thunder() {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      const t = ac.currentTime, len = Math.floor(ac.sampleRate * 2.6);
      const buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
      const src = ac.createBufferSource(); src.buffer = buf;
      const lp = ac.createBiquadFilter(); lp.type = "lowpass";
      lp.frequency.setValueAtTime(3800, t); lp.frequency.exponentialRampToValueAtTime(80, t + 2.4);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);
      src.connect(lp); lp.connect(g); g.connect(ac.destination); src.start(t);
      const o = ac.createOscillator(), og = ac.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.7);
      og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.6, t + 0.02); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      o.connect(og); og.connect(ac.destination); o.start(t); o.stop(t + 1);
    } catch (e) {}
  }
  function setSoundUI() {
    soundBtn.setAttribute("aria-pressed", String(soundOn));
    soundBtn.setAttribute("aria-label", soundOn ? "Turn sound off" : "Turn sound on");
  }
  function fadeTo(v, ms, done) {
    cancelAnimationFrame(fadeRaf);
    const v0 = bgm.volume, t0 = performance.now();
    (function step(now) {
      const k = Math.max(0, Math.min(1, (now - t0) / ms));
      bgm.volume = Math.max(0, Math.min(1, v0 + (v - v0) * k));
      if (k < 1) fadeRaf = requestAnimationFrame(step); else if (done) done();
    })(t0);
  }
  // No track in assets/ (or it can't play): fall back to a dark ambient pad made in the browser.
  let useSynth = false, amb = null;
  // A driving beat on top of the pad: kick, clap, hats, a bass line and a plucked riff (120 BPM, A minor)
  const STEP = 0.125;   // one sixteenth note
  const BASS = [55, 0, 55, 55, 0, 55, 65.41, 0, 55, 0, 55, 55, 0, 82.41, 73.42, 0];
  const RIFF = [220, 329.63, 261.63, 329.63, 220, 329.63, 293.66, 329.63];
  let beatTimer = 0, beatStep = 0, beatNext = 0;
  function noiseSrc(t) {
    if (!amb.noise) {
      const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      amb.noise = b;
    }
    const s = ac.createBufferSource(); s.buffer = amb.noise; s.start(t, rand(0, 0.5)); return s;
  }
  function env(g, t, peak, dec) {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
  }
  function voice(osc, filt, fType, fFreq, t, peak, dec, q) {
    const g = ac.createGain(); env(g, t, peak, dec);
    let node = osc;
    if (filt) { const f = ac.createBiquadFilter(); f.type = fType; f.frequency.value = fFreq; if (q) f.Q.value = q; node.connect(f); node = f; }
    node.connect(g); g.connect(amb.master);
    return g;
  }
  function playStep(n, t) {
    const s = n % 16;
    if (s % 4 === 0) {   // kick on every beat
      const o = ac.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.12);
      voice(o, false, 0, 0, t, 0.9, 0.28); o.start(t); o.stop(t + 0.3);
    }
    if (s === 4 || s === 12) { const x = noiseSrc(t); voice(x, true, "bandpass", 1600, t, 0.5, 0.2, 0.8); x.stop(t + 0.25); }
    if (s % 2 === 1 || s % 4 === 2) { const x = noiseSrc(t); voice(x, true, "highpass", 7500, t, s % 2 ? 0.1 : 0.16, 0.05); x.stop(t + 0.08); }
    if (BASS[s]) {
      const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.value = BASS[s];
      voice(o, true, "lowpass", 380, t, 0.34, 0.22); o.start(t); o.stop(t + 0.26);
    }
    if (s % 2 === 0 && Math.floor(n / 16) % 2 === 1) {   // the riff joins from the second bar
      const o = ac.createOscillator(); o.type = "square"; o.frequency.value = RIFF[(s / 2) % RIFF.length];
      voice(o, true, "lowpass", 1700, t, 0.05, 0.28, 3); o.start(t); o.stop(t + 0.32);
    }
  }
  function startBeat() {
    if (beatTimer || !amb) return;
    beatStep = 0; beatNext = ac.currentTime + 0.4;
    beatTimer = setInterval(() => {
      while (beatNext < ac.currentTime + 0.15) { playStep(beatStep, beatNext); beatNext += STEP; beatStep++; }
    }, 40);
  }
  function stopBeat() { clearInterval(beatTimer); beatTimer = 0; }
  function ambientOn() {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      const t = ac.currentTime;
      if (amb) { amb.master.gain.cancelScheduledValues(t); amb.master.gain.setTargetAtTime(0.5, t, 1.2); startBeat(); return; }
      const master = ac.createGain(); master.gain.setValueAtTime(0.0001, t); master.gain.setTargetAtTime(0.5, t, 1.2);
      const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 620; lp.Q.value = 2;
      const sweep = ac.createOscillator(), sweepAmt = ac.createGain();
      sweep.frequency.value = 0.06; sweepAmt.gain.value = 280; sweep.connect(sweepAmt); sweepAmt.connect(lp.frequency); sweep.start();
      lp.connect(master); master.connect(ac.destination);
      // A minor pad: each note is two slightly detuned oscillators, so it slowly beats and breathes
      [55, 82.41, 110, 130.81, 164.81].forEach((f, i) => {
        [-7, 7].forEach((cents) => {
          const o = ac.createOscillator(), g = ac.createGain();
          o.type = i % 2 ? "triangle" : "sawtooth"; o.frequency.value = f; o.detune.value = cents;
          g.gain.value = i === 0 ? 0.09 : 0.045;
          o.connect(g); g.connect(lp); o.start();
        });
      });
      // a slow heartbeat underneath
      const sub = ac.createOscillator(), subG = ac.createGain(), trem = ac.createOscillator(), tremAmt = ac.createGain();
      sub.type = "sine"; sub.frequency.value = 41; subG.gain.value = 0.1; trem.frequency.value = 0.8; tremAmt.gain.value = 0.08;
      trem.connect(tremAmt); tremAmt.connect(subG.gain); sub.connect(subG); subG.connect(master); sub.start(); trem.start();
      amb = { master };
      startBeat();
    } catch (e) {}
  }
  function ambientOff() { stopBeat(); if (amb && ac) { amb.master.gain.cancelScheduledValues(ac.currentTime); amb.master.gain.setTargetAtTime(0.0001, ac.currentTime, 0.25); } }
  function noMusic() { useSynth = true; if (soundOn) ambientOn(); }
  bgm.addEventListener("error", noMusic);
  function musicOn() {
    soundOn = true; setSoundUI();
    if (useSynth) { ambientOn(); return; }
    bgm.volume = 0;
    const p = bgm.play();
    if (p && p.then) p.then(() => fadeTo(0.6, 2200)).catch(noMusic); else fadeTo(0.6, 2200);
  }
  function musicOff() { soundOn = false; setSoundUI(); if (useSynth) { ambientOff(); return; } fadeTo(0, 400, () => bgm.pause()); }
  soundBtn.addEventListener("click", () => { soundOn ? musicOff() : musicOn(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { if (soundOn) { useSynth ? ambientOff() : bgm.pause(); } }
    else if (soundOn) { if (useSynth) ambientOn(); else if (bgm.paused) bgm.play().catch(() => {}); }
  });

  /* ---- lightning ---- */
  let strikes = [], loopOn = false;
  function jag(a, b, disp, depth, out) {
    if (depth === 0) { out.push(b); return; }
    const m = { x: (a.x + b.x) / 2 + rand(-disp, disp), y: (a.y + b.y) / 2 + rand(-disp, disp) * 0.3 };
    jag(a, m, disp / 1.9, depth - 1, out); jag(m, b, disp / 1.9, depth - 1, out);
  }
  function makeBolt(x0, y0, x1, y1, disp, depth) {
    const first = { x: x0, y: y0 }, out = [first];
    jag(first, { x: x1, y: y1 }, disp, depth, out);
    return out;
  }
  function strike(o) {
    const main = makeBolt(o.x, -20, o.x + rand(-70, 70), o.y1, Math.min(220, o.y1 * 0.22), 7);
    const branches = [];
    for (let i = 0; i < (o.branches ?? 5); i++) {
      const at = Math.floor(rand(0.12, 0.85) * main.length), p = main[at];
      const dir = Math.random() < 0.5 ? -1 : 1;
      branches.push({ at: at / main.length, pts: makeBolt(p.x, p.y, p.x + dir * rand(0.08, 0.22) * W, p.y + rand(0.12, 0.3) * o.y1, 60, 5) });
    }
    strikes.push({ main, branches, t0: performance.now(), hold: o.hold ?? 350, fade: o.fade ?? 1300, flash: o.flash ?? 0.5, w: o.w ?? 1 });
    if (!loopOn) { loopOn = true; requestAnimationFrame(frame); }
  }
  function trace(pts, upTo) {
    const n = Math.min(pts.length, Math.max(2, Math.floor(pts.length * upTo)));
    bctx.beginPath(); bctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < n; i++) bctx.lineTo(pts[i].x, pts[i].y);
    bctx.stroke();
  }
  function frame(now) {
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bctx.clearRect(0, 0, W, H);
    strikes = strikes.filter((s) => now - s.t0 < s.hold + s.fade);
    let flash = 0;
    for (const s of strikes) {
      const age = now - s.t0, grow = Math.min(1, age / 170);
      let a = age < s.hold ? 1 : 1 - (age - s.hold) / s.fade;
      if (age < 420 && Math.random() < 0.22) a *= 0.45;
      flash = Math.max(flash, age < 80 ? (age / 80) * s.flash : Math.max(0, s.flash * (1 - (age - 80) / 320)));
      bctx.globalCompositeOperation = "lighter";
      bctx.lineCap = bctx.lineJoin = "round";
      const layers = [[16 * s.w, `rgba(224,178,85,${0.22 * a})`], [6 * s.w, `rgba(240,196,100,${0.7 * a})`], [2 * s.w, `rgba(255,248,230,${a})`]];
      for (const [lw, col] of layers) {
        bctx.strokeStyle = col; bctx.lineWidth = lw; trace(s.main, grow);
        for (const b of s.branches) if (grow > b.at) { bctx.lineWidth = lw * 0.5; trace(b.pts, (grow - b.at) / (1 - b.at)); }
      }
    }
    if (flash > 0) { bctx.globalCompositeOperation = "source-over"; bctx.fillStyle = `rgba(255,232,170,${flash})`; bctx.fillRect(0, 0, W, H); }
    if (strikes.length) requestAnimationFrame(frame);
    else { loopOn = false; bctx.setTransform(1, 0, 0, 1, 0, 0); bctx.clearRect(0, 0, boltCv.width, boltCv.height); }
  }
  function photoStrike(flash) {
    const r = document.querySelector(".poster-photo").getBoundingClientRect();
    const x = Math.min(W * 0.92, Math.max(W * 0.08, r.left + r.width * 0.5 + rand(-r.width * 0.08, r.width * 0.08)));
    strike({ x, y1: Math.min(H * 0.92, r.bottom), flash, hold: 450, fade: 1500, w: 1.1 });
  }
  function idleStrikes() {   // now and then, a quiet flash across the photo while the hero is on screen
    setTimeout(function again() {
      if (!document.hidden && window.scrollY < H * 0.5 && !document.documentElement.classList.contains("modal-open")) photoStrike(0.16);
      setTimeout(again, rand(9000, 16000));
    }, rand(6000, 10000));
  }

  /* ---- floating gold dust ---- */
  function dustStart() {
    const dots = Array.from({ length: W < 760 ? 26 : 52 }, () => ({ x: rand(0, W), y: rand(0, H), r: rand(0.7, 2.2), vy: rand(8, 26), sw: rand(0.4, 1.2), ph: rand(0, 6.28), a: rand(0.18, 0.6) }));
    dustCv.classList.add("on");
    let last = performance.now();
    requestAnimationFrame(function drift(now) {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
      dctx.setTransform(dpr, 0, 0, dpr, 0, 0); dctx.clearRect(0, 0, W, H);
      for (const d of dots) {
        d.y += d.vy * dt; d.ph += d.sw * dt;
        if (d.y > H + 6) { d.y = -6; d.x = rand(0, W); }
        dctx.fillStyle = `rgba(240,205,130,${d.a})`;
        dctx.beginPath(); dctx.arc(d.x + Math.sin(d.ph) * 14, d.y, d.r, 0, 6.283); dctx.fill();
      }
      requestAnimationFrame(drift);
    });
  }

  /* ---- the count, then the gate ---- */
  document.documentElement.style.overflow = "hidden";
  // whole days from the birthday (2006-06-02) to today, so the number grows by one every day
  const today = new Date();
  const days = Math.floor((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(2006, 5, 2)) / 86400000);
  document.querySelectorAll("[data-age]").forEach((el) => { el.textContent = String(Math.floor(days / 365.2425)); });
  const showGate = () => { gate.classList.add("show"); enterBtn.focus({ preventScroll: true }); };
  if (reduce) { num.textContent = days.toLocaleString("en-US"); showGate(); }
  else {
    const t0 = performance.now(), dur = 2200;
    (function tick(now) {
      const k = Math.max(0, Math.min(1, (now - t0) / dur));
      num.textContent = Math.round(days * (1 - Math.pow(1 - k, 3))).toLocaleString("en-US");
      if (k < 1) requestAnimationFrame(tick); else showGate();
    })(t0);
  }

  let entered = false;
  function enter(withSound) {
    if (entered) return;
    entered = true;
    soundBtn.hidden = false; setSoundUI();
    if (withSound) { musicOn(); if (!reduce) thunder(); }   // must run inside the tap so the browser allows audio
    if (reduce) {
      loader.remove(); document.documentElement.style.overflow = ""; start(); soundBtn.classList.add("show");
      return;
    }
    strike({ x: W * 0.5, y1: H * 0.96, flash: 0.7, hold: 500, fade: 1500, w: 1.5, branches: 7 });
    setTimeout(() => loader.classList.add("done"), 380);
    setTimeout(() => { start(); document.documentElement.style.overflow = ""; dustStart(); soundBtn.classList.add("show"); }, 760);
    setTimeout(() => photoStrike(0.3), 1250);
    setTimeout(() => loader.remove(), 1700);
    idleStrikes();
  }
  enterBtn.addEventListener("click", () => enter(true));
  quietBtn.addEventListener("click", () => enter(false));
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


/* theme lamp and active nav link */
(function () {
  const root = document.documentElement, lamp = document.getElementById("lamp");
  const meta = document.querySelector('meta[name="theme-color"]');
  const sync = () => {
    const light = root.dataset.theme === "light";
    if (lamp) lamp.setAttribute("aria-pressed", String(light));
    if (meta) meta.content = light ? "#f1ead9" : "#0a0707";
  };
  sync();
  if (lamp) lamp.addEventListener("click", () => {
    const light = root.dataset.theme !== "light";
    if (light) root.dataset.theme = "light"; else delete root.dataset.theme;
    try { localStorage.setItem("theme", light ? "light" : "dark"); } catch (e) {}
    lamp.classList.add("tug"); setTimeout(() => lamp.classList.remove("tug"), 220);
    sync();
  });
  const links = [...document.querySelectorAll(".bar nav a")];
  const map = new Map(links.map(a => [a.getAttribute("href").slice(1), a]));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => a.classList.remove("on"));
    const a = map.get(e.target.id); if (a) a.classList.add("on");
  }), { rootMargin: "-45% 0px -50% 0px" });
  map.forEach((a, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
})();
