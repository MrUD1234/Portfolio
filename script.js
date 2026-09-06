document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', () => {
    const hamburger = document.querySelector('.hamburger');
    const body = document.body;

    const closeNav = () => {
        body.classList.remove('nav-open');
        if (hamburger) hamburger.setAttribute('aria-expanded', 'false');
    };

    if (hamburger) {
        hamburger.addEventListener('click', () => {
            const open = body.classList.toggle('nav-open');
            hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && body.classList.contains('nav-open')) {
            closeNav();
            if (hamburger) hamburger.focus();
        }
    });

    // Close menu when a link is clicked
    const navLinks = document.querySelectorAll('.main-nav a');
    navLinks.forEach(link => {
        link.addEventListener('click', closeNav);
    });

    // Reveal-on-scroll for the Selected Work section
    const revealElements = document.querySelectorAll('.reveal');

    if ('IntersectionObserver' in window) {
        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -8% 0px' });

        revealElements.forEach(el => revealObserver.observe(el));
    } else {
        revealElements.forEach(el => el.classList.add('is-visible'));
    }
});
