/* =================================================================
   script.js - Interactividad y Animaciones (Galería Dulce Tentación)
   ================================================================= */

/* Helpers */
const qs = (sel, ctx=document) => ctx.querySelector(sel);
const qsa = (sel, ctx=document) => Array.from((ctx||document).querySelectorAll(sel));

/* DOM */
const grid = qs('#grid');
const cards = () => qsa('.card');
const startTourBtn = qs('#start-tour');
const lightbox = qs('#lightbox');
const lbImg = qs('.lb-img');
const lbTitle = qs('.lb-title');
const lbPrice = qs('.lb-price');
const lbClose = qs('.lb-close');
const lbNext = qs('.lb-next');
const lbPrev = qs('.lb-prev');
const confettiCanvas = qs('#confetti-canvas');

let visibleCards = [];
let currentIndex = 0;
let tourInterval = null;
let tourRunning = false;

/* -----------------------------
   Init lazy-loading images
   ----------------------------- */
function initLazy(){
  const imgs = qsa('.lazy-img');
  if('IntersectionObserver' in window){
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(e => {
        if(e.isIntersecting){
          const img = e.target;
          const src = img.dataset.src;
          if(src){
            img.src = src;
            img.onload = () => { img.classList.add('loaded') }
          }
          obs.unobserve(img);
        }
      });
    }, { rootMargin: '200px 0px' });
    imgs.forEach(i => io.observe(i));
  } else {
    // fallback: load all
    imgs.forEach(i => { i.src = i.dataset.src; i.classList.add('loaded') });
  }
}

/* -----------------------------
   In-view animation for cards
   ----------------------------- */
function initInView(){
  if(!('IntersectionObserver' in window)) {
    // show all if not supported
    cards().forEach(c => c.classList.add('inview'));
    return;
  }
  const io = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry, idx) => {
      if(entry.isIntersecting){
        setTimeout(()=> entry.target.classList.add('inview'), 60 * (Array.from(cards()).indexOf(entry.target) % 8));
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  cards().forEach(c=> io.observe(c));
}

/* -----------------------------
   3D tilt effect on mousemove
   ----------------------------- */
function initTilt(){
  cards().forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const cx = rect.left + rect.width/2;
      const cy = rect.top + rect.height/2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const tiltX = (dy / rect.height) * -8; // rotateX
      const tiltY = (dx / rect.width) * 10;  // rotateY
      card.style.transform = `perspective(900px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) translateY(-6px) scale(1.02)`;
    });
    card.addEventListener('mouseleave', ()=> {
      card.style.transform = '';
    });
    // keyboard open via Enter/Space
    card.addEventListener('keydown', (e) => {
      if(e.key === 'Enter' || e.key === ' '){
        e.preventDefault();
        openLightboxByCard(card);
      }
    });
    // click opens
    card.addEventListener('click', (e) => {
      // avoid if clicking interactive child (none here)
      openLightboxByCard(card);
    });
  });
}

/* -----------------------------
   Lightbox: open/close/next/prev
   ----------------------------- */
function refreshVisible(){
  visibleCards = cards().filter(c => window.getComputedStyle(c).display !== 'none');
}

function openLightbox(index){
  refreshVisible();
  currentIndex = index;
  const node = visibleCards[currentIndex];
  if(!node) return;
  const img = node.querySelector('img');
  lbImg.src = img.dataset.src || img.src;
  lbImg.alt = img.alt || '';
  lbTitle.textContent = node.dataset.name || node.querySelector('.cake-name')?.textContent || '';
  lbPrice.textContent = `$${node.dataset.price || ''}`;
  lightbox.classList.add('open');
  lightbox.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function openLightboxByCard(card){
  refreshVisible();
  const idx = visibleCards.indexOf(card);
  if(idx >= 0) openLightbox(idx);
}

function closeLightbox(){
  lightbox.classList.remove('open');
  lightbox.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

function nextLightbox(){
  refreshVisible();
  if(visibleCards.length === 0) return;
  currentIndex = (currentIndex + 1) % visibleCards.length;
  openLightbox(currentIndex);
}
function prevLightbox(){
  refreshVisible();
  if(visibleCards.length === 0) return;
  currentIndex = (currentIndex - 1 + visibleCards.length) % visibleCards.length;
  openLightbox(currentIndex);
}

/* bind lightbox controls and keyboard */
function initLightbox(){
  qs('.lb-close').addEventListener('click', closeLightbox);
  qs('.lb-next').addEventListener('click', nextLightbox);
  qs('.lb-prev').addEventListener('click', prevLightbox);
  lightbox.addEventListener('click', (e) => {
    if(e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if(lightbox.classList.contains('open')){
      if(e.key === 'ArrowRight') nextLightbox();
      if(e.key === 'ArrowLeft') prevLightbox();
      if(e.key === 'Escape') closeLightbox();
    }
  });
}


/* -----------------------------
   Confetti pastel (canvas)
   ----------------------------- */
function initConfetti(){
  const canvas = confettiCanvas;
  if(!canvas) return;
  const ctx = canvas.getContext('2d');
  let w = canvas.width = innerWidth;
  let h = canvas.height = innerHeight;
  const pieces = [];
  const palette = ['#ffd7e0','#fff0d9','#ffb6d5','#ffd57a','#ffeef6','#fcefe6'];

  const rand = (a,b) => Math.random()*(b-a)+a;

  function createPiece(){
    return {
      x: rand(0,w),
      y: rand(-h,0),
      r: rand(4,14),
      vx: rand(-0.4,0.4),
      vy: rand(0.3,1.6),
      rot: rand(0,Math.PI*2),
      vrot: rand(-0.03,0.03),
      color: palette[Math.floor(rand(0,palette.length))]
    }
  }

  for(let i=0;i<80;i++) pieces.push(createPiece());

  function resize(){ w = canvas.width = innerWidth; h = canvas.height = innerHeight; }
  addEventListener('resize', resize);

  function draw(){
    ctx.clearRect(0,0,w,h);
    for(let p of pieces){
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      ctx.save();
      ctx.translate(p.x,p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      // small rounded rectangle for confetti
      const rw = p.r * 1.4;
      const rh = p.r * 0.8;
      roundRect(ctx, -rw/2, -rh/2, rw, rh, Math.min(3, p.r/2));
      ctx.fill();
      ctx.restore();
      if(p.y > h + 30) {
        Object.assign(p, createPiece(), { y: rand(-200, -20) });
      }
    }
    requestAnimationFrame(draw);
  }

  function roundRect(ctx, x, y, w, h, r){
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  requestAnimationFrame(draw);
}

/* -----------------------------
   Small decorative floating elements (optionally)
   ----------------------------- */
// (not required here; canvas confetti suffices)

/* -----------------------------
   Init everything
   ----------------------------- */
function init(){
  initLazy();
  initInView();
  initTilt();
  initLightbox();
  initConfetti();

  // expose refresh
  refreshVisible();

  // small accessibility: focus outlines on keyboard navigation
  document.addEventListener('keydown', (e) => {
    if(e.key === 'Tab') document.body.classList.add('user-tabbed');
  });

  // Prevent accidental dragging
  document.addEventListener('dragstart', e => e.preventDefault());
}

/* Run on DOM ready */
document.addEventListener('DOMContentLoaded', init);
