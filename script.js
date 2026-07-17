/* ============================================================
   WILD CURRENT — shared interaction layer v2
   Lenis smooth scroll + GSAP ScrollTrigger + magnetic cursor +
   char-split reveals + clip-path curtain reveals + pinned filmstrip
   ============================================================ */

gsap.registerPlugin(ScrollTrigger);

/* ---------- Lenis smooth scroll ---------- */
const lenis = new Lenis({
  duration: 1.15,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
});

lenis.on('scroll', ScrollTrigger.update);

gsap.ticker.add((time) => { lenis.raf(time * 1000); });
gsap.ticker.lagSmoothing(0);

/* ---------- scroll velocity -> grain intensity + subtle chromatic drift ---------- */
const grainEl = document.querySelector('.grain');
let lastScrollY = window.scrollY;
let velocitySmoothed = 0;
lenis.on('scroll', ({ scroll }) => {
  const v = Math.abs(scroll - lastScrollY);
  lastScrollY = scroll;
  velocitySmoothed += (v - velocitySmoothed) * 0.15;
  if (grainEl) {
    const intensity = Math.min(0.16, 0.045 + velocitySmoothed * 0.003);
    grainEl.style.opacity = intensity.toFixed(3);
  }
});

/* ---------- magnetic morphing cursor ---------- */
const cursorBlob = document.querySelector('.cursor-blob');
const cursorLabel = document.querySelector('.cursor-label');
let cx = 0, cy = 0, bx = 0, by = 0;

window.addEventListener('mousemove', (e) => {
  cx = e.clientX; cy = e.clientY;
});

function animateCursor() {
  bx += (cx - bx) * 0.18;
  by += (cy - by) * 0.18;
  if (cursorBlob) { cursorBlob.style.left = bx + 'px'; cursorBlob.style.top = by + 'px'; }
  if (cursorLabel) { cursorLabel.style.left = cx + 'px'; cursorLabel.style.top = cy + 'px'; }
  requestAnimationFrame(animateCursor);
}
if (cursorBlob) requestAnimationFrame(animateCursor);

document.querySelectorAll('[data-cursor]').forEach(el => {
  const label = el.getAttribute('data-cursor');
  el.addEventListener('mouseenter', () => {
    cursorBlob && cursorBlob.classList.add('hover');
    if (cursorLabel && label) {
      cursorLabel.textContent = label;
      cursorLabel.classList.add('show');
    }
  });
  el.addEventListener('mouseleave', () => {
    cursorBlob && cursorBlob.classList.remove('hover');
    cursorLabel && cursorLabel.classList.remove('show');
  });
});

document.querySelectorAll('a, button').forEach(el => {
  if (el.hasAttribute('data-cursor')) return;
  el.addEventListener('mouseenter', () => cursorBlob && cursorBlob.classList.add('hover'));
  el.addEventListener('mouseleave', () => cursorBlob && cursorBlob.classList.remove('hover'));
});

/* ---------- magnetic pull on elements marked .magnetic ---------- */
document.querySelectorAll('.magnetic').forEach((el) => {
  const strength = 0.4;
  el.addEventListener('mousemove', (e) => {
    const rect = el.getBoundingClientRect();
    const relX = e.clientX - rect.left - rect.width / 2;
    const relY = e.clientY - rect.top - rect.height / 2;
    gsap.to(el, { x: relX * strength, y: relY * strength, duration: 0.5, ease: 'power3.out' });
  });
  el.addEventListener('mouseleave', () => {
    gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
  });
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
    y: '0%', duration: 0.65, ease: 'power4.inOut',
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
    gsap.fromTo(wipe, { y: '0%' }, { y: '-100%', duration: 0.75, ease: 'power4.inOut', delay: 0.05 });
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
document.querySelectorAll('.section__bg, .duo__item img, .filmstrip-card img').forEach((img) => {
  gsap.to(img, {
    yPercent: 18,
    ease: 'none',
    scrollTrigger: {
      trigger: img.closest('.section') || img.closest('.duo__item') || img.closest('.filmstrip-card'),
      start: 'top bottom',
      end: 'bottom top',
      scrub: true,
    }
  });
});

/* ---------- char-split hero title: each character flies up + rotates in ---------- */
function splitToChars(el) {
  const text = el.textContent;
  el.textContent = '';
  const frag = document.createDocumentFragment();
  text.split('').forEach((ch) => {
    const span = document.createElement('span');
    span.className = 'split-char';
    span.textContent = ch === ' ' ? '\u00A0' : ch;
    frag.appendChild(span);
  });
  el.appendChild(frag);
  return el.querySelectorAll('.split-char');
}

document.querySelectorAll('.section__title .line > span').forEach((el) => {
  const chars = splitToChars(el);
  gsap.set(chars, { yPercent: 130, rotate: 8, opacity: 0 });
  el.dataset.chars = 'split';
});

document.querySelectorAll('.section').forEach((section) => {
  const titleLines = section.querySelectorAll('.section__title .line > span');
  const eyebrow = section.querySelector('.section__eyebrow span');
  const desc = section.querySelector('.section__desc');
  const meta = section.querySelector('.section__meta');

  ScrollTrigger.create({
    trigger: section,
    start: 'top 70%',
    end: 'bottom 20%',
    onEnter: () => {
      titleLines.forEach((line, i) => {
        const chars = line.querySelectorAll('.split-char');
        gsap.to(chars, {
          yPercent: 0, rotate: 0, opacity: 1,
          duration: 1, stagger: 0.018, ease: 'power4.out', delay: i * 0.06
        });
      });
      if (eyebrow) gsap.fromTo(eyebrow, { yPercent: 110 }, { yPercent: 0, duration: 0.8, ease: 'power4.out' });
      if (desc) gsap.to(desc, { opacity: 1, y: 0, duration: 0.8, delay: 0.25, ease: 'power3.out' });
      if (meta) gsap.to(meta, { opacity: 1, y: 0, duration: 0.8, delay: 0.35, ease: 'power3.out' });
    },
    onLeaveBack: () => {
      titleLines.forEach((line) => {
        const chars = line.querySelectorAll('.split-char');
        gsap.to(chars, { yPercent: 130, rotate: 8, opacity: 0, duration: 0.5, stagger: 0.008, ease: 'power2.in' });
      });
      if (eyebrow) gsap.to(eyebrow, { yPercent: 110, duration: 0.4 });
      if (desc) gsap.to(desc, { opacity: 0, y: 20, duration: 0.4 });
      if (meta) gsap.to(meta, { opacity: 0, y: 20, duration: 0.4 });
    }
  });

  if (eyebrow) gsap.set(eyebrow, { yPercent: 110 });
  if (desc) gsap.set(desc, { opacity: 0, y: 20 });
  if (meta) gsap.set(meta, { opacity: 0, y: 20 });
});

/* ---------- field-stat circular counters (standalone, not tied to .section hero blocks) ---------- */
document.querySelectorAll('.field-stat').forEach((stat, i) => {
  const circle = stat.querySelector('.progress');
  const num = stat.querySelector('.field-stat__num');
  const target = parseFloat(stat.dataset.value || '0');
  const circumference = 440;
  const pct = stat.dataset.max ? target / parseFloat(stat.dataset.max) : 1;
  ScrollTrigger.create({
    trigger: stat,
    start: 'top 88%',
    end: 'bottom 12%',
    onEnter: () => {
      gsap.to(circle, {
        strokeDashoffset: circumference - circumference * Math.min(pct, 1),
        duration: 1.4, delay: i * 0.08, ease: 'power3.out'
      });
      if (stat.dataset.countTo) {
        const counter = { val: 0 };
        gsap.to(counter, {
          val: parseFloat(stat.dataset.countTo), duration: 1.4, delay: i * 0.08, ease: 'power2.out',
          onUpdate: () => { num.textContent = Math.round(counter.val) + (stat.dataset.suffix || ''); }
        });
      }
    },
    onLeaveBack: () => {
      gsap.to(circle, { strokeDashoffset: circumference, duration: 0.5 });
    }
  });
});

/* ---------- clip-path curtain reveal for standalone images ---------- */
document.querySelectorAll('.clip-reveal').forEach((el) => {
  const media = el.querySelector('img, video');
  if (!media) return;
  ScrollTrigger.create({
    trigger: el,
    start: 'top 80%',
    end: 'bottom 20%',
    onEnter: () => {
      gsap.to(media, { clipPath: 'inset(0 0 0% 0)', scale: 1, duration: 1.3, ease: 'power4.out' });
    },
    onLeaveBack: () => {
      gsap.to(media, { clipPath: 'inset(0 0 100% 0)', scale: 1.15, duration: 0.7, ease: 'power2.in' });
    }
  });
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

/* ---------- pinned horizontal filmstrip ---------- */
document.querySelectorAll('.filmstrip-pin').forEach((pin) => {
  const track = pin.querySelector('.filmstrip-track');
  if (!track) return;
  const getScrollAmount = () => {
    const trackWidth = track.scrollWidth;
    return -(trackWidth - window.innerWidth + 160);
  };
  let tween = gsap.to(track, {
    x: getScrollAmount,
    ease: 'none',
    scrollTrigger: {
      trigger: pin,
      start: 'top top',
      end: () => `+=${track.scrollWidth}`,
      pin: true,
      scrub: 0.6,
      invalidateOnRefresh: true,
    }
  });
});

/* ---------- next-chapter link: image scale + text slide on scroll-in ---------- */
document.querySelectorAll('.next-chapter').forEach((nc) => {
  const img = nc.querySelector('.next-chapter__bg img');
  const inner = nc.querySelector('.next-chapter__inner');
  gsap.set(inner, { opacity: 0, y: 30 });
  if (img) gsap.set(img, { scale: 1.2 });
  ScrollTrigger.create({
    trigger: nc,
    start: 'top 75%',
    end: 'bottom 25%',
    onEnter: () => {
      gsap.to(inner, { opacity: 1, y: 0, duration: 1, ease: 'power3.out' });
      if (img) gsap.to(img, { scale: 1, duration: 1.6, ease: 'power3.out' });
    },
    onLeaveBack: () => {
      gsap.to(inner, { opacity: 0, y: 30, duration: 0.5 });
    }
  });
});

/* ---------- refresh ScrollTrigger once all images finish loading ---------- */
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
