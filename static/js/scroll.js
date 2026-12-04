/* ==========================================================================
   ScrollTrigger & Page Choreography
   ========================================================================== */

export function initScroll({ page }) {
    if (!window.ScrollTrigger) return;

    initGenericReveals();

    if (page === 'landing') {
        initLandingScroll();
    } else if (page === 'login' || page === 'register') {
        initAuthEntrance();
    } else if (page === 'events') {
        initEventsTimeline();
    } else if (page === 'top') {
        initLeaderboardPodium();
    } else if (page === 'dashboard') {
        initDashboardStagger();
    }
}

function initGenericReveals() {
    const revealEls = document.querySelectorAll('[data-reveal]');
    if (revealEls.length) {
        ScrollTrigger.batch(revealEls, {
            start: 'top 90%',
            once: true,
            onEnter: (batch) => {
                gsap.from(batch, {
                    y: 20,
                    opacity: 0,
                    duration: 0.55,
                    stagger: 0.05,
                    ease: 'power2.out',
                    clearProps: 'transform,opacity'
                });
            }
        });
    }

    const staggerGroups = document.querySelectorAll('[data-reveal-stagger]');
    staggerGroups.forEach((group) => {
        const items = group.children;
        if (!items.length) return;
        gsap.from(items, {
            y: 22,
            opacity: 0,
            duration: 0.55,
            stagger: 0.08,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
                trigger: group,
                start: 'top 88%',
                once: true
            }
        });
    });

    const parallaxEls = document.querySelectorAll('[data-parallax]');
    parallaxEls.forEach((el) => {
        const speed = parseFloat(el.dataset.parallax) || 0.15;
        gsap.to(el, {
            yPercent: speed * 100,
            ease: 'none',
            scrollTrigger: {
                trigger: el.parentElement || el,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true
            }
        });
    });
}

function initLandingScroll() {
    const mm = gsap.matchMedia();

    // Desktop-only pins & horizontal track
    mm.add('(min-width: 900px)', () => {
        const aboutPin = document.querySelector('[data-pin="about"]');
        if (aboutPin) {
            ScrollTrigger.create({
                trigger: aboutPin,
                start: 'top 18%',
                end: '+=240',
                pin: true,
                pinSpacing: true
            });
        }

        const hSection = document.querySelector('[data-pin="horizontal"]');
        if (hSection) {
            const track = hSection.querySelector('.hscroll-track');
            if (track) {
                hSection.classList.add('is-pinned');
                const getDist = () => Math.max(0, track.scrollWidth - hSection.clientWidth + 24);
                gsap.to(track, {
                    x: () => -getDist(),
                    ease: 'none',
                    scrollTrigger: {
                        trigger: hSection,
                        start: 'top 16%',
                        end: () => `+=${Math.max(400, getDist())}`,
                        pin: true,
                        scrub: 1,
                        invalidateOnRefresh: true
                    }
                });
            }
        }
    });

    // Campus photo clip-path reveal
    const campus = document.querySelector('.campus-showcase');
    if (campus) {
        gsap.fromTo(
            campus,
            { clipPath: 'inset(12% 0% 12% 0%)' },
            {
                clipPath: 'inset(0% 0% 0% 0%)',
                duration: 0.9,
                ease: 'power3.out',
                scrollTrigger: {
                    trigger: campus,
                    start: 'top 85%',
                    once: true
                }
            }
        );
    }

    // CTA gather gesture on network
    const cta = document.querySelector('[data-cta-gather]');
    if (cta) {
        ScrollTrigger.create({
            trigger: cta,
            start: 'top 80%',
            onEnter: () => window.__AICP_SCENE__ && window.__AICP_SCENE__.setGather(0.85),
            onLeaveBack: () => window.__AICP_SCENE__ && window.__AICP_SCENE__.setGather(0)
        });
    }
}

function initAuthEntrance() {
    const panel = document.querySelector('[data-auth-panel]');
    if (!panel) return;
    gsap.from(panel, {
        y: 18,
        opacity: 0,
        duration: 0.5,
        ease: 'power2.out',
        clearProps: 'transform,opacity'
    });
}

function initEventsTimeline() {
    const line = document.querySelector('.events-timeline-line');
    if (line) {
        gsap.from(line, {
            scaleY: 0,
            ease: 'none',
            scrollTrigger: {
                trigger: '.events-list-wrap',
                start: 'top 80%',
                end: 'bottom 70%',
                scrub: true
            }
        });
    }

    const ring = document.querySelector('.event-node-ring');
    if (ring) {
        gsap.to(ring, {
            scale: 1.55,
            opacity: 0,
            duration: 1.4,
            repeat: -1,
            ease: 'power2.out'
        });
    }

    const mm = gsap.matchMedia();
    mm.add('(min-width: 900px)', () => {
        const cards = document.querySelectorAll('.event-card-item');
        cards.forEach((card, i) => {
            gsap.from(card, {
                x: i % 2 === 0 ? -24 : 24,
                opacity: 0,
                duration: 0.55,
                ease: 'power2.out',
                clearProps: 'transform,opacity',
                scrollTrigger: {
                    trigger: card,
                    start: 'top 88%',
                    once: true
                }
            });
        });
    });
}

function initLeaderboardPodium() {
    const cards = Array.from(document.querySelectorAll('[data-podium-rank]'));
    if (!cards.length) return;

    const first3 = cards.slice(0, 3);
    // Order: 2nd, 1st, 3rd
    const order = [first3[1], first3[0], first3[2]].filter(Boolean);
    gsap.from(order, {
        y: 32,
        opacity: 0,
        duration: 0.65,
        stagger: 0.14,
        ease: 'back.out(1.4)',
        clearProps: 'transform,opacity'
    });

    const rest = cards.slice(3);
    if (rest.length) {
        gsap.from(rest, {
            y: 16,
            opacity: 0,
            duration: 0.45,
            stagger: 0.05,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            delay: 0.35
        });
    }
}

function initDashboardStagger() {
    const activePanel = document.querySelector('.panel[style*="block"], .panel:not([style*="none"])');
    if (!activePanel) return;
    const cards = activePanel.querySelectorAll('.card');
    if (!cards.length) return;
    gsap.from(cards, {
        y: 12,
        opacity: 0,
        duration: 0.4,
        stagger: 0.04,
        ease: 'power2.out',
        clearProps: 'transform,opacity'
    });
}
