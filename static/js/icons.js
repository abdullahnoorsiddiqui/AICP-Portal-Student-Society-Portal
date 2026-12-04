/* ==========================================================================
   Icon Illustrations (.illo) + Magnetic Buttons & Card Tilt
   ========================================================================== */

export function initIcons({ coarse }) {
    initMagneticButtons();
    initCardTilt();

    const illos = document.querySelectorAll('.illo');
    if (!illos.length || !window.gsap) return;

    illos.forEach((el) => {
        const img = el.querySelector('img');
        const shadow = el.querySelector('.illo-shadow');
        if (!img) return;

        // Scroll entrance
        if (window.ScrollTrigger) {
            gsap.from(el, {
                rotationY: -35,
                y: 28,
                opacity: 0,
                duration: 0.7,
                ease: 'back.out(1.4)',
                clearProps: 'transform,opacity',
                scrollTrigger: { trigger: el, start: 'top 92%', once: true }
            });
        }

        // Idle float (random phase)
        gsap.to(img, {
            y: -5,
            duration: 1.75 + Math.random() * 0.6,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
            delay: Math.random() * 1.5
        });

        if (coarse) return;

        const qrx = gsap.quickTo(img, 'rotationX', { duration: 0.25, ease: 'power2.out' });
        const qry = gsap.quickTo(img, 'rotationY', { duration: 0.25, ease: 'power2.out' });
        const qsx = shadow ? gsap.quickTo(shadow, 'x', { duration: 0.25, ease: 'power2.out' }) : null;
        const qsy = shadow ? gsap.quickTo(shadow, 'y', { duration: 0.25, ease: 'power2.out' }) : null;

        el.addEventListener('pointermove', (e) => {
            const r = el.getBoundingClientRect();
            const nx = (e.clientX - r.left) / r.width - 0.5;
            const ny = (e.clientY - r.top) / r.height - 0.5;
            qry(nx * 28); // max 14deg
            qrx(-ny * 28);
            img.style.transform = 'translateZ(20px)';
            if (qsx && qsy) {
                qsx(-nx * 14);
                qsy(-ny * 14);
            }
        });

        el.addEventListener('pointerleave', () => {
            qrx(0);
            qry(0);
            img.style.transform = '';
            if (qsx && qsy) {
                qsx(0);
                qsy(0);
            }
        });
    });
}

function initMagneticButtons() {
    const btns = document.querySelectorAll('.btn.gold, .btn.primary, [data-magnetic]');
    btns.forEach((btn) => {
        const qx = gsap.quickTo(btn, 'x', { duration: 0.25, ease: 'power2.out' });
        const qy = gsap.quickTo(btn, 'y', { duration: 0.25, ease: 'power2.out' });
        btn.addEventListener('pointermove', (e) => {
            const r = btn.getBoundingClientRect();
            const dx = ((e.clientX - r.left) / r.width - 0.5) * 14;
            const dy = ((e.clientY - r.top) / r.height - 0.5) * 14;
            qx(Math.max(-8, Math.min(8, dx)));
            qy(Math.max(-8, Math.min(8, dy)));
        });
        btn.addEventListener('pointerleave', () => {
            qx(0);
            qy(0);
        });
    });
}

function initCardTilt() {
    const cards = document.querySelectorAll('.ch3-event-card, [data-tilt]');
    cards.forEach((card) => {
        card.style.transformStyle = 'preserve-3d';
        const qrx = gsap.quickTo(card, 'rotationX', { duration: 0.3, ease: 'power2.out' });
        const qry = gsap.quickTo(card, 'rotationY', { duration: 0.3, ease: 'power2.out' });
        card.addEventListener('pointermove', (e) => {
            const r = card.getBoundingClientRect();
            const nx = (e.clientX - r.left) / r.width - 0.5;
            const ny = (e.clientY - r.top) / r.height - 0.5;
            qry(nx * 10); // max 5deg
            qrx(-ny * 10);
        });
        card.addEventListener('pointerleave', () => {
            qrx(0);
            qry(0);
        });
    });
}
