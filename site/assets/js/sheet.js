import { stepIndex } from './gallery.js';

/**
 * The memory card: a bottom sheet on phones, a side panel on desktop.
 * Each photo has its own caption (the user's note paired with that image).
 */
export function createMemorySheet({ el, onClose }) {
  const $ = (sel) => el.querySelector(sel);
  const titleEl = $('#sheet-title');
  const dateEl = $('#sheet-date');
  const noteEl = $('#sheet-note');
  const countEl = $('#sheet-count');
  const dotsEl = $('#sheet-dots');
  const img = $('#sheet-photo');
  const fallback = $('#sheet-fallback');
  const prevBtn = $('#sheet-prev');
  const nextBtn = $('#sheet-next');
  const closeBtn = $('#sheet-close');
  const topEl = el.querySelector('.sheet__top');
  const galleryEl = el.querySelector('.sheet__gallery');

  let slides = [];
  let index = 0;
  let trigger = null;
  let openFlag = false;
  let closeTimer = 0;
  let dotButtons = [];

  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function syncDots() {
    dotButtons.forEach((dot, i) => {
      dot.classList.toggle('is-current', i === index);
      if (i === index) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  }

  function showSlide(next) {
    if (slides.length === 0) return;
    index = stepIndex(next, 0, slides.length);
    const photo = slides[index];
    el.classList.remove('is-photo-broken');
    fallback.hidden = true;
    img.src = photo.src;
    img.alt = photo.alt;
    noteEl.textContent = photo.caption;
    countEl.textContent = `${index + 1} / ${slides.length}`;
    const single = slides.length <= 1;
    prevBtn.hidden = single;
    nextBtn.hidden = single;
    dotsEl.hidden = single;
    syncDots();
  }

  function buildDots() {
    dotsEl.replaceChildren();
    dotButtons = slides.map((_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sheet__dot';
      b.setAttribute('aria-label', `第 ${i + 1} 张照片`);
      b.addEventListener('click', () => showSlide(i));
      dotsEl.appendChild(b);
      return b;
    });
  }

  function open({ city, spot, trigger: triggerEl }) {
    window.clearTimeout(closeTimer);
    trigger = triggerEl || null;
    slides = spot.photos || [];
    index = 0;

    titleEl.textContent = spot.name;
    const dateText = [city?.name, spot.dateLabel].filter(Boolean).join(' · ');
    dateEl.textContent = dateText;
    dateEl.hidden = !dateText;

    buildDots();
    showSlide(0);

    el.hidden = false;
    el.scrollTop = 0;
    void el.offsetWidth;
    el.classList.add('is-open');
    openFlag = true;
    requestAnimationFrame(() => {
      if (openFlag) closeBtn.focus({ preventScroll: true });
    });
  }

  function close() {
    if (!openFlag) return;
    openFlag = false;
    el.classList.remove('is-open');
    const wait = reduceMotion() ? 0 : 300;
    closeTimer = window.setTimeout(() => {
      if (!openFlag) el.hidden = true;
    }, wait);
    if (trigger && document.contains(trigger)) {
      try { trigger.focus({ preventScroll: true }); } catch { /* ignore */ }
    }
    if (typeof onClose === 'function') onClose();
  }

  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', () => showSlide(index - 1));
  nextBtn.addEventListener('click', () => showSlide(index + 1));

  img.addEventListener('error', () => {
    el.classList.add('is-photo-broken');
    fallback.hidden = false;
  });
  img.addEventListener('load', () => {
    el.classList.remove('is-photo-broken');
    fallback.hidden = true;
  });

  function onKeydown(event) {
    if (!openFlag) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      showSlide(index + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showSlide(index - 1);
    }
  }
  document.addEventListener('keydown', onKeydown);

  // Swipe left/right on the photo to flip through the gallery.
  let swipe = null;
  galleryEl.addEventListener('pointerdown', (event) => {
    if (event.target.closest('button')) return;
    swipe = { x: event.clientX, y: event.clientY, id: event.pointerId };
  });
  galleryEl.addEventListener('pointerup', (event) => {
    if (!swipe || swipe.id !== event.pointerId) { swipe = null; return; }
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) {
      showSlide(index + (dx < 0 ? 1 : -1));
    }
  });
  galleryEl.addEventListener('pointercancel', () => { swipe = null; });

  // Pull the top of the sheet down to close it (phone-friendly).
  let pull = null;
  topEl.addEventListener('pointerdown', (event) => {
    if (event.target.closest('button')) return;
    pull = { y: event.clientY, id: event.pointerId };
  });
  window.addEventListener('pointerup', (event) => {
    if (!pull || pull.id !== event.pointerId) return;
    const dy = event.clientY - pull.y;
    pull = null;
    if (openFlag && dy > 70) close();
  });
  window.addEventListener('pointercancel', () => { pull = null; });

  return { open, close, isOpen: () => openFlag };
}
