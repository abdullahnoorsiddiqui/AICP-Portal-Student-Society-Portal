/* ==========================================================================
   HUD Layer: LoadingManager Boot Loader, Cursor Ring, XP Bar, Toasts
   ========================================================================== */

export async function initHUD({ page, coarse, diorama }) {
    if (page === 'landing') {
        await runBootLoader({ diorama });
        if (diorama) diorama.playLetterIntro();
    }

    if (!coarse) {
        initCustomCursor();
    }

    initFlashToasts();
    initXPBars();
}

function runBootLoader({ diorama }) {
    let alreadyBooted = false;
    try {
        alreadyBooted = sessionStorage.getItem('aicp_booted') === '1';
    } catch (e) {
        alreadyBooted = true;
    }
    if (alreadyBooted) return Promise.resolve();

    const loader = document.createElement('div');
    loader.className = 'hud-loader';
    loader.setAttribute('aria-hidden', 'true');
    loader.innerHTML = `
        <div class="hud-loader-half hud-loader-top"></div>
        <div class="hud-loader-half hud-loader-bottom"></div>
        <div class="hud-loader-center">
            <div class="hud-loader-meta">
                <span>AICP / DUET REGION</span>
                <span data-loader-pct>000%</span>
            </div>
            <div class="hud-loader-status">LOADING DIORAMA</div>
            <div class="hud-loader-track"><div class="hud-loader-bar"></div></div>
            <div class="hud-loader-skip">CLICK ANYWHERE TO SKIP</div>
        </div>
    `;
    document.body.appendChild(loader);
    try { sessionStorage.setItem('aicp_booted', '1'); } catch (e) {}

    return new Promise((resolve) => {
        const statusEl = loader.querySelector('.hud-loader-status');
        const pctEl = loader.querySelector('[data-loader-pct]');
        const barEl = loader.querySelector('.hud-loader-bar');
        const centerEl = loader.querySelector('.hud-loader-center');
        const topEl = loader.querySelector('.hud-loader-top');
        const bottomEl = loader.querySelector('.hud-loader-bottom');

        let done = false;
        const finish = () => {
            if (done) return;
            done = true;
            loader.remove();
            resolve();
        };

        if (window.ScrambleTextPlugin) {
            gsap.to(statusEl, {
                duration: 0.7,
                scrambleText: { text: 'AICP / DUET REGION', chars: '01<>/_', speed: 0.6 }
            });
        }

        const reveal = () => {
            if (done) return;
            gsap.to(barEl, { scaleX: 1, duration: 0.25 });
            if (pctEl) pctEl.textContent = '100%';
            statusEl.textContent = 'READY';
            const tl = gsap.timeline({ onComplete: finish });
            tl.to(centerEl, { opacity: 0, duration: 0.2 }, 0.1)
              .to(topEl, { yPercent: -100, duration: 0.5, ease: 'power3.inOut' }, 0.15)
              .to(bottomEl, { yPercent: 100, duration: 0.5, ease: 'power3.inOut' }, 0.15);
        };

        if (diorama && diorama.onAssetProgress) {
            diorama.onAssetProgress((pct, isComplete) => {
                gsap.to(barEl, { scaleX: Math.max(0.15, pct), duration: 0.2 });
                if (pctEl) pctEl.textContent = `${String(Math.round(pct * 100)).padStart(3, '0')}%`;
                if (isComplete) setTimeout(reveal, 220);
            });
        }

        // Safety cap: max 1.8s
        const timer = setTimeout(reveal, 1800);
        loader.addEventListener('click', () => {
            clearTimeout(timer);
            finish();
        }, { once: true });
    });
}

function initCustomCursor() {
    const cursor = document.getElementById('hudCursor');
    if (!cursor) return;
    const labelEl = cursor.querySelector('.hud-cursor-label');

    const qx = gsap.quickTo(cursor, 'x', { duration: 0.15, ease: 'power3.out' });
    const qy = gsap.quickTo(cursor, 'y', { duration: 0.15, ease: 'power3.out' });

    let visible = false;
    window.addEventListener('pointermove', (e) => {
        if (!visible) {
            visible = true;
            cursor.style.opacity = '1';
        }
        qx(e.clientX);
        qy(e.clientY);

        const target = e.target;
        if (target && target.closest('input, textarea, select')) {
            cursor.style.opacity = '0';
            return;
        }
        cursor.style.opacity = '1';

        const interactive = target && target.closest('a, button, .btn, .ch2-main-card, [data-cursor]');
        if (interactive) {
            cursor.classList.add('is-active');
            const customLabel = interactive.dataset.cursor || inferCursorLabel(interactive);
            if (customLabel && labelEl) {
                labelEl.textContent = customLabel;
                cursor.classList.add('has-label');
            } else {
                cursor.classList.remove('has-label');
            }
        } else {
            cursor.classList.remove('is-active', 'has-label');
        }
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
        cursor.style.opacity = '0';
        visible = false;
    });
}

function inferCursorLabel(el) {
    if (el.classList.contains('ch2-main-card')) return 'VIEW →';
    const href = (el.getAttribute('href') || '').toLowerCase();
    const txt = (el.textContent || '').trim().toLowerCase();
    if (href.includes('register') || txt.includes('join') || txt.includes('register')) return 'JOIN';
    if (href.includes('login') || txt.includes('log in')) return 'OPEN';
    if (el.tagName === 'A') return 'VIEW';
    if (el.tagName === 'BUTTON') return 'ACT';
    return '';
}

function initFlashToasts() {
    const flashes = document.querySelectorAll('.flash');
    if (!flashes.length) return;
    gsap.from(flashes, { y: -12, opacity: 0, duration: 0.4, stagger: 0.08, ease: 'power2.out' });
}

function initXPBars() {
    const bars = document.querySelectorAll('[data-xp]');
    bars.forEach((bar) => {
        const val = Math.max(0, Math.min(100, parseFloat(bar.dataset.xp) || 0));
        gsap.fromTo(
            bar,
            { width: '0%' },
            {
                width: `${val}%`,
                duration: 1.1,
                ease: 'power3.out',
                scrollTrigger: window.ScrollTrigger
                    ? { trigger: bar, start: 'top 90%', once: true }
                    : undefined
            }
        );
    });
}
