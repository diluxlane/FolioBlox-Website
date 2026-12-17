(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var motion = !reduce && root.classList.contains('motion');
  var released = false;

  /* ---------- release: one step, after every start state is written ---------- */
  function release() {
    if (released) return;
    released = true;
    root.classList.add('ready');
    document.body.classList.remove('is-loading');
    var l = document.getElementById('loader');
    if (l) {
      l.classList.add('is-done');
      setTimeout(function () { l.hidden = true; }, 400);
    }
  }
  if (!motion) {
    root.classList.remove('motion');
    document.body.classList.remove('is-loading');
    var l0 = document.getElementById('loader');
    if (l0) l0.hidden = true;
  } else {
    /* safety: never leave the page held if anything below throws */
    setTimeout(release, 2500);
  }

  var hasGsap = !!window.gsap, hasST = !!window.ScrollTrigger, hasLenis = !!window.Lenis;
  if (hasGsap && hasST) gsap.registerPlugin(ScrollTrigger);

  /* ---------- smooth scroll ---------- */
  var lenis = null;
  if (hasLenis && motion) {
    lenis = new Lenis({ duration: 1.05, smoothWheel: true, wheelMultiplier: 1, touchMultiplier: 1.6, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); } });
    if (hasGsap && hasST) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  /* ---------- hero image scale (original: 1 -> 1.5 over the hero height) ---------- */
  var heroImg = document.querySelector('.hero__media img');
  if (heroImg && hasGsap && hasST && motion) {
    gsap.fromTo(heroImg, { scale: 1 }, {
      scale: 1.5, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true }
    });
  }

  /* ---------- trusted-by marquee: 50px/s, leftward, seamless ---------- */
  var track = document.getElementById('marquee');
  if (track) {
    var base = Array.prototype.slice.call(track.children);
    for (var c = 0; c < 3; c++) base.forEach(function (el) { track.appendChild(el.cloneNode(true)); });
    var setW = base.length * 240;
    if (hasGsap && motion) {
      gsap.set(track, { x: 0 });
      gsap.to(track, { x: -setW, duration: setW / 50, ease: 'none', repeat: -1 });
    } else {
      track.style.transform = 'translateX(0)';
    }
  }

  /* ---------- anchor scrolling through Lenis ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id === '#') return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      closeMenu();
      if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.1 });
      else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
  });

  /* ---------- credits card ---------- */
  var modal = document.getElementById('credits');
  var lastFocus = null;
  function openCredits(e) {
    if (e) e.preventDefault();
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (lenis) lenis.stop();
    var btn = modal.querySelector('.modal__close');
    if (btn) btn.focus();
  }
  function closeCredits() {
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lenis) lenis.start();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.querySelectorAll('[data-credits]').forEach(function (el) {
    el.addEventListener('click', openCredits);
  });
  modal.addEventListener('click', function (e) {
    if (e.target.hasAttribute('data-close')) closeCredits();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (!modal.hidden) closeCredits(); closeMenu(); }
  });

  /* ---------- mobile menu ---------- */
  var burger = document.querySelector('.burger');
  var menu = document.getElementById('menu');
  function closeMenu() {
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    burger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (lenis) lenis.start();
  }
  if (burger && menu) {
    burger.addEventListener('click', function () {
      var open = menu.hidden;
      menu.hidden = !open;
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
      if (lenis) open ? lenis.stop() : lenis.start();
    });
    menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeMenu); });
  }

  /* ---------- hold the page until start states exist, then release in one step ---------- */
  if (motion) {
    var heroImgEl = document.querySelector('.hero__media img');
    var waits = [];
    if (document.fonts && document.fonts.ready) waits.push(document.fonts.ready);
    if (heroImgEl && heroImgEl.decode) waits.push(heroImgEl.decode().catch(function () {}));
    if (waits.length) {
      Promise.all(waits).then(function () {
        requestAnimationFrame(function () { requestAnimationFrame(release); });
      }).catch(release);
    } else {
      requestAnimationFrame(release);
    }
  }

})();
