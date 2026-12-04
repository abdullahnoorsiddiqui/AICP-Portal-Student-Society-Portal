/* ==========================================================================
   Scroll Journey: 4-Chapter Diorama Timeline + Inner Page Reveals
   ========================================================================== */
import { pixelResolveHeading } from './pixel.js';

export function initJourney({ diorama, lenis, mobile }) {
    if (!window.ScrollTrigger) return;

    const track = document.getElementById('journey-track');
    const stage = document.getElementById('stage');
    const chapters = Array.from(document.querySelectorAll('.chapter-overlay'));
    const rail = document.getElementById('journeyProgressRail');
    const railFill = rail ? rail.querySelector('.journey-progress-fill') : null;

    if (!track || !stage || !chapters.length) return;

    if (mobile) {
        chapters.forEach((ch) => {
            ch.classList.add('is-active');
            gsap.from(ch, {
                y: 24,
                opacity: 0,
                duration: 0.65,
                ease: 'power2.out',
                scrollTrigger: { trigger: ch, start: 'top 85%', once: true }
            });
        });
        return;
    }

    // Desktop: 500vh pinned journey
    track.style.height = '500vh';
    if (rail) rail.classList.add('is-visible');

    // Set initial states: Chapter 1 visible, 2-4 hidden
    chapters.forEach((ch, idx) => {
        if (idx === 0) {
            gsap.set(ch, { autoAlpha: 1, y: 0 });
            ch.classList.add('is-active');
        } else {
            gsap.set(ch, { autoAlpha: 0, y: 0 });
            ch.classList.remove('is-active');
        }
    });

    let currentChapter = 0;
    let lastPulseBoundary = -1;

    function setActiveChapter(idx) {
        if (idx === currentChapter) return;
        currentChapter = idx;
        chapters.forEach((ch, i) => {
            ch.classList.toggle('is-active', i === idx);
        });

        // Trigger pixel-resolve heading on Chapter 03 & 04
        const pxHead = chapters[idx]?.querySelector('[data-pixel]');
        if (pxHead) pixelResolveHeading(pxHead);
    }

    // Master scrub timeline
    const tl = gsap.timeline({
        scrollTrigger: {
            trigger: track,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 1.2,
            pin: stage,
            onUpdate: (self) => {
                const p = self.progress;
                if (railFill) railFill.style.transform = `scaleY(${p})`;

                if (diorama) {
                    const vel = Math.abs(self.getVelocity());
                    diorama.boostPetals(1 + Math.min(2, vel / 900));
                }

                const chIdx = p < 0.24 ? 0 : p < 0.50 ? 1 : p < 0.76 ? 2 : 3;
                setActiveChapter(chIdx);

                // Pixelate pulse at chapter boundaries
                const boundary = p > 0.16 && p < 0.22 ? 1 : p > 0.46 && p < 0.52 ? 2 : p > 0.72 && p < 0.78 ? 3 : -1;
                if (boundary !== -1 && boundary !== lastPulseBoundary) {
                    lastPulseBoundary = boundary;
                    if (diorama) diorama.pulsePixelate(0.7);
                } else if (boundary === -1) {
                    lastPulseBoundary = -1;
                }
            }
        }
    });

    if (diorama) {
        const cs = diorama.camState;
        // 0.00 -> 0.25: Dolly through AICP letters to gate
        tl.to(cs, { z: -12, x: -1.5, y: 0.6, roll: 0.045, fov: 46, duration: 0.25, ease: 'none' }, 0)
          // 0.25 -> 0.50: Arrive at gate/stairs
          .to(cs, { z: -22, x: 0.8, y: 1.1, roll: -0.02, fov: 46, duration: 0.25, ease: 'none' }, 0.25)
          // 0.50 -> 0.75: Push between gate pillars, FOV punch + pixel arch scatter
          .to(cs, { z: -29, x: 0, y: 0.4, roll: 0, fov: 52, archScatter: 1, duration: 0.14, ease: 'none' }, 0.50)
          .to(cs, { fov: 46, duration: 0.11, ease: 'none' }, 0.64)
          // 0.75 -> 1.00: Close to building, AFTERGLOW
          .to(cs, { z: -33, x: 0, y: 0.8, afterglow: 1, duration: 0.25, ease: 'none' }, 0.75);
    }

    // Chapter 01 out -> Chapter 02 in (clean vertical alignment)
    tl.to(chapters[0], { autoAlpha: 0, y: -16, duration: 0.08 }, 0.16)
      .fromTo(chapters[1], { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.08 }, 0.25);

    const ch2Panel = chapters[1].querySelector('.ch2-main-card');
    const ch2Side = chapters[1].querySelectorAll('.ch2-side-card');
    if (ch2Panel) {
        tl.fromTo(ch2Panel, { x: 24, opacity: 0 }, { x: 0, opacity: 1, duration: 0.1 }, 0.25);
    }
    if (ch2Side.length) {
        tl.fromTo(ch2Side, { x: 20, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.04, duration: 0.1 }, 0.27);
    }

    // Chapter 02 out -> Chapter 03 in
    tl.to(chapters[1], { autoAlpha: 0, y: -16, duration: 0.07 }, 0.45)
      .fromTo(chapters[2], { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.08 }, 0.52);

    const ch3Cards = chapters[2].querySelectorAll('.ch3-event-card');
    if (ch3Cards.length) {
        tl.fromTo(ch3Cards, { y: 24, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.04, duration: 0.1 }, 0.54);
    }

    // Chapter 03 out -> Chapter 04 in
    tl.to(chapters[2], { autoAlpha: 0, y: -16, duration: 0.07 }, 0.71)
      .fromTo(chapters[3], { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.09 }, 0.77);

    const afterRing = chapters[3].querySelector('.afterglow-ring rect');
    if (afterRing) {
        tl.fromTo(afterRing, { strokeDashoffset: 600 }, { strokeDashoffset: 0, duration: 0.14 }, 0.82);
    }
}

export function initInnerScroll({ page }) {
    if (!window.ScrollTrigger) return;

    if (page === 'login' || page === 'register') {
        const panel = document.querySelector('[data-auth-panel]');
        if (panel) {
            gsap.from(panel, { y: 18, opacity: 0, duration: 0.5, ease: 'power2.out', clearProps: 'transform,opacity' });
        }
        return;
    }

    if (page === 'dashboard') {
        const activePanel = document.querySelector('.panel[style*="block"], .panel:not([style*="none"])');
        if (activePanel) {
            const cards = activePanel.querySelectorAll('.card');
            if (cards.length) {
                gsap.from(cards, { y: 12, opacity: 0, duration: 0.35, stagger: 0.04, ease: 'power2.out', clearProps: 'transform,opacity' });
            }
        }
        return;
    }

    if (page === 'top') {
        const cards = Array.from(document.querySelectorAll('[data-podium-rank]'));
        if (cards.length) {
            const order = [cards[1], cards[0], cards[2]].filter(Boolean);
            gsap.from(order, { y: 30, opacity: 0, duration: 0.6, stagger: 0.14, ease: 'back.out(1.4)', clearProps: 'transform,opacity' });
        }
    }

    const revealEls = document.querySelectorAll('[data-reveal]');
    if (revealEls.length) {
        ScrollTrigger.batch(revealEls, {
            start: 'top 90%',
            once: true,
            onEnter: (batch) => gsap.from(batch, { y: 20, opacity: 0, duration: 0.5, stagger: 0.05, ease: 'power2.out', clearProps: 'transform,opacity' })
        });
    }

    const staggerGroups = document.querySelectorAll('[data-reveal-stagger]');
    staggerGroups.forEach((group) => {
        if (!group.children.length) return;
        gsap.from(group.children, {
            y: 20,
            opacity: 0,
            duration: 0.5,
            stagger: 0.07,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: group, start: 'top 88%', once: true }
        });
    });
}
