/* Section 04 — Services: restrained viewport reveals. */
(function () {
  'use strict';

  var section = document.querySelector('.services');
  if (!section) return;

  var items = Array.prototype.slice.call(section.querySelectorAll('.services__reveal'));
  if (!items.length) return;

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function showAll() {
    items.forEach(function (item) {
      item.classList.add('is-visible');
    });
  }

  if (reduceMotion || !('IntersectionObserver' in window)) {
    showAll();
    return;
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -8% 0px'
  });

  items.forEach(function (item) {
    observer.observe(item);
  });
})();
