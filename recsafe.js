/* RecSafe case study — footer year, nav (when present), and lightweight reveal. */
(function () {
  'use strict';

  var year = document.getElementById('footer-year');
  if (year) {
    year.textContent = String(new Date().getFullYear());
  }

  var toggle = document.querySelector('.nav__toggle');
  var menu = document.querySelector('#primary-nav');

  if (toggle && menu) {
    var menuLinks = Array.prototype.slice.call(menu.querySelectorAll('a[href]'));
    var wordmark = document.querySelector('.nav__wordmark');
    var desktopQuery = window.matchMedia('(min-width: 64rem)');

    function openMenu() {
      menu.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Close menu');
      document.body.classList.add('nav-open');
    }

    function closeMenu(restoreFocus) {
      menu.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
      document.body.classList.remove('nav-open');
      if (restoreFocus) toggle.focus();
    }

    function isMenuOpen() {
      return menu.classList.contains('is-open');
    }

    toggle.addEventListener('click', function () {
      if (isMenuOpen()) closeMenu(false);
      else openMenu();
    });

    menuLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        if (isMenuOpen()) closeMenu(false);
      });
    });

    if (wordmark) {
      wordmark.addEventListener('click', function () {
        if (isMenuOpen()) closeMenu(false);
      });
    }

    document.addEventListener('keydown', function (event) {
      if (!isMenuOpen()) return;
      if (event.key === 'Escape') {
        closeMenu(true);
        return;
      }
      if (event.key !== 'Tab') return;
      var focusable = [toggle].concat(menuLinks);
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (desktopQuery.matches && isMenuOpen()) closeMenu(false);
    });
  }

  initReveal();

  function initReveal() {
    var items = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
    if (!items.length) return;

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    document.documentElement.classList.add('reveal-ready');

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

    items.forEach(function (el) { observer.observe(el); });
  }
})();
