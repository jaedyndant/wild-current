/* ============================================================
   WILD CURRENT — shared interaction layer
   Lenis smooth scroll + GSAP ScrollTrigger + custom cursor + wipe transitions
   ============================================================ */

gsap.registerPlugin(ScrollTrigger);

/* ---------- Lenis smooth scroll ---------- */
const lenis = new Lenis({
  duration: 1.1,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
});

lenis.on('scroll', ScrollTrigger.update);

gsap.ticker.add((time) => { lenis.raf(time * 1000); });
gsap.ticker.lagSmoothing(0);

/* ---------- custom cursor ---------- */
const cursorDot = document.querySelector('.cursor-dot');
const cursorRing = document.querySelector('.cursor-ring');
let cx = 0, cy = 0, rx = 0, ry = 0;

window.addEventListener('mousemove', (e) => {
  cx = e.clientX; cy = e.clientY;
  if (cursorDot) { cursorDot.style.left = cx + 'px'; cursorDot.style.top = cy + 'px'; }
});

function animateRing() {
  rx += (cx - rx) * 0.15;
  ry += (cy - ry) * 0.15;
  if (cursorRing) { cursorRing.style.left = rx + 'px'; cursorRing.style.top = ry + 'px'; }
  requestAnimationFrame(animateRing);
}
if (cursorRing) requestAnimationFrame(animateRing);

document.querySelectorAll('a, button, .next-chapter').forEach(el => {
  el.addEventListener('mouseenter', () => cursorRing && cursorRing.classList.add('hover'));
  el.addEventListener('mouseleave', () => cursorRing && cursorRing.classList.remove('hover'));
});

/* ---------- nav overlay toggle ---------- */
const navToggle = document.getElementById('navToggle');
const navOverlay = document.getElementById('navOverlay');
if (navToggle && navOverlay) {
  navToggle.addEventListener('click', () => {
    navToggle.classList.toggle('open');
    navOverlay.classList.toggle('open');
  });
  navOverlay.querySelectorAll('.nav__chapter').forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        const target = document.querySelector(href);
        if (target) lenis.scrollTo(target);
        navToggle.classList.remove('open');
        navOverlay.classList.remove('open');
      }
    });
  });
}

/* ---------- page transition wipe (on internal nav links) ---------- */
const wipe = document.querySelector('.wipe');
function pageTransitionOut(href) {
  if (!wipe) { window.location.href = href; return; }
  wipe.classList.add('animating');
  gsap.fromTo(wipe, { y: '100%' }, {
    y: '0%', duration: 0.6, ease: 'power3.inOut',
    onComplete: () => { window.location.href = href; }
  });
}

document.querySelectorAll('a[data-transition]').forEach(link => {
  link.addEventListener('click', (e) => {
    const href = link.getAttribute('href');
    if (href && !href.startsWith('#')) {
      e.preventDefault();
      pageTransitionOut(href);
    }
  });
});

// wipe-in on page load
window.addEventListener('DOMContentLoaded', () => {
  if (wipe) {
    gsap.fromTo(wipe, { y: '0%' }, { y: '-100%', duration: 0.7, ease: 'power3.inOut', delay: 0.05 });
  }
});

/* ---------- scroll progress bar ---------- */
const progressBar = document.querySelector('.progress-bar');
if (progressBar) {
  ScrollTrigger.create({
    trigger: document.body,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      gsap.set(progressBar, { scaleX: self.progress });
    }
  });
}

/* ---------- parallax backgrounds ---------- */
document.querySelectorAll('.section__bg, .duo__item img').forEach((img) => {
  gsap.to(img, {
    yPercent: 15,
    ease: 'none',
    scrollTrigger: {
      trigger: img.closest('.section') || img.closest('.duo__item'),
      start: 'top bottom',
      end: 'bottom top',
      scrub: true,
    }
  });
});

/* ---------- text reveal: split lines animate in on scroll, reverse on exit ---------- */
document.querySelectorAll('.section__title .line span, .section__eyebrow span').forEach((el) => {
  gsap.set(el, { yPercent: 110 });
});

document.querySelectorAll('.section').forEach((section) => {
  const spans = section.querySelectorAll('.section__title .line span, .section__eyebrow span');
  const desc = section.querySelector('.section__desc');
  const meta = section.querySelector('.section__meta');

  ScrollTrigger.create({
    trigger: section,
    start: 'top 70%',
    end: 'bottom 20%',
    onEnter: () => {
      gsap.to(spans, { yPercent: 0, duration: 1, stagger: 0.05, ease: 'power4.out' });
      if (desc) gsap.to(desc, { opacity: 1, y: 0, duration: 0.8, delay: 0.2, ease: 'power3.out' });
      if (meta) gsap.to(meta, { opacity: 1, y: 0, duration: 0.8, delay: 0.3, ease: 'power3.out' });
    },
    onLeaveBack: () => {
      gsap.to(spans, { yPercent: 110, duration: 0.6, stagger: 0.03, ease: 'power2.in' });
      if (desc) gsap.to(desc, { opacity: 0, y: 20, duration: 0.4 });
      if (meta) gsap.to(meta, { opacity: 0, y: 20, duration: 0.4 });
    }
  });

  if (desc) gsap.set(desc, { opacity: 0, y: 20 });
  if (meta) gsap.set(meta, { opacity: 0, y: 20 });
});

/* ---------- generic reveal-up (bidirectional) ---------- */
document.querySelectorAll('.reveal-up').forEach((el) => {
  gsap.set(el, { opacity: 0, y: 40 });
  ScrollTrigger.create({
    trigger: el,
    start: 'top 85%',
    end: 'bottom 15%',
    onEnter: () => gsap.to(el, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }),
    onLeaveBack: () => gsap.to(el, { opacity: 0, y: 40, duration: 0.5, ease: 'power2.in' }),
  });
});

/* ---------- quote mark scale-in ---------- */
document.querySelectorAll('.quote').forEach((q) => {
  const mark = q.querySelector('.quote__mark');
  const text = q.querySelector('.quote__text');
  const attr = q.querySelector('.quote__attr');
  if (!mark) return;
  gsap.set([mark, text, attr], { opacity: 0, y: 24 });
  ScrollTrigger.create({
    trigger: q,
    start: 'top 75%',
    end: 'bottom 25%',
    onEnter: () => gsap.to([mark, text, attr], { opacity: 1, y: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out' }),
    onLeaveBack: () => gsap.to([mark, text, attr], { opacity: 0, y: 24, duration: 0.5, ease: 'power2.in' }),
  });
});

/* ---------- refresh ScrollTrigger once all images finish loading ---------- */
/* fixes stale trigger coordinates caused by late image-driven layout shifts */
const allImages = Array.from(document.images);
let loadedCount = 0;
function checkAllLoaded() {
  loadedCount++;
  if (loadedCount >= allImages.length) {
    ScrollTrigger.refresh();
  }
}
if (allImages.length === 0) {
  ScrollTrigger.refresh();
} else {
  allImages.forEach((img) => {
    if (img.complete) {
      checkAllLoaded();
    } else {
      img.addEventListener('load', checkAllLoaded);
      img.addEventListener('error', checkAllLoaded);
    }
  });
}
window.addEventListener('load', () => ScrollTrigger.refresh());

/* ---------- current chapter highlight in nav ---------- */
const currentPage = window.location.pathname.split('/').pop() || 'index.html';
document.querySelectorAll('.nav__chapter').forEach(link => {
  const href = link.getAttribute('href');
  if (href === currentPage || (currentPage === '' && href === 'index.html')) {
    link.classList.add('current');
  }
});
