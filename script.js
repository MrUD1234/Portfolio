/**
 * Portfolio site script.
 * - Mobile navigation toggle.
 * - One-time cinematic opening introduction.
 */
'use strict';

(function () {
  initNavigation();
  initIntro();
})();

function initNavigation() {
  var toggle = document.querySelector('.nav__toggle');
  var menu = document.querySelector('#primary-nav');

  if (!toggle || !menu) {
    return;
  }

  var menuLinks = menu.querySelectorAll('a[href]');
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

    if (restoreFocus) {
      toggle.focus();
    }
  }

  function isMenuOpen() {
    return menu.classList.contains('is-open');
  }

  toggle.addEventListener('click', function () {
    if (isMenuOpen()) {
      closeMenu(false);
    } else {
      openMenu();
    }
  });

  menuLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      if (isMenuOpen()) {
        closeMenu(false);
      }
    });
  });

  if (wordmark) {
    wordmark.addEventListener('click', function () {
      if (isMenuOpen()) {
        closeMenu(false);
      }
    });
  }

  document.addEventListener('keydown', function (event) {
    if (!isMenuOpen()) {
      return;
    }

    if (event.key === 'Escape') {
      closeMenu(true);
      return;
    }

    if (event.key !== 'Tab') {
      return;
    }

    var focusable = [toggle].concat(Array.prototype.slice.call(menuLinks));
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
    if (desktopQuery.matches && isMenuOpen()) {
      closeMenu(false);
    }
  });
}

function initIntro() {
  var root = document.documentElement;
  var intro = document.getElementById('intro');
  var count = document.getElementById('intro-count');
  var beam = intro ? intro.querySelector('.intro__beam') : null;
  var sequenceLabel = document.getElementById('intro-seq');
  var skipEvents = ['wheel', 'touchstart', 'keydown', 'mousedown'];
  var timers = [];
  var frame = 0;
  var readyTimer = 0;
  var started = false;
  var resolved = false;
  var transitionStarted = false;
  var done = false;
  var lastStep = -1;
  var duration = 1450;

  function after(ms, fn) {
    timers.push(window.setTimeout(fn, ms));
  }

  function clearTimers() {
    timers.forEach(function (id) {
      window.clearTimeout(id);
    });
    timers = [];
  }

  function clearReadyTimer() {
    if (readyTimer) {
      window.clearTimeout(readyTimer);
      readyTimer = 0;
    }
  }

  function cancelFrame() {
    if (frame) {
      window.cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function pad(value) {
    return value < 10 ? '0' + value : String(value);
  }

  function setCount(value) {
    count.textContent = ('00' + Math.round(value)).slice(-3);
  }

  function setBeam(progress) {
    if (beam) {
      beam.style.transform = 'translateX(-50%) scaleY(' + progress.toFixed(4) + ')';
    }

    count.style.transform = 'translateY(' + (0.18 * (1 - progress)).toFixed(4) + 'em)';
  }

  function stepFor(value) {
    if (value >= 100) return 4;
    if (value >= 75) return 3;
    if (value >= 50) return 2;
    if (value >= 25) return 1;
    return 0;
  }

  function setSequenceStep(step) {
    if (!sequenceLabel || step === lastStep) {
      return;
    }

    lastStep = step;
    sequenceLabel.textContent = step === 4 ? 'SIGNAL LOCKED' : 'SEQUENCE / ' + pad(step + 1);
  }

  function cleanupListeners() {
    skipEvents.forEach(function (type) {
      window.removeEventListener(type, skip);
    });
  }

  function complete() {
    if (done) {
      return;
    }

    done = true;
    clearTimers();
    clearReadyTimer();
    cancelFrame();
    cleanupListeners();
    root.classList.remove(
      'intro-pending',
      'intro-counting',
      'intro-resolving',
      'intro-opening',
      'intro-fast',
      'intro-reveal'
    );
    root.classList.add('intro-complete');
  }

  function openDoors(fast) {
    if (done || transitionStarted) {
      return;
    }

    transitionStarted = true;
    clearTimers();

    if (fast) {
      root.classList.add('intro-fast');
    }

    root.classList.add('intro-resolving', 'intro-opening');
    intro.style.pointerEvents = 'none';

    after(fast ? 60 : 120, function () {
      root.classList.add('intro-reveal');
    });

    after(fast ? 900 : 2500, complete);
  }

  function finish(fast) {
    if (done || transitionStarted) {
      return;
    }

    transitionStarted = true;
    clearTimers();
    clearReadyTimer();
    cancelFrame();
    beginCounter();
    cancelFrame();

    setCount(100);
    setSequenceStep(4);
    setBeam(1);

    if (fast) {
      root.classList.add('intro-fast');
    }

    root.classList.add('intro-resolving', 'intro-opening', 'intro-reveal');
    intro.style.pointerEvents = 'none';

    after(fast ? 900 : 2500, complete);
  }

  function skip() {
    finish(true);
  }

  function resolve() {
    if (done || resolved) {
      return;
    }

    resolved = true;
    setCount(100);
    setSequenceStep(4);

    after(380, function () {
      root.classList.add('intro-resolving');
    });

    after(1000, function () {
      openDoors(false);
    });
  }

  function beginCounter() {
    if (started || done) {
      return;
    }

    started = true;
    clearReadyTimer();
    setCount(0);
    setBeam(0);
    setSequenceStep(0);
    root.classList.add('intro-counting');

    var startTime = window.performance && typeof window.performance.now === 'function'
      ? window.performance.now()
      : Date.now();
    var progress = 0;
    var shown = -1;

    function tick(now) {
      if (done || transitionStarted) {
        return;
      }

      var t = Math.min(1, (now - startTime) / duration);
      var wanted = 1 - Math.pow(1 - t, 2.2);

      progress += (wanted - progress) * 0.18;

      if (wanted >= 1 && progress > 0.995) {
        progress = 1;
      }

      setBeam(progress);

      var value = Math.round(progress * 100);

      if (value !== shown) {
        shown = value;
        setCount(value);
        setSequenceStep(stepFor(value));
      }

      if (progress < 1) {
        frame = window.requestAnimationFrame(tick);
      } else {
        frame = 0;
        resolve();
      }
    }

    frame = window.requestAnimationFrame(tick);
  }

  function startWhenReady() {
    if (!document.fonts || !document.fonts.ready || typeof document.fonts.ready.then !== 'function') {
      beginCounter();
      return;
    }

    if (document.fonts.status === 'loaded') {
      beginCounter();
      return;
    }

    document.fonts.ready.then(beginCounter, beginCounter);
    readyTimer = window.setTimeout(beginCounter, 1500);
  }

  if (!root.classList.contains('intro-pending') || !intro || !count || !beam) {
    complete();
    return;
  }

  try { sessionStorage.setItem('introSeen', '1'); } catch (e) {}

  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (reduceQuery && reduceQuery.matches) {
    complete();
    return;
  }

  if (reduceQuery && typeof reduceQuery.addEventListener === 'function') {
    reduceQuery.addEventListener('change', function (event) {
      if (event.matches) {
        complete();
      }
    });
  }

  skipEvents.forEach(function (type) {
    window.addEventListener(type, skip, { passive: true });
  });

  after(5200, cleanupListeners);
  startWhenReady();
}
