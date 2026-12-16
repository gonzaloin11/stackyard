// DevStash homepage prototype: chaos icons, scroll reveals, nav state, billing toggle.

(function () {
  "use strict";

  const root = document.documentElement;
  root.classList.add("js");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- Footer year ----------

  const yearEl = document.querySelector("[data-year]");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // ---------- Nav opacity ----------

  const nav = document.querySelector("[data-nav]");
  const SCROLL_THRESHOLD = 12;

  function updateNav() {
    if (nav) nav.classList.toggle("is-scrolled", window.scrollY > SCROLL_THRESHOLD);
  }

  updateNav();
  window.addEventListener("scroll", updateNav, { passive: true });

  // ---------- Scroll reveal ----------

  const revealTargets = document.querySelectorAll(".reveal, [data-editor]");

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );
    revealTargets.forEach((el) => revealObserver.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("is-visible"));
  }

  // ---------- Billing toggle ----------

  const PRICES = {
    monthly: { amount: "$8", per: "/ month", note: "Billed monthly. Cancel anytime." },
    yearly: { amount: "$72", per: "/ year", note: "$6 a month, billed yearly. You save $24." },
  };

  const billing = document.querySelector("[data-billing]");
  const priceEl = document.querySelector("[data-price]");
  const perEl = document.querySelector("[data-per]");
  const noteEl = document.querySelector("[data-price-note]");

  if (billing && priceEl && perEl && noteEl) {
    billing.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-period]");
      if (!button) return;
      const period = button.dataset.period;
      const price = PRICES[period];
      if (!price) return;

      billing.querySelectorAll("button[data-period]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b === button));
      });
      priceEl.textContent = price.amount;
      perEl.textContent = price.per;
      noteEl.textContent = price.note;
    });
  }

  // ---------- Chaos icons ----------

  const field = document.querySelector("[data-chaos-field]");
  if (!field) return;

  const tiles = Array.from(field.querySelectorAll("[data-tool]"));

  const SPEED_MIN = 18; // px per second
  const SPEED_MAX = 42;
  const MAX_SPEED = 420;
  const REPEL_RADIUS = 110;
  const REPEL_FORCE = 2600; // px per second squared at the cursor
  const DRAG = 2.2; // how fast a pushed icon settles back to cruising speed
  const MAX_DT = 0.05;

  let bounds = { width: 0, height: 0 };
  let pointer = null;
  let running = false;
  let inView = false;
  let lastTime = 0;

  function measure() {
    bounds = { width: field.clientWidth, height: field.clientHeight };
  }

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  measure();

  const bodies = tiles.map((el, index) => {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const angle = random(0, Math.PI * 2);
    const cruise = random(SPEED_MIN, SPEED_MAX);
    // Spread starting positions over a loose grid so icons don't start stacked
    const cols = 4;
    const cellW = bounds.width / cols;
    const cellH = bounds.height / Math.ceil(tiles.length / cols);
    return {
      el,
      w,
      h,
      x: Math.min((index % cols) * cellW + random(0, Math.max(cellW - w, 0)), bounds.width - w),
      y: Math.min(Math.floor(index / cols) * cellH + random(0, Math.max(cellH - h, 0)), bounds.height - h),
      vx: Math.cos(angle) * cruise,
      vy: Math.sin(angle) * cruise,
      cruise,
      tilt: random(-14, 14),
      phase: random(0, Math.PI * 2),
      wobble: random(0.6, 1.1),
    };
  });

  function render(body, time) {
    const t = time / 1000;
    const rotation = body.tilt + Math.sin(t * body.wobble + body.phase) * 6;
    const scale = 1 + Math.sin(t * body.wobble * 1.3 + body.phase) * 0.04;
    body.el.style.transform =
      `translate3d(${body.x.toFixed(1)}px, ${body.y.toFixed(1)}px, 0) ` +
      `rotate(${rotation.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
  }

  function step(body, dt) {
    if (pointer) {
      const dx = body.x + body.w / 2 - pointer.x;
      const dy = body.y + body.h / 2 - pointer.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < REPEL_RADIUS) {
        const push = (1 - dist / REPEL_RADIUS) * REPEL_FORCE * dt;
        body.vx += (dx / dist) * push;
        body.vy += (dy / dist) * push;
      }
    }

    // Ease speed back toward the icon's cruising speed, keeping its direction
    const speed = Math.hypot(body.vx, body.vy) || 1;
    const target = speed + (body.cruise - speed) * Math.min(DRAG * dt, 1);
    const capped = Math.min(target, MAX_SPEED);
    body.vx = (body.vx / speed) * capped;
    body.vy = (body.vy / speed) * capped;

    body.x += body.vx * dt;
    body.y += body.vy * dt;

    const maxX = bounds.width - body.w;
    const maxY = bounds.height - body.h;
    if (body.x < 0) {
      body.x = 0;
      body.vx = Math.abs(body.vx);
    } else if (body.x > maxX) {
      body.x = maxX;
      body.vx = -Math.abs(body.vx);
    }
    if (body.y < 0) {
      body.y = 0;
      body.vy = Math.abs(body.vy);
    } else if (body.y > maxY) {
      body.y = maxY;
      body.vy = -Math.abs(body.vy);
    }
  }

  function frame(time) {
    if (!running) return;
    const dt = Math.min((time - lastTime) / 1000, MAX_DT);
    lastTime = time;
    for (const body of bodies) {
      step(body, dt);
      render(body, time);
    }
    window.requestAnimationFrame(frame);
  }

  function start() {
    if (running || !inView || reducedMotion.matches) return;
    running = true;
    lastTime = performance.now();
    window.requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
  }

  function placeStatic() {
    for (const body of bodies) render(body, 0);
  }

  field.addEventListener("pointermove", (event) => {
    const rect = field.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  });
  field.addEventListener("pointerleave", () => {
    pointer = null;
  });

  window.addEventListener("resize", () => {
    measure();
    for (const body of bodies) {
      body.x = Math.min(body.x, Math.max(bounds.width - body.w, 0));
      body.y = Math.min(body.y, Math.max(bounds.height - body.h, 0));
    }
    if (!running) placeStatic();
  });

  // Only animate while the chaos box is on screen and the tab is visible
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      if (inView) start();
      else stop();
    }).observe(field);
  } else {
    inView = true;
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) {
      stop();
      placeStatic();
    } else {
      start();
    }
  });

  placeStatic();
  start();
})();
