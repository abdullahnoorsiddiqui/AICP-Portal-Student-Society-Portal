/* ==========================================================================
   Typography Animations: SplitText, ScrambleTextPlugin, Counters
   ========================================================================== */

export function initText({ page }) {
    initCharCascade();
    initLineMaskRise(page);
    initWordScrub();
    initScrambleLabels();
    initCounters();
}

function initCharCascade() {
    if (!window.SplitText) return;
    const targets = document.querySelectorAll('[data-split="chars"]');
    targets.forEach((el) => {
        if (el.closest('input, textarea, select, .flash, table')) return;
        const split = SplitText.create(el, { type: 'chars' });
        gsap.from(split.chars, {
            y: -56,
            rotationX: -90,
            opacity: 0,
            transformOrigin: '50% 100%',
            stagger: 0.04,
            duration: 0.75,
            ease: 'back.out(1.6)'
        });
    });
}

function initLineMaskRise(page) {
    if (!window.SplitText) return;
    const targets = document.querySelectorAll('[data-split="lines"]');
    targets.forEach((el) => {
        if (el.closest('input, textarea, select, .flash, table')) return;

        const isAboveFold = el.closest('.hero, .section-header');
        SplitText.create(el, {
            type: 'lines',
            mask: 'lines',
            autoSplit: true,
            onSplit(self) {
                const animConfig = {
                    yPercent: 110,
                    duration: 0.9,
                    stagger: 0.08,
                    ease: 'power4.out'
                };
                if (!isAboveFold && window.ScrollTrigger && page !== 'dashboard') {
                    animConfig.scrollTrigger = {
                        trigger: el,
                        start: 'top 88%',
                        once: true
                    };
                }
                return gsap.from(self.lines, animConfig);
            }
        });
    });
}

function initWordScrub() {
    if (!window.SplitText || !window.ScrollTrigger) return;
    const targets = document.querySelectorAll('[data-split="words-scrub"]');
    targets.forEach((el) => {
        const split = SplitText.create(el, { type: 'words' });
        gsap.fromTo(
            split.words,
            { opacity: 0.15 },
            {
                opacity: 1,
                stagger: 0.04,
                ease: 'none',
                scrollTrigger: {
                    trigger: el.closest('[data-pin]') || el,
                    start: 'top 75%',
                    end: 'bottom 45%',
                    scrub: true
                }
            }
        );
    });
}

function initScrambleLabels() {
    if (!window.ScrambleTextPlugin) return;
    const targets = document.querySelectorAll('[data-scramble]');
    targets.forEach((el) => {
        const finalText = el.dataset.scramble || el.textContent.trim();
        const isHero = !!el.closest('.hero');
        const cfg = {
            duration: 1.0,
            scrambleText: {
                text: finalText,
                chars: '01<>/_',
                speed: 0.5
            }
        };
        if (!isHero && window.ScrollTrigger) {
            cfg.scrollTrigger = {
                trigger: el,
                start: 'top 90%',
                once: true
            };
        }
        gsap.to(el, cfg);
    });
}

function initCounters() {
    const targets = document.querySelectorAll('[data-count]');
    targets.forEach((el) => {
        const raw = parseFloat(el.dataset.count);
        if (Number.isNaN(raw)) return;
        const isInt = Number.isInteger(raw);
        const obj = { val: 0 };

        const cfg = {
            val: raw,
            duration: 1.6,
            ease: 'power2.out',
            snap: isInt ? { val: 1 } : undefined,
            onUpdate() {
                el.textContent = isInt
                    ? Math.round(obj.val).toLocaleString()
                    : obj.val.toFixed(1);
            }
        };

        if (window.ScrollTrigger) {
            cfg.scrollTrigger = {
                trigger: el,
                start: 'top 90%',
                once: true
            };
        }
        gsap.to(obj, cfg);
    });
}
