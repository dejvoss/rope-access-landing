/* ==========================================================================
   ROPE ACCESS MAINTENANCE CO. — motion layer
   Stack: GSAP 3.12 + ScrollTrigger, Lenis 1.0, SplitType 0.3

   Techniques (see techniques.md):
   T1  Altitude rail — scroll-linked elevation gauge          [original]
   T2  Kinetic type on the variable width axis                [inspired by modusprojects.nl]
   T3  Pinned horizontal sector scroll                        [inspired by metriccivil.ca]
   T4  Custom survey-reticle cursor with contextual states    [inspired by spenceltd.co.uk]
   T5  Magnetic buttons
   T6  Scroll-drawn SVG rope (stroke-dasharray)
   T7  Layered parallax on media
   T8  Number counters
   T9  Seamless standards marquee
   T10 Descent preloader
   ========================================================================== */

(() => {
'use strict';

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE    = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
const MOBILE  = () => window.innerWidth <= 860;
const $  = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

document.getElementById('yr').textContent = new Date().getFullYear();

/* ---------------------------------------------------------------- T10 preloader */
function preload() {
  const pre = $('#preload'), num = $('#plNum'), bar = $('#plBar');
  const done = () => {
    document.body.classList.remove('loading');
    if (!pre) return;
    if (REDUCED) { pre.remove(); boot(); return; }
    gsap.to(pre, {
      yPercent: -100, duration: 0.95, ease: 'expo.inOut',
      onComplete: () => { pre.remove(); boot(); }
    });
  };
  if (REDUCED || !window.gsap) { if (pre) pre.remove(); document.body.classList.remove('loading'); boot(); return; }

  const state = { v: 0 };
  gsap.to(state, {
    v: 180, duration: 1.15, ease: 'power2.inOut',
    onUpdate() {
      num.textContent = String(Math.round(state.v)).padStart(3, '0');
      bar.style.width = (state.v / 180 * 100) + '%';
    },
    onComplete: () => gsap.delayedCall(0.15, done)
  });
}

/* ---------------------------------------------------------------- boot */
function boot() {
  if (!window.gsap) { fallback(); return; }
  gsap.registerPlugin(ScrollTrigger);

  const lenis = smoothScroll();
  kineticType();
  reveals();
  parallax();
  counters();
  marquee();
  altitudeRail();
  ropeDraw();
  horizontalSectors();
  navState();
  if (FINE && !REDUCED) { cursor(); magnetic(); }
  drawer(lenis);
  anchors(lenis);
  form();

  ScrollTrigger.refresh();
}

/* graceful path when GSAP fails to load (offline / blocked CDN) */
function fallback() {
  $$('[data-rise]').forEach(el => el.classList.add('in'));
  document.body.classList.remove('loading');
  $('#preload')?.remove();
  form();
  drawer(null);
}

/* ---------------------------------------------------------------- Lenis */
function smoothScroll() {
  if (REDUCED || !window.Lenis) return null;
  const lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), touchMultiplier: 1.6 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

/* ---------------------------------------------------------------- T2 kinetic type
   Lines mask in from below while the Archivo width axis expands from condensed
   to its resting value — the letters "open out" as they arrive. */
function kineticType() {
  $$('[data-split]').forEach(el => {
    if (REDUCED || !window.SplitType) { el.style.opacity = 1; return; }

    const split = new SplitType(el, { types: 'lines', lineClass: 'k-line' });
    split.lines.forEach(l => {
      const w = document.createElement('span');
      w.className = 'line-mask';
      l.parentNode.insertBefore(w, l);
      w.appendChild(l);
    });

    const rest = getComputedStyle(el).fontVariationSettings;
    const restWdth = /wdth[^0-9]*([\d.]+)/.exec(rest)?.[1] || 100;
    const restWght = /wght[^0-9]*([\d.]+)/.exec(rest)?.[1] || 700;

    gsap.set(split.lines, { yPercent: 112, fontVariationSettings: `'wdth' 66, 'wght' ${restWght}` });

    ScrollTrigger.create({
      trigger: el, start: 'top 88%', once: true,
      onEnter: () => gsap.to(split.lines, {
        yPercent: 0,
        fontVariationSettings: `'wdth' ${restWdth}, 'wght' ${restWght}`,
        duration: 1.35, ease: 'expo.out', stagger: 0.085
      })
    });
  });
}

/* ---------------------------------------------------------------- reveals */
function reveals() {
  $$('[data-rise]').forEach(el => {
    if (REDUCED) { el.classList.add('in'); return; }
    ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true,
      onEnter: () => el.classList.add('in') });
  });
}

/* ---------------------------------------------------------------- T7 parallax */
function parallax() {
  if (REDUCED) return;
  $$('[data-parallax]').forEach(fig => {
    const img = fig.querySelector('img');
    if (!img) return;
    gsap.fromTo(img, { yPercent: 0 }, {
      yPercent: parseFloat(fig.dataset.parallax) || -8, ease: 'none',
      scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });
}

/* ---------------------------------------------------------------- T8 counters */
function counters() {
  $$('[data-count]').forEach(el => {
    const to = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.decimals || 0, 10);
    if (REDUCED) { el.textContent = to.toFixed(dec); return; }
    const o = { v: 0 };
    ScrollTrigger.create({
      trigger: el, start: 'top 90%', once: true,
      onEnter: () => gsap.to(o, {
        v: to, duration: 1.9, ease: 'power3.out',
        onUpdate: () => { el.textContent = o.v.toFixed(dec); }
      })
    });
  });
}

/* ---------------------------------------------------------------- T9 marquee */
function marquee() {
  const track = $('#ticker');
  if (!track) return;
  const original = track.innerHTML;
  track.innerHTML = original + original;           // seamless loop needs a duplicate
  if (REDUCED) return;
  const half = track.scrollWidth / 2;
  gsap.to(track, { x: -half, duration: half / 55, ease: 'none', repeat: -1 });
}

/* ---------------------------------------------------------------- T1 altitude rail
   Scroll progress expressed as metres above ground level. Reads as an instrument,
   not a progress bar — the metaphor the whole site is built on. */
function altitudeRail() {
  const num = $('#railNum'), prog = $('#railProg');
  if (!num) return;
  const TOP = 180;   // notional building height
  const set = p => {
    num.textContent = String(Math.round(p * TOP)).padStart(3, '0');
    prog.style.height = (p * 100) + '%';
  };
  set(0);
  ScrollTrigger.create({
    trigger: document.body, start: 'top top', end: 'bottom bottom',
    onUpdate: self => set(self.progress)
  });
}

/* ---------------------------------------------------------------- T6 rope draw */
function ropeDraw() {
  const path = $('#ropePath');
  if (!path || REDUCED) return;
  const len = path.getTotalLength();
  gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
  const node = $('#ropeNode');
  gsap.to(path, {
    strokeDashoffset: 0, ease: 'none',
    scrollTrigger: {
      trigger: '#compliance', start: 'top 70%', end: 'bottom bottom', scrub: 0.6,
      onUpdate: self => { if (node) node.style.top = (self.progress * 100) + '%'; }
    }
  });
}

/* ---------------------------------------------------------------- T3 pinned horizontal */
function horizontalSectors() {
  const track = $('#hTrack'), section = $('#services'), bar = $('#hBar');
  const viewport = $('.hscroll__viewport');
  if (!track || !section || !viewport) return;

  let tween = null;
  const build = () => {
    tween?.scrollTrigger?.kill();
    tween?.kill();
    tween = null;
    gsap.set(track, { x: 0 });
    if (MOBILE() || REDUCED) return;

    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const d = distance();
    if (d <= 0) return;

    tween = gsap.to(track, {
      x: -d, ease: 'none',
      scrollTrigger: {
        trigger: viewport, pin: viewport, scrub: 0.8, anticipatePin: 1,
        start: 'top top', end: () => '+=' + d,
        invalidateOnRefresh: true,
        onUpdate: self => { if (bar) bar.style.width = (self.progress * 100) + '%'; }
      }
    });
  };
  build();
  ScrollTrigger.addEventListener('refreshInit', () => gsap.set(track, { x: 0 }));
  let t; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(build, 220); });
}

/* ---------------------------------------------------------------- nav */
function navState() {
  const nav = $('#nav');
  ScrollTrigger.create({ start: 'top -80', onUpdate: s => nav.classList.toggle('stuck', s.scroll() > 80) });
  nav.classList.toggle('stuck', window.scrollY > 80);
}

/* ---------------------------------------------------------------- T4 cursor */
function cursor() {
  const cur = $('.cursor'), label = $('[data-cursor-label]');
  const pos = { x: innerWidth / 2, y: innerHeight / 2 };
  const target = { ...pos };

  window.addEventListener('mousemove', e => {
    target.x = e.clientX; target.y = e.clientY;
    document.body.classList.add('cur-on');
  }, { passive: true });
  window.addEventListener('mouseout', e => { if (!e.relatedTarget) document.body.classList.remove('cur-on'); });

  gsap.ticker.add(() => {
    pos.x += (target.x - pos.x) * 0.19;
    pos.y += (target.y - pos.y) * 0.19;
    cur.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
  });

  const bind = el => {
    const mode = el.dataset.cursor;
    el.addEventListener('mouseenter', () => {
      if (mode === 'tag') {
        label.textContent = el.dataset.cursorText || 'View';
        document.body.classList.add('cur-tag');
      } else {
        document.body.classList.add('cur-grow');
      }
    });
    el.addEventListener('mouseleave', () => document.body.classList.remove('cur-grow', 'cur-tag'));
  };
  $$('[data-cursor]').forEach(bind);
  $$('input, textarea, select, .chip').forEach(el => {
    el.addEventListener('mouseenter', () => document.body.classList.add('cur-grow'));
    el.addEventListener('mouseleave', () => document.body.classList.remove('cur-grow'));
  });
}

/* ---------------------------------------------------------------- T5 magnetic */
function magnetic() {
  $$('[data-magnetic]').forEach(el => {
    const strength = 0.32;
    const reset = () => gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1,0.4)' });
    el.addEventListener('mousemove', e => {
      const r = el.getBoundingClientRect();
      gsap.to(el, {
        x: (e.clientX - (r.left + r.width / 2)) * strength,
        y: (e.clientY - (r.top + r.height / 2)) * strength,
        duration: 0.55, ease: 'power3.out'
      });
    });
    el.addEventListener('mouseleave', reset);
    el.addEventListener('blur', reset);
  });
}

/* ---------------------------------------------------------------- drawer */
function drawer(lenis) {
  const burger = $('#burger'), dr = $('#drawer');
  if (!burger) return;
  const close = () => {
    document.body.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false');
    lenis?.start();
  };
  burger.addEventListener('click', () => {
    const open = !document.body.classList.contains('menu-open');
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    open ? lenis?.stop() : lenis?.start();
  });
  $$('a', dr).forEach(a => a.addEventListener('click', close));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}

/* ---------------------------------------------------------------- anchor scroll */
function anchors(lenis) {
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const t = document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      document.body.classList.remove('menu-open');
      $('#burger')?.setAttribute('aria-expanded', 'false');
      lenis?.start();
      if (lenis) lenis.scrollTo(t, { offset: -80, duration: 1.35 });
      else t.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
    });
  });
}

/* ---------------------------------------------------------------- form
   Client-side validation only — this is a static demo. Wire the submit
   handler to the client's endpoint (see README). */
function form() {
  const f = $('#enquiry');
  if (!f) return;
  const ok = $('#formOk');
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const phoneRe = /^[+()\d\s-]{8,}$/;

  const flag = (field, bad) => field?.classList.toggle('err', bad);

  f.addEventListener('submit', e => {
    e.preventDefault();
    let firstBad = null;

    const checks = [
      ['#f-name',  v => v.trim().length > 1],
      ['#f-phone', v => phoneRe.test(v.trim())],
      ['#f-email', v => emailRe.test(v.trim())],
      ['#f-msg',   v => v.trim().length > 4]
    ];
    checks.forEach(([sel, test]) => {
      const input = $(sel), field = input.closest('.field');
      const bad = !test(input.value);
      flag(field, bad);
      if (bad && !firstBad) firstBad = input;
    });

    const sectorPicked = !!f.querySelector('input[name="sector"]:checked');
    $('#sectorMsg').style.display = sectorPicked ? 'none' : 'block';
    if (!sectorPicked && !firstBad) firstBad = f.querySelector('input[name="sector"]');

    if (firstBad) { firstBad.focus({ preventScroll: false }); return; }

    ok.classList.add('on');
    f.querySelector('button[type="submit"]').disabled = true;
    ok.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'center' });
  });

  f.addEventListener('input', e => {
    const field = e.target.closest('.field');
    if (field) field.classList.remove('err');
  });
  f.addEventListener('change', e => {
    if (e.target.name === 'sector') $('#sectorMsg').style.display = 'none';
  });
}

/* ---------------------------------------------------------------- go */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(preload));
} else {
  requestAnimationFrame(preload);
}

})();
