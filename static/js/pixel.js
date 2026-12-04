/* ==========================================================================
   Pixel Effects: Post-Processing Shaders, Pixel-Resolve Headings, Page Veil
   ========================================================================== */

export const PixelateShader = {
    uniforms: {
        tDiffuse: { value: null },
        uAmount: { value: 0.0 },
        uRes: { value: { x: 1280, y: 720, set(w, h) { this.x = w; this.y = h; } } }
    },
    vertexShader: `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float uAmount;
        uniform vec2 uRes;
        varying vec2 vUv;
        void main() {
            float cells = mix(uRes.x, 28.0, pow(uAmount, 0.6));
            vec2 grid = vec2(cells, cells * uRes.y / max(uRes.x, 1.0));
            vec2 uv = (floor(vUv * grid) + 0.5) / grid;
            vec4 c = texture2D(tDiffuse, mix(vUv, uv, step(0.001, uAmount)));
            gl_FragColor = c;
        }
    `
};

export const VignetteGrainShader = {
    uniforms: {
        tDiffuse: { value: null },
        uGrain: { value: 0.04 },
        uVignette: { value: 0.35 }
    },
    vertexShader: `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float uGrain;
        uniform float uVignette;
        varying vec2 vUv;
        float rand(vec2 co) {
            return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
        }
        void main() {
            vec4 c = texture2D(tDiffuse, vUv);
            float d = distance(vUv, vec2(0.5));
            c.rgb *= smoothstep(0.88, 0.32, d * (1.0 + uVignette * 0.45));
            c.rgb += (rand(vUv) - 0.5) * uGrain;
            gl_FragColor = c;
        }
    `
};

export function pixelResolveHeading(el) {
    if (!el || el.dataset.pixelResolved === '1') return;
    el.dataset.pixelResolved = '1';

    const text = el.textContent.trim();
    if (!text) return;

    const rect = el.getBoundingClientRect();
    const w = Math.max(240, Math.ceil(rect.width || 480));
    const h = Math.max(56, Math.ceil(rect.height || 80));

    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');

    const vis = document.createElement('canvas');
    vis.width = w;
    vis.height = h;
    vis.className = 'pixel-heading-canvas';
    vis.setAttribute('aria-hidden', 'true');

    const cs = getComputedStyle(el);
    el.classList.add('pixel-heading-wrap');
    el.style.color = 'transparent';
    el.appendChild(vis);

    const vctx = vis.getContext('2d');
    const state = { scale: 0.05 };

    const draw = () => {
        const sw = Math.max(8, Math.floor(w * state.scale));
        const sh = Math.max(4, Math.floor(h * state.scale));
        off.width = sw;
        off.height = sh;
        octx.clearRect(0, 0, sw, sh);
        octx.fillStyle = cs.color || '#F6F4EE';
        octx.font = `${cs.fontWeight} ${parseFloat(cs.fontSize) * state.scale}px ${cs.fontFamily}`;
        octx.textBaseline = 'middle';
        octx.fillText(text, 0, sh * 0.5);

        vctx.clearRect(0, 0, w, h);
        vctx.imageSmoothingEnabled = false;
        vctx.drawImage(off, 0, 0, sw, sh, 0, 0, w, h);
    };

    draw();
    gsap.to(state, {
        scale: 1,
        duration: 0.9,
        ease: 'steps(14)',
        onUpdate: draw,
        onComplete: () => {
            el.style.color = '';
            vis.remove();
        }
    });
}

export function initPixelPageTransition({ diorama }) {
    const veil = document.getElementById('pixelPageVeil');
    if (!veil || !window.gsap) return;

    // Resolve on page load
    if (sessionStorage.getItem('aicp_px_nav') === '1') {
        sessionStorage.removeItem('aicp_px_nav');
        if (diorama) {
            diorama.setPixelate(1);
            gsap.to({ v: 1 }, {
                v: 0,
                duration: 0.45,
                ease: 'power2.out',
                onUpdate() { diorama.setPixelate(this.targets()[0].v); }
            });
        }
        gsap.fromTo(veil, { opacity: 1 }, { opacity: 0, duration: 0.4, ease: 'power2.out' });
    }

    document.addEventListener('click', (e) => {
        const link = e.target.closest('a[href]');
        if (!link) return;
        const href = link.getAttribute('href');
        if (!href || href.startsWith('#') || href.startsWith('http') || link.target === '_blank') return;
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;

        e.preventDefault();
        try { sessionStorage.setItem('aicp_px_nav', '1'); } catch (err) {}

        if (diorama) {
            diorama.boostPetals(2.5);
            diorama.pulsePixelate(0.45);
        }
        gsap.to(veil, {
            opacity: 1,
            duration: 0.42,
            ease: 'power2.in',
            onComplete: () => { window.location.href = href; }
        });
    });
}
