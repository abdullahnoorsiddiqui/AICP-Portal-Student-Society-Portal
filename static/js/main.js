/* ==========================================================================
   AICP Society Portal — v3 Animation Entry Point (GSAP + Three.js + Lenis)
   ========================================================================== */

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = window.matchMedia('(pointer: coarse)').matches;
const lowPower = (navigator.hardwareConcurrency || 4) <= 4 || coarse;
const mobile = window.innerWidth <= 700;
const page = document.body.dataset.page || 'default';

if (window.gsap) {
    const plugins = [
        window.ScrollTrigger,
        window.SplitText,
        window.ScrambleTextPlugin,
        window.Flip
    ].filter(Boolean);
    if (plugins.length) gsap.registerPlugin(...plugins);
}

let lenis = null;

async function boot() {
    document.documentElement.classList.add('js-anim');

    if (reduce || !window.gsap) {
        document.documentElement.classList.add('reduce-motion');
        return;
    }

    // Lenis smooth scroll (desktop only, off on /dashboard and touch)
    if (window.Lenis && !coarse && page !== 'dashboard') {
        lenis = new Lenis({ lerp: 0.08, smoothWheel: true });
        if (window.ScrollTrigger) {
            lenis.on('scroll', ScrollTrigger.update);
        }
        gsap.ticker.add((t) => lenis.raf(t * 1000));
        gsap.ticker.lagSmoothing(0);
    }

    try {
        const { initHUD } = await import('./hud.js');
        const { initText } = await import('./text.js');
        const { initIcons } = await import('./icons.js');
        const { initPixelPageTransition } = await import('./pixel.js');

        let webgl = false;
        try {
            const c = document.createElement('canvas');
            webgl = !!(c.getContext('webgl2') || c.getContext('webgl'));
        } catch (e) {
            webgl = false;
        }

        let diorama = null;
        if (webgl && page !== 'dashboard') {
            const { initDiorama } = await import('./diorama.js');
            diorama = initDiorama({ page, lowPower, coarse, mobile });
        }

        // Boot loader tracks real diorama asset progress if present
        await initHUD({ page, coarse, diorama, lenis });

        initText({ page });
        initIcons({ coarse });

        if (!mobile) {
            initPixelPageTransition({ diorama });
        }

        if (page === 'landing') {
            const { initJourney } = await import('./journey.js');
            initJourney({ diorama, lenis, mobile });
        } else {
            const { initInnerScroll } = await import('./journey.js');
            initInnerScroll({ page });
        }

        if (window.ScrollTrigger) {
            ScrollTrigger.refresh();
            window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
        }
    } catch (err) {
        console.warn('[AICP v3] Non-fatal init error:', err);
    }
}

if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(boot);
} else {
    window.addEventListener('DOMContentLoaded', boot);
}
