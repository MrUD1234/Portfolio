/* Section 02 — Selected Work: restrained viewport reveal. */
(function () {
  'use strict';

  var section = document.querySelector('.work');
  if (!section) return;

  var projects = Array.prototype.slice.call(section.querySelectorAll('.project'));
  if (!projects.length) return;

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function showAll() {
    projects.forEach(function (project) {
      project.classList.add('is-visible');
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

  projects.forEach(function (project) {
    observer.observe(project);
  });
})();
